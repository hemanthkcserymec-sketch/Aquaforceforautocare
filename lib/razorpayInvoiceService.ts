import path from "path";
import fs from "fs";
import nodemailer from "nodemailer";
import Razorpay from "razorpay";
import { PromecOrder, orderStore } from "./orderStore";
import { isMaharashtraState, convertOrderToInvoiceDetails } from "./invoiceUtils";
import { generateInvoiceEmailHtml } from "./invoiceEmailTemplate";

/**
 * Creates a Razorpay GST Invoice (if possible) and ALWAYS dispatches the branded
 * GST Tax Invoice email directly to the customer via Nodemailer SMTP.
 */
export async function generateAndSendRazorpayInvoice({
  order,
  paymentId,
  persist = true,
}: {
  order: PromecOrder;
  paymentId?: string;
  persist?: boolean;
}): Promise<{ invoiceId?: string; invoiceUrl?: string; invoiceEmailSent: boolean } | null> {
  const invoiceDetails = convertOrderToInvoiceDetails(order);
  const invoiceNumber = invoiceDetails.invoiceNumber;
  const custEmail = order.customer?.email?.trim() || "";
  const custName = order.customer?.fullName?.trim() || "Customer";
  const cleanPhone = (order.customer?.phone || "").replace(/\D/g, "");
  const formattedPhone =
    cleanPhone.length === 10 ? `+91${cleanPhone}` : cleanPhone ? `+${cleanPhone}` : "";
  const state = order.customer?.state?.trim() || "Maharashtra";
  const isMH = isMaharashtraState(state);

  let invoiceId: string | undefined = order.payment?.razorpayInvoiceId;
  let invoiceUrl: string | undefined = order.payment?.razorpayInvoiceUrl;

  // 1. Create / Issue Razorpay Invoice if not already created
  const key_id = (
    process.env.RAZORPAY_KEY_ID ||
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
    ""
  ).trim();
  const key_secret = (process.env.RAZORPAY_KEY_SECRET || "").trim();

  if (!invoiceId && key_id && key_secret) {
    const razorpay = new Razorpay({ key_id, key_secret });
    try {
      const orderTotalInINR = Number(order.pricing?.finalTotalInINR || order.pricing?.subtotalInINR || 0);
      const fullStreetAddress = (order.customer?.shippingAddress || "").trim();

      if (
        Number.isFinite(orderTotalInINR) &&
        orderTotalInINR > 0 &&
        custName &&
        formattedPhone &&
        fullStreetAddress &&
        order.customer?.city?.trim() &&
        order.customer?.pincode?.trim()
      ) {
        const primaryItem = (order.items && order.items[0]) || {
          productName: "Cordless AquaForce® 1400 High-pressure Washer System (R)",
          quantity: 1,
        };
        const qty = Math.max(1, Number(primaryItem.quantity) || 1);
        const totalPaise = Math.round(orderTotalInINR * 100);
        const exactPerUnit = totalPaise % qty === 0;

        let line1 = fullStreetAddress;
        let line2 = "";
        if (fullStreetAddress.length > 50) {
          const commaIdx = fullStreetAddress.indexOf(",", 30);
          if (commaIdx !== -1 && commaIdx < 80) {
            line1 = fullStreetAddress.substring(0, commaIdx).trim();
            line2 = fullStreetAddress.substring(commaIdx + 1).trim();
          } else {
            line1 = fullStreetAddress.substring(0, 50).trim();
            line2 = fullStreetAddress.substring(50).trim();
          }
        }

        const taxDescription = isMH
          ? "Includes 1-Year Comprehensive Warranty & Free Express Delivery (HSN: 8424 | CGST @ 9% + SGST @ 9%)"
          : `Includes 1-Year Comprehensive Warranty & Free Express Delivery (HSN: 8424 | IGST @ 18% to ${state})`;

        const rawGstin = order.customer?.gstNumber?.trim().toUpperCase() || "";
        const gstin = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(rawGstin)
          ? rawGstin
          : undefined;

        const invoicePayload: Record<string, any> = {
          type: "invoice",
          invoice_number: invoiceNumber,
          receipt: invoiceNumber,
          description: `Invoice to ${custName} for ${primaryItem.productName}`,
          currency: "INR",
          partial_payment: order.payment?.method === "COD_ADVANCE",
          customer: {
            name: custName,
            ...(custEmail ? { email: custEmail } : {}),
            contact: formattedPhone,
            ...(gstin ? { gstin } : {}),
            billing_address: {
              line1: line1.slice(0, 100),
              ...(line2 ? { line2: line2.slice(0, 100) } : {}),
              city: order.customer.city,
              state,
              zipcode: order.customer.pincode,
              country: "in",
            },
            shipping_address: {
              line1: line1.slice(0, 100),
              ...(line2 ? { line2: line2.slice(0, 100) } : {}),
              city: order.customer.city,
              state,
              zipcode: order.customer.pincode,
              country: "in",
            },
          },
          line_items: [
            {
              name: exactPerUnit
                ? primaryItem.productName || "Cordless AquaForce® 1400 High-pressure Washer System (R)"
                : `${primaryItem.productName || "Cordless AquaForce® 1400"} (Qty ${qty})`,
              description: taxDescription,
              amount: exactPerUnit ? Math.round(totalPaise / qty) : totalPaise,
              currency: "INR",
              quantity: exactPerUnit ? qty : 1,
              hsn_code: "8424",
              tax_rate: 1800,
              tax_inclusive: true,
            },
          ],
          email_notify: 0,
          sms_notify: 0,
          notes: {
            orderId: order.id,
            invoiceNumber,
            paymentId: paymentId || order.payment?.razorpayPaymentId || "",
          },
        };

        let invoice: any;
        try {
          invoice = await (razorpay.invoices as any).create(invoicePayload);
        } catch (createErr: any) {
          const msg = createErr?.error?.description || createErr?.message || "";
          console.warn(
            `[Razorpay Invoice] Invoice create warning (${msg}), retrying with safe fallback...`
          );
          const fallbackPayload: Record<string, any> = { ...invoicePayload };
          if (msg.toLowerCase().includes("invoice_number") || msg.toLowerCase().includes("already")) {
            delete fallbackPayload.invoice_number;
          } else {
            delete fallbackPayload.invoice_number;
          }
          if (msg.toLowerCase().includes("gstin") && fallbackPayload.customer?.gstin) {
            fallbackPayload.customer = { ...fallbackPayload.customer };
            delete fallbackPayload.customer.gstin;
          }
          invoice = await (razorpay.invoices as any).create(fallbackPayload);
        }

        if (invoice?.id) {
          invoiceId = invoice.id;
          invoiceUrl = invoice.short_url || `https://invoices.razorpay.com/v1/l/${invoice.id}`;
          console.log(
            `[Razorpay Invoice] Created Razorpay Invoice: ${invoiceId} (${invoiceNumber})`
          );

          if (invoice.status === "draft") {
            try {
              const issued: any = await (razorpay.invoices as any).issue(invoice.id);
              invoiceUrl = issued?.short_url || invoiceUrl;
            } catch (issueErr: any) {
              console.warn("[Razorpay Invoice] Issue step note:", issueErr?.message || issueErr);
            }
          }
        }
      } else {
        console.warn(
          `[Razorpay Invoice] Incomplete address/total for Razorpay API on ${order.id}; sending direct HTML tax invoice only.`
        );
      }
    } catch (rzpInvErr: any) {
      console.warn(
        "[Razorpay Invoice] Razorpay invoice API warning:",
        rzpInvErr?.error?.description || rzpInvErr?.message || rzpInvErr
      );
    }
  }

  // 2. Direct SMTP Dispatch: ALWAYS send the branded official GST Tax Invoice HTML email
  let invoiceEmailSent = Boolean(order.fulfillment?.invoiceEmailSent);
  if (!invoiceEmailSent && custEmail && custEmail.includes("@")) {
    try {
      const smtpUser = (process.env.SMTP_USER || "").trim();
      const smtpPass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
      if (smtpUser && smtpPass) {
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

        const html = generateInvoiceEmailHtml({
          invoice: invoiceDetails,
          onlineInvoiceUrl: invoiceUrl,
        });

        const amecLogoPath = path.join(process.cwd(), "public", "images", "amec-shield-logo-email.png");
        const rzpLogoPath = path.join(process.cwd(), "public", "images", "razorpay-logo.png");
        const attachments: any[] = [];
        if (fs.existsSync(amecLogoPath)) {
          attachments.push({ filename: "amec-shield-logo.png", path: amecLogoPath, cid: "amecShieldLogo" });
        }
        if (fs.existsSync(rzpLogoPath)) {
          attachments.push({ filename: "razorpay-logo.png", path: rzpLogoPath, cid: "razorpayLogo" });
        }

        await transporter.sendMail({
          from: `"AMEC MOBILITY PRIVATE LIMITED" <${smtpUser}>`,
          to: custEmail,
          subject: `Tax Invoice #${invoiceNumber} - AMEC MOBILITY PRIVATE LIMITED`,
          html,
          attachments,
        });
        invoiceEmailSent = true;
        console.log(
          `[Razorpay Invoice] Sent Tax Invoice ${invoiceNumber} directly via SMTP to ${custEmail}`
        );
      } else {
        console.warn("[Razorpay Invoice] SMTP_USER / SMTP_PASS not set; cannot email tax invoice.");
      }
    } catch (directMailErr: any) {
      console.error(
        "[Razorpay Invoice] Direct tax invoice email failed:",
        directMailErr?.message || directMailErr
      );
    }
  }

  // 3. Persist when invoked standalone (outside executeOrderFulfillment)
  if (persist && (invoiceId || invoiceEmailSent)) {
    const latest = (await orderStore.getOrderById(order.id)) || order;
    await orderStore.updateOrder(order.id, {
      invoiceNumber,
      payment: {
        ...latest.payment,
        invoiceNumber,
        ...(invoiceId ? { razorpayInvoiceId: invoiceId } : {}),
        ...(invoiceUrl ? { razorpayInvoiceUrl: invoiceUrl } : {}),
      },
      fulfillment: {
        ...latest.fulfillment,
        invoiceEmailSent: invoiceEmailSent || latest.fulfillment?.invoiceEmailSent,
        invoiceGenerated: Boolean(invoiceId) || latest.fulfillment?.invoiceGenerated,
      },
    });
  }

  if (!invoiceId && !invoiceEmailSent) return null;

  return {
    invoiceId,
    invoiceUrl,
    invoiceEmailSent,
  };
}
