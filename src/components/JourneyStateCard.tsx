"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "@/components/ProductIcon";
import { OccasionNav } from "@/components/occasion/OccasionNav";

interface JourneyStateCardProps {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
  back: string;
}

/** Shared shell for secondary occasion screens and their provenance boundary. */
export function JourneyStateCard({
  title,
  eyebrow,
  children,
  back,
}: JourneyStateCardProps) {
  const pathname = usePathname();
  const pathParts = pathname?.split("/").filter(Boolean) ?? [];
  const occasionId = pathParts[1] ?? "";
  const activePath = pathParts[2] ? `/${pathParts[2]}` : "";

  return (
    <main className="app-shell max-w-5xl py-8 sm:py-12">
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={back}
          className="btn-ghost inline-flex w-fit items-center gap-2 px-2 py-2 text-sm"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to outing
        </Link>
        <span className="text-xs font-medium text-[var(--muted)]">Outing workspace</span>
      </div>

      {occasionId && (
        <div className="mt-4">
          <OccasionNav occasionId={occasionId} activePath={activePath} />
        </div>
      )}

      <section className="surface mt-4 overflow-hidden p-6 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-5 border-b border-[var(--line)] pb-6">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.06em] text-[var(--ink)] sm:text-4xl">
              {title}
            </h1>
          </div>
          <span className="status-pill px-3 py-1.5">
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            Private by design
          </span>
        </div>

        <div className="mt-7 text-sm leading-7 text-[var(--muted)]">{children}</div>

        <div className="mt-8 flex items-start gap-3 border-t border-[var(--line)] pt-5 text-xs leading-5 text-[var(--muted)]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--success)]" aria-hidden="true" />
          <p>Illustrative demo evidence is source-labelled and read-only. AllIn never books a table, charges a payment method, or sends an external provider write.</p>
        </div>
      </section>
    </main>
  );
}
