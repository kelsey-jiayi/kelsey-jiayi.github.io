// The same invented usage figures with and without the company's own staff.
import { h, frame, choice } from './util.js';

const CLIENTS = [18, 21, 20, 24, 23, 27, 29, 28, 33, 36, 38, 43];
const INTERNAL = [30, 26, 34, 41, 22, 18, 38, 20, 16, 14, 19, 12];
const TOP = 80;

const sum = (values) => values.reduce((a, b) => a + b, 0);

export default function usage(root) {
  const body = frame(root, 'Who is really using it?',
    'Questions asked each week in an invented app. Hide the company’s own staff and see what is left.');

  const total = h('strong', {});
  const change = h('strong', {});
  const verdict = h('p', { class: 'demo-status', 'aria-live': 'polite' });
  const tip = h('div', { class: 'tip', hidden: true });

  const internalBars = [];
  const columns = CLIENTS.map((clients, i) => {
    const internal = h('span', { class: 'bar bar-internal' });
    internalBars.push(internal);
    const bar = h('span', { class: 'bar bar-client' });
    bar.style.height = `${(clients / TOP) * 100}%`;
    return h('div', {
      class: 'column',
      onpointerenter: (event) => showTip(event.currentTarget, i),
      onpointerdown: (event) => showTip(event.currentTarget, i),
      onpointerleave: () => { tip.hidden = true; },
    }, internal, bar, h('span', { class: 'week' }, String(i + 1)));
  });
  const chart = h('div', { class: 'chart', 'aria-hidden': 'true' },
    [80, 40, 0].map((value) => {
      const rule = h('span', { class: 'rule' }, h('i', {}, String(value)));
      rule.style.bottom = `${(value / TOP) * 100}%`;
      return rule;
    }),
    h('div', { class: 'columns' }, columns),
    tip);

  const table = h('details', { class: 'data-table' },
    h('summary', {}, 'Show the numbers'),
    h('table', {},
      h('thead', {}, h('tr', {}, ['Week', 'Clients', 'Internal staff'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, CLIENTS.map((clients, i) =>
        h('tr', {}, h('th', { scope: 'row' }, String(i + 1)), h('td', {}, String(clients)), h('td', {}, String(INTERNAL[i])))))));

  body.append(
    h('div', { class: 'controls' },
      choice('Count', ['Everyone', 'Clients only'], 0, (i) => update(i === 0))),
    h('div', { class: 'tiles' },
      h('p', { class: 'tile' }, h('span', {}, 'Questions, 12 weeks'), total),
      h('p', { class: 'tile' }, h('span', {}, 'Last 4 weeks vs first 4'), change)),
    h('p', { class: 'legend' },
      h('span', { class: 'key key-client' }, 'Clients'),
      h('span', { class: 'key key-internal' }, 'Internal staff')),
    chart,
    h('p', { class: 'axis-label', 'aria-hidden': 'true' }, 'Week'),
    verdict,
    table);

  let everyone = true;

  function showTip(column, i) {
    tip.replaceChildren(
      h('em', {}, `Week ${i + 1}`),
      h('span', {}, h('b', {}, String(CLIENTS[i])), ' clients'));
    if (everyone) tip.append(h('span', {}, h('b', {}, String(INTERNAL[i])), ' internal'));
    tip.hidden = false;
    const x = column.offsetLeft + column.offsetWidth / 2 + column.parentElement.offsetLeft;
    const half = tip.offsetWidth / 2;
    tip.style.left = `${Math.min(Math.max(x, half), chart.offsetWidth - half)}px`;
  }

  function update(all) {
    everyone = all;
    tip.hidden = true;
    const weeks = CLIENTS.map((clients, i) => clients + (all ? INTERNAL[i] : 0));
    const growth = Math.round((sum(weeks.slice(-4)) / sum(weeks.slice(0, 4)) - 1) * 100);
    internalBars.forEach((bar, i) => { bar.style.height = all ? `${(INTERNAL[i] / TOP) * 100}%` : '0'; });
    root.classList.toggle('clients-only', !all);
    total.textContent = String(sum(weeks));
    change.textContent = `${growth > 0 ? '+' : growth < 0 ? '−' : ''}${Math.abs(growth)}%`;
    verdict.textContent = all
      ? 'With everyone counted, usage looks flat.'
      : 'Clients were growing all along. Internal use was hiding it.';
  }

  update(true);
}
