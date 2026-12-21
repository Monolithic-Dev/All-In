"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, CalendarDots } from "@/components/ProductIcon";

interface ActiveSessionInfo {
  active: boolean;
  occasionId?: string;
  role?: string;
  csrf?: string;
}

export function ActiveOutingBanner() {
  const [session, setSession] = useState<ActiveSessionInfo | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/session", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok || !active) return;
        const body = (await res.json()) as ActiveSessionInfo;
        if (active && body.active && body.occasionId) {
          setSession(body);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  async function handleLeave() {
    if (!session?.csrf) return;
    setLeaving(true);
    try {
      const res = await fetch("/api/v1/session", {
        method: "DELETE",
        headers: { "X-CSRF-Token": session.csrf },
      });
      if (res.ok) setSession(null);
    } finally {
      setLeaving(false);
    }
  }

  if (!session?.active || !session.occasionId) return null;

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[color-mix(in_srgb,var(--primary)_45%,var(--line))] bg-[var(--apricot-soft)] px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--primary)] text-white">
          <CalendarDots size={20} weight="duotone" aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-semibold text-[var(--ink)]">You have an active outing session</p>
          <p className="text-xs text-[var(--muted)]">
            Resume your current workspace or leave it to start a new plan.
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void handleLeave()}
          disabled={leaving}
          className="btn-secondary px-3.5 py-2 text-xs disabled:opacity-50"
        >
          {leaving ? "Leaving…" : "Leave session"}
        </button>
        <Link href={`/o/${session.occasionId}`} className="btn-primary px-4 py-2 text-xs">
          Open active outing <ArrowRight size={14} weight="bold" aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
