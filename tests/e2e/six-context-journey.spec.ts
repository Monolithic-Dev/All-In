import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";

async function issueInvite(hostPage: Page) {
  const issueButton = hostPage.getByRole("button", { name: /issue invite/i });
  const existingCodes = hostPage.locator("code");
  const existingCount = await existingCodes.count();
  const previousCode = existingCount > 0 ? (await existingCodes.last().innerText()).trim() : null;
  await expect(issueButton).toBeEnabled();
  await issueButton.click();
  const inviteCodeElement = hostPage.locator("code").last();
  await expect(inviteCodeElement).toBeVisible();
  if (previousCode) await expect(inviteCodeElement).not.toHaveText(previousCode);
  const inviteCode = (await inviteCodeElement.innerText()).trim();
  expect(inviteCode.length).toBeGreaterThan(8);
  return inviteCode;
}

async function joinMember(browser: Browser, inviteCode: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`/join#token=${encodeURIComponent(inviteCode)}`);
  await expect(page).toHaveURL(/\/join$/);
  await expect(page.getByLabel(/invite token/i)).toHaveValue(inviteCode);
  await page.getByLabel(/adult and I agree/i).check();
  await page.getByRole("button", { name: /join outing/i }).click();
  try {
    await page.waitForURL(/\/o\/[0-9a-f-]+$/, { timeout: 15_000 });
  } catch {
    throw new Error(`Invite redemption failed: ${await page.locator("body").innerText()}`);
  }
  await expect(page.getByText("Gathering preferences")).toBeVisible();
  return { context, page };
}

async function runSolverUntilCandidate(page: Page) {
  const runButton = page.getByRole("button", { name: /run.*solver/i });
  const proposeButton = page.getByRole("button", { name: /propose candidate/i });

  // The domain intentionally rate-limits a distinct solve snapshot for 60s.
  // A repair creates a new snapshot, so this rehearsal waits for the explicit
  // message after the request completes and retries the same user action once.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await runButton.click();
    try {
      await expect(proposeButton).toBeVisible({ timeout: 10_000 });
      return;
    } catch (error) {
      // The cooldown is rendered as page status copy, not consistently as a
      // role=alert node across the fixture and production layouts.
      const bodyText = await page.locator("body").innerText();
      const message = bodyText.match(/Please wait \d+ seconds? before running the solver again\./i)?.[0] ?? "";
      const seconds = Number(message.match(/(\d+) seconds?/i)?.[1] ?? NaN);
      if (!Number.isFinite(seconds)) {
        throw new Error(
          `Solver returned no candidate and no retry window. Message: ${message || "none"}. Body: ${bodyText}`,
          { cause: error },
        );
      }
      await page.waitForTimeout((seconds + 1) * 1_000);
    }
  }
  await expect(proposeButton).toBeVisible({ timeout: 10_000 });
}

test.describe("six-context canonical fixture journey", () => {
  test("host plus five independent members reach one simulated receipt", async ({ browser }) => {
    test.setTimeout(180_000);
    const hostContext = await browser.newContext();
    const hostPage = await hostContext.newPage();
    const memberContexts: Array<{ context: BrowserContext; page: Page }> = [];

    try {
      await hostPage.goto("/new");
      await hostPage.getByLabel(/outing name/i).fill("Six Context Fixture Dinner");
      await hostPage.getByLabel(/area/i).fill("Indiranagar, Bengaluru");
      await hostPage.getByLabel(/group size/i).fill("6");
      await hostPage.getByRole("button", { name: /continue to consent/i }).click();
      await hostPage.getByLabel(/everyone joining will be an adult/i).check();
      await hostPage.getByLabel(/permission to coordinate/i).check();
      await hostPage.getByRole("button", { name: /create/i }).click();
      await expect(hostPage).toHaveURL(/\/o\/[0-9a-f-]+$/);
      await expect(hostPage.getByText("Gathering preferences")).toBeVisible();

      for (let index = 0; index < 5; index += 1) {
        const inviteCode = await issueInvite(hostPage);
        memberContexts.push(await joinMember(browser, inviteCode));
      }

      const pages = [hostPage, ...memberContexts.map(({ page }) => page)];
      for (const page of pages) {
        const saveButton = page.getByRole("button", { name: /save private constraints/i });
        await expect(saveButton).toBeEnabled();
        await saveButton.click();
        await expect(page.getByText("Constraints saved")).toBeVisible();
      }

      await hostPage.getByRole("button", { name: /freeze roster/i }).click();
      await expect(hostPage.getByText("Ready to build a plan")).toBeVisible();
      await hostPage.getByRole("button", { name: /register evidence/i }).click();
      await expect(hostPage.getByText("Evidence batch ready")).toBeVisible();
      await runSolverUntilCandidate(hostPage);
      const proposeButton = hostPage.getByRole("button", { name: /propose candidate/i });
      await proposeButton.click();
      await expect(hostPage.getByText("Plan ready for review")).toBeVisible();

      for (const page of pages) {
        await page.reload();
        await expect(page.getByText("Plan ready for review")).toBeVisible();
        const acceptButton = page.getByRole("button", { name: /accept plan/i });
        await expect(acceptButton).toBeEnabled();
        await acceptButton.scrollIntoViewIfNeeded();
        await acceptButton.click();
        await expect(page.getByText(/your decision:\s*accept/i)).toBeVisible();
      }

      await hostPage.reload();
      await expect(hostPage.getByText("Everyone has agreed")).toBeVisible({ timeout: 15_000 });
      const receiptButton = hostPage.getByRole("button", { name: /issue simulated receipt/i });
      await expect(receiptButton).toBeEnabled();
      await receiptButton.scrollIntoViewIfNeeded();
      await receiptButton.click();
      await expect(hostPage.getByText(/SIM-[A-Z0-9-]+/)).toBeVisible({ timeout: 15_000 });
    } finally {
      await Promise.allSettled([
        hostContext.close(),
        ...memberContexts.map(({ context }) => context.close()),
      ]);
    }
  });

  test("repairs a superseded plan across six independent contexts", async ({ browser }) => {
    test.setTimeout(240_000);
    const hostContext = await browser.newContext();
    const hostPage = await hostContext.newPage();
    const memberContexts: Array<{ context: BrowserContext; page: Page }> = [];

    try {
      await hostPage.goto("/new");
      await hostPage.getByLabel(/outing name/i).fill("Six Context Repair Dinner");
      await hostPage.getByLabel(/area/i).fill("Indiranagar, Bengaluru");
      await hostPage.getByLabel(/group size/i).fill("6");
      await hostPage.getByRole("button", { name: /continue to consent/i }).click();
      await hostPage.getByLabel(/everyone joining will be an adult/i).check();
      await hostPage.getByLabel(/permission to coordinate/i).check();
      await hostPage.getByRole("button", { name: /create/i }).click();
      await expect(hostPage).toHaveURL(/\/o\/[0-9a-f-]+$/);

      for (let index = 0; index < 5; index += 1) {
        memberContexts.push(await joinMember(browser, await issueInvite(hostPage)));
      }
      const pages = [hostPage, ...memberContexts.map(({ page }) => page)];
      for (const page of pages) {
        await page.getByRole("button", { name: /save private constraints/i }).click();
        await expect(page.getByText("Constraints saved")).toBeVisible();
      }

      await hostPage.getByRole("button", { name: /freeze roster/i }).click();
      await expect(hostPage.getByText("Ready to build a plan")).toBeVisible();
      await hostPage.getByRole("button", { name: /register evidence/i }).click();
      await expect(hostPage.getByText("Evidence batch ready")).toBeVisible();
      await runSolverUntilCandidate(hostPage);
      await hostPage.getByRole("button", { name: /propose candidate/i }).click();
      await expect(hostPage.getByText("Plan ready for review")).toBeVisible();
      for (const page of pages) {
        await page.reload();
        await expect(page.getByText("Plan ready for review")).toBeVisible();
        const acceptButton = page.getByRole("button", { name: /accept plan/i });
        await expect(acceptButton).toBeEnabled();
        await acceptButton.scrollIntoViewIfNeeded();
        await acceptButton.click();
        await expect(page.getByText(/your decision:\s*accept/i)).toBeVisible();
      }
      await hostPage.reload();
      await expect(hostPage.getByText("Everyone has agreed")).toBeVisible();
      await hostPage.getByRole("button", { name: /issue simulated receipt/i }).click();
      await expect(hostPage.getByText(/SIM-[A-Z0-9-]+/)).toBeVisible();

      const occasionUrl = hostPage.url();
      const occasionId = occasionUrl.match(/\/o\/([0-9a-f-]+)$/)?.[1];
      expect(occasionId).toBeTruthy();
      await hostPage.goto(`/o/${occasionId}/evidence`);
      await hostPage.getByRole("button", { name: /simulate evidence change/i }).click();
      await expect(hostPage.getByText(/replacement demo evidence batch was created/i)).toBeVisible();
      await hostPage.goto(`/o/${occasionId}`);
      await expect(hostPage.getByText("Needs a fresh review")).toBeVisible();
      await hostPage.getByRole("button", { name: /start repair/i }).click();
      await expect(hostPage.getByText("Ready to build a plan")).toBeVisible();

      await hostPage.getByRole("button", { name: /register evidence/i }).click();
      await expect(hostPage.getByText("Evidence batch ready")).toBeVisible();
      await runSolverUntilCandidate(hostPage);
      await hostPage.getByRole("button", { name: /propose candidate/i }).click();
      await expect(hostPage.getByText("Plan ready for review")).toBeVisible();
      for (const page of pages) {
        await page.reload();
        await expect(page.getByText("Plan ready for review")).toBeVisible();
        const acceptButton = page.getByRole("button", { name: /accept plan/i });
        await expect(acceptButton).toBeEnabled();
        await acceptButton.scrollIntoViewIfNeeded();
        await acceptButton.click();
        await expect(page.getByText(/your decision:\s*accept/i)).toBeVisible();
      }
      await hostPage.reload();
      await expect(hostPage.getByText("Everyone has agreed")).toBeVisible();
      await hostPage.getByRole("button", { name: /issue simulated receipt/i }).click();
      await expect(hostPage.getByText(/SIM-[A-Z0-9-]+/)).toBeVisible();
    } finally {
      await Promise.allSettled([hostContext.close(), ...memberContexts.map(({ context }) => context.close())]);
    }
  });
});
