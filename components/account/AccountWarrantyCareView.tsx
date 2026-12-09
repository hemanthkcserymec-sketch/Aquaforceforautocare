"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import type { PromecOrder } from "@/lib/orderStore";
import {
  ACCOUNT_ASSET_PREFIX,
  CareDeskTab,
  getOrderDisplayId,
} from "@/components/account/accountTypes";

interface AccountWarrantyCareViewProps {
  hasPlacedOrder: boolean;
  onOpenCareDesk: (initialTab?: CareDeskTab) => void;
}

export default function AccountWarrantyCareView({
  hasPlacedOrder,
  onOpenCareDesk,
}: AccountWarrantyCareViewProps) {
  return (
    <div className="flex flex-col gap-[16px] w-full">
      {/* Page Heading */}
      <div className="flex flex-col gap-[6px]">
        <h1 className="font-montserrat font-bold text-[23px] md:text-[30px] leading-tight text-[#0f172a]">
          Warranty &amp; Help
        </h1>
        <p className="font-open-sans text-[13px] md:text-[14px] text-[#526176]">
          <span className="md:hidden">Check coverage and find product support.</span>
          <span className="hidden md:inline">
            Check warranty coverage or get help with your Aquaforce® 1400.
          </span>
        </p>
      </div>

      {/* Blue Gradient Warranty Coverage Card */}
      <div className="relative overflow-hidden rounded-[14px] md:rounded-[12px] border border-[#d3e4f8] bg-[#eaf3ff] md:bg-gradient-to-r md:from-white md:from-[53.76%] md:via-[#f8fbff] md:via-[65%] md:to-[#dceeff] p-[14px] md:p-[20px] flex flex-col gap-[14px] md:gap-[39px]">
        {/* Decorative Shield Illustration */}
        <img
          src={`${ACCOUNT_ASSET_PREFIX}/e49ff.svg`}
          alt="Warranty Shield"
          className="pointer-events-none select-none absolute bottom-[-19px] right-[-32px] w-[172.24px] h-[126px] md:bottom-[-16.5px] md:right-[-9.36px] md:w-[269.36px] md:h-[197.53px]"
        />

        <div className="relative z-10 flex flex-col gap-[6px]">
          <div className="flex items-start justify-between md:justify-start gap-[12px]">
            <h2 className="font-montserrat font-bold text-[18px] md:text-[19px] text-[#0f172a]">
              <span className="md:hidden block">Aquaforce® 1400 warranty</span>
              <span className="md:hidden block">1-year</span>
              <span className="hidden md:inline">
                1-Year Warranty Aquaforce® 1400
              </span>
            </h2>

            <span
              className={`px-[9px] py-[4px] md:py-[5px] rounded-[6px] font-open-sans font-bold text-[11px] md:text-[12px] shrink-0 ${
                hasPlacedOrder
                  ? "bg-[#dcfce7] text-[#166534]"
                  : "bg-[#f1f5f9] text-[#475569]"
              }`}
            >
              {hasPlacedOrder ? "Active" : "Not active yet"}
            </span>
          </div>

          <p className="font-open-sans text-[12px] md:text-[13px] text-[#526176] max-w-[398px]">
            {hasPlacedOrder ? (
              <>
                <span className="md:hidden">
                  Comprehensive coverage across India.
                </span>
                <span className="hidden md:inline">
                  Comprehensive coverage across India for the components below.
                </span>
              </>
            ) : (
              "Activates automatically once you place an Aquaforce® 1400 order."
            )}
          </p>
        </div>

        {/* 4 Component Chips */}
        <div className="relative z-10 flex flex-wrap gap-[7px]">
          {[
            "High-pressure pump",
            "Motor",
            "25V battery cells",
            "Circuit board",
          ].map((part) => (
            <span
              key={part}
              className="bg-[#f5f8fe] md:bg-[#f1f5f9] px-[8px] py-[4px] rounded-[6px] font-open-sans font-bold text-[11px] text-[#334155]"
            >
              {part}
            </span>
          ))}
        </div>
      </div>

      {/* Mobile Compact Contact Support Card */}
      <div className="md:hidden bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] flex flex-col gap-[12px]">
        <h2 className="font-montserrat font-bold text-[16px] text-[#0f172a]">
          Contact support
        </h2>
        <button
          type="button"
          onClick={() => onOpenCareDesk("contact")}
          className="bg-white border border-[#e2e8f0] rounded-[9px] min-h-[44px] w-full font-open-sans font-bold text-[13px] text-[#0066cc] cursor-pointer"
        >
          WhatsApp and phone support
        </button>
        <button
          type="button"
          onClick={() => onOpenCareDesk("callback")}
          className="bg-white border border-[#e2e8f0] rounded-[9px] min-h-[44px] w-full font-open-sans font-bold text-[13px] text-[#0066cc] cursor-pointer"
        >
          Request a callback
        </button>
      </div>

      {/* Desktop 3 Support Channel Cards */}
      <div className="hidden md:flex flex-col gap-[10px]">
        <h2 className="font-montserrat font-bold text-[18px] text-[#0f172a]">
          Contact support
        </h2>

        <div className="grid grid-cols-3 gap-[14px]">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[16px] min-h-[148px] flex flex-col justify-between gap-[10px]">
            <div className="flex flex-col gap-[8px]">
              <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                WhatsApp
              </h3>
              <p className="font-open-sans text-[13px] text-[#526176]">
                Message PROMEC and share photos of the issue.
              </p>
            </div>
            <a
              href="https://wa.me/917387588963"
              target="_blank"
              rel="noopener noreferrer"
              className="self-start bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] px-[12px] py-[8px] font-open-sans font-bold text-[13px] text-[#0066cc] transition-colors"
            >
              Chat on WhatsApp
            </a>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[16px] min-h-[148px] flex flex-col justify-between gap-[10px]">
            <div className="flex flex-col gap-[8px]">
              <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                Phone support
              </h3>
              <div className="font-open-sans text-[13px] text-[#526176]">
                <p>+91 7387588963</p>
                <p>9:30 am–7:30 pm IST</p>
              </div>
            </div>
            <a
              href="tel:+917387588963"
              className="self-start bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] px-[12px] py-[8px] font-open-sans font-bold text-[13px] text-[#0066cc] transition-colors"
            >
              Call support
            </a>
          </div>

          <div className="bg-white border border-[#e2e8f0] rounded-[12px] p-[16px] min-h-[148px] flex flex-col justify-between gap-[10px]">
            <div className="flex flex-col gap-[8px]">
              <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                Care Desk &amp; Quick fixes
              </h3>
              <p className="font-open-sans text-[13px] text-[#526176]">
                Request a technician callback or view quick fixes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenCareDesk("callback")}
              className="self-start bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[8px] px-[12px] py-[8px] font-open-sans font-bold text-[13px] text-[#0066cc] cursor-pointer transition-colors"
            >
              Open Care Desk
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =====================================================================
 * Care Desk Modal (Desktop Modal + Mobile Full Screen 1666:788..790)
 * ===================================================================== */
interface CareDeskModalProps {
  isOpen: boolean;
  initialTab?: CareDeskTab;
  onClose: () => void;
  phone: string;
  fullName: string;
  email: string;
  orders: PromecOrder[];
  defaultOrderId?: string;
}

export function CareDeskModal({
  isOpen,
  initialTab = "contact",
  onClose,
  phone,
  fullName,
  email,
  orders,
  defaultOrderId,
}: CareDeskModalProps) {
  const [tab, setTab] = useState<CareDeskTab>(initialTab);
  const [callbackPhone, setCallbackPhone] = useState(
    phone.startsWith("+") ? phone : `+91 ${phone}`
  );
  const [topic, setTopic] = useState("Machine and pressure");
  const [preferredTime, setPreferredTime] = useState("As soon as possible");
  const [issueNote, setIssueNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicketId, setSubmittedTicketId] = useState<string | null>(
    null
  );
  const [errorText, setErrorText] = useState("");

  React.useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setSubmittedTicketId(null);
      setErrorText("");
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handleRequestCallback = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorText("");
    try {
      const refOrderId =
        defaultOrderId || (orders[0] ? getOrderDisplayId(orders[0]) : "");
      const res = await fetch("/aquaforceforautocare/api/account/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: callbackPhone.replace(/\D/g, "").slice(-10) || phone,
          fullName: fullName || "Customer",
          email,
          orderId: refOrderId || undefined,
          category: "technical",
          subject: `Callback Request: ${topic}`,
          message:
            issueNote.trim() ||
            `Customer requested a technician callback (${topic}, preferred time: ${preferredTime}).`,
          priority: "high",
          callbackRequested: true,
          preferredCallbackTime: preferredTime,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to request callback.");
      }
      setSubmittedTicketId(data.ticketId || "TCK-REQUESTED");
      setIssueNote("");
    } catch (err: unknown) {
      setErrorText(
        err instanceof Error ? err.message : "Unable to submit request."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch md:items-center justify-center bg-[#f5f7fa] md:bg-slate-900/50 md:backdrop-blur-xs md:p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[600px] md:my-auto bg-[#f5f7fa] md:bg-white md:border md:border-[#e2e8f0] md:rounded-[18px] md:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-[16px] md:px-[24px] md:pt-[22px] md:pb-[12px] flex items-start justify-between gap-[12px]">
          <div className="flex flex-col gap-[4px]">
            <button
              type="button"
              onClick={onClose}
              className="md:hidden self-start flex items-center min-h-[40px] font-open-sans font-bold text-[14px] text-[#0066cc] cursor-pointer"
            >
              ‹  Back
            </button>
            <h2 className="font-montserrat font-bold text-[23px] md:text-[22px] text-[#0f172a]">
              {tab === "callback"
                ? "Request a callback"
                : tab === "quick_fixes"
                ? "Quick fixes"
                : "Care Desk"}
            </h2>
            <p className="font-open-sans text-[13px] text-[#526176]">
              {tab === "callback"
                ? "Choose a preferred time for a technician to call."
                : tab === "quick_fixes"
                ? "Troubleshooting steps for Aquaforce® 1400."
                : "Get help with your Aquaforce® 1400."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="hidden md:flex size-[32px] items-center justify-center rounded-full hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Close Care Desk"
          >
            <img
              src={`${ACCOUNT_ASSET_PREFIX}/d011a.svg`}
              alt="Close"
              className="size-[28px] block"
            />
          </button>
        </div>

        {/* 3 Tabs */}
        <div className="px-[16px] md:px-[24px] flex gap-[6px]">
          {[
            { id: "contact" as const, desktop: "Contact support", mobile: "Contact" },
            { id: "callback" as const, desktop: "Request a callback", mobile: "Callback" },
            { id: "quick_fixes" as const, desktop: "Quick fixes", mobile: "Quick fixes" },
          ].map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex-1 min-h-[44px] flex items-center justify-center font-open-sans font-bold text-[13px] cursor-pointer transition-colors border-b-2 ${
                  active
                    ? "border-[#0066cc] text-[#0066cc]"
                    : "border-[#e2e8f0] text-[#526176] hover:text-[#0f172a]"
                }`}
              >
                <span className="md:hidden">{t.mobile}</span>
                <span className="hidden md:inline">{t.desktop}</span>
              </button>
            );
          })}
        </div>

        {/* Panel Content */}
        <div className="p-[16px] md:p-[24px] flex flex-col gap-[12px]">
          {tab === "contact" && (
            <>
              <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] md:p-[16px] flex flex-col gap-[10px]">
                <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                  WhatsApp
                </h3>
                <p className="font-open-sans text-[13px] text-[#526176]">
                  Message PROMEC and share photos.
                </p>
                <a
                  href="https://wa.me/917387588963"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[9px] min-h-[44px] flex items-center justify-center font-open-sans font-bold text-[13px] text-[#0066cc] transition-colors"
                >
                  Chat on WhatsApp
                </a>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] md:p-[16px] flex flex-col gap-[10px]">
                <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                  Phone support
                </h3>
                <p className="font-open-sans text-[13px] text-[#526176]">
                  +91 7387588963 · 9:30 am–7:30 pm IST
                </p>
                <a
                  href="tel:+917387588963"
                  className="bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[9px] min-h-[44px] flex items-center justify-center font-open-sans font-bold text-[13px] text-[#0066cc] transition-colors"
                >
                  Call support
                </a>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] md:p-[16px] flex flex-col gap-[10px]">
                <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                  Email support
                </h3>
                <p className="font-open-sans text-[13px] text-[#526176]">
                  promec.india@gmail.com
                </p>
                <a
                  href="mailto:promec.india@gmail.com"
                  className="bg-white border border-[#e2e8f0] hover:border-[#0066cc] rounded-[9px] min-h-[44px] flex items-center justify-center font-open-sans font-bold text-[13px] text-[#0066cc] transition-colors"
                >
                  Send email
                </a>
              </div>
            </>
          )}

          {tab === "callback" && (
            <form
              onSubmit={handleRequestCallback}
              className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] md:p-[18px] flex flex-col gap-[12px]"
            >
              {submittedTicketId ? (
                <div className="py-[16px] text-center flex flex-col items-center gap-[10px]">
                  <CheckCircle2 className="size-[36px] text-[#059669]" />
                  <h3 className="font-montserrat font-bold text-[17px] text-[#0f172a]">
                    Callback request received
                  </h3>
                  <p className="font-open-sans text-[13px] text-[#526176]">
                    Ticket {submittedTicketId} has been logged. Our technician
                    will call {callbackPhone}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedTicketId(null)}
                    className="bg-[#0066cc] text-white rounded-[8px] px-[16px] py-[8px] font-open-sans font-bold text-[13px] cursor-pointer"
                  >
                    Submit another request
                  </button>
                </div>
              ) : (
                <>
                  {errorText && (
                    <p className="bg-rose-50 border border-rose-200 rounded-[8px] px-[10px] py-[8px] text-[12px] text-rose-700 font-bold">
                      {errorText}
                    </p>
                  )}

                  <div className="flex flex-col gap-[5px]">
                    <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                      Callback number
                    </label>
                    <input
                      type="text"
                      required
                      value={callbackPhone}
                      onChange={(e) => setCallbackPhone(e.target.value)}
                      className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[10px] font-open-sans text-[13px] text-[#0f172a] outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-[12px]">
                    <div className="flex flex-col gap-[5px]">
                      <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                        Topic
                      </label>
                      <select
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full bg-white border border-[#e2e8f0] rounded-[8px] p-[10px] font-open-sans text-[13px] text-[#0f172a] outline-none cursor-pointer"
                      >
                        <option value="Machine and pressure">
                          Machine and pressure
                        </option>
                        <option value="Battery & charger">
                          Battery &amp; charger
                        </option>
                        <option value="Missing accessories">
                          Missing accessories
                        </option>
                        <option value="Order & delivery status">
                          Order &amp; delivery status
                        </option>
                        <option value="Warranty & GST invoice">
                          Warranty &amp; GST invoice
                        </option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-[5px]">
                      <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                        Preferred time
                      </label>
                      <select
                        value={preferredTime}
                        onChange={(e) => setPreferredTime(e.target.value)}
                        className="w-full bg-white border border-[#e2e8f0] rounded-[8px] p-[10px] font-open-sans text-[13px] text-[#0f172a] outline-none cursor-pointer"
                      >
                        <option value="As soon as possible">
                          As soon as possible
                        </option>
                        <option value="Morning (9:30 AM - 1:00 PM)">
                          Morning (9:30 AM - 1:00 PM)
                        </option>
                        <option value="Afternoon (1:00 PM - 4:30 PM)">
                          Afternoon (1:00 PM - 4:30 PM)
                        </option>
                        <option value="Evening (4:30 PM - 7:30 PM)">
                          Evening (4:30 PM - 7:30 PM)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-[5px]">
                    <label className="font-open-sans font-bold text-[12px] text-[#526176]">
                      Describe the issue (optional)
                    </label>
                    <textarea
                      rows={3}
                      value={issueNote}
                      onChange={(e) => setIssueNote(e.target.value)}
                      placeholder="Share any details the technician should know."
                      className="w-full bg-white border border-[#e2e8f0] focus:border-[#0066cc] rounded-[8px] p-[10px] font-open-sans text-[13px] text-[#0f172a] placeholder:text-[#526176] outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[9px] min-h-[44px] font-open-sans font-bold text-[13px] cursor-pointer disabled:opacity-60 transition-colors"
                  >
                    {submitting ? "Sending..." : "Request callback"}
                  </button>
                </>
              )}
            </form>
          )}

          {tab === "quick_fixes" && (
            <>
              <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] md:p-[16px] flex flex-col gap-[6px]">
                <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                  Washer isn’t building pressure
                </h3>
                <p className="font-open-sans text-[13px] leading-[20px] text-[#526176]">
                  When first using the machine with a bucket hose, air may get
                  trapped in the intake. Remove the nozzle tip, submerge the
                  filter fully in water, and hold the trigger down for 10-15
                  seconds until a solid water stream flows. Then click the
                  nozzle back on!
                </p>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] md:p-[16px] flex flex-col gap-[6px]">
                <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                  Battery charger lights
                </h3>
                <p className="font-open-sans text-[13px] leading-[20px] text-[#526176]">
                  Solid RED: Battery pack is charging. Solid GREEN: Fully
                  charged &amp; ready for up to 45 mins of continuous
                  high-pressure washing.
                </p>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] md:p-[16px] flex flex-col gap-[6px]">
                <h3 className="font-open-sans font-bold text-[15px] text-[#0f172a]">
                  Foam cannon mixture
                </h3>
                <p className="font-open-sans text-[13px] leading-[20px] text-[#526176]">
                  For thick, shaving-cream-like foam, mix 100ml car wash shampoo
                  with 400ml warm water inside the foam bottle. Turn the top
                  dial clockwise for maximum foam thickness.
                </p>
              </div>

              <div className="bg-white border border-[#e2e8f0] rounded-[14px] p-[14px] flex items-center justify-between gap-[12px]">
                <span className="font-open-sans font-bold text-[13px] text-[#0f172a]">
                  Still need help?
                </span>
                <button
                  type="button"
                  onClick={() => setTab("callback")}
                  className="bg-[#0066cc] hover:bg-[#0052b3] text-white rounded-[8px] px-[14px] py-[8px] font-open-sans font-bold text-[13px] cursor-pointer transition-colors"
                >
                  Request a callback
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
