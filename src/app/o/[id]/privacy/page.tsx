/**
 * @file Privacy boundary explanation and self-service withdraw/close page (`/o/[id]/privacy`).
 * Usage: Explains private encrypted fields, small-group inference caveats, 24h expiry,
 * and embeds `PrivacyControls` for withdraw/close/logout actions.
 */
import { JourneyStateCard } from "@/components/JourneyStateCard";
import { PrivacyControls } from "@/components/PrivacyControls";

/**
 * Renders the privacy notice and role-aware session controls for an occasion.
 * Clarifies what stays private, small-group timing caveats, and automatic TTL expiry.
 */
export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <JourneyStateCard
      title="Your privacy boundary"
      eyebrow="Privacy · Fixture mode"
      back={`/o/${id}`}
    >
      <p>
        Budgets, dietary constraints, travel bounds, and personal meal
        assignments are AES-256-GCM encrypted per member. Other members and the
        host see only the shared outing metadata and redacted plan summary.
      </p>
      <p className="mt-4">
        Small-group caveat: in a 2–4 person group, peers can still infer high-level
        preferences from timing or whether a proposal was declined.
      </p>
      <p className="mt-4">
        Automatic expiry: every occasion and all encrypted inputs expire within
        at most 24 hours (`min(created + 24h, start + 2h)`), and provider access
        is strictly read-only with zero real bookings or payments.
      </p>
      <PrivacyControls occasionId={id} />
    </JourneyStateCard>
  );
}
