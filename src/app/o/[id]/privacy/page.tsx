/**
 * Privacy boundary explanation and self-service withdraw/close page.
 */
import { JourneyStateCard } from "@/components/JourneyStateCard";
import { PrivacyControls } from "@/components/PrivacyControls";

export default async function PrivacyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <JourneyStateCard title="Your privacy boundary" eyebrow="Privacy · Data boundary" back={`/o/${id}`}>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="surface-muted p-5"><p className="text-sm font-semibold text-[var(--ink)]">Private by default</p><p className="mt-2 text-sm leading-6 text-[var(--muted)]">Budgets, dietary constraints, travel bounds, and personal meal assignments stay encrypted per member.</p></div>
        <div className="surface-muted p-5"><p className="text-sm font-semibold text-[var(--ink)]">Shared selectively</p><p className="mt-2 text-sm leading-6 text-[var(--muted)]">The group sees outing metadata and redacted plan summaries, not another member’s inputs.</p></div>
        <div className="surface-muted p-5"><p className="text-sm font-semibold text-[var(--ink)]">Expires automatically</p><p className="mt-2 text-sm leading-6 text-[var(--muted)]">Occasions and encrypted inputs expire within 24 hours, with provider access strictly read-only.</p></div>
      </div>
      <p className="mt-6 text-sm leading-7 text-[var(--muted)]">Small-group caveat: in a 2–4 person group, peers can still infer high-level preferences from timing or whether a proposal was declined.</p>
      <PrivacyControls occasionId={id} />
    </JourneyStateCard>
  );
}
