import { test, expect } from "@playwright/test";

test.describe("Vertical slice 2-context smoke", () => {
  test("host creates, invites guest via #token fragment, freezes, solves, proposes, and issues SIM- receipt", async ({
    browser,
  }) => {
    test.setTimeout(90_000);
    const hostContext = await browser.newContext();
    const guestContext = await browser.newContext();
    const hostPage = await hostContext.newPage();
    const guestPage = await guestContext.newPage();

    try {
      await hostPage.goto("/");
      await hostPage.getByRole("link", { name: "Create an outing" }).click();
      await expect(hostPage).toHaveURL(/\/new$/);

      await hostPage.getByLabel(/outing name/i).fill("Vertical Smoke Dinner");
      await hostPage.getByLabel(/area/i).fill("Indiranagar, Bengaluru");
      await hostPage.getByLabel(/group size/i).fill("2");
      await hostPage.getByRole("button", { name: /continue to consent/i }).click();
      await hostPage.getByLabel(/everyone joining will be an adult/i).check();
      await hostPage.getByLabel(/permission to coordinate/i).check();
      await hostPage.getByRole("button", { name: /create/i }).click();

      await expect(hostPage).toHaveURL(/\/o\/[0-9a-f-]+$/);
      await expect(hostPage.getByText("Gathering preferences")).toBeVisible();

      const issueBtn = hostPage.getByRole("button", { name: /issue invite/i });
      await expect(issueBtn).toBeEnabled();
      await issueBtn.click();
      const inviteCodeEl = hostPage.locator("code").first();
      await expect(inviteCodeEl).toBeVisible();
      const inviteCode = (await inviteCodeEl.innerText()).trim();
      expect(inviteCode.length).toBeGreaterThan(8);

      // Guest joins via #token fragment and hash is stripped from URL
      await guestPage.goto(`/join#token=${encodeURIComponent(inviteCode)}`);
      await expect(guestPage).toHaveURL(/\/join$/);
      await expect(guestPage.getByLabel(/invite token/i)).toHaveValue(inviteCode);
      await guestPage.getByLabel(/adult and I agree/i).check();
      await guestPage.getByRole("button", { name: /join outing/i }).click();
      await expect(guestPage).toHaveURL(/\/o\/[0-9a-f-]+$/);
      await expect(guestPage.getByText("Gathering preferences")).toBeVisible();

      // Both submit private constraints once CSRF token is hydrated
      const hostSaveBtn = hostPage.getByRole("button", {
        name: /save private constraints/i,
      });
      await expect(hostSaveBtn).toBeEnabled();
      await hostSaveBtn.click();
      await expect(hostPage.getByText("Constraints saved")).toBeVisible();

      const guestSaveBtn = guestPage.getByRole("button", {
        name: /save private constraints/i,
      });
      await expect(guestSaveBtn).toBeEnabled();
      await guestSaveBtn.click();
      await expect(guestPage.getByText("Constraints saved")).toBeVisible();

      // Host freezes roster, registers evidence batch, solves, and proposes candidate
      await hostPage.getByRole("button", { name: /freeze roster/i }).click();
      await expect(hostPage.getByText("Ready to build a plan")).toBeVisible();

      await hostPage
        .getByRole("button", { name: /register evidence/i })
        .click();
      await expect(hostPage.getByText("Evidence batch ready")).toBeVisible();

      await hostPage.getByRole("button", { name: /run.*solver/i }).click();
      const proposeBtn = hostPage.getByRole("button", {
        name: /propose candidate/i,
      });
      await expect(proposeBtn).toBeVisible();
      await proposeBtn.click();
      await expect(hostPage.getByText("Plan ready for review")).toBeVisible();

      // Both accept the active proposal revision
      const hostAcceptBtn = hostPage.getByRole("button", { name: /accept plan/i });
      await expect(hostAcceptBtn).toBeEnabled();
      await hostAcceptBtn.scrollIntoViewIfNeeded();
      await hostAcceptBtn.click();
      await expect(hostPage.getByText(/your decision:\s*accept/i)).toBeVisible();

      await guestPage.reload();
      await expect(guestPage.getByText("Plan ready for review")).toBeVisible();
      const guestAcceptBtn = guestPage.getByRole("button", { name: /accept plan/i });
      await expect(guestAcceptBtn).toBeEnabled();
      await guestAcceptBtn.scrollIntoViewIfNeeded();
      await guestAcceptBtn.click();
      await expect(guestPage.getByText(/your decision:\s*accept/i)).toBeVisible();

      // Host reloads to see READY_SIM and issues simulated SIM- receipt
      await hostPage.reload();
      await expect(hostPage.getByText("Everyone has agreed")).toBeVisible();
      const receiptBtn = hostPage.getByRole("button", {
        name: /issue simulated receipt/i,
      });
      await expect(receiptBtn).toBeEnabled();
      await receiptBtn.scrollIntoViewIfNeeded();
      await receiptBtn.click();
      await expect(hostPage.getByText(/SIM-[A-Z0-9-]+/)).toBeVisible();
    } finally {
      await Promise.allSettled([hostContext.close(), guestContext.close()]);
    }
  });
});
