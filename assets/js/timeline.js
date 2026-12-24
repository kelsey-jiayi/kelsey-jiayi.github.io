// The career squares: 16 of them, four months each, from September 2021 to December 2026.
const JOBS = [
  { name: 'Plus Company', id: 'job-plus', from: 13, to: 15 },
  { name: 'Synechron', id: 'job-synechron', from: 9, to: 13 },
  { name: 'D-BOX', id: 'job-dbox', from: 7, to: 8 },
  { name: 'Lambdanalytique', id: 'job-lambda', from: 2, to: 3 },
  { name: 'McGill, Mila', id: 'job-mcgill', from: 0, to: 7 },
];
const YEARS = [2021, 2022, 2023, 2024, 2025, 2026];

function make(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function ruler() {
  const years = make('div', { className: 'years' });
  YEARS.forEach((year, i) => {
    const label = make('span', {}, String(year));
    label.style.setProperty('--from', i ? `${i * 3 - 1} / span 3` : '1 / span 1');
    years.append(label);
  });
  const row = make('div', { className: 'ruler' }, make('span', { className: 'ruler-gap' }), years);
  row.setAttribute('aria-hidden', 'true');
  return row;
}

export function createTimeline(root, { onOpen, onChange }) {
  root.append(ruler());
  const rows = JOBS.map(({ name, id, from, to }) => {
    const title = make('button', { type: 'button', className: 'track-name', onclick: () => onOpen(id) }, name);
    title.setAttribute('aria-controls', id);
    const cells = Array.from({ length: 16 }, (_, step) => make('span', { className: step >= from && step <= to ? 'cell real' : 'cell' }));
    // The squares repeat what the name button does, so only the button is announced.
    const group = make('div', { className: 'cells' }, ...cells);
    group.setAttribute('aria-hidden', 'true');
    group.addEventListener('click', (event) => { if (event.target.matches('.real')) onOpen(id); });
    group.style.setProperty('--job', getComputedStyle(document.getElementById(id)).getPropertyValue('--stock'));
    root.append(make('div', { className: 'track' }, title, group));
    return { id, title, cells };
  });

  return {
    mark(open) {
      rows.forEach(({ id, title, cells }) => {
        title.setAttribute('aria-pressed', id === open);
        cells.forEach((cell) => cell.classList.toggle('open', id === open));
      });
      onChange();
    },
  };
}
