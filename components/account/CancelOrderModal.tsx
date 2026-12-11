"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Info, Truck } from "lucide-react";
import { PromecOrder } from "@/lib/orderStore";

interface CancelOrderModalProps {
  order: PromecOrder | null;
  isOpen: boolean;
  customerPhone: string;
  onClose: () => void;
  onOrderCancelled: (updatedOrder: PromecOrder) => void;
}

const CANCELLATION_REASONS = [
  { id: "MISTAKE", label: "Ordered by mistake or placed a duplicate" },
  { id: "DELAY", label: "Delivery is taking too long" },
  { id: "ADDRESS_CHANGE", label: "Need to change delivery or contact details" },
  { id: "FOUND_ALTERNATIVE", label: "Bought another product" },
  { id: "FINANCIAL", label: "Financial or personal reasons" },
  { id: "OTHER", label: "Other reason" },
];

export default function CancelOrderModal({
  order,
  isOpen,
  customerPhone,
  onClose,
  onOrderCancelled,
}: CancelOrderModalProps) {
  const [selectedReason, setSelectedReason] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedReason("");
    setNotes("");
    setError("");
    setSuccessMessage(null);
  }, [isOpen, order?.id]);

  if (!isOpen || !order) return null;

  const displayId = order.invoiceNumber || order.payment?.invoiceNumber || order.id;
  const isShipped = order.orderStatus === "shipped" || Boolean(order.fulfillment?.waybill);
  const waybill = order.fulfillment?.waybill || "";
  const isCod = order.payment?.method === "COD_ADVANCE";
  const amountPaidInINR = Math.round((order.payment?.amountPaidInPaise || 0) / 100);

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReason) {
      setError("Please select why you are cancelling this order.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(
        `/aquaforceforautocare/api/account/orders/${encodeURIComponent(order.id)}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: customerPhone,
            reason: selectedReason,
            notes: notes.trim(),
          }),
        }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel order");
      }

      setSuccessMessage(data.message || "Cancellation request submitted successfully.");
      if (data.order) {
        onOrderCancelled(data.order);
      }
    } catch (err: any) {
      setError(err.message || "Failed to cancel order. Please try again or contact support.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (submitting) return;
    setError("");
    setSuccessMessage(null);
    setNotes("");
    setSelectedReason("");
    onClose();
  };

  return (
    <div
      onClick={handleClose}
      style={{
        backgroundColor: "rgba(15, 23, 42, 0.28)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto font-open-sans"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[490px] max-h-[92vh] overflow-y-auto bg-white rounded-[18px] border border-[#e2e8f0] shadow-[0_24px_60px_rgba(15,23,42,0.2)] p-5 sm:p-6 text-[#0f172a]"
      >
        {successMessage ? (
          <div className="py-3 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 size={30} />
            </div>

            <div>
              <span className="text-[11px] font-bold font-montserrat uppercase tracking-wider text-emerald-600">
                Cancellation Requested
              </span>
              <h3 className="text-[20px] font-bold font-montserrat text-[#0f172a] mt-1">
                Order Cancelled
              </h3>
              <p className="text-[13px] text-[#475569] mt-1.5 leading-relaxed">
                {successMessage}
              </p>
            </div>

            {isShipped && waybill && (
              <div className="bg-amber-50 border border-amber-200 rounded-[12px] p-3.5 text-left space-y-1">
                <div className="flex items-center gap-2 font-bold text-[12.5px] text-amber-950">
                  <Truck size={15} className="text-amber-700 shrink-0" />
                  <span>Delhivery Doorstep Notice</span>
                </div>
                <p className="text-[12px] text-amber-800 leading-relaxed">
                  Shipment AWB <strong>{waybill}</strong> has been flagged for Return to Origin (RTO). If delivery is attempted, please refuse the package citing <em>&quot;Order was cancelled&quot;</em>.
                </p>
              </div>
            )}

            {amountPaidInINR > 0 && (
              <div className="bg-[#f8fafc] border border-[#dce6f2] rounded-[12px] p-3.5 text-left">
                <span className="font-bold text-[12.5px] text-[#0f172a] block mb-0.5">
                  Refund of ₹{amountPaidInINR.toLocaleString("en-IN")}
                </span>
                <p className="text-[12px] text-[#475569] leading-relaxed">
                  {isCod
                    ? "Your 10% COD advance payment will be reversed to your original payment method within 3 to 5 business days."
                    : "Your prepaid payment will be credited back to your original payment method within 3 to 5 business days."}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="w-full py-2.5 bg-[#0f172a] hover:bg-[#1e293b] text-white font-bold text-[13px] rounded-[10px] transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleConfirmCancel}>
            {/* Header */}
            <h3 className="font-montserrat font-bold text-[22px] sm:text-[24px] leading-[1.2] tracking-[-0.02em] text-[#0f172a]">
              Request order cancellation
            </h3>
            <p className="mt-1.5 font-open-sans text-[13.5px] text-[#64748b]">
              Order ID · {displayId}
            </p>

            {/* Info Box */}
            <div className="mt-4 rounded-[12px] border border-[#dce6f2] bg-[#f8fafc] px-4 py-3.5">
              <div className="flex items-center gap-2 text-[#1d4ed8] font-open-sans font-bold text-[13.5px]">
                <Info size={16} className="shrink-0 text-[#1d4ed8]" />
                <span>What happens next</span>
              </div>
              <p className="mt-1.5 font-open-sans text-[12.5px] sm:text-[13px] leading-[1.45] text-[#475569]">
                If your order hasn&rsquo;t shipped, we can request cancellation. Any refund depends on your order status and payment method.
                {isShipped && waybill ? ` (AWB ${waybill} is in transit — we will issue an RTO request.)` : ""}
              </p>
            </div>

            {error && (
              <div className="mt-3.5 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-[10px] text-[12.5px] flex items-center gap-2">
                <AlertCircle size={15} className="shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Cancellation Reason */}
            <div className="mt-5">
              <label className="block font-open-sans font-bold text-[13.5px] text-[#0f172a]">
                Why are you cancelling? (required)
              </label>
              <div className="mt-2.5 space-y-2">
                {CANCELLATION_REASONS.map((r) => {
                  const isSelected = selectedReason === r.label;
                  return (
                    <label
                      key={r.id}
                      onClick={() => {
                        setSelectedReason(r.label);
                        if (error) setError("");
                      }}
                      className={`flex items-center gap-3 w-full rounded-[10px] border px-3.5 py-2.5 cursor-pointer transition-colors text-[13.5px] font-open-sans ${
                        isSelected
                          ? "border-[#a80f35] bg-[#fff5f7] text-[#0f172a] font-medium"
                          : "border-[#e2e8f0] bg-white hover:border-[#cbd5e1] text-[#0f172a]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="cancellationReason"
                        value={r.label}
                        checked={isSelected}
                        onChange={() => {
                          setSelectedReason(r.label);
                          if (error) setError("");
                        }}
                        className="sr-only"
                      />
                      <span
                        className={`w-[16px] h-[16px] rounded-full border-[1.5px] flex items-center justify-center shrink-0 transition-colors ${
                          isSelected ? "border-[#be123c]" : "border-[#be123c]/80"
                        }`}
                      >
                        {isSelected && (
                          <span className="w-[8px] h-[8px] rounded-full bg-[#be123c]" />
                        )}
                      </span>
                      <span className="leading-[1.35]">{r.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Additional Comments */}
            <div className="mt-5">
              <label className="block font-open-sans font-bold text-[13.5px] text-[#0f172a]">
                Additional comments (optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add any details you’d like us to know."
                className="mt-2 w-full rounded-[10px] border border-[#e2e8f0] focus:border-[#a80f35] bg-white px-3.5 py-2.5 text-[13.5px] text-[#0f172a] placeholder-[#64748b] focus:outline-none leading-[1.45] font-open-sans resize-none"
              />
            </div>

            {/* Bottom Actions */}
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="px-4 py-2.5 rounded-[10px] bg-[#f1f5f9] hover:bg-[#e2e8f0] text-[#0f172a] font-open-sans font-bold text-[13.5px] transition-colors cursor-pointer disabled:opacity-60"
              >
                Keep order
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-[10px] bg-[#a80f35] hover:bg-[#8e0c2d] active:bg-[#780a25] text-white font-open-sans font-bold text-[13.5px] transition-colors cursor-pointer disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit request"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
