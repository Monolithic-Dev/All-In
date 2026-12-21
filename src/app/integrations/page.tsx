"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { CalendarDots, CheckCircle, Clock, CurrencyCircleDollar, Database, MagnifyingGlass, MapPinLine, Plug, ShieldCheck, Star, UsersThree } from "@phosphor-icons/react";

interface EvidenceFact {
  id: string;
  category: string;
  evidenceRef: string;
  payload: Record<string, unknown>;
}

interface McpStatusResponse {
  status: string;
  capabilities: { mode: string; allowExternalWrites: boolean; allowedTools: string[] };
  requiresAuth?: boolean;
  sampleFacts: EvidenceFact[];
  sampleRestaurants?: SampleRestaurant[];
  live?: { configured?: boolean; tools?: Array<{ name: string; allowed: boolean }> };
}

interface SampleRestaurant {
  id: string;
  name: string;
  cuisine: string[];
  locality: string;
  area?: string;
  rating: number;
  costForTwoPaise: number;
  imageUrl?: string;
  distanceKm: number;
  vegOnly?: boolean;
  offerLabel?: string;
}

interface Restaurant {
  id: string;
  name: string;
  cuisine?: string[];
  locality?: string;
  area?: string;
  rating?: number | { value: string; count: number };
  costForTwo?: string;
  costForTwoLabel?: string;
  costForTwoPaise?: number;
  imageUrl?: string;
  distance?: string;
  distanceKm?: number;
  vegOnly?: boolean;
  offerLabel?: string;
}

const FACT_LABELS: Record<string, { label: string; icon: typeof Database }> = {
  MENU: { label: "Menu and meal", icon: Database },
  CHARGE: { label: "Mandatory charge", icon: CurrencyCircleDollar },
  SLOT: { label: "Time window", icon: Clock },
  CAPACITY: { label: "Capacity signal", icon: UsersThree },
};

function rupees(paise: unknown) {
  const value = Number(paise);
  return Number.isFinite(value) ? `₹${(value / 100).toFixed(0)}` : "Not available";
}

function factTitle(fact: EvidenceFact) {
  if (fact.category === "MENU") return String(fact.payload.mealName ?? "Meal option");
  if (fact.category === "CHARGE") return "Compulsory fee";
  if (fact.category === "SLOT") return "Inventory window checked";
  if (fact.category === "CAPACITY") return "Indicated capacity";
  return "Evidence fact";
}

function factSummary(fact: EvidenceFact) {
  if (fact.category === "MENU") return `${String(fact.payload.venueName ?? "Venue")} · ${rupees(fact.payload.basePricePaise)} per person`;
  if (fact.category === "CHARGE") return `${rupees(fact.payload.compulsoryFeePaise)} compulsory fee`;
  if (fact.category === "SLOT") return "A read-only time window was returned for inspection.";
  if (fact.category === "CAPACITY") return `${String(fact.payload.maxCapacity ?? "Unknown")} seats indicated by the source`;
  return "Source-labelled fact";
}

function FactCard({ fact }: { fact: EvidenceFact }) {
  const config = FACT_LABELS[fact.category] ?? { label: fact.category, icon: Database };
  const Icon = config.icon;
  const dietaryTags = Array.isArray(fact.payload.dietaryTags)
    ? fact.payload.dietaryTags.map(String)
    : [];
  const sourceLabel = fact.evidenceRef.startsWith("fixture:") ? "Demo sample" : "Live signal";

  return (
    <article className="surface-muted flex h-full flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--apricot-soft)] text-[var(--teal)]">
              <Icon size={17} weight="duotone" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[var(--teal)]">{config.label}</p>
              <h3 className="mt-0.5 text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">{factTitle(fact)}</h3>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-[color-mix(in_srgb,var(--success)_28%,var(--line))] bg-[color-mix(in_srgb,var(--success)_8%,var(--surface))] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[.08em] text-[var(--success)]">
            {sourceLabel}
          </span>
        </div>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{factSummary(fact)}</p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-3 text-[11px] text-[var(--muted)]">
        <span className="rounded-full bg-[var(--surface)] px-2.5 py-0.5 font-medium text-[var(--ink)]">Read-only</span>
        {dietaryTags.map((tag) => (
          <span key={tag} className="rounded-full bg-[var(--surface)] px-2.5 py-0.5 capitalize">{tag}</span>
        ))}
        {fact.category === "CAPACITY" && (
          <span className="rounded-full bg-[var(--surface)] px-2.5 py-0.5">Not a guarantee</span>
        )}
      </div>
    </article>
  );
}

export default function IntegrationsPage() {
  const [area, setArea] = useState("");
  const [searchQuery, setSearchQuery] = useState("restaurant");
  const [data, setData] = useState<McpStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);

  async function fetchEvidence(targetArea: string) {
    if (!targetArea.trim()) {
      setError("Enter an area to check live Swiggy evidence.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/mcp/status?area=${encodeURIComponent(targetArea)}`);
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "The evidence connection is unavailable.");
      setData(body);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reach the evidence connection.");
    } finally {
      setLoading(false);
    }
  }

  async function searchRestaurants(targetArea: string, targetQuery: string) {
    if (!targetArea.trim()) {
      setError("Enter an area to search live Swiggy venues.");
      setRestaurants([]);
      return;
    }
    try {
      const response = await fetch(
        `/api/v1/mcp/search?area=${encodeURIComponent(targetArea)}&query=${encodeURIComponent(targetQuery.trim() || "restaurant")}`,
      );
      const body = await response.json();
      if (!response.ok) {
        setError(body.error?.message ?? "Live venue search failed.");
        return;
      }
      if (body.source !== "SWIGGY_MCP") {
        setRestaurants([]);
        if (data?.capabilities.mode !== "FIXTURE") {
          setError("Live Swiggy Dineout search returned demo fallback. Reconnect Swiggy Dineout or verify ALLOW_PROVIDER_READ=true.");
        }
        return;
      }
      if (Array.isArray(body.restaurants) && body.restaurants.length > 0) {
        setRestaurants(body.restaurants);
        return;
      }
      const payload = body.result?.structuredContent ?? body.result;
      const result = payload?.data ?? payload;
      setRestaurants(Array.isArray(result?.restaurants) ? result.restaurants : []);
    } catch {
      setError("The venue search could not be completed. Your existing evidence is still available.");
    }
  }

  useEffect(() => {
    if (data?.status === "connected" && restaurants.length === 0) {
      void searchRestaurants(area, searchQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.status]);

  const isConnected = data?.status === "connected";
  const isChecking = loading && !data;
  const liveDiscoveryEnabled = Boolean(data && data.capabilities.mode !== "FIXTURE");
  return (
    <main className="app-shell max-w-5xl overflow-x-clip">
      <motion.header initial={{ y: 12 }} animate={{ y: 0 }} transition={{ duration: 0.35 }} className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow">Evidence connection</p>
          <h1 className="mt-3 max-w-3xl text-[clamp(2.5rem,5vw,4.5rem)] font-semibold leading-[.96] tracking-[-.08em] text-[var(--ink)]">Connect the facts behind the plan.</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-[var(--muted)] sm:text-base">Read-only Dineout evidence for menus, charges, time windows, and capacity signals. This workspace cannot place an order or charge a payment method.</p>
          {isChecking ? (
            <button type="button" disabled className="btn-secondary mt-6 px-4 py-3 text-sm opacity-75">
              <Plug size={17} weight="duotone" aria-hidden="true" />Checking connection…
            </button>
          ) : liveDiscoveryEnabled ? (
            data?.requiresAuth ? (
              <a href="/login" className="btn-primary mt-6 px-4 py-3 text-sm"><Plug size={17} weight="duotone" aria-hidden="true" />Sign in to connect Swiggy Dineout</a>
            ) : isConnected ? (
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a href="/dashboard" className="btn-primary px-4 py-3 text-sm">Open planning desk →</a>
                <a href="/api/v1/mcp/auth/start" className="btn-secondary px-4 py-3 text-sm"><Plug size={16} weight="duotone" aria-hidden="true" />Reconnect</a>
              </div>
            ) : (
              <a href="/api/v1/mcp/auth/start" className="btn-primary mt-6 px-4 py-3 text-sm"><Plug size={17} weight="duotone" aria-hidden="true" />Connect Swiggy Dineout</a>
            )
          ) : (
            <div className="mt-6 space-y-2">
              <button type="button" disabled className="btn-secondary px-4 py-3 text-sm" title="Live provider access is disabled in the synthetic demo environment"><Plug size={17} weight="duotone" aria-hidden="true" />Live connection disabled in demo</button>
              <p className="text-xs text-[var(--muted)]">Set <code className="font-mono">APP_MODE=LIVE</code> and <code className="font-mono">ALLOW_PROVIDER_READ=true</code> in your server environment to enable read-only Swiggy Dineout discovery.</p>
            </div>
          )}
        </div>
        <span className="status-pill px-3.5 py-1.5"><CheckCircle size={16} weight="duotone" aria-hidden="true" />{loading ? "Checking…" : isConnected ? "Connected · read-only" : liveDiscoveryEnabled ? "Ready to connect" : "Demo evidence"}</span>
      </motion.header>

      <div className="mb-8 grid gap-5 md:grid-cols-[1.1fr_.9fr]">
        <section className="surface p-6 sm:p-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"><Database size={17} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" />Connection scope</div>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">AllIn only asks for facts needed to compare a plan. It never requests booking or payment access.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-3"><div className="rounded-lg border border-[var(--line)] p-3"><MapPinLine size={17} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" /><p className="mt-3 text-xs font-semibold text-[var(--ink)]">Menus</p><p className="mt-1 text-[11px] leading-4 text-[var(--muted)]">Meal options and rough price.</p></div><div className="rounded-lg border border-[var(--line)] p-3"><CalendarDots size={17} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" /><p className="mt-3 text-xs font-semibold text-[var(--ink)]">Time windows</p><p className="mt-1 text-[11px] leading-4 text-[var(--muted)]">A slot to inspect, not a booking.</p></div><div className="rounded-lg border border-[var(--line)] p-3"><UsersThree size={17} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" /><p className="mt-3 text-xs font-semibold text-[var(--ink)]">Capacity</p><p className="mt-1 text-[11px] leading-4 text-[var(--muted)]">A source signal, never a guarantee.</p></div></div>
          <details className="mt-5 border-t border-[var(--line)] pt-4 text-xs"><summary className="cursor-pointer font-semibold text-[var(--teal)]">Technical allowlist</summary><ul className="mt-3 space-y-2 font-mono text-[11px] text-[var(--muted)]">{(data?.capabilities.allowedTools ?? []).map((tool) => <li key={tool} className="rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2">{tool}</li>)}</ul></details>
        </section>
        <section className="surface-muted p-6 sm:p-7"><div className="flex items-center gap-2 text-sm font-semibold text-[var(--teal)]"><ShieldCheck size={17} weight="duotone" aria-hidden="true" />No booking surface</div><h2 className="mt-3 text-xl font-semibold tracking-[-.04em] text-[var(--ink)]">Evidence in, decisions out.</h2><p className="mt-3 text-sm leading-6 text-[var(--muted)]">External writes, real bookings, payments, and autonomous provider discovery stay disabled. Every fact is source-labelled and tied to the outing revision that used it.</p></section>
      </div>

      <section className="surface p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Evidence explorer</p><h2 className="mt-2 text-2xl font-semibold tracking-[-.05em] text-[var(--ink)]">Inspect what the planner receives.</h2><p className="mt-2 text-sm text-[var(--muted)]">Search a place, then review the facts before they become part of an outing.</p></div><span className="text-xs text-[var(--muted)]">Source-labelled · read-only</span></div>
        <form onSubmit={(event) => { event.preventDefault(); void Promise.all([fetchEvidence(area), searchRestaurants(area, searchQuery)]); }} className="mt-6 flex flex-col gap-3 sm:flex-row"><div className="min-w-0 flex-1"><label className="sr-only" htmlFor="evidence-area">Area</label><LocationAutocomplete id="evidence-area" value={area} onChange={setArea} placeholder="Area, for example Indiranagar" className="field-control py-3 pl-9 pr-4 text-sm" /></div><label className="sr-only" htmlFor="evidence-query">Cuisine or venue</label><input id="evidence-query" type="text" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Cuisine or venue" className="field-control min-w-0 flex-1 px-4 py-3 text-sm" /><button type="submit" disabled={loading} className="btn-primary w-full shrink-0 px-4 py-3 sm:w-auto"><MagnifyingGlass size={17} weight="duotone" aria-hidden="true" />{loading ? "Checking…" : "Check evidence"}</button></form>
        {error && <p role="alert" className="mt-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-3 py-2 text-xs text-[var(--danger)]">{error}</p>}
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          {loading && !data && [1, 2, 3, 4].map((item) => <div key={item} aria-hidden="true" className="surface-muted animate-pulse p-5"><div className="flex items-center gap-3"><span className="h-9 w-9 rounded-lg bg-[var(--line)]" /><span className="h-3 w-28 rounded-full bg-[var(--line)]" /></div><span className="mt-5 block h-4 w-2/3 rounded-full bg-[var(--line)]" /><span className="mt-3 block h-3 w-full rounded-full bg-[var(--line)]" /><span className="mt-3 block h-3 w-4/5 rounded-full bg-[var(--line)]" /></div>)}
          {(data?.sampleFacts ?? []).map((fact) => <FactCard key={fact.id} fact={fact} />)}
        </div>
        {data && (data.sampleFacts?.length ?? 0) > 0 && (
          <details className="mt-6 border-t border-[var(--line)] pt-4 text-xs">
            <summary className="cursor-pointer font-medium text-[var(--muted)] hover:text-[var(--teal)]">Inspect raw evidence payload (developer)</summary>
            <pre className="mt-3 max-h-64 overflow-auto rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 font-mono text-[11px] leading-5 text-[var(--muted)]">{JSON.stringify(data.sampleFacts, null, 2)}</pre>
          </details>
        )}

        {(() => {
          const showingLive = isConnected && restaurants.length > 0;
          const fallbackVenues = data?.sampleRestaurants ?? [];
          if (!showingLive && fallbackVenues.length === 0) return null;
          return (
            <div className="mt-10 border-t border-[var(--line)] pt-7">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="eyebrow">{showingLive ? "Live Dineout results" : "Venue preview · demo catalog"}</p>
                  <h3 className="mt-1 text-xl font-semibold tracking-[-0.03em] text-[var(--ink)]">
                    {showingLive ? `Restaurants in ${area}` : `Featured spots around ${area}`}
                  </h3>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {showingLive
                      ? "Read-only venues returned by your connected Swiggy Dineout MCP server."
                      : "Preview of how restaurants appear once Swiggy Dineout MCP is connected. Connect above for live listings."}
                  </p>
                </div>
                <span className="status-pill px-3 py-1 text-[11px]">
                  <CheckCircle size={14} weight="duotone" aria-hidden="true" />
                  {showingLive ? `${restaurants.length} live` : `${fallbackVenues.length} demo venues`}
                </span>
              </div>

              {showingLive ? (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {restaurants.map((restaurant) => {
                    const ratingVal =
                      typeof restaurant.rating === "number"
                        ? restaurant.rating.toFixed(1)
                        : restaurant.rating?.value;
                    const costLabel =
                      restaurant.costForTwoLabel ??
                      restaurant.costForTwo ??
                      (restaurant.costForTwoPaise ? `₹${Math.round(restaurant.costForTwoPaise / 100)} for two` : "Price varies");
                    const distLabel =
                      typeof restaurant.distanceKm === "number"
                        ? `${restaurant.distanceKm} km`
                        : restaurant.distance ?? "Nearby";
                    return (
                      <article key={restaurant.id} className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] transition-all hover:-translate-y-0.5 hover:border-[var(--teal)]">
                        <div className="relative h-40 w-full overflow-hidden bg-[var(--surface-soft)]">
                          {restaurant.imageUrl && (
                            <Image src={restaurant.imageUrl} alt={restaurant.name} fill unoptimized className="object-cover transition-transform duration-300 group-hover:scale-105" />
                          )}
                          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />
                          {restaurant.offerLabel && (
                            <span className="absolute bottom-2.5 left-2.5 rounded-md bg-[var(--coral)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                              {restaurant.offerLabel}
                            </span>
                          )}
                          {ratingVal && (
                            <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[var(--success)] px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                              <Star size={12} weight="fill" aria-hidden="true" />{ratingVal}
                            </span>
                          )}
                        </div>
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="line-clamp-1 text-base font-semibold text-[var(--ink)]">{restaurant.name}</h4>
                            {restaurant.vegOnly && <span className="shrink-0 text-[10px] font-bold text-[var(--success)]">● VEG</span>}
                          </div>
                          <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                            {restaurant.cuisine?.length ? restaurant.cuisine.join(", ") : restaurant.locality ?? restaurant.area ?? area}
                          </p>
                          <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
                            <span>{restaurant.locality ? `${restaurant.locality} · ${distLabel}` : distLabel}</span>
                            <span className="font-semibold text-[var(--ink)]">{costLabel}</span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {fallbackVenues.map((venue) => (
                    <article key={venue.id} className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] transition-all hover:-translate-y-0.5 hover:border-[var(--teal)]">
                      <div className="relative h-40 w-full overflow-hidden bg-[var(--surface-soft)]">
                        {venue.imageUrl && (
                          <Image src={venue.imageUrl} alt={venue.name} fill unoptimized className="object-cover transition-transform duration-300 group-hover:scale-105" />
                        )}
                        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />
                        {venue.offerLabel && (
                          <span className="absolute bottom-2.5 left-2.5 rounded-md bg-[var(--coral)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                            {venue.offerLabel}
                          </span>
                        )}
                        <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[var(--success)] px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                          <Star size={12} weight="fill" aria-hidden="true" />{venue.rating.toFixed(1)}
                        </span>
                      </div>
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="line-clamp-1 text-base font-semibold text-[var(--ink)]">{venue.name}</h4>
                          {venue.vegOnly && <span className="shrink-0 text-[10px] font-bold text-[var(--success)]">● VEG</span>}
                        </div>
                        <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">{venue.cuisine.join(", ")}</p>
                        <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
                          <span>{venue.locality} · {venue.distanceKm} km</span>
                          <span className="font-semibold text-[var(--ink)]">₹{Math.round(venue.costForTwoPaise / 100)} for two</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
      </section>
    </main>
  );
}
