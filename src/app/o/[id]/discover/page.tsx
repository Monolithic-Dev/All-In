"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { getCsrfHeaders } from "@/shared/api/client";

interface Restaurant { id: string; name: string; cuisine: string[]; locality: string; rating: number; costForTwoPaise: number; distanceKm: number; }

export default function DiscoverPage() {
  const { id } = useParams<{ id: string }>();
  const [query, setQuery] = useState("");
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selected, setSelected] = useState<Restaurant | null>(null);
  const [slotMessage, setSlotMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function search(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const response = await fetch(`/api/v1/occasions/${id}/discovery/search`, { method: "POST", headers: { "Content-Type": "application/json", ...getCsrfHeaders() }, body: JSON.stringify({ query }) });
    const body = await response.json();
    if (!response.ok) { setError(body.error?.message ?? "Venue search failed."); return; }
    setRestaurants(body.restaurants ?? []);
  }

  async function inspect(restaurant: Restaurant) {
    setSelected(restaurant);
    setSlotMessage(null);
    const startIso = new Date(Date.now() + 3600_000).toISOString();
    const endIso = new Date(Date.now() + 7200_000).toISOString();
    const response = await fetch(`/api/v1/occasions/${id}/discovery/slots`, { method: "POST", headers: { "Content-Type": "application/json", ...getCsrfHeaders() }, body: JSON.stringify({ restaurantId: restaurant.id, startIso, endIso }) });
    const body = await response.json();
    if (!response.ok) { setError(body.error?.message ?? "Slot lookup failed."); return; }
    setSlotMessage(body.slots?.length ? "A read-only inventory slot is available. It does not confirm group seating capacity." : "No slot available for this window.");
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div className="rounded-2xl border border-amber-500/30 bg-amber-50 p-5 dark:bg-amber-950/20">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">FIXTURE · Read-only discovery</p>
        <h1 className="mt-2 text-3xl font-bold text-zinc-900 dark:text-white">Find a venue for the group</h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Search, select one venue, then explicitly check one time window. No booking or payment is possible here.</p>
      </div>
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
      <form onSubmit={search} className="mt-6 flex gap-3"><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search cuisine or venue" className="min-w-0 flex-1 rounded-lg border border-black/15 bg-transparent px-4 py-3 dark:border-white/15" /><button className="rounded-lg bg-amber-500 px-5 py-3 font-semibold text-zinc-950">Search</button></form>
      <div className="mt-6 grid gap-4 md:grid-cols-2">{restaurants.map((restaurant) => <button key={restaurant.id} type="button" onClick={() => void inspect(restaurant)} className={`text-left rounded-2xl border p-5 transition ${selected?.id === restaurant.id ? "border-amber-500 bg-amber-50 dark:bg-amber-950/30" : "border-black/10 bg-white dark:border-white/10 dark:bg-zinc-900"}`}><div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold text-zinc-900 dark:text-white">{restaurant.name}</h2><p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{restaurant.locality} · {restaurant.cuisine.join(", ")}</p></div><span className="text-sm font-semibold text-amber-600">★ {restaurant.rating}</span></div><p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">₹{(restaurant.costForTwoPaise / 100).toFixed(0)} for two · {restaurant.distanceKm} km</p></button>)}</div>
      {slotMessage && <div className="mt-6 rounded-xl border border-emerald-500/30 bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-300" aria-live="polite">{slotMessage}</div>}
      {!restaurants.length && <p className="mt-10 text-center text-sm text-zinc-500">Search to see local synthetic venues.</p>}
    </main>
  );
}
