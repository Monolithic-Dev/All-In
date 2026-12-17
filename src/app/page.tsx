export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-24 text-center">
      <span className="mb-4 inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium tracking-wide text-amber-300">
        AllIn 2.0 · Fixture Mode
      </span>
      <h1 className="text-4xl font-semibold tracking-tight text-stone-50 sm:text-6xl">
        Group plans everyone can actually say yes to.
      </h1>
      <p className="mt-6 max-w-2xl text-base leading-relaxed text-stone-400 sm:text-lg">
        Privacy-preserving individual constraints, deterministic evidence-backed
        planning, and unanimous version-bound consent.
      </p>
    </main>
  );
}
