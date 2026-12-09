"use client";

import React, { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import {
  ACCOUNT_ASSET_PREFIX,
  AccountTab,
} from "@/components/account/accountTypes";
import { resolveAccountReturnUrl } from "@/lib/masterAccountUrl";

interface AccountShellProps {
  activeTab: AccountTab;
  onSelectTab: (tab: AccountTab) => void;
  displayName: string;
  phone: string;
  hasOrders: boolean;
  openClaimsCount: number;
  mobileMenuOpen: boolean;
  onToggleMobileMenu: (open?: boolean) => void;
  onRequestLogout: () => void;
  onOpenCareDesk: () => void;
  showVipBadge?: boolean;
  showFooter?: boolean;
  children: React.ReactNode;
}

const DESKTOP_NAV_ITEMS: Array<{
  id: Exclude<AccountTab, "dashboard" | "order_detail">;
  label: string;
  activeIcon: string;
  inactiveIcon: string;
}> = [
  {
    id: "orders",
    label: "Orders",
    activeIcon: `${ACCOUNT_ASSET_PREFIX}/1ddd6.svg`,
    inactiveIcon: `${ACCOUNT_ASSET_PREFIX}/16b8b.svg`,
  },
  {
    id: "claims",
    label: "Claims & Replacements",
    activeIcon: `${ACCOUNT_ASSET_PREFIX}/29b88.svg`,
    inactiveIcon: `${ACCOUNT_ASSET_PREFIX}/bf73d.svg`,
  },
  {
    id: "warranty",
    label: "Warranty & Help",
    activeIcon: `${ACCOUNT_ASSET_PREFIX}/86795.svg`,
    inactiveIcon: `${ACCOUNT_ASSET_PREFIX}/34f22.svg`,
  },
  {
    id: "profile",
    label: "Profile",
    activeIcon: `${ACCOUNT_ASSET_PREFIX}/331ee.svg`,
    inactiveIcon: `${ACCOUNT_ASSET_PREFIX}/f04e2.svg`,
  },
];

export default function AccountShell({
  activeTab,
  onSelectTab,
  displayName,
  phone,
  hasOrders,
  openClaimsCount,
  mobileMenuOpen,
  onToggleMobileMenu,
  onRequestLogout,
  onOpenCareDesk,
  showVipBadge = false,
  showFooter = false,
  children,
}: AccountShellProps) {
  const initial = (displayName || "A").charAt(0).toUpperCase();
  const formattedPhone = phone.startsWith("+") ? phone : `+91 ${phone}`;
  const [returnHref, setReturnHref] = useState<string>("/");

  useEffect(() => {
    setReturnHref(resolveAccountReturnUrl());
  }, []);

  const handleBackToOrigin = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.location.href = resolveAccountReturnUrl();
  };

  const isSidebarActive = (itemId: string) => {
    if (itemId === "orders" && activeTab === "order_detail") return true;
    return activeTab === itemId;
  };

  return (
    <div
      data-account-shell
      className="min-h-screen bg-[#f5f7fa] md:bg-[#f8fafc] flex flex-col font-open-sans text-[#0f172a]"
    >
      {/* Override layout body overflow:auto!important on /account so position:sticky binds cleanly to the viewport */}
      <style>{`
        html.promec-preloader-done body:has([data-account-shell]) {
          overflow: visible !important;
        }
      `}</style>
      {/* Desktop Top Header */}
      <header className="hidden md:flex sticky top-0 z-30 h-[64px] w-full items-center justify-between border-b-[0.8px] border-[#e2e8f0] bg-white/95 backdrop-blur-[12px] px-[32px] shadow-[0_1px_0_0_rgba(0,0,0,0.05)]">
        <a
          href={returnHref}
          onClick={handleBackToOrigin}
          className="flex items-center gap-[12px] group cursor-pointer"
        >
          <div className="flex size-[36px] shrink-0 items-center justify-center rounded-full border-[0.8px] border-[rgba(226,232,240,0.9)] bg-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] group-hover:border-slate-300 transition-colors">
            <div className="pr-[2px]">
              <img
                src={`${ACCOUNT_ASSET_PREFIX}/88975.svg`}
                alt="Back"
                className="size-[18px] block"
              />
            </div>
          </div>
          <span className="font-montserrat font-bold text-[16px] leading-[24px] text-[#0f1729]">
            My Account
          </span>
        </a>

        {showVipBadge && (
          <button
            type="button"
            onClick={onOpenCareDesk}
            className="flex items-center gap-[6px] rounded-full border-[0.8px] border-[#fee685] bg-[#fffbeb] px-[12px] py-[6px] cursor-pointer hover:bg-[#fef3c7] transition-colors"
          >
            <img
              src={`${ACCOUNT_ASSET_PREFIX}/49919.svg`}
              alt=""
              className="size-[12px] block"
            />
            <span className="font-montserrat font-bold text-[10px] tracking-[0.5px] uppercase text-[#b45309]">
              VIP Support
            </span>
          </button>
        )}
      </header>

      {/* Mobile White Top Header + Hamburger (=) matching Figma */}
      <header className="md:hidden sticky top-0 z-30 h-[56px] w-full bg-white border-b border-[#e2e8f0] px-[16px] flex items-center justify-between">
        <a
          href={returnHref}
          onClick={handleBackToOrigin}
          className="flex items-center gap-[12px] cursor-pointer"
        >
          <div className="flex size-[36px] shrink-0 items-center justify-center rounded-full border-[0.8px] border-[rgba(226,232,240,0.9)] bg-white">
            <div className="pr-[2px]">
              <img
                src={`${ACCOUNT_ASSET_PREFIX}/88975.svg`}
                alt="Back"
                className="size-[18px] block"
              />
            </div>
          </div>
          <span className="font-montserrat font-bold text-[16px] leading-[24px] text-[#0f1729]">
            My Account
          </span>
        </a>

        <button
          type="button"
          onClick={() => onToggleMobileMenu(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? "Close account menu" : "Open account menu"}
          className="flex items-center justify-center size-[40px] cursor-pointer"
        >
          <div className="flex flex-col items-center justify-center gap-[5px] w-[22px]">
            <span className="w-full h-[1.6px] bg-[#0f1729] block rounded-full" />
            <span className="w-full h-[1.6px] bg-[#0f1729] block rounded-full" />
          </div>
        </button>
      </header>

      {/* Mobile Full Account Menu View (Figma Mobile Menu) */}
      {mobileMenuOpen ? (
        <div className="md:hidden flex-1 px-[16px] pt-[24px] pb-[28px] bg-[#f5f7fa] flex flex-col gap-[20px]">
          {/* Centered User Avatar + Name + Phone */}
          <div className="flex flex-col items-center text-center">
            <div
              className="flex size-[48px] shrink-0 items-center justify-center rounded-[14px] text-white font-montserrat font-bold text-[18px] shadow-xs"
              style={{
                backgroundImage:
                  "linear-gradient(135deg, rgb(0, 102, 204) 0%, rgb(0, 64, 140) 100%)",
              }}
            >
              {initial}
            </div>
            <p className="font-montserrat font-bold text-[18px] text-[#0f172b] mt-[10px]">
              {displayName}
            </p>
            <p className="font-open-sans text-[12px] text-[#62748e] mt-[2px]">
              {formattedPhone}
            </p>
          </div>

          {/* Clean Grouped White List with Right Chevrons */}
          <div className="bg-white border border-[#e2e8f0] rounded-[14px] divide-y divide-[#f1f5f9] overflow-hidden">
            {hasOrders && (
              <button
                type="button"
                onClick={() => {
                  onSelectTab("dashboard");
                  onToggleMobileMenu(false);
                }}
                className="flex items-center justify-between w-full min-h-[50px] px-[16px] text-[14px] font-bold font-open-sans text-[#0f172a] hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <span>Dashboard</span>
                <ChevronRight className="size-[16px] text-[#64748b]" />
              </button>
            )}

            {DESKTOP_NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onToggleMobileMenu(false);
                }}
                className="flex items-center justify-between w-full min-h-[50px] px-[16px] text-[14px] font-bold font-open-sans text-[#0f172a] hover:bg-slate-50 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-[8px]">
                  <span>{item.label}</span>
                  {item.id === "claims" && openClaimsCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-[#b45309] text-[11px] font-bold">
                      {openClaimsCount}
                    </span>
                  )}
                </div>
                <ChevronRight className="size-[16px] text-[#64748b]" />
              </button>
            ))}

            <button
              type="button"
              onClick={() => {
                onToggleMobileMenu(false);
                onRequestLogout();
              }}
              className="flex items-center justify-between w-full min-h-[50px] px-[16px] text-[14px] font-bold font-open-sans text-[#dc2626] hover:bg-rose-50 cursor-pointer transition-colors"
            >
              <span>Log out</span>
              <ChevronRight className="size-[16px] text-[#dc2626]" />
            </button>
          </div>
        </div>
      ) : (
        /* Main Desktop + Mobile Body */
        <div className="flex-1 w-full max-w-[1360px] mx-auto px-[16px] md:px-[32px] pt-[16px] pb-[28px] md:py-[24px] flex flex-col md:flex-row items-start gap-[24px]">
          {/* Desktop Left Sidebar */}
          <aside
            data-account-sidebar
            className="hidden md:flex w-[288px] shrink-0 self-start md:sticky md:top-[88px] h-[calc(100vh-112px)] max-h-[715.59px] min-h-[440px] flex-col justify-between bg-white border-[0.8px] border-[rgba(226,232,240,0.9)] rounded-[16px] p-[16px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)] overflow-y-auto"
          >
            <div>
              {/* User header — clicking navigates to Dashboard */}
              <div className="pb-[12px]">
                <button
                  type="button"
                  onClick={() => onSelectTab("dashboard")}
                  className="flex w-full items-center gap-[12px] px-[8px] pt-[8px] pb-[12px] rounded-[12px] hover:bg-slate-50/80 transition-colors text-left cursor-pointer"
                  title="Go to Dashboard"
                >
                  <div
                    className="flex size-[40px] shrink-0 items-center justify-center rounded-[12px] drop-shadow-[0_1px_1px_rgba(0,0,0,0.05)]"
                    style={{
                      backgroundImage:
                        "linear-gradient(135deg, rgb(0, 102, 204) 0%, rgb(0, 99, 199) 7.14%, rgb(0, 96, 195) 14.29%, rgb(0, 94, 190) 21.43%, rgb(0, 91, 185) 28.57%, rgb(0, 88, 181) 35.71%, rgb(0, 85, 176) 42.86%, rgb(0, 83, 171) 50%, rgb(0, 80, 167) 57.14%, rgb(0, 77, 162) 64.29%, rgb(0, 75, 158) 71.43%, rgb(0, 72, 153) 78.57%, rgb(0, 69, 149) 85.71%, rgb(0, 67, 144) 92.86%, rgb(0, 64, 140) 100%)",
                    }}
                  >
                    <span className="font-montserrat font-bold text-[16px] leading-[24px] text-white">
                      {initial}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 flex flex-col gap-[4px]">
                    <p className="font-montserrat font-bold text-[16px] leading-[16px] text-[#0f172b] truncate">
                      {displayName}
                    </p>
                    <p className="font-open-sans font-normal text-[11px] leading-[16.5px] text-[#62748e] truncate">
                      {formattedPhone}
                    </p>
                  </div>
                </button>
              </div>

              {/* Navigation Buttons */}
              <nav className="flex flex-col gap-[8px]" aria-label="Account sections">
                {DESKTOP_NAV_ITEMS.map((item) => {
                  const active = isSidebarActive(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`flex h-[44px] w-full items-center justify-between px-[14px] py-[12px] rounded-[12px] border-[0.8px] cursor-pointer transition-all ${
                        active
                          ? "bg-[#0066cc] border-[#0066cc] text-white shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                          : "bg-white border-transparent text-[#314158] hover:bg-[#f8fafc]"
                      }`}
                    >
                      <div className="flex items-center gap-[12px]">
                        <img
                          src={active ? item.activeIcon : item.inactiveIcon}
                          alt=""
                          className="size-[18px] block shrink-0"
                        />
                        <span
                          className={`font-open-sans font-bold text-[14px] leading-[20px] whitespace-nowrap ${
                            active ? "text-white" : "text-[#314158]"
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      {item.id === "claims" && openClaimsCount > 0 && !active && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-[#b45309] font-montserrat font-bold text-[10px]">
                          {openClaimsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Bottom Log Out Button */}
            <div className="pt-[12px] border-t-[0.8px] border-[#f1f5f9]">
              <button
                type="button"
                onClick={onRequestLogout}
                className="flex w-full items-center gap-[12px] px-[14px] py-[10px] rounded-[12px] hover:bg-rose-50/70 transition-colors cursor-pointer"
              >
                <img
                  src={`${ACCOUNT_ASSET_PREFIX}/23be2.svg`}
                  alt=""
                  className="size-[17px] block shrink-0"
                />
                <span className="font-open-sans font-bold text-[14px] leading-[20px] text-[#ec003f]">
                  Log Out
                </span>
              </button>
            </div>
          </aside>

          {/* Main Right Content */}
          <main className="w-full min-w-0 flex-1">
            {activeTab !== "dashboard" && activeTab !== "order_detail" && (
              <div className="md:hidden mb-[4px]">
                <button
                  type="button"
                  onClick={() => {
                    if (hasOrders) {
                      onSelectTab("dashboard");
                    } else {
                      onToggleMobileMenu(true);
                    }
                  }}
                  className="inline-flex items-center min-h-[36px] font-open-sans font-bold text-[14px] text-[#0066cc] cursor-pointer"
                >
                  ‹  Back
                </button>
              </div>
            )}
            {children}
          </main>
        </div>
      )}

      {/* Optional Footer shown on Order Detail pages per Figma 02A..02D */}
      {showFooter && !mobileMenuOpen && (
        <footer className="hidden md:block w-full bg-white border-t border-[#e2e8f0] mt-auto">
          <div className="max-w-[1360px] mx-auto px-[32px] py-[20px] flex items-center justify-between text-[11px] font-montserrat font-bold tracking-[0.5px] uppercase text-[#64748b]">
            <span>© 2026 PROMEC INDIA • AMEC MOBILITY PRIVATE LIMITED</span>
            <span>Nagpur, Maharashtra, India</span>
          </div>
        </footer>
      )}
    </div>
  );
}
