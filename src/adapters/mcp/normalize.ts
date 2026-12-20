/**
 * @file MCP JSON-RPC response normalization, safety filtering, HTTP status mapping, and schema drift checks.
 * Usage: Import in MCP clients (`swiggyClient.ts`) and unit tests to fail closed on unsafe or drifted payloads.
 */
import { createHash } from "node:crypto";

export interface McpProtocolErrorOptions {
  retryAfterSec?: number;
  retryable?: boolean;
}

export class McpProtocolError extends Error {
  public readonly retryAfterSec?: number;
  public readonly retryable: boolean;

  constructor(
    message: string,
    public readonly code = "MCP_PROTOCOL_ERROR",
    options: McpProtocolErrorOptions = {},
  ) {
    super(message);
    this.name = "McpProtocolError";
    this.retryAfterSec = options.retryAfterSec;
    this.retryable = options.retryable ?? false;
  }
}

/**
 * Rejects script/HTML/iframe tags, javascript: URIs, inline event handlers,
 * and common prompt-injection directives in serialized MCP responses.
 */
function rejectUnsafeText(value: unknown): void {
  if (typeof value !== "string") return;
  const unsafe =
    /<\s*(script|html|iframe)\b/i.test(value) ||
    /javascript\s*:/i.test(value) ||
    /\bon\w+\s*=/i.test(value) ||
    /ignore\s+(all\s+)?previous instructions/i.test(value);
  if (unsafe) {
    throw new McpProtocolError("Unsafe MCP content rejected.", "MCP_UNSAFE_CONTENT");
  }
}

/**
 * Validates an MCP JSON-RPC envelope or tool result object.
 * Fails closed on remote errors, top-level or nested `isError: true`, and unsafe text.
 */
export function normalizeMcpResponse(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new McpProtocolError("MCP response must be an object.");
  }
  const body = input as Record<string, unknown>;
  if (body.error && typeof body.error === "object") {
    const error = body.error as Record<string, unknown>;
    throw new McpProtocolError(String(error.message ?? "MCP request failed"), "MCP_REMOTE_ERROR");
  }
  if (body.isError === true) {
    throw new McpProtocolError("MCP tool returned an error.", "MCP_TOOL_ERROR");
  }
  const result =
    body.result && typeof body.result === "object"
      ? (body.result as Record<string, unknown>)
      : body;
  if (result.isError === true) {
    throw new McpProtocolError("MCP tool returned an error.", "MCP_TOOL_ERROR");
  }
  const structuredText = Array.isArray(result.content)
    ? result.content.find((item) => {
        return (
          item &&
          typeof item === "object" &&
          (item as Record<string, unknown>).type === "text" &&
          typeof (item as Record<string, unknown>).text === "string"
        );
      })
    : undefined;
  const rawText =
    structuredText && typeof structuredText === "object"
      ? (structuredText as Record<string, unknown>).text
      : undefined;

  let normalizedResult = result;
  if (typeof rawText === "string") {
    try {
      const parsed = JSON.parse(rawText) as unknown;
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("not an object envelope");
      }
      normalizedResult = { ...result, structuredContent: parsed };
    } catch {
      throw new McpProtocolError(
        "MCP text content was not a valid JSON envelope.",
        "MCP_SCHEMA_ERROR",
      );
    }
  }

  const text = JSON.stringify(normalizedResult);
  rejectUnsafeText(text);
  return normalizedResult;
}

/**
 * Parses a raw MCP response string as JSON and runs safety normalization.
 * Rejects empty bodies, HTML error pages, and malformed JSON.
 */
export function parseMcpPayload(payload: string): Record<string, unknown> {
  const trimmed = payload.trim();
  if (!trimmed || /^</.test(trimmed)) throw new McpProtocolError("MCP response was not JSON.");
  try {
    return normalizeMcpResponse(JSON.parse(trimmed));
  } catch (error) {
    if (error instanceof McpProtocolError) throw error;
    throw new McpProtocolError("MCP response contained malformed JSON.");
  }
}

/**
 * Maps non-2xx MCP HTTP status codes to structured fail-closed protocol errors.
 * Blocks redirects (3xx), flags 401 for re-auth, disables 403, parses 429 Retry-After,
 * and marks 5xx upstream failures as retryable.
 */
export function classifyMcpHttpStatus(
  status: number,
  retryAfterHeader?: string | null,
): McpProtocolError {
  if (status >= 300 && status < 400) {
    return new McpProtocolError(`MCP redirect blocked (HTTP ${status}).`, "MCP_REDIRECT_BLOCKED");
  }
  if (status === 401) {
    return new McpProtocolError("MCP authorization required (HTTP 401).", "MCP_REAUTH_REQUIRED");
  }
  if (status === 403) {
    return new McpProtocolError("MCP integration disabled (HTTP 403).", "MCP_DISABLED");
  }
  if (status === 429) {
    const parsed = retryAfterHeader ? Number(retryAfterHeader) : NaN;
    const retryAfterSec =
      Number.isFinite(parsed) && parsed > 0 ? Math.ceil(parsed) : undefined;
    return new McpProtocolError("MCP rate limited (HTTP 429).", "MCP_RATE_LIMITED", {
      retryAfterSec,
      retryable: true,
    });
  }
  if (status >= 500) {
    return new McpProtocolError(`MCP upstream error (HTTP ${status}).`, "MCP_UPSTREAM_ERROR", {
      retryable: true,
    });
  }
  return new McpProtocolError(`MCP HTTP ${status}.`, "MCP_HTTP_ERROR");
}

/**
 * Serializes JSON values with sorted object keys so schema hashing is order-independent.
 */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(canonicalJson).join(",")}]`;
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalJson(record[k])}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * Computes a deterministic SHA-256 hex digest of an MCP tool schema definition.
 */
export function computeToolSchemaHash(schema: unknown): string {
  return createHash("sha256").update(canonicalJson(schema)).digest("hex");
}

/**
 * Fails closed if a discovered MCP tool schema hash differs from the pinned hash.
 */
export function assertToolSchemaStable(expectedHash: string, actualHash: string): void {
  if (expectedHash !== actualHash) {
    throw new McpProtocolError("MCP tool schema drift detected.", "MCP_SCHEMA_DRIFT");
  }
}
