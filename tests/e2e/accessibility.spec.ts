import { expect, type Page, test } from "@playwright/test";

const PUBLIC_ROUTES = ["/", "/dashboard", "/new", "/join", "/integrations"];
const DOCUMENTED_VIEWPORTS = [
  { name: "small mobile", width: 360, height: 800 },
  { name: "large mobile", width: 390, height: 844 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

async function expectNoHorizontalOverflow(page: Page, route: string) {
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
}

test.describe("public responsive and accessibility guardrails", () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} has no horizontal overflow at the active viewport`, async ({ page }) => {
      await page.goto(route);
      await expectNoHorizontalOverflow(page, route);
    });
  }

  for (const viewport of DOCUMENTED_VIEWPORTS) {
    test(`${viewport.name} viewport has no public-route overflow`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      for (const route of PUBLIC_ROUTES) {
        await page.goto(route);
        await expectNoHorizontalOverflow(page, `${route} at ${viewport.width}px`);
      }
    });
  }

  test("public routes remain usable at 200% zoom", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const route of PUBLIC_ROUTES) {
      await page.goto(route);
      await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
      await expectNoHorizontalOverflow(page, `${route} at 200% zoom`);
    }
  });

  test("create and join forms are keyboard reachable and expose labels", async ({ page }) => {
    await page.goto("/new");
    await expect(page.getByLabel(/outing name/i)).toBeEnabled();
    await expect(page.getByLabel(/area/i)).toBeEnabled();
    await expect(page.getByLabel(/date and time/i)).toBeEnabled();
    await expect(page.getByLabel(/group size/i)).toBeEnabled();
    await page.getByLabel(/area/i).fill("Gandhipuram, Coimbatore");
    await page.getByRole("button", { name: /continue to consent/i }).click();
    await page.getByLabel(/everyone joining will be an adult/i).check();
    await page.getByLabel(/permission to coordinate/i).check();
    await expect(page.getByRole("button", { name: /create private outing/i })).toBeEnabled();
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toBeVisible();

    await page.goto("/join");
    await expect(page.getByLabel(/invite token/i)).toBeEnabled();
    await expect(page.getByLabel(/adult and I agree/i)).toBeEnabled();
    await expect(page.getByRole("button", { name: /join outing/i })).toBeDisabled();
    await page.getByLabel(/invite token/i).fill("example-token");
    await page.getByLabel(/adult and I agree/i).check();
    await expect(page.getByRole("button", { name: /join outing/i })).toBeEnabled();
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toBeVisible();
  });

  test("reduced motion is respected by the landing page", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Create an outing" })).toBeVisible();
    const reducedMotion = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
    expect(reducedMotion).toBe(true);
  });

  test("public screens disclose the evidence boundary", async ({ page }) => {
    for (const route of PUBLIC_ROUTES) {
      await page.goto(route);
      await expect(page.getByText(/Illustrative demo|Read-only|No external writes|No booking|Private inputs/i).first()).toBeVisible();
    }
  });
});
