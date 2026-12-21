"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, LogIn } from "@/components/ProductIcon";
import { motion } from "framer-motion";

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path fill="#4285F4" d="M21.35 12.23c0-.74-.07-1.45-.21-2.13H12v4.03h5.24a4.48 4.48 0 0 1-1.95 2.94v2.45h3.16c1.85-1.7 2.9-4.2 2.9-7.29Z" />
      <path fill="#34A853" d="M12 21.75c2.65 0 4.87-.88 6.49-2.38l-3.16-2.45c-.88.59-2 .94-3.33.94-2.56 0-4.73-1.73-5.51-4.05H3.22v2.53A9.8 9.8 0 0 0 12 21.75Z" />
      <path fill="#FBBC05" d="M6.49 13.81A5.9 5.9 0 0 1 6.18 12c0-.63.11-1.24.31-1.81V7.66H3.22A9.74 9.74 0 0 0 2.25 12c0 1.57.38 3.05.97 4.34l3.27-2.53Z" />
      <path fill="#EA4335" d="M12 6.14c1.44 0 2.73.5 3.75 1.49l2.81-2.81C16.87 3.25 14.65 2.25 12 2.25a9.8 9.8 0 0 0-8.78 5.41l3.27 2.53C7.27 7.87 9.44 6.14 12 6.14Z" />
    </svg>
  );
}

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
        <a href="/api/v1/auth/google" aria-label="Continue with Google" className="btn-secondary w-full px-4 py-3 text-sm"><GoogleMark />Continue with Google</a>
        <p className="mt-6 text-center text-xs text-[var(--muted)]">New to AllIn? <Link href="/signup" className="font-semibold text-[var(--teal)] hover:underline">Create an account</Link></p>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--muted)]"><LockKeyhole className="h-3.5 w-3.5 text-[var(--teal)]" aria-hidden="true" />Your profile stays private.</p>
      </motion.div>
    </main>
  );
}
