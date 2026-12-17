import { z } from "zod";

const hex32ByteSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{64}$/, "Must be a 64-character hex string (32 bytes)");

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  APP_MODE: z.enum(["FIXTURE", "STAGING", "LIVE"]).default("FIXTURE"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  TEST_DATABASE_URL: z.string().optional(),
  APP_ENCRYPTION_KEY: hex32ByteSchema,
  APP_HMAC_KEY: hex32ByteSchema,
  APP_KEY_ID: z.string().min(1).default("local-v1"),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (cachedEnv) {
    return cachedEnv;
  }
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${issues}`);
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetEnvCache(): void {
  cachedEnv = null;
}
