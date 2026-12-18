type JsonRpcResponse = {
  result?: { serverInfo?: unknown; capabilities?: unknown; tools?: unknown[] };
  error?: { code?: number; message?: string };
};

const READ_ONLY_TOOLS = new Set([
  "get_addresses",
  "search_restaurants",
  "search_restaurants_dineout",
  "get_restaurant_details",
  "get_available_slots",
]);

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
    });
    if (!response.ok) throw new Error(`Swiggy MCP HTTP ${response.status}`);
    const body = (await response.json()) as JsonRpcResponse;
    if (body.error) throw new Error(body.error.message ?? "Swiggy MCP error");
    return body.result ?? {};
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
    });
    if (!response.ok) throw new Error(`Swiggy MCP HTTP ${response.status}`);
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
  if (!READ_ONLY_TOOLS.has(name)) throw new Error("MCP write tool is not permitted.");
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
        allowed: READ_ONLY_TOOLS.has(candidate.name ?? ""),
      };
    }),
  };
}
