"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import {
  ArrowRight,
  Check,
  CircleUserRound,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  Utensils,
  WalletCards,
} from "@/components/ProductIcon";

interface ProfileData {
  id: string;
  email: string;
  displayName: string;
  defaultArea: string;
  defaultBudgetPaise: number;
  dietaryPreferences: string[];
  csrfToken?: string;
}

function ProfileBenefits() {
  return (
    <div className="surface-muted p-6 sm:p-7">
      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
        <ShieldCheck className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />
        Your defaults stay yours
      </div>
      <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
        These are shortcuts for your next outing, never a group-visible profile or comparison.
      </p>
      <div className="mt-6 space-y-4 border-t border-[var(--line)] pt-5">
        <div className="flex gap-3">
          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" aria-hidden="true" />
          <div><p className="text-sm font-semibold text-[var(--ink)]">Preferred area</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Used to prefill a new outing. You can change it every time.</p></div>
        </div>
        <div className="flex gap-3">
          <WalletCards className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" aria-hidden="true" />
          <div><p className="text-sm font-semibold text-[var(--ink)]">Private budget</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Only you can see or edit your personal ceiling.</p></div>
        </div>
        <div className="flex gap-3">
          <Utensils className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" aria-hidden="true" />
          <div><p className="text-sm font-semibold text-[var(--ink)]">Dietary preferences</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">A helpful starting point, not a medical or allergy guarantee.</p></div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [defaultArea, setDefaultArea] = useState("");
  const [budgetRupees, setBudgetRupees] = useState(600);
  const [dietaryText, setDietaryText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/v1/profile");
        if (response.status === 401) {
          setLoading(false);
          return;
        }
        const data = (await response.json()) as ProfileData;
        setProfile(data);
        setCsrfToken(data.csrfToken ?? null);
        setDisplayName(data.displayName);
        setDefaultArea(data.defaultArea);
        setBudgetRupees(Math.round(data.defaultBudgetPaise / 100));
        setDietaryText((data.dietaryPreferences ?? []).join(", "));
      } catch {
        setError("Failed to load your profile. Refresh and try again.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const dietaryPreferences = dietaryText
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      const response = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
        },
        body: JSON.stringify({
          displayName,
          defaultArea,
          defaultBudgetPaise: Math.round(budgetRupees * 100),
          dietaryPreferences,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error?.message ?? "Could not update your profile.");
        return;
      }
      setProfile(data);
      setSavedMsg("Profile saved.");
    } catch {
      setError("Could not save your profile. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      router.push("/login");
    }
  }

  if (loading) {
    return (
      <main className="app-shell max-w-5xl">
        <section className="surface p-7 sm:p-9" aria-busy="true" aria-label="Loading profile">
          <div className="loading-sheen h-3 w-24 rounded" />
          <div className="loading-sheen mt-4 h-9 w-64 rounded" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="loading-sheen h-14 rounded-lg" />
            <div className="loading-sheen h-14 rounded-lg" />
            <div className="loading-sheen h-14 rounded-lg" />
            <div className="loading-sheen h-14 rounded-lg" />
          </div>
        </section>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="app-shell max-w-5xl">
        <section className="grid items-center gap-8 lg:grid-cols-[.92fr_1.08fr]">
          <div>
            <p className="eyebrow">Your private defaults</p>
            <h1 className="mt-4 max-w-xl text-4xl font-semibold leading-[1.02] tracking-[-0.07em] text-[var(--ink)] sm:text-5xl">
              Make the next plan feel like yours.
            </h1>
            <p className="mt-5 max-w-md text-base leading-8 text-[var(--muted)]">
              Save a few personal starting points for future outings. Joining and creating a plan never requires an account.
            </p>
          </div>
          <div className="surface p-7 sm:p-9">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--apricot-soft)] text-[var(--teal)]">
                <CircleUserRound className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]">Sign in to edit your defaults</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">Your group journeys remain available without signing in.</p>
              </div>
            </div>
            <div className="mt-7 grid gap-3 sm:grid-cols-3">
              <div className="surface-muted p-4"><MapPin className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" /><p className="mt-3 text-xs font-semibold text-[var(--ink)]">Area</p></div>
              <div className="surface-muted p-4"><WalletCards className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" /><p className="mt-3 text-xs font-semibold text-[var(--ink)]">Budget</p></div>
              <div className="surface-muted p-4"><Utensils className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" /><p className="mt-3 text-xs font-semibold text-[var(--ink)]">Preferences</p></div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/login" className="btn-primary px-4 py-3 text-sm">Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
              <Link href="/signup" className="btn-secondary px-4 py-3 text-sm">Create account</Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell max-w-5xl">
      <motion.header initial={{ y: 10 }} animate={{ y: 0 }} transition={{ duration: 0.35 }} className="flex flex-wrap items-end justify-between gap-5 border-b border-[var(--line)] pb-8">
        <div>
          <p className="eyebrow">Account settings</p>
          <h1 className="mt-3 text-4xl font-semibold leading-[1.02] tracking-[-0.07em] text-[var(--ink)] sm:text-5xl">Your private defaults.</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)] sm:text-base">Keep the details you use often close at hand. They are never shown in a group view.</p>
        </div>
        <button type="button" onClick={() => void handleLogout()} className="btn-ghost px-3 py-2 text-sm"><LogOut className="h-4 w-4" aria-hidden="true" />Sign out</button>
      </motion.header>

      {error && <div role="alert" className="mt-6 rounded-lg border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}
      {savedMsg && <div role="status" aria-live="polite" className="mt-6 flex items-center gap-2 rounded-lg border border-[color-mix(in_srgb,var(--success)_30%,var(--line))] bg-[color-mix(in_srgb,var(--success)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--success)]"><Check className="h-4 w-4" aria-hidden="true" />{savedMsg}</div>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.12fr_.88fr]">
        <motion.form initial={{ y: 10 }} animate={{ y: 0 }} transition={{ duration: 0.4, delay: 0.04 }} onSubmit={handleSave} className="surface p-6 sm:p-8">
          <div className="flex items-center gap-3 border-b border-[var(--line)] pb-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-soft)] text-[var(--teal)]"><CircleUserRound className="h-5 w-5" aria-hidden="true" /></span>
            <div><p className="text-base font-semibold text-[var(--ink)]">Profile details</p><p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--muted)]"><Mail className="h-3 w-3" aria-hidden="true" />{profile.email}</p></div>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">Display name<span className="font-normal text-[var(--muted)]">How you want to be addressed.</span><input type="text" required value={displayName} onChange={(event) => setDisplayName(event.target.value)} className="field-control px-3.5 py-3 text-sm" /></label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">Default area<span className="font-normal text-[var(--muted)]">Used to prefill your next outing.</span><LocationAutocomplete required value={defaultArea} onChange={setDefaultArea} placeholder="Search locality or city" className="field-control py-3 pl-9 pr-4 text-sm" /></label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Private max budget<span className="font-normal text-[var(--muted)]">INR per outing.</span><input type="number" min={50} max={100000} value={budgetRupees} onChange={(event) => setBudgetRupees(Number(event.target.value))} className="field-control px-3.5 py-3 text-sm" /></label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Dietary preferences<span className="font-normal text-[var(--muted)]">Separate preferences with commas.</span><input type="text" value={dietaryText} onChange={(event) => setDietaryText(event.target.value)} placeholder="veg, high-protein" className="field-control px-3.5 py-3 text-sm" /></label>
          </div>
          <button type="submit" disabled={saving} className="btn-primary mt-7 w-full px-4 py-3.5 disabled:opacity-50">{saving ? "Saving..." : "Save changes"}<Check className="h-4 w-4" aria-hidden="true" /></button>
        </motion.form>
        <motion.div initial={{ y: 10 }} animate={{ y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}><ProfileBenefits /></motion.div>
      </div>
    </main>
  );
}
