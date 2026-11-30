import fs from "fs";
import path from "path";
import crypto from "crypto";
import Razorpay from "razorpay";
import { isSupabaseConfigured, getSupabase } from "./supabase";
import { orderStore } from "./orderStore";

const DATA_FILE = path.join(process.cwd(), "data", "order_sequence.json");

export const INVOICE_PREFIX = "AQUA-R/INV-";
export const BASELINE_MAX = 10; // AQUA-R/INV-10 was the last valid retail invoice before cutover
export const FIX_EPOCH_ISO = "2026-11-30T07:00:00.000Z";
export const FIX_EPOCH_UNIX = 1796022000;

interface SequenceState {
  lastIssuedNumber: number;
  lastOrderId: string;
  updatedAt: string;
}

let inProcessQueue: Promise<any> = Promise.resolve();

function extractInvoiceNum(value?: string | null): number | null {
  if (!value) return null;
  const escapedPrefix = INVOICE_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = value.trim().match(new RegExp(`^${escapedPrefix}(\\d+)$`, "i"));
  if (!match) return null;
  const parsed = parseInt(match[1], 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function readLocalSeq(): SequenceState | null {
  try {
    if (!fs.existsSync(DATA_FILE)) return null;
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (typeof parsed?.lastIssuedNumber === "number") {
      return parsed as SequenceState;
    }
  } catch {
    // Ignore read errors
  }
  return null;
}

function writeLocalSeq(num: number): void {
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const existing = readLocalSeq();
    if (!existing || num > existing.lastIssuedNumber) {
      fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(
          {
            lastIssuedNumber: num,
            lastOrderId: `${INVOICE_PREFIX}${num}`,
            updatedAt: new Date().toISOString(),
          },
          null,
          2
        ),
        "utf-8"
      );
    }
  } catch {
    // Read-only filesystem in Vercel serverless is expected
  }
}

function buildLockRow(id: string, extraRaw: Record<string, any> = {}) {
  const now = new Date().toISOString();
  return {
    id,
    created_at: now,
    updated_at: now,
    order_status: "sequence_lock",
    customer_phone: "0000000000",
    customer_name: "SYSTEM SEQUENCE LOCK",
    customer_email: "",
    customer_city: "",
    customer_state: "",
    customer_pincode: "",
    customer: {},
    items: [],
    pricing: {},
    payment: extraRaw.payment || {},
    fulfillment: {},
    cancellation: null,
    refund: null,
    idempotency_key: null,
    processed_webhook_events: [],
    raw_order: {
      id,
      createdAt: now,
      updatedAt: now,
      orderStatus: "sequence_lock",
      ...extraRaw,
    },
  };
}

/**
 * Generates an internal unique checkout ID for `/api/orders/create`.
 * Sequential invoice numbers (`AQUA-R/INV-11`, `12`, ...) are allocated ONLY after capture.
 */
export function generateCheckoutOrderId(): string {
  const ts = Date.now();
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `PROMEC-ORD-${ts}-${rand}`;
}

async function discoverSequenceBounds(): Promise<{
  maxNum: number;
  takenNumbers: Set<number>;
}> {
  let maxNum = BASELINE_MAX;
  const takenNumbers = new Set<number>();

  if (isSupabaseConfigured()) {
    const supabase = getSupabase();
    if (supabase) {
      try {
        const { data: lockRows } = await supabase
          .from("promec_orders")
          .select("id")
          .like("id", `SEQ-LOCK::${INVOICE_PREFIX}%`);

        if (Array.isArray(lockRows)) {
          for (const row of lockRows) {
            const suffix = String(row.id).replace(/^SEQ-LOCK::/, "");
            const n = extractInvoiceNum(suffix);
            if (n !== null) {
              takenNumbers.add(n);
              if (n > maxNum) maxNum = n;
            }
          }
        }

        const { data: recentOrders } = await supabase
          .from("promec_orders")
          .select("id, order_status, created_at, payment, raw_order")
          .gte("created_at", FIX_EPOCH_ISO)
          .not("id", "like", "SEQ-LOCK::%");

        if (Array.isArray(recentOrders)) {
          for (const row of recentOrders) {
            const pStatus = row?.payment?.status || row?.raw_order?.payment?.status;
            const oStatus = row?.order_status;
            const isPaidOrValid =
              pStatus === "captured" ||
              pStatus === "refunded" ||
              !["pending_payment", "failed", "cancelled", "sequence_lock"].includes(oStatus);
            const candidates = [
              row?.raw_order?.invoiceNumber,
              row?.payment?.invoiceNumber,
              isPaidOrValid ? row?.id : null,
            ];
            for (const c of candidates) {
              const n = extractInvoiceNum(c);
              if (n !== null && (isPaidOrValid || c !== row?.id)) {
                takenNumbers.add(n);
                if (n > maxNum) maxNum = n;
              }
            }
          }
        }
      } catch (err: any) {
        console.warn("[OrderSequence] Supabase discovery warning:", err?.message || err);
      }
    }
  } else {
    try {
      const localOrders = await orderStore.getAllOrders();
      for (const ord of localOrders) {
        const isPaid =
          ord.payment?.status === "captured" || ord.orderStatus !== "pending_payment";
        const candidates = [ord.invoiceNumber, ord.payment?.invoiceNumber, isPaid ? ord.id : undefined];
        for (const c of candidates) {
          const n = extractInvoiceNum(c);
          if (n !== null) {
            takenNumbers.add(n);
            if (n > maxNum) maxNum = n;
          }
        }
      }
    } catch {
      // Ignore
    }
    const localSeq = readLocalSeq();
    if (localSeq && localSeq.lastIssuedNumber > maxNum) {
      maxNum = localSeq.lastIssuedNumber;
    }
  }

  try {
    const key_id = (
      process.env.RAZORPAY_KEY_ID ||
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
      ""
    ).trim();
    const key_secret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
    if (key_id && key_secret) {
      const razorpay = new Razorpay({ key_id, key_secret });
      const res: any = await Promise.race([
        (razorpay.invoices as any).all({ count: 100 }),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Razorpay invoices.all timeout")), 3500)
        ),
      ]);
      const items: any[] = res?.items || [];
      for (const inv of items) {
        const n = extractInvoiceNum(inv?.invoice_number);
        if (n !== null) {
          takenNumbers.add(n);
          if ((inv?.created_at || 0) >= FIX_EPOCH_UNIX && n > maxNum) {
            maxNum = n;
          }
        }
      }
    }
  } catch (rzpErr: any) {
    console.warn("[OrderSequence] Razorpay invoice lookup skipped:", rzpErr?.message || rzpErr);
  }

  return { maxNum, takenNumbers };
}

async function allocateInternal(orderId: string): Promise<string> {
  const existingOrder = await orderStore.getOrderById(orderId);
  const existingInv =
    extractInvoiceNum(existingOrder?.invoiceNumber) !== null
      ? existingOrder!.invoiceNumber!
      : extractInvoiceNum(existingOrder?.payment?.invoiceNumber) !== null
      ? existingOrder!.payment!.invoiceNumber!
      : extractInvoiceNum(orderId) !== null
      ? orderId
      : null;

  if (existingInv) {
    if (existingOrder && existingOrder.invoiceNumber !== existingInv) {
      await orderStore.updateOrder(existingOrder.id, {
        invoiceNumber: existingInv,
        payment: { ...existingOrder.payment, invoiceNumber: existingInv },
      });
    }
    return existingInv;
  }

  const resolvedOrderId = existingOrder?.id || orderId;
  const supabase = isSupabaseConfigured() ? getSupabase() : null;

  const orderLockId = `SEQ-LOCK::ORDER::${resolvedOrderId}`;
  if (supabase) {
    let hasLease = false;
    for (let waitAttempt = 0; waitAttempt < 35; waitAttempt++) {
      const { data: existingLock } = await supabase
        .from("promec_orders")
        .select("id, updated_at, payment, raw_order")
        .eq("id", orderLockId)
        .maybeSingle();

      const savedInv =
        existingLock?.raw_order?.invoiceNumber || existingLock?.payment?.invoiceNumber;
      if (savedInv && extractInvoiceNum(savedInv) !== null) {
        if (existingOrder) {
          await orderStore.updateOrder(resolvedOrderId, {
            invoiceNumber: savedInv,
            payment: { ...existingOrder.payment, invoiceNumber: savedInv },
          });
        }
        return savedInv;
      }

      if (!existingLock) {
        const { error: insertLeaseErr } = await supabase
          .from("promec_orders")
          .insert(buildLockRow(orderLockId, { status: "reserving", targetOrderId: resolvedOrderId }));

        if (!insertLeaseErr) {
          hasLease = true;
          break;
        }
        if (insertLeaseErr.code !== "23505") {
          console.warn("[OrderSequence] Lease insert error:", insertLeaseErr.message);
          hasLease = true;
          break;
        }
      } else {
        const ageMs = Date.now() - new Date(existingLock.updated_at).getTime();
        if (ageMs > 12000) {
          await supabase
            .from("promec_orders")
            .delete()
            .eq("id", orderLockId)
            .eq("updated_at", existingLock.updated_at);
          continue;
        }
      }

      await new Promise((r) => setTimeout(r, 250));
    }

    if (!hasLease) {
      const refreshed = await orderStore.getOrderById(resolvedOrderId);
      const lateInv = refreshed?.invoiceNumber || refreshed?.payment?.invoiceNumber;
      if (lateInv && extractInvoiceNum(lateInv) !== null) {
        return lateInv;
      }
    }
  }

  const postWaitOrder = await orderStore.getOrderById(resolvedOrderId);
  const postWaitInv = postWaitOrder?.invoiceNumber || postWaitOrder?.payment?.invoiceNumber;
  if (postWaitInv && extractInvoiceNum(postWaitInv) !== null) {
    return postWaitInv;
  }

  const { maxNum, takenNumbers } = await discoverSequenceBounds();
  let candidate = maxNum + 1;
  let assignedInvoice: string | null = null;

  for (let attempt = 0; attempt < 100; attempt++) {
    while (takenNumbers.has(candidate)) {
      candidate++;
    }
    const candidateInvoice = `${INVOICE_PREFIX}${candidate}`;

    if (supabase) {
      const invLockId = `SEQ-LOCK::${candidateInvoice}`;
      const { error: reserveErr } = await supabase.from("promec_orders").insert(
        buildLockRow(invLockId, {
          invoiceNumber: candidateInvoice,
          assignedToOrderId: resolvedOrderId,
          payment: { invoiceNumber: candidateInvoice, assignedToOrderId: resolvedOrderId },
        })
      );

      if (!reserveErr) {
        assignedInvoice = candidateInvoice;
        break;
      }
      if (reserveErr.code === "23505") {
        takenNumbers.add(candidate);
        candidate++;
        continue;
      }
      console.warn("[OrderSequence] INV lock insert warning:", reserveErr.message);
      assignedInvoice = candidateInvoice;
      break;
    } else {
      takenNumbers.add(candidate);
      assignedInvoice = candidateInvoice;
      break;
    }
  }

  if (!assignedInvoice) {
    assignedInvoice = `${INVOICE_PREFIX}${candidate}`;
  }

  const finalNum = extractInvoiceNum(assignedInvoice) ?? candidate;

  if (supabase) {
    await supabase
      .from("promec_orders")
      .upsert(
        buildLockRow(orderLockId, {
          invoiceNumber: assignedInvoice,
          targetOrderId: resolvedOrderId,
          payment: { invoiceNumber: assignedInvoice },
        }),
        { onConflict: "id" }
      );
  }

  const currentOrder = await orderStore.getOrderById(resolvedOrderId);
  if (currentOrder) {
    await orderStore.updateOrder(resolvedOrderId, {
      invoiceNumber: assignedInvoice,
      payment: {
        ...currentOrder.payment,
        invoiceNumber: assignedInvoice,
      },
    });
  }

  writeLocalSeq(finalNum);
  console.log(`[OrderSequence] Assigned Retail Invoice ${assignedInvoice} to ${resolvedOrderId}`);
  return assignedInvoice;
}

export async function ensureOrderInvoiceNumber(orderId: string): Promise<string> {
  const run = inProcessQueue.then(() => allocateInternal(orderId));
  inProcessQueue = run.catch(() => {});
  return run;
}
