"use client";

import React, { useMemo, useState } from "react";
import type { PromecOrder } from "@/lib/orderStore";
import type {
  DisputeReason,
  PreferredResolution,
  PromecDispute,
} from "@/lib/disputeStore";
import {
  ACCOUNT_ASSET_PREFIX,
  formatFigmaDate,
  getDisputeStatusBadge,
  getOrderCategory,
  getOrderDisplayId,
} from "@/components/account/accountTypes";

interface AccountClaimsViewProps {
  orders: PromecOrder[];
  disputes: PromecDispute[];
  userPhone: string;
  userName: string;
  onClaimSubmitted: () => Promise<void>;
  onOpenCareDesk: () => void;
}

const ISSUE_OPTIONS: Array<{ value: DisputeReason; label: string }> = [
  { value: "DAMAGED_IN_TRANSIT", label: "Damaged in transit" },
  { value: "PRESSURE_PUMP_ISSUE", label: "Low pressure or pump priming" },
  { value: "MISSING_ACCESSORIES", label: "Missing parts or accessories" },
  { value: "BATTERY_CHARGER_ISSUE", label: "Battery or charger issue" },
  { value: "WRONG_ITEM_COLOR", label: "Wrong variant or color" },
  { value: "COURIER_DELAY_DELIVERY", label: "Delivery delayed or missing" },
  { value: "PERFORMANCE_DEFECT", label: "Performance defect" },
  { value: "OTHER", label: "Other" },
];

const RESOLUTION_OPTIONS: Array<{
  value: PreferredResolution;
  label: string;
}> = [
  { value: "express_replacement", label: "Replacement" },
  { value: "send_missing_parts", label: "Send missing parts" },
  { value: "technician_call", label: "Technician call" },
  { value: "refund", label: "Refund" },
];

function resolutionLabel(res: PreferredResolution): string {
  return (
    RESOLUTION_OPTIONS.find((r) => r.value === res)?.label || "Replacement"
  );
}

export default function AccountClaimsView({
  orders,
  disputes,
  userPhone,
  userName,
  onClaimSubmitted,
  onOpenCareDesk,
}: AccountClaimsViewProps) {
  const [viewMode, setViewMode] = useState<"list" | "file" | "submitted">(
    "list"
  );
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    orders[0]?.id || ""
  );
  const [selectedCategory, setSelectedCategory] =
    useState<string>("All categories");
  const [affectedCounts, setAffectedCounts] = useState<Record<number, number>>(
    { 0: 1 }
  );
  const [issueReason, setIssueReason] =
    useState<DisputeReason>("DAMAGED_IN_TRANSIT");
  const [preferredResolution, setPreferredResolution] =
    useState<PreferredResolution>("express_replacement");
  const [description, setDescription] = useState("");
  const [testingVideo, setTestingVideo] = useState("");
  const [unboxingVideo, setUnboxingVideo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [lastSubmittedSummary, setLastSubmittedSummary] = useState<{
    caseId: string;
    orderDisplayId: string;
    affectedItemsLabel: string;
    issueLabel: string;
    resolutionLabel: string;
  } | null>(null);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || orders[0] || null,
    [orders, selectedOrderId]
  );

  const openFileClaim = () => {
    setSelectedOrderId(orders[0]?.id || "");
    setSelectedCategory("All categories");
    setAffectedCounts({ 0: 1 });
    setIssueReason("DAMAGED_IN_TRANSIT");
    setPreferredResolution("express_replacement");
    setDescription("");
    setTestingVideo("");
    setUnboxingVideo("");
    setErrorText("");
    setViewMode("file");
  };

  const orderItems = useMemo(() => {
    if (!selectedOrder) return [];
    const cat = getOrderCategory(selectedOrder);
    return (
      selectedOrder.items && selectedOrder.items.length > 0
        ? selectedOrder.items
        : [
            {
              productName: "Aquaforce® 1400",
              variantName: "With Vacuum",
              color: "Yellow",
              quantity: 1,
            },
          ]
    )
      .map((item, idx) => ({ item, idx, category: cat }))
      .filter(
        (entry) =>
          selectedCategory === "All categories" ||
          entry.category === selectedCategory
      );
  }, [selectedOrder, selectedCategory]);

  const totalSelectedUnits = Object.values(affectedCounts).reduce(
    (sum, qty) => sum + qty,
    0
  );

  const adjustQuantity = (idx: number, maxQty: number, delta: number) => {
    setAffectedCounts((prev) => {
      const curr = prev[idx] ?? 0;
      const next = Math.max(0, Math.min(maxQty || 1, curr + delta));
      return { ...prev, [idx]: next };
    });
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) {
      setErrorText("Please select an order first.");
      return;
    }
    if (totalSelectedUnits < 1) {
      setErrorText("Select at least one affected unit to continue.");
      return;
    }
    if (!description.trim()) {
      setErrorText("Please describe the issue before submitting.");
      return;
    }
    if (preferredResolution !== "refund" && !testingVideo.trim()) {
      setErrorText(
        "Testing video link is required for replacement or repair claims."
      );
      return;
    }

    setSubmitting(true);
    setErrorText("");

    try {
      const issueObj =
        ISSUE_OPTIONS.find((opt) => opt.value === issueReason) ||
        ISSUE_OPTIONS[0];
      const disputeType =
        preferredResolution === "refund"
          ? "return_refund"
          : preferredResolution === "technician_call"
          ? "service_request"
          : "replacement";

      const res = await fetch("/aquaforceforautocare/api/account/disputes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedOrder.id,
          phone: userPhone,
          fullName: userName,
          type: disputeType,
          reason: issueReason,
          description: description.trim(),
          preferredResolution,
          testingVideo: testingVideo.trim(),
          unboxingVideo: unboxingVideo.trim(),
          customerReview: "",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit claim.");
      }

      const summaryNames = orderItems
        .filter((entry) => (affectedCounts[entry.idx] || 0) > 0)
        .map(
          (entry) =>
            `${affectedCounts[entry.idx]}× Aquaforce® 1400 (${entry.item.variantName})`
        )
        .join(", ");

      setLastSubmittedSummary({
        caseId: data.caseId || "PROMEC-CLAIM",
        orderDisplayId: getOrderDisplayId(selectedOrder),
        affectedItemsLabel: summaryNames || "1× Aquaforce® 1400",
        issueLabel: issueObj.label,
        resolutionLabel: resolutionLabel(preferredResolution),
      });
      await onClaimSubmitted();
      setViewMode("submitted");
    } catch (err: unknown) {
      setErrorText(
        err instanceof Error ? err.message : "Could not submit claim."
      );
    } finally {
      setSubmitting(false);
    }
  };

  /* -------------------- View 3: Confirmation (03F) -------------------- */
  if (viewMode === "submitted" && lastSubmittedSummary) {
    return (
      <div className="bg-white border border-[#e2e8f0] rounded-[16px] p-[24px] md:p-[32px] max-w-[620px] mx-auto flex flex-col items-center text-center gap-[18px]">
        <img
          src={`${ACCOUNT_ASSET_PREFIX}/5330a.svg`}
          alt="Claim submitted"
          className="size-[71px] block"
        />
        <div className="flex flex-col gap-[6px]">
          <h1 className="font-montserrat font-bold text-[22px] md:text-[26px] text-[#0f172a]">
            Claim submitted
          </h1>
          <p className="font-open-sans text-[13px] md:text-[14px] text-[#526176]">
            Our technical team has received your claim ({lastSubmittedSummary.caseId}) and will review it within 24 hours.
          </p>
        </div>

        <div className="w-full bg-[#f8fafc] border border-[#e2e8f0] rounded-[12px] p-[16px] text-left flex flex-col gap-[10px]">
          <div className="flex items-center justify-between gap-[12px] text-[13px]">
            <span className="text-[#526176]">Order ID</span>
            <span className="font-bold text-[#0f172a]">
              {lastSubmittedSummary.orderDisplayId}
            </span>
          </div>
          <div className="flex items-center justify-between gap-[12px] text-[13px]">
            <span className="text-[#526176]">Affected items</span>
            <span className="font-bold text-[#0f172a] text-right">
              {lastSubmittedSummary.affectedItemsLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-[12px] text-[13px]">
            <span className="text-[#526176]">Issue type</span>
            <span className="font-bold text-[#0f172a]">
              {lastSubmittedSummary.issueLabel}
            </span>
          </div>
          <div className="flex items-center justify-between gap-[12px] text-[13px]">
            <span className="text-[#526176]">Preferred resolution</span>
            <span className="font-bold text-[#0f172a]">
              {lastSubmittedSummary.resolutionLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setViewMode("list")}
          className="bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[8px] px-[20px] py-[10px] min-h-[42px] font-open-sans font-bold text-[13px] cursor-pointer transition-colors"
        >
          Back to claims
        </button>
      </div>
    );
  }

  /* -------------------- View 2: File a Claim (03E) -------------------- */
  if (viewMode === "file") {
    return (
      <div className="flex flex-col gap-[16px] w-full">
        <div>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className="flex items-center min-h-[40px] font-open-sans font-bold text-[14px] text-[#0066cc] cursor-pointer"
          >
            ‹  Back
          </button>
          <h1 className="font-montserrat font-bold text-[23px] md:text-[30px] text-[#0f172a] mt-[4px]">
            File a claim
          </h1>
          <p className="font-open-sans text-[13px] md:text-[14px] text-[#526176] mt-[2px]">
            Select an order and tell us what happened.
          </p>
        </div>

        <form
          onSubmit={handleSubmitClaim}
          className="bg-white border border-[#e2e8f0] rounded-[14px] p-[16px] md:p-[24px] flex flex-col gap-[16px]"
        >
          {errorText && (
            <div className="bg-rose-50 border border-rose-200 rounded-[8px] px-[12px] py-[10px] font-open-sans font-bold text-[12px] text-rose-700">
              {errorText}
            </div>
          )}

          {/* Order ID & Category Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
            <div className="flex flex-col gap-[6px]">
              <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                Order ID
              </label>
              <div className="relative">
                <select
                  value={selectedOrder?.id || ""}
                  onChange={(e) => {
                    setSelectedOrderId(e.target.value);
                    setAffectedCounts({ 0: 1 });
                  }}
                  className="w-full appearance-none bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] pr-[32px] font-open-sans text-[13px] text-[#0f172a] outline-none cursor-pointer"
                >
                  {orders.map((ord) => (
                    <option key={ord.id} value={ord.id}>
                      {getOrderDisplayId(ord)}
                    </option>
                  ))}
                </select>
                <img
                  src={`${ACCOUNT_ASSET_PREFIX}/0ff48.svg`}
                  alt=""
                  className="w-[10px] h-[5px] pointer-events-none absolute right-[12px] top-1/2 -translate-y-1/2"
                />
              </div>
            </div>

            <div className="flex flex-col gap-[6px]">
              <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                Affected category
              </label>
              <div className="relative">
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full appearance-none bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] pr-[32px] font-open-sans text-[13px] text-[#0f172a] outline-none cursor-pointer"
                >
                  <option value="All categories">All categories</option>
                  <option value="Autocare">Autocare</option>
                  <option value="Service Partner">Service Partner</option>
                  <option value="Homecare">Homecare</option>
                  <option value="Corporate">Corporate</option>
                </select>
                <img
                  src={`${ACCOUNT_ASSET_PREFIX}/0ff48.svg`}
                  alt=""
                  className="w-[10px] h-[5px] pointer-events-none absolute right-[12px] top-1/2 -translate-y-1/2"
                />
              </div>
            </div>
          </div>

          {/* Affected Items Quantity Steppers */}
          <div className="flex flex-col gap-[8px]">
            <div>
              <h2 className="font-montserrat font-bold text-[15px] text-[#0f172a]">
                Affected items
              </h2>
              <p className="font-open-sans text-[12px] text-[#526176]">
                Choose the quantity affected for each item in this order.
              </p>
            </div>

            <div className="flex flex-col gap-[8px]">
              {orderItems.length === 0 ? (
                <p className="font-open-sans text-[12px] text-[#526176] py-2">
                  No items match the chosen category. Choose &ldquo;All
                  categories&rdquo; above.
                </p>
              ) : (
                orderItems.map(({ item, idx, category }) => {
                  const qty = affectedCounts[idx] ?? 0;
                  const maxQty = item.quantity || 1;
                  return (
                    <div
                      key={idx}
                      className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-[12px] flex items-center justify-between gap-[12px]"
                    >
                      <div className="min-w-0">
                        <p className="font-open-sans font-bold text-[13px] text-[#0f172a] truncate">
                          {item.productName || "Aquaforce® 1400"}
                        </p>
                        <p className="font-open-sans text-[12px] text-[#526176]">
                          {category} · {item.variantName} · {item.color}
                        </p>
                      </div>

                      <div className="flex items-center gap-[10px] shrink-0">
                        <button
                          type="button"
                          onClick={() => adjustQuantity(idx, maxQty, -1)}
                          className="bg-white border border-[#d4dfeb] rounded-[5px] size-[32px] flex items-center justify-center font-bold text-[16px] text-[#50627a] cursor-pointer"
                        >
                          −
                        </button>
                        <span className="font-open-sans font-bold text-[12px] text-[#50627a] min-w-[14px] text-center">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustQuantity(idx, maxQty, 1)}
                          className="bg-white border border-[#d4dfeb] rounded-[5px] size-[32px] flex items-center justify-center font-bold text-[16px] text-[#50627a] cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Issue Type & Preferred Resolution */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
            <div className="flex flex-col gap-[6px]">
              <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                Issue type
              </label>
              <div className="relative">
                <select
                  value={issueReason}
                  onChange={(e) =>
                    setIssueReason(e.target.value as DisputeReason)
                  }
                  className="w-full appearance-none bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] pr-[32px] font-open-sans text-[13px] text-[#0f172a] outline-none cursor-pointer"
                >
                  {ISSUE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <img
                  src={`${ACCOUNT_ASSET_PREFIX}/0ff48.svg`}
                  alt=""
                  className="w-[10px] h-[5px] pointer-events-none absolute right-[12px] top-1/2 -translate-y-1/2"
                />
              </div>
            </div>

            <div className="flex flex-col gap-[6px]">
              <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                Preferred resolution
              </label>
              <div className="relative">
                <select
                  value={preferredResolution}
                  onChange={(e) =>
                    setPreferredResolution(
                      e.target.value as PreferredResolution
                    )
                  }
                  className="w-full appearance-none bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] pr-[32px] font-open-sans text-[13px] text-[#0f172a] outline-none cursor-pointer"
                >
                  {RESOLUTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <img
                  src={`${ACCOUNT_ASSET_PREFIX}/0ff48.svg`}
                  alt=""
                  className="w-[10px] h-[5px] pointer-events-none absolute right-[12px] top-1/2 -translate-y-1/2"
                />
              </div>
            </div>
          </div>

          {/* Describe the issue */}
          <div className="flex flex-col gap-[6px]">
            <label className="font-open-sans font-bold text-[12px] text-[#526176]">
              Describe the issue
            </label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell us what happened and which part was affected."
              className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] font-open-sans text-[13px] text-[#0f172a] placeholder:text-[#526176] outline-none"
            />
          </div>

          {/* Supporting Evidence */}
          <div className="flex flex-col gap-[8px]">
            <h2 className="font-montserrat font-bold text-[15px] text-[#0f172a]">
              Supporting evidence
            </h2>
            <p className="font-open-sans text-[12px] text-[#526176]">
              For a replacement, show the washer and vacuum operating.
            </p>

            <div className="flex flex-col gap-[6px]">
              <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                Testing video link{" "}
                {preferredResolution !== "refund"
                  ? "(required for replacement)"
                  : "(optional)"}
              </label>
              <input
                type="url"
                value={testingVideo}
                onChange={(e) => setTestingVideo(e.target.value)}
                placeholder="Paste a video link"
                className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] font-open-sans text-[13px] text-[#0f172a] placeholder:text-[#526176] outline-none"
              />
            </div>

            <div className="flex flex-col gap-[6px]">
              <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                Unboxing video link (optional)
              </label>
              <input
                type="url"
                value={unboxingVideo}
                onChange={(e) => setUnboxingVideo(e.target.value)}
                placeholder="Paste a video link"
                className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[11px] font-open-sans text-[13px] text-[#0f172a] placeholder:text-[#526176] outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-[8px] pt-[6px]">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className="bg-white border border-[#e2e8f0] rounded-[8px] px-[13px] py-[9px] font-open-sans font-bold text-[13px] text-[#0066cc] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[8px] px-[14px] py-[9px] font-open-sans font-bold text-[13px] cursor-pointer disabled:opacity-60 transition-colors"
            >
              {submitting ? "Submitting..." : "Submit claim"}
            </button>
          </div>
        </form>
      </div>
    );
  }

  /* -------------------- View 1: Claims & History (03D) -------------------- */
  return (
    <div className="flex flex-col gap-[16px] md:gap-[20px] w-full">
      <div className="flex flex-col gap-[6px]">
        <h1 className="font-montserrat font-bold text-[23px] md:text-[30px] leading-tight text-[#0f172a]">
          Claims &amp; Replacements
        </h1>
        <p className="font-open-sans text-[13px] md:text-[14px] text-[#526176]">
          Track replacement requests or file a claim under your 1-year warranty.
        </p>
      </div>

      {/* Amber Guidance Banner */}
      <div className="bg-[#fff8de] border border-[#eed887] rounded-[12px] p-[16px] md:p-[20px] flex flex-col sm:flex-row sm:items-center justify-between gap-[14px]">
        <div className="flex flex-col gap-[5px]">
          <h2 className="font-montserrat font-bold text-[16px] text-[#533a0a]">
            Before you file a claim
          </h2>
          <p className="font-open-sans text-[13px] text-[#526176]">
            Required for replacement: a testing video showing the washer and
            vacuum in use.
          </p>
          <p className="font-open-sans text-[13px] text-[#526176]">
            Optional: an unboxing video of the washer.
          </p>
        </div>

        <button
          type="button"
          onClick={openFileClaim}
          disabled={orders.length === 0}
          className="self-start sm:self-center bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[8px] px-[14px] py-[9px] min-h-[38px] font-open-sans font-bold text-[13px] whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          File a claim
        </button>
      </div>

      {/* Claim History */}
      <div className="flex flex-col gap-[12px]">
        <h2 className="font-montserrat font-bold text-[17px] md:text-[18px] text-[#0f172a]">
          Claim history
        </h2>

        {disputes.length === 0 ? (
          <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[28px] text-center">
            <p className="font-open-sans font-bold text-[14px] text-[#0f172a]">
              No claims filed yet
            </p>
            <p className="font-open-sans text-[13px] text-[#526176] mt-[4px]">
              {orders.length > 0
                ? "If any component arrives damaged or underperforms, you can file a claim above."
                : "Your active claims and replacement requests will appear here once you place an order."}
            </p>
          </div>
        ) : (
          disputes.map((dispute) => {
            const badge = getDisputeStatusBadge(dispute.status);
            return (
              <div
                key={dispute.id}
                className="bg-white border border-[#e2e8f0] rounded-[14px] p-[16px] md:p-[20px] flex flex-col gap-[12px]"
              >
                <div className="flex items-start justify-between gap-[12px]">
                  <div className="flex flex-col gap-[4px]">
                    <h3 className="font-open-sans font-bold text-[16px] text-[#0f172a]">
                      {dispute.reasonLabel || "Claim request"}
                    </h3>
                    <p className="font-open-sans text-[12px] text-[#526176]">
                      {dispute.id}  ·  {formatFigmaDate(dispute.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`${badge.bg} ${badge.text} px-[9px] py-[5px] rounded-[6px] font-open-sans font-bold text-[12px] whitespace-nowrap`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
                  <div className="flex flex-col gap-[4px] text-[13px] text-[#526176]">
                    <p className="font-open-sans font-bold">
                      Requested resolution:{" "}
                      {resolutionLabel(dispute.preferredResolution)}
                    </p>
                    {dispute.description && (
                      <p className="font-open-sans">{dispute.description}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={onOpenCareDesk}
                    className="self-start sm:self-center bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] px-[13px] py-[9px] font-open-sans font-bold text-[13px] text-[#0066cc] whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Get help
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
