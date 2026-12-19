import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import { brandMarkSvg, brandMarkViewBox } from "../src/lib/brand-mark.ts";
import { siteName } from "../src/lib/site.ts";

// Writes the favicon and the full logo (SVG and a 2048 px PNG) from src/lib/brand-mark.ts.
// Run with `pnpm generate:logo` after the mark or the name changes.
const { width, height } = brandMarkViewBox;
const placed = (x: number, y: number, w: number) =>
  brandMarkSvg("m").replace("<svg ", `<svg x="${String(x)}" y="${String(y)}" width="${String(w)}" height="${String((w * height) / width)}" `);

// The mark on the sand tile the tab strip has always shown.
const markWidth = 50;
await writeFile(
  "public/favicon.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x=".5" y=".5" width="63" height="63" rx="17" fill="#fffdf7" stroke="#e5edf1"/>${placed((64 - markWidth) / 2, (64 - (markWidth * height) / width) / 2, markWidth)}</svg>\n`,
);

// The name is set in Geist 800, as in the header, with the font embedded so the file stands alone.
const font = (await readFile("node_modules/@fontsource-variable/geist/files/geist-latin-wght-normal.woff2")).toString("base64");
const [first, second] = siteName.split(" ");
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 456 120" role="img" aria-label="${siteName}"><style>@font-face{font-family:Geist;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 900}text{font:800 44px Geist,"Segoe UI",sans-serif;letter-spacing:-1px;fill:#06316b}</style>${placed(4, 8, 160)}<text x="186" y="54">${first ?? ""}</text><text x="186" y="98">${second ?? ""}</text></svg>\n`;
await writeFile("public/logo.svg", logo);

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 456, height: 120 }, deviceScaleFactor: 2048 / 456 });
  await page.setContent(`<body style="margin:0">${logo}</body>`);
  await page.evaluate(() => document.fonts.ready);
  await page.locator("svg").first().screenshot({ path: "public/logo.png", omitBackground: true });
} finally {
  await browser.close();
}
console.log("Wrote public/favicon.svg, public/logo.svg and public/logo.png");
