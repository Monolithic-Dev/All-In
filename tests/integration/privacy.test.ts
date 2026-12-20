import { describe, it, expect, afterAll } from "vitest";
import { closeDb } from "@/server/db";
import {
  createOccasion,
  getOwnProposalView,
  getSharedView,
  issueInvite,
  purgeOccasion,
  redeemInvite,
  upsertMyConstraints,
  withdrawMember,
} from "@/domains/occasions/service";
import { assertNoPrivacyLeaks } from "@/shared/privacyCanary";

describe("Phase 02 Identity & Privacy Integration", () => {
  afterAll(async () => {
    await closeDb();
  });

  it("enforces host-only invite/purge and member withdrawal", async () => {
    const host = await createOccasion({
      title: "Privacy Test Dinner",
      areaLabel: "Koramangala",
      targetSize: 3,
      startAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      approvedContext: true,
      adultConsent: true,
      mode: "FIXTURE",
    });

    const inv = await issueInvite(host.occasionId, host.memberId);
    const guest = await redeemInvite({
      token: inv.inviteToken,
      adultConsent: true,
    });

    const winStart = new Date().toISOString();
    const winEnd = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
    await upsertMyConstraints(guest.occasionId, guest.memberId, {
      expectedRev: guest.rev,
      budgetPaise: 77700,
      acceptedMealTypes: ["VEGETARIAN"],
      restrictions: ["NO_NUTS"],
      preferredTags: [],
      windowStart: winStart,
      windowEnd: winEnd,
      returnBy: null,
      outboundUpperMin: 30,
      returnUpperMin: 30,
      transportUpperPaise: 5000,
      permitted: true,
      confirmed: true,
    });

    const shared = await getSharedView(host.occasionId);
    const hostOwnProposal = await getOwnProposalView(host.occasionId, host.memberId);
    assertNoPrivacyLeaks(["77700", "NO_NUTS"], {
      sharedView: JSON.stringify(shared),
      hostOwnProposal: JSON.stringify(hostOwnProposal),
    });

    // Guest cannot issue invite or purge occasion
    await expect(issueInvite(host.occasionId, guest.memberId)).rejects.toThrow(
      /Only the active host/,
    );
    await expect(purgeOccasion(host.occasionId, guest.memberId)).rejects.toThrow(
      /Only the active host/,
    );

    // Guest can withdraw
    const w = await withdrawMember(host.occasionId, guest.memberId);
    expect(w.withdrawn).toBe(true);

    // Host can purge occasion cleanly
    const p = await purgeOccasion(host.occasionId, host.memberId);
    expect(p.purged).toBe(true);
  });
});
