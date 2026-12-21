"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserPlus } from "@/components/ProductIcon";
import { motion } from "framer-motion";

export default function SignupPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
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
      const res = await fetch("/api/v1/auth/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName, email, password }) });
      const data = await res.json();
      if (!res.ok) { setError(data.error?.message ?? "Sign up failed."); return; }
      router.push("/dashboard");
    } catch { setError("Network error during sign up."); }
    finally { setLoading(false); }
  }

  return (
    <main className="app-shell grid min-h-[calc(100vh-4.5rem)] items-center gap-12 lg:grid-cols-[.85fr_1.15fr] lg:gap-20">
      <div className="hidden lg:block"><p className="eyebrow">A quieter way to plan</p><h1 className="mt-4 max-w-md text-5xl font-semibold leading-[0.96] tracking-[-0.08em] text-[var(--ink)]">Bring your people in without giving everything away.</h1><p className="mt-6 max-w-sm text-base leading-7 text-[var(--muted)]">Create an account to keep your preferred area, budget, and dietary profile ready for the next outing.</p></div>
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.42 }} className="surface mx-auto w-full max-w-md p-7 sm:p-9">
        <div className="mb-7 flex items-start gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--apricot-soft)] text-[var(--teal)]"><UserPlus className="h-5 w-5" aria-hidden="true" /></div><div><h1 className="text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]">Create your account</h1><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Save your defaults. Keep every personal detail private.</p></div></div>
        {error && <div role="alert" className="mb-5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-3 py-2.5 text-xs text-[var(--danger)]">{error}</div>}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Display name<input type="text" autoComplete="name" required minLength={2} value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Aarav Sharma" className="field-control px-3.5 py-3 text-sm" /></label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Email<input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="field-control px-3.5 py-3 text-sm" /></label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Password<span className="font-normal text-[var(--muted)]">At least 8 characters</span><div className="relative"><input type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="field-control px-3.5 py-3 pr-11 text-sm" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"} className="btn-ghost absolute right-1 top-1/2 h-10 w-10 -translate-y-1/2 rounded-md"><span className="sr-only">{showPassword ? "Hide password" : "Show password"}</span>{showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}</button></div></label>
          <button type="submit" disabled={loading} className="btn-primary mt-2 w-full px-4 py-3">{loading ? "Creating account…" : "Create account"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
        </form>
        <p className="mt-6 text-center text-xs text-[var(--muted)]">Already have an account? <Link href="/login" className="font-semibold text-[var(--teal)] hover:underline">Sign in</Link></p>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--muted)]"><LockKeyhole className="h-3.5 w-3.5 text-[var(--teal)]" aria-hidden="true" />Personal defaults never appear in group views.</p>
      </motion.div>
    </main>
  );
}
