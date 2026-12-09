"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import type { PromecOrder } from "@/lib/orderStore";
import {
  ACCOUNT_ASSET_PREFIX,
  CATEGORY_STYLE_MAP,
  OrderStatusFilter,
  formatINR,
  getOrderCategory,
  getOrderDisplayId,
  getOrderProductThumb,
  getOrderStatusBadge,
  getPaymentSummaryAmounts,
  isOrderDelivered,
  isOrderInTransit,
} from "@/components/account/accountTypes";

interface AccountOrdersViewProps {
  orders: PromecOrder[];
  phone: string;
  loading: boolean;
  statusFilter: OrderStatusFilter;
  onStatusFilterChange: (filter: OrderStatusFilter) => void;
  onSelectOrder: (order: PromecOrder) => void;
  onTrackOrder: (order: PromecOrder) => void;
  onCancelOrderDesktop: (order: PromecOrder) => void;
  onCancelOrderInline: (order: PromecOrder) => Promise<void>;
  onOpenCareDesk: () => void;
  onOpenAddOrderId: () => void;
}

function EmptyBoxSvg() {
  return (
    <svg
      viewBox="0 0 110 98"
      fill="none"
      className="w-[88px] h-[78px] md:w-[110px] md:h-[98px] mx-auto"
      aria-hidden="true"
    >
      <path
        d="M19 32L55 15L91 32V74L55 91L19 74V32Z"
        fill="#EFF6FF"
        stroke="#93C5FD"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M19 32L55 49L91 32"
        stroke="#60A5FA"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M55 49V91" stroke="#60A5FA" strokeWidth="2" strokeLinejoin="round" />
      <path
        d="M19 32L8 21L44 6L55 15"
        fill="#DBEAFE"
        stroke="#93C5FD"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M91 32L102 21L66 6L55 15"
        fill="#DBEAFE"
        stroke="#93C5FD"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function AccountOrdersView({
  orders,
  phone,
  loading,
  statusFilter,
  onStatusFilterChange,
  onSelectOrder,
  onTrackOrder,
  onCancelOrderDesktop,
  onCancelOrderInline,
  onOpenCareDesk,
  onOpenAddOrderId,
}: AccountOrdersViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [inlineConfirmOrderId, setInlineConfirmOrderId] = useState<string | null>(null);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);

  const formattedPhone = phone.startsWith("+") ? phone : `+91 ${phone}`;

  const handleCopy = (idText: string) => {
    navigator.clipboard.writeText(idText);
    setCopiedId(idText);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const statusFilteredOrders = orders.filter((o) => {
    if (statusFilter === "in_transit") return isOrderInTransit(o);
    if (statusFilter === "delivered") return isOrderDelivered(o);
    return true;
  });

  const filteredOrders = statusFilteredOrders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.trim().toLowerCase();
    return (
      getOrderDisplayId(o).toLowerCase().includes(q) ||
      o.id.toLowerCase().includes(q) ||
      (o.fulfillment?.waybill || "").toLowerCase().includes(q) ||
      (o.items?.[0]?.productName || "").toLowerCase().includes(q)
    );
  });

  const inTransitTotal = orders.filter(isOrderInTransit).length;
  const deliveredTotal = orders.filter(isOrderDelivered).length;

  const handleConfirmInlineCancel = async (order: PromecOrder) => {
    setCancellingOrderId(order.id);
    try {
      await onCancelOrderInline(order);
      setInlineConfirmOrderId(null);
    } finally {
      setCancellingOrderId(null);
    }
  };

  return (
    <div className="flex flex-col gap-[16px] md:gap-[18px] w-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[12px]">
        <div>
          <h1 className="font-montserrat font-bold text-[23px] md:text-[30px] leading-tight text-[#0f172a]">
            Orders
          </h1>
          <p className="font-open-sans text-[13px] md:text-[14px] text-[#526176] mt-[4px]">
            <span className="md:hidden">
              View and track your Aquaforce orders.
            </span>
            <span className="hidden md:inline">
              {orders.length > 0
                ? "View order details, live courier updates, and payment summaries."
                : "Orders placed under your verified mobile number."}
            </span>
          </p>
        </div>

        <div className="hidden md:flex items-center gap-[12px]">
          <button
            type="button"
            onClick={onOpenCareDesk}
            className="bg-white border border-[#e2e8f0] rounded-[12px] px-[12px] py-[8px] flex items-center gap-[6px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:border-slate-300 cursor-pointer transition-colors"
          >
            <img
              src={`${ACCOUNT_ASSET_PREFIX}/167ba.svg`}
              alt=""
              className="size-[13px] block shrink-0"
            />
            <span className="font-open-sans font-bold text-[12px] leading-[16px] text-[#526176] tracking-[0.6px] uppercase whitespace-nowrap">
              Care Desk
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenAddOrderId}
            className="bg-[#0068c9] hover:bg-[#0057ab] h-[34px] px-[16px] rounded-[8px] flex items-center justify-center text-white font-open-sans font-bold text-[14px] whitespace-nowrap cursor-pointer transition-colors"
          >
            +  Add Order ID
          </button>
        </div>
      </div>

      {/* Search Bar, Mobile Outlined + Add Order ID CTA, and Status Filter Tabs */}
      {orders.length > 0 && (
        <div className="flex flex-col gap-[12px]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-[12px]">
            <div className="bg-white border border-[#d7e1ed] rounded-[8px] h-[44px] px-[12px] flex items-center gap-[9px] w-full sm:w-[280px]">
              <img
                src={`${ACCOUNT_ASSET_PREFIX}/5adb3.svg`}
                alt=""
                className="size-[14px] block shrink-0"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Order ID"
                className="w-full bg-transparent text-[13px] font-open-sans text-[#0f172a] placeholder:text-[#50627a] outline-none"
              />
            </div>

            <div className="hidden sm:flex items-center gap-[8px] overflow-x-auto">
              {[
                { id: "all" as const, label: `All (${orders.length})` },
                { id: "in_transit" as const, label: `In Transit (${inTransitTotal})` },
                { id: "delivered" as const, label: `Delivered (${deliveredTotal})` },
              ].map((pill) => {
                const active = statusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => onStatusFilterChange(pill.id)}
                    className={`px-[12px] py-[8px] rounded-[8px] border font-open-sans font-bold text-[12px] whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? "bg-[#0066cc] border-[#0066cc] text-white"
                        : "bg-white border-[#e2e8f0] text-[#526176] hover:border-slate-300 hover:text-[#0f172a]"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Outlined + Add Order ID button (Image 3) */}
          <button
            type="button"
            onClick={onOpenAddOrderId}
            className="md:hidden w-full bg-white border border-[#0066cc] rounded-[8px] min-h-[42px] flex items-center justify-center font-open-sans font-bold text-[14px] text-[#0066cc] cursor-pointer hover:bg-[#eff6ff] transition-colors"
          >
            +  Add Order ID
          </button>

          {/* Mobile Compact Status Filter Pills */}
          <div className="flex sm:hidden items-center gap-[8px] overflow-x-auto">
            {[
              { id: "all" as const, label: `All (${orders.length})` },
              { id: "in_transit" as const, label: `In Transit (${inTransitTotal})` },
              { id: "delivered" as const, label: `Delivered (${deliveredTotal})` },
            ].map((pill) => {
              const active = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => onStatusFilterChange(pill.id)}
                  className={`px-[12px] py-[6px] rounded-[8px] border font-open-sans font-bold text-[12px] whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? "bg-[#0066cc] border-[#0066cc] text-white"
                      : "bg-white border-[#e2e8f0] text-[#526176]"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Orders List / Loading / Empty State */}
      {loading && orders.length === 0 ? (
        <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[40px] flex flex-col items-center justify-center gap-3">
          <div className="size-8 border-2 border-[#0066cc] border-t-transparent rounded-full animate-spin" />
          <p className="text-[13px] text-[#526176] font-open-sans">
            Fetching your orders...
          </p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-[#e2e8f0] rounded-[16px] px-[20px] py-[40px] md:py-[56px] text-center flex flex-col items-center gap-[14px]">
          <EmptyBoxSvg />
          <div className="space-y-[6px] max-w-[384px]">
            <h2 className="font-montserrat font-bold text-[20px] md:text-[22px] text-[#0f172a]">
              {orders.length === 0
                ? "No orders yet"
                : statusFilter === "in_transit" && !searchQuery.trim()
                ? "No orders in transit"
                : statusFilter === "delivered" && !searchQuery.trim()
                ? "No delivered orders yet"
                : "No matching orders"}
            </h2>
            <p className="font-open-sans text-[13px] text-[#526176] leading-[20px]">
              {orders.length === 0 ? (
                <>
                  <span className="md:hidden">
                    Bought in store? Add your order using the ID on your receipt.
                  </span>
                  <span className="hidden md:inline">
                    We haven&apos;t found any orders under {formattedPhone}. Place
                    your first order or add an existing order using its ID.
                  </span>
                </>
              ) : statusFilter !== "all" && !searchQuery.trim() ? (
                statusFilter === "in_transit"
                  ? "None of your orders are currently in transit."
                  : "None of your orders have been marked delivered yet."
              ) : (
                "No orders match that Order ID. Try clearing the search box."
              )}
            </p>
          </div>

          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-center gap-[12px] w-full max-w-[330px] md:max-w-none pt-[4px]">
            {statusFilter !== "all" ? (
              <button
                type="button"
                onClick={() => onStatusFilterChange("all")}
                className="bg-[#0068c9] hover:bg-[#0057ab] min-h-[44px] md:h-[40px] px-[18px] rounded-[8px] font-open-sans font-bold text-[13px] md:text-[14px] text-white cursor-pointer transition-colors"
              >
                Show all orders
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onOpenAddOrderId}
                  className="bg-[#0068c9] hover:bg-[#0057ab] min-h-[44px] md:h-[40px] px-[18px] rounded-[8px] font-open-sans font-bold text-[13px] md:text-[14px] text-white cursor-pointer transition-colors"
                >
                  +  Add Order ID
                </button>
                <Link
                  href="/"
                  className="bg-white border border-[#e2e8f0] hover:border-[#0066cc] min-h-[44px] md:h-[40px] px-[18px] rounded-[8px] flex items-center justify-center font-open-sans font-bold text-[13px] md:text-[14px] text-[#0f172a] hover:text-[#0066cc] transition-colors"
                >
                  Shop Aquaforce 1400
                </Link>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-[16px]">
          {filteredOrders.map((order) => {
            const displayId = getOrderDisplayId(order);
            const item = order.items?.[0] || {
              productName:
                "Cordless AquaForce® 1400 High-pressure Washer System",
              variantName: "With Vacuum",
              color: "Yellow",
              quantity: 1,
              totalAmountInINR: order.pricing?.finalTotalInINR || 0,
            };
            const category = getOrderCategory(order);
            const catStyle = CATEGORY_STYLE_MAP[category];
            const statusBadge = getOrderStatusBadge(order);
            const pay = getPaymentSummaryAmounts(order);
            const thumbSrc = getOrderProductThumb(item.color);
            const canCancel =
              order.orderStatus !== "cancelled" &&
              order.orderStatus !== "delivered" &&
              order.orderStatus !== "refunded";
            const isInlineConfirming = inlineConfirmOrderId === order.id;

            return (
              <div
                key={order.id}
                className="bg-white border-[0.8px] border-[rgba(226,232,240,0.9)] rounded-[14px] p-[14px] md:px-[20px] md:py-[18px] flex flex-col gap-[14px] md:gap-[20px] hover:border-slate-300 transition-colors"
              >
                {/* Top Metadata Strip */}
                <div className="flex flex-col gap-[12px]">
                  <div className="flex items-center justify-between md:border-b-[0.8px] md:border-[#f1f5f9] md:pb-[10px]">
                    <div className="flex items-center gap-[8px] min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelectOrder(order)}
                        className="font-montserrat font-bold text-[14px] leading-[20px] tracking-[0.35px] text-[#0f172b] hover:text-[#0066cc] text-left break-all sm:break-normal cursor-pointer transition-colors"
                      >
                        {displayId}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(displayId)}
                        className="p-[4px] rounded-[4px] hover:bg-slate-100 cursor-pointer transition-colors"
                        title="Copy Order ID"
                      >
                        {copiedId === displayId ? (
                          <Check className="size-[12px] text-emerald-600" />
                        ) : (
                          <img
                            src={`${ACCOUNT_ASSET_PREFIX}/3db0d.svg`}
                            alt="Copy"
                            className="size-[12px] block"
                          />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-[6px]">
                      <span
                        className={`${statusBadge.pillBg} ${statusBadge.pillText} px-[8px] py-[3px] rounded-[6px] md:rounded-full md:border-[0.8px] md:border-current/20 font-open-sans md:font-montserrat font-bold text-[11px] md:text-[10px] leading-[13.33px] md:tracking-[0.5px] md:uppercase`}
                      >
                        {statusBadge.label}
                      </span>
                      <span className="hidden md:inline-block bg-[#f1f5f9] border-[0.8px] border-[#e2e8f0] px-[8px] py-[2px] rounded-full font-montserrat font-bold text-[10px] leading-[13.33px] text-[#314158]">
                        {pay.methodPill}
                      </span>
                    </div>
                  </div>

                  {/* Product + Total Value Row */}
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[12px]">
                    <div
                      onClick={() => onSelectOrder(order)}
                      className="flex items-center gap-[14px] cursor-pointer group min-w-0"
                    >
                      <div className="bg-[#f8fafc] border-[0.8px] border-[rgba(226,232,240,0.8)] rounded-[12px] size-[72px] md:size-[80px] shrink-0 overflow-hidden flex items-center justify-center">
                        <img
                          src={thumbSrc}
                          alt={item.productName}
                          className="size-full object-contain"
                        />
                      </div>

                      <div className="flex flex-col gap-[4px] min-w-0">
                        <div>
                          <span
                            className={`inline-block ${catStyle.bg} ${catStyle.text} px-[10px] py-[4px] rounded-[99px] font-open-sans font-bold text-[11px]`}
                          >
                            {category}
                          </span>
                        </div>
                        <p className="hidden md:block font-montserrat font-bold text-[10px] leading-[15px] tracking-[0.5px] uppercase text-[#0066cc]">
                          Aquaforce® 1400 PSI Tech
                        </p>
                        <h3 className="font-montserrat font-bold text-[14px] leading-[19.25px] text-[#0f172b] group-hover:text-[#0066cc] transition-colors truncate md:whitespace-normal">
                          <span className="md:hidden">Aquaforce® 1400</span>
                          <span className="hidden md:inline">
                            {item.productName ||
                              "Cordless AquaForce® 1400 High-pressure Washer System"}
                          </span>
                        </h3>
                        <p className="font-open-sans text-[11px] text-[#45556c] flex items-center gap-[6px]">
                          <span className="hidden md:inline">Variant: </span>
                          <span className="font-montserrat font-bold text-[#0f172b]">
                            {item.variantName}
                          </span>
                          <span>•</span>
                          <span className="hidden md:inline">Color: </span>
                          <span className="font-montserrat font-bold text-[#0f172b]">
                            {item.color}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Desktop Price Box */}
                    <div className="hidden md:flex flex-col items-end justify-center bg-[#f8fafc] border border-[#e2e8f0] rounded-[12px] px-[14px] py-[10px] shrink-0 min-w-[140px]">
                      <span className="font-montserrat font-bold text-[10px] tracking-[0.5px] uppercase text-[#62748e]">
                        Total Order Value
                      </span>
                      <span className="font-montserrat font-bold text-[16px] text-[#0f172a] mt-[2px]">
                        {formatINR(pay.totalInINR)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mobile Payment Line */}
                <div className="md:hidden flex items-center justify-between text-[13px] pt-[2px]">
                  <span className="text-[#526176]">
                    {order.orderStatus === "cancelled"
                      ? "Cancellation requested"
                      : pay.dueInINR > 0
                      ? "Payment due on delivery"
                      : "Paid in full"}
                  </span>
                  <span className="font-montserrat font-bold text-[#0f172a]">
                    {formatINR(pay.dueInINR > 0 ? pay.dueInINR : pay.totalInINR)}
                  </span>
                </div>

                {/* Inline Mobile Cancellation Confirmation */}
                {isInlineConfirming ? (
                  <div className="md:hidden bg-[#fff1f2] border border-[#fecdd3] rounded-[10px] p-[12px] flex flex-col gap-[10px]">
                    <p className="font-open-sans font-bold text-[13px] text-[#9f1239]">
                      Request cancellation for {displayId}?
                    </p>
                    <div className="flex items-center gap-[8px]">
                      <button
                        type="button"
                        onClick={() => setInlineConfirmOrderId(null)}
                        disabled={cancellingOrderId === order.id}
                        className="flex-1 bg-white border border-[#e2e8f0] rounded-[8px] min-h-[38px] font-open-sans font-bold text-[12px] text-[#0f172a] cursor-pointer"
                      >
                        Keep order
                      </button>
                      <button
                        type="button"
                        onClick={() => handleConfirmInlineCancel(order)}
                        disabled={cancellingOrderId === order.id}
                        className="flex-1 bg-[#e11d48] text-white rounded-[8px] min-h-[38px] font-open-sans font-bold text-[12px] cursor-pointer disabled:opacity-60"
                      >
                        {cancellingOrderId === order.id
                          ? "Cancelling..."
                          : "Request cancellation"}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Bottom Actions Strip */
                  <div className="flex items-center justify-between gap-[10px] pt-[12px] border-t-[0.8px] border-[#f1f5f9]">
                    <span className="hidden md:inline font-open-sans text-[12px] text-[#526176]">
                      {order.orderStatus === "cancelled"
                        ? "Cancellation requested"
                        : pay.dueInINR > 0
                        ? `Payment due on delivery · ${formatINR(pay.dueInINR)}`
                        : "Prepaid order"}
                    </span>

                    <div className="grid grid-cols-2 md:flex items-center gap-[10px] md:gap-[8px] w-full md:w-auto md:justify-end">
                      {canCancel && (
                        <>
                          <button
                            type="button"
                            onClick={() => onCancelOrderDesktop(order)}
                            className="hidden md:flex bg-white border border-[#e2e8f0] hover:border-rose-300 text-[#ec003f] rounded-[8px] px-[12px] py-[8px] font-montserrat font-bold text-[11px] uppercase tracking-[0.5px] cursor-pointer transition-colors"
                          >
                            Cancel Order
                          </button>
                          <button
                            type="button"
                            onClick={() => setInlineConfirmOrderId(order.id)}
                            className="md:hidden bg-white border border-[#e2e8f0] text-[#0f172a] rounded-[8px] min-h-[40px] font-open-sans font-bold text-[13px] cursor-pointer"
                          >
                            Cancel order
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => onTrackOrder(order)}
                        className={`${
                          !canCancel ? "col-span-2 md:col-span-1" : ""
                        } bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[8px] px-[14px] py-[8px] min-h-[40px] md:min-h-[36px] font-open-sans md:font-montserrat font-bold text-[13px] md:text-[11px] md:uppercase md:tracking-[0.5px] cursor-pointer transition-colors`}
                      >
                        <span className="md:hidden">Track order</span>
                        <span className="hidden md:inline">Track Order</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
