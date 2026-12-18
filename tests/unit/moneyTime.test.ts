import { describe, it, expect } from "vitest";
import {
  assertMoneyPaise,
  formatPaiseToInr,
  parseRupeesToPaise,
} from "@/shared/money";
import {
  isSameIstDate,
  parseOffsetInstant,
  toIstDisplay,
  toUtcEpochMinutes,
} from "@/shared/time";
import { getModeBanner } from "@/shared/mode";

describe("MoneyPaise Helpers (Slice 00.3)", () => {
  it("parses exact decimal INR strings to integer paise without float drift", () => {
    expect(parseRupeesToPaise("0")).toBe(0);
    expect(parseRupeesToPaise("239")).toBe(23900);
    expect(parseRupeesToPaise("239.5")).toBe(23950);
    expect(parseRupeesToPaise("19.99")).toBe(1999);
    expect(parseRupeesToPaise("10000.00")).toBe(1_000_000);
  });

  it("rejects negative, >2 decimal, non-numeric, or >10000 INR strings", () => {
    expect(() => parseRupeesToPaise("-10")).toThrow();
    expect(() => parseRupeesToPaise("10.123")).toThrow();
    expect(() => parseRupeesToPaise("12abc")).toThrow();
    expect(() => parseRupeesToPaise("")).toThrow();
    expect(() => parseRupeesToPaise("10000.01")).toThrow();
  });

  it("validates bounded integer paise and formats INR cleanly", () => {
    expect(assertMoneyPaise(23900)).toBe(23900);
    expect(() => assertMoneyPaise(239.5)).toThrow();
    expect(() => assertMoneyPaise(-1)).toThrow();
    expect(() => assertMoneyPaise(1_000_001)).toThrow();

    expect(formatPaiseToInr(23900)).toBe("₹239");
    expect(formatPaiseToInr(23950)).toBe("₹239.50");
  });
});

describe("UTC/IST Time Helpers (Slice 00.3)", () => {
  it("parses ISO timestamps with explicit offsets and rejects offsetless/invalid dates", () => {
    const d1 = parseOffsetInstant("2026-12-19T07:00:00Z");
    const d2 = parseOffsetInstant("2026-12-19T12:30:00+05:30");

    expect(d1.toISOString()).toBe("2026-12-19T07:00:00.000Z");
    expect(d2.toISOString()).toBe("2026-12-19T07:00:00.000Z");

    expect(() => parseOffsetInstant("2026-12-19T12:30:00")).toThrow();
    expect(() => parseOffsetInstant("2026-02-30T10:00:00Z")).toThrow();
    expect(() => parseOffsetInstant("not-a-date")).toThrow();
  });

  it("computes UTC epoch minutes, IST calendar day match, and IST display", () => {
    const utcMorning = parseOffsetInstant("2026-12-19T07:00:00Z");
    const istLateNight = parseOffsetInstant("2026-12-19T18:00:00Z"); // 23:30 IST same day
    const istNextDay = parseOffsetInstant("2026-12-19T19:00:00Z"); // 00:30 IST next day

    expect(toUtcEpochMinutes(utcMorning)).toBe(
      Math.floor(utcMorning.getTime() / 60_000),
    );
    expect(isSameIstDate(utcMorning, istLateNight)).toBe(true);
    expect(isSameIstDate(utcMorning, istNextDay)).toBe(false);

    const formatted = toIstDisplay(utcMorning);
    expect(formatted).toContain("19");
    expect(formatted).toMatch(/12:30\s*PM/i);
  });
});

describe("Mode Banner Copy (Slice 00.3)", () => {
  it("returns persistent mode banner copy per doc20", () => {
    expect(getModeBanner("FIXTURE")).toContain("Illustrative demo data");
    expect(getModeBanner("STAGING")).toContain("Authorised test discovery");
    expect(getModeBanner("LIVE")).toContain("Live discovery only");
  });
});
