import { test, expect } from "@playwright/test";
import { scanForPrivacyLeaks } from "@/shared/privacyCanary";

test.describe("Adversarial privacy & fragment security E2E", () => {
  test("clears #token fragment, blocks canary budget leaks in DOM/HTTP/storage, and enforces post-logout safety", async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();
    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      // 1. Host creates an occasion on /new
      await hostPage.goto("/new");
      await hostPage.getByLabel(/outing name/i).fill("Canary Privacy Dinner");
      await hostPage.getByLabel(/area/i).fill("Indiranagar, Bengaluru");
      await hostPage.getByLabel(/group size/i).fill("2");
      await hostPage.getByRole("button", { name: /continue to consent/i }).click();
      await hostPage.getByLabel(/everyone joining will be an adult/i).check();
      await hostPage.getByLabel(/permission to coordinate/i).check();
      await hostPage.getByRole("button", { name: /create/i }).click();
      await expect(hostPage).toHaveURL(/\/o\/[0-9a-f-]+$/, { timeout: 15_000 });
      await expect(hostPage.getByText("Gathering preferences")).toBeVisible({ timeout: 15_000 });

      const occasionId = hostPage.url().split("/o/")[1]!;

      const issueBtn = hostPage.getByRole("button", { name: /issue invite/i });
      await expect(issueBtn).toBeEnabled();
      await issueBtn.click();
      const inviteCodeEl = hostPage.locator("code").first();
      await expect(inviteCodeEl).toBeVisible();
      const inviteCode = (await inviteCodeEl.innerText()).trim();

      // 2. Guest opens /join#token=... and verifies fragment is cleared before redeem POST
      let redeemReferer = "";
      guestPage.on("request", (req) => {
        if (req.url().includes("/api/v1/invites/redeem")) {
          redeemReferer = req.headers()["referer"] ?? "";
        }
      });

      await guestPage.goto(`/join#token=${encodeURIComponent(inviteCode)}`);
      await expect(guestPage).toHaveURL(/\/join$/);
      const guestHash = await guestPage.evaluate(() => window.location.hash);
      expect(guestHash).toBe("");

      await guestPage.getByLabel(/adult and I agree/i).check();
      await guestPage.getByRole("button", { name: /join outing/i }).click();
      await expect(guestPage).toHaveURL(new RegExp(`/o/${occasionId}$`), {
        timeout: 15_000,
      });
      expect(redeemReferer).not.toContain(inviteCode);

      // 3. Guest submits a distinctive canary budget (777 INR -> 77700 paise)
      const budgetInput = guestPage.getByLabel(/max budget/i);
      await budgetInput.fill("777");
      const guestSaveBtn = guestPage.getByRole("button", {
        name: /save private constraints/i,
      });
      await expect(guestSaveBtn).toBeEnabled();
      await guestSaveBtn.click();
      await expect(guestPage.getByText("Constraints saved")).toBeVisible();

      // 4. Host inspects shared HTTP response, DOM, localStorage, and sessionStorage for leaks
      await hostPage.reload();
      await expect(hostPage.getByText("Gathering preferences")).toBeVisible();

      const sharedHttp = await hostPage.evaluate(async (id) => {
        const res = await fetch(`/api/v1/occasions/${id}`);
        return res.text();
      }, occasionId);

      const hostDom = await hostPage.locator("main").innerText();
      const storageDump = await hostPage.evaluate(() =>
        JSON.stringify({
          local: { ...window.localStorage },
          session: { ...window.sessionStorage },
        }),
      );

      const leaks = scanForPrivacyLeaks(["77700", "777"], {
        sharedHttp,
        hostDom,
        storageDump,
      });
      expect(leaks).toEqual([]);

      // 5. Guest logs out from /o/[id]/privacy and back-navigation cannot access /me
      await guestPage.goto(`/o/${occasionId}/privacy`);
      const logoutBtn = guestPage.getByRole("button", {
        name: /log out session/i,
      });
      await expect(logoutBtn).toBeEnabled();
      await logoutBtn.click();
      await expect(guestPage).toHaveURL(/\/$/, { timeout: 15_000 });

      const postLogoutMeStatus = await guestPage.evaluate(async (id) => {
        const res = await fetch(`/api/v1/occasions/${id}/me`);
        return res.status;
      }, occasionId);
      expect(postLogoutMeStatus).toBe(401);
    } finally {
      await Promise.allSettled([hostContext.close(), guestContext.close()]);
    }
  });
});
