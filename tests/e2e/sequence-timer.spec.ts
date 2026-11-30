import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("leader-health-language", "no"));
});

test("navigates to Tabata and runs adjusted intervals with hold and completion", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Åpne meny" }).click();
  await page.getByRole("menuitem", { name: "Tabata og tøying" }).click();
  await expect(page.getByLabel("Arbeid (sekunder)")).toHaveValue("20");
  await page.getByLabel("Arbeid (sekunder)").fill("2");
  await page.getByLabel("Hvile (sekunder)").fill("1");
  await page.getByLabel("Runder").fill("2");
  await page.clock.install();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByLabel("Runder")).toBeDisabled();
  await page.clock.runFor(2000);
  await expect(page.locator("p").filter({ hasText: "Nå:" })).toContainText("Pause");
  await page.getByRole("button", { name: "Sett på vent" }).click();
  const remaining = await page.getByLabel("sekunder", { exact: true }).textContent();
  await page.clock.runFor(5000);
  await expect(page.getByLabel("sekunder", { exact: true })).toHaveText(remaining!);
  await page.getByRole("button", { name: "Fortsett" }).click();
  await page.clock.runFor(3000);
  await expect(page.getByRole("status").filter({ hasText: /^Fullført$/ })).toBeVisible();
  await expect(page.getByLabel("Fremdrift: 100%")).toHaveJSProperty("value", 100);
  await page.getByRole("button", { name: "Nullstill" }).click();
  await expect(page.getByLabel("Runder")).toBeEnabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("shows named stretches, sides and transitions", async ({ page }) => {
  await page.goto("/sequence-timer");
  await page.getByLabel("Tøying").check();
  await page.getByLabel("Holdetid (sekunder)").fill("1");
  await page.getByLabel("Overgang (sekunder)").fill("1");
  await page.clock.install();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.locator("p").filter({ hasText: "Nå:" })).toContainText("Bakside lår – venstre");
  await expect(page.locator("p").filter({ hasText: "Neste:" })).toContainText("Bytt øvelse");
  await expect(page.locator("p").filter({ hasText: "Neste øvelse:" })).toContainText("Bakside lår – høyre");
  await page.clock.runFor(1000);
  await expect(page.locator("p").filter({ hasText: "Nå:" })).toContainText("Bytt øvelse");
  await expect(page.locator("p").filter({ hasText: "Neste:" })).toContainText("Bakside lår – høyre");
  await page.clock.runFor(8000);
  await expect(page.getByRole("status").filter({ hasText: /^Fullført$/ })).toBeVisible();
});
