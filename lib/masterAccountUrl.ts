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
