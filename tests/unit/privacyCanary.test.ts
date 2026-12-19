import { describe, it, expect } from "vitest";
import * as privacyCanary from "@/shared/privacyCanary";

describe("Sentinel private budget & restriction leak scanner", () => {
  it("detects canary budget/restriction leaks across HTTP JSON, DOM, storage, and logs", () => {
    const scanForPrivacyLeaks = (
      privacyCanary as unknown as {
        scanForPrivacyLeaks?: (
          sentinels: string[],
          surfaces: Record<string, string>,
        ) => Array<{ surface: string; sentinel: string }>;
      }
    ).scanForPrivacyLeaks;

    expect(typeof scanForPrivacyLeaks).toBe("function");

    const clean = scanForPrivacyLeaks!(["77700", "777", "NO_NUTS"], {
      sharedHttp: '{"occasionId":"abc","rev":2,"state":"COLLECTING"}',
      hostDom: "Team Dinner · Indiranagar · 2/2 members",
      localStorage: "{}",
      sessionStorage: "{}",
      serverLogs: "POST /api/v1/occasions/abc/freeze 200",
    });
    expect(clean).toEqual([]);

    const leaked = scanForPrivacyLeaks!(["77700", "777", "NO_NUTS"], {
      sharedHttp: '{"budgetPaise":77700}',
      hostDom: "Guest budget 777",
      localStorage: '{"diet":"NO_NUTS"}',
      sessionStorage: "{}",
      serverLogs: "clean",
    });
    expect(leaked).toEqual([
      { surface: "sharedHttp", sentinel: "77700" },
      { surface: "sharedHttp", sentinel: "777" },
      { surface: "hostDom", sentinel: "777" },
      { surface: "localStorage", sentinel: "NO_NUTS" },
    ]);
  });
});
