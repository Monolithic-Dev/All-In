"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plug, ShieldAlert, Search, CheckCircle2 } from "lucide-react";

interface McpStatusResponse {
  status: string;
  capabilities: {
    mode: string;
    allowExternalWrites: boolean;
    allowedTools: string[];
  };
  sampleFacts: Array<{
    id: string;
    category: string;
    evidenceRef: string;
    payload: Record<string, unknown>;
  }>;
}

export default function IntegrationsPage() {
  const [area, setArea] = useState("Indiranagar");
  const [data, setData] = useState<McpStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchMcp(targetArea: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/mcp/status?area=${encodeURIComponent(targetArea)}`,
      );
      if (res.ok) {
        setData(await res.json());
      }
      else setError("The local evidence adapter is unavailable.");
    } catch {
      setError("Could not reach the evidence adapter.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchMcp("Indiranagar");
  }, []);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex flex-wrap items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Swiggy MCP Connection
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Read-only Model Context Protocol adapter for verified menu, fee,
            slot, and capacity evidence.
          </p>
          <a href="/api/v1/mcp/auth/start" className="mt-4 inline-flex rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-amber-400">
            Connect Swiggy Dineout
          </a>
        </div>
        <span className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          {data ? `Ready · ${data.capabilities.mode}` : "Checking…"}
        </span>
      </motion.div>

      <div className="mb-8 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <Plug className="h-4 w-4 text-amber-400" />
            <span>Permitted Read-Only Tools</span>
          </div>
          <ul className="space-y-2 font-mono text-xs text-zinc-300">
            {(data?.capabilities.allowedTools ?? []).map((tool) => (
              <li
                key={tool}
                className="rounded-lg border border-white/5 bg-zinc-950 px-3 py-2"
              >
                {tool}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-300">
            <ShieldAlert className="h-4 w-4" />
            <span>Strict Safety Boundary</span>
          </div>
          <p className="text-xs leading-relaxed text-zinc-300">
            External writes, real bookings, payments, and autonomous provider
            discovery are disabled (`allowExternalWrites: false`). All evidence
            facts are immutable and bound to the occasion revision.
          </p>
        </div>
      </div>

      <section className="rounded-2xl border border-white/10 bg-zinc-900/60 p-6">
        <h2 className="mb-4 text-base font-semibold text-white">
          Test Swiggy MCP Evidence Query
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void fetchMcp(area);
          }}
          className="mb-6 flex gap-3"
        >
          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Area (e.g. Indiranagar, Koramangala)"
            className="flex-1 rounded-xl border border-white/10 bg-zinc-950 px-4 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? "Querying..." : "Query MCP"}</span>
          </button>
        </form>

        {error && <p role="alert" className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">{error}</p>}

        <div className="grid gap-3 sm:grid-cols-2">
          {(data?.sampleFacts ?? []).map((fact) => (
            <div
              key={fact.id}
              className="rounded-xl border border-white/10 bg-zinc-950 p-4"
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                  {fact.category}
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  {fact.evidenceRef}
                </span>
              </div>
              <pre className="overflow-x-auto font-mono text-[11px] text-zinc-300">
                {JSON.stringify(fact.payload, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
