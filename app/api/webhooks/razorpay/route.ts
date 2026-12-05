import { NextResponse } from "next/server";
import crypto from "crypto";
import Razorpay from "razorpay";
import { orderStore } from "@/lib/orderStore";
import { executeOrderFulfillment } from "@/lib/fulfillment";
import { ensureOrderInvoiceNumber } from "@/lib/orderSequence";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      console.error("[Razorpay Webhook] RAZORPAY_WEBHOOK_SECRET is not configured on server.");
      return NextResponse.json({ error: "Webhook secret is not configured" }, { status: 500 });
    }

    if (!signature) {
      return NextResponse.json({ error: "Missing x-razorpay-signature header" }, { status: 400 });
    }

    // Security Check: Validate that Razorpay actually sent this data
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const isValid =
      expectedSignature.length === signature.length &&
      crypto.timingSafeEqual(Buffer.from(expectedSignature, "utf-8"), Buffer.from(signature, "utf-8"));

    if (!isValid) {
      console.error("[Razorpay Webhook] Webhook signature verification failed.");
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const payload = JSON.parse(rawBody);

    // Initialize Razorpay SDK instance
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "",
      key_secret: process.env.RAZORPAY_KEY_SECRET || "",
    });

    // Only proceed if the event confirms a successful checkout capture
    if (payload.event === "payment.captured" || payload.event === "order.paid") {
      const payment = payload.payload?.payment?.entity;
      const orderEntity = payload.payload?.order?.entity;

      if (payment || orderEntity) {
        // 1. Locate order in internal store
        const rzpOrderId = payment?.order_id || orderEntity?.id;
        let order = rzpOrderId ? await orderStore.getOrderByRazorpayOrderId(rzpOrderId) : null;
        if (!order && payment?.notes?.promecOrderId) {
          order = await orderStore.getOrderById(payment.notes.promecOrderId);
        }
        if (!order && payment?.notes?.razorpayOrderId) {
          order = await orderStore.getOrderByRazorpayOrderId(payment.notes.razorpayOrderId);
        }

        // Auto-recovery: If order not found in store, reconstruct from Razorpay payment & order
        if (!order) {
          try {
            console.warn(`[Razorpay Webhook] Order not found in store for payment ${payment.id}. Auto-reconstructing...`);
            let fetchedRzpOrder: any = null;
            if (rzpOrderId) {
              try {
                fetchedRzpOrder = await razorpay.orders.fetch(rzpOrderId);
              } catch (e) {}
            }

            const notes = fetchedRzpOrder?.notes || payment?.notes || orderEntity?.notes || {};
            const locParts = String(notes.customerLocation || "").split("|").map((s: string) => s.trim());
            const fallbackName = notes.customerName || "";
            const fallbackPhone = notes.customerPhone || (payment?.contact ? payment.contact.replace(/\D/g, "").slice(-10) : "");
            const fallbackEmail = notes.customerEmail || payment?.email || "";
            const fallbackAddress = notes.customerAddress || notes.deliveryAddress || notes.address || "";
            const fallbackCity = notes.customerCity || locParts[0] || notes.city || "";
            const fallbackState = notes.customerState || locParts[1] || notes.state || "";
            const fallbackPincode = notes.customerPincode || locParts[2] || notes.pincode || "";
            const fallbackId = notes.promecOrderId || (rzpOrderId ? `PROMEC-ORD-${rzpOrderId}` : `PROMEC-ORD-${Date.now()}`);

            const amountPaise = Number(payment?.amount || fetchedRzpOrder?.amount || orderEntity?.amount || 0);
            const amountINR = Math.round(amountPaise / 100);
            const orderTotalINR = Number(notes.orderTotalInINR) || amountINR;
            const recoveredQuantity = Math.max(1, Number(notes.quantity) || 1);

            order = {
              id: fallbackId,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              orderStatus: "pending_payment",
              customer: {
                fullName: fallbackName,
                phone: fallbackPhone,
                email: fallbackEmail,
                altPhone: notes.customerAltPhone || undefined,
                gstNumber: notes.customerGst || undefined,
                shippingAddress: fallbackAddress,
                city: fallbackCity,
                state: fallbackState,
                pincode: fallbackPincode,
              },
              items: [
                {
                  productId: "aquaforce-1400",
                  productName: "AquaForce 1400 Cordless High Pressure Washer System",
                  variantId: "with-vacuum",
                  variantName: notes.variantName || "With Vacuum",
                  color: notes.color || "Yellow",
                  quantity: recoveredQuantity,
                  unitPriceInINR: Math.round(orderTotalINR / recoveredQuantity),
                  unitMrpInINR: 44990,
                  totalAmountInINR: orderTotalINR,
                },
              ],
              pricing: {
                subtotalInINR: orderTotalINR,
                discountInINR: 0,
                shippingFeeInINR: 0,
                handlingFeeInINR: 0,
                codFeeInINR: 0,
                finalTotalInINR: orderTotalINR,
                currency: "INR",
              },
              payment: {
                method: (notes.paymentMethod as any) || (amountINR < 10000 ? "COD_ADVANCE" : "FULL_ONLINE"),
                provider: "RAZORPAY",
                status: "pending",
                razorpayOrderId: rzpOrderId,
                amountRequiredInPaise: amountPaise,
                amountPaidInPaise: 0,
                amountDueInPaise: (notes.paymentMethod === "COD_ADVANCE" || amountINR < 10000) ? Math.max(0, orderTotalINR * 100 - amountPaise) : 0,
              },
              fulfillment: {
                status: "pending",
              },
              processedWebhookEvents: [],
            };

            await orderStore.createOrder(order);
            console.log(`[Razorpay Webhook] Successfully auto-reconstructed order ${order.id}.`);
          } catch (recoveryErr: any) {
            console.error("[Razorpay Webhook] Auto-reconstruction failed:", recoveryErr);
          }
        }

        if (order) {
          const headerEventId = request.headers.get("x-razorpay-event-id")?.trim();
          const eventId = `capture:${payment?.id || orderEntity?.id || headerEventId || Date.now()}`;
          const isNewEvent = await orderStore.recordWebhookEvent(order.id, eventId);

          if (isNewEvent) {
            const invoiceNumber = await ensureOrderInvoiceNumber(order.id);
            const discountInPaise = Number(payment?.discount || 0);
            const discountInINR = Math.round(discountInPaise / 100);
            const grossAmountInINR = Math.round(order.payment.amountRequiredInPaise / 100);
            const netSettlementInINR = grossAmountInINR - discountInINR;

            if (order.orderStatus !== "confirmed" || order.payment.status !== "captured") {
              await orderStore.updateOrder(order.id, {
                invoiceNumber,
                orderStatus: "confirmed",
                payment: {
                  ...order.payment,
                  invoiceNumber,
                  status: "captured",
                  mode: payment?.method?.toUpperCase() || order.payment.mode,
                  razorpayPaymentId: payment?.id || order.payment.razorpayPaymentId,
                  amountPaidInPaise: order.payment.amountRequiredInPaise,
                  capturedAt: order.payment.capturedAt || new Date().toISOString(),
                  ...(discountInINR > 0
                    ? {
                        subventionDiscountInINR: discountInINR,
                        netSettlementInINR: netSettlementInINR,
                        isNoCostEmi: true,
                      }
                    : {}),
                },
              });
            }

            // Trigger automated shipping, invoice+email, sheet, sms, and whatsapp confirmation under lock
            await executeOrderFulfillment(order.id);
          }
        }
      }
    } else if (payload.event === "payment.failed") {
      const payment = payload.payload?.payment?.entity;
      const rzpOrderId = payment?.order_id;
      let order = rzpOrderId ? await orderStore.getOrderByRazorpayOrderId(rzpOrderId) : null;
      if (order) {
        await orderStore.updateOrder(order.id, {
          payment: {
            ...order.payment,
            status: "failed",
            failureReason: payment?.error_description || payment?.error_reason || "Payment failed",
          },
        });
      }
    } else if (payload.event === "refund.processed") {
      const payment = payload.payload?.payment?.entity;
      const refund = payload.payload?.refund?.entity;
      const rzpOrderId = payment?.order_id;
      let order = rzpOrderId ? await orderStore.getOrderByRazorpayOrderId(rzpOrderId) : null;
      if (order) {
        await orderStore.updateOrder(order.id, {
          orderStatus: "refunded",
          payment: {
            ...order.payment,
            status: "refunded",
          },
          fulfillment: {
            ...order.fulfillment,
            status: "cancelled",
          },
          refund: {
            refundId: refund?.id || `rfnd_${Date.now()}`,
            amountInPaise: refund?.amount || 0,
            status: "processed",
            refundedAt: new Date().toISOString(),
            reason: refund?.notes?.reason || "Admin refund",
          },
        });
      }
    }

    return NextResponse.json({ status: "success" }, { status: 200 });
  } catch (err: any) {
    console.error("[Razorpay Webhook Error]:", err);
    return NextResponse.json({ error: "Failed processing" }, { status: 500 });
  }
}
