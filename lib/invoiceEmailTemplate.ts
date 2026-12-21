import { COMPANY_DETAILS, formatINR, type InvoiceDetails } from "./invoiceUtils";

function escapeHtml(value?: string): string {
  if (!value) return "";
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatPlain(value: number): string {
  return (Number.isFinite(value) ? value : 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Generates an email-client compliant (Gmail, Outlook, Apple Mail) HTML body
 * that renders the full Tally/GST-compliant Tax Invoice with HSN/SAC Tax Analysis.
 */
export function generateInvoiceEmailHtml({
  invoice,
  onlineInvoiceUrl,
}: {
  invoice: InvoiceDetails;
  onlineInvoiceUrl?: string;
}): string {
  const { customer, pricing } = invoice;
  const webInvoiceUrl = `${(
    process.env.NEXT_PUBLIC_BASE_URL || "https://promectools.in/aquaforceforautocare"
  ).replace(/\/+$/, "")}/invoices/${encodeURIComponent(
    invoice.invoiceNumber || invoice.orderId
  )}?orderId=${encodeURIComponent(invoice.orderId)}`;
  const resolvedRazorpayUrl = onlineInvoiceUrl || invoice.onlineInvoiceUrl;

  const goodsItems = invoice.items.filter((i) => i.hsnSac !== "996812");
  const chargeItems = invoice.items.filter((i) => i.hsnSac === "996812");

  const goodsRowsHtml = goodsItems
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 6px;border-right:1px solid #94a3b8;text-align:center;vertical-align:top;">${item.srNo}</td>
        <td style="padding:8px 6px;border-right:1px solid #94a3b8;vertical-align:top;">
          <strong style="color:#0f172a;">${escapeHtml(item.name)}</strong><br/>
          <span style="color:#475569;font-size:10.5px;">${escapeHtml(item.description)}</span>
        </td>
        <td style="padding:8px 6px;border-right:1px solid #94a3b8;text-align:center;vertical-align:top;font-family:monospace;">${escapeHtml(item.hsnSac)}</td>
        <td style="padding:8px 6px;border-right:1px solid #94a3b8;text-align:center;vertical-align:top;font-weight:700;">${item.qty} ${escapeHtml(item.unitLabel)}</td>
        <td style="padding:8px 6px;border-right:1px solid #94a3b8;text-align:right;vertical-align:top;font-family:monospace;">${formatPlain(item.baseRateExGst)}</td>
        <td style="padding:8px 6px;border-right:1px solid #94a3b8;text-align:center;vertical-align:top;">${escapeHtml(item.unitLabel)}</td>
        <td style="padding:8px 6px;border-right:1px solid #94a3b8;text-align:center;vertical-align:top;">${item.discountPercent > 0 ? `${item.discountPercent} %` : "-"}</td>
        <td style="padding:8px 6px;text-align:right;vertical-align:top;font-weight:700;font-family:monospace;">${formatPlain(item.taxableValue)}</td>
      </tr>
    `
    )
    .join("");

  const chargesRowsHtml = chargeItems
    .map(
      (charge) => `
      <tr>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;font-weight:700;">${escapeHtml(charge.name)}</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:center;font-family:monospace;">${escapeHtml(charge.hsnSac)}</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;text-align:right;font-weight:700;font-family:monospace;">${formatPlain(charge.taxableValue)}</td>
      </tr>
    `
    )
    .join("");

  const outputTaxRowsHtml = pricing.isIntraState
    ? `
      <tr>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;font-weight:700;font-style:italic;">OUTPUT CGST</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;">9</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:center;">%</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;text-align:right;font-weight:700;font-family:monospace;">${formatPlain(pricing.cgst)}</td>
      </tr>
      <tr>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;font-weight:700;font-style:italic;">OUTPUT SGST</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;">9</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:center;">%</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;text-align:right;font-weight:700;font-family:monospace;">${formatPlain(pricing.sgst)}</td>
      </tr>
    `
    : `
      <tr>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;font-weight:700;font-style:italic;">OUTPUT IGST</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;">18</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:center;">%</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;text-align:right;font-weight:700;font-family:monospace;">${formatPlain(pricing.igst)}</td>
      </tr>
    `;

  const roundOffRowHtml =
    pricing.roundOff !== 0
      ? `
      <tr>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;font-weight:700;">ROUND OFF</td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;border-right:1px solid #94a3b8;"></td>
        <td style="padding:4px 6px;text-align:right;font-weight:700;font-family:monospace;">${formatPlain(pricing.roundOff)}</td>
      </tr>
    `
      : "";

  const taxAnalysisRowsHtml = invoice.taxAnalysis
    .map((row) =>
      pricing.isIntraState
        ? `
      <tr style="border-bottom:1px solid #cbd5e1;">
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:center;font-family:monospace;">${escapeHtml(row.hsnSac)}</td>
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(row.taxableValue)}</td>
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:center;">${row.cgstRate}%</td>
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(row.cgst)}</td>
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:center;">${row.sgstRate}%</td>
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(row.sgst)}</td>
        <td style="padding:5px 6px;text-align:right;font-family:monospace;font-weight:700;">${formatPlain(row.totalTax)}</td>
      </tr>
    `
        : `
      <tr style="border-bottom:1px solid #cbd5e1;">
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:center;font-family:monospace;">${escapeHtml(row.hsnSac)}</td>
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(row.taxableValue)}</td>
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:center;">${row.igstRate}%</td>
        <td style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(row.igst)}</td>
        <td style="padding:5px 6px;text-align:right;font-family:monospace;font-weight:700;">${formatPlain(row.totalTax)}</td>
      </tr>
    `
    )
    .join("");

  const razorpayButtonHtml = resolvedRazorpayUrl
    ? `<a href="${escapeHtml(
        resolvedRazorpayUrl
      )}" target="_blank" style="display:inline-block;margin-right:8px;margin-bottom:6px;padding:9px 16px;background:#2563eb;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;border-radius:6px;">View Razorpay Official Invoice</a>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Tax Invoice #${escapeHtml(invoice.invoiceNumber)}</title>
</head>
<body style="margin:0;padding:16px 8px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a;font-size:11px;line-height:1.4;">
  <table width="100%" cellpadding="0" cellspacing="0" style="max-width:740px;margin:0 auto;background:#ffffff;border:1px solid #64748b;border-collapse:collapse;">
    <tr>
      <td colspan="2" style="text-align:center;font-weight:800;font-size:13px;padding:6px 10px;background:#f8fafc;border-bottom:1px solid #64748b;">
        Tax Invoice
      </td>
    </tr>

    <!-- Seller + Consignee + Buyer & Right Metadata -->
    <tr>
      <td width="50%" valign="top" style="border-right:1px solid #64748b;border-bottom:1px solid #64748b;padding:0;">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
          <tr>
            <td style="padding:10px;border-bottom:1px solid #64748b;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="58" valign="top">
                    <img src="cid:amecShieldLogo" alt="AMEC" width="50" height="50" style="display:block;border-radius:4px;" />
                  </td>
                  <td valign="top" style="font-size:10.5px;color:#334155;">
                    <div style="font-size:12.5px;font-weight:800;color:#0f172a;">${escapeHtml(COMPANY_DETAILS.legalName)}</div>
                    <div>${escapeHtml(COMPANY_DETAILS.address)}</div>
                    <div><strong>Contact:</strong> ${escapeHtml(COMPANY_DETAILS.phone)} | <strong>E-Mail:</strong> ${escapeHtml(COMPANY_DETAILS.email)}</div>
                    <div><strong>GSTIN/UIN:</strong> <strong style="color:#0f172a;">${escapeHtml(COMPANY_DETAILS.gstin)}</strong> | <strong>CIN:</strong> ${escapeHtml(COMPANY_DETAILS.cin)}</div>
                    <div><strong>State Name:</strong> ${escapeHtml(COMPANY_DETAILS.stateName)}, <strong>Code:</strong> ${escapeHtml(COMPANY_DETAILS.stateCode)}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:10px;border-bottom:1px solid #64748b;font-size:10.5px;">
              <div style="font-size:10px;font-weight:700;color:#475569;text-transform:uppercase;">Consignee (Ship to)</div>
              ${customer.companyName ? `<div style="font-weight:700;color:#0f172a;">${escapeHtml(customer.companyName)}</div>` : ""}
              <div style="font-weight:700;color:#0f172a;">${escapeHtml(customer.fullName)}</div>
              <div>${escapeHtml(customer.shippingAddress)}</div>
              <div>${escapeHtml(customer.city)}, ${escapeHtml(customer.state)} - ${escapeHtml(customer.pincode)}</div>
              <div>Mo: <strong>${escapeHtml(customer.phone)}</strong>${customer.altPhone ? `, Alt: ${escapeHtml(customer.altPhone)}` : ""}</div>
              ${customer.email ? `<div>${escapeHtml(customer.email)}</div>` : ""}
              ${customer.gstin ? `<div><strong>GSTIN/UIN:</strong> <strong>${escapeHtml(customer.gstin)}</strong></div>` : ""}
              <div>State Name: <strong>${escapeHtml(customer.state)}</strong> &nbsp; Code: <strong>${escapeHtml(customer.stateCode)}</strong></div>
            </td>
          </tr>
          <tr>
            <td style="padding:10px;font-size:10.5px;">
              <div style="font-size:10px;font-weight:700;color:#475569;text-transform:uppercase;">Buyer (Bill to)</div>
              ${customer.companyName ? `<div style="font-weight:700;color:#0f172a;">${escapeHtml(customer.companyName)}</div>` : ""}
              <div style="font-weight:700;color:#0f172a;">${escapeHtml(customer.fullName)}</div>
              <div>${escapeHtml(customer.billingAddress)}</div>
              <div>${escapeHtml(customer.city)}, ${escapeHtml(customer.state)} - ${escapeHtml(customer.pincode)}</div>
              <div>Mo: <strong>${escapeHtml(customer.phone)}</strong></div>
              ${customer.email ? `<div>${escapeHtml(customer.email)}</div>` : ""}
              ${customer.gstin ? `<div><strong>GSTIN/UIN:</strong> <strong>${escapeHtml(customer.gstin)}</strong></div>` : ""}
              <div>State Name: <strong>${escapeHtml(customer.state)}</strong> &nbsp; Code: <strong>${escapeHtml(customer.stateCode)}</strong></div>
            </td>
          </tr>
        </table>
      </td>

      <td width="50%" valign="top" style="border-bottom:1px solid #64748b;padding:0;">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:10.5px;">
          <tr>
            <td width="50%" style="padding:8px;border-right:1px solid #64748b;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Invoice No.</div>
              <strong style="font-family:monospace;font-size:11.5px;color:#0f172a;">${escapeHtml(invoice.invoiceNumber)}</strong>
            </td>
            <td width="50%" style="padding:8px;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Dated</div>
              <strong>${escapeHtml(invoice.issueDate)}</strong>
            </td>
          </tr>
          <tr>
            <td style="padding:8px;border-right:1px solid #64748b;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Delivery Note</div>
              <span style="font-family:monospace;font-size:10px;">${escapeHtml(invoice.orderId)}</span>
            </td>
            <td style="padding:8px;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Mode/Terms of Payment</div>
              <strong>${escapeHtml(invoice.paymentMethod)}</strong>
            </td>
          </tr>
          <tr>
            <td style="padding:8px;border-right:1px solid #64748b;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Buyer's Order No.</div>
              <span style="font-family:monospace;font-size:10px;">${escapeHtml(invoice.razorpayOrderId || invoice.orderId)}</span>
            </td>
            <td style="padding:8px;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Dated</div>
              <strong>${escapeHtml(invoice.paymentDate)}</strong>
            </td>
          </tr>
          <tr>
            <td style="padding:8px;border-right:1px solid #64748b;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Dispatch Doc No.</div>
              <span style="font-family:monospace;">${escapeHtml(invoice.waybill || "Pending Dispatch")}</span>
            </td>
            <td style="padding:8px;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Delivery Note Date</div>
              <strong>${escapeHtml(invoice.issueDate)}</strong>
            </td>
          </tr>
          <tr>
            <td style="padding:8px;border-right:1px solid #64748b;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Dispatched through</div>
              <strong>${escapeHtml(invoice.courier || "Delhivery")}</strong>
            </td>
            <td style="padding:8px;border-bottom:1px solid #64748b;">
              <div style="font-size:9.5px;color:#64748b;">Destination</div>
              <strong style="text-transform:uppercase;">${escapeHtml(customer.city || customer.state)}</strong>
            </td>
          </tr>
          <tr>
            <td colspan="2" style="padding:8px;">
              <div style="font-size:9.5px;color:#64748b;">Payment Reference / Status</div>
              <div style="font-family:monospace;font-size:10px;">
                ${escapeHtml(invoice.paymentId || "Online Verified")} (${escapeHtml(invoice.statusText)})
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <!-- Main Line Items & Output GST Table -->
    <tr>
      <td colspan="2" style="padding:0;border-bottom:1px solid #64748b;">
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:10.5px;">
          <thead>
            <tr style="background:#f8fafc;border-bottom:1px solid #64748b;font-weight:700;color:#334155;">
              <th style="padding:6px;border-right:1px solid #94a3b8;text-align:center;width:34px;">Sl No.</th>
              <th style="padding:6px;border-right:1px solid #94a3b8;text-align:left;">Description of Goods</th>
              <th style="padding:6px;border-right:1px solid #94a3b8;text-align:center;width:62px;">HSN/SAC</th>
              <th style="padding:6px;border-right:1px solid #94a3b8;text-align:center;width:64px;">Quantity</th>
              <th style="padding:6px;border-right:1px solid #94a3b8;text-align:right;width:76px;">Rate</th>
              <th style="padding:6px;border-right:1px solid #94a3b8;text-align:center;width:42px;">per</th>
              <th style="padding:6px;border-right:1px solid #94a3b8;text-align:center;width:54px;">Disc. %</th>
              <th style="padding:6px;text-align:right;width:84px;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${goodsRowsHtml}
            ${chargesRowsHtml}
            ${outputTaxRowsHtml}
            ${roundOffRowHtml}
            <tr style="border-top:1px solid #64748b;background:#f8fafc;font-weight:800;">
              <td style="padding:7px 6px;border-right:1px solid #94a3b8;"></td>
              <td style="padding:7px 6px;border-right:1px solid #94a3b8;text-align:right;">Total</td>
              <td style="padding:7px 6px;border-right:1px solid #94a3b8;"></td>
              <td style="padding:7px 6px;border-right:1px solid #94a3b8;text-align:center;">${invoice.totalQuantity} NOS</td>
              <td style="padding:7px 6px;border-right:1px solid #94a3b8;"></td>
              <td style="padding:7px 6px;border-right:1px solid #94a3b8;"></td>
              <td style="padding:7px 6px;border-right:1px solid #94a3b8;"></td>
              <td style="padding:7px 6px;text-align:right;font-family:monospace;font-size:11.5px;">${formatINR(pricing.totalAmount)}</td>
            </tr>
          </tbody>
        </table>
        <div style="padding:7px 10px;border-top:1px solid #64748b;font-size:10.5px;">
          <table width="100%" cellpadding="0" cellspacing="0">
            <tr>
              <td>Amount Chargeable (in words): <strong>${escapeHtml(invoice.inWords)}</strong></td>
              <td align="right" style="font-size:10px;color:#475569;">E. &amp; O.E</td>
            </tr>
          </table>
        </div>
      </td>
    </tr>

    ${
      invoice.isCod
        ? `
    <tr>
      <td colspan="2" style="padding:8px 10px;background:#fffbeb;border-bottom:1px solid #64748b;font-size:11px;">
        <strong>COD Payment Split:</strong> Online Advance Paid: <strong style="color:#166534;">${formatINR(pricing.advancePaid)}</strong>
        &nbsp;|&nbsp;
        <strong style="color:#b45309;">Balance Payable on Delivery (COD): ${formatINR(pricing.balanceDue)}</strong>
      </td>
    </tr>`
        : ""
    }

    <!-- Tax Analysis Table -->
    <tr>
      <td colspan="2" style="padding:0;border-bottom:1px solid #64748b;">
        <div style="text-align:center;font-weight:700;padding:4px 8px;background:#f8fafc;border-bottom:1px solid #64748b;">
          Tax Analysis
        </div>
        <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:10.5px;">
          <thead>
            ${
              pricing.isIntraState
                ? `
              <tr style="background:#f8fafc;border-bottom:1px solid #94a3b8;font-weight:700;">
                <th rowspan="2" style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:center;">HSN/SAC</th>
                <th rowspan="2" style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:right;">Taxable Value</th>
                <th colspan="2" style="padding:4px 6px;border-right:1px solid #94a3b8;border-bottom:1px solid #94a3b8;text-align:center;">Central Tax (CGST)</th>
                <th colspan="2" style="padding:4px 6px;border-right:1px solid #94a3b8;border-bottom:1px solid #94a3b8;text-align:center;">State Tax (SGST)</th>
                <th rowspan="2" style="padding:5px 6px;text-align:right;">Total Tax Amount</th>
              </tr>
              <tr style="background:#f8fafc;border-bottom:1px solid #64748b;font-weight:700;">
                <th style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:center;">Rate</th>
                <th style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;">Amount</th>
                <th style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:center;">Rate</th>
                <th style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;">Amount</th>
              </tr>
            `
                : `
              <tr style="background:#f8fafc;border-bottom:1px solid #94a3b8;font-weight:700;">
                <th rowspan="2" style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:center;">HSN/SAC</th>
                <th rowspan="2" style="padding:5px 6px;border-right:1px solid #94a3b8;text-align:right;">Taxable Value</th>
                <th colspan="2" style="padding:4px 6px;border-right:1px solid #94a3b8;border-bottom:1px solid #94a3b8;text-align:center;">IGST</th>
                <th rowspan="2" style="padding:5px 6px;text-align:right;">Total Tax Amount</th>
              </tr>
              <tr style="background:#f8fafc;border-bottom:1px solid #64748b;font-weight:700;">
                <th style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:center;">Rate</th>
                <th style="padding:4px 6px;border-right:1px solid #94a3b8;text-align:right;">Amount</th>
              </tr>
            `
            }
          </thead>
          <tbody>
            ${taxAnalysisRowsHtml}
            <tr style="background:#f8fafc;font-weight:800;border-top:1px solid #64748b;">
              <td style="padding:6px;border-right:1px solid #94a3b8;text-align:right;">Total</td>
              <td style="padding:6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(pricing.taxableBase)}</td>
              ${
                pricing.isIntraState
                  ? `
                <td style="padding:6px;border-right:1px solid #94a3b8;"></td>
                <td style="padding:6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(pricing.cgst)}</td>
                <td style="padding:6px;border-right:1px solid #94a3b8;"></td>
                <td style="padding:6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(pricing.sgst)}</td>
              `
                  : `
                <td style="padding:6px;border-right:1px solid #94a3b8;"></td>
                <td style="padding:6px;border-right:1px solid #94a3b8;text-align:right;font-family:monospace;">${formatPlain(pricing.igst)}</td>
              `
              }
              <td style="padding:6px;text-align:right;font-family:monospace;">${formatPlain(pricing.totalTax)}</td>
            </tr>
          </tbody>
        </table>
        <div style="padding:7px 10px;border-top:1px solid #64748b;font-size:10.5px;">
          Tax Amount (in words): <strong>${escapeHtml(invoice.taxAmountInWords)}</strong>
        </div>
      </td>
    </tr>

    <!-- Declaration & Bank Details -->
    <tr>
      <td width="50%" valign="top" style="padding:10px;border-right:1px solid #64748b;border-bottom:1px solid #64748b;font-size:10px;color:#334155;">
        <div style="font-weight:700;color:#0f172a;font-size:11px;">Declaration</div>
        <div style="font-weight:700;margin-top:2px;">Terms &amp; Conditions</div>
        <div style="margin-top:3px;line-height:1.45;">${escapeHtml(COMPANY_DETAILS.declaration)}</div>
      </td>
      <td width="50%" valign="top" style="padding:10px;border-bottom:1px solid #64748b;font-size:10.5px;">
        <div style="font-weight:700;color:#0f172a;font-size:11px;margin-bottom:4px;">Company's Bank Details</div>
        <div>A/c Holder's Name: <strong>${escapeHtml(COMPANY_DETAILS.bank.accountHolder)}</strong></div>
        <div>Bank Name: <strong>${escapeHtml(COMPANY_DETAILS.bank.bankName)}</strong></div>
        <div>A/c No.: <strong style="font-family:monospace;">${escapeHtml(COMPANY_DETAILS.bank.accountNo)}</strong></div>
        <div>Branch &amp; IFS Code: <strong>${escapeHtml(COMPANY_DETAILS.bank.branchAndIfsc)}</strong></div>
        <div style="text-align:right;margin-top:14px;">
          <strong>for ${escapeHtml(COMPANY_DETAILS.legalName)}</strong>
          <div style="margin-top:18px;font-size:10px;color:#475569;">Authorised Signatory (Digitally Verified)</div>
        </div>
      </td>
    </tr>

    <!-- Action Links & Footer -->
    <tr>
      <td colspan="2" style="padding:10px 12px;background:#f8fafc;text-align:center;">
        <div style="margin-bottom:8px;">
          ${razorpayButtonHtml}
          <a href="${escapeHtml(webInvoiceUrl)}" target="_blank" style="display:inline-block;margin-bottom:6px;padding:9px 16px;background:#0f172a;color:#ffffff;text-decoration:none;font-size:12px;font-weight:700;border-radius:6px;">
            Print / Download Tax Invoice PDF
          </a>
        </div>
        <div style="font-size:10px;color:#64748b;">
          This is a Computer Generated Invoice &bull; Helpline: ${escapeHtml(COMPANY_DETAILS.helpline)} &bull; Email: ${escapeHtml(COMPANY_DETAILS.supportEmail)}
        </div>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
