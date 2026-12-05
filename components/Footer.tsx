"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import ReturnPolicyModal from "./ReturnPolicyModal";
import ScrollReveal from "./ScrollReveal";

const FOOTER_POLICY_ITEMS = [
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Return Policy", action: "return_modal" as const },
  { label: "Cancelation Policy", href: "/cancellation-policy" },
  { label: "Terms of Use", href: "/terms-of-service" },
  { label: "Privacy Policy", href: "/privacy-policy" },
];

function ContactDetailsCard() {
  return (
    <div className="bg-[#1c1d22] border border-white/10 rounded-xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden text-left">
      <div className="divide-y divide-white/10">
        {/* Phone Numbers */}
        <div className="p-3.5 sm:p-4 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-[#2a2c33] border border-white/5 flex items-center justify-center text-white/75 shrink-0">
            <Phone size={16} strokeWidth={1.8} />
          </div>
          <div className="flex flex-col text-[12.5px] sm:text-[13px] leading-snug text-white/85 font-open-sans">
            <a
              href="tel:+917387588963"
              className="hover:text-white transition-colors"
            >
              +91 7387588963
            </a>
            <a
              href="tel:+917020966483"
              className="hover:text-white transition-colors mt-0.5"
            >
              +91 7020966483
            </a>
          </div>
        </div>

        {/* Email */}
        <div className="p-3.5 sm:p-4 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-[#2a2c33] border border-white/5 flex items-center justify-center text-white/75 shrink-0">
            <Mail size={16} strokeWidth={1.8} />
          </div>
          <a
            href="mailto:promec.india@gmail.com"
            className="text-[12.5px] sm:text-[13px] text-white/85 hover:text-white transition-colors font-open-sans break-all"
          >
            promec.india@gmail.com
          </a>
        </div>

        {/* Address */}
        <div className="p-3.5 sm:p-4 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-lg bg-[#2a2c33] border border-white/5 flex items-center justify-center text-white/75 shrink-0">
            <MapPin size={16} strokeWidth={1.8} />
          </div>
          <p className="text-[12.5px] sm:text-[13px] leading-snug text-white/85 font-open-sans">
            868, 25th Main Road, HSR Layout,
            <br />
            Sector 1, Bengaluru, Karnataka 560102
          </p>
        </div>
      </div>
    </div>
  );
}

function PromecWordmark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="59 235.5 417 23.5"
      className="w-full h-auto select-none block"
      aria-label="PROMEC"
      role="img"
    >
      <defs>
        <linearGradient
          id="promecFooterWatermark"
          x1="0"
          y1="235.9"
          x2="0"
          y2="258.6"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#626873" />
          <stop offset="55%" stopColor="#353a43" />
          <stop offset="100%" stopColor="#16181d" />
        </linearGradient>
      </defs>
      {/* P */}
      <path
        fill="url(#promecFooterWatermark)"
        d="m105.04,237.03c-1.82-.7-4.21-1.04-6-1.04h-39.4v22.55h8.54v-10.11h30.86c2.1,0,4.22-.34,6-1.03,1.76-.68,2.62-2,2.62-3.52v-2.89c0-1.54-.87-3.27-2.62-3.95Zm-5.91,6.01c0,.69-.37,1.12-1.1,1.37-.72.26-2.08.4-4.06.4h-25.78v-4.82s25.78,0,25.78,0c1.99,0,3.34.13,4.06.4.74.27,1.1.72,1.1,1.37v1.29Z"
      />
      {/* R */}
      <path
        fill="url(#promecFooterWatermark)"
        d="m131.32,248.43v-3.62h34.33c1.95,0,3.31-.13,4.06-.38.74-.25,1.11-.72,1.11-1.4v-1.27c.01-.65-.35-1.1-1.09-1.37-.72-.27-2.07-.4-4.06-.4h-34.33v-4s39.38,0,39.38,0c3.88,0,4.98.47,5.99,1.04s2.64,1.81,2.64,3.34v3.95c0,1.52-1.59,2.81-2.64,3.3-1.06.5-2.09.81-5.99.81h-6.42l20.81,10.02h-14.54l-19.85-10.02h-10.86s-8.54,0-8.54,0Z"
      />
      {/* O */}
      <path
        fill="url(#promecFooterWatermark)"
        d="m213.69,235.95s-4.93.12-4.93,5.04v17.45h54.37v-22.48h-49.44Zm3.6,18.31v-11s.05-3.33,3.26-3.33h34.03l.02,14.33h-37.3Z"
      />
      {/* M */}
      <path
        fill="url(#promecFooterWatermark)"
        d="m332.64,236.2h-.85l-15.53,12.79c-.46.23-.7.56-1.3.09-1.01-.79-16.06-12.88-16.06-12.88h-12.1l24.53,19.32s1.04,1.01,2.18.1c11.04-8.74,17.13-13.56,18.26-14.45.15-.11.31-.24.46-.35.06-.04.39,0,.39.12v.25c.04,2.72.02,17.19.02,17.19h8.53v-22.18h-8.53,0Z"
      />
      {/* E */}
      <path
        fill="url(#promecFooterWatermark)"
        d="m408.83,235.95h-39.29s-4.78.42-4.78,4.8v17.68h44.07v-4.15h-35.52v-5.86h35.52v-3.61h-35.52v-2.52s.08-2.3,2.29-2.3h33.23v-4.04Z"
      />
      {/* C */}
      <path
        fill="url(#promecFooterWatermark)"
        d="m475.71,235.95h-38.3s-4.93.12-4.93,5.04v17.44h43.23v-4.27h-34.7v-10.89s.05-3.33,3.25-3.33h31.44v-3.99h0Z"
      />
    </svg>
  );
}

export default function Footer() {
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isReturnPolicyOpen, setIsReturnPolicyOpen] = useState(false);
  const contactRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isContactOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (contactRef.current && !contactRef.current.contains(event.target as Node)) {
        setIsContactOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsContactOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isContactOpen]);

  return (
    <>
      <footer className="bg-black text-white pt-10 xs:pt-12 sm:pt-16 pb-8 sm:pb-10 border-t border-white/5 w-full">
        <ScrollReveal
          direction="up"
          className="max-w-[1320px] mx-auto px-5 sm:px-10 lg:px-14 flex flex-col items-center text-center"
        >
          {/* Top Navigation & Contact Dropdown Container */}
          <div ref={contactRef} className="w-full relative z-20">
            <nav
              aria-label="Footer navigation"
              className="grid grid-cols-2 max-w-[290px] mx-auto sm:max-w-none sm:flex sm:flex-wrap sm:items-center sm:justify-center gap-y-5 gap-x-6 sm:gap-10 md:gap-12 text-[13.5px] sm:text-sm font-normal text-white/85 font-open-sans"
            >
              <a
                href="https://www.promectools.in/"
                className="hover:text-white transition-colors py-1"
              >
                Home
              </a>
              <Link href="/#features" className="hover:text-white transition-colors py-1">
                Features
              </Link>
              <Link href="/account" className="hover:text-white transition-colors py-1">
                My Account
              </Link>
              <div className="relative flex justify-center">
                <button
                  type="button"
                  onClick={() => setIsContactOpen((prev) => !prev)}
                  aria-expanded={isContactOpen}
                  aria-haspopup="true"
                  className="inline-flex items-center gap-1.5 hover:text-white transition-colors py-1 cursor-pointer focus:outline-none"
                >
                  <span>Contact details</span>
                  <svg
                    viewBox="0 0 10 6"
                    className={`w-2.5 h-2 fill-current transition-transform duration-200 ${
                      isContactOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  >
                    <path d="M0 0.5L5 5.5L10 0.5H0Z" />
                  </svg>
                </button>

                {/* Desktop Popover Contact Card */}
                {isContactOpen && (
                  <div className="hidden sm:block absolute top-full right-0 lg:left-0 lg:right-auto mt-3.5 w-[310px] z-30 animate-in fade-in slide-in-from-top-1 duration-150">
                    <ContactDetailsCard />
                  </div>
                )}
              </div>
            </nav>

            {/* Mobile Expanded Contact Card */}
            {isContactOpen && (
              <div className="sm:hidden mt-5 w-full animate-in fade-in slide-in-from-top-1 duration-150">
                <ContactDetailsCard />
              </div>
            )}
          </div>

          {/* Large PROMEC Brand Wordmark */}
          <div className="w-full mt-10 sm:mt-14 mb-7 sm:mb-12">
            <PromecWordmark />
          </div>

          {/* Divider Line */}
          <div className="w-full h-px bg-white/15 mb-6 sm:mb-7" />

          {/* Bottom Bar: Mobile Stacked (Socials -> Policies -> Copyright) | Desktop 3-Column Row */}
          <div className="w-full flex flex-col lg:flex-row items-center justify-between gap-5 sm:gap-6 text-xs text-white/50 font-open-sans">
            {/* Social Media Icons */}
            <div className="order-1 lg:order-2 flex items-center gap-5 sm:gap-4 text-white/90">
              <a
                href="https://www.facebook.com/promecindia"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="hover:text-white transition-opacity hover:opacity-80"
              >
                <svg className="w-[17px] h-[17px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02Z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/promec.india"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="hover:text-white transition-opacity hover:opacity-80"
              >
                <svg className="w-[17px] h-[17px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href="https://x.com/promecindia"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X (Twitter)"
                className="hover:text-white transition-opacity hover:opacity-80"
              >
                <svg className="w-[15px] h-[15px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
              <a
                href="https://www.linkedin.com/company/promecindia/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="hover:text-white transition-opacity hover:opacity-80"
              >
                <svg className="w-[17px] h-[17px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@PROMECIndia"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="hover:text-white transition-opacity hover:opacity-80"
              >
                <svg className="w-[18px] h-[18px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            </div>

            {/* Policy Links */}
            <div className="order-2 lg:order-3 flex flex-wrap items-center justify-center lg:justify-end gap-x-2.5 gap-y-2 text-[12px] text-white/55">
              {FOOTER_POLICY_ITEMS.map((item, index) => (
                <span key={item.label} className="inline-flex items-center gap-2.5">
                  {index > 0 && (
                    <span className="text-white/25 select-none" aria-hidden="true">
                      |
                    </span>
                  )}
                  {item.action === "return_modal" ? (
                    <button
                      type="button"
                      onClick={() => setIsReturnPolicyOpen(true)}
                      className="hover:text-white transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ) : (
                    <Link href={item.href} className="hover:text-white transition-colors">
                      {item.label}
                    </Link>
                  )}
                </span>
              ))}
            </div>

            {/* Copyright */}
            <div className="order-3 lg:order-1 text-center lg:text-left text-[11.5px] sm:text-xs text-white/45 leading-relaxed">
              &copy; 2026 PROMEC. All rights reserved @ AMEC MOBILITY PRIVATE LIMITED
            </div>
          </div>
        </ScrollReveal>
      </footer>
      <ReturnPolicyModal
        isOpen={isReturnPolicyOpen}
        onClose={() => setIsReturnPolicyOpen(false)}
      />
    </>
  );
}
