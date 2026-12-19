import { test, expect } from "@playwright/test";

test.describe("Vertical slice 2-context smoke", () => {
  test("host creates, invites guest via #token fragment, freezes, solves, proposes, and issues SIM- receipt", async ({
    browser,
  }) => {
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();
    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      await hostPage.goto("/");
      await hostPage.getByRole("link", { name: /create|new/i }).first().click();
      await expect(hostPage).toHaveURL(/\/new$/);

      await hostPage.getByLabel(/outing name|title/i).fill("Vertical Smoke Dinner");
      await hostPage.getByLabel(/area/i).fill("Indiranagar, Bengaluru");
      await hostPage.getByLabel(/group size/i).fill("2");
      await hostPage.getByRole("button", { name: /create/i }).click();

      await expect(hostPage).toHaveURL(/\/o\/[0-9a-f-]+$/);

      await hostPage.getByRole("button", { name: /issue invite/i }).click();
      const inviteCode = await hostPage.locator("code").first().innerText();
      expect(inviteCode.length).toBeGreaterThan(8);

      // Guest joins via #token fragment and hash is stripped from URL
      await guestPage.goto(`/join#token=${encodeURIComponent(inviteCode)}`);
      await expect(guestPage).toHaveURL(/\/join$/);
      await guestPage.getByRole("button", { name: /join/i }).click();
      await expect(guestPage).toHaveURL(/\/o\/[0-9a-f-]+$/);

      // Both submit private constraints
      await hostPage.getByRole("button", { name: /save private constraints/i }).click();
      await guestPage.getByRole("button", { name: /save private constraints/i }).click();

      // Host freezes roster, registers evidence, solves, proposes, both accept, and issues receipt
      await hostPage.getByRole("button", { name: /freeze roster/i }).click();
      await hostPage.getByRole("button", { name: /register fixture evidence/i }).click();
      await hostPage.getByRole("button", { name: /run.*solver|solve/i }).click();
      await hostPage.getByRole("button", { name: /propose/i }).click();

      await hostPage.getByRole("button", { name: /accept/i }).click();
      await guestPage.reload();
      await guestPage.getByRole("button", { name: /accept/i }).click();

      await hostPage.reload();
      await hostPage.getByRole("button", { name: /simulated receipt/i }).click();
      await expect(hostPage.getByText(/SIM-[A-Z0-9-]+/)).toBeVisible();
    } finally {
      await hostContext.close();
      await guestContext.close();
    }
  });
});
