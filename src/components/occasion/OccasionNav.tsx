import Link from "next/link";
import { Compass, FileCheck2, LockKeyhole, Scale, Settings2 } from "@/components/ProductIcon";

const LINKS = [
  { suffix: "", label: "Overview", icon: Scale },
  { suffix: "/me", label: "My constraints", icon: LockKeyhole },
  { suffix: "/discover", label: "Discover", icon: Compass },
  { suffix: "/evidence", label: "Evidence", icon: FileCheck2 },
  { suffix: "/privacy", label: "Privacy", icon: Settings2 },
] as const;

export function OccasionNav({ occasionId, activePath = "" }: { occasionId: string; activePath?: string }) {
  return (
    <nav aria-label="Outing workspace" className="surface-muted flex gap-1 overflow-x-auto p-1">
      {LINKS.map(({ suffix, label, icon: Icon }) => {
        const href = `/o/${occasionId}${suffix}`;
        const active = activePath === suffix;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-md px-3 text-xs font-semibold transition-colors ${
              active
                ? "bg-[var(--surface)] text-[var(--teal)] shadow-sm"
                : "text-[var(--muted)] hover:bg-[color-mix(in_srgb,var(--surface)_65%,transparent)] hover:text-[var(--ink)]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
