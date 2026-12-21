"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, RefreshCw } from "@/components/ProductIcon";

export default function RepairPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [rev, setRev] = useState("1");
  const [csrf, setCsrf] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/occasions/${id}/me`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = await response.json();
        const data = payload.data ?? payload;
        if (!active) return;
        setCsrf(data.csrf ?? null);
        if (data.expectedRev) setRev(String(data.expectedRev));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [id]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/occasions/${id}/repair`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(csrf ? { "X-CSRF-Token": csrf } : {}),
        },
        body: JSON.stringify({ expectedRev: Number(rev) }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error?.message ?? "Could not start a fresh revision.");
      router.push(`/o/${id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not start a fresh revision.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell max-w-3xl py-8 sm:py-12">
      <Link href={`/o/${id}`} className="btn-ghost inline-flex w-fit items-center gap-2 px-2 py-2 text-sm">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to outing
      </Link>
      <section className="surface mt-4 p-6 sm:p-9">
        <p className="eyebrow">Recovery · New revision</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-[-0.06em] text-[var(--ink)] sm:text-4xl">Repair a superseded plan</h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">Changed evidence or a declined proposal requires a fresh revision and new consent. Previous approval is never carried forward.</p>
        <form onSubmit={submit} className="mt-8 border-t border-[var(--line)] pt-6">
          <label className="flex max-w-xs flex-col gap-2 text-sm font-semibold text-[var(--ink)]">
            Current revision
            <span className="text-xs font-normal text-[var(--muted)]">Used to prevent overwriting a newer group decision.</span>
            <input required type="number" min={1} value={rev} onChange={(event) => setRev(event.target.value)} className="field-control px-4 py-3" />
          </label>
          {error && <p role="alert" className="mt-5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_26%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}
          <button type="submit" disabled={busy || !csrf} className="btn-primary mt-6 px-4 py-3">
            <RefreshCw className="h-4 w-4" aria-hidden="true" />{busy ? "Starting repair…" : "Start fresh planning revision"}
          </button>
        </form>
      </section>
    </main>
  );
}
