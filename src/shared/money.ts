/**
 * @file Safe integer-paise INR parsing, validation, and display formatting helpers.
 * Usage: Import `parseRupeesToPaise`, `assertMoneyPaise`, and `formatPaiseToInr` in UI
 * budget forms, API validators, and the deterministic solver to avoid float rounding bugs.
 */
export const MAX_MEMBER_BUDGET_PAISE = 1_000_000;

/**
 * Parses a decimal INR string into bounded integer paise without floating-point math.
 * Accepts non-negative strings with up to 2 decimal places (e.g. "239", "19.99")
 * and rejects negative, malformed, or out-of-range amounts.
 */
export function parseRupeesToPaise(
  raw: string,
  maxPaise: number = MAX_MEMBER_BUDGET_PAISE,
): number {
  const trimmed = raw.trim();
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(trimmed);
  if (!match) {
    throw new Error("Invalid INR amount format.");
  }

  const rupees = Number(match[1]);
  const paisePart = Number((match[2] ?? "").padEnd(2, "0"));
  const total = rupees * 100 + paisePart;

  return assertMoneyPaise(total, maxPaise);
}

/**
 * Validates that a numeric value is a safe non-negative integer within bounds.
 * Ensures all internal monetary calculations operate strictly in integer paise
 * rather than floating-point rupees.
 */
export function assertMoneyPaise(
  value: unknown,
  maxPaise: number = MAX_MEMBER_BUDGET_PAISE,
): number {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > maxPaise
  ) {
    throw new Error(`MoneyPaise must be an integer within 0..${maxPaise}.`);
  }
  return value;
}

/**
 * Formats integer paise into a human-readable INR display string.
 * Omits decimals for whole-rupee amounts (e.g. ₹239) and displays two decimals
 * when fractional paise exist (e.g. ₹239.50).
 */
export function formatPaiseToInr(paise: number): string {
  const valid = assertMoneyPaise(paise, 5_000_000);
  const whole = Math.floor(valid / 100);
  const remainder = valid % 100;
  if (remainder === 0) {
    return `₹${whole}`;
  }
  return `₹${whole}.${String(remainder).padStart(2, "0")}`;
}
