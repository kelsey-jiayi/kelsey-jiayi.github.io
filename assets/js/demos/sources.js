// Rank invented data providers by what matters to you, then apply a rule that no score
// can make up for.
import { h, frame } from './util.js';

const CRITERIA = [['cost', 'Low cost'], ['coverage', 'Coverage'], ['reliability', 'Reliability']];

const SOURCES = [
  { name: 'Source A', cost: 4, coverage: 9, reliability: 9, reviews: true },
  { name: 'Source B', cost: 7, coverage: 8, reliability: 6, reviews: true },
  { name: 'Source C', cost: 9, coverage: 7, reliability: 8, reviews: false },
  { name: 'Source D', cost: 9, coverage: 4, reliability: 5, reviews: true },
  { name: 'Source E', cost: 5, coverage: 6, reliability: 9, reviews: true },
];

export default function sources(root) {
  const weights = { cost: 5, coverage: 5, reliability: 5 };
  let mustPass = false;

  const body = frame(root, 'Choose a data source',
    'Five invented providers, scored out of 10. Move the sliders to say what matters most, then switch on the rule.');

  const sliders = CRITERIA.map(([key, label]) => {
    const value = h('output', {}, String(weights[key]));
    return h('label', { class: 'slider' },
      h('span', {}, label, value),
      h('input', {
        type: 'range', min: 0, max: 10, value: weights[key],
        oninput: (event) => {
          weights[key] = Number(event.target.value);
          value.textContent = event.target.value;
          update();
        },
      }));
  });

  const rows = SOURCES.map((source) => {
    const bar = h('i', {});
    const score = h('strong', {});
    const note = h('small', {});
    const row = h('li', { class: 'rank' },
      h('span', { class: 'rank-name' }, source.name, note),
      h('span', { class: 'rank-track' }, bar),
      score);
    return { source, row, bar, score, note };
  });
  const verdict = h('p', { class: 'demo-status', 'aria-live': 'polite' });

  body.append(
    h('div', { class: 'sliders' }, sliders),
    h('label', { class: 'switch' },
      h('input', { type: 'checkbox', role: 'switch', onchange: (event) => { mustPass = event.target.checked; update(); } }),
      h('span', {}, 'Must cover online reviews')),
    h('ol', { class: 'ranking' }, rows.map(({ row }) => row)),
    verdict);

  function scoreOf(source) {
    const total = CRITERIA.reduce((sum, [key]) => sum + weights[key], 0);
    return CRITERIA.reduce((sum, [key]) => sum + source[key] * (total ? weights[key] / total : 1 / 3), 0);
  }

  function update() {
    const scored = rows
      .map((item) => ({ ...item, value: scoreOf(item.source), out: mustPass && !item.source.reviews }))
      .sort((a, b) => a.out - b.out || b.value - a.value);
    scored.forEach(({ source, row, bar, score, note, value, out }, place) => {
      row.style.transform = `translateY(${place * 100}%)`;
      row.classList.toggle('out', out);
      row.classList.toggle('lead', place === 0);
      bar.style.width = `${value * 10}%`;
      score.textContent = value.toFixed(1);
      note.textContent = out
        ? '✕ No review data'
        : `Low cost ${source.cost} · Coverage ${source.coverage} · Reliability ${source.reliability}`;
    });

    const best = [...scored].sort((a, b) => b.value - a.value)[0];
    verdict.textContent = best.out
      ? `${best.source.name} still has the highest score, but it fails the rule. ${scored[0].source.name} is the best one you can use.`
      : `${scored[0].source.name} comes first with these priorities.`;
  }

  update();
}
