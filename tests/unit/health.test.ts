import { describe, it, expect, vi, afterEach } from "vitest";
import { GET as getHealthz } from "@/app/healthz/route";
import { GET as getReadyz } from "@/app/readyz/route";
import * as dbModule from "@/server/db";

describe("GET /healthz and GET /readyz (T42)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("GET /healthz returns 200 ok with no-store, no-referrer, and x-request-id", async () => {
    const req = new Request("http://localhost:3000/healthz", {
      headers: { "x-request-id": "req_12345678" },
    });
    const res = await getHealthz(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("x-request-id")).toBe("req_12345678");
    const body = await res.json();
    expect(body.status).toBe("ok");
  });

  it("GET /readyz returns 200 ready when database is reachable", async () => {
    vi.spyOn(dbModule, "checkDbHealth").mockResolvedValueOnce(true);

    const req = new Request("http://localhost:3000/readyz", {
      headers: { "x-request-id": "req_ready_01" },
    });
    const res = await getReadyz(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("x-request-id")).toBe("req_ready_01");
    expect(await res.json()).toEqual({
      status: "ready",
      checks: { database: "up" },
    });
  });

  it("GET /readyz returns 503 safely without secrets when database check rejects or times out", async () => {
    vi.spyOn(dbModule, "checkDbHealth").mockRejectedValueOnce(
      new Error("postgresql://secret_user:secret_pass@localhost:5432/db down"),
    );

    const req = new Request("http://localhost:3000/readyz");
    const res = await getReadyz(req);

    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    const text = await res.text();
    expect(text).not.toContain("secret_pass");
    expect(JSON.parse(text)).toEqual({
      status: "not_ready",
      checks: { database: "down" },
    });
  });
});
