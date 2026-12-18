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

export function sha256(input: string | Buffer): Buffer {
  return createHash("sha256").update(input).digest();
}

export function computeCsrfToken(sessionToken: string): string {
  const env = getEnv();
  return createHmac("sha256", Buffer.from(env.ALLIN_CSRF_KEY, "hex"))
    .update(sessionToken, "utf8")
    .digest("hex");
}

export function generateToken(): { raw: string; hash: Buffer } {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: sha256(raw) };
}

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

export function computePlanHmac(payload: unknown): Buffer {
  const env = getEnv();
  const key = Buffer.from(env.APP_HMAC_KEY, "hex");
  return createHmac("sha256", key)
    .update(canonicalJson(payload))
    .digest();
}

export function verifyPlanHmac(payload: unknown, expected: Buffer): boolean {
  const actual = computePlanHmac(payload);
  if (actual.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(actual, expected);
}
