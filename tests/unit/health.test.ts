import { describe, it, expect } from "vitest";
import { GET as getHealthz } from "@/app/healthz/route";

describe("GET /healthz", () => {
  it("returns 200 ok with no-store and x-request-id", async () => {
    const req = new Request("http://localhost:3000/healthz", {
      headers: { "x-request-id": "req_12345678" },
    });
    const res = await getHealthz(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("x-request-id")).toBe("req_12345678");
    const body = await res.json();
    expect(body.status).toBe("ok");
  });
});
