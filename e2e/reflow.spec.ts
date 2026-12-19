import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 800 } });

// One page per layout that once scrolled sideways at 320px (1.4.10). Wide content belongs in its own scroll box.
const pages = [
  "/wcag-3",
  "/kryteria/1.1.1",
  "/praktyka",
  "/praktyka/wzorce/podpowiedzi",
  "/sciezki/programista/nazwy-dostepne",
  "/prawo/ustawa-2024-731/art-20",
];

for (const path of pages) {
  test(`${path} fits 320px without sideways scrolling`, async ({ page }) => {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
}
