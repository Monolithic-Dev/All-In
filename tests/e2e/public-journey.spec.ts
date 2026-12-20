import { expect, test } from "@playwright/test";

test.describe("public local planning journey", () => {
  test("landing offers create and join paths without registration", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Create an outing" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Join with invite" })).toBeVisible();
    await expect(page.getByText("Private constraints", { exact: true })).toBeVisible();
  });

  test("create and join screens are directly reachable", async ({ page }) => {
    await page.goto("/new");
    await expect(page.getByRole("heading", { name: /Start with the table/ })).toBeVisible();
    await page.goto("/join");
    await expect(page.getByRole("heading", { name: /Bring your constraints/ })).toBeVisible();
  });

  test("integration hub clearly labels the local fallback", async ({ page }) => {
    await page.goto("/integrations");
    await expect(page.locator("main").getByText(/Demo evidence|Evidence connection/).first()).toBeVisible();
  });
});
