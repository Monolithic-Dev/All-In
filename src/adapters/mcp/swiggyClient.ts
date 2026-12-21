import {
  classifyMcpHttpStatus,
  McpProtocolError,
  parseMcpPayload,
} from "./normalize";

const MCP_TIMEOUT_MS = 10_000;
const MAX_READ_ATTEMPTS = 2;

export const DINEOUT_READ_ALLOWLIST: ReadonlySet<string> = new Set([
  "search_restaurants_dineout",
  "get_restaurant_details",
  "get_available_slots",
]);

/** Throws if a tool is outside the exact read-only Dineout allowlist. */
export function assertReadToolAllowed(name: string): void {
  if (!DINEOUT_READ_ALLOWLIST.has(name)) {
    throw new Error(`MCP tool "${name}" is not permitted by the read-only allowlist.`);
  }
}

function getConfig(accessToken?: string) {
  // Fixture mode is intentionally hermetic. A server-wide token must never
  // turn an anonymous browser request into a live provider call.
  if (!accessToken || process.env.APP_MODE === "FIXTURE" || process.env.ALLOW_PROVIDER_READ !== "true") {
    return null;
  }
  const url = process.env.SWIGGY_MCP_URL ?? "https://mcp.swiggy.com/dineout";
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new McpProtocolError("MCP endpoint is not a valid URL.", "MCP_ENDPOINT_INVALID");
  }
  if (parsed.protocol !== "https:" || !(parsed.hostname === "mcp.swiggy.com" || parsed.hostname.endsWith(".swiggy.com"))) {
    throw new McpProtocolError("MCP endpoint is not an approved Swiggy host.", "MCP_ENDPOINT_INVALID");
  }
  return { url: parsed.toString(), token: accessToken };
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

/** Reads either JSON MCP responses or the final JSON event from SSE transport. */
function parseEventStream(payload: string) {
  const events = payload
    .split(/\r?\n\r?\n/)
    .flatMap((event) => {
      const data = event
        .split(/\r?\n/)
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5).trim())
        .join("\n");
      return data && data !== "[DONE]" ? [data] : [];
    });
  const last = events.at(-1);
  if (!last) {
    throw new McpProtocolError("MCP event stream was empty.", "MCP_SCHEMA_ERROR");
  }
  return parseMcpPayload(last);
}

async function readMcpResponse(response: Response) {
  const payload = await response.text();
  const contentType = response.headers.get("content-type") ?? "";
  return contentType.includes("text/event-stream")
    ? parseEventStream(payload)
    : parseMcpPayload(payload);
}

async function rpcOnce(
  url: string,
  token: string,
  id: number,
  method: string,
  params: Record<string, unknown> = {},
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), MCP_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      signal: controller.signal,
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) {
      throw classifyMcpHttpStatus(response.status, response.headers.get("retry-after"));
    }
    return readMcpResponse(response);
  } catch (error) {
    if (error instanceof McpProtocolError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new McpProtocolError("MCP request timed out.", "MCP_TIMEOUT", {
        retryable: true,
      });
    }
    throw new McpProtocolError("MCP network request failed.", "MCP_NETWORK_ERROR", {
      retryable: true,
    });
  } finally {
    clearTimeout(timeout);
  }
}

async function rpc(
  url: string,
  token: string,
  id: number,
  method: string,
  params: Record<string, unknown> = {},
) {
  let lastError: unknown;
  for (let attempt = 0; attempt < MAX_READ_ATTEMPTS; attempt += 1) {
    try {
      return await rpcOnce(url, token, id, method, params);
    } catch (error) {
      lastError = error;
      if (
        !(error instanceof McpProtocolError) ||
        !error.retryable ||
        attempt === MAX_READ_ATTEMPTS - 1
      ) {
        throw error;
      }
      await sleep(100 + attempt * 100);
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new McpProtocolError("MCP request failed.");
}

async function notify(url: string, token: string, method: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), MCP_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", method }),
      signal: controller.signal,
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) {
      throw classifyMcpHttpStatus(response.status, response.headers.get("retry-after"));
    }
  } catch (error) {
    if (error instanceof McpProtocolError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new McpProtocolError("MCP notification timed out.", "MCP_TIMEOUT");
    }
    throw new McpProtocolError("MCP notification failed.", "MCP_NETWORK_ERROR");
  } finally {
    clearTimeout(timeout);
  }
}

export async function callSwiggyReadTool(
  name: "search_restaurants_dineout" | "get_restaurant_details" | "get_available_slots",
  args: Record<string, unknown>,
  accessToken?: string,
) {
  const config = getConfig(accessToken);
  if (!config) return null;
  assertReadToolAllowed(name);
  return rpc(config.url, config.token, Date.now(), "tools/call", {
    name,
    arguments: args,
  });
}

export async function probeSwiggyMcp(accessToken?: string) {
  const config = getConfig(accessToken);
  if (!config) return { configured: false as const };

  const initialized = await rpc(config.url, config.token, 1, "initialize", {
    protocolVersion: "2025-03-26",
    capabilities: {},
    clientInfo: { name: "allin", version: "0.1.0" },
  });
  await notify(config.url, config.token, "notifications/initialized");
  const listed = await rpc(config.url, config.token, 3, "tools/list");
  const tools = Array.isArray(listed.tools) ? listed.tools : [];
  const names = new Set(
    tools
      .map((tool) => (tool as { name?: unknown }).name)
      .filter((name): name is string => typeof name === "string"),
  );
  const missing = Array.from(DINEOUT_READ_ALLOWLIST).filter((name) => !names.has(name));
  if (missing.length > 0) {
    throw new McpProtocolError(
      `MCP tool list is missing an allowlisted read tool: ${missing.join(", ")}.`,
      "MCP_TOOL_LIST_INCOMPLETE",
    );
  }

  return {
    configured: true as const,
    serverInfo: initialized.serverInfo,
    capabilities: initialized.capabilities,
    tools: tools.map((tool) => {
      const candidate = tool as { name?: string; description?: string };
      return {
        name: candidate.name ?? "unknown",
        description: candidate.description ?? "",
        allowed: DINEOUT_READ_ALLOWLIST.has(candidate.name ?? ""),
      };
    }),
  };
}
