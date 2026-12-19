/**
 * The logo's bars as one SVG string: cyan, mint, a pink-to-violet bar, a short tilted violet
 * capsule and orange. The single source for the header and footer (BrandMark), the share
 * images (scripts/generate-social.ts) and the favicon and logo files (scripts/generate-logo.ts).
 *
 * `prefix` keeps the gradient ids unique when the mark appears more than once on a page.
 * The viewBox is 136 × 88; each `.bar` shape can be animated on its own.
 */
export const brandMarkViewBox = { width: 136, height: 88 } as const;

export function brandMarkSvg(prefix: string): string {
  const id = (name: string) => `${prefix}-${name}`;
  const gradient = (name: string, stops: readonly (readonly [number, string])[]) =>
    `<linearGradient id="${id(name)}" x1="0" y1="0" x2="0" y2="1">${stops.map(([offset, color]) => `<stop offset="${String(offset)}" stop-color="${color}"/>`).join("")}</linearGradient>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${String(brandMarkViewBox.width)} ${String(brandMarkViewBox.height)}" aria-hidden="true" focusable="false"><defs>${[
    gradient("cyan", [[0, "#62dcff"], [0.45, "#14c6ff"], [1, "#0ac2fb"]]),
    gradient("mint", [[0, "#8ef0c6"], [1, "#5ee5b4"]]),
    gradient("pink", [[0, "#ec4fd2"], [1, "#e563d6"]]),
    gradient("violet", [[0, "#6a40cf"], [1, "#8a3ec6"]]),
    gradient("capsule", [[0, "#b453d6"], [0.55, "#7a3ec8"], [1, "#7034cc"]]),
    gradient("orange", [[0, "#ffb767"], [1, "#ffaa55"]]),
  ].join("")}<clipPath id="${id("clip")}"><rect x="59" width="24" height="84" rx="12"/></clipPath></defs>` +
    `<rect class="bar" width="24" height="84" rx="12" fill="url(#${id("cyan")})"/>` +
    `<rect class="bar" x="29.5" width="24" height="84" rx="12" fill="url(#${id("mint")})"/>` +
    `<g class="bar" clip-path="url(#${id("clip")})"><rect x="59" width="24" height="84" fill="url(#${id("violet")})"/><path d="M57 0H85V50Q71 60 57 50Z" fill="url(#${id("pink")})"/></g>` +
    `<g class="bar"><rect x="83" y="20" width="22" height="55" rx="11" transform="rotate(-13 94 47.5)" fill="url(#${id("capsule")})"/></g>` +
    `<rect class="bar" x="107" width="24" height="84" rx="12" fill="url(#${id("orange")})"/></svg>`;
}
