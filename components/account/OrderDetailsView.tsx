"use client";

import React from "react";
import type { PromecOrder } from "@/lib/orderStore";
import {
  CATEGORY_STYLE_MAP,
  formatFigmaDate,
  formatINR,
  getOrderCategory,
  getOrderDisplayId,
  getOrderStatusBadge,
  getPaymentSummaryAmounts,
} from "@/components/account/accountTypes";

interface OrderDetailsViewProps {
  order: PromecOrder;
  onBackToOrders: () => void;
  onTrackOrder: (order: PromecOrder) => void;
  onOpenOrderSupport: (order: PromecOrder) => void;
}

export default function OrderDetailsView({
  order,
  onBackToOrders,
  onTrackOrder,
  onOpenOrderSupport,
}: OrderDetailsViewProps) {
  const displayId = getOrderDisplayId(order);
  const category = getOrderCategory(order);
  const catStyle = CATEGORY_STYLE_MAP[category];
  const statusBadge = getOrderStatusBadge(order);
  const pay = getPaymentSummaryAmounts(order);
  const item = order.items?.[0] || {
    productName: "Cordless AquaForce® 1400 High-pressure Washer System",
    variantName: "With Vacuum",
    color: "Yellow",
    quantity: 1,
  };

  const isDelivered = order.orderStatus === "delivered";
  const isShippedOrTransit =
    order.orderStatus === "shipped" ||
    Boolean(order.fulfillment?.waybill) ||
    isDelivered;
  const isCancelled = order.orderStatus === "cancelled";

  const trackingSubtext = isCancelled
    ? "This order has been cancelled."
    : isDelivered
    ? "Delivered to your shipping address."
    : isShippedOrTransit
    ? order.fulfillment?.waybill
      ? `In transit via Delhivery · AWB ${order.fulfillment.waybill}`
      : "Your shipment is on the way."
    : "We’re preparing your order for dispatch.";

  const steps = [
    { label: "Order placed", active: !isCancelled },
    { label: "Shipped", active: isShippedOrTransit },
    { label: "In transit", active: isShippedOrTransit },
    { label: "Delivered", active: isDelivered },
  ];

  return (
    <div className="flex flex-col gap-[20px] w-full">
      {/* Back to All Orders */}
      <div>
        <button
          type="button"
          onClick={onBackToOrders}
          className="bg-white border border-[#e2e8f0] hover:border-slate-300 rounded-[8px] px-[14px] py-[10px] font-open-sans font-bold text-[13px] text-[#0f172a] cursor-pointer transition-colors"
        >
          ‹  All orders
        </button>
      </div>

      {/* Order Header & Date */}
      <div className="flex flex-col gap-[6px]">
        <div className="flex items-center justify-between gap-[12px] flex-wrap">
          <h1 className="font-montserrat font-bold text-[24px] md:text-[30px] text-[#0f172a]">
            Order #{displayId}
          </h1>
          <span
            className={`${statusBadge.pillBg} ${statusBadge.pillText} px-[10px] py-[5px] rounded-[6px] font-open-sans font-bold text-[12px]`}
          >
            {statusBadge.label}
          </span>
        </div>
        <p className="font-open-sans text-[14px] text-[#526176]">
          Placed on {formatFigmaDate(order.createdAt)}
        </p>
      </div>

      {/* Shipment Tracking Card */}
      <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[18px] md:p-[24px] flex flex-col gap-[16px]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[10px]">
          <div className="flex flex-col gap-[6px]">
            <h2 className="font-open-sans font-bold text-[17px] text-[#0f172a]">
              Shipment tracking
            </h2>
            <p className="font-open-sans text-[14px] text-[#526176]">
              {trackingSubtext}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onTrackOrder(order)}
            className="self-start sm:self-center bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] px-[12px] py-[8px] font-open-sans font-bold text-[13px] text-[#0066cc] cursor-pointer transition-colors"
          >
            View live timeline
          </button>
        </div>

        <div className="border-t border-[#e2e8f0] pt-[12px] grid grid-cols-2 sm:grid-cols-4 gap-[12px]">
          {steps.map((step) => (
            <div key={step.label} className="font-open-sans text-[12px]">
              <span
                className={
                  step.active
                    ? "text-[#1e40af] font-bold"
                    : "text-[#526176] font-normal"
                }
              >
                {step.active ? "●" : "○"}  {step.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Items in this order Card */}
      <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[18px] md:p-[24px] flex flex-col gap-[16px]">
        <h2 className="font-open-sans font-bold text-[17px] text-[#0f172a]">
          Items in this order
        </h2>

        <div className="flex flex-col gap-[14px]">
          {(order.items && order.items.length > 0 ? order.items : [item]).map(
            (lineItem, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-[16px]"
              >
                <div className="flex flex-col gap-[8px] items-start">
                  <p className="font-open-sans font-bold text-[16px] md:text-[17px] text-[#0f172a]">
                    {lineItem.productName ||
                      "Cordless AquaForce® 1400 High-pressure Washer System"}
                  </p>
                  <span
                    className={`${catStyle.bg} ${catStyle.text} px-[10px] py-[5px] rounded-[99px] font-open-sans font-bold text-[12px]`}
                  >
                    {category}
                  </span>
                  <p className="font-open-sans text-[14px] text-[#526176]">
                    Variant: {lineItem.variantName}   ·   Color: {lineItem.color}
                  </p>
                </div>
                <span className="font-open-sans text-[14px] text-[#526176] whitespace-nowrap">
                  Qty {lineItem.quantity || 1}
                </span>
              </div>
            )
          )}
        </div>
      </div>

      {/* 2-Column Delivery Destination & Payment Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-[16px]">
        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[18px] flex flex-col gap-[5px]">
          <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
            Delivery destination
          </h3>
          <p className="font-open-sans text-[14px] text-[#526176]">
            {order.customer?.fullName || "Customer"}
          </p>
          <p className="font-open-sans text-[14px] text-[#526176]">
            {order.customer?.city}
            {order.customer?.city && order.customer?.state ? ", " : ""}
            {order.customer?.state}
            {order.customer?.pincode ? ` - ${order.customer.pincode}` : ""}
          </p>
          {order.customer?.shippingAddress && (
            <p className="font-open-sans text-[13px] text-[#64748b] mt-[2px]">
              {order.customer.shippingAddress}
            </p>
          )}
        </div>

        <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[18px] flex flex-col gap-[5px]">
          <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
            Payment summary
          </h3>
          <p className="font-open-sans text-[14px] text-[#526176]">
            {pay.isCod ? "Cash on delivery" : pay.methodPill}  ·  Paid{" "}
            {formatINR(pay.paidInINR)}
          </p>
          <p className="font-open-sans font-bold text-[14px] text-[#0f172a]">
            Total due  ·  {formatINR(pay.dueInINR)}
          </p>
        </div>
      </div>

      {/* Need Help Card */}
      <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[18px] md:p-[24px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[12px]">
        <p className="font-open-sans font-bold text-[16px] text-[#0f172a]">
          Need help with this order?
        </p>
        <button
          type="button"
          onClick={() => onOpenOrderSupport(order)}
          className="self-start sm:self-center bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] px-[14px] py-[9px] font-open-sans font-bold text-[13px] text-[#0066cc] cursor-pointer transition-colors"
        >
          Get order support
        </button>
      </div>
    </div>
  );
}
