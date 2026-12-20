"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { CheckCircle2, Plug, Search, ShieldAlert } from "lucide-react";

interface McpStatusResponse {
  status: string;
  capabilities: { mode: string; allowExternalWrites: boolean; allowedTools: string[] };
  sampleFacts: Array<{ id: string; category: string; evidenceRef: string; payload: Record<string, unknown> }>;
  live?: { configured?: boolean; tools?: Array<{ name: string; allowed: boolean }> };
}

interface Restaurant {
  id: string;
  name: string;
  locality?: string;
  area?: string;
  rating?: { value: string; count: number };
  costForTwo?: string;
  imageUrl?: string;
  distance?: string;
}

export default function IntegrationsPage() {
  const [area, setArea] = useState("Indiranagar");
  const [data, setData] = useState<McpStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);

  async function fetchMcp(targetArea: string) {
    setLoading(true); setError(null);
    try {
      const res = await fetch(`/api/v1/mcp/status?area=${encodeURIComponent(targetArea)}`);
      if (res.ok) setData(await res.json()); else setError("The evidence adapter is unavailable.");
    } catch { setError("Could not reach the evidence adapter."); }
    finally { setLoading(false); }
  }

  async function searchRestaurants(targetArea: string) {
    const res = await fetch(`/api/v1/mcp/search?area=${encodeURIComponent(targetArea)}&query=restaurant`);
    const body = await res.json();
    if (!res.ok || body.source !== "SWIGGY_MCP") return;
    const payload = body.result?.structuredContent ?? body.result;
    const result = payload?.data ?? payload;
    setRestaurants(Array.isArray(result?.restaurants) ? result.restaurants : []);
  }

  useEffect(() => { void fetchMcp("Indiranagar"); }, []);

  return (
    <main className="app-shell max-w-5xl overflow-x-clip">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mb-10 flex flex-wrap items-end justify-between gap-5">
        <div>
          <p className="eyebrow">Evidence connection</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.07em] text-[var(--ink)] sm:text-5xl">Swiggy MCP Connection</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)] sm:text-base">Read-only evidence for menu, fee, slot, and capacity facts. Nothing in this workspace can place an order or charge a payment method.</p>
          <a href="/api/v1/mcp/auth/start" className="btn-primary mt-5 px-4 py-3 text-sm"><Plug className="h-4 w-4" aria-hidden="true" />Connect Swiggy Dineout</a>
        </div>
        <span className="status-pill px-3.5 py-1.5"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />{data ? (data.status === "connected" ? "Ready · Swiggy MCP" : "Ready · Read-only demo") : "Checking…"}</span>
      </motion.div>

      <div className="mb-8 grid gap-5 md:grid-cols-2">
        <div className="surface p-6"><div className="mb-4 flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"><Plug className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />Permitted read-only tools</div><ul className="space-y-2 font-mono text-xs text-[var(--muted)]">{(data?.capabilities.allowedTools ?? []).map((tool) => <li key={tool} className="rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] px-3 py-2">{tool}</li>)}</ul></div>
        <div className="surface-muted p-6"><div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[var(--teal)]"><ShieldAlert className="h-4 w-4" aria-hidden="true" />Strict safety boundary</div><p className="text-sm leading-6 text-[var(--muted)]">External writes, real bookings, payments, and autonomous provider discovery are disabled. Evidence facts are immutable and bound to the occasion revision.</p></div>
      </div>

      <section className="surface p-6 sm:p-8">
        <h2 className="text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]">Test the evidence connection</h2>
        <p className="mt-2 text-sm text-[var(--muted)]">Inspect the exact evidence shape your planner receives before it becomes part of an outing.</p>
        <form onSubmit={(e) => { e.preventDefault(); void Promise.all([fetchMcp(area), searchRestaurants(area)]); }} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input type="text" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area, for example Indiranagar" className="field-control min-w-0 flex-1 px-4 py-3 text-sm" />
          <button type="submit" disabled={loading} className="btn-primary w-full shrink-0 px-4 py-3 sm:w-auto"><Search className="h-4 w-4" aria-hidden="true" />{loading ? "Querying…" : "Query MCP"}</button>
        </form>
        {error && <p role="alert" className="mt-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-3 py-2 text-xs text-[var(--danger)]">{error}</p>}

        <div className="mt-7 grid gap-3 sm:grid-cols-2">{(data?.sampleFacts ?? []).map((fact) => <div key={fact.id} className="min-w-0 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4"><div className="mb-3 flex min-w-0 flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-[var(--apricot-soft)] px-2.5 py-1 text-[10px] font-semibold text-[var(--teal)]">{fact.category}</span><span className="min-w-0 break-all font-mono text-[11px] text-[var(--muted)]">{fact.evidenceRef}</span></div><pre className="min-w-0 overflow-x-auto font-mono text-[11px] leading-5 text-[var(--muted)]">{JSON.stringify(fact.payload, null, 2)}</pre></div>)}</div>

        {data?.status === "connected" && <div className="mt-10"><div className="mb-4 flex items-end justify-between gap-4"><div><h3 className="text-lg font-semibold text-[var(--ink)]">Dineout venues</h3><p className="text-xs text-[var(--muted)]">Live read-only results from Swiggy MCP for {area}.</p></div><span className="text-xs font-semibold text-[var(--success)]">{restaurants.length} found</span></div>{restaurants.length === 0 ? <p className="rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4 text-sm text-[var(--muted)]">Run Query MCP to load live venues.</p> : <div className="grid gap-4 md:grid-cols-2">{restaurants.map((restaurant) => <article key={restaurant.id} className="surface overflow-hidden">{restaurant.imageUrl && <Image src={restaurant.imageUrl} alt="" width={640} height={256} unoptimized className="h-32 w-full object-cover" />}<div className="p-4"><h4 className="font-semibold text-[var(--ink)]">{restaurant.name}</h4><p className="mt-1 text-xs text-[var(--muted)]">{restaurant.locality ?? restaurant.area ?? area}</p><div className="mt-3 flex flex-wrap gap-2 text-[11px] text-[var(--muted)]">{restaurant.rating?.value && <span className="rounded-full bg-[color-mix(in_srgb,var(--success)_10%,var(--surface))] px-2 py-1 text-[var(--success)]">★ {restaurant.rating.value}</span>}{restaurant.costForTwo && <span className="rounded-full bg-[var(--surface-soft)] px-2 py-1">{restaurant.costForTwo}</span>}{restaurant.distance && <span className="rounded-full bg-[var(--surface-soft)] px-2 py-1">{restaurant.distance}</span>}</div></div></article>)}</div>}</div>}
      </section>
    </main>
  );
}
