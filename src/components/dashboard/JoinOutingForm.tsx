"use client";

import type { FormEvent } from "react";
import { ArrowRight, Ticket } from "lucide-react";

interface JoinOutingFormProps {
  inviteToken: string;
  busy: boolean;
  onInviteChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

export function JoinOutingForm({
  inviteToken,
  busy,
  onInviteChange,
  onSubmit,
}: JoinOutingFormProps) {
  return (
    <form onSubmit={onSubmit} className="surface p-6 sm:p-8">
      <div className="flex items-start gap-3 border-b border-[var(--line)] pb-5">
        <Ticket className="mt-0.5 h-5 w-5 text-[var(--teal)]" aria-hidden="true" />
        <div>
          <p className="text-base font-semibold text-[var(--ink)]">Join an outing</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Paste the one-time invite from your host.</p>
        </div>
      </div>

      <label className="mt-6 flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">
        Invite token
        <input
          type="text"
          required
          value={inviteToken}
          onChange={(event) => onInviteChange(event.target.value)}
          placeholder="Paste invite token"
          className="field-control px-3.5 py-3 text-sm"
        />
      </label>

      <button type="submit" disabled={busy} className="btn-secondary mt-6 w-full px-4 py-3.5">
        {busy ? "Joining..." : "Join privately"}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>
    </form>
  );
}
