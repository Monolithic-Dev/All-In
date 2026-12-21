import { Check, LockKey, PaperPlaneTilt } from "@/components/ProductIcon";

const STEPS = [
  ["01", "Set the scene", "Name the outing and the area."],
  ["02", "Invite the table", "Everyone joins with a one-time token."],
  ["03", "Find the shared yes", "Compare one revision without exposing private math."],
] as const;

export function PlanningSteps() {
  return (
    <aside className="space-y-6">
      <section className="surface-muted p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
          <LockKey size={17} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" />
          A shared plan, kept private
        </div>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Everyone contributes privately. The group only sees the plan that is ready to review.
        </p>
        <div className="mt-5 space-y-4 border-t border-[var(--line)] pt-5">
          <div className="flex gap-3">
            <LockKey size={17} weight="duotone" className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden="true" />
            <p className="text-xs leading-5 text-[var(--muted)]"><span className="font-semibold text-[var(--ink)]">Private by default.</span> Budgets and preferences never become group statistics.</p>
          </div>
          <div className="flex gap-3">
            <PaperPlaneTilt size={17} weight="duotone" className="mt-0.5 shrink-0 text-[var(--teal)]" aria-hidden="true" />
            <p className="text-xs leading-5 text-[var(--muted)]"><span className="font-semibold text-[var(--ink)]">One invite.</span> Share a single token when the basics are ready.</p>
          </div>
        </div>
      </section>

      <section className="surface p-6">
        <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-[var(--ink)]">
          <Check size={17} weight="bold" className="text-[var(--success)]" aria-hidden="true" />
          How it comes together
        </div>
        <div className="space-y-5">
          {STEPS.map(([step, title, detail]) => (
            <div key={step} className="flex gap-3">
              <span className="font-mono text-[11px] font-semibold text-[var(--teal)]">{step}</span>
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">{title}</p>
                <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
