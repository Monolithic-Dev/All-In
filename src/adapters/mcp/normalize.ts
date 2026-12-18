export class McpProtocolError extends Error {
  constructor(message: string, public readonly code = "MCP_PROTOCOL_ERROR") {
    super(message);
    this.name = "McpProtocolError";
  }
}

function rejectUnsafeText(value: unknown): void {
  if (typeof value !== "string") return;
  if (/<\s*(script|html|iframe)\b/i.test(value) || /ignore\s+(all\s+)?previous instructions/i.test(value)) {
    throw new McpProtocolError("Unsafe MCP content rejected.", "MCP_UNSAFE_CONTENT");
  }
}

export function normalizeMcpResponse(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new McpProtocolError("MCP response must be an object.");
  }
  const body = input as Record<string, unknown>;
  if (body.error && typeof body.error === "object") {
    const error = body.error as Record<string, unknown>;
    throw new McpProtocolError(String(error.message ?? "MCP request failed"), "MCP_REMOTE_ERROR");
  }
  if (body.isError === true) throw new McpProtocolError("MCP tool returned an error.", "MCP_TOOL_ERROR");
  const result = body.result && typeof body.result === "object" ? body.result as Record<string, unknown> : body;
  const text = JSON.stringify(result);
  rejectUnsafeText(text);
  return result;
}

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
