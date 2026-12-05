import { orderStore } from "./orderStore";
import { createDelhiveryShipment } from "./delhivery";
import { generateAndSendRazorpayInvoice } from "./razorpayInvoiceService";
import { ensureOrderInvoiceNumber } from "./orderSequence";
import nodemailer from "nodemailer";
import path from "path";
import fs from "fs";

export interface FulfillmentResult {
  success: boolean;
  skipped?: boolean;
  invoiceNumber?: string;
  waybill?: string;
  shipmentId?: string;
  error?: string;
  invoiceId?: string;
  invoiceUrl?: string;
  invoiceEmailSent?: boolean;
  googleSheetSynced?: boolean;
  whatsappSent?: boolean;
  emailSent?: boolean;
  smsSent?: boolean;
}

export interface FulfillmentOptions {
  force?: boolean;
}

const DEFAULT_AISENSY_CAMPAIGN = "order_confirmation_2";
const DEFAULT_YOURBULKSMS_SENDER_ID = "PROMCC";
const DEFAULT_YOURBULKSMS_ROUTE = "2";
const DEFAULT_YOURBULKSMS_TEMPLATE_ID = "1777178875938865009";

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    promise
      .then((val) => {
        clearTimeout(timer);
        resolve(val);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

const inFlightFulfillments = new Map<string, Promise<FulfillmentResult>>();

export async function executeOrderFulfillment(
  orderId: string,
  options?: FulfillmentOptions
): Promise<FulfillmentResult> {
  if (!options?.force) {
    const existing = inFlightFulfillments.get(orderId);
    if (existing) {
      return existing;
    }
  }

  const runPromise = executeOrderFulfillmentInternal(orderId, options).finally(() => {
    inFlightFulfillments.delete(orderId);
  });
  if (!options?.force) {
    inFlightFulfillments.set(orderId, runPromise);
  }
  return runPromise;
}

async function executeOrderFulfillmentInternal(
  orderId: string,
  options?: FulfillmentOptions
): Promise<FulfillmentResult> {
  // 1. Guarantee sequential invoice number is allocated atomically BEFORE downstream sync
  let assignedInvoiceNumber: string | undefined;
  try {
    assignedInvoiceNumber = await ensureOrderInvoiceNumber(orderId);
  } catch (seqErr: any) {
    console.warn("[Fulfillment] Invoice sequence allocation notice:", seqErr?.message || seqErr);
  }

  const order = await orderStore.getOrderById(orderId);
  if (!order) {
    return { success: false, error: `Order ${orderId} not found.` };
  }

  if (order.id !== orderId && !options?.force) {
    const activeByCanonical = inFlightFulfillments.get(order.id);
    if (activeByCanonical) {
      return activeByCanonical;
    }
  }

  const displayOrderId =
    assignedInvoiceNumber ||
    order.invoiceNumber ||
    order.payment?.invoiceNumber ||
    order.id;

  // Idempotency Mutex Lock (atomic across serverless instances)
  const lockAcquired = await orderStore.claimFulfillmentLock(order.id, options?.force);
  if (!lockAcquired) {
    console.log(
      `[Fulfillment] Lock already completed/active for ${displayOrderId} (${order.id}). Current status: ${order.fulfillment.status}`
    );
    return {
      success: true,
      skipped: true,
      invoiceNumber: displayOrderId,
      waybill: order.fulfillment.waybill,
      shipmentId: order.fulfillment.shipmentId,
      invoiceId: order.payment.razorpayInvoiceId,
      invoiceUrl: order.payment.razorpayInvoiceUrl,
      invoiceEmailSent: order.fulfillment.invoiceEmailSent,
      googleSheetSynced: order.fulfillment.googleSheetSynced,
      whatsappSent: order.fulfillment.whatsappSent,
      emailSent: order.fulfillment.emailSent,
      smsSent: order.fulfillment.smsSent,
    };
  }

  console.log(`[Fulfillment] Starting pipeline for ${displayOrderId} (ref ${order.id})...`);

  try {
    const isCod = order.payment.method === "COD_ADVANCE";
    const primaryItem = order.items[0] || {
      productName: "AquaForce 1400 Cordless High Pressure Washer System",
      color: "Yellow",
      quantity: 1,
    };
    const resolvedProductName =
      !primaryItem.productName || /aquaforce/i.test(primaryItem.productName)
        ? "AquaForce 1400 Cordless High Pressure Washer System"
        : primaryItem.productName;

    const finalTotalInINR = Math.round(order.pricing?.finalTotalInINR || 0);
    const codFeeInINR = Math.round(order.pricing?.codFeeInINR || 0);
    const paidFromPaise = Math.round(
      (order.payment?.amountPaidInPaise || order.payment?.amountRequiredInPaise || 0) / 100
    );
    const advanceAmount = isCod
      ? paidFromPaise > 0
        ? paidFromPaise
        : Math.round(finalTotalInINR * 0.1)
      : paidFromPaise > 0
      ? paidFromPaise
      : finalTotalInINR;

    const dueFromPaise = Math.round((order.payment?.amountDueInPaise || 0) / 100);
    const codBalance = isCod
      ? dueFromPaise > 0
        ? dueFromPaise
        : Math.max(0, finalTotalInINR - advanceAmount)
      : 0;

    let resolvedWaybill = order.fulfillment.waybill || "";
    let resolvedShipmentId = order.fulfillment.shipmentId || "";
    let fulfillmentError = "";
    let googleSheetSuccess = Boolean(order.fulfillment.googleSheetSynced);
    let emailSuccess = Boolean(order.fulfillment.emailSent);
    let invoiceEmailSuccess = Boolean(order.fulfillment.invoiceEmailSent);
    let smsSuccess = Boolean(order.fulfillment.smsSent);
    let whatsappSuccess = Boolean(order.fulfillment.whatsappSent);
    let invoiceSuccess = Boolean(order.payment.razorpayInvoiceId);
    let invoiceId = order.payment.razorpayInvoiceId || "";
    let invoiceUrl = order.payment.razorpayInvoiceUrl || "";

    const orderForDownstream = {
      ...order,
      invoiceNumber: displayOrderId,
      payment: {
        ...order.payment,
        invoiceNumber: displayOrderId,
      },
    };

    // Stage 1: Order Confirmation (WhatsApp + SMS + Confirmation Email) & GST Tax Invoice Email
    const stage1Tasks: Promise<any>[] = [];

    // Razorpay Tax Invoice + Direct HTML Tax Invoice Email via SMTP
    if (!invoiceId || !invoiceEmailSuccess || options?.force) {
      stage1Tasks.push(
        (async () => {
          const canRunInvoice = await orderStore.claimChannelLock(order.id, "INVOICE");
          if (!canRunInvoice) {
            const refreshed = await orderStore.getOrderById(order.id);
            if (refreshed?.payment?.razorpayInvoiceId) {
              invoiceId = refreshed.payment.razorpayInvoiceId;
              invoiceSuccess = true;
            }
            if (refreshed?.payment?.razorpayInvoiceUrl) {
              invoiceUrl = refreshed.payment.razorpayInvoiceUrl;
            }
            if (refreshed?.fulfillment?.invoiceEmailSent) {
              invoiceEmailSuccess = true;
            }
            return;
          }
          let channelDone = false;
          try {
            const invRes = await withTimeout(
              generateAndSendRazorpayInvoice({
                order: orderForDownstream,
                paymentId: order.payment.razorpayPaymentId,
                persist: false,
              }),
              20000,
              "Razorpay & Direct Tax Invoice"
            );
            if (invRes?.invoiceId) {
              invoiceId = invRes.invoiceId;
              invoiceUrl = invRes.invoiceUrl || invoiceUrl;
              invoiceSuccess = true;
            }
            if (invRes?.invoiceEmailSent) {
              invoiceEmailSuccess = true;
            }
            const needsEmail = Boolean(order.customer?.email?.includes("@"));
            channelDone = Boolean(invoiceId) && (!needsEmail || invoiceEmailSuccess);
          } catch (invErr: any) {
            console.warn("[Fulfillment] Invoice task notice:", invErr?.message || invErr);
          } finally {
            await orderStore.markChannelResult(order.id, "INVOICE", channelDone).catch(() => {});
          }
        })()
      );
    }

    // AiSensy WhatsApp Notification
    const aisensyApiKey = process.env.AISENSY_API_KEY || "";
    const aisensyCampaign = process.env.AISENSY_CAMPAIGN_NAME || DEFAULT_AISENSY_CAMPAIGN;

    if (aisensyApiKey && order.customer.phone && (!whatsappSuccess || options?.force)) {
      stage1Tasks.push(
        (async () => {
          const canSendWa = await orderStore.claimChannelLock(order.id, "WHATSAPP");
          if (!canSendWa) {
            const refreshed = await orderStore.getOrderById(order.id);
            whatsappSuccess = Boolean(refreshed?.fulfillment?.whatsappSent);
            return;
          }
          try {
            const cleanPhone = order.customer.phone.replace(/\D/g, "");
            const destination = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
            const deliveryDate = new Date();
            deliveryDate.setDate(deliveryDate.getDate() + 5);
            const estimatedDelivery = deliveryDate.toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata",
              day: "numeric",
              month: "short",
              year: "numeric",
            });

            const sanitizeWhatsAppParam = (val: any, fallback = "-"): string => {
              if (val === undefined || val === null) return fallback;
              const str = String(val)
                .replace(/[\r\n\t]+/g, ", ")
                .replace(/,\s*,+/g, ", ")
                .replace(/\s{2,}/g, " ")
                .trim();
              return str.length > 0 ? str : fallback;
            };

            const fullAddress = sanitizeWhatsAppParam(
              `${order.customer.shippingAddress}, ${order.customer.city}, ${order.customer.state} - ${order.customer.pincode}`
            );

            const bannerUrl =
              process.env.WHATSAPP_BANNER_IMAGE_URL ||
              "https://promectools.in/aquaforceforautocare/images/order-confirmation-banner.png";

            const waRes = await fetch("https://backend.aisensy.com/campaign/t1/api/v2", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: AbortSignal.timeout(8000),
              body: JSON.stringify({
                apiKey: aisensyApiKey,
                campaignName: aisensyCampaign,
                destination,
                userName: sanitizeWhatsAppParam(order.customer.fullName, "Customer"),
                templateParams: [
                  sanitizeWhatsAppParam(order.customer.fullName, "Customer"),
                  sanitizeWhatsAppParam(
                    `${resolvedProductName} (${primaryItem.color || "Yellow"})`,
                    "AquaForce 1400"
                  ),
                  sanitizeWhatsAppParam(String(primaryItem.quantity), "1"),
                  sanitizeWhatsAppParam(displayOrderId, "-"),
                  fullAddress,
                  sanitizeWhatsAppParam(estimatedDelivery, "5-7 business days"),
                ],
                media: {
                  url: bannerUrl,
                  filename: "Promec Tools WhatsApp Template Image.png",
                },
              }),
            });
            const waData = await waRes.json().catch(() => null);
            if (waRes.ok || waData?.success || waData?.status === "submitted") {
              whatsappSuccess = true;
            }
          } catch (waErr: any) {
            console.error("[Fulfillment] AiSensy WhatsApp exception:", waErr?.message || waErr);
          } finally {
            await orderStore.markChannelResult(order.id, "WHATSAPP", whatsappSuccess).catch(() => {});
          }
        })()
      );
    }

    // YourBulkSMS SMS Notification
    const smsAuthKey = process.env.YOURBULKSMS_AUTH_KEY || "3236524f4d454338373214";
    const senderId = process.env.YOURBULKSMS_SENDER_ID || DEFAULT_YOURBULKSMS_SENDER_ID;
    const route = process.env.YOURBULKSMS_ROUTE || DEFAULT_YOURBULKSMS_ROUTE;
    const templateId = process.env.YOURBULKSMS_TEMPLATE_ID || DEFAULT_YOURBULKSMS_TEMPLATE_ID;

    if (smsAuthKey && order.customer.phone && (!smsSuccess || options?.force)) {
      stage1Tasks.push(
        (async () => {
          const canSendSms = await orderStore.claimChannelLock(order.id, "SMS");
          if (!canSendSms) {
            const refreshed = await orderStore.getOrderById(order.id);
            smsSuccess = Boolean(refreshed?.fulfillment?.smsSent);
            return;
          }
          try {
            const cleanPhone = order.customer.phone.replace(/\D/g, "").slice(-10);
            const formattedAmount = finalTotalInINR.toLocaleString("en-IN");
            const message = `Dear ${order.customer.fullName}, your order #${displayOrderId} for ${resolvedProductName} (Rs.${formattedAmount}) has been confirmed! Thank you for choosing Promec India.`;

            const smsUrl = new URL("http://control.yourbulksms.com/api/sendhttp.php");
            smsUrl.searchParams.append("authkey", smsAuthKey);
            smsUrl.searchParams.append("mobiles", cleanPhone);
            smsUrl.searchParams.append("message", message);
            smsUrl.searchParams.append("sender", senderId);
            smsUrl.searchParams.append("route", route);
            smsUrl.searchParams.append("country", "91");
            if (templateId) smsUrl.searchParams.append("DLT_TE_ID", templateId);

            const smsRes = await fetch(smsUrl.toString(), {
              method: "GET",
              signal: AbortSignal.timeout(8000),
            });
            if (smsRes.ok) smsSuccess = true;
          } catch (smsErr: any) {
            console.error("[Fulfillment] SMS exception:", smsErr?.message || smsErr);
          } finally {
            await orderStore.markChannelResult(order.id, "SMS", smsSuccess).catch(() => {});
          }
        })()
      );
    }

    await Promise.allSettled(stage1Tasks);

    // Nodemailer Order Confirmation Email
    const smtpUser = (process.env.SMTP_USER || "").trim();
    const smtpPass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");

    if (smtpUser && smtpPass && order.customer.email && (!emailSuccess || options?.force)) {
      const canSendConfEmail = await orderStore.claimChannelLock(order.id, "CONF_EMAIL");
      if (!canSendConfEmail) {
        const refreshed = await orderStore.getOrderById(order.id);
        emailSuccess = Boolean(refreshed?.fulfillment?.emailSent);
      } else {
        try {
        const smtpPort = Number(process.env.SMTP_PORT) || 465;
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || "smtp.gmail.com",
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
          connectionTimeout: 10000,
          greetingTimeout: 10000,
          socketTimeout: 15000,
        });

        const formattedAmount = finalTotalInINR.toLocaleString("en-IN");
        const logoPath = path.join(process.cwd(), "public", "images", "promec-badge-logo.png");
        const hasLogo = fs.existsSync(logoPath);
        const attachments: any[] = [];
        if (hasLogo) {
          attachments.push({
            filename: "promec-logo.png",
            path: logoPath,
            cid: "promecLogo",
            contentType: "image/png",
            contentDisposition: "inline",
          });
        }

        const invoiceLink = `${(
          process.env.NEXT_PUBLIC_BASE_URL || "https://promectools.in/aquaforceforautocare"
        ).replace(/\/+$/, "")}/invoices/${encodeURIComponent(
          displayOrderId
        )}?orderId=${encodeURIComponent(order.id)}`;

        await transporter.sendMail({
          from: `"PROMEC India" <${smtpUser}>`,
          to: order.customer.email,
          subject: `Order Confirmed: ${resolvedProductName} [${displayOrderId}]`,
          attachments,
          text: `Dear ${order.customer.fullName},\n\nYour order ${displayOrderId} for ${resolvedProductName} (₹${formattedAmount}) has been confirmed!\n\nDelivery Address: ${order.customer.shippingAddress}, ${order.customer.city}, ${order.customer.state} - ${order.customer.pincode}\nWaybill/Tracking: ${resolvedWaybill || "Generating shortly"}\n\nThank you for choosing PROMEC India.`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff;">
              <div style="text-align: center; padding-bottom: 20px; border-bottom: 2px solid #0066cc;">
                ${
                  hasLogo
                    ? `<img src="cid:promecLogo" alt="PROMEC" style="height: 42px; width: auto; max-width: 250px; display: inline-block; border: 0;" />`
                    : `<h1 style="color: #0066cc; margin: 0; font-size: 26px; font-weight: 900; letter-spacing: 1px;">PROMEC</h1>`
                }
              </div>

              <div style="padding: 24px 0;">
                <h2 style="color: #0f172a; font-size: 20px; margin-top: 0; font-weight: 700;">Order Confirmed ${displayOrderId}</h2>
                <p style="color: #475569; font-size: 14px; line-height: 1.5;">
                  Dear <strong>${order.customer.fullName}</strong>,<br/>
                  Thank you for purchasing the <strong>${resolvedProductName}</strong>. Your order is confirmed and our dispatch team is preparing your package for express delivery.
                </p>

                <table style="width: 100%; border-collapse: collapse; margin: 20px 0; font-size: 14px;">
                  <thead>
                    <tr style="background: #f8fafc; border-bottom: 2px solid #cbd5e1; text-align: left;">
                      <th style="padding: 10px; color: #475569;">Item</th>
                      <th style="padding: 10px; color: #475569; text-align: center;">Qty</th>
                      <th style="padding: 10px; color: #475569; text-align: right;">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr style="border-bottom: 1px solid #e2e8f0;">
                      <td style="padding: 12px 10px;">
                        <strong>${resolvedProductName} (${primaryItem.color || "Yellow"})</strong><br/>
                        <span style="color: #64748b; font-size: 12px;">Includes 1-Year Comprehensive Warranty</span>
                      </td>
                      <td style="padding: 12px 10px; text-align: center;">${primaryItem.quantity}</td>
                      <td style="padding: 12px 10px; text-align: right; font-weight: bold;">₹${formattedAmount}</td>
                    </tr>
                    <tr style="border-bottom: 2px solid #cbd5e1; background: #f8fafc;">
                      <td colspan="2" style="padding: 12px 10px; font-weight: bold; text-align: right;">Total Amount:</td>
                      <td style="padding: 12px 10px; text-align: right; font-weight: bold; color: #0066cc; font-size: 16px;">₹${formattedAmount}</td>
                    </tr>
                    ${
                      isCod
                        ? `<tr><td colspan="2" style="padding:8px 10px;text-align:right;color:#166534;font-weight:600;">Advance Paid Online:</td><td style="padding:8px 10px;text-align:right;color:#166534;font-weight:700;">₹${advanceAmount.toLocaleString("en-IN")}</td></tr>
                           <tr><td colspan="2" style="padding:8px 10px;text-align:right;color:#b45309;font-weight:700;">COD Balance Due on Delivery:</td><td style="padding:8px 10px;text-align:right;color:#b45309;font-weight:800;">₹${codBalance.toLocaleString("en-IN")}</td></tr>`
                        : ""
                    }
                  </tbody>
                </table>

                <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-top: 16px; font-size: 13px; color: #334155;">
                  <strong>Delivery Address:</strong><br/>
                  ${order.customer.shippingAddress}, ${order.customer.city}, ${order.customer.state} - ${order.customer.pincode}
                </div>

                <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 14px; margin-top: 16px; font-size: 13px; color: #1e40af;">
                  <strong>Warranty Protection:</strong> 1-Year Pan-India Doorstep Replacement Warranty backed by AMEC Mobility Private Limited.
                </div>

                <div style="text-align: center; margin-top: 20px;">
                  <a href="${invoiceLink}" target="_blank" style="display: inline-block; background-color: #2371ec; color: #ffffff; text-decoration: none; font-weight: bold; font-size: 13px; padding: 11px 24px; border-radius: 8px;">
                    View &amp; Download Official Tax Invoice
                  </a>
                </div>
              </div>

              <div style="text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 12px; color: #94a3b8;">
                &copy; 2026 AMEC MOBILITY PRIVATE LIMITED &bull; Nagpur, Maharashtra, India<br/>
                Helpline: +91 7387588963 | Email: promec.india@gmail.com
              </div>
            </div>
          `,
        });
        emailSuccess = true;
      } catch (emailErr: any) {
        console.error("[Fulfillment] Confirmation email exception:", emailErr?.message || emailErr);
      } finally {
        await orderStore.markChannelResult(order.id, "CONF_EMAIL", emailSuccess).catch(() => {});
      }
      }
    }

    // Stage 2: Atomic Delhivery Shipment Creation -> Google Sheet Sync
    if (!resolvedWaybill || options?.force) {
      const canCreateCourier = options?.force
        ? true
        : await orderStore.claimDelhiveryLock(order.id);
      if (!canCreateCourier) {
        console.log(
          `[Fulfillment] Delhivery creation already claimed/completed for ${displayOrderId}.`
        );
        const refreshed = await orderStore.getOrderById(order.id);
        resolvedWaybill = refreshed?.fulfillment?.waybill || "";
        resolvedShipmentId = refreshed?.fulfillment?.shipmentId || resolvedWaybill;
      } else {
        try {
          try {
            const shipResult = await withTimeout(
              createDelhiveryShipment({
                orderId: displayOrderId,
                fullName: order.customer.fullName,
                email: order.customer.email,
                phone: order.customer.phone,
                altPhone: order.customer.altPhone,
                deliveryAddress: order.customer.shippingAddress,
                city: order.customer.city,
                state: order.customer.state,
                pincode: order.customer.pincode,
                product: `${resolvedProductName} (${primaryItem.color || "Yellow"})`,
                quantity: primaryItem.quantity,
                amount: finalTotalInINR,
                paymentMode: isCod ? "COD" : "Pre-paid",
                codAmount: codBalance,
                advanceAmount,
              }),
              12000,
              "Delhivery"
            );

            if (shipResult.success && shipResult.waybill) {
              resolvedWaybill = String(shipResult.waybill);
              resolvedShipmentId = String(shipResult.waybill);
              fulfillmentError = "";
              console.log(`[Fulfillment] Delhivery shipment manifested: ${resolvedWaybill}`);
            } else {
              fulfillmentError = shipResult.error || "No waybill generated";
              console.warn("[Fulfillment] Delhivery creation notice:", fulfillmentError);
            }
          } catch (shipErr: any) {
            fulfillmentError = shipErr?.message || "Delhivery API call failed";
            console.warn("[Fulfillment] Delhivery note:", fulfillmentError);
          }
        } finally {
          await orderStore
            .markDelhiveryResult(
              order.id,
              Boolean(resolvedWaybill),
              resolvedWaybill
                ? {
                    waybill: resolvedWaybill,
                    shipmentId: resolvedShipmentId,
                  }
                : undefined
            )
            .catch(() => {});
        }
      }
    }

    const sheetUrl =
      process.env.GOOGLE_SHEET_PURCHASE_URL ||
      process.env.GOOGLE_SHEET_MAIN_URL ||
      process.env.GOOGLE_SHEET_URL ||
      "https://script.google.com/macros/s/AKfycbznxHf0_VV6TD9BDV37KK27v1bEbgiI-VAxfGMXQV794vLFRahrf0M4wrKasTddjOypVQ/exec";

    if (sheetUrl && (!googleSheetSuccess || options?.force)) {
      const canSyncSheet = options?.force
        ? true
        : await orderStore.claimSheetSyncLock(order.id);
      if (!canSyncSheet) {
        console.log(
          `[Fulfillment] Google Sheet sync already claimed/completed for ${displayOrderId}.`
        );
        const refreshed = await orderStore.getOrderById(order.id);
        googleSheetSuccess = Boolean(refreshed?.fulfillment?.googleSheetSynced);
      } else {
        try {
          const timestamp = new Date().toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "medium",
          });

          const sheetPayload = {
            type: "PURCHASE",
            timestamp,
            orderId: displayOrderId,
            checkoutOrderId: order.id,
            paymentId: order.payment.razorpayPaymentId || "N/A",
            paymentMethod:
              order.payment.method === "COD_ADVANCE"
                ? "10% Cash on Delivery"
                : order.payment.method === "EMI"
                ? "No Cost EMI"
                : "Full Online Payment",
            advanceAmount,
            codBalance,
            codFee: codFeeInINR,
            waybill: resolvedWaybill || "PENDING",
            delhiveryWaybill: resolvedWaybill || "PENDING",
            courier: "Delhivery",
            fullName: order.customer.fullName,
            email: order.customer.email || "N/A",
            phone: order.customer.phone,
            altPhone: order.customer.altPhone || "N/A",
            alternatePhone: order.customer.altPhone || "N/A",
            deliveryAddress: order.customer.shippingAddress,
            city: order.customer.city,
            state: order.customer.state,
            pincode: order.customer.pincode,
            gstNumber: order.customer.gstNumber || "N/A",
            product: `${resolvedProductName} (${primaryItem.color || "Yellow"})`,
            quantity: primaryItem.quantity,
            amount: finalTotalInINR,
            status: isCod ? "10% Advance Paid - COD Balance Pending" : "Paid & Confirmed",
          };

          const sheetRes = await fetch(sheetUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sheetPayload),
            redirect: "follow",
            signal: AbortSignal.timeout(10000),
          });
          const rawText = await sheetRes.text().catch(() => "");
          let parsed: any = null;
          try {
            parsed = rawText ? JSON.parse(rawText) : null;
          } catch {
            parsed = null;
          }
          if (sheetRes.ok && parsed?.success !== false) {
            googleSheetSuccess = true;
            await orderStore.markSheetSyncResult(order.id, true, {
              waybill: resolvedWaybill,
              shipmentId: resolvedShipmentId,
            });
            console.log(`[Fulfillment] Google Sheet logged for ${displayOrderId}`);
          } else {
            await orderStore.markSheetSyncResult(order.id, false);
            console.error("[Fulfillment] Google Sheet non-success response:", sheetRes.status, rawText);
          }
        } catch (sheetErr: any) {
          await orderStore.markSheetSyncResult(order.id, false).catch(() => {});
          console.error("[Fulfillment] Google Sheet sync failed:", sheetErr?.message || sheetErr);
        }
      }
    } else if (sheetUrl && googleSheetSuccess && resolvedWaybill && resolvedWaybill !== order.fulfillment.waybill) {
      try {
        await fetch(sheetUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "UPDATE_WAYBILL",
            orderId: displayOrderId,
            checkoutOrderId: order.id,
            waybill: resolvedWaybill,
            delhiveryWaybill: resolvedWaybill,
            courier: "Delhivery",
            timestamp: new Date().toISOString(),
          }),
          redirect: "follow",
          signal: AbortSignal.timeout(8000),
        });
      } catch (sheetErr: any) {
        console.warn("[Fulfillment] Google Sheet waybill update warning:", sheetErr?.message || sheetErr);
      }
    }

    // Persist invoice & fulfillment fields cleanly onto order
    const latestOrder = (await orderStore.getOrderById(order.id)) || order;
    await orderStore.updateOrder(order.id, {
      invoiceNumber: displayOrderId,
      payment: {
        ...latestOrder.payment,
        invoiceNumber: displayOrderId,
        ...(invoiceId ? { razorpayInvoiceId: invoiceId } : {}),
        ...(invoiceUrl ? { razorpayInvoiceUrl: invoiceUrl } : {}),
      },
    });

    const finalWaybill = resolvedWaybill || latestOrder.fulfillment?.waybill || "";
    const finalStatus = finalWaybill ? "completed" : "failed";

    await orderStore.completeFulfillment(order.id, {
      status: finalStatus,
      waybill: finalWaybill || undefined,
      shipmentId: resolvedShipmentId || latestOrder.fulfillment?.shipmentId,
      googleSheetSynced: googleSheetSuccess || Boolean(latestOrder.fulfillment?.googleSheetSynced),
      emailSent: emailSuccess || Boolean(latestOrder.fulfillment?.emailSent),
      invoiceEmailSent: invoiceEmailSuccess || Boolean(latestOrder.fulfillment?.invoiceEmailSent),
      smsSent: smsSuccess || Boolean(latestOrder.fulfillment?.smsSent),
      whatsappSent: whatsappSuccess || Boolean(latestOrder.fulfillment?.whatsappSent),
      invoiceGenerated: invoiceSuccess || Boolean(latestOrder.fulfillment?.invoiceGenerated),
      error: finalWaybill ? undefined : fulfillmentError || "Delhivery shipment not created",
    });

    return {
      success: true,
      invoiceNumber: displayOrderId,
      waybill: finalWaybill,
      shipmentId: resolvedShipmentId,
      invoiceId,
      invoiceUrl,
      invoiceEmailSent: invoiceEmailSuccess,
      googleSheetSynced: googleSheetSuccess || Boolean(latestOrder.fulfillment?.googleSheetSynced),
      whatsappSent: whatsappSuccess,
      emailSent: emailSuccess,
      smsSent: smsSuccess,
      error: finalWaybill ? undefined : fulfillmentError || undefined,
    };
  } catch (err: any) {
    await orderStore
      .failFulfillment(order.id, err?.message || "Unexpected fulfillment error")
      .catch(() => {});
    throw err;
  }
}
