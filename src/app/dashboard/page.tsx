import Link from "next/link";
import { ArrowRight, CalendarDots, ShieldCheck, Ticket } from "@/components/ProductIcon";
import { PlanningSteps } from "@/components/dashboard/PlanningSteps";
import { ActiveOutingBanner } from "@/components/dashboard/ActiveOutingBanner";

export default function DashboardPage() {
  return (
    <main className="app-shell max-w-6xl">
      <header className="grid gap-8 border-b border-[var(--line)] pb-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="eyebrow">Your planning desk</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.07em] text-[var(--ink)] sm:text-5xl">
            Start with the people. Finish with one clear plan.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)] sm:text-base">
            Choose the path that matches your role. Private constraints stay with the person who entered them, and every shared decision remains read-only until the group agrees.
          </p>
        </div>
        <div className="hidden border-l border-[var(--line)] pl-6 text-right lg:block">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">Workspace status</p>
          <p className="mt-2 text-sm font-semibold text-[var(--teal)]">Ready for a new plan</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Private inputs · read-only evidence</p>
        </div>
      </header>

      <ActiveOutingBanner />

      <div className="mt-6 grid border-y border-[var(--line)] sm:grid-cols-3" aria-label="Planning principles">
        <div className="border-b border-[var(--line)] py-4 sm:border-b-0 sm:pr-5"><p className="text-xs font-bold text-[var(--teal)]">01</p><p className="mt-1 text-sm font-semibold text-[var(--ink)]">Set the brief</p><p className="mt-1 text-xs text-[var(--muted)]">Place, timing, and group size.</p></div>
        <div className="border-b border-[var(--line)] py-4 sm:border-b-0 sm:border-l sm:px-5"><p className="text-xs font-bold text-[var(--teal)]">02</p><p className="mt-1 text-sm font-semibold text-[var(--ink)]">Invite privately</p><p className="mt-1 text-xs text-[var(--muted)]">One token, no public profile.</p></div>
        <div className="py-4 sm:border-l sm:pl-5"><p className="text-xs font-bold text-[var(--teal)]">03</p><p className="mt-1 text-sm font-semibold text-[var(--ink)]">Review one plan</p><p className="mt-1 text-xs text-[var(--muted)]">Evidence before agreement.</p></div>
      </div>

      <section className="mt-8 grid gap-5 lg:grid-cols-2" aria-label="Choose a planning path">
        <Link href="/new" className="surface-teal hover-lift group p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white">
              <CalendarDots size={24} weight="duotone" aria-hidden="true" />
            </span>
            <ArrowRight size={20} weight="bold" className="text-white/70 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-white" aria-hidden="true" />
          </div>
          <p className="mt-8 text-xs font-semibold text-white/70">For hosts</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-white">Create an outing</h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-white/70">Set the place, time, and group size, then invite people into a consent-aware private workspace.</p>
          <span className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-white">Start a new plan <ArrowRight size={16} weight="bold" aria-hidden="true" /></span>
        </Link>

        <Link href="/join" className="surface hover-lift group p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[color-mix(in_srgb,var(--teal)_11%,var(--surface))] text-[var(--teal)]">
              <Ticket size={24} weight="duotone" aria-hidden="true" />
            </span>
            <ArrowRight size={20} weight="bold" className="text-[var(--muted)] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[var(--teal)]" aria-hidden="true" />
          </div>
          <p className="mt-8 text-xs font-semibold text-[var(--teal)]">For invitees</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-0.05em] text-[var(--ink)]">Join with an invite</h2>
          <p className="mt-3 max-w-md text-sm leading-6 text-[var(--muted)]">Paste the one-time token your host shared. No account is required to add your own private constraints.</p>
          <span className="mt-7 inline-flex items-center gap-2 text-sm font-bold text-[var(--teal)]">Enter an invite <ArrowRight size={16} weight="bold" aria-hidden="true" /></span>
        </Link>
      </section>

      <section className="mt-6 grid gap-5 lg:grid-cols-[1.08fr_.92fr] lg:items-start">
        <div className="surface-muted p-6 sm:p-8">
          <div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"><ShieldCheck size={18} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" />A private planning loop</div>
          <p className="mt-3 max-w-xl text-sm leading-7 text-[var(--muted)]">AllIn keeps sensitive inputs on the member side of the workspace and surfaces only the evidence and plan details the group needs to make a decision.</p>
          <Link href="/integrations" className="btn-secondary mt-6 w-fit px-4 py-3 text-sm">Review the evidence connection <ArrowRight size={16} weight="bold" aria-hidden="true" /></Link>
        </div>
        <PlanningSteps />
      </section>
    </main>
  );
}
