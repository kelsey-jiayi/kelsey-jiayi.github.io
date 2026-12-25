// What every page shares: the paper grain, the stretching names and the glass ring.
import { createMirror, makeGrain } from './mirror.js';
import { createRing } from './ring.js';
import { createName } from './name.js';
import { loadWidths } from './widths.js';

export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => [...document.querySelectorAll(selector)];
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const grain = makeGrain();
document.documentElement.style.setProperty('--grain', `url(${grain.toDataURL()})`);
document.body.classList.add('grain');
// Controls that need this script start hidden. The demos look after their own.
$$('[hidden]:not(.demo *)').forEach((node) => { node.hidden = false; });

export const mirror = createMirror(grain);
const titles = $$('.name');
const names = titles.map((title) => {
  let changed = () => {};
  const name = createName(title, () => changed());
  mirror.add(title.parentElement, { skip: [title] });
  changed = mirror.add(title, { paint: name.paint }).refresh;
  // Before the page is first shown, then whenever the space changes, such as when the font arrives.
  name.layout();
  new ResizeObserver(() => name.layout()).observe(title);
  if (!still) {
    const lean = (event) => name.lean(event.clientX, event.clientY);
    title.addEventListener('pointermove', lean);
    title.addEventListener('pointerdown', lean);
  }
  return name;
});

// Call once the page has told the mirror about its other parts.
export async function startRing() {
  await loadWidths().catch(() => {});
  let ring = null;
  try {
    ring = createRing({ mirror, names: titles, resting: names[0].middle, still });
  } catch (error) {
    console.warn('The ring needs WebGL; the page works without it.', error);
  }
  const fit = () => {
    names.forEach((name) => name.layout());
    if (ring) ring.resize();
    mirror.refreshAll();
  };
  new ResizeObserver(fit).observe(document.body);
  addEventListener('resize', fit);
}
