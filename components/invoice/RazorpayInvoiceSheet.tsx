"use client";

import React from "react";
import { COMPANY_DETAILS, formatINR, type InvoiceDetails } from "@/lib/invoiceUtils";

interface RazorpayInvoiceSheetProps {
  invoice: InvoiceDetails;
  className?: string;
}

function formatAmountPlain(val: number): string {
  return (Number.isFinite(val) ? val : 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export default function RazorpayInvoiceSheet({
  invoice,
  className = "",
}: RazorpayInvoiceSheetProps) {
  const { customer, pricing } = invoice;
  const goodsItems = invoice.items.filter((i) => i.hsnSac !== "996812");
  const chargeItems = invoice.items.filter((i) => i.hsnSac === "996812");

  return (
    <div
      id="razorpay-tax-invoice-sheet"
      className={`bg-white text-slate-900 border border-slate-400 shadow-sm overflow-hidden text-[11px] leading-snug print:border-slate-700 print:shadow-none ${className}`}
    >
      {/* Document Title */}
      <div className="text-center font-bold text-sm py-1.5 border-b border-slate-400 bg-slate-50 tracking-wide">
        Tax Invoice
      </div>

      {/* Top Seller + Invoice Metadata Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-400">
        {/* Left: Seller + Consignee + Buyer */}
        <div className="md:border-r border-slate-400 divide-y divide-slate-400">
          {/* Seller Block */}
          <div className="p-3 flex items-start gap-3">
            <img
              src="/aquaforceforautocare/images/amec-shield-logo.webp"
              alt="AMEC Mobility"
              className="w-14 h-14 object-contain shrink-0"
            />
            <div className="space-y-0.5">
              <h1 className="text-[13px] font-extrabold text-slate-900 tracking-tight">
                {COMPANY_DETAILS.legalName}
              </h1>
              <p className="text-[10.5px] text-slate-700">{COMPANY_DETAILS.address}</p>
              <p className="text-[10.5px] text-slate-700">
                <span className="font-semibold">Contact:</span> {COMPANY_DETAILS.phone} &nbsp;|&nbsp;{" "}
                <span className="font-semibold">E-Mail:</span> {COMPANY_DETAILS.email}
              </p>
              <p className="text-[10.5px] text-slate-800">
                <span className="font-semibold">GSTIN/UIN:</span>{" "}
                <span className="font-bold">{COMPANY_DETAILS.gstin}</span> &nbsp;|&nbsp;{" "}
                <span className="font-semibold">CIN:</span> {COMPANY_DETAILS.cin}
              </p>
              <p className="text-[10.5px] text-slate-700">
                <span className="font-semibold">State Name:</span> {COMPANY_DETAILS.stateName},{" "}
                <span className="font-semibold">Code:</span> {COMPANY_DETAILS.stateCode}
              </p>
            </div>
          </div>

          {/* Consignee (Ship to) */}
          <div className="p-3 space-y-0.5">
            <p className="text-[10px] font-bold text-slate-600 uppercase">Consignee (Ship to)</p>
            {customer.companyName && (
              <p className="font-bold text-slate-900">{customer.companyName}</p>
            )}
            <p className="font-bold text-slate-900">{customer.fullName}</p>
            <p className="text-slate-700">{customer.shippingAddress}</p>
            <p className="text-slate-700">
              {customer.city}, {customer.state} - {customer.pincode}
            </p>
            <p className="text-slate-700">
              Mo: <span className="font-semibold">{customer.phone}</span>
              {customer.altPhone ? `, Alt: ${customer.altPhone}` : ""}
            </p>
            {customer.email && <p className="text-slate-700">{customer.email}</p>}
            {customer.gstin && (
              <p className="text-slate-900">
                <span className="font-semibold">GSTIN/UIN:</span>{" "}
                <span className="font-bold">{customer.gstin}</span>
              </p>
            )}
            <p className="text-slate-800">
              State Name: <span className="font-semibold">{customer.state}</span> &nbsp;&nbsp; Code:{" "}
              <span className="font-semibold">{customer.stateCode}</span>
            </p>
          </div>

          {/* Buyer (Bill to) */}
          <div className="p-3 space-y-0.5">
            <p className="text-[10px] font-bold text-slate-600 uppercase">Buyer (Bill to)</p>
            {customer.companyName && (
              <p className="font-bold text-slate-900">{customer.companyName}</p>
            )}
            <p className="font-bold text-slate-900">{customer.fullName}</p>
            <p className="text-slate-700">{customer.billingAddress}</p>
            <p className="text-slate-700">
              {customer.city}, {customer.state} - {customer.pincode}
            </p>
            <p className="text-slate-700">
              Mo: <span className="font-semibold">{customer.phone}</span>
            </p>
            {customer.email && <p className="text-slate-700">{customer.email}</p>}
            {customer.gstin && (
              <p className="text-slate-900">
                <span className="font-semibold">GSTIN/UIN:</span>{" "}
                <span className="font-bold">{customer.gstin}</span>
              </p>
            )}
            <p className="text-slate-800">
              State Name: <span className="font-semibold">{customer.state}</span> &nbsp;&nbsp; Code:{" "}
              <span className="font-semibold">{customer.stateCode}</span>
            </p>
          </div>
        </div>

        {/* Right: Invoice Metadata Grid */}
        <div className="grid grid-cols-2 auto-rows-min divide-y divide-slate-400">
          <div className="p-2.5 border-r border-slate-400">
            <div className="text-[10px] text-slate-500">Invoice No.</div>
            <div className="font-bold text-slate-900 font-mono text-xs">{invoice.invoiceNumber}</div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] text-slate-500">Dated</div>
            <div className="font-bold text-slate-900">{invoice.issueDate}</div>
          </div>

          <div className="p-2.5 border-r border-slate-400">
            <div className="text-[10px] text-slate-500">Delivery Note</div>
            <div className="font-mono text-[10.5px] text-slate-800 break-all">{invoice.orderId}</div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] text-slate-500">Mode/Terms of Payment</div>
            <div className="font-semibold text-slate-900">{invoice.paymentMethod}</div>
          </div>

          <div className="p-2.5 border-r border-slate-400">
            <div className="text-[10px] text-slate-500">Buyer&apos;s Order No.</div>
            <div className="font-mono text-[10.5px] text-slate-800 break-all">
              {invoice.razorpayOrderId || invoice.orderId}
            </div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] text-slate-500">Dated</div>
            <div className="font-semibold text-slate-900">{invoice.paymentDate}</div>
          </div>

          <div className="p-2.5 border-r border-slate-400">
            <div className="text-[10px] text-slate-500">Dispatch Doc No.</div>
            <div className="font-mono text-[10.5px] text-slate-800">
              {invoice.waybill || "Generating"}
            </div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] text-slate-500">Delivery Note Date</div>
            <div className="font-semibold text-slate-900">{invoice.issueDate}</div>
          </div>

          <div className="p-2.5 border-r border-slate-400">
            <div className="text-[10px] text-slate-500">Dispatched through</div>
            <div className="font-semibold text-slate-900">{invoice.courier || "Delhivery"}</div>
          </div>
          <div className="p-2.5">
            <div className="text-[10px] text-slate-500">Destination</div>
            <div className="font-bold text-slate-900 uppercase">
              {customer.city || customer.state}
            </div>
          </div>

          <div className="col-span-2 p-2.5">
            <div className="text-[10px] text-slate-500">Payment Reference / Status</div>
            <div className="flex flex-wrap items-center justify-between gap-2 mt-0.5">
              <span className="font-mono text-[10.5px] text-slate-800">
                {invoice.paymentId || "Online Verified"}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                  invoice.isCod
                    ? "bg-amber-100 text-amber-900"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {invoice.statusText}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Itemized Goods & Output GST Table */}
      <div className="overflow-x-auto border-b border-slate-400">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-400 text-[10.5px] font-bold text-slate-700">
              <th className="py-1.5 px-2 border-r border-slate-400 w-10 text-center">Sl No.</th>
              <th className="py-1.5 px-2 border-r border-slate-400">Description of Goods</th>
              <th className="py-1.5 px-2 border-r border-slate-400 w-20 text-center">HSN/SAC</th>
              <th className="py-1.5 px-2 border-r border-slate-400 w-20 text-center">Quantity</th>
              <th className="py-1.5 px-2 border-r border-slate-400 w-24 text-right">Rate</th>
              <th className="py-1.5 px-2 border-r border-slate-400 w-14 text-center">per</th>
              <th className="py-1.5 px-2 border-r border-slate-400 w-16 text-center">Disc. %</th>
              <th className="py-1.5 px-2 w-28 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {goodsItems.map((item) => (
              <tr key={item.srNo} className="align-top">
                <td className="py-2.5 px-2 border-r border-slate-400 text-center">{item.srNo}</td>
                <td className="py-2.5 px-2 border-r border-slate-400">
                  <div className="font-bold text-slate-900">{item.name}</div>
                  <div className="text-[10.5px] text-slate-600 pl-2">{item.description}</div>
                </td>
                <td className="py-2.5 px-2 border-r border-slate-400 text-center font-mono">
                  {item.hsnSac}
                </td>
                <td className="py-2.5 px-2 border-r border-slate-400 text-center font-bold">
                  {item.qty} {item.unitLabel}
                </td>
                <td className="py-2.5 px-2 border-r border-slate-400 text-right font-mono">
                  {formatAmountPlain(item.baseRateExGst)}
                </td>
                <td className="py-2.5 px-2 border-r border-slate-400 text-center">
                  {item.unitLabel}
                </td>
                <td className="py-2.5 px-2 border-r border-slate-400 text-center">
                  {item.discountPercent > 0 ? `${item.discountPercent} %` : "-"}
                </td>
                <td className="py-2.5 px-2 text-right font-bold font-mono">
                  {formatAmountPlain(item.taxableValue)}
                </td>
              </tr>
            ))}

            {chargeItems.map((charge) => (
              <tr key={charge.srNo}>
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400 text-right font-bold text-slate-800">
                  {charge.name}
                </td>
                <td className="py-1 px-2 border-r border-slate-400 text-center font-mono">
                  {charge.hsnSac}
                </td>
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 text-right font-bold font-mono">
                  {formatAmountPlain(charge.taxableValue)}
                </td>
              </tr>
            ))}

            {/* Output Tax Bifurcation Rows */}
            {pricing.isIntraState ? (
              <>
                <tr>
                  <td className="py-1 px-2 border-r border-slate-400" />
                  <td className="py-1 px-2 border-r border-slate-400 text-right font-bold italic text-slate-900">
                    OUTPUT CGST
                  </td>
                  <td className="py-1 px-2 border-r border-slate-400" />
                  <td className="py-1 px-2 border-r border-slate-400" />
                  <td className="py-1 px-2 border-r border-slate-400 text-right">9</td>
                  <td className="py-1 px-2 border-r border-slate-400 text-center">%</td>
                  <td className="py-1 px-2 border-r border-slate-400" />
                  <td className="py-1 px-2 text-right font-bold font-mono">
                    {formatAmountPlain(pricing.cgst)}
                  </td>
                </tr>
                <tr>
                  <td className="py-1 px-2 border-r border-slate-400" />
                  <td className="py-1 px-2 border-r border-slate-400 text-right font-bold italic text-slate-900">
                    OUTPUT SGST
                  </td>
                  <td className="py-1 px-2 border-r border-slate-400" />
                  <td className="py-1 px-2 border-r border-slate-400" />
                  <td className="py-1 px-2 border-r border-slate-400 text-right">9</td>
                  <td className="py-1 px-2 border-r border-slate-400 text-center">%</td>
                  <td className="py-1 px-2 border-r border-slate-400" />
                  <td className="py-1 px-2 text-right font-bold font-mono">
                    {formatAmountPlain(pricing.sgst)}
                  </td>
                </tr>
              </>
            ) : (
              <tr>
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400 text-right font-bold italic text-slate-900">
                  OUTPUT IGST
                </td>
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400 text-right">18</td>
                <td className="py-1 px-2 border-r border-slate-400 text-center">%</td>
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 text-right font-bold font-mono">
                  {formatAmountPlain(pricing.igst)}
                </td>
              </tr>
            )}

            {pricing.roundOff !== 0 && (
              <tr>
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400 text-right font-bold text-slate-800">
                  ROUND OFF
                </td>
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 border-r border-slate-400" />
                <td className="py-1 px-2 text-right font-bold font-mono">
                  {formatAmountPlain(pricing.roundOff)}
                </td>
              </tr>
            )}

            {/* Grand Total Row */}
            <tr className="border-t border-slate-400 bg-slate-50 font-bold">
              <td className="py-2 px-2 border-r border-slate-400" />
              <td className="py-2 px-2 border-r border-slate-400 text-right">Total</td>
              <td className="py-2 px-2 border-r border-slate-400" />
              <td className="py-2 px-2 border-r border-slate-400 text-center">
                {invoice.totalQuantity} NOS
              </td>
              <td className="py-2 px-2 border-r border-slate-400" />
              <td className="py-2 px-2 border-r border-slate-400" />
              <td className="py-2 px-2 border-r border-slate-400" />
              <td className="py-2 px-2 text-right font-mono text-xs text-slate-900">
                {formatINR(pricing.totalAmount)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Amount Chargeable in Words */}
        <div className="px-3 py-2 border-t border-slate-400 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-slate-600">Amount Chargeable (in words): </span>
            <span className="font-bold text-slate-900">{invoice.inWords}</span>
          </div>
          <span className="text-[10px] font-semibold text-slate-600">E. &amp; O.E</span>
        </div>
      </div>

      {/* COD Payment Split Banner (if applicable) */}
      {invoice.isCod && (
        <div className="px-3 py-2 bg-amber-50 border-b border-slate-400 flex flex-wrap items-center justify-between gap-3 text-[11px]">
          <span className="font-bold text-amber-900">
            COD Payment Split — Online Advance Paid:{" "}
            <span className="text-emerald-800">{formatINR(pricing.advancePaid)}</span>
          </span>
          <span className="font-extrabold text-amber-900">
            Balance Payable on Delivery (COD): {formatINR(pricing.balanceDue)}
          </span>
        </div>
      )}

      {/* HSN/SAC Tax Analysis Table */}
      <div className="overflow-x-auto border-b border-slate-400">
        <div className="text-center font-bold py-1 bg-slate-50 border-b border-slate-400 text-[11px]">
          Tax Analysis
        </div>
        <table className="w-full border-collapse text-left">
          <thead>
            {pricing.isIntraState ? (
              <>
                <tr className="bg-slate-50 border-b border-slate-400 text-[10px] font-bold text-slate-700">
                  <th rowSpan={2} className="py-1.5 px-2 border-r border-slate-400 text-center">
                    HSN/SAC
                  </th>
                  <th rowSpan={2} className="py-1.5 px-2 border-r border-slate-400 text-right">
                    Taxable Value
                  </th>
                  <th colSpan={2} className="py-1 px-2 border-r border-slate-400 text-center border-b">
                    Central Tax (CGST)
                  </th>
                  <th colSpan={2} className="py-1 px-2 border-r border-slate-400 text-center border-b">
                    State Tax (SGST)
                  </th>
                  <th rowSpan={2} className="py-1.5 px-2 text-right">
                    Total Tax Amount
                  </th>
                </tr>
                <tr className="bg-slate-50 border-b border-slate-400 text-[10px] font-bold text-slate-700">
                  <th className="py-1 px-2 border-r border-slate-400 text-center">Rate</th>
                  <th className="py-1 px-2 border-r border-slate-400 text-right">Amount</th>
                  <th className="py-1 px-2 border-r border-slate-400 text-center">Rate</th>
                  <th className="py-1 px-2 border-r border-slate-400 text-right">Amount</th>
                </tr>
              </>
            ) : (
              <>
                <tr className="bg-slate-50 border-b border-slate-400 text-[10px] font-bold text-slate-700">
                  <th rowSpan={2} className="py-1.5 px-2 border-r border-slate-400 text-center">
                    HSN/SAC
                  </th>
                  <th rowSpan={2} className="py-1.5 px-2 border-r border-slate-400 text-right">
                    Taxable Value
                  </th>
                  <th colSpan={2} className="py-1 px-2 border-r border-slate-400 text-center border-b">
                    IGST
                  </th>
                  <th rowSpan={2} className="py-1.5 px-2 text-right">
                    Total Tax Amount
                  </th>
                </tr>
                <tr className="bg-slate-50 border-b border-slate-400 text-[10px] font-bold text-slate-700">
                  <th className="py-1 px-2 border-r border-slate-400 text-center">Rate</th>
                  <th className="py-1 px-2 border-r border-slate-400 text-right">Amount</th>
                </tr>
              </>
            )}
          </thead>
          <tbody>
            {invoice.taxAnalysis.map((row) => (
              <tr key={row.hsnSac} className="border-b border-slate-300">
                <td className="py-1.5 px-2 border-r border-slate-400 text-center font-mono">
                  {row.hsnSac}
                </td>
                <td className="py-1.5 px-2 border-r border-slate-400 text-right font-mono">
                  {formatAmountPlain(row.taxableValue)}
                </td>
                {pricing.isIntraState ? (
                  <>
                    <td className="py-1.5 px-2 border-r border-slate-400 text-center">
                      {row.cgstRate}%
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-400 text-right font-mono">
                      {formatAmountPlain(row.cgst)}
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-400 text-center">
                      {row.sgstRate}%
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-400 text-right font-mono">
                      {formatAmountPlain(row.sgst)}
                    </td>
                  </>
                ) : (
                  <>
                    <td className="py-1.5 px-2 border-r border-slate-400 text-center">
                      {row.igstRate}%
                    </td>
                    <td className="py-1.5 px-2 border-r border-slate-400 text-right font-mono">
                      {formatAmountPlain(row.igst)}
                    </td>
                  </>
                )}
                <td className="py-1.5 px-2 text-right font-mono font-semibold">
                  {formatAmountPlain(row.totalTax)}
                </td>
              </tr>
            ))}

            {/* Tax Analysis Total Row */}
            <tr className="bg-slate-50 font-bold border-t border-slate-400">
              <td className="py-1.5 px-2 border-r border-slate-400 text-right">Total</td>
              <td className="py-1.5 px-2 border-r border-slate-400 text-right font-mono">
                {formatAmountPlain(pricing.taxableBase)}
              </td>
              {pricing.isIntraState ? (
                <>
                  <td className="py-1.5 px-2 border-r border-slate-400" />
                  <td className="py-1.5 px-2 border-r border-slate-400 text-right font-mono">
                    {formatAmountPlain(pricing.cgst)}
                  </td>
                  <td className="py-1.5 px-2 border-r border-slate-400" />
                  <td className="py-1.5 px-2 border-r border-slate-400 text-right font-mono">
                    {formatAmountPlain(pricing.sgst)}
                  </td>
                </>
              ) : (
                <>
                  <td className="py-1.5 px-2 border-r border-slate-400" />
                  <td className="py-1.5 px-2 border-r border-slate-400 text-right font-mono">
                    {formatAmountPlain(pricing.igst)}
                  </td>
                </>
              )}
              <td className="py-1.5 px-2 text-right font-mono">
                {formatAmountPlain(pricing.totalTax)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Tax Amount in Words */}
        <div className="px-3 py-2 border-t border-slate-400">
          <span className="text-slate-600">Tax Amount (in words): </span>
          <span className="font-bold text-slate-900">{invoice.taxAmountInWords}</span>
        </div>
      </div>

      {/* Declaration & Company Bank Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-b border-slate-400">
        <div className="p-3 md:border-r border-slate-400 space-y-1">
          <div className="font-bold text-slate-900">Declaration</div>
          <div className="font-semibold text-slate-700 text-[10.5px]">Terms &amp; Conditions</div>
          <p className="text-[10.5px] text-slate-700 leading-relaxed">
            {COMPANY_DETAILS.declaration}
          </p>
        </div>

        <div className="p-3 space-y-1">
          <div className="font-bold text-slate-900">Company&apos;s Bank Details</div>
          <div className="grid grid-cols-[115px_1fr] gap-y-0.5 text-[10.5px]">
            <span className="text-slate-600">A/c Holder&apos;s Name:</span>
            <span className="font-bold text-slate-900">{COMPANY_DETAILS.bank.accountHolder}</span>
            <span className="text-slate-600">Bank Name:</span>
            <span className="font-bold text-slate-900">{COMPANY_DETAILS.bank.bankName}</span>
            <span className="text-slate-600">A/c No.:</span>
            <span className="font-bold text-slate-900 font-mono">
              {COMPANY_DETAILS.bank.accountNo}
            </span>
            <span className="text-slate-600">Branch &amp; IFS Code:</span>
            <span className="font-bold text-slate-900">{COMPANY_DETAILS.bank.branchAndIfsc}</span>
          </div>

          <div className="pt-4 text-right">
            <div className="font-bold text-slate-900">for {COMPANY_DETAILS.legalName}</div>
            <div className="mt-4 text-[10.5px] font-semibold text-slate-700">
              Authorised Signatory (Digitally Verified)
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="text-center py-2 px-3 bg-slate-50 text-[10.5px] text-slate-600">
        This is a Computer Generated Invoice
      </div>
    </div>
  );
}
