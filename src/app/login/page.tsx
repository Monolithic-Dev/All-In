"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, GoogleLogo, LockKeyhole, LogIn } from "@/components/ProductIcon";
import { motion } from "framer-motion";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await res.json();
      if (!res.ok) { setError(data.error?.message ?? "Sign in failed."); return; }
      router.push("/dashboard");
    } catch { setError("Network error during sign in."); }
    finally { setLoading(false); }
  }

  return (
    <main className="app-shell grid min-h-[calc(100vh-4.5rem)] items-center gap-12 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
      <div className="hidden lg:block"><p className="eyebrow">Welcome back</p><h1 className="mt-4 max-w-md text-5xl font-semibold leading-[0.96] tracking-[-0.08em] text-[var(--ink)]">Your plans are waiting.</h1><p className="mt-6 max-w-sm text-base leading-7 text-[var(--muted)]">Keep your defaults close, move between outings quickly, and leave the group&apos;s private details exactly where they belong.</p></div>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42 }} className="surface mx-auto w-full max-w-md p-7 sm:p-9">
        <div className="mb-7 flex items-start gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--apricot-soft)] text-[var(--teal)]"><LogIn className="h-5 w-5" aria-hidden="true" /></div><div><h1 className="text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]">Welcome back</h1><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Sign in to manage your occasions and private profile.</p></div></div>
        {error && <div role="alert" className="mb-5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-3 py-2.5 text-xs text-[var(--danger)]">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="field-control px-3.5 py-3 text-sm" /></label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Password<div className="relative"><input type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} className="field-control px-3.5 py-3 pr-11 text-sm" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="btn-ghost absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 rounded-md"><span className="sr-only">{showPassword ? "Hide password" : "Show password"}</span>{showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button></div></label>
          <button type="submit" disabled={loading} className="btn-primary mt-2 w-full px-4 py-3">{loading ? "Signing in…" : "Sign in"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
        </form>
        <div className="my-6 flex items-center gap-3 text-[11px] text-[var(--muted)]"><span className="h-px flex-1 bg-[var(--line)]" /><span>or continue with</span><span className="h-px flex-1 bg-[var(--line)]" /></div>
        <a href="/api/v1/auth/google" aria-label="Continue with Google" className="btn-secondary w-full px-4 py-3 text-sm"><GoogleLogo className="h-5 w-5 text-[#4285f4]" weight="fill" aria-hidden="true" />Continue with Google</a>
        <p className="mt-6 text-center text-xs text-[var(--muted)]">New to AllIn? <Link href="/signup" className="font-semibold text-[var(--teal)] hover:underline">Create an account</Link></p>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--muted)]"><LockKeyhole className="h-3.5 w-3.5 text-[var(--teal)]" aria-hidden="true" />Your profile stays private.</p>
      </motion.div>
    </main>
  );
}
