"use client";

import React, { useEffect, useState } from "react";
import type { PromecOrder } from "@/lib/orderStore";
import {
  ACCOUNT_ASSET_PREFIX,
  formatINR,
  getOrderCategory,
  getOrderDisplayId,
  getOrderProductThumb,
  getOrderStatusBadge,
  getPaymentSummaryAmounts,
} from "@/components/account/accountTypes";

interface TrackingInfo {
  waybill: string | null;
  status: string;
  statusDateTime: string | null;
  destination: string;
  origin: string | null;
  expectedDeliveryDate: string | null;
  scans: Array<{
    date: string;
    location: string;
    status: string;
    instructions: string;
  }>;
  orderType: string;
}

interface ShipmentTrackingViewProps {
  order: PromecOrder | null;
  isOpen: boolean;
  onClose: () => void;
  compactTimelineOnly?: boolean;
}

export default function ShipmentTrackingView({
  order,
  isOpen,
  onClose,
  compactTimelineOnly = false,
}: ShipmentTrackingViewProps) {
  const [tracking, setTracking] = useState<TrackingInfo | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen || !order) return;
    let active = true;
    const loadTracking = async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/aquaforceforautocare/api/account/orders?orderId=${encodeURIComponent(
            order.id
          )}`
        );
        const data = await res.json();
        if (active && data.success) {
          setTracking(data.tracking || null);
        }
      } catch {
        // Fallback to order fields silently
      } finally {
        if (active) setLoading(false);
      }
    };
    loadTracking();
    return () => {
      active = false;
    };
  }, [isOpen, order]);

  if (!isOpen || !order) return null;

  const displayId = getOrderDisplayId(order);
  const category = getOrderCategory(order);
  const statusBadge = getOrderStatusBadge(order);
  const pay = getPaymentSummaryAmounts(order);
  const item = order.items?.[0] || {
    productName: "Cordless AquaForce® 1400 High-pressure Washer System",
    variantName: "With Vacuum",
    color: "Yellow",
  };
  const thumbSrc = getOrderProductThumb(item.color);

  const rawStatus = (
    tracking?.status ||
    order.orderStatus ||
    "confirmed"
  ).toLowerCase();
  const isDelivered = rawStatus.includes("deliver") && !rawStatus.includes("out for");
  const isOutForDelivery = rawStatus.includes("out for") || isDelivered;
  const isHandedToCourier =
    Boolean(tracking?.waybill || order.fulfillment?.waybill) ||
    rawStatus.includes("transit") ||
    rawStatus.includes("shipped") ||
    rawStatus.includes("manifest") ||
    isOutForDelivery;
  const isPacked =
    order.fulfillment?.status === "completed" ||
    order.fulfillment?.status === "processing" ||
    isHandedToCourier;

  const timelineSteps = [
    {
      num: 1,
      title: "Order placed",
      sub: "Order confirmed",
      completed: order.orderStatus !== "cancelled",
    },
    {
      num: 2,
      title: "Packed & verified",
      sub: isPacked ? "Quality checked & packed" : "Queued at warehouse",
      completed: isPacked,
    },
    {
      num: 3,
      title: "Handed to Delhivery",
      sub: tracking?.waybill || order.fulfillment?.waybill
        ? `AWB ${tracking?.waybill || order.fulfillment?.waybill}`
        : "Awaiting courier pickup",
      completed: isHandedToCourier,
    },
    {
      num: 4,
      title: "Out for delivery",
      sub: isOutForDelivery ? "Courier is arriving today" : "Pending dispatch",
      completed: isOutForDelivery,
    },
    {
      num: 5,
      title: "Delivered",
      sub: isDelivered ? "Successfully delivered" : "Awaiting delivery",
      completed: isDelivered,
    },
  ];

  const estimatedLabel = tracking?.expectedDeliveryDate
    ? `Est. ${tracking.expectedDeliveryDate}`
    : isDelivered
    ? "Delivered"
    : "Estimated delivery pending";

  const fullAddress = [
    order.customer?.shippingAddress,
    order.customer?.city,
    order.customer?.state,
    order.customer?.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const content = (
    <div className="flex flex-col w-full bg-white md:border md:border-[#e2e8f0] md:rounded-[18px] md:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] overflow-hidden">
      {/* Mobile Sub-Header */}
      <div className="md:hidden px-[16px] pt-[12px] pb-[4px] bg-[#f5f7fa]">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center min-h-[44px] font-open-sans font-bold text-[14px] text-[#0066cc] cursor-pointer"
        >
          ‹  Back
        </button>
        <h1 className="font-montserrat font-bold text-[23px] text-[#0f172a] pb-[10px]">
          Shipment tracking
        </h1>
      </div>

      {/* Header Identification */}
      <div className="px-[16px] md:px-[24px] py-[16px] md:py-[20px] flex flex-col gap-[6px] border-b border-[#f1f5f9] md:border-b-0">
        <div className="flex items-center justify-between gap-[12px]">
          <h2 className="hidden md:block font-montserrat font-bold text-[21px] text-[#0f172a]">
            Shipment tracking
          </h2>
          <p className="md:hidden font-open-sans font-bold text-[14px] text-[#0f172a]">
            {displayId} · {category}
          </p>

          <div className="flex items-center gap-[8px]">
            <span
              className={`${statusBadge.pillBg} ${statusBadge.pillText} px-[10px] py-[5px] rounded-[6px] font-open-sans font-bold text-[12px]`}
            >
              {statusBadge.label}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="hidden md:flex items-center justify-center size-[32px] rounded-full hover:bg-slate-100 cursor-pointer transition-colors"
              aria-label="Close tracking"
            >
              <img
                src={`${ACCOUNT_ASSET_PREFIX}/d011a.svg`}
                alt="Close"
                className="size-[32px] block"
              />
            </button>
          </div>
        </div>
        <p className="hidden md:block font-open-sans text-[13px] text-[#526176]">
          Order #{displayId} · {category}
        </p>
        <p className="md:hidden font-open-sans text-[12px] text-[#526176]">
          {loading
            ? "Checking Delhivery status..."
            : tracking?.status || "Preparing for dispatch"}
        </p>
      </div>

      {/* ORDER SUMMARY Band */}
      <div className="bg-[#f1f5f9] px-[16px] md:px-[24px] py-[9px]">
        <p className="font-open-sans font-bold text-[11px] tracking-[0.77px] uppercase text-[#526176]">
          Order Summary
        </p>
      </div>
      <div className="px-[16px] md:px-[24px] py-[16px] flex flex-col gap-[11px]">
        <div className="flex items-center gap-[14px]">
          <div className="bg-[#f8fafc] rounded-[9px] size-[54px] shrink-0 overflow-hidden flex items-center justify-center">
            <img
              src={thumbSrc}
              alt={item.productName}
              className="size-full object-contain"
            />
          </div>
          <div className="min-w-0 flex-1 flex flex-col gap-[4px]">
            <p className="font-open-sans font-bold text-[14px] md:text-[15px] text-[#0f172a]">
              {item.productName ||
                "Cordless AquaForce® 1400 High-pressure Washer System"}
            </p>
            <p className="font-open-sans text-[13px] text-[#526176]">
              Variant: {item.variantName}  ·  Color: {item.color}
            </p>
          </div>
        </div>

        {!compactTimelineOnly && (
          <>
            <div className="h-px bg-[#e2e8f0] w-full" />

            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#526176]">Order total</span>
              <span className="font-bold text-[14px] text-[#0f172a]">
                {formatINR(pay.totalInINR)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#526176]">Advance paid</span>
              <span className="font-bold text-[14px] text-[#0f172a]">
                {formatINR(pay.paidInINR)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#526176]">Due on delivery</span>
              <span className="font-bold text-[14px] text-[#0066cc]">
                {formatINR(pay.dueInINR)}
              </span>
            </div>
          </>
        )}
      </div>

      {/* DELIVERY DETAILS Band */}
      {!compactTimelineOnly && (
        <>
          <div className="bg-[#f1f5f9] px-[16px] md:px-[24px] py-[9px]">
            <p className="font-open-sans font-bold text-[11px] tracking-[0.77px] uppercase text-[#526176]">
              Delivery Details
            </p>
          </div>
          <div className="px-[16px] md:px-[24px] py-[15px] flex flex-col gap-[6px]">
            <div className="flex items-center justify-between gap-[12px] flex-wrap">
              <p className="font-open-sans font-bold text-[14px] text-[#0f172a]">
                {order.customer?.fullName || "Customer"}
              </p>
              <p className="font-open-sans font-bold text-[12px] text-[#0066cc]">
                {estimatedLabel}
              </p>
            </div>
            <p className="font-open-sans text-[13px] leading-[22px] text-[#526176]">
              {fullAddress}
            </p>
            <p className="font-open-sans text-[13px] text-[#526176]">
              Phone: +91 {order.customer?.phone}
            </p>
          </div>
        </>
      )}

      {/* SHIPMENT TIMELINE Band */}
      <div className="bg-[#f1f5f9] px-[16px] md:px-[24px] py-[9px]">
        <p className="font-open-sans font-bold text-[11px] tracking-[0.77px] uppercase text-[#526176]">
          Shipment Timeline
        </p>
      </div>
      <div className="px-[16px] md:px-[24px] py-[14px] flex flex-col">
        {timelineSteps.map((step, idx) => (
          <div key={step.num} className="flex gap-[12px] items-start py-[4px]">
            <div className="flex flex-col items-center gap-[2px] shrink-0">
              {step.completed ? (
                <img
                  src={`${ACCOUNT_ASSET_PREFIX}/77a5f.svg`}
                  alt="Completed"
                  className="size-[26px] block"
                />
              ) : (
                <div className="size-[26px] rounded-full bg-[#f1f5f9] border border-[#cbd5e1] flex items-center justify-center font-montserrat font-bold text-[12px] text-[#64748b]">
                  {step.num}
                </div>
              )}
              {idx < timelineSteps.length - 1 && (
                <div className="w-px h-[14px] bg-[#e2e8f0]" />
              )}
            </div>
            <div className="flex flex-col gap-[2px] pt-[2px]">
              <p className="font-open-sans font-bold text-[14px] text-[#0f172a]">
                {step.title}
              </p>
              <p className="font-open-sans text-[12px] text-[#526176]">
                {step.sub}
              </p>
            </div>
          </div>
        ))}

        <div className="md:hidden pt-[14px]">
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-[#eff6ff] text-[#0066cc] rounded-[9px] min-h-[44px] font-open-sans font-bold text-[13px] cursor-pointer"
          >
            Back to orders
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-[#f5f7fa] md:bg-slate-900/50 md:backdrop-blur-xs md:p-[24px] overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[540px] md:my-auto">{content}</div>
    </div>
  );
}
