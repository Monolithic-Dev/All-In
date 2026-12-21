import { describe, it, expect, vi, afterEach } from "vitest";
import * as searchRoute from "@/app/api/v1/occasions/[id]/discovery/search/route";
import * as detailsRoute from "@/app/api/v1/occasions/[id]/discovery/details/route";
import * as slotsRoute from "@/app/api/v1/occasions/[id]/discovery/slots/route";
import * as fixtureAdapter from "@/adapters/mcp/fixtureAdapter";
import * as authModule from "@/server/http/auth";
import { resetEnvCache } from "@/server/env";

const OCCASION_ID = "11111111-1111-4111-8111-111111111111";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const SESSION_ID = "33333333-3333-4333-8333-333333333333";
const CSRF = "csrf_valid_token_1234567890abcdef";

describe("Host-only MCP discovery endpoints", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    resetEnvCache();
  });

  it("blocks non-HOST members with 403 on search, details, and slots", async () => {
    const memberActor = {
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "MEMBER" as const,
      csrf: CSRF,
    };

    vi.spyOn(authModule, "requireActor").mockResolvedValue(memberActor);

    const searchRes = await searchRoute.POST(
      new Request(`http://localhost:3000/api/v1/occasions/${OCCASION_ID}/discovery/search`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify({ query: "veg" }),
      }),
      { params: Promise.resolve({ id: OCCASION_ID }) },
    );
    expect(searchRes.status).toBe(403);

    const detailsRes = await detailsRoute.POST(
      new Request(`http://localhost:3000/api/v1/occasions/${OCCASION_ID}/discovery/details`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify({ restaurantId: "a" }),
      }),
      { params: Promise.resolve({ id: OCCASION_ID }) },
    );
    expect(detailsRes.status).toBe(403);

    const slotsRes = await slotsRoute.POST(
      new Request(`http://localhost:3000/api/v1/occasions/${OCCASION_ID}/discovery/slots`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify({
          restaurantId: "a",
          startIso: "2026-12-19T07:00:00.000Z",
          endIso: "2026-12-19T09:00:00.000Z",
        }),
      }),
      { params: Promise.resolve({ id: OCCASION_ID }) },
    );
    expect(slotsRes.status).toBe(403);
  });

  it("returns FIXTURE mode and capacityConfirmed: false for HOST across search, details, and slots", async () => {
    vi.stubEnv("APP_MODE", "FIXTURE");
    vi.stubEnv("ALLOW_PROVIDER_READ", "false");
    resetEnvCache();
    vi.spyOn(authModule, "requireActor").mockResolvedValue({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    vi.spyOn(fixtureAdapter, "searchFixtureRestaurants").mockReturnValueOnce([]);
    vi.spyOn(fixtureAdapter, "getFixtureRestaurantDetails").mockReturnValueOnce({
      id: "a",
      name: "Bistro A",
    } as ReturnType<typeof fixtureAdapter.getFixtureRestaurantDetails>);
    vi.spyOn(fixtureAdapter, "getFixtureRestaurantSlots").mockReturnValueOnce({
      slots: [],
    } as unknown as ReturnType<typeof fixtureAdapter.getFixtureRestaurantSlots>);

    const searchRes = await searchRoute.POST(
      new Request(`http://localhost:3000/api/v1/occasions/${OCCASION_ID}/discovery/search`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify({ query: "" }),
      }),
      { params: Promise.resolve({ id: OCCASION_ID }) },
    );
    expect(searchRes.status).toBe(200);
    expect(await searchRes.json()).toMatchObject({
      source: "FIXTURE",
      capacityConfirmed: false,
    });

    const detailsRes = await detailsRoute.POST(
      new Request(`http://localhost:3000/api/v1/occasions/${OCCASION_ID}/discovery/details`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify({ restaurantId: "a" }),
      }),
      { params: Promise.resolve({ id: OCCASION_ID }) },
    );
    expect(detailsRes.status).toBe(200);
    expect(await detailsRes.json()).toMatchObject({
      source: "FIXTURE",
      capacityConfirmed: false,
    });

    const slotsRes = await slotsRoute.POST(
      new Request(`http://localhost:3000/api/v1/occasions/${OCCASION_ID}/discovery/slots`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify({
          restaurantId: "a",
          startIso: "2026-12-19T07:00:00.000Z",
          endIso: "2026-12-19T09:00:00.000Z",
        }),
      }),
      { params: Promise.resolve({ id: OCCASION_ID }) },
    );
    expect(slotsRes.status).toBe(200);
    expect(await slotsRes.json()).toMatchObject({
      source: "FIXTURE",
      capacityConfirmed: false,
    });
  });

  it("does not return unrelated Indiranagar fixtures for an unmatched area when live MCP is unavailable", async () => {
    vi.stubEnv("APP_MODE", "FIXTURE");
    vi.stubEnv("ALLOW_PROVIDER_READ", "false");
    resetEnvCache();
    vi.spyOn(authModule, "requireActor").mockResolvedValue({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    const response = await searchRoute.POST(
      new Request(`http://localhost:3000/api/v1/occasions/${OCCASION_ID}/discovery/search`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: "http://localhost:3000", host: "localhost:3000" },
        body: JSON.stringify({ area: "Ettimadai, Coimbatore", query: "" }),
      }),
      { params: Promise.resolve({ id: OCCASION_ID }) },
    );

    expect(response.status).toBe(200);
    const body = (await response.json()) as {
      source: string;
      restaurants: Array<{ locality?: string; area?: string }>;
    };
    expect(body.source).toBe("FIXTURE");
    expect(body.restaurants).toEqual([]);
    expect(body.restaurants.some((restaurant) => restaurant.locality === "Indiranagar" || restaurant.area === "Bengaluru")).toBe(false);
  });
});
