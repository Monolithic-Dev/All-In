/**
 * @file Server environment configuration and fail-closed startup validation.
 * Usage: Import `getEnv()` in server-only modules (DB client, crypto, auth) to
 * access validated secrets, origin, timezone, and runtime safety flags.
 */
import { z } from "zod";

const hex32ByteSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{64}$/, "Must be a 64-character hex string (32 bytes)");

const booleanFlagSchema = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const originSchema = z.string().superRefine((value, ctx) => {
  if (value === "*") {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "APP_ORIGIN must be an exact origin, never '*'",
    });
    return;
  }
  try {
    const parsed = new URL(value);
    const isHttp = parsed.protocol === "http:" || parsed.protocol === "https:";
    if (!isHttp || parsed.origin !== value) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "APP_ORIGIN must be an exact http(s) origin without path or query",
      });
    }
  } catch {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "APP_ORIGIN must be a valid URL origin",
    });
  }
});

const rawEnvSchema = z
  .object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    APP_MODE: z.enum(["FIXTURE", "STAGING", "LIVE"]).default("FIXTURE"),
    APP_ORIGIN: originSchema.optional(),
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    TEST_DATABASE_URL: z.string().optional(),
    APP_ENCRYPTION_KEY: hex32ByteSchema,
    APP_HMAC_KEY: hex32ByteSchema,
    ALLIN_CSRF_KEY: hex32ByteSchema,
    APP_KEY_ID: z.string().min(1).default("local-v1"),
    ALLOW_PROVIDER_READ: booleanFlagSchema,
    ENABLE_FIXTURE_DEMO_CONTROLS: booleanFlagSchema,
    APP_TZ: z.literal("Asia/Kolkata").default("Asia/Kolkata"),
  })
  .superRefine((data, ctx) => {
    const uniqueKeys = new Set([
      data.APP_ENCRYPTION_KEY.toLowerCase(),
      data.APP_HMAC_KEY.toLowerCase(),
      data.ALLIN_CSRF_KEY.toLowerCase(),
    ]);
    if (uniqueKeys.size !== 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ALLIN_CSRF_KEY"],
        message:
          "APP_ENCRYPTION_KEY, APP_HMAC_KEY, and ALLIN_CSRF_KEY must be distinct keys",
      });
    }

    if (
      (data.APP_MODE === "LIVE" || data.APP_MODE === "STAGING") &&
      !data.ALLOW_PROVIDER_READ
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["APP_MODE"],
        message: "APP_MODE LIVE/STAGING requires ALLOW_PROVIDER_READ=true",
      });
    }

    if (
      data.ENABLE_FIXTURE_DEMO_CONTROLS &&
      (data.NODE_ENV === "production" || data.APP_MODE !== "FIXTURE")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["ENABLE_FIXTURE_DEMO_CONTROLS"],
        message:
          "ENABLE_FIXTURE_DEMO_CONTROLS may only be enabled in non-production FIXTURE mode",
      });
    }

    if (data.NODE_ENV === "production" && !data.APP_ORIGIN) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["APP_ORIGIN"],
        message: "APP_ORIGIN is required in production",
      });
    }
  })
  .transform((data) => ({
    ...data,
    APP_ORIGIN: data.APP_ORIGIN ?? "http://localhost:3000",
  }));

export type Env = z.infer<typeof rawEnvSchema>;

let cachedEnv: Env | null = null;

/**
 * Validates and caches server environment variables on first access.
 * Fails closed if required secrets are missing, reused across encryption/HMAC/CSRF,
 * or if provider/demo flags violate runtime safety rules.
 */
export function getEnv(): Env {
  if (cachedEnv) {
    return cachedEnv;
  }
  const parsed = rawEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${issues}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Clears the cached environment configuration object.
 * Used exclusively by test suites to verify distinct environment edge cases
 * across test runs without process restarts.
 */
export function resetEnvCache(): void {
  cachedEnv = null;
}
