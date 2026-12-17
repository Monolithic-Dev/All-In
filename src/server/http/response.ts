import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export class AppError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = "AppError";
  }
}

export function getRequestId(request?: Request): string {
  const incoming = request?.headers.get("x-request-id")?.trim();
  if (incoming && /^[a-zA-Z0-9_-]{8,64}$/.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}

export function jsonResponse<T>(
  data: T,
  status = 200,
  requestId: string = randomUUID(),
): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Request-Id": requestId,
    },
  });
}

export function errorResponse(
  error: unknown,
  requestId: string = randomUUID(),
): NextResponse<{ error: { code: string; message: string; requestId: string } }> {
  if (error instanceof AppError) {
    return jsonResponse(
      {
        error: {
          code: error.code,
          message: error.message,
          requestId,
        },
      },
      error.status,
      requestId,
    );
  }

  return jsonResponse(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected error occurred.",
        requestId,
      },
    },
    500,
    requestId,
  );
}
