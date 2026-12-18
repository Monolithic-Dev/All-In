/**
 * @file Strict offset-ISO timestamp parsing, UTC epoch minutes, and IST display helpers.
 * Usage: Import in API validation, solver time-window checks, and UI timeline cards to
 * enforce explicit timezone offsets, UTC arithmetic, and Asia/Kolkata (IST) display.
 */
const OFFSET_ISO_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

const IST_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const IST_DISPLAY_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/**
 * Parses an ISO-8601 timestamp requiring an explicit UTC or numeric offset.
 * Rejects offsetless strings and impossible calendar dates (e.g. Feb 30) so
 * server scheduling math never relies on ambient host timezone defaults.
 */
export function parseOffsetInstant(iso: string): Date {
  const match = OFFSET_ISO_RE.exec(iso.trim());
  if (!match) {
    throw new Error("Timestamp must be ISO-8601 with explicit timezone offset.");
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  const wallUtc = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (
    wallUtc.getUTCFullYear() !== year ||
    wallUtc.getUTCMonth() + 1 !== month ||
    wallUtc.getUTCDate() !== day ||
    wallUtc.getUTCHours() !== hour ||
    wallUtc.getUTCMinutes() !== minute ||
    wallUtc.getUTCSeconds() !== second
  ) {
    throw new Error("Invalid calendar date or time component.");
  }

  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error("Invalid ISO-8601 instant.");
  }
  return parsed;
}

/**
 * Normalizes a Date or offset ISO string into integer UTC epoch minutes.
 * Provides consistent minute-level arithmetic for solver time-window and
 * outbound/return travel bound comparisons.
 */
export function toUtcEpochMinutes(input: string | Date): number {
  const date = typeof input === "string" ? parseOffsetInstant(input) : input;
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid Date instant.");
  }
  return Math.floor(date.getTime() / 60_000);
}

/**
 * Checks whether two instants fall on the same Asia/Kolkata (IST) calendar day.
 * Enforces the P0 rule that outing slots and return deadlines must not cross
 * midnight in local user time.
 */
export function isSameIstDate(a: string | Date, b: string | Date): boolean {
  const dateA = typeof a === "string" ? parseOffsetInstant(a) : a;
  const dateB = typeof b === "string" ? parseOffsetInstant(b) : b;
  return IST_DATE_FORMATTER.format(dateA) === IST_DATE_FORMATTER.format(dateB);
}

/**
 * Formats an instant as an explicit 12-hour Asia/Kolkata (IST) date and time.
 * Keeps UI timelines unambiguous with explicit date and IST timezone labeling.
 */
export function toIstDisplay(input: string | Date): string {
  const date = typeof input === "string" ? parseOffsetInstant(input) : input;
  if (Number.isNaN(date.getTime())) {
    throw new Error("Invalid Date instant.");
  }
  return `${IST_DISPLAY_FORMATTER.format(date)} IST`;
}
