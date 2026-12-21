"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Clock3, MapPin, Plug, Search, Star } from "@/components/ProductIcon";

interface Restaurant {
  id: string;
  name: string;
  cuisine: string[];
  locality: string;
  rating: number;
  costForTwoPaise: number;
  distanceKm: number;
}

export default function DiscoverPage() {
  const { id } = useParams<{ id: string }>();
  const [query, setQuery] = useState("");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [source, setSource] = useState<"FIXTURE" | "SWIGGY_MCP" | null>(null);
  const [selected, setSelected] = useState<Restaurant | null>(null);
  const [slotMessage, setSlotMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [csrf, setCsrf] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/occasions/${id}/me`, { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = await response.json();
        const data = payload.data ?? payload;
        if (active) setCsrf(data.csrf ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [id]);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/occasions/${id}/discovery/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(csrf ? { "X-CSRF-Token": csrf } : {}) },
        body: JSON.stringify({ query }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Venue search failed.");
      setRestaurants(body.restaurants ?? []);
      setSource(body.source === "SWIGGY_MCP" ? "SWIGGY_MCP" : "FIXTURE");
      setSelected(null);
      setSlotMessage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Venue search failed.");
    } finally {
      setBusy(false);
    }
  }

  async function inspect(restaurant: Restaurant) {
    setSelected(restaurant);
    setSlotMessage(null);
    setError(null);
    const startIso = new Date(Date.now() + 3600_000).toISOString();
    const endIso = new Date(Date.now() + 7200_000).toISOString();
    const response = await fetch(`/api/v1/occasions/${id}/discovery/slots`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(csrf ? { "X-CSRF-Token": csrf } : {}) },
      body: JSON.stringify({ restaurantId: restaurant.id, startIso, endIso }),
    });
    const body = await response.json();
    if (!response.ok) {
      setError(body.error?.message ?? "Slot lookup failed.");
      return;
    }
    setSlotMessage(
      body.slots?.length
        ? "A read-only inventory slot is available. It does not confirm group seating capacity."
        : "No slot available for this window.",
    );
  }

  return (
    <main className="app-shell max-w-6xl py-8 sm:py-12">
      <section className="grid items-end gap-8 border-b border-[var(--line)] pb-8 lg:grid-cols-[1fr_.75fr]">
        <div>
          <p className="eyebrow">Read-only discovery</p>
          <h1 className="mt-4 max-w-2xl text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-[0.96] tracking-[-0.08em] text-[var(--ink)]">Find a venue for the group.</h1>
        </div>
        <div className="max-w-md space-y-3 text-sm leading-7 text-[var(--muted)]">
          <p>Search {source === "SWIGGY_MCP" ? "live Swiggy Dineout read-only results" : "the local evidence set"}, inspect one time window, and keep the decision grounded in what is actually known. Nothing here can book or charge.</p>
          <Link href="/integrations" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--teal)] hover:underline">
            <Plug className="h-3.5 w-3.5" aria-hidden="true" />
            {source === "SWIGGY_MCP" ? "Connected via Swiggy Dineout (read-only)" : "Manage Swiggy Dineout connection"}
          </Link>
        </div>
      </section>

      {error && <p role="alert" className="surface mt-6 border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}

      <form onSubmit={search} className="surface mt-8 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <label className="sr-only" htmlFor="venue-search">Search cuisine or venue</label>
        <div className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input id="venue-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cuisine or venue" className="field-control py-3 pl-9 pr-4 text-sm" /></div>
        <button type="submit" disabled={busy || !csrf} className="btn-primary px-5 py-3 disabled:opacity-50">{busy ? "Searching…" : "Search"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
      </form>

      {restaurants.length > 0 ? (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {restaurants.map((restaurant) => (
            <button key={restaurant.id} type="button" onClick={() => void inspect(restaurant)} className={`hover-lift text-left ${selected?.id === restaurant.id ? "border-[var(--teal)] bg-[color-mix(in_srgb,var(--teal)_6%,var(--surface))]" : "surface"} p-5`}>
              <div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">{restaurant.name}</h2><p className="mt-1 text-sm text-[var(--muted)]">{restaurant.locality} · {restaurant.cuisine.join(", ")}</p></div><span className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--teal)]"><Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />{restaurant.rating}</span></div>
              <div className="mt-6 flex flex-wrap gap-2 text-xs text-[var(--muted)]"><span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-1">₹{(restaurant.costForTwoPaise / 100).toFixed(0)} for two</span><span className="rounded-full bg-[var(--surface-soft)] px-2.5 py-1">{restaurant.distanceKm} km away</span></div>
            </button>
          ))}
        </div>
      ) : (
        <div className="surface-muted mt-8 grid min-h-56 place-items-center p-8 text-center"><div><MapPin className="mx-auto h-6 w-6 text-[var(--teal)]" aria-hidden="true" /><p className="mt-4 font-semibold text-[var(--ink)]">Search when you are ready.</p><p className="mt-1 max-w-sm text-sm leading-6 text-[var(--muted)]">Results are labelled as illustrative or read-only evidence, with estimates kept separate from guarantees.</p></div></div>
      )}

      {slotMessage && <div className="mt-6 flex items-start gap-3 rounded-xl border border-[color-mix(in_srgb,var(--success)_30%,var(--line))] bg-[color-mix(in_srgb,var(--success)_8%,var(--surface))] p-4 text-sm text-[var(--success)]" aria-live="polite"><Clock3 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /><span>{slotMessage}</span></div>}
    </main>
  );
}
