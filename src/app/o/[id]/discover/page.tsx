"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2, Clock3, MapPin, Plug, Search, Star, Utensils } from "@/components/ProductIcon";
import { formatDiscoveryInspectError } from "@/lib/discoveryError";

interface MenuItem {
  id: string;
  name: string;
  pricePaise: number;
  dietaryTags: string[];
  popular?: boolean;
}

interface Restaurant {
  id: string;
  name: string;
  cuisine: string[];
  locality: string;
  area?: string;
  rating: number;
  costForTwoPaise: number;
  distanceKm: number;
  imageUrl?: string;
  vegOnly?: boolean;
  offerLabel?: string;
  menu?: MenuItem[];
}

interface SlotOption {
  startIso: string;
  endIso: string;
  capacityConfirmed?: boolean;
}

const CUISINE_CHIPS = ["All", "North Indian", "South Indian", "Italian", "Pan-Asian", "Healthy", "Cafe"] as const;

function formatSlotTime(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" }).format(date);
}

export default function DiscoverPage() {
  const { id } = useParams<{ id: string }>();
  const [query, setQuery] = useState("");
  const [activeCuisine, setActiveCuisine] = useState<string>("All");
  const [vegOnly, setVegOnly] = useState(false);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [source, setSource] = useState<"FIXTURE" | "SWIGGY_MCP" | "UNAVAILABLE" | null>(null);
  const [fallbackReason, setFallbackReason] = useState<string | null>(null);
  const [fallbackDetail, setFallbackDetail] = useState<string | null>(null);
  const [occasionArea, setOccasionArea] = useState<string>("");
  const [selected, setSelected] = useState<Restaurant | null>(null);
  const [slots, setSlots] = useState<SlotOption[]>([]);
  const [slotMessage, setSlotMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [inspectBusy, setInspectBusy] = useState(false);
  const [csrf, setCsrf] = useState<string | null>(null);

  const runSearch = useCallback(async (searchQuery: string, token: string, areaOverride?: string) => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/occasions/${id}/discovery/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
        body: JSON.stringify({
          query: searchQuery,
          ...(areaOverride || occasionArea ? { area: areaOverride || occasionArea } : {}),
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Venue search failed.");
      const rawList = Array.isArray(body.restaurants)
        ? body.restaurants
        : Array.isArray(body.restaurants?.restaurants)
          ? body.restaurants.restaurants
          : [];
      setRestaurants(rawList);
      setSource(
        body.source === "SWIGGY_MCP"
          ? "SWIGGY_MCP"
          : body.source === "FIXTURE"
            ? "FIXTURE"
            : "UNAVAILABLE",
      );
      setFallbackReason(typeof body.reason === "string" ? body.reason : null);
      setFallbackDetail(typeof body.detail === "string" ? body.detail : null);
      setSelected(null);
      setSlots([]);
      setSlotMessage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Venue search failed.");
    } finally {
      setBusy(false);
    }
  }, [id, occasionArea]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`/api/v1/occasions/${id}/me`, { cache: "no-store" }),
      fetch(`/api/v1/occasions/${id}`, { cache: "no-store" }),
    ])
      .then(async ([meRes, occRes]) => {
        if (!meRes.ok) return;
        const mePayload = await meRes.json();
        const meData = mePayload.data ?? mePayload;
        let areaLabel = "";
        if (occRes.ok) {
          const occPayload = await occRes.json();
          const occData = occPayload.data ?? occPayload;
          areaLabel = typeof occData.areaLabel === "string" ? occData.areaLabel : "";
        }
        if (active && meData.csrf) {
          setCsrf(meData.csrf);
          if (areaLabel) setOccasionArea(areaLabel);
          void runSearch("", meData.csrf, areaLabel);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleSearch(event: React.FormEvent) {
    event.preventDefault();
    if (!csrf) return;
    await runSearch(query, csrf);
  }

  async function inspect(restaurant: Restaurant) {
    setSelected(restaurant);
    setSlots([]);
    setSlotMessage(null);
    setError(null);
    if (!csrf) return;
    setInspectBusy(true);
    try {
      const startIso = new Date(Date.now() + 3600_000).toISOString();
      const endIso = new Date(Date.now() + 7200_000).toISOString();
      const [detailsRes, slotsRes] = await Promise.all([
        fetch(`/api/v1/occasions/${id}/discovery/details`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ restaurantId: restaurant.id }),
        }),
        fetch(`/api/v1/occasions/${id}/discovery/slots`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify({ restaurantId: restaurant.id, startIso, endIso }),
        }),
      ]);
      if (detailsRes.ok) {
        const detailsBody = await detailsRes.json();
        if (detailsBody.restaurant && typeof detailsBody.restaurant === "object") {
          setSelected((current) => ({ ...(current ?? restaurant), ...detailsBody.restaurant }));
        }
      }
      const slotsBody = await slotsRes.json();
      if (!slotsRes.ok) {
        setError(slotsBody.error?.message ?? "Slot lookup failed.");
        return;
      }
      const nextSlots = Array.isArray(slotsBody.slots) ? slotsBody.slots : [];
      setSlots(nextSlots);
      setSlotMessage(
        nextSlots.length
          ? "Read-only inventory windows available. Group seating capacity is not confirmed by discovery."
          : "No slot available for this window.",
      );
    } catch (reason) {
      setError(formatDiscoveryInspectError(reason));
    } finally {
      setInspectBusy(false);
    }
  }

  const visibleRestaurants = useMemo(() => {
    return restaurants.filter((restaurant) => {
      if (vegOnly && !restaurant.vegOnly) return false;
      if (activeCuisine !== "All") {
        const cuisines = (restaurant.cuisine ?? []).map((c) => c.toLowerCase());
        if (!cuisines.some((c) => c.includes(activeCuisine.toLowerCase()))) return false;
      }
      return true;
    });
  }, [restaurants, activeCuisine, vegOnly]);

  return (
    <main className="app-shell max-w-6xl py-8 sm:py-12">
      <section className="grid items-end gap-8 border-b border-[var(--line)] pb-8 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <p className="eyebrow inline-flex items-center gap-2"><Utensils className="h-3.5 w-3.5" aria-hidden="true" />Dineout discovery</p>
          <h1 className="mt-4 max-w-2xl text-[clamp(2.4rem,4.8vw,4.2rem)] font-semibold leading-[0.98] tracking-[-0.07em] text-[var(--ink)]">Find a table everyone says yes to.</h1>
        </div>
        <div className="space-y-3 text-sm leading-7 text-[var(--muted)]">
          <p>
            Browse{" "}
            {source === "SWIGGY_MCP"
              ? `live Swiggy Dineout venues${occasionArea ? ` around ${occasionArea}` : ""}`
              : source === "FIXTURE"
                ? `curated demo venues${occasionArea ? ` for ${occasionArea}` : ""}`
                : `live Swiggy Dineout venues${occasionArea ? ` around ${occasionArea}` : ""} are unavailable right now`}
            , inspect menu highlights and time windows, then keep the group decision grounded in facts.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="status-pill px-3 py-1 text-[11px]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              {source === "SWIGGY_MCP"
                ? "Live · Swiggy Dineout MCP"
                : source === "FIXTURE"
                  ? "Demo catalog · read-only"
                  : "Live lookup unavailable"}
            </span>
            <Link href="/integrations" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--teal)] hover:underline">
              <Plug className="h-3.5 w-3.5" aria-hidden="true" />
              {source === "SWIGGY_MCP" ? "Manage connection" : "Connect Swiggy Dineout"}
            </Link>
          </div>
          {((source === "UNAVAILABLE") || (source === "FIXTURE" && fallbackReason && fallbackReason !== "FIXTURE_MODE")) && (
            <p className="text-xs text-[var(--coral)]">
              {fallbackReason === "NOT_SIGNED_IN" && "Sign in to your AllIn account to use your connected Swiggy Dineout MCP."}
              {fallbackReason === "NOT_CONNECTED" && "Swiggy Dineout MCP is not connected for this account yet — connect it in Evidence."}
              {fallbackReason === "EMPTY_RESULT" && "Swiggy Dineout MCP returned no venues for this search; showing demo catalog."}
              {fallbackReason === "MCP_ERROR" && (
                <>
                  Swiggy Dineout MCP request failed
                  {fallbackDetail ? `: ${fallbackDetail}` : "; showing demo catalog until reconnected."}
                </>
              )}
            </p>
          )}
        </div>
      </section>

      {error && <p role="alert" className="surface mt-6 border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}

      <form onSubmit={handleSearch} className="surface mt-8 flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <label className="sr-only" htmlFor="venue-search">Search restaurants, cuisines, or dishes</label>
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
          <input
            id="venue-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search restaurants, cuisines, or dishes (e.g. dosa, biryani, pizza)"
            className="field-control py-3 pl-10 pr-4 text-sm"
          />
        </div>
        <button type="submit" disabled={busy || !csrf} className="btn-primary px-6 py-3 disabled:opacity-50">
          {busy ? "Searching…" : "Search"}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {CUISINE_CHIPS.map((chip) => {
          const active = activeCuisine === chip;
          return (
            <button
              key={chip}
              type="button"
              onClick={() => setActiveCuisine(chip)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "border-[var(--teal)] bg-[var(--teal)] text-white"
                  : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--teal)] hover:text-[var(--ink)]"
              }`}
            >
              {chip}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setVegOnly((prev) => !prev)}
          className={`ml-auto rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            vegOnly
              ? "border-[var(--success)] bg-[color-mix(in_srgb,var(--success)_12%,var(--surface))] text-[var(--success)]"
              : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--success)]"
          }`}
        >
          ● Pure Veg
        </button>
      </div>

      {busy && restaurants.length === 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} aria-hidden="true" className="surface animate-pulse overflow-hidden">
              <div className="h-44 bg-[var(--surface-soft)]" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-2/3 rounded-full bg-[var(--line)]" />
                <div className="h-3 w-1/2 rounded-full bg-[var(--line)]" />
                <div className="h-6 w-24 rounded-full bg-[var(--line)]" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleRestaurants.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleRestaurants.map((restaurant, idx) => {
            const isSelected = selected?.id === restaurant.id;
            return (
              <motion.button
                key={restaurant.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.28, delay: idx * 0.04 }}
                onClick={() => void inspect(restaurant)}
                className={`group overflow-hidden rounded-2xl border text-left transition-all ${
                  isSelected
                    ? "border-[var(--teal)] bg-[var(--surface)] ring-2 ring-[color-mix(in_srgb,var(--teal)_25%,transparent)]"
                    : "border-[var(--line)] bg-[var(--surface)] hover:-translate-y-0.5 hover:border-[var(--teal)]"
                }`}
              >
                <div className="relative h-44 w-full overflow-hidden bg-[var(--surface-soft)]">
                  {restaurant.imageUrl ? (
                    <Image
                      src={restaurant.imageUrl}
                      alt={restaurant.name}
                      fill
                      unoptimized
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-[var(--muted)]">
                      <Utensils className="h-8 w-8" aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                  {restaurant.offerLabel && (
                    <span className="absolute bottom-3 left-3 rounded-md bg-[var(--coral)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm">
                      {restaurant.offerLabel}
                    </span>
                  )}
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[var(--success)] px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                    <Star className="h-3 w-3 fill-current" aria-hidden="true" />
                    {Number(restaurant.rating || 4.3).toFixed(1)}
                  </span>
                </div>

                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="line-clamp-1 text-base font-semibold tracking-[-0.02em] text-[var(--ink)]">
                      {restaurant.name}
                    </h2>
                    {restaurant.vegOnly && (
                      <span className="shrink-0 text-[10px] font-bold text-[var(--success)]" title="Pure Veg">● VEG</span>
                    )}
                  </div>
                  <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                    {(restaurant.cuisine ?? []).join(", ")}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[var(--teal)]" aria-hidden="true" />
                      {restaurant.locality} · {restaurant.distanceKm} km
                    </span>
                    <span className="font-semibold text-[var(--ink)]">
                      ₹{Math.round((restaurant.costForTwoPaise || 80000) / 100)} for two
                    </span>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      ) : (
        <div className="surface-muted mt-8 grid min-h-56 place-items-center p-8 text-center">
          <div>
            <MapPin className="mx-auto h-6 w-6 text-[var(--teal)]" aria-hidden="true" />
            <p className="mt-4 font-semibold text-[var(--ink)]">
              {source === "UNAVAILABLE" ? "Live venue search is unavailable." : "No matching venues found."}
            </p>
            <p className="mt-1 max-w-sm text-sm leading-6 text-[var(--muted)]">
              {source === "UNAVAILABLE"
                ? "Reconnect Swiggy Dineout or try again when the read-only service is available."
                : "Try clearing a cuisine filter or searching another dish."}
            </p>
          </div>
        </div>
      )}

      {selected && (
        <section className="surface mt-8 overflow-hidden p-6 sm:p-8" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
            <div>
              <p className="eyebrow">Selected venue</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-[var(--ink)]">{selected.name}</h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {selected.locality} · {(selected.cuisine ?? []).join(", ")} · ₹{Math.round((selected.costForTwoPaise || 80000) / 100)} for two
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--success)] px-3 py-1 text-xs font-bold text-white">
              <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              {Number(selected.rating || 4.3).toFixed(1)}
            </span>
          </div>

          <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_.8fr]">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink)]">Popular menu highlights</h3>
              {selected.menu && selected.menu.length > 0 ? (
                <div className="mt-3 divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--surface-soft)]">
                  {selected.menu.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-bold ${item.dietaryTags.includes("non-veg") ? "text-[var(--danger)]" : "text-[var(--success)]"}`}>●</span>
                          <p className="truncate text-sm font-semibold text-[var(--ink)]">{item.name}</p>
                          {item.popular && (
                            <span className="rounded bg-[var(--apricot-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--coral)]">Bestseller</span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs capitalize text-[var(--muted)]">{item.dietaryTags.join(" · ")}</p>
                      </div>
                      <span className="shrink-0 text-sm font-semibold text-[var(--ink)]">₹{Math.round(item.pricePaise / 100)}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-[var(--muted)]">Menu highlights will appear when provided by the source.</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[var(--ink)]">Available time windows</h3>
              {inspectBusy ? (
                <p className="mt-3 text-sm text-[var(--muted)]">Checking read-only availability…</p>
              ) : slots.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {slots.map((slot) => (
                    <span
                      key={slot.startIso}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[color-mix(in_srgb,var(--success)_35%,var(--line))] bg-[color-mix(in_srgb,var(--success)_8%,var(--surface))] px-3.5 py-2 text-xs font-semibold text-[var(--success)]"
                    >
                      <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatSlotTime(slot.startIso)} – {formatSlotTime(slot.endIso)}
                    </span>
                  ))}
                </div>
              ) : null}
              {slotMessage && (
                <p className="mt-3 text-xs leading-5 text-[var(--muted)]">{slotMessage}</p>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
