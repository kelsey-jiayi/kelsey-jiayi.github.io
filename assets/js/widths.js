// The typeface stretches from half to one and a half times its normal width. Safari ignores
// that stretch on a canvas, where letters are measured and redrawn, so each width in use
// gets a font name of its own. They all share one download.
export const WIDTHS = [50, 62.5, 75, 87.5, 100, 112.5, 125, 150];

export const family = (percent) => `"Anybody ${percent}", "Arial Black", sans-serif`;

export async function loadWidths() {
  const file = await fetch(new URL('../fonts/anybody.woff2', import.meta.url));
  const data = await file.arrayBuffer();
  await Promise.all(WIDTHS.map(async (percent) => {
    const face = new FontFace(`Anybody ${percent}`, data.slice(0), { weight: '100 900', stretch: `${percent}%` });
    document.fonts.add(await face.load());
  }));
}
