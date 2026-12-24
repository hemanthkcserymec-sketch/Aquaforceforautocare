import type React from "react";

/**
 * Returns true when running on the unified multi-site origin
 * (`promectools.in` in production or the local `:4173` reverse proxy).
 */
export function isUnifiedPromecHost(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.location.hostname.includes("promectools.in") ||
    window.location.port === "4173"
  );
}

/**
 * Resolves the single Master PROMEC Account URL across all PROMEC sites.
 */
export function resolveMasterAccountUrl(): string {
  if (isUnifiedPromecHost()) {
    return "/account";
  }
  return "/aquaforceforautocare/account";
}

/**
 * Keeps cross-site links (`https://www.promectools.in/...`) on the same origin
 * when accessed via `promectools.in` or the `:4173` local proxy.
 */
export function handleUnifiedPromecLinkClick(
  e: React.MouseEvent,
  href: string
): boolean {
  if (
    !href.startsWith("https://www.promectools.in") ||
    !isUnifiedPromecHost()
  ) {
    return false;
  }
  e.preventDefault();
  const relPath = href.replace("https://www.promectools.in", "") || "/";
  window.location.href = relPath;
  return true;
}

const ACCOUNT_RETURN_STORAGE_KEY = "promec_account_return_to";

/**
 * Captures the originating non-account PROMEC page from `document.referrer` into
 * sessionStorage and resolves the target for the `< My Account` back button.
 */
export function resolveAccountReturnUrl(): string {
  if (typeof window === "undefined") return "/";

  try {
    if (document.referrer) {
      const refUrl = new URL(document.referrer);
      const isAccountPath =
        refUrl.pathname === "/account" ||
        refUrl.pathname.startsWith("/account/") ||
        refUrl.pathname === "/aquaforceforautocare/account" ||
        refUrl.pathname.startsWith("/aquaforceforautocare/account/") ||
        refUrl.pathname === "/aquaforceforservicepartner/account" ||
        refUrl.pathname.startsWith("/aquaforceforservicepartner/account/");
      const isAllowedHost =
        refUrl.hostname.includes("promectools.in") ||
        refUrl.hostname.includes("vercel.app") ||
        refUrl.hostname === "localhost" ||
        refUrl.hostname === "127.0.0.1";

      if (!isAccountPath && isAllowedHost) {
        const target =
          refUrl.origin === window.location.origin
            ? `${refUrl.pathname}${refUrl.search}` || "/"
            : `${refUrl.origin}${refUrl.pathname}${refUrl.search}`;
        sessionStorage.setItem(ACCOUNT_RETURN_STORAGE_KEY, target);
        return target;
      }
    }

    const saved = sessionStorage.getItem(ACCOUNT_RETURN_STORAGE_KEY);
    if (saved) return saved;
  } catch {
    // Ignore storage/URL parsing errors
  }

  return isUnifiedPromecHost() ? "/" : "/aquaforceforautocare";
}
