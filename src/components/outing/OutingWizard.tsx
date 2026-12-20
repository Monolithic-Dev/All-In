"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDots, Check, MapPinLine, UsersThree } from "@phosphor-icons/react";

export interface OutingWizardValues {
  title: string;
  areaLabel: string;
  targetSize: number;
  startAt: string;
  adultConsent: boolean;
  approvedContext: boolean;
}

interface OutingWizardProps extends OutingWizardValues {
  busy: boolean;
  error: string | null;
  onChange: <Key extends keyof OutingWizardValues>(key: Key, value: OutingWizardValues[Key]) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

function formatPreview(value: string) {
  if (!value) return "Choose a date and time";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Choose a date and time";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export function OutingWizard({
  title,
  areaLabel,
  targetSize,
  startAt,
  adultConsent,
  approvedContext,
  busy,
  error,
  onChange,
  onSubmit,
}: OutingWizardProps) {
  const [step, setStep] = useState<1 | 2>(1);

  function continueToConsent() {
    if (!title.trim() || !areaLabel.trim() || !startAt || targetSize < 2 || targetSize > 12) return;
    setStep(2);
  }

  return (
    <form onSubmit={onSubmit} className="surface p-6 sm:p-9">
      <div className="flex items-start justify-between gap-5 border-b border-[var(--line)] pb-6">
        <div>
          <p className="text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">Set up the outing</p>
          <p className="mt-1 text-sm text-[var(--muted)]">A few details now. The group can refine the plan later.</p>
        </div>
        <span className="font-mono text-[11px] font-semibold text-[var(--teal)]">0{step} / 02</span>
      </div>

      <div className="mt-5 flex items-center gap-2" aria-label={`Step ${step} of 2`}>
        {[1, 2].map((item) => (
          <span key={item} className={`h-1 flex-1 rounded-full ${item <= step ? "bg-[var(--teal)]" : "bg-[var(--surface-soft)]"}`} />
        ))}
      </div>

      {error && <p role="alert" className="mt-5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}

      {step === 1 ? (
        <>
          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)] sm:col-span-2">
              Outing name
              <span className="text-xs font-normal text-[var(--muted)]">Give the group a shared starting point.</span>
              <input required value={title} onChange={(event) => onChange("title", event.target.value)} className="field-control px-4 py-3 text-sm" autoComplete="off" />
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)] sm:col-span-2">
              Area
              <span className="text-xs font-normal text-[var(--muted)]">Where should the group meet?</span>
              <span className="relative"><MapPinLine size={17} weight="duotone" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input required value={areaLabel} onChange={(event) => onChange("areaLabel", event.target.value)} className="field-control py-3 pl-9 pr-4 text-sm" autoComplete="address-level2" /></span>
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">
              Date and time
              <span className="text-xs font-normal text-[var(--muted)]">Your local time; the workspace stores an exact instant.</span>
              <span className="relative"><CalendarDots size={17} weight="duotone" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input required type="datetime-local" value={startAt} onChange={(event) => onChange("startAt", event.target.value)} className="field-control py-3 pl-9 pr-3 text-sm" /></span>
            </label>
            <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">
              Group size
              <span className="text-xs font-normal text-[var(--muted)]">Include yourself (2–12 people).</span>
              <span className="relative"><UsersThree size={17} weight="duotone" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input required type="number" min={2} max={12} value={targetSize} onChange={(event) => onChange("targetSize", Number(event.target.value))} className="field-control py-3 pl-9 pr-3 text-sm" /></span>
            </label>
          </div>
          <button type="button" onClick={continueToConsent} className="btn-primary mt-8 w-full px-4 py-3.5">Continue to consent <ArrowRight size={17} weight="bold" aria-hidden="true" /></button>
        </>
      ) : (
        <>
          <div className="mt-7 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
            <p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--teal)]">Your outing</p>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2"><p className="font-semibold text-[var(--ink)]">{title || "Untitled outing"}<span className="mt-1 block text-xs font-normal text-[var(--muted)]">{areaLabel || "Area not set"}</span></p><p className="text-sm font-semibold text-[var(--ink)] sm:text-right">{formatPreview(startAt)}<span className="mt-1 block text-xs font-normal text-[var(--muted)] sm:text-right">{targetSize} people</span></p></div>
          </div>
          <div className="mt-7 space-y-3">
            <p className="text-sm font-semibold text-[var(--ink)]">Before you continue</p>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--line)] p-4 transition-colors hover:border-[var(--teal)]"><input type="checkbox" checked={adultConsent} onChange={(event) => onChange("adultConsent", event.target.checked)} className="mt-1 h-4 w-4 accent-[var(--teal)]" /><span className="text-sm leading-6 text-[var(--muted)]"><span className="font-semibold text-[var(--ink)]">Everyone joining will be an adult.</span><br />I understand this workspace is for planning only, not a reservation or payment.</span></label>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--line)] p-4 transition-colors hover:border-[var(--teal)]"><input type="checkbox" checked={approvedContext} onChange={(event) => onChange("approvedContext", event.target.checked)} className="mt-1 h-4 w-4 accent-[var(--teal)]" /><span className="text-sm leading-6 text-[var(--muted)]"><span className="font-semibold text-[var(--ink)]">I have permission to coordinate this outing.</span><br />Private constraints remain visible only to the person who entered them.</span></label>
          </div>
          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between"><button type="button" onClick={() => setStep(1)} className="btn-ghost px-3 py-3"><ArrowLeft size={17} weight="bold" aria-hidden="true" />Back to details</button><button type="submit" disabled={busy || !adultConsent || !approvedContext} className="btn-primary px-4 py-3.5 disabled:opacity-50">{busy ? "Creating…" : "Create private outing"}<ArrowRight size={17} weight="bold" aria-hidden="true" /></button></div>
          <p className="mt-5 flex items-start gap-2 border-t border-[var(--line)] pt-4 text-[11px] leading-5 text-[var(--muted)]"><Check size={16} weight="bold" className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden="true" />No booking, payment, or external provider write is made from this workspace.</p>
        </>
      )}
    </form>
  );
}
