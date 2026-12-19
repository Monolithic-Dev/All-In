/**
 * @file URL fragment invite token extraction helper.
 * Usage: Imported by `/join` client page to read `#token=...` from window.location.hash
 * before clearing it via history.replaceState.
 */

/**
 * Extracts a trimmed invite token from a URL hash fragment (`#token=...` or `#<token>`).
 * Returns an empty string when no non-empty token is present in the fragment.
 */
export function extractInviteTokenFromHash(hash: string): string {
  const cleaned = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!cleaned) {
    return "";
  }
  if (cleaned.includes("=")) {
    const params = new URLSearchParams(cleaned);
    return (params.get("token") ?? "").trim();
  }
  return cleaned.trim();
}
