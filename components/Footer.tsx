"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import ReturnPolicyModal from "./ReturnPolicyModal";
import {
  handleUnifiedPromecLinkClick,
  resolveMasterAccountUrl,
} from "@/lib/masterAccountUrl";

const FOOTER_POLICY_ITEMS = [
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Return Policy", action: "return_modal" as const },
  { label: "Cancelation Policy", href: "/cancellation-policy" },
  { label: "Terms of Use", href: "/terms-of-service" },
  { label: "Privacy Policy", href: "/privacy-policy" },
];

function ContactDetailsCard() {
  return (
    <div className="relative bg-[#1a1b1f] border border-white/[0.14] rounded-[14px] sm:rounded-[12px] shadow-[0_20px_44px_rgba(0,0,0,0.78)] overflow-hidden text-left">
      <div className="divide-y divide-white/[0.08]">
        {/* Phone Numbers */}
        <div className="px-[14px] py-[12px] sm:py-[10px] flex items-center gap-3">
          <div className="w-[34px] h-[34px] sm:w-[30px] sm:h-[30px] rounded-[8px] sm:rounded-[7px] bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[#a1a1aa] shrink-0">
            <Phone size={15} strokeWidth={1.8} />
          </div>
          <div className="flex flex-col gap-[2px] text-[13px] sm:text-[12.5px] leading-[1.42] sm:leading-[1.4] text-[#e4e4e7] font-open-sans">
            <a
              href="tel:+917387588963"
              className="hover:text-white transition-colors"
            >
              +91 7387588963
            </a>
            <a
              href="tel:+917020966483"
              className="hover:text-white transition-colors"
            >
              +91 7020966483
            </a>
          </div>
        </div>

        {/* Email */}
        <div className="px-[14px] py-[12px] sm:py-[10px] flex items-center gap-3">
          <div className="w-[34px] h-[34px] sm:w-[30px] sm:h-[30px] rounded-[8px] sm:rounded-[7px] bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[#a1a1aa] shrink-0">
            <Mail size={15} strokeWidth={1.8} />
          </div>
          <a
            href="mailto:promec.india@gmail.com"
            className="text-[13px] sm:text-[12.5px] leading-[1.42] sm:leading-[1.4] text-[#e4e4e7] hover:text-white transition-colors font-open-sans break-all"
          >
            promec.india@gmail.com
          </a>
        </div>

        {/* Address */}
        <div className="px-[14px] py-[12px] sm:py-[10px] flex items-center gap-3">
          <div className="w-[34px] h-[34px] sm:w-[30px] sm:h-[30px] rounded-[8px] sm:rounded-[7px] bg-white/[0.06] border border-white/[0.08] flex items-center justify-center text-[#a1a1aa] shrink-0">
            <MapPin size={15} strokeWidth={1.8} />
          </div>
          <a
            href="https://maps.google.com/?q=868%2C+25th+Main+Road%2C+HSR+Layout%2C+Sector+1%2C+Bengaluru%2C+Karnataka+560102"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13px] sm:text-[12.5px] leading-[1.42] sm:leading-[1.4] text-[#e4e4e7] hover:text-white transition-colors font-open-sans text-left"
          >
            868, 25th Main Road, HSR Layout,
            <br />
            Sector 1, Bengaluru, Karnataka 560102
          </a>
        </div>
      </div>
    </div>
  );
}

function PromecWordmark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="47.1 86.2 399.1 22.2"
      className="w-full h-auto select-none block"
      aria-label="PROMEC"
      role="img"
    >
      <defs>
        <linearGradient
          id="promecFooterWatermarkGrad"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="86.29"
          x2="0"
          y2="108.26"
        >
          <stop offset="0%" stopColor="#4b4e57" />
          <stop offset="100%" stopColor="#141518" />
        </linearGradient>
      </defs>
      <g fill="url(#promecFooterWatermarkGrad)">
        <path d="M304.43,86.53h-0.83l-15.11,12.45c-0.44,0.22-0.68,0.55-1.27,0.09c-0.99-0.77-15.63-12.54-15.63-12.54H259.8l23.88,18.8c0,0,1.01,0.98,2.12,0.1c10.75-8.51,16.67-13.2,17.78-14.07c0.14-0.11,0.3-0.23,0.44-0.34c0.05-0.04,0.38,0,0.38,0.11c0,0.07,0,0.15,0,0.25c0.04,2.65,0.02,16.73,0.02,16.73h8.3V86.53H304.43L304.43,86.53z" />
        <path d="M378.62,86.29h-38.24c0,0-4.66,0.41-4.66,4.68v17.2h42.89v-4.04h-34.57v-5.7h34.57v-3.52h-34.57v-2.45c0,0,0.08-2.24,2.23-2.24h32.35V86.29z" />
        <path d="M446.12,86.29h-37.28c0,0-4.79,0.11-4.79,4.91v16.98h42.07v-4.15h-33.77v-10.6c0,0,0.05-3.24,3.17-3.24h30.6L446.12,86.29L446.12,86.29z" />
        <path d="M190.68,86.29c0,0-4.79,0.11-4.79,4.9v16.98h52.92V86.29H190.68z M194.19,104.11l0-10.7c0,0,0.05-3.24,3.17-3.24h33.12l0.02,13.94H194.19z" />
        <path d="M91.35,87.34c-1.77-0.68-4.1-1.02-5.84-1.02H47.16v21.94h8.32v-9.84h30.03c2.04,0,4.11-0.33,5.84-1c1.71-0.66,2.55-1.95,2.55-3.42v-2.82C93.9,89.68,93.05,88,91.35,87.34z M85.6,93.18c0,0.67-0.36,1.09-1.07,1.33c-0.7,0.26-2.02,0.39-3.95,0.39H55.48l0-4.69h25.09c1.93,0,3.25,0.13,3.96,0.38c0.72,0.26,1.07,0.71,1.07,1.33L85.6,93.18z" />
        <path d="M115.26,98.43v-3.52h33.41c1.9,0,3.22-0.12,3.95-0.37c0.72-0.25,1.08-0.7,1.08-1.37l0.01-1.24c0-0.63-0.36-1.07-1.08-1.33c-0.7-0.26-2.02-0.39-3.95-0.39h-33.41l-0.01-3.9h38.35c3.77,0,4.84,0.46,5.83,1.02c0.98,0.56,2.57,1.76,2.57,3.25v3.84c0,1.48-1.54,2.73-2.57,3.22c-1.03,0.48-2.04,0.79-5.83,0.79h-6.24l20.25,9.76h-14.15l-19.32-9.76h-10.57v0H115.26z" />
      </g>
    </svg>
  );
}

interface FooterProps {
  stickyReveal?: boolean;
}

export default function Footer({ stickyReveal = false }: FooterProps) {
  const [isContactOpen, setIsContactOpen] = useState(false);
  const [isReturnPolicyOpen, setIsReturnPolicyOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const footerRef = useRef<HTMLElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isHoveringRef = useRef(false);

  const rawProgress = useMotionValue(0);
  const smoothProgress = useSpring(rawProgress, {
    stiffness: 220,
    damping: 32,
    mass: 0.4,
  });

  const watermarkY = useTransform(smoothProgress, [0.2, 1], ["110%", "0%"]);
  const containerY = useTransform(
    smoothProgress,
    [0, 1],
    [isDesktop ? -50 : 25, 0]
  );
  const containerOpacity = useTransform(
    smoothProgress,
    [0, 1],
    [isDesktop ? 0.85 : 0.9, 1]
  );

  useEffect(() => {
    const rmQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateViewportFlags = () => {
      setIsDesktop(window.innerWidth >= 992);
      setReducedMotion(rmQuery.matches);
    };
    updateViewportFlags();

    window.addEventListener("resize", updateViewportFlags);
    rmQuery.addEventListener?.("change", updateViewportFlags);
    return () => {
      window.removeEventListener("resize", updateViewportFlags);
      rmQuery.removeEventListener?.("change", updateViewportFlags);
    };
  }, []);

  useEffect(() => {
    const footerEl = footerRef.current;
    if (!footerEl) return;

    if (reducedMotion) {
      rawProgress.set(1);
      return;
    }

    let rafId = 0;

    const computeProgress = () => {
      rafId = 0;
      const vh = window.innerHeight || 1;
      const footerRect = footerEl.getBoundingClientRect();
      const footerHeight = Math.max(footerRect.height, 1);

      const useStickyCurtain = stickyReveal && window.innerWidth >= 992;
      const prevEl = footerEl.previousElementSibling;

      if (useStickyCurtain && prevEl) {
        const prevBottom = prevEl.getBoundingClientRect().bottom;
        const uncovered = vh - prevBottom;
        const p = Math.min(1, Math.max(0, uncovered / footerHeight));
        rawProgress.set(p);
      } else {
        const startEdge = vh * 0.92;
        const totalDistance = Math.max(startEdge - (vh - footerHeight), 1);
        const p = Math.min(1, Math.max(0, (startEdge - footerRect.top) / totalDistance));
        rawProgress.set(p);
      }
    };

    const onScrollOrResize = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(computeProgress);
      }
    };

    computeProgress();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [rawProgress, reducedMotion, stickyReveal]);

  useEffect(() => {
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
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const isDesktopHoverMode = () => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      window.innerWidth > 640
    );
  };

  const handleMouseEnter = () => {
    if (!isDesktopHoverMode()) return;
    isHoveringRef.current = true;
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsContactOpen(true);
  };

  const handleMouseLeave = () => {
    if (!isDesktopHoverMode()) return;
    isHoveringRef.current = false;
    closeTimerRef.current = setTimeout(() => {
      setIsContactOpen(false);
    }, 140);
  };

  const handleTriggerClick = () => {
    if (isDesktopHoverMode() && isHoveringRef.current) {
      setIsContactOpen(true);
      return;
    }
    setIsContactOpen((prev) => !prev);
  };

  return (
    <>
      <footer
        ref={footerRef}
        id="footer"
        className={`bg-black text-white pt-[40px] px-[20px] sm:pt-[54px] sm:px-[48px] sm:pb-[36px] w-full overflow-x-clip overflow-y-visible ${
          stickyReveal
            ? "pb-[88px] lg:sticky lg:bottom-0 lg:z-[1]"
            : "pb-[30px] relative z-[1]"
        }`}
      >
        <motion.div
          style={
            reducedMotion
              ? undefined
              : {
                  y: containerY,
                  opacity: containerOpacity,
                }
          }
          className="max-w-[1360px] mx-auto w-full flex flex-col relative"
        >
          {/* 1. Top Header Row: Centered Nav Links (2x2 Grid on Mobile, Inline on Desktop) */}
          <div className="relative z-30 w-full mb-[34px] sm:mb-0">
            <nav
              aria-label="Footer navigation"
              className="grid grid-cols-2 max-w-[360px] mx-auto sm:max-w-none sm:flex sm:flex-wrap sm:items-center sm:justify-center gap-y-[22px] gap-x-4 sm:gap-[44px] justify-items-center items-center text-[15px] sm:text-[14.5px] font-normal tracking-[0.015em] text-[#f4f4f5] sm:text-[#e4e4e7] font-open-sans"
            >
              <a
                href="https://www.promectools.in/"
                onClick={(e) =>
                  handleUnifiedPromecLinkClick(e, "https://www.promectools.in/")
                }
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                Home
              </a>
              <Link
                href="/#features"
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                Features
              </Link>
              <a
                href="/account"
                onClick={(e) => {
                  e.preventDefault();
                  window.location.href = resolveMasterAccountUrl();
                }}
                className="hover:text-white transition-colors whitespace-nowrap"
              >
                My Account
              </a>

              <div
                ref={contactRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                className="static sm:relative inline-flex items-center justify-center"
              >
                <button
                  type="button"
                  onClick={handleTriggerClick}
                  aria-expanded={isContactOpen}
                  aria-haspopup="true"
                  className="inline-flex items-center gap-[7px] hover:text-white transition-colors cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-white/50 focus-visible:outline-offset-4 rounded whitespace-nowrap"
                >
                  <span>Contact details</span>
                  <svg
                    viewBox="0 0 9 6"
                    className={`w-[9px] h-[6px] fill-current transition-transform duration-200 ${
                      isContactOpen ? "rotate-180 text-white" : "text-[#e4e4e7]"
                    }`}
                    aria-hidden="true"
                  >
                    <path d="M0.5 0.75H8.5L4.5 5.25L0.5 0.75Z" />
                  </svg>
                </button>

                {/* Invisible desktop hover bridge across the gap between trigger and card */}
                <div
                  aria-hidden="true"
                  className={`hidden sm:block absolute top-full left-0 w-[308px] h-[14px] ${
                    isContactOpen ? "pointer-events-auto" : "pointer-events-none"
                  }`}
                />

                {/* Popover Contact Card (Overlay on both Desktop and Mobile) */}
                <div
                  aria-hidden={!isContactOpen}
                  className={`absolute left-0 right-0 sm:right-auto top-[calc(100%+12px)] sm:top-[calc(100%+10px)] w-full sm:w-[308px] z-[60] origin-top sm:origin-top-left transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isContactOpen
                      ? "opacity-100 visible pointer-events-auto translate-y-0 scale-100"
                      : "opacity-0 invisible pointer-events-none -translate-y-1.5 scale-[0.98]"
                  }`}
                >
                  <ContactDetailsCard />
                </div>
              </div>
            </nav>
          </div>

          {/* 2. Middle Giant Brand Watermark: PROMEC with Bottom-to-Top Reveal */}
          <div
            aria-hidden="true"
            className="w-full flex items-center justify-center text-center mt-0 mb-[36px] sm:mt-[48px] sm:mb-[60px] select-none pointer-events-none overflow-hidden relative z-[1]"
          >
            <motion.span
              style={reducedMotion ? undefined : { y: watermarkY }}
              className="block w-full bg-transparent"
            >
              <PromecWordmark />
            </motion.span>
          </div>

          {/* 3. Divider Line */}
          <div className="w-full h-px bg-white/[0.14] mb-[24px] sm:mb-[26px]" />

          {/* 4. Sub-Footer Bottom Bar */}
          <div className="w-full flex flex-col xl:flex-row items-center justify-between gap-[20px] sm:gap-[18px] xl:gap-[20px] text-[12.5px] text-[#a1a1aa] font-open-sans relative z-[2]">
            {/* Social Media Icons */}
            <div className="order-1 xl:order-2 flex items-center justify-center gap-[24px] sm:gap-[20px] text-white sm:text-[#e4e4e7]">
              <a
                href="https://www.facebook.com/promecindia"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="inline-flex items-center justify-center hover:text-white hover:-translate-y-0.5 transition-all"
              >
                <svg className="w-[16px] h-[16px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com/promec.india"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex items-center justify-center hover:text-white hover:-translate-y-0.5 transition-all"
              >
                <svg className="w-[16px] h-[16px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
                className="inline-flex items-center justify-center hover:text-white hover:-translate-y-0.5 transition-all"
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
                className="inline-flex items-center justify-center hover:text-white hover:-translate-y-0.5 transition-all"
              >
                <svg className="w-[16px] h-[16px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/@PROMECIndia"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="inline-flex items-center justify-center hover:text-white hover:-translate-y-0.5 transition-all"
              >
                <svg className="w-[17px] h-[17px] fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
            </div>

            {/* Legal Links */}
            <div className="order-2 xl:order-3 w-full max-w-[340px] sm:w-auto sm:max-w-none grid grid-cols-[1fr_auto_1fr] sm:flex sm:flex-wrap xl:flex-nowrap items-center justify-center xl:justify-end gap-x-[12px] gap-y-[10px] sm:gap-[10px] text-[12.5px] text-[#9ca3af] sm:text-[#a1a1aa]">
              {FOOTER_POLICY_ITEMS.map((item, index) => {
                const isLastOddItem =
                  index === FOOTER_POLICY_ITEMS.length - 1 &&
                  FOOTER_POLICY_ITEMS.length % 2 === 1;
                const mobileGridPlacement = isLastOddItem
                  ? "col-span-3 justify-self-center"
                  : index % 2 === 0
                    ? "justify-self-end"
                    : "justify-self-start";
                const linkClass = `${mobileGridPlacement} hover:text-white transition-colors whitespace-nowrap`;

                return (
                  <Fragment key={item.label}>
                    {item.action === "return_modal" ? (
                      <button
                        type="button"
                        onClick={() => setIsReturnPolicyOpen(true)}
                        className={`${linkClass} cursor-pointer`}
                      >
                        {item.label}
                      </button>
                    ) : (
                      <Link href={item.href} className={linkClass}>
                        {item.label}
                      </Link>
                    )}
                    {index < FOOTER_POLICY_ITEMS.length - 1 && (
                      <span
                        className={`text-white/30 sm:text-white/25 text-[11px] select-none ${
                          index % 2 === 0 ? "inline justify-self-center" : "hidden sm:inline"
                        }`}
                        aria-hidden="true"
                      >
                        |
                      </span>
                    )}
                  </Fragment>
                );
              })}
            </div>

            {/* Copyright */}
            <div className="order-3 xl:order-1 max-w-[340px] sm:max-w-none text-center xl:text-left text-[12px] sm:text-[12.5px] leading-[1.6] sm:leading-normal text-[#9ca3af] sm:text-[#a1a1aa] xl:whitespace-nowrap">
              &copy; 2026 PROMEC. All rights reserved{" "}
              <span className="whitespace-nowrap">@ AMEC MOBILITY PRIVATE LIMITED</span>
            </div>
          </div>
        </motion.div>
      </footer>
      <ReturnPolicyModal
        isOpen={isReturnPolicyOpen}
        onClose={() => setIsReturnPolicyOpen(false)}
      />
    </>
  );
}
