import Link from "next/link";

export function JourneyStateCard({ title, eyebrow, children, back }: { title: string; eyebrow: string; children: React.ReactNode; back: string }) {
  return <main className="mx-auto max-w-3xl px-6 py-12"><Link href={back} className="text-sm text-amber-600">← Back to outing</Link><section className="mt-8 rounded-3xl border border-black/10 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-zinc-900"><p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-600">{eyebrow}</p><h1 className="mt-3 text-3xl font-bold text-zinc-900 dark:text-white">{title}</h1><div className="mt-6 text-sm leading-7 text-zinc-600 dark:text-zinc-300">{children}</div></section></main>;
}
