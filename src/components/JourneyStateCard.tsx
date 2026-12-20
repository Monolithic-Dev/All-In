import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";
import { ModeBanner } from "@/components/ModeBanner";

interface JourneyStateCardProps {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
  back: string;
  mode?: "FIXTURE" | "LIVE_READ_ONLY";
}

/** Shared shell for secondary occasion screens and their provenance boundary. */
export function JourneyStateCard({
  title,
  eyebrow,
  children,
  back,
  mode = "FIXTURE",
}: JourneyStateCardProps) {
  return (
    <main className="app-shell max-w-4xl py-10 sm:py-14">
      <ModeBanner mode={mode} />
      <Link
        href={back}
        className="btn-ghost mt-6 inline-flex w-fit items-center gap-2 px-3 py-2 text-sm"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to outing
      </Link>

      <section className="surface mt-5 overflow-hidden p-6 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-5 border-b border-[var(--line)] pb-6">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.06em] text-[var(--ink)] sm:text-4xl">
              {title}
            </h1>
          </div>
          <span className="status-pill px-3 py-1.5">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Private workspace
          </span>
        </div>

        <div className="mt-7 text-sm leading-7 text-[var(--muted)]">{children}</div>

        <p className="mt-8 border-t border-[var(--line)] pt-5 text-xs leading-5 text-[var(--muted)]">
          AllIn is read-only in fixture mode. It never books a table, charges a
          payment method, or sends an external provider write.
        </p>
      </section>
    </main>
  );
}
