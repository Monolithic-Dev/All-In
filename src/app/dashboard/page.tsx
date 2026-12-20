"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CreateOutingForm } from "@/components/dashboard/CreateOutingForm";
import { JoinOutingForm } from "@/components/dashboard/JoinOutingForm";
import { PlanningSteps } from "@/components/dashboard/PlanningSteps";

export default function DashboardPage() {
  const router = useRouter();
  const [title, setTitle] = useState("Team Dinner");
  const [areaLabel, setAreaLabel] = useState("Indiranagar, Bengaluru");
  const [targetSize, setTargetSize] = useState(4);
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const startAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      const response = await fetch("/api/v1/occasions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          areaLabel,
          targetSize,
          startAt,
          originalLabel: title,
          originalStart: startAt,
          approvedContext: true,
          adultConsent: true,
          mode: "FIXTURE",
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error?.message ?? "Failed to create outing.");
        return;
      }
      router.push(`/o/${payload.data?.occasionId ?? payload.occasionId}`);
    } catch {
      setError("Could not create the outing. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRedeem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/v1/invites/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: inviteToken.trim(), adultConsent: true }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error?.message ?? "Failed to redeem invite.");
        return;
      }
      router.push(`/o/${payload.data?.occasionId ?? payload.occasionId}`);
    } catch {
      setError("Could not join the outing. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell max-w-6xl">
      <motion.header
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="border-b border-[var(--line)] pb-8"
      >
        <p className="eyebrow">Your planning desk</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.07em] text-[var(--ink)] sm:text-5xl">
          Make the next group plan easier.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)] sm:text-base">
          Start a new outing or join one that is already in motion. Personal constraints stay with the person who entered them.
        </p>
      </motion.header>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.18fr)_minmax(19rem,.82fr)]">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.04 }}
        >
          <CreateOutingForm
            title={title}
            areaLabel={areaLabel}
            targetSize={targetSize}
            busy={busy}
            onTitleChange={setTitle}
            onAreaChange={setAreaLabel}
            onTargetSizeChange={setTargetSize}
            onSubmit={handleCreate}
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
        >
          <JoinOutingForm
            inviteToken={inviteToken}
            busy={busy}
            onInviteChange={setInviteToken}
            onSubmit={handleRedeem}
          />
          <div className="mt-6">
            <PlanningSteps />
          </div>
        </motion.div>
      </div>
    </main>
  );
}
