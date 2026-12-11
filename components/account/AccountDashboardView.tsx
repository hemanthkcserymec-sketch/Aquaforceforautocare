"use client";

import React, { useState } from "react";
import type { PromecOrder } from "@/lib/orderStore";
import type { PromecDispute } from "@/lib/disputeStore";
import { EmptyBoxSvg } from "@/components/account/AccountOrdersView";
import {
  ACCOUNT_ASSET_PREFIX,
  AccountTab,
  CATEGORY_STYLE_MAP,
  OrderStatusFilter,
  getOrderCategory,
  getOrderDisplayId,
  getOrderStatusBadge,
  isOrderDelivered,
  isOrderInTransit,
} from "@/components/account/accountTypes";

interface AccountDashboardViewProps {
  displayName: string;
  orders: PromecOrder[];
  disputes: PromecDispute[];
  onNavigateTab: (tab: AccountTab, orderFilter?: OrderStatusFilter) => void;
  onSelectOrder: (order: PromecOrder) => void;
  onTrackOrder: (order: PromecOrder) => void;
  onOpenCareDesk: () => void;
  onOpenAddOrderId: () => void;
}

export default function AccountDashboardView({
  displayName,
  orders,
  disputes,
  onNavigateTab,
  onSelectOrder,
  onTrackOrder,
  onOpenCareDesk,
  onOpenAddOrderId,
}: AccountDashboardViewProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const totalOrdersCount = orders.length;
  const inTransitCount = orders.filter(isOrderInTransit).length;
  const deliveredCount = orders.filter(isOrderDelivered).length;
  const activeClaimsCount = disputes.filter(
    (d) => d.status !== "resolved" && d.status !== "rejected"
  ).length;

  const filteredRecentOrders = orders
    .filter((o) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return (
        getOrderDisplayId(o).toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        (o.fulfillment?.waybill || "").toLowerCase().includes(q)
      );
    })
    .slice(0, 4);

  return (
    <div className="flex flex-col gap-[16px] md:gap-[18px] w-full">
      {/* Top Welcome Banner + 4 KPI Cards (Desktop) / Compact Heading + 2x2 KPIs (Mobile) */}
      <div
        className="md:border-[0.8px] md:border-[rgba(226,232,240,0.9)] md:rounded-[16px] md:p-[20px] md:drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] w-full flex flex-col gap-[14px] md:gap-0"
        style={{
          backgroundImage:
            "linear-gradient(169.15deg, rgb(255, 255, 255) 0%, rgba(252, 254, 255, 0.6) 25%, rgba(249, 253, 255, 0.4) 37.5%, rgba(240, 249, 255, 0.2) 50%, rgba(239, 246, 255, 0.2) 100%)",
        }}
      >
        {/* Header Row */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[6px] md:gap-[12px] bg-[#f5f7fa] md:bg-transparent">
          <div className="flex items-center justify-between gap-[12px]">
            <h1 className="font-montserrat font-bold text-[23px] md:text-[20px] leading-[1.2] md:leading-[28px] text-[#0f1729]">
              Welcome, {displayName}
            </h1>

            {/* Mobile inline CARE DESK pill matching Figma Image 2 */}
            <button
              type="button"
              onClick={onOpenCareDesk}
              className="md:hidden bg-white border border-[#e2e8f0] rounded-[10px] px-[10px] py-[7px] flex items-center gap-[5px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.04)] cursor-pointer shrink-0"
            >
              <img
                src={`${ACCOUNT_ASSET_PREFIX}/167ba.svg`}
                alt=""
                className="size-[13px] block shrink-0"
              />
              <span className="font-open-sans font-bold text-[11px] leading-[14px] text-[#526176] tracking-[0.5px] uppercase whitespace-nowrap">
                Care Desk
              </span>
            </button>
          </div>

          <p className="md:hidden font-open-sans text-[13px] leading-[18px] text-[#45556c]">
            Track your purchases and get help with your Aquaforce® 1400.
          </p>

          <div className="hidden md:flex flex-col">
            <p className="font-open-sans text-[12px] leading-[16px] text-[#45556c] mt-[2px]">
              Live Delhivery express tracking, 1-year warranty coverage &amp; fast replacement claims.
            </p>
          </div>

          <div className="hidden md:flex items-center gap-[12px]">
            <button
              type="button"
              onClick={onOpenCareDesk}
              className="bg-white border border-[#e2e8f0] rounded-[12px] px-[12px] py-[8px] flex items-center justify-center gap-[6px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] hover:border-slate-300 transition-colors cursor-pointer"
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
              className="flex bg-[#0068c9] hover:bg-[#0057ab] h-[32px] px-[16px] rounded-[8px] items-center justify-center text-white font-open-sans font-bold text-[14px] whitespace-nowrap cursor-pointer transition-colors"
            >
              +  Add Order ID
            </button>
          </div>
        </div>

        {/* KPI Cards Row (2x2 on Mobile, 4x1 on Desktop) */}
        <div className="md:pt-[12px]">
          <div className="md:border-t-[0.8px] md:border-[#f1f5f9] md:pt-[12px] grid grid-cols-2 md:grid-cols-4 gap-[12px]">
            {[
              {
                mobileLabel: "Total orders",
                desktopLabel: "Total Orders",
                value: totalOrdersCount,
                colorClass: "text-[#0f172b]",
                targetTab: "orders" as const,
                orderFilter: "all" as const,
              },
              {
                mobileLabel: "In transit",
                desktopLabel: "In Transit",
                value: inTransitCount,
                colorClass: "text-[#0f172b] md:text-[#0066cc]",
                targetTab: "orders" as const,
                orderFilter: "in_transit" as const,
              },
              {
                mobileLabel: "Delivered",
                desktopLabel: "Delivered",
                value: deliveredCount,
                colorClass: "text-[#0f172b] md:text-[#009966]",
                targetTab: "orders" as const,
                orderFilter: "delivered" as const,
              },
              {
                mobileLabel: "Active claims",
                desktopLabel: "Active Claims",
                value: activeClaimsCount,
                colorClass: "text-[#0f172b] md:text-[#e17100]",
                targetTab: "claims" as const,
                orderFilter: undefined,
              },
            ].map((kpi) => (
              <button
                key={kpi.desktopLabel}
                type="button"
                onClick={() => onNavigateTab(kpi.targetTab, kpi.orderFilter)}
                className="bg-white md:bg-[rgba(248,250,252,0.8)] border border-[#e2e8f0] md:border-[rgba(226,232,240,0.7)] hover:border-[#0066cc] hover:bg-white rounded-[12px] p-[12px] text-left cursor-pointer transition-colors"
              >
                <p className="font-montserrat font-bold text-[12px] md:text-[11px] leading-[16.5px] text-[#62748e] md:tracking-[0.55px] md:uppercase">
                  <span className="md:hidden">{kpi.mobileLabel}</span>
                  <span className="hidden md:inline">{kpi.desktopLabel}</span>
                </p>
                <p
                  className={`font-montserrat font-bold text-[22px] md:text-[24px] leading-[30px] md:leading-[32px] mt-[2px] ${kpi.colorClass}`}
                >
                  {kpi.value}
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Card */}
      <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] md:p-[20px] flex flex-col gap-[14px]">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[10px]">
          <div className="flex items-center justify-between w-full md:w-auto">
            <h2 className="font-montserrat font-bold text-[16px] md:text-[20px] text-[#0f172a]">
              Recent orders
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab("orders")}
              className="md:hidden font-open-sans font-bold text-[13px] text-[#0066cc] cursor-pointer"
            >
              View all
            </button>
          </div>

          <div className="bg-white border border-[#d7e1ed] rounded-[8px] h-[44px] px-[12px] flex items-center gap-[9px] w-full md:w-[280px]">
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
        </div>

        {/* Desktop 4-col Table + Mobile Compact List */}
        {filteredRecentOrders.length === 0 ? (
          <div className="py-8 text-center border-t border-[#e2e8f0] flex flex-col items-center gap-3">
            <EmptyBoxSvg className="w-[64px] h-[60px] mx-auto" />
            <p className="text-[13px] text-[#526176] font-open-sans">
              {orders.length === 0
                ? "No orders placed under this account yet."
                : "No recent orders match that Order ID."}
            </p>
          </div>
        ) : (
          <div className="w-full">
            {/* Desktop Table Header */}
            <div className="hidden md:grid md:grid-cols-[1.35fr_1fr_1fr_112px] items-center gap-[18px] bg-[#f1f5f9] px-[12px] py-[10px] rounded-[7px]">
              <span className="font-open-sans font-bold text-[12px] text-[#526176]">
                Order
              </span>
              <span className="font-open-sans font-bold text-[12px] text-[#526176]">
                Category
              </span>
              <span className="font-open-sans font-bold text-[12px] text-[#526176]">
                Status
              </span>
              <span className="font-open-sans font-bold text-[12px] text-[#526176] text-center">
                Action
              </span>
            </div>

            <div className="divide-y divide-[#e2e8f0] border-t md:border-t-0 border-[#e2e8f0]">
              {filteredRecentOrders.map((order) => {
                const displayId = getOrderDisplayId(order);
                const category = getOrderCategory(order);
                const catStyle = CATEGORY_STYLE_MAP[category];
                const statusBadge = getOrderStatusBadge(order);

                return (
                  <div
                    key={order.id}
                    className="flex items-center justify-between md:grid md:grid-cols-[1.35fr_1fr_1fr_112px] gap-[12px] md:gap-[18px] px-0 md:px-[12px] py-[12px] md:py-[11px]"
                  >
                    {/* Order ID + Category on mobile / Order ID + Product on desktop */}
                    <button
                      type="button"
                      onClick={() => onSelectOrder(order)}
                      className="flex flex-col items-start gap-[4px] md:gap-[3px] text-left cursor-pointer group"
                    >
                      <span
                        className={`md:hidden ${catStyle.bg} ${catStyle.text} px-[10px] py-[4px] rounded-[99px] font-open-sans font-bold text-[11px]`}
                      >
                        {category}
                      </span>
                      <span className="font-open-sans font-bold text-[14px] text-[#0f172a] group-hover:text-[#0066cc] transition-colors">
                        {displayId}
                      </span>
                      <span className="hidden md:inline font-open-sans text-[12px] text-[#526176]">
                        Aquaforce® 1400
                      </span>
                    </button>

                    {/* Desktop Category Pill */}
                    <div className="hidden md:flex items-start">
                      <span
                        className={`${catStyle.bg} ${catStyle.text} px-[10px] py-[4px] rounded-[99px] font-open-sans font-bold text-[11px] whitespace-nowrap`}
                      >
                        {category}
                      </span>
                    </div>

                    {/* Desktop Status Pill */}
                    <div className="hidden md:flex items-start">
                      <span
                        className={`${statusBadge.pillBg} ${statusBadge.pillText} px-[8px] py-[4px] rounded-[6px] font-open-sans font-bold text-[12px] whitespace-nowrap`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    {/* Track Order Action */}
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order)}
                      className="bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] px-[12px] py-[9px] min-h-[38px] md:w-[112px] flex items-center justify-center font-open-sans font-bold text-[13px] text-[#0066cc] whitespace-nowrap cursor-pointer transition-colors"
                    >
                      Track order
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Desktop View All Strip */}
        <button
          type="button"
          onClick={() => onNavigateTab("orders")}
          className="hidden md:flex w-full h-[38px] items-center justify-center rounded-[6.4px] bg-[#eff6ff] hover:bg-[#dbeafe] text-[#0068c9] font-open-sans font-bold text-[11.2px] cursor-pointer transition-colors"
        >
          View all
        </button>
      </div>

      {/* Desktop Bottom Order Help Card */}
      <div className="hidden md:flex bg-white border border-[#e2e8f0] rounded-[14px] p-[18px] items-center justify-between">
        <div className="flex flex-col gap-[4px]">
          <h3 className="font-montserrat font-bold text-[17px] text-[#0f172a]">
            Order help
          </h3>
          <p className="font-open-sans text-[13px] text-[#526176]">
            Check a claim or view warranty coverage.
          </p>
        </div>

        <div className="flex items-center gap-[8px]">
          <button
            type="button"
            onClick={() => onNavigateTab("claims")}
            className="bg-[#f1f5f9] hover:bg-[#e2e8f0] rounded-[8px] px-[12px] py-[9px] font-open-sans font-bold text-[13px] text-[#0f172a] cursor-pointer transition-colors"
          >
            View claims
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("warranty")}
            className="bg-[#f1f5f9] hover:bg-[#e2e8f0] rounded-[8px] px-[12px] py-[9px] font-open-sans font-bold text-[13px] text-[#0f172a] cursor-pointer transition-colors"
          >
            Warranty &amp; Help
          </button>
        </div>
      </div>
    </div>
  );
}
