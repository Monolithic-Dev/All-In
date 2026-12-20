"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { User, LogOut, Check } from "lucide-react";

interface ProfileData {
  id: string;
  email: string;
  displayName: string;
  defaultArea: string;
  defaultBudgetPaise: number;
  dietaryPreferences: string[];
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

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/v1/profile");
        if (res.status === 401) {
          setLoading(false);
          return;
        }
        const data = (await res.json()) as ProfileData;
        setProfile(data);
        setDisplayName(data.displayName);
        setDefaultArea(data.defaultArea);
        setBudgetRupees(Math.round(data.defaultBudgetPaise / 100));
        setDietaryText((data.dietaryPreferences ?? []).join(", "));
      } catch {
        setError("Failed to load profile.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const dietaryPreferences = dietaryText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/v1/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          defaultArea,
          defaultBudgetPaise: Math.round(budgetRupees * 100),
          dietaryPreferences,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Could not update profile.");
        return;
      }
      setProfile(data);
      setSavedMsg("Profile updated.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    router.push("/login");
  }

  if (loading) {
    return (
      <main className="app-shell max-w-2xl py-16 text-sm text-[var(--muted)]">
        Loading profile...
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="app-shell flex max-w-md flex-col items-center py-20 text-center">
        <User className="mb-4 h-10 w-10 text-[var(--teal)]" />
        <h1 className="text-xl font-semibold text-[var(--ink)]">Sign in required</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Sign in or create an account to view and edit your private defaults.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/login"
            className="btn-primary px-4 py-2 text-sm"
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className="btn-secondary px-4 py-2 text-sm"
          >
            Sign Up
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="app-shell max-w-2xl py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface p-7 sm:p-9"
      >
        <div className="flex items-center justify-between border-b border-[var(--line)] pb-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.05em] text-[var(--ink)]">Edit profile</h1>
            <p className="text-xs text-[var(--muted)]">{profile.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="btn-ghost px-3 py-1.5 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-3 py-2 text-xs text-[var(--danger)]">
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--success)_30%,var(--line))] bg-[color-mix(in_srgb,var(--success)_8%,var(--surface))] px-3 py-2 text-xs text-[var(--success)]">
            <Check className="h-3.5 w-3.5" />
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">
            Display name
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="field-control px-3.5 py-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">
            Default area
            <input
              type="text"
              required
              value={defaultArea}
              onChange={(e) => setDefaultArea(e.target.value)}
              className="field-control px-3.5 py-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">
            Default max budget (INR)
            <input
              type="number"
              min={50}
              max={100000}
              value={budgetRupees}
              onChange={(e) => setBudgetRupees(Number(e.target.value))}
              className="field-control px-3.5 py-3 text-sm"
            />
          </label>
          <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">
            Dietary preferences
            <input
              type="text"
              value={dietaryText}
              onChange={(e) => setDietaryText(e.target.value)}
              placeholder="veg, high-protein"
              className="field-control px-3.5 py-3 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="btn-primary mt-2 w-full px-4 py-3 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </motion.div>
    </main>
  );
}
