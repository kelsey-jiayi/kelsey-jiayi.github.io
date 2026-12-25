// The typeface stretches from half to one and a half times its normal width. Safari ignores
// that stretch on a canvas, where the page is redrawn for the glass ring, so each width in
// use gets a font name of its own. They all reuse the file the page has already loaded.
export const WIDTHS = [50, 62.5, 75, 87.5, 100, 112.5, 125, 150];

export const family = (percent) => `"Anybody ${percent}", "Arial Black", sans-serif`;

export async function loadWidths() {
  const file = new URL('../fonts/anybody.woff2', import.meta.url);
  await Promise.all(WIDTHS.map(async (percent) => {
    const face = new FontFace(`Anybody ${percent}`, `url(${file}) format("woff2")`, { weight: '100 900', stretch: `${percent}%` });
    document.fonts.add(await face.load());
  }));
}
