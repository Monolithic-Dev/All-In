import { describe, it, expect, vi, afterEach } from "vitest";
import * as inviteIdRoute from "@/app/api/v1/occasions/[id]/invites/[inviteId]/route";
import * as occasionByIdRoute from "@/app/api/v1/occasions/[id]/route";
import * as reopenRoute from "@/app/api/v1/occasions/[id]/reopen/route";
import * as meRoute from "@/app/api/v1/occasions/[id]/me/route";
import * as closeRoute from "@/app/api/v1/occasions/[id]/close/route";
import * as sessionRoute from "@/app/api/v1/session/route";
import * as occasionsService from "@/domains/occasions/service";
import * as authModule from "@/server/http/auth";

const OCCASION_ID = "11111111-1111-4111-8111-111111111111";
const INVITE_ID = "44444444-4444-4444-8444-444444444444";
const MEMBER_ID = "22222222-2222-4222-8222-222222222222";
const SESSION_ID = "33333333-3333-4333-8333-333333333333";
const CSRF = "csrf_valid_token_1234567890abcdef";

describe("Lifecycle endpoints: invite revoke, patch, reopen, leave, close, and session logout", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("DELETE /occasions/:id/invites/:inviteId enforces HOST + expectedRev and returns { data: { revoked: true }, requestId }", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    const revokeSpy = vi
      .spyOn(occasionsService, "revokeInvite")
      .mockResolvedValueOnce({ revoked: true } as never);

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/invites/${INVITE_ID}`,
      {
        method: "DELETE",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
          "x-request-id": "req_revoke_01",
        },
        body: JSON.stringify({ expectedRev: 1 }),
      },
    );

    const res = await inviteIdRoute.DELETE(req, {
      params: Promise.resolve({ id: OCCASION_ID, inviteId: INVITE_ID }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      data: { revoked: true },
      requestId: "req_revoke_01",
    });
    expect(revokeSpy).toHaveBeenCalledTimes(1);
  });

  it("PATCH /occasions/:id exists, enforces HOST + expectedRev, and returns Shared DTO", async () => {
    const patchHandler = (
      occasionByIdRoute as unknown as {
        PATCH?: (
          request: Request,
          context: { params: Promise<{ id: string }> },
        ) => Promise<Response>;
      }
    ).PATCH;

    expect(typeof patchHandler).toBe("function");

    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    vi.spyOn(
      occasionsService as unknown as {
        patchOccasion: (
          occasionId: string,
          actorMemberId: string,
          input: Record<string, unknown>,
        ) => Promise<unknown>;
      },
      "patchOccasion",
    ).mockResolvedValueOnce({
      occasionId: OCCASION_ID,
      rev: 3,
      state: "COLLECTING",
      mode: "FIXTURE",
      rosterSize: 2,
      expiresAt: "2026-12-20T10:00:00.000Z",
      title: "Updated Dinner",
      areaLabel: "Koramangala",
      targetSize: 4,
      startAt: "2026-12-19T20:00:00.000Z",
      originalLabel: "Dinner",
      originalStart: "2026-12-19T19:00:00.000Z",
    });

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}`,
      {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
          "x-request-id": "req_patch_01",
        },
        body: JSON.stringify({
          expectedRev: 2,
          title: "Updated Dinner",
          areaLabel: "Koramangala",
        }),
      },
    );

    const res = await patchHandler!(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.requestId).toBe("req_patch_01");
    expect(body.data.state).toBe("COLLECTING");
    expect(body.data.rev).toBe(3);
  });

  it("POST /occasions/:id/reopen rejects non-HOST with 403 (not 500)", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "MEMBER",
      csrf: CSRF,
    });

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/reopen`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
        },
        body: JSON.stringify({ expectedRev: 2 }),
      },
    );

    const res = await reopenRoute.POST(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });
    expect(res.status).toBe(403);
  });

  it("DELETE /occasions/:id/me exists, calls leave/withdraw, clears session cookie, and returns 204", async () => {
    const deleteHandler = (
      meRoute as unknown as {
        DELETE?: (
          request: Request,
          context: { params: Promise<{ id: string }> },
        ) => Promise<Response>;
      }
    ).DELETE;

    expect(typeof deleteHandler).toBe("function");

    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "MEMBER",
      csrf: CSRF,
    });

    vi.spyOn(occasionsService, "withdrawMember").mockResolvedValueOnce({
      withdrawn: true,
    } as never);

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/me`,
      {
        method: "DELETE",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
        },
        body: JSON.stringify({ expectedRev: 1 }),
      },
    );

    const res = await deleteHandler!(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie")).toContain("allin_session=");
  });

  it("POST /occasions/:id/close enforces HOST + expectedRev and returns 204", async () => {
    vi.spyOn(authModule, "requireActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    vi.spyOn(occasionsService, "closeOccasion").mockResolvedValueOnce({
      closed: true,
    } as never);

    const req = new Request(
      `http://localhost:3000/api/v1/occasions/${OCCASION_ID}/close`,
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          host: "localhost:3000",
          origin: "http://localhost:3000",
          "x-csrf-token": CSRF,
        },
        body: JSON.stringify({ expectedRev: 2 }),
      },
    );

    const res = await closeRoute.POST(req, {
      params: Promise.resolve({ id: OCCASION_ID }),
    });

    expect(res.status).toBe(204);
  });

  it("DELETE /session clears session cookie and returns 204", async () => {
    vi.spyOn(authModule, "requireSessionActor").mockResolvedValueOnce({
      sessionId: SESSION_ID,
      occasionId: OCCASION_ID,
      memberId: MEMBER_ID,
      role: "HOST",
      csrf: CSRF,
    });

    vi.spyOn(occasionsService, "logoutSession").mockResolvedValueOnce({
      loggedOut: true,
    } as never);

    const req = new Request("http://localhost:3000/api/v1/session", {
      method: "DELETE",
      headers: {
        host: "localhost:3000",
        origin: "http://localhost:3000",
        "x-csrf-token": CSRF,
      },
    });

    const res = await sessionRoute.DELETE(req);
    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie")).toContain("allin_session=");
  });
});
