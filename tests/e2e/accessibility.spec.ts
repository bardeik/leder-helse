import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = ["/", "/log", "/check-in", "/workout", "/manual-timer", "/sequence-timer", "/settings"];

for (const language of ["no", "en"]) {
  for (const route of routes) {
    test(`has no axe violations on ${route} (${language})`, async ({ page }) => {
      await page.addInitScript((lang) => {
        window.localStorage.setItem("leader-health-language", lang);
      }, language);
      await page.goto(route);
      await page.waitForLoadState("networkidle");

      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(
        results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)
      ).toEqual([]);
    });
  }
}
