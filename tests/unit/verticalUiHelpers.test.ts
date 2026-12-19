import { describe, it, expect } from "vitest";
import * as inviteFragment from "@/shared/inviteFragment";

describe("Vertical slice UI helpers: #token fragment extraction", () => {
  it("extracts token from #token=... or raw #... hash fragments without query params", () => {
    const extractInviteTokenFromHash = (
      inviteFragment as unknown as {
        extractInviteTokenFromHash?: (hash: string) => string;
      }
    ).extractInviteTokenFromHash;

    expect(typeof extractInviteTokenFromHash).toBe("function");
    expect(extractInviteTokenFromHash!("#token=abc_123_xyz")).toBe("abc_123_xyz");
    expect(extractInviteTokenFromHash!("#abc_123_xyz")).toBe("abc_123_xyz");
    expect(extractInviteTokenFromHash!("")).toBe("");
    expect(extractInviteTokenFromHash!("#foo=bar&token=t_999")).toBe("t_999");
  });
});
