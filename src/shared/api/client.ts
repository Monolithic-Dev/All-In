export function getCsrfHeaders(): Record<string, string> {
  if (typeof document === "undefined") return {};
  const token = document.cookie.split("; ").find((part) => part.startsWith("allin_csrf="))?.slice("allin_csrf=".length);
  return token ? { "X-CSRF-Token": decodeURIComponent(token) } : {};
}
