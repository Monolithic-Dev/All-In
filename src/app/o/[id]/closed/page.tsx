import Link from "next/link";
import { ArrowRight } from "@/components/ProductIcon";
import { JourneyStateCard } from "@/components/JourneyStateCard";

export default async function ClosedPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <JourneyStateCard title="This outing is closed" eyebrow="Closed · No further changes" back={`/o/${id}`}>
      <p>The planning session has ended or expired. Private session data is no longer available for new edits.</p>
      <p className="mt-4">Start a new outing if the group still wants to plan. Fresh consent and constraints keep the next decision clean.</p>
      <Link href="/new" className="btn-primary mt-7 w-fit px-4 py-3">Start a new outing <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
    </JourneyStateCard>
  );
}
