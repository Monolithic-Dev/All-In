import { createServer } from "node:http";

const port = Number(process.env.MCP_STUB_PORT ?? 8787);
const tools = [
  {
    name: "search_restaurants_dineout",
    description: "Synthetic read-only restaurant search.",
    inputSchema: { type: "object", properties: { query: { type: "string" } } },
  },
  {
    name: "get_restaurant_details",
    description: "Synthetic read-only restaurant details.",
    inputSchema: { type: "object", required: ["restaurantId"] },
  },
  {
    name: "get_available_slots",
    description: "Synthetic read-only availability slots.",
    inputSchema: { type: "object", required: ["restaurantId", "date"] },
  },
] as const;
const allowedTools = new Set<string>(tools.map((tool) => tool.name));

function resultForTool(name: string, args: Record<string, unknown>) {
  if (name === "search_restaurants_dineout") {
    return {
      source: "FIXTURE",
      restaurants: [
        {
          id: "venue-fixture-1",
          name: "Green Bowl Kitchen (Fixture)",
          locality: "Indiranagar",
          cuisine: ["Healthy", "North Indian"],
          rating: 4.4,
          roughCostForTwoPaise: 76000,
          distanceKm: 1.2,
        },
      ],
      query: typeof args.query === "string" ? args.query : "",
    };
  }
  if (name === "get_restaurant_details") {
    return {
      source: "FIXTURE",
      restaurantId: String(args.restaurantId ?? "venue-fixture-1"),
      name: "Green Bowl Kitchen (Fixture)",
      roughCostForTwoPaise: 76000,
      capacityConfirmed: false,
    };
  }
  return {
    source: "FIXTURE",
    restaurantId: String(args.restaurantId ?? "venue-fixture-1"),
    slots: [{ startIso: "2026-12-20T13:00:00.000Z", endIso: "2026-12-20T14:00:00.000Z" }],
    capacityConfirmed: false,
  };
}

const server = createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/mcp") {
    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "Not found" }));
    return;
  }

  let raw = "";
  for await (const chunk of request) raw += chunk;
  let body: { id?: number; method?: string; params?: Record<string, unknown> };
  try {
    body = JSON.parse(raw) as typeof body;
  } catch {
    response.writeHead(400, { "content-type": "application/json" });
    response.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" } }));
    return;
  }

  let result: unknown = {};
  let error: { code: number; message: string } | undefined;
  if (body.method === "initialize") {
    result = {
      protocolVersion: "2025-03-26",
      serverInfo: { name: "allin-fixture", version: "0.1.0" },
      capabilities: { tools: {} },
    };
  } else if (body.method === "notifications/initialized") {
    response.writeHead(204);
    response.end();
    return;
  } else if (body.method === "tools/list") {
    result = { tools };
  } else if (body.method === "tools/call") {
    const params = body.params ?? {};
    const name = typeof params.name === "string" ? params.name : "";
    if (!allowedTools.has(name)) {
      error = { code: -32601, message: "Tool is not permitted by the fixture allowlist." };
    } else {
      const args = params.arguments && typeof params.arguments === "object" && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {};
      const structuredContent = resultForTool(name, args);
      result = {
        structuredContent,
        content: [{ type: "text", text: JSON.stringify(structuredContent) }],
      };
    }
  } else {
    error = { code: -32601, message: "Method not found." };
  }

  response.writeHead(200, { "content-type": "application/json" });
  response.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, ...(error ? { error } : { result }) }));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`AllIn MCP fixture stub listening on http://127.0.0.1:${port}/mcp`);
});

process.once("SIGINT", () => server.close());
process.once("SIGTERM", () => server.close());
