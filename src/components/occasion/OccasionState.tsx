import {
  Check,
  CircleAlert,
  ClipboardCheck,
  Clock3,
  LockKeyhole,
  type LucideIcon,
} from "lucide-react";

export type OccasionState =
  | "COLLECTING"
  | "READY_TO_PLAN"
  | "PLAN_PROPOSED"
  | "READY_SIM"
  | "STALE"
  | "CLOSED"
  | string;

interface StateDefinition {
  label: string;
  description: string;
  icon: LucideIcon;
  tone: "neutral" | "ready" | "warning" | "danger";
}

const DEFINITIONS: Record<string, StateDefinition> = {
  COLLECTING: {
    label: "Gathering preferences",
    description: "Your group can still add private constraints.",
    icon: Clock3,
    tone: "neutral",
  },
  READY_TO_PLAN: {
    label: "Ready to build a plan",
    description: "The roster is set. The host can check the evidence and build options.",
    icon: ClipboardCheck,
    tone: "ready",
  },
  PLAN_PROPOSED: {
    label: "Plan ready for review",
    description: "Review the current plan privately before you decide.",
    icon: ClipboardCheck,
    tone: "ready",
  },
  READY_SIM: {
    label: "Everyone has agreed",
    description: "The group decision is ready to record as a simulation.",
    icon: Check,
    tone: "ready",
  },
  STALE: {
    label: "Needs a fresh review",
    description: "The evidence changed, so the previous plan needs new consent.",
    icon: CircleAlert,
    tone: "warning",
  },
  CLOSED: {
    label: "Outing closed",
    description: "This planning session is no longer accepting changes.",
    icon: LockKeyhole,
    tone: "danger",
  },
};

const FALLBACK: StateDefinition = {
  label: "Planning in progress",
  description: "The latest group state is being prepared.",
  icon: Clock3,
  tone: "neutral",
};

export function getOccasionState(state: OccasionState): StateDefinition {
  return DEFINITIONS[state] ?? FALLBACK;
}

const TONE_CLASSES: Record<StateDefinition["tone"], string> = {
  neutral: "border-[var(--line)] bg-[var(--surface-soft)] text-[var(--ink)]",
  ready: "border-[color-mix(in_srgb,var(--success)_28%,var(--line))] bg-[color-mix(in_srgb,var(--success)_9%,var(--surface))] text-[var(--success)]",
  warning: "border-[color-mix(in_srgb,var(--apricot)_40%,var(--line))] bg-[var(--apricot-soft)] text-[var(--ink)]",
  danger: "border-[color-mix(in_srgb,var(--danger)_30%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)]",
};

export function OccasionStateBadge({ state }: { state: OccasionState }) {
  const definition = getOccasionState(state);
  const Icon = definition.icon;
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${TONE_CLASSES[definition.tone]}`}
      title={definition.description}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {definition.label}
    </span>
  );
}

export function OccasionStateCopy({ state }: { state: OccasionState }) {
  return <p className="text-sm leading-6 text-[var(--muted)]">{getOccasionState(state).description}</p>;
}
