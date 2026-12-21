/**
 * @file Bounded JSON request body parser and Zod schema validation helper.
 * Usage: Import `parseJsonBody` in /api/v1 POST/PUT/PATCH/DELETE route handlers to enforce
 * payload size limits and strict schema validation before entering domain services.
 */
import { z } from "zod";
import { AppError } from "./response";

const DEFAULT_MAX_BODY_BYTES = 65_536;

/**
 * Reads, byte-caps, parses, and Zod-validates a JSON request body.
 * Throws HTTP 413 TOO_LARGE above maxBytes and HTTP 400 INVALID_INPUT on malformed
 * JSON or schema validation errors.
 */
export async function parseJsonBody<T extends z.ZodTypeAny>(
  request: Request,
  schema: T,
  maxBytes: number = DEFAULT_MAX_BODY_BYTES,
): Promise<z.infer<T>> {
  const contentLength = request.headers.get("content-length");
  if (contentLength) {
    const declaredBytes = Number(contentLength);
    if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
      throw new AppError(413, "TOO_LARGE", "Request body exceeds size limit.");
    }
  }
  const rawText = await request.text();
  if (Buffer.byteLength(rawText, "utf8") > maxBytes) {
    throw new AppError(413, "TOO_LARGE", "Request body exceeds size limit.");
  }

  let raw: unknown;
  try {
    raw = JSON.parse(rawText);
  } catch {
    throw new AppError(400, "INVALID_INPUT", "Request body must be valid JSON.");
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "body"}: ${issue.message}`)
      .join("; ");
    throw new AppError(400, "INVALID_INPUT", detail);
  }

  return parsed.data;
}
