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
      <main className="mx-auto max-w-2xl px-6 py-16 text-sm text-zinc-400">
        Loading profile...
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center px-6 py-20 text-center">
        <User className="mb-4 h-10 w-10 text-amber-400" />
        <h1 className="text-xl font-semibold text-white">Sign in required</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Sign in or create an account to view and edit your private defaults.
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950"
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className="rounded-lg border border-white/15 px-4 py-2 text-sm font-semibold text-white"
          >
            Sign Up
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-white/10 bg-zinc-900/70 p-8 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-6">
          <div>
            <h1 className="text-2xl font-semibold text-white">Edit Profile</h1>
            <p className="text-xs text-zinc-400">{profile.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-zinc-300 hover:bg-white/5"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
            <Check className="h-3.5 w-3.5" />
            {savedMsg}
          </div>
        )}

        <form onSubmit={handleSave} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-300">
            Display Name
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-300">
            Default Area
            <input
              type="text"
              required
              value={defaultArea}
              onChange={(e) => setDefaultArea(e.target.value)}
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-300">
            Default Max Budget (INR)
            <input
              type="number"
              min={50}
              max={100000}
              value={budgetRupees}
              onChange={(e) => setBudgetRupees(Number(e.target.value))}
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-zinc-300">
            Dietary Preferences (comma-separated)
            <input
              type="text"
              value={dietaryText}
              onChange={(e) => setDietaryText(e.target.value)}
              placeholder="veg, high-protein"
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={saving}
            className="mt-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:brightness-110 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </motion.div>
    </main>
  );
}
