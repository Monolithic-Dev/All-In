import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { GET as getHealthz } from "@/app/healthz/route";
import { GET as getReadyz } from "@/app/readyz/route";

type OpenApiDoc = {
  paths: Record<
    string,
    Record<
      string,
      {
        responses: Record<
          string,
          {
            content?: {
              "application/json"?: {
                schema?: Record<string, unknown>;
              };
            };
          }
        >;
      }
    >
  >;
};

const spec = JSON.parse(
  readFileSync(resolve(process.cwd(), "docs/contracts/openapi.json"), "utf8"),
) as OpenApiDoc;

describe("OpenAPI runtime response conformance (T46)", () => {
  it("GET /healthz returns documented 200 JSON envelope", async () => {
    const res = await getHealthz(new Request("http://localhost:3000/healthz"));
    expect(spec.paths["/healthz"]?.get?.responses[String(res.status)]).toBeDefined();
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ status: "ok", service: "allin" });
    expect(typeof body.timestamp).toBe("string");
  });

  it("GET /readyz returns documented 200 or 503 JSON envelope", async () => {
    const res = await getReadyz(new Request("http://localhost:3000/readyz"));
    expect(spec.paths["/readyz"]?.get?.responses[String(res.status)]).toBeDefined();
    expect([200, 503]).toContain(res.status);
    const body = (await res.json()) as Record<string, unknown>;
    expect(["ready", "not_ready"]).toContain(body.status);
  });
});
