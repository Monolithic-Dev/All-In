/** Zero-login invite redemption page. */
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { extractInviteTokenFromHash } from "@/shared/inviteFragment";

export default function JoinPage() {
  const router = useRouter();
  const [inviteToken, setInviteToken] = useState("");
  const [adultConsent, setAdultConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const tokenFromHash = extractInviteTokenFromHash(window.location.hash);
    if (tokenFromHash) {
      setInviteToken(tokenFromHash);
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/invites/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: inviteToken.trim(), adultConsent }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Invite could not be redeemed.");
      const occasionId = body.data?.occasionId ?? body.occasionId;
      router.push(`/o/${occasionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invite could not be redeemed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell grid min-w-0 min-h-[calc(100svh-4.5rem)] items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,.9fr)] lg:gap-20">
      <section>
        <p className="eyebrow">Join an outing</p>
        <h1 className="mt-5 max-w-xl text-[clamp(2.75rem,6vw,5rem)] font-semibold leading-[0.96] tracking-[-0.08em] text-[var(--ink)]">Bring your constraints. Keep them private.</h1>
        <p className="mt-6 max-w-md text-base leading-8 text-[var(--muted)]">Redeem the invite from your host. No account is required for the group flow, and your personal details stay on your side of the workspace.</p>
        <div className="mt-8 grid max-w-md gap-3 text-sm text-[var(--muted)] sm:grid-cols-2">
          <div className="surface-muted p-4"><p className="font-semibold text-[var(--ink)]">One-time invite</p><p className="mt-1 text-xs leading-5">The token opens only this outing.</p></div>
          <div className="surface-muted p-4"><p className="font-semibold text-[var(--ink)]">Private inputs</p><p className="mt-1 text-xs leading-5">The host sees enrollment, not your budget.</p></div>
        </div>
        <p className="mt-5 max-w-md text-xs leading-5 text-[var(--muted)]"><span className="font-semibold text-[var(--ink)]">Small-group note:</span> in a very small group, people may still infer high-level preferences from the final plan. AllIn never reveals another person&apos;s exact inputs.</p>
      </section>

      <form onSubmit={submit} className="surface p-6 sm:p-8">
        <div className="border-b border-[var(--line)] pb-5"><p className="text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">Enter your invite</p><p className="mt-1 text-sm text-[var(--muted)]">Paste the exact token your host shared.</p></div>
        {error && <p role="alert" className="mt-5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-3 py-2 text-sm text-[var(--danger)]">{error}</p>}
        <label className="mt-6 flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">Invite token<input required value={inviteToken} onChange={(e) => setInviteToken(e.target.value)} placeholder="Paste invite token" className="field-control px-4 py-3" /></label>
        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--line)] p-4 text-sm leading-6 text-[var(--muted)] transition-colors hover:border-[var(--teal)]"><input type="checkbox" checked={adultConsent} onChange={(event) => setAdultConsent(event.target.checked)} className="mt-1 h-4 w-4 accent-[var(--teal)]" /><span><span className="font-semibold text-[var(--ink)]">I am an adult and I agree to join this planning session.</span><br />This is a read-only planning workspace, not a booking or payment flow.</span></label>
        <button type="submit" disabled={busy || !adultConsent} className="btn-primary mt-6 w-full px-4 py-3.5 disabled:opacity-50">{busy ? "Joining…" : "Join outing"}</button>
        <p className="mt-4 text-center text-xs leading-5 text-[var(--muted)]">By joining, you consent to this private planning session. No external writes, booking, or payment is made here.</p>
      </form>
    </main>
  );
}
