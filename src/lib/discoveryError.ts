export function formatDiscoveryInspectError(reason: unknown): string {
  if (reason instanceof TypeError && /fetch/i.test(reason.message)) {
    return "Could not reach the discovery service. Check your connection and try again.";
  }
  if (reason instanceof Error && reason.message.trim()) {
    return reason.message;
  }
  return "Could not inspect this venue. Try again.";
}
