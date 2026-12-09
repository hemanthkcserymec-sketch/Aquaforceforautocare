"use client";

import React, { useEffect, useState } from "react";
import { ACCOUNT_ASSET_PREFIX } from "@/components/account/accountTypes";
import { resolveAccountReturnUrl } from "@/lib/masterAccountUrl";

interface LogoutConfirmModalProps {
  isOpen: boolean;
  onStaySignedIn: () => void;
  onConfirmLogout: () => void;
}

export function LogoutConfirmModal({
  isOpen,
  onStaySignedIn,
  onConfirmLogout,
}: LogoutConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onStaySignedIn();
      }}
    >
      <div className="bg-white border border-[#e2e8f0] rounded-[16px] w-full max-w-[400px] p-[22px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] flex flex-col gap-[16px]">
        <div className="flex flex-col gap-[6px]">
          <h2 className="font-montserrat font-bold text-[19px] text-[#0f172a]">
            Log out of My Account?
          </h2>
          <p className="font-open-sans text-[13px] leading-[20px] text-[#526176]">
            You’ll need to sign in again to view your orders and account
            details.
          </p>
        </div>

        <div className="flex items-center gap-[10px] pt-[4px]">
          <button
            type="button"
            onClick={onStaySignedIn}
            className="flex-1 bg-white border border-[#e2e8f0] hover:bg-slate-50 rounded-[9px] min-h-[42px] font-open-sans font-bold text-[13px] text-[#0f172a] cursor-pointer transition-colors"
          >
            Stay signed in
          </button>
          <button
            type="button"
            onClick={onConfirmLogout}
            className="flex-1 bg-[#ec003f] hover:bg-[#be123c] text-white rounded-[9px] min-h-[42px] font-open-sans font-bold text-[13px] cursor-pointer transition-colors"
          >
            Log out
          </button>
        </div>
      </div>
    </div>
  );
}

interface SignedOutViewProps {
  onSignInAgain: () => void;
}

export function SignedOutView({ onSignInAgain }: SignedOutViewProps) {
  const [returnHref, setReturnHref] = useState<string>("/");

  useEffect(() => {
    setReturnHref(resolveAccountReturnUrl());
  }, []);

  const handleBackToOrigin = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    window.location.href = resolveAccountReturnUrl();
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] md:bg-[#f8fafc] flex flex-col">
      {/* Mobile PROMEC Navbar */}
      <div className="md:hidden w-full px-[16px] pt-[10px] pb-[4px]">
        <div className="bg-[#1b1c1e] rounded-[12px] min-h-[54px] px-[16px] py-[5px] shadow-[0_6px_14px_rgba(15,18,23,0.24)] flex items-center">
          <a href={returnHref} onClick={handleBackToOrigin} aria-label="PROMEC Home">
            <img
              src={`${ACCOUNT_ASSET_PREFIX}/0b518.svg`}
              alt="PROMEC"
              className="w-[166px] h-[15.44px] block object-contain"
            />
          </a>
        </div>
      </div>

      {/* Desktop Top Header */}
      <header className="hidden md:flex h-[64px] w-full items-center border-b border-[#e2e8f0] bg-white px-[32px]">
        <a href={returnHref} onClick={handleBackToOrigin} className="flex items-center gap-[12px]">
          <div className="flex size-[36px] items-center justify-center rounded-full border border-[#e2e8f0] bg-white">
            <img
              src={`${ACCOUNT_ASSET_PREFIX}/88975.svg`}
              alt="Back"
              className="size-[18px] block"
            />
          </div>
          <span className="font-montserrat font-bold text-[16px] text-[#0f1729]">
            My Account
          </span>
        </a>
      </header>

      <div className="flex-1 flex items-center justify-center p-[16px]">
        <div className="bg-white border border-[#e2e8f0] rounded-[16px] w-full max-w-[420px] p-[24px] md:p-[32px] text-center flex flex-col items-center gap-[16px] shadow-xs">
          <div className="flex flex-col gap-[6px]">
            <h1 className="font-montserrat font-bold text-[22px] text-[#0f172a]">
              You’re logged out
            </h1>
            <p className="font-open-sans text-[13px] text-[#526176] leading-[20px]">
              Sign in again to access your orders and account details.
            </p>
          </div>

          <div className="flex flex-col gap-[10px] w-full pt-[4px]">
            <button
              type="button"
              onClick={onSignInAgain}
              className="w-full bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[9px] min-h-[44px] font-open-sans font-bold text-[14px] cursor-pointer transition-colors"
            >
              Sign in
            </button>
            <a
              href={returnHref}
              onClick={handleBackToOrigin}
              className="w-full bg-white border border-[#e2e8f0] hover:bg-slate-50 rounded-[9px] min-h-[44px] flex items-center justify-center font-open-sans font-bold text-[14px] text-[#0f172a] transition-colors"
            >
              Back
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
