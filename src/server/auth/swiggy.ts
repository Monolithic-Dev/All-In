import { createHash, randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { providerConnection } from "../db/schema";
import { decryptJson, encryptJson, type EncryptedBlob } from "../security/crypto";

export const SWIGGY_ACCESS_COOKIE = "allin_swiggy_access";
export const SWIGGY_REFRESH_COOKIE = "allin_swiggy_refresh";
export const SWIGGY_OAUTH_COOKIE = "allin_swiggy_oauth";

const SWIGGY_PROVIDER = "SWIGGY" as const;
const TOKEN_REFRESH_SKEW_MS = 60_000;
const SWIGGY_AUTH_TIMEOUT_MS = 10_000;

type SwiggyTokenSet = {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  refresh_expires_in?: number;
};

type StoredSwiggyTokens = {
  accessToken: string;
  refreshToken?: string;
  accessTokenExpiresAt: number;
  refreshTokenExpiresAt?: number;
};

export type SwiggyOAuthSession = {
  userId: string;
  verifier: string;
  state: string;
  redirectUri: string;
};

export function createSwiggyPkce() {
  const verifier = randomBytes(32).toString("base64url");
  return {
    verifier,
    challenge: createHash("sha256").update(verifier).digest("base64url"),
    state: randomBytes(24).toString("base64url"),
  };
}

function connectionAad(userId: string) {
  return `provider:${SWIGGY_PROVIDER}:${userId}`;
}

function base64Url(value: Buffer) {
  return value.toString("base64url");
}

function fromBase64Url(value: string) {
  return Buffer.from(value, "base64url");
}

/** Encrypts OAuth callback state so PKCE material is integrity-protected. */
export function encodeSwiggyOAuthSession(session: SwiggyOAuthSession) {
  const blob = encryptJson(
    {
      verifier: session.verifier,
      state: session.state,
      redirectUri: session.redirectUri,
    },
    `swiggy-oauth:${session.userId}`,
  );
  return JSON.stringify({
    userId: session.userId,
    encryptedPayload: base64Url(blob.encryptedPayload),
    iv: base64Url(blob.iv),
    authTag: base64Url(blob.authTag),
    keyId: blob.keyId,
  });
}

/** Returns null for malformed or tampered OAuth state. */
export function decodeSwiggyOAuthSession(raw: string): SwiggyOAuthSession | null {
  try {
    const candidate = JSON.parse(raw) as {
      userId?: unknown;
      encryptedPayload?: unknown;
      iv?: unknown;
      authTag?: unknown;
      keyId?: unknown;
    };
    if (
      typeof candidate.userId !== "string" ||
      typeof candidate.encryptedPayload !== "string" ||
      typeof candidate.iv !== "string" ||
      typeof candidate.authTag !== "string" ||
      typeof candidate.keyId !== "string"
    ) {
      return null;
    }
    const payload = decryptJson<Pick<SwiggyOAuthSession, "verifier" | "state" | "redirectUri">>(
      {
        encryptedPayload: fromBase64Url(candidate.encryptedPayload),
        iv: fromBase64Url(candidate.iv),
        authTag: fromBase64Url(candidate.authTag),
        keyId: candidate.keyId,
      },
      `swiggy-oauth:${candidate.userId}`,
    );
    if (
      typeof payload.verifier !== "string" ||
      typeof payload.state !== "string" ||
      typeof payload.redirectUri !== "string"
    ) {
      return null;
    }
    return { userId: candidate.userId, ...payload };
  } catch {
    return null;
  }
}

function toStoredTokens(tokens: SwiggyTokenSet, previous?: StoredSwiggyTokens): StoredSwiggyTokens {
  const now = Date.now();
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? previous?.refreshToken,
    accessTokenExpiresAt: now + Math.max(tokens.expires_in ?? 432_000, 60) * 1000,
    refreshTokenExpiresAt: tokens.refresh_expires_in
      ? now + Math.max(tokens.refresh_expires_in, 60) * 1000
      : previous?.refreshTokenExpiresAt,
  };
}

async function readSwiggyConnection(userId: string) {
  const [connection] = await getDb()
    .select()
    .from(providerConnection)
    .where(eq(providerConnection.userId, userId))
    .limit(1);
  if (!connection) return null;
  try {
    return {
      connection,
      tokens: decryptJson<StoredSwiggyTokens>(connection as EncryptedBlob, connectionAad(userId)),
    };
  } catch {
    return null;
  }
}

export async function saveSwiggyConnection(userId: string, tokenSet: SwiggyTokenSet) {
  const current = await readSwiggyConnection(userId);
  const tokens = toStoredTokens(tokenSet, current?.tokens);
  const blob = encryptJson(tokens, connectionAad(userId));
  await getDb()
    .insert(providerConnection)
    .values({
      id: randomUUID(),
      userId,
      provider: SWIGGY_PROVIDER,
      encryptedPayload: blob.encryptedPayload,
      iv: blob.iv,
      authTag: blob.authTag,
      keyId: blob.keyId,
    })
    .onConflictDoUpdate({
      target: [providerConnection.userId, providerConnection.provider],
      set: {
        encryptedPayload: blob.encryptedPayload,
        iv: blob.iv,
        authTag: blob.authTag,
        keyId: blob.keyId,
        updatedAt: new Date(),
      },
    });
}

export async function deleteSwiggyConnection(userId: string) {
  await getDb().delete(providerConnection).where(eq(providerConnection.userId, userId));
}

async function refreshSwiggyToken(refreshToken: string) {
  const response = await fetchSwiggyAuth("https://mcp.swiggy.com/auth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grant_type: "refresh_token", refresh_token: refreshToken }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Swiggy token refresh failed (${response.status})`);
  return (await response.json()) as SwiggyTokenSet;
}

async function fetchSwiggyAuth(input: string, init: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SWIGGY_AUTH_TIMEOUT_MS);
  try {
    return await fetch(input, { ...init, signal: controller.signal, redirect: "error" });
  } finally {
    clearTimeout(timeout);
  }
}

/** Returns an account's live access token, refreshing and re-encrypting it when needed. */
export async function getSwiggyAccessToken(userId: string) {
  const current = await readSwiggyConnection(userId);
  if (!current) return null;
  const { tokens } = current;
  if (tokens.accessTokenExpiresAt > Date.now() + TOKEN_REFRESH_SKEW_MS) {
    return tokens.accessToken;
  }
  if (!tokens.refreshToken || (tokens.refreshTokenExpiresAt && tokens.refreshTokenExpiresAt <= Date.now())) {
    return null;
  }
  try {
    const refreshed = await refreshSwiggyToken(tokens.refreshToken);
    await saveSwiggyConnection(userId, refreshed);
    return refreshed.access_token;
  } catch {
    return null;
  }
}

export async function registerSwiggyClient(redirectUri: string) {
  const response = await fetchSwiggyAuth("https://mcp.swiggy.com/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_name: "AllIn",
      redirect_uris: [redirectUri],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
    }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Swiggy client registration failed (${response.status})`);
  return (await response.json()) as { client_id: string };
}

export async function exchangeSwiggyCode(code: string, verifier: string, redirectUri: string) {
  const response = await fetchSwiggyAuth("https://mcp.swiggy.com/auth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Swiggy token exchange failed (${response.status})`);
  return (await response.json()) as SwiggyTokenSet;
}
