import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const shows = (page: Page, id: string) => expect(page.locator("#stage")).toHaveAttribute("data-shows", id, { timeout: 60_000 });
let wrong: string[] = [];
test.beforeEach(({ page }) => {
  wrong = [];
  page.on("pageerror", (e) => wrong.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") wrong.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) wrong.push(`${r.status()} ${r.url()}`);
  });
});
test.afterEach(() => {
  expect(wrong).toEqual([]);
});

test("finds an animal, shows it alive and keeps it in the address", async ({ page }) => {
  await page.goto("/");
  await shows(page, "clownfish");
  await expect(page.locator("#count")).toHaveText("244 animals");
  await page.locator("#search").fill("great white");
  await page.locator("#list button").first().click();
  await shows(page, "greatwhite");
  await expect(page.locator("#name")).toHaveText("Great white shark");
  await expect(page.locator("#facts")).toContainText("6.4 m");
  expect(page.url()).toContain("animal=greatwhite");
  await page.locator("#startle").click();
  await page.locator("#play").click();
  await expect(page.locator("#play")).toHaveText("Play");
});
test("reads in Japanese", async ({ page }) => {
  await page.goto("/?animal=bettared&lang=ja");
  await shows(page, "bettared");
  await expect(page.locator("#name")).toHaveText("ベタ");
  await expect(page.locator("#count")).toHaveText("244種類");
  await expect(page.locator("#search-label")).toHaveText("生き物をさがす");
});
test("the embed page shows one animal and its credits", async ({ page }) => {
  await page.goto("/embed.html?animal=manta&lang=ja");
  await shows(page, "manta");
  await expect(page.locator("kazoku-page-credits a")).toBeVisible();
});
for (const theme of ["light", "dark"])
  test(`has no accessibility faults, and no sideways scroll, in ${theme}`, async ({ page }) => {
    await page.goto(`/?theme=${theme}`);
    await shows(page, "clownfish");
    const found = await new AxeBuilder({ page }).analyze();
    expect(found.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
