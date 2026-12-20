"use client";

import type { FormEvent } from "react";
import { ArrowRight, MapPinLine, Plus, UsersThree } from "@phosphor-icons/react";

interface CreateOutingFormProps {
  title: string;
  areaLabel: string;
  targetSize: number;
  busy: boolean;
  onTitleChange: (value: string) => void;
  onAreaChange: (value: string) => void;
  onTargetSizeChange: (value: number) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function CreateOutingForm({
  title,
  areaLabel,
  targetSize,
  busy,
  onTitleChange,
  onAreaChange,
  onTargetSizeChange,
  onSubmit,
}: CreateOutingFormProps) {
  return (
    <form onSubmit={onSubmit} className="surface p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
        <div>
          <div className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]">
            <Plus size={17} weight="bold" className="text-[var(--teal)]" aria-hidden="true" />
            Create an outing
          </div>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Start with the essentials. You can refine the plan with the group.
          </p>
        </div>
        <span className="rounded-md bg-[var(--apricot-soft)] px-2.5 py-1 text-[10px] font-bold text-[var(--ink)]">
          Host
        </span>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">
          Outing name
          <span className="font-normal text-[var(--muted)]">What are you planning?</span>
          <input
            type="text"
            required
            value={title}
            onChange={(event) => onTitleChange(event.target.value)}
            className="field-control px-3.5 py-3 text-sm"
          />
        </label>

        <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">
          Area
          <span className="font-normal text-[var(--muted)]">Where should the group meet?</span>
          <span className="relative">
            <MapPinLine size={17} weight="duotone" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
            <input
              type="text"
              required
              value={areaLabel}
              onChange={(event) => onAreaChange(event.target.value)}
              className="field-control py-3 pl-9 pr-3.5 text-sm"
            />
          </span>
        </label>

        <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">
          Group size
          <span className="font-normal text-[var(--muted)]">Include yourself (2-12)</span>
          <span className="relative">
            <UsersThree size={17} weight="duotone" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" />
            <input
              type="number"
              min={2}
              max={12}
              required
              value={targetSize}
              onChange={(event) => onTargetSizeChange(Number(event.target.value))}
              className="field-control py-3 pl-9 pr-3.5 text-sm"
            />
          </span>
        </label>
      </div>

      <button type="submit" disabled={busy} className="btn-primary mt-7 w-full px-4 py-3.5">
        {busy ? "Creating..." : "Create private outing"}
        <ArrowRight size={17} weight="bold" aria-hidden="true" />
      </button>
      <p className="mt-4 text-center text-[11px] leading-5 text-[var(--muted)]">
        Private inputs remain private. No booking or payment is made here.
      </p>
    </form>
  );
}
