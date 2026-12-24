// Group invented shoppers with a real k-means that runs in the browser, and show how
// often fresh starts lead to the same groups.
import { h, svg, seeded, frame, choice, calm, wait } from './util.js';
import { kmeans, repeatability } from './kmeans.js';

const COLOURS = [1, 2, 3, 4, 5].map((group) => `var(--group-${group})`);
const SIZES = [2, 3, 4, 5];
const TRIES = 12;

export function shoppers() {
  const random = seeded(5);
  const bell = () => (random() + random() + random() + random() - 2) / 2;
  const clumps = [[0.25, 0.74, 100], [0.76, 0.77, 95], [0.24, 0.25, 95], [0.75, 0.24, 90]];
  return clumps.flatMap(([x, y, n]) =>
    Array.from({ length: n }, () => [x + bell() * 0.33, y + bell() * 0.36]
      .map((v) => Math.min(0.98, Math.max(0.02, v)))));
}

const describe = ([x, y]) => [
  x < 0.42 ? 'price first' : x > 0.58 ? 'quality first' : 'mixed on price',
  y < 0.42 ? 'buys on impulse' : y > 0.58 ? 'plans ahead' : 'mixed on planning',
].join(', ');

export default function segments(root) {
  const points = shoppers();
  const random = seeded(Date.now());
  const scores = new Map();
  let k = 3;
  let turn = 0;
  let shown;

  const body = frame(root, 'Find the groups',
    'Each dot is an invented shopper. Choose how many groups to look for, then start again a few times: good groups keep coming back.');

  const dots = points.map(() => svg('circle', { r: 4 }));
  const badges = COLOURS.map((colour, i) => svg('g', { class: 'badge' },
    svg('circle', { r: 13, stroke: colour }),
    svg('text', { 'text-anchor': 'middle', dy: '0.35em' }, String(i + 1))));
  const plot = svg('svg', { class: 'plot', 'aria-hidden': 'true' }, dots, badges);
  const legend = h('ul', { class: 'groups' });
  const score = h('strong', {});
  const meter = h('i', {});
  const verdict = h('p', { class: 'demo-status', 'aria-live': 'polite' });

  body.append(
    h('div', { class: 'controls controls-end' },
      choice('Groups', SIZES.map(String), SIZES.indexOf(k), (i) => { k = SIZES[i]; run(); }),
      h('button', { type: 'button', class: 'action', onclick: run }, 'Start again')),
    h('div', { class: 'plot-box' },
      h('span', { class: 'axis axis-top' }, '↑ Plans ahead'),
      h('span', { class: 'axis axis-bottom' }, '↓ Buys on impulse'),
      h('span', { class: 'axis axis-left' }, '← Price first'),
      h('span', { class: 'axis axis-right' }, 'Quality first →'),
      plot),
    h('div', { class: 'groups-foot' },
      legend,
      h('div', { class: 'repeat' },
        h('p', { class: 'tile' }, h('span', {}, `Agreement across ${TRIES} fresh starts`), score),
        h('span', { class: 'rank-track' }, meter),
        verdict)));

  function draw() {
    const { width, height } = plot.getBoundingClientRect();
    if (!width || !shown) return;
    plot.setAttribute('viewBox', `0 0 ${width} ${height}`);
    const place = ([x, y]) => `translate(${(x * width).toFixed(1)}px, ${((1 - y) * height).toFixed(1)}px)`;
    points.forEach((p, i) => {
      dots[i].style.transform = place(p);
      dots[i].style.fill = COLOURS[shown.order[shown.labels[i]]];
    });
    badges.forEach((badge, i) => {
      const centre = shown.centres[shown.order.indexOf(i)];
      badge.style.opacity = centre ? 1 : 0;
      if (centre) badge.style.transform = place(centre);
    });
  }

  async function run() {
    turn += 1;
    const mine = turn;
    const size = k;
    const steps = kmeans(points, size, random);
    const last = steps.at(-1);
    // Number the groups by position, so the same group keeps its number and colour.
    const angle = ([x, y]) => Math.atan2(y - 0.5, x - 0.5);
    const ranked = last.centres.map((_, i) => i).sort((a, b) => angle(last.centres[b]) - angle(last.centres[a]));
    const order = last.centres.map((_, i) => ranked.indexOf(i));

    legend.replaceChildren(...ranked.map((c, i) => {
      const share = Math.round((last.labels.filter((label) => label === c).length / points.length) * 100);
      const dot = h('i', {});
      dot.style.background = COLOURS[i];
      return h('li', {}, dot, h('b', {}, `${i + 1} · ${share}%`), ` ${describe(last.centres[c])}`);
    }));
    if (!scores.has(size)) scores.set(size, repeatability(points, size, TRIES, seeded(21)));
    const percent = Math.round(scores.get(size) * 100);
    score.textContent = `${percent}%`;
    meter.style.width = `${percent}%`;
    verdict.textContent = percent >= 95
      ? `${size} groups come back almost every time, so they are worth naming.`
      : `With ${size} groups, the answer depends on where you start. Try another number.`;

    for (const step of calm ? [last] : steps) {
      if (mine !== turn) return;
      shown = { ...step, order };
      draw();
      await wait(280);
    }
  }

  new ResizeObserver(draw).observe(plot);
  run();
}
