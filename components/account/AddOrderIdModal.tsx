"use client";

import React, { useState } from "react";
import type { PromecOrder } from "@/lib/orderStore";
import { ACCOUNT_ASSET_PREFIX } from "@/components/account/accountTypes";

interface AddOrderIdModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderLinked: (order: PromecOrder) => void;
}

export default function AddOrderIdModal({
  isOpen,
  onClose,
  onOrderLinked,
}: AddOrderIdModalProps) {
  const [orderIdInput, setOrderIdInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = orderIdInput.trim();
    if (!cleaned) {
      setErrorMsg("Please enter an order ID or invoice number.");
      return;
    }

    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(
        `/aquaforceforautocare/api/account/orders?orderId=${encodeURIComponent(
          cleaned
        )}`
      );
      const data = await res.json();
      if (res.ok && data.success && data.order) {
        onOrderLinked(data.order);
        setOrderIdInput("");
        onClose();
      } else {
        setErrorMsg(
          data.error ||
            "Order ID not found. Please check your receipt or confirmation message."
        );
      }
    } catch {
      setErrorMsg("Unable to look up Order ID right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-900/50 backdrop-blur-xs md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full md:max-w-[440px] rounded-t-[18px] md:rounded-[16px] border border-[#e2e8f0] p-[20px] md:p-[24px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] flex flex-col gap-[16px]"
      >
        <div className="flex items-start justify-between gap-[12px]">
          <div className="flex flex-col gap-[4px]">
            <h2 className="font-montserrat font-bold text-[20px] text-[#0f172a]">
              Add Order ID
            </h2>
            <p className="font-open-sans text-[13px] text-[#526176]">
              Enter the order ID for your in-store or alternate number purchase.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="hidden md:flex items-center justify-center size-[32px] rounded-full hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Close"
          >
            <img
              src={`${ACCOUNT_ASSET_PREFIX}/d011a.svg`}
              alt="Close"
              className="size-[28px] block"
            />
          </button>
        </div>

        <div className="flex flex-col gap-[6px]">
          <label className="font-open-sans font-bold text-[12px] text-[#526176]">
            Order ID
          </label>
          <input
            type="text"
            value={orderIdInput}
            onChange={(e) => {
              setOrderIdInput(e.target.value);
              setErrorMsg("");
            }}
            placeholder="Enter your order ID (e.g. AQUA-R/INV-11 or PROMEC-ORD-...)"
            className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[9px] p-[11px] font-open-sans text-[14px] text-[#0f172a] placeholder:text-[#64748b] outline-none"
          />
          {errorMsg && (
            <p className="font-open-sans text-[12px] text-[#e11d48]">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-[10px] pt-[6px] border-t border-[#f1f5f9]">
          <button
            type="button"
            onClick={onClose}
            className="bg-white border border-[#e2e8f0] rounded-[8px] px-[14px] py-[9px] min-h-[40px] font-open-sans font-bold text-[13px] text-[#0f172a] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="bg-[#0068c9] hover:bg-[#0057ab] rounded-[8px] px-[16px] py-[9px] min-h-[40px] font-open-sans font-bold text-[13px] text-white cursor-pointer disabled:opacity-60 transition-colors"
          >
            {loading ? "Checking..." : "Add Order ID"}
          </button>
        </div>
      </form>
    </div>
  );
}
