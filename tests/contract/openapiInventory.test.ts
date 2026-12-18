import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

type OpenApi = { paths: Record<string, Record<string, unknown>> };

function handlerPath(apiPath: string): string {
  const route = apiPath.replace(/^\//, "").replace(/\{([^}]+)\}/g, "[$1]");
  const prefix = route === "healthz" || route === "readyz" ? ["src", "app"] : ["src", "app", "api", "v1"];
  return path.resolve(process.cwd(), ...prefix, route, "route.ts");
}

describe("OpenAPI route inventory", () => {
  it("has an App Router handler for every documented operation", () => {
    const contract = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "docs/contracts/openapi.json"), "utf8")) as OpenApi;
    const missing: string[] = [];
    for (const [apiPath, operations] of Object.entries(contract.paths)) {
      if (!fs.existsSync(handlerPath(apiPath))) missing.push(apiPath);
      for (const method of Object.keys(operations)) expect(["get", "post", "put", "delete", "patch"], `${apiPath} method`).toContain(method);
    }
    expect(missing).toEqual([]);
  });
});
