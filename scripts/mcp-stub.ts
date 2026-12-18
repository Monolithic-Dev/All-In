import { createServer } from "node:http";

const port = Number(process.env.MCP_STUB_PORT ?? 8787);
const tools = [
  { name: "search_restaurants_dineout", description: "Synthetic read-only restaurant search." },
  { name: "get_restaurant_details", description: "Synthetic read-only restaurant details." },
  { name: "get_available_slots", description: "Synthetic read-only availability slots." },
];

const server = createServer(async (request, response) => {
  if (request.method !== "POST" || request.url !== "/mcp") {
    response.writeHead(404, { "content-type": "application/json" });
    response.end(JSON.stringify({ error: "Not found" }));
    return;
  }
  let raw = "";
  for await (const chunk of request) raw += chunk;
  let body: { id?: number; method?: string };
  try { body = JSON.parse(raw) as { id?: number; method?: string }; } catch {
    response.writeHead(400, { "content-type": "application/json" });
    response.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" } }));
    return;
  }
  const result = body.method === "initialize"
    ? { protocolVersion: "2025-03-26", serverInfo: { name: "allin-fixture", version: "0.1.0" }, capabilities: { tools: {} } }
    : body.method === "tools/list"
      ? { tools }
      : body.method === "tools/call"
        ? { content: [{ type: "text", text: JSON.stringify({ source: "FIXTURE", facts: [] }) }] }
        : {};
  response.writeHead(200, { "content-type": "application/json" });
  response.end(JSON.stringify({ jsonrpc: "2.0", id: body.id, result }));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`AllIn MCP fixture stub listening on http://127.0.0.1:${port}/mcp`);
});
