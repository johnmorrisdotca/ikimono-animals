// The demo must never ask a lot of the machine: one frame at a time, none while paused or out of sight, no graphics memory that grows, and a canvas within its budget.
import { COUNT_SCRIPT, canvasSize, gpuObjects, readCounts } from "@johnmorrisdotca/kazoku-ui/testing";
import { expect, type Page, test } from "@playwright/test";

const shows = (page: Page, id: string) =>
  expect(page.locator(`ikimono-animal[data-view="3d"][data-shows="${id}"]`)).toBeAttached({ timeout: 60_000 });
const drew = async (page: Page, ms: number) => {
  const a = await readCounts(page);
  await page.waitForTimeout(ms);
  const b = await readCounts(page);
  return { draws: b.draws - a.draws, asked: b.rafRequests - a.rafRequests, ran: b.rafCallbacks - a.rafCallbacks };
};
test.beforeEach(async ({ page }) => {
  await page.addInitScript(COUNT_SCRIPT);
});

test("one frame waits at a time while it swims", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await shows(page, "clownfish");
  const d = await drew(page, 1500);
  expect(d.draws).toBeGreaterThan(0);
  expect(Math.abs(d.asked - d.ran)).toBeLessThanOrEqual(1);
});
test("nothing is drawn while paused", async ({ page }) => {
  await page.goto("/");
  await shows(page, "clownfish");
  await page.waitForTimeout(800);
  expect((await drew(page, 1200)).draws).toBe(0);
});
test("nothing is drawn out of sight", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await shows(page, "clownfish");
  await page.evaluate(() => {
    const e = document.createElement("div");
    e.style.height = "6000px";
    document.body.append(e);
    scrollTo(0, 6000);
  });
  await page.waitForTimeout(1200);
  expect((await drew(page, 1200)).draws).toBe(0);
});
test("changing animals gives back what they took", async ({ page }) => {
  await page.goto("/");
  await shows(page, "clownfish");
  const round = async () => {
    for (const id of ["bluetang", "greatwhite", "hermitcrab", "clownfish"]) {
      await page.locator(`#cards [data-value="${id}"]`).evaluate((card: HTMLButtonElement) => card.click());
      await shows(page, id);
    }
    await page.waitForTimeout(400);
    const c = await readCounts(page);
    return { objects: gpuObjects(c), contexts: c.contexts };
  };
  await round();
  const first = await round();
  const last = await round();
  expect(last).toEqual(first);
});
test("the canvas keeps to its budget on a 5K screen", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await page.goto("/");
  await shows(page, "clownfish");
  const s = await canvasSize(page);
  expect(s.pixels).toBeLessThanOrEqual(6_100_000);
  expect(s.side).toBeLessThanOrEqual(4096);
  await page.close();
});
