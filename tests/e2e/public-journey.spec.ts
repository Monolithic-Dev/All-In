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

  test("dashboard routes into the canonical consent-aware journeys", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("link", { name: /create an outing/i })).toHaveAttribute("href", "/new");
    await expect(page.getByRole("link", { name: /join with an invite/i })).toHaveAttribute("href", "/join");
    await expect(page.getByText(/FIXTURE MODE|Creating a private outing/i)).toHaveCount(0);
  });

  test("integration hub clearly labels the local fallback", async ({ page }) => {
    await page.goto("/integrations");
    await expect(page.locator("main").getByText(/Demo evidence|Evidence connection/).first()).toBeVisible();
  });
});
