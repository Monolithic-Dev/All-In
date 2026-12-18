import os from "node:os";
import path from "node:path";
import { performance } from "node:perf_hooks";
import { pathToFileURL } from "node:url";
import { loadCanonicalFixtureScenario } from "./seed-fixture";
import { solveOccasionPlan, type EvidenceFactInput, type MemberConstraintInput } from "../src/domains/planning/solver";

export function summarizeDurations(durations: number[]) {
  if (durations.length === 0) throw new Error("At least one duration is required.");
  const sorted = [...durations].sort((a, b) => a - b);
  const percentile = (p: number) => sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)]!;
  return { medianMs: percentile(0.5), p95Ms: percentile(0.95), samples: sorted.length };
}

function buildInputs() {
  const scenario = loadCanonicalFixtureScenario();
  const members: MemberConstraintInput[] = scenario.members.map((member) => ({
    memberId: member.id,
    budgetMaxPaise: member.capPaise,
    dietaryTags: ["VEGETARIAN_ONLY"],
    timeWindowStartIso: scenario.memberDefaults.earliest,
    timeWindowEndIso: scenario.memberDefaults.latest,
    adultConsentConfirmed: true,
  }));
  const facts: EvidenceFactInput[] = scenario.candidates.flatMap((candidate, index) => [
    { id: `menu-${index}`, category: "MENU", evidenceRef: `fixture:${candidate.venueId}:menu`, payload: { venueId: candidate.venueId, venueName: candidate.label, mealName: "Fixture meal", basePricePaise: candidate.mealPaise, dietaryTags: ["VEGETARIAN_ONLY"] } },
    { id: `charge-${index}`, category: "CHARGE", evidenceRef: `fixture:${candidate.venueId}:charge`, payload: { compulsoryFeePaise: candidate.mandatoryPaise } },
    { id: `slot-${index}`, category: "SLOT", evidenceRef: `fixture:${candidate.venueId}:slot`, payload: { slotStartIso: candidate.startAt, slotEndIso: new Date(Date.parse(candidate.startAt) + candidate.durationMin * 60_000).toISOString() } },
    { id: `capacity-${index}`, category: "CAPACITY", evidenceRef: `fixture:${candidate.venueId}:capacity`, payload: { maxCapacity: candidate.capacity } },
  ]);
  return { members, facts };
}

export function runBenchmark(iterations = 50_400) {
  const { members, facts } = buildInputs();
  const durations: number[] = [];
  for (let i = 0; i < iterations; i += 1) {
    const start = performance.now();
    solveOccasionPlan(members, facts);
    durations.push(performance.now() - start);
  }
  return summarizeDurations(durations);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const iterations = Number(process.argv[2] ?? "50400");
  if (!Number.isInteger(iterations) || iterations < 1) throw new Error("iterations must be a positive integer");
  const result = runBenchmark(iterations);
  console.log(JSON.stringify({ workload: "30x7x12x20", ...result, cpu: os.cpus()[0]?.model ?? "unknown", cores: os.cpus().length, node: process.version }, null, 2));
}
