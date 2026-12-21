/** Zero-login outing creation with an explicit two-step consent flow. */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { LockKey, UsersThree } from "@phosphor-icons/react";
import { OutingWizard, type OutingWizardValues } from "@/components/outing/OutingWizard";

function defaultStartAt() {
  // Keep the fixture demo immediately runnable while leaving the date/time
  // control explicit for hosts who want a different planning window.
  const date = new Date(Date.now() + 2 * 60 * 60 * 1000);
  date.setSeconds(0, 0);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function NewOccasionPage() {
  const router = useRouter();
  const [values, setValues] = useState<OutingWizardValues>({
    title: "Team Dinner",
    areaLabel: "Indiranagar, Bengaluru",
    targetSize: 4,
    startAt: defaultStartAt(),
    adultConsent: false,
    approvedContext: false,
  });
  const [error, setError] = useState<string | null>(null);
  const [activeOutingHref, setActiveOutingHref] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function updateValue<Key extends keyof OutingWizardValues>(key: Key, value: OutingWizardValues[Key]) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const start = new Date(values.startAt);
      if (Number.isNaN(start.getTime())) throw new Error("Choose a valid date and time.");
      const startAt = start.toISOString();
      const response = await fetch("/api/v1/occasions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: values.title,
          areaLabel: values.areaLabel,
          targetSize: values.targetSize,
          startAt,
          originalLabel: values.title,
          originalStart: startAt,
          approvedContext: values.approvedContext,
          adultConsent: values.adultConsent,
          mode: "FIXTURE",
        }),
      });
      const body = await response.json();
      if (!response.ok) {
        const message = body.error?.message ?? "Could not create outing.";
        if (response.status === 409 && /active session/i.test(message)) {
          setActiveOutingHref(body.error?.details?.occasionId ? `/o/${body.error.details.occasionId}` : "/dashboard");
        } else {
          setActiveOutingHref(null);
        }
        throw new Error(message);
      }
      setActiveOutingHref(null);
      router.push(`/o/${body.data?.occasionId ?? body.occasionId}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not create outing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell grid min-w-0 items-center gap-12 lg:grid-cols-[minmax(0,.88fr)_minmax(0,1.12fr)] lg:gap-20">
      <motion.section className="min-w-0" initial={{ x: -14 }} animate={{ x: 0 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}>
        <p className="eyebrow">New private outing</p>
        <h1 className="mt-5 max-w-lg text-[clamp(3rem,7vw,5.4rem)] font-semibold leading-[0.95] tracking-[-0.08em] text-[var(--ink)]">Start with the table, not the negotiation.</h1>
        <p className="mt-6 max-w-md text-base leading-8 text-[var(--muted)]">Set the shared brief, invite your group, and let each person bring their own constraints without putting private numbers on display.</p>
        <div className="mt-9 space-y-4 text-sm text-[var(--muted)]">
          <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--apricot-soft)] text-[var(--teal)]"><LockKey size={17} weight="duotone" aria-hidden="true" /></span><span><strong className="font-semibold text-[var(--ink)]">Private inputs stay private</strong><br /><span className="text-xs">Your budget never becomes a group statistic.</span></span></div>
          <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--teal)_10%,var(--surface))] text-[var(--teal)]"><UsersThree size={17} weight="duotone" aria-hidden="true" /></span><span><strong className="font-semibold text-[var(--ink)]">Invitees can join without an account</strong><br /><span className="text-xs">The invite is enough to enter the workspace.</span></span></div>
        </div>
      </motion.section>

      <motion.div className="min-w-0" initial={{ y: 16 }} animate={{ y: 0 }} transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}>
        <OutingWizard {...values} busy={busy} error={error} onChange={updateValue} onSubmit={submit} />
        {activeOutingHref && (
          <div className="mt-4 flex items-center justify-between gap-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-sm">
            <span className="text-[var(--muted)]">Resume or close your existing outing first.</span>
            <Link href={activeOutingHref} className="shrink-0 font-semibold text-[var(--teal)] hover:underline">
              Open active outing →
            </Link>
          </div>
        )}
      </motion.div>
    </main>
  );
}
