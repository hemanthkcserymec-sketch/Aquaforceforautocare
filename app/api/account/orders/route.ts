import { NextResponse } from "next/server";
import { orderStore, PromecOrder } from "@/lib/orderStore";
import { DELHIVERY_API_TOKEN } from "@/lib/delhivery";
import {
  fetchFederatedGigOrderById,
  fetchFederatedGigOrdersByPhone,
  mergeAndSortOrders,
} from "@/lib/masterFederation";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const orderIdParam = searchParams.get("orderId");

    if (orderIdParam) {
      const lookupId = orderIdParam.trim();
      let order = await orderStore.getOrderById(lookupId);
      if (!order) {
        order = await orderStore.getOrderByRazorpayOrderId(lookupId);
      }

      if (!order) {
        const federated = await fetchFederatedGigOrderById(lookupId);
        if (federated?.order) {
          return NextResponse.json({
            success: true,
            order: federated.order,
            tracking: federated.tracking,
          });
        }
      }

      if (!order) {
        const key_id = (
          process.env.RAZORPAY_KEY_ID ||
          process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
          ""
        ).trim();
        const key_secret = (process.env.RAZORPAY_KEY_SECRET || "").trim();
        if (key_id && key_secret) {
          try {
            const auth = "Basic " + Buffer.from(`${key_id}:${key_secret}`).toString("base64");
            let rzpInv: any = null;
            if (lookupId.startsWith("inv_")) {
              const r = await fetch(`https://api.razorpay.com/v1/invoices/${encodeURIComponent(lookupId)}`, {
                headers: { Authorization: auth },
              });
              if (r.ok) rzpInv = await r.json();
            } else {
              const r = await fetch("https://api.razorpay.com/v1/invoices?count=50", {
                headers: { Authorization: auth },
              });
              if (r.ok) {
                const invData = await r.json();
                rzpInv = (invData.items || []).find(
                  (inv: any) =>
                    inv.id === lookupId ||
                    inv.invoice_number === lookupId ||
                    inv.order_id === lookupId
                );
              }
            }

            if (rzpInv?.customer_details) {
              const cd = rzpInv.customer_details;
              const addr = cd.shipping_address || cd.billing_address || {};
              const item0 = rzpInv.line_items?.[0] || {};
              const totalINR = Math.round(Number(rzpInv.amount || item0.amount || 3799900) / 100);
              const recoveredOrder: PromecOrder = {
                id: rzpInv.notes?.orderId || rzpInv.receipt || lookupId,
                invoiceNumber: rzpInv.invoice_number || lookupId,
                createdAt: rzpInv.issued_at
                  ? new Date(rzpInv.issued_at * 1000).toISOString()
                  : new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                orderStatus: "confirmed",
                customer: {
                  fullName: cd.name || cd.customer_name || "Customer",
                  phone: cd.contact || cd.customer_contact || "",
                  email: cd.email || cd.customer_email || "",
                  shippingAddress:
                    [addr.line1, addr.line2].filter(Boolean).join(", ") || "Delivery Address",
                  city: addr.city || "",
                  state: addr.state || "Maharashtra",
                  pincode: addr.zipcode || "",
                  gstNumber: cd.gstin || undefined,
                },
                items: [
                  {
                    productId: "aquaforce-1400",
                    productName:
                      item0.name || "Cordless AquaForce® 1400 High-pressure Washer System",
                    variantId: "with-vacuum",
                    variantName: "With Vacuum Kit",
                    color: "Yellow",
                    quantity: item0.quantity || 1,
                    unitPriceInINR: totalINR,
                    unitMrpInINR: totalINR,
                    totalAmountInINR: totalINR,
                  },
                ],
                pricing: {
                  subtotalInINR: totalINR,
                  discountInINR: 0,
                  shippingFeeInINR: 0,
                  handlingFeeInINR: 0,
                  codFeeInINR: 0,
                  finalTotalInINR: totalINR,
                  currency: "INR",
                },
                payment: {
                  method: "FULL_ONLINE",
                  provider: "RAZORPAY",
                  status: "captured",
                  razorpayOrderId: rzpInv.order_id || undefined,
                  invoiceNumber: rzpInv.invoice_number || undefined,
                  razorpayInvoiceId: rzpInv.id,
                  razorpayInvoiceUrl: rzpInv.short_url,
                  amountRequiredInPaise: rzpInv.amount || totalINR * 100,
                  amountPaidInPaise: rzpInv.amount_paid || rzpInv.amount || totalINR * 100,
                  amountDueInPaise: rzpInv.amount_due || 0,
                },
                fulfillment: {
                  status: "completed",
                },
                processedWebhookEvents: [],
              };
              order = recoveredOrder;
            }
          } catch (recoverErr) {
            console.warn("[Retail Order Lookup] Razorpay fallback failed:", recoverErr);
          }
        }
      }

      if (!order) {
        return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
      }

      let trackingData: any = null;
      const waybill = order.fulfillment?.waybill;
      if (waybill && DELHIVERY_API_TOKEN) {
        try {
          const url = `https://track.delhivery.com/api/v1/packages/json/?waybill=${waybill}&token=${DELHIVERY_API_TOKEN}`;
          const res = await fetch(url, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
            next: { revalidate: 60 },
          });
          if (res.ok) {
            const data = await res.json();
            const pkg = data?.ShipmentData?.[0]?.Shipment;
            if (pkg) {
              trackingData = {
                status: pkg.Status?.Status || "In Transit",
                statusDateTime: pkg.Status?.StatusDateTime || "",
                destination: pkg.Destination || order.customer.city,
                origin: pkg.Origin || "Nagpur Main Hub",
                expectedDeliveryDate: pkg.ExpectedDeliveryDate || "",
                scans: pkg.Scans || [],
                waybill: pkg.AWB || waybill,
                orderType: pkg.OrderType || (order.payment.method === "COD_ADVANCE" ? "COD" : "Prepaid"),
              };
            }
          }
        } catch {}
      }

      return NextResponse.json({ success: true, order, tracking: trackingData });
    }

    const phone = searchParams.get("phone");
    if (!phone) {
      return NextResponse.json(
        { success: false, error: "Phone number or orderId is required" },
        { status: 400 }
      );
    }

    const cleanPhone = phone.replace(/\D/g, "").slice(-10);
    if (!cleanPhone || cleanPhone.length !== 10) {
      return NextResponse.json(
        { success: false, error: "Valid 10-digit phone number is required" },
        { status: 400 }
      );
    }

    const [autocareOrders, gigOrders] = await Promise.all([
      orderStore.getOrdersByPhone(cleanPhone),
      fetchFederatedGigOrdersByPhone(cleanPhone),
    ]);
    const orders = mergeAndSortOrders(autocareOrders, gigOrders);
    return NextResponse.json({
      success: true,
      orders,
      count: orders.length,
    });
  } catch (error: any) {
    console.error("Error in /api/account/orders:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to fetch customer orders" },
      { status: 500 }
    );
  }
}
