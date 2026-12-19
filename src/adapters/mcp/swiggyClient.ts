import { classifyMcpHttpStatus, normalizeMcpResponse } from "./normalize";

type JsonRpcResponse = {
  result?: { serverInfo?: unknown; capabilities?: unknown; tools?: unknown[] };
  error?: { code?: number; message?: string };
};

export const DINEOUT_READ_ALLOWLIST: ReadonlySet<string> = new Set([
  "search_restaurants_dineout",
  "get_restaurant_details",
  "get_available_slots",
]);

/**
 * Throws if an MCP tool name is outside the exact 3-tool Dineout read-only allowlist.
 * Prevents accidental invocation of write tools or non-Dineout endpoints.
 */
export function assertReadToolAllowed(name: string): void {
  if (!DINEOUT_READ_ALLOWLIST.has(name)) {
    throw new Error(`MCP tool "${name}" is not permitted by the read-only allowlist.`);
  }
}

function getConfig(accessToken?: string) {
  const url = process.env.SWIGGY_MCP_URL ?? "https://mcp.swiggy.com/dineout";
  const token = accessToken ?? process.env.SWIGGY_MCP_ACCESS_TOKEN;
  if (!url || !token) return null;
  return { url, token };
}

async function rpc(
  url: string,
  token: string,
  id: number,
  method: string,
  params: Record<string, unknown> = {},
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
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
    const body = (await response.json()) as JsonRpcResponse;
    return normalizeMcpResponse(body) as {
      serverInfo?: unknown;
      capabilities?: unknown;
      tools?: unknown[];
    };
  } finally {
    clearTimeout(timeout);
  }
}

async function notify(url: string, token: string, method: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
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
