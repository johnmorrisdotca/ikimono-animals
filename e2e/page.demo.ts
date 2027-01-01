import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { cutOuts } from "./cut-outs.ts";

const shows = (page: Page, id: string) =>
  expect(page.locator(`ikimono-animal[data-view="3d"][data-shows="${id}"]`)).toBeAttached({ timeout: 60_000 });
let wrong: string[] = [];
test.beforeEach(({ page }) => {
  wrong = [];
  page.on("pageerror", (error) => wrong.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") wrong.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) wrong.push(`${response.status()} ${response.url()}`);
  });
});
test.afterEach(() => {
  expect(wrong).toEqual([]);
});

test("the cut-outs keep their size, opacity and colours", async ({ page }) => {
  await page.goto("/");
  for (const [id, width, height, digest, grid] of cutOuts) {
    const actual = await page.evaluate(async (name) => {
      const response = await fetch(`/assets/fish/${name}.webp`);
      const file = await response.blob();
      const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      const picture = await createImageBitmap(file);
      const { width, height } = picture;
      const context = new OffscreenCanvas(width, height).getContext("2d")!;
      context.drawImage(picture, 0, 0);
      picture.close();
      const pixels = new Uint32Array(context.getImageData(0, 0, width, height).data.buffer);
      const grid = new Uint32Array(12);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const cell = Math.floor((4 * x) / width) + 4 * Math.floor((3 * y) / height);
          const pixel = pixels[y * width + x];
          const alpha = pixel >>> 24;
          // Canvas rounds translucent colours. The file digest covers those too.
          grid[cell] = Math.imul(grid[cell] ^ (alpha === 255 ? pixel : alpha), 16777619);
        }
      }
      return { width, height, digest: btoa(String.fromCharCode(...new Uint8Array(hash))), grid: Array.from(grid) };
    }, id);
    expect(actual, id).toEqual({ width, height, digest, grid });
  }
});
test("finds an animal, shows it alive and gives it an address of its own", async ({ page }) => {
  await page.goto("/");
  await shows(page, "clownfish");
  await expect(page.locator("#result-count")).toHaveText("244 of 244 animals");
  await page.locator("#find").fill("great white");
  await page.locator("#cards button:visible").first().click();
  await shows(page, "greatwhite");
  await expect(page.locator("#facts-name")).toHaveText("Great white shark");
  await expect(page.locator("#facts")).toContainText("6.4 m");
  expect(new URL(page.url()).pathname).toBe("/greatwhite/");
  await page.reload();
  // the browser keeps the place in the page, which on a phone is below the animal, and nothing is drawn out of sight
  await page.locator("#scene").scrollIntoViewIfNeeded();
  await shows(page, "greatwhite");
});
test("the filters count what they would leave, and clear", async ({ page }) => {
  await page.goto("/?kind=fresh");
  const all = await page.locator("#cards button").count();
  const fresh = Number(await page.locator('#kind [data-value="fresh"] .choice-count').textContent());
  await expect(page.locator("#cards button:not([hidden])")).toHaveCount(fresh);
  await page.locator("#filters").click();
  await page.locator('#size [data-value="over200"]').click();
  const both = Number(await page.locator('#size [data-value="over200"] .choice-count').textContent());
  await expect(page.locator("#cards button:not([hidden])")).toHaveCount(both);
  await page.locator('#sort [data-value="size"]').click();
  expect(new URL(page.url()).search).toBe("?kind=fresh&size=over200&sort=size");
  await page.locator("#clear-filters").click();
  await expect(page.locator("#cards button:not([hidden])")).toHaveCount(all);
});
test("the settings work, reach the address and the code, and reset", async ({ page }) => {
  await page.goto("/manta/");
  await shows(page, "manta");
  const scene = page.locator("#scene");
  await expect(page.locator("#play")).toHaveText("Play"); // the test asks for less motion
  await page.locator("#startle").click();
  await expect(page.locator("#play")).toHaveText("Pause");
  await page.locator("#play").click();
  await page.locator("#count").fill("4");
  await expect(scene).toHaveAttribute("count", "4");
  await page.locator('#grounds [data-value="none"]').click();
  await expect(scene).toHaveAttribute("background", "none");
  await expect(page.locator("#import")).toContainText('animal="manta" count="4" background="none"');
  expect(new URL(page.url()).search).toBe("?count=4&background=none");
  await page.locator("#reset").click();
  await expect(scene).not.toHaveAttribute("count");
  expect(new URL(page.url()).search).toBe("");
});
test("reads in Japanese", async ({ page }) => {
  await page.goto("/bettared/?lang=ja");
  await shows(page, "bettared");
  await expect(page.locator("#facts-name")).toHaveText("ベタ");
  await expect(page.locator("#scene")).toHaveAttribute("aria-label", "ベタ");
  await expect(page.locator("#result-count")).toHaveText("244種類中244種類");
  await expect(page.locator("#details-h")).toHaveText("詳しい情報");
});
test("without 3D the picture stays and the page says so", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/clownfish/");
  await expect(page.locator("#no3d")).toBeVisible();
  await expect(page.locator('#scene[data-view="picture"]')).toBeAttached();
  wrong = wrong.filter((text) => !/WebGL/.test(text));
});
test("the embed panel writes the code of the animal picked", async ({ page }) => {
  await page.goto("/use/");
  await expect(page.locator("#panel img.preview")).toBeVisible();
  await page.goto("/embed.html?animal=manta&lang=ja&count=2");
  await shows(page, "manta");
  await expect(page.locator("#name")).toHaveText("ナンヨウマンタ");
  await expect(page.locator("kazoku-page-credits").getByRole("link").first()).toBeVisible();
});
for (const theme of ["light", "dark"])
  for (const path of ["", "sources/", "use/"])
    test(`/${path} has no accessibility faults and no sideways scroll, in ${theme}`, async ({ page }) => {
      await page.goto(`/${path}?theme=${theme}`);
      if (!path) await shows(page, "clownfish");
      const found = await new AxeBuilder({ page }).analyze();
      expect(found.violations.map((one) => `${one.id}: ${one.nodes.map((node) => node.target).join(" | ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
