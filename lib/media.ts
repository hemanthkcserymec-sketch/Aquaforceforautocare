const RAW_MEDIA_CDN_URL = (process.env.NEXT_PUBLIC_MEDIA_CDN_URL || "")
  .trim()
  .replace(/\/+$/, "");

/**
 * Resolves a static video or media URL to Cloudflare R2 when NEXT_PUBLIC_MEDIA_CDN_URL
 * is configured, falling back cleanly to the local origin path otherwise.
 */
export function mediaUrl(localPath: string): string {
  if (!RAW_MEDIA_CDN_URL) return localPath;
  return localPath.startsWith("/")
    ? `${RAW_MEDIA_CDN_URL}${localPath}`
    : `${RAW_MEDIA_CDN_URL}/${localPath}`;
}
