/**
 * @file Zero-login invite redemption page (`/join`).
 * Usage: Extracts `#token=...` from window.location.hash, erases the hash via replaceState,
 * and redeems via POST /api/v1/invites/redeem.
 */
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { extractInviteTokenFromHash } from "@/shared/inviteFragment";

export default function JoinPage() {
  const router = useRouter();
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const tokenFromHash = extractInviteTokenFromHash(window.location.hash);
    if (tokenFromHash) {
      setInviteToken(tokenFromHash);
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }, []);

  /**
   * Redeems the invite token with explicit adultConsent=true and redirects to `/o/[id]`.
   * Unwraps the OpenAPI Boot response envelope on HTTP 201.
   */
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/invites/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: inviteToken.trim(),
          adultConsent: true,
        }),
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
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-600">Join privately</p>
      <h1 className="mt-3 text-4xl font-bold text-zinc-900 dark:text-white">Bring your constraints. Keep them private.</h1>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Redeem the invite from your host. No account is required for the group flow.</p>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-amber-600">Fixture mode · No external writes</p>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-5 rounded-2xl border border-black/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-zinc-900">
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        <label className="flex flex-col gap-2 text-sm font-medium">Invite token<input required value={inviteToken} onChange={(e) => setInviteToken(e.target.value)} placeholder="Paste your invite token" className="rounded-lg border border-black/15 bg-transparent px-3 py-3 dark:border-white/15" /></label>
        <button disabled={busy} className="rounded-lg bg-emerald-600 px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? "Joining…" : "Join outing"}</button>
      </form>
    </main>
  );
}
