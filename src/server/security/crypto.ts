/**
 * @file Cryptographic hashing, token generation, CSRF derivation, AES-256-GCM, and plan HMAC utilities.
 * Usage: Import in auth, invite/session management, encrypted private-input persistence,
 * and HMAC-verified plan approval flows.
 */
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { getEnv } from "../env";

export interface EncryptedBlob {
  encryptedPayload: Buffer;
  iv: Buffer;
  authTag: Buffer;
  keyId: string;
}

/**
 * Computes a raw 32-byte SHA-256 digest of a token or buffer.
 * Used so raw bearer session and invite secrets are never stored in Postgres.
 */
export function sha256(input: string | Buffer): Buffer {
  return createHash("sha256").update(input).digest();
}

/**
 * Generates a high-entropy 256-bit base64url token paired with its SHA-256 digest.
 * Used to mint session cookies and single-use invite tokens in one step.
 */
export function generateToken(): { raw: string; hash: Buffer } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: sha256(raw) };
}

/**
 * Derives a session-bound HMAC-SHA256 CSRF token using the dedicated ALLIN_CSRF_KEY.
 * Returned on create, redeem, and /me reads and verified on cookie-authenticated mutations
 * without reusing APP_HMAC_KEY.
 */
export function deriveCsrfToken(sessionToken: string): string {
  const env = getEnv();
  const key = Buffer.from(env.ALLIN_CSRF_KEY, "hex");
  return createHmac("sha256", key)
    .update(`csrf:${sessionToken}`)
    .digest("base64url");
}

/**
 * Encrypts a JSON payload using AES-256-GCM bound to per-occasion/member AAD.
 * Protects private member budgets, dietary restrictions, and schedule windows at rest.
 */
export function encryptJson(
  payload: unknown,
  aad: string,
): EncryptedBlob {
  const env = getEnv();
  const key = Buffer.from(env.APP_ENCRYPTION_KEY, "hex");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad, "utf8"));

  const plaintext = Buffer.from(JSON.stringify(payload), "utf8");
  const encryptedPayload = Buffer.concat([
    cipher.update(plaintext),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return {
    encryptedPayload,
    iv,
    authTag,
    keyId: env.APP_KEY_ID,
  };
}

/**
 * Decrypts and verifies an AES-256-GCM ciphertext against its expected AAD string.
 * Rejects tampered payloads or cross-member/cross-occasion AAD mismatches.
 */
export function decryptJson<T>(blob: EncryptedBlob, aad: string): T {
  const env = getEnv();
  const key = Buffer.from(env.APP_ENCRYPTION_KEY, "hex");
  const decipher = createDecipheriv("aes-256-gcm", key, blob.iv);
  decipher.setAAD(Buffer.from(aad, "utf8"));
  decipher.setAuthTag(blob.authTag);

  const decrypted = Buffer.concat([
    decipher.update(blob.encryptedPayload),
    decipher.final(),
  ]);

  return JSON.parse(decrypted.toString("utf8")) as T;
}

/**
 * Serializes JSON values with lexicographically sorted object keys.
 * Guarantees deterministic byte sequences prior to HMAC signing and verification.
 */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).sort(
      ([a], [b]) => a.localeCompare(b),
    );
    return `{${entries
      .map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * Computes a keyed HMAC-SHA256 digest over canonicalized plan JSON using APP_HMAC_KEY.
 * Seals shared plan facts so stale or tampered revisions cannot pass approval or simulation.
 */
export function computePlanHmac(payload: unknown): Buffer {
  const env = getEnv();
  const key = Buffer.from(env.APP_HMAC_KEY, "hex");
  return createHmac("sha256", key)
    .update(canonicalJson(payload))
    .digest();
}

/**
 * Performs a constant-time comparison between a plan payload's HMAC and its stored digest.
 * Prevents timing side channels during consent and simulated-receipt verification.
 */
export function verifyPlanHmac(payload: unknown, expected: Buffer): boolean {
  const actual = computePlanHmac(payload);
  if (actual.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(actual, expected);
}
