import type { PromecOrder } from "@/lib/orderStore";
import type { PromecDispute } from "@/lib/disputeStore";

export const GIG_WORKERS_ORIGIN = (
  process.env.GIG_WORKERS_ORIGIN ||
  "https://aquaforceforgigworkers.vercel.app"
).replace(/\/+$/, "");

async function fetchJsonWithTimeout<T>(
  url: string,
  init?: RequestInit,
  timeoutMs: number = 4500
): Promise<T | null> {
  try {
    const res = await fetch(url, {
      ...init,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch (err) {
    console.warn("[MasterFederation] Cross-site fetch skipped:", url, err);
    return null;
  }
}

export function tagOrdersSource(
  orders: PromecOrder[],
  sourceSite: "autocare" | "service_partner"
): PromecOrder[] {
  return orders.map((o) => ({
    ...o,
    sourceSite: o.sourceSite || sourceSite,
  }));
}

export function mergeAndSortOrders(
  autocareOrders: PromecOrder[],
  gigOrders: PromecOrder[]
): PromecOrder[] {
  const byId = new Map<string, PromecOrder>();

  for (const order of tagOrdersSource(autocareOrders, "autocare")) {
    if (order?.id) byId.set(order.id, order);
  }
  for (const order of tagOrdersSource(gigOrders, "service_partner")) {
    if (order?.id && !byId.has(order.id)) {
      byId.set(order.id, order);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) =>
      new Date(b.createdAt || 0).getTime() -
      new Date(a.createdAt || 0).getTime()
  );
}

export async function fetchFederatedGigOrdersByPhone(
  cleanPhone: string
): Promise<PromecOrder[]> {
  const data = await fetchJsonWithTimeout<{
    success?: boolean;
    orders?: PromecOrder[];
  }>(
    `${GIG_WORKERS_ORIGIN}/aquaforceforservicepartner/api/account/orders?phone=${encodeURIComponent(
      cleanPhone
    )}`
  );
  if (!data?.success || !Array.isArray(data.orders)) return [];
  return tagOrdersSource(data.orders, "service_partner");
}

export async function fetchFederatedGigOrderById(
  orderId: string
): Promise<{ order: PromecOrder; tracking: unknown } | null> {
  const data = await fetchJsonWithTimeout<{
    success?: boolean;
    order?: PromecOrder;
    tracking?: unknown;
  }>(
    `${GIG_WORKERS_ORIGIN}/aquaforceforservicepartner/api/account/orders?orderId=${encodeURIComponent(
      orderId
    )}`
  );
  if (!data?.success || !data.order) return null;
  return {
    order: { ...data.order, sourceSite: "service_partner" },
    tracking: data.tracking ?? null,
  };
}

export async function cancelFederatedGigOrder(
  orderId: string,
  payload: { phone?: string; reason?: string; notes?: string }
): Promise<{ success: boolean; order?: PromecOrder; message?: string; error?: string; status: number } | null> {
  try {
    const res = await fetch(
      `${GIG_WORKERS_ORIGIN}/aquaforceforservicepartner/api/account/orders/${encodeURIComponent(
        orderId
      )}/cancel`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      }
    );
    const data = await res.json().catch(() => null);
    if (!data) return null;
    if (data.order) {
      data.order = { ...data.order, sourceSite: "service_partner" };
    }
    return { ...data, status: res.status };
  } catch (err) {
    console.warn("[MasterFederation] Cancel forward failed:", err);
    return null;
  }
}

export async function fetchFederatedGigDisputes(params: {
  phone?: string;
  orderId?: string;
}): Promise<PromecDispute[]> {
  const qs = params.orderId
    ? `orderId=${encodeURIComponent(params.orderId)}`
    : params.phone
    ? `phone=${encodeURIComponent(params.phone)}`
    : "";
  if (!qs) return [];

  const data = await fetchJsonWithTimeout<{
    success?: boolean;
    disputes?: PromecDispute[];
  }>(
    `${GIG_WORKERS_ORIGIN}/aquaforceforservicepartner/api/account/disputes?${qs}`
  );
  return data?.success && Array.isArray(data.disputes) ? data.disputes : [];
}

export function mergeAndSortDisputes(
  autocareDisputes: PromecDispute[],
  gigDisputes: PromecDispute[]
): PromecDispute[] {
  const byId = new Map<string, PromecDispute>();
  for (const d of [...autocareDisputes, ...gigDisputes]) {
    if (d?.id && !byId.has(d.id)) {
      byId.set(d.id, d);
    }
  }
  return Array.from(byId.values()).sort(
    (a, b) =>
      new Date(b.createdAt || 0).getTime() -
      new Date(a.createdAt || 0).getTime()
  );
}

export async function createFederatedGigDispute(
  body: Record<string, unknown>
): Promise<{ success: boolean; caseId?: string; dispute?: PromecDispute; message?: string; error?: string; status: number } | null> {
  try {
    const res = await fetch(
      `${GIG_WORKERS_ORIGIN}/aquaforceforservicepartner/api/account/disputes`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      }
    );
    const data = await res.json().catch(() => null);
    if (!data) return null;
    return { ...data, status: res.status };
  } catch (err) {
    console.warn("[MasterFederation] Dispute forward failed:", err);
    return null;
  }
}

export async function fetchFederatedGigProfile(
  cleanPhone: string
): Promise<Record<string, unknown> | null> {
  const data = await fetchJsonWithTimeout<{
    success?: boolean;
    profile?: Record<string, unknown>;
  }>(
    `${GIG_WORKERS_ORIGIN}/aquaforceforservicepartner/api/account/profile?phone=${encodeURIComponent(
      cleanPhone
    )}`
  );
  return data?.success && data.profile ? data.profile : null;
}
