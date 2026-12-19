/**
 * @file Client privacy controls for participant withdrawal, host close, and session logout.
 * Usage: Rendered inside `/o/[id]/privacy` to give members self-service data erasure
 * (`DELETE /me`, `DELETE /session`) and hosts explicit outing closure (`POST /close`).
 */
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface ActorMeta {
  role: "HOST" | "MEMBER";
  csrf: string;
  expectedRev: number;
}

/**
 * Renders role-aware withdraw, close, and logout buttons bound to the active session CSRF/rev.
 * Redirects to `/` or `/o/[id]/closed` after erasing or closing session state.
 */
export function PrivacyControls({ occasionId }: { occasionId: string }) {
  const router = useRouter();
  const [meta, setMeta] = useState<ActorMeta | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`/api/v1/occasions/${occasionId}/me`);
        if (!res.ok) return;
        const payload = await res.json();
        const data = payload.data ?? payload;
        if (active && data?.csrf) {
          setMeta({
            role: data.role,
            csrf: data.csrf,
            expectedRev: data.expectedRev,
          });
        }
      } catch {
        // Leave controls disabled if session metadata cannot be loaded.
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [occasionId]);

  /**
   * Withdraws a non-host participant via DELETE /me and redirects home.
   * Erases private inputs, assignments, approvals, and clears the session cookie.
   */
  async function handleWithdraw() {
    if (!meta) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/me`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": meta.csrf,
        },
        body: JSON.stringify({ expectedRev: meta.expectedRev }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        setError(payload.error?.message ?? "Could not withdraw from outing.");
        return;
      }
      router.push("/");
    } finally {
      setBusy(false);
    }
  }

  /**
   * Closes the occasion permanently via POST /close for the active HOST.
   * Redirects to `/o/[id]/closed` once the server confirms 204 No Content.
   */
  async function handleClose() {
    if (!meta) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/close`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": meta.csrf,
        },
        body: JSON.stringify({ expectedRev: meta.expectedRev }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        setError(payload.error?.message ?? "Could not close outing.");
        return;
      }
      router.push(`/o/${occasionId}/closed`);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Logs out the current session via DELETE /session and clears the cookie.
   * Redirects to `/` after server revocation completes.
   */
  async function handleLogout() {
    if (!meta) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/session", {
        method: "DELETE",
        headers: { "X-CSRF-Token": meta.csrf },
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        setError(payload.error?.message ?? "Could not log out.");
        return;
      }
      router.push("/");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 flex flex-col gap-3 border-t border-black/10 pt-5 dark:border-white/10">
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        {meta?.role === "MEMBER" && (
          <button
            type="button"
            onClick={handleWithdraw}
            disabled={busy}
            className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-500/20 disabled:opacity-50 dark:text-red-300"
          >
            Withdraw & Erase My Data
          </button>
        )}
        {meta?.role === "HOST" && (
          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-500/20 disabled:opacity-50 dark:text-red-300"
          >
            Close Outing
          </button>
        )}
        <button
          type="button"
          onClick={handleLogout}
          disabled={busy || !meta}
          className="rounded-lg border border-black/15 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-black/5 disabled:opacity-50 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/5"
        >
          Log Out Session
        </button>
      </div>
    </div>
  );
}
