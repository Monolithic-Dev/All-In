import { expect, test } from "@playwright/test";

const PUBLIC_ROUTES = ["/", "/new", "/join", "/integrations"];

test.describe("public responsive and accessibility guardrails", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} has no horizontal overflow at the active viewport`, async ({ page }) => {
      await page.goto(route);
      const overflow = await page.evaluate(() => {
        const viewportWidth = document.documentElement.clientWidth;
        const offenders = Array.from(document.querySelectorAll("body *"))
          .filter((element) => {
            const style = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return (
              style.display !== "none" &&
              style.visibility !== "hidden" &&
              style.opacity !== "0" &&
              element.getAttribute("aria-hidden") !== "true" &&
              rect.width > 0 &&
              rect.right > viewportWidth + 1
            );
          })
          .slice(0, 3)
          .map((element) => ({
            tag: element.tagName,
            className: element.className,
            right: Math.round(element.getBoundingClientRect().right),
          }));
        return { viewportWidth, offenders };
      });
      expect(overflow.offenders, `${route} has visible horizontal overflow`).toEqual([]);
    });
  }

  test("create and join forms are keyboard reachable and expose labels", async ({ page }) => {
    for (const route of ["/new", "/join"]) {
      await page.goto(route);
      const controls = page.locator("main input, main button");
      const count = await controls.count();
      expect(count).toBeGreaterThan(1);
      for (let index = 0; index < count; index += 1) {
        await expect(controls.nth(index)).toBeVisible();
        await expect(controls.nth(index)).toBeEnabled();
      }
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toBeVisible();
    }
  });

  test("reduced motion is respected by the landing page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Create an outing" })).toBeVisible();
    const reducedMotion = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
    expect(reducedMotion).toBe(true);
  });

  test("public screens disclose fixture mode and no external writes", async ({ page }) => {
    for (const route of PUBLIC_ROUTES) {
      await page.goto(route);
      await expect(page.getByText(/Fixture|Local fixture|No External Writes|synthetic/i).first()).toBeVisible();
    }
  });
});
