import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem("leader-health-language", "no");
  });
});

test("manually logs timed stretching and interval workouts without changing strength or walk goals", async ({
  page
}) => {
  await page.goto("/log");

  const stretchDuration = page.getByLabel("Tøying, varighet (minutter)");
  const addStretch = page.getByRole("button", { name: "+ Logg tøying" });
  await stretchDuration.fill("0");
  await expect(addStretch).toBeDisabled();
  await stretchDuration.fill("15");
  await addStretch.click();
  await expect(page.locator(".log-workouts-item").filter({ hasText: "Tøying" })).toContainText("(15m)");

  await page.getByLabel("Tabata/intervall, varighet (minutter)").fill("20");
  await page.getByRole("button", { name: "+ Logg Tabata/intervall" }).click();
  await expect(page.locator(".log-workouts-item").filter({ hasText: "Tabata/intervalløkt" })).toContainText(
    "(20m)"
  );

  await page.reload();
  await expect(page.locator(".log-workouts-item").filter({ hasText: "Tøying" })).toContainText("(15m)");
  await expect(page.locator(".log-workouts-item").filter({ hasText: "Tabata/intervalløkt" })).toContainText(
    "(20m)"
  );

  await page.goto("/");
  await expect(page.locator(".dashboard-summary-item").filter({ hasText: "Styrkeøkter" })).toContainText("0 av 2");
  await expect(page.locator(".dashboard-summary-item").filter({ hasText: "Gåturer" })).toContainText("0 av 5");
});
