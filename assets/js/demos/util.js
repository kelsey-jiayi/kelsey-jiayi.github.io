// Small helpers shared by the project demos.

export const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const SVG_NS = 'http://www.w3.org/2000/svg';

function fill(node, props, children) {
  Object.entries(props).forEach(([key, value]) => {
    if (value == null || value === false) return;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  });
  node.append(...children.flat().filter((child) => child != null));
  return node;
}

export const h = (tag, props = {}, ...children) =>
  fill(document.createElement(tag), props, children);

export const svg = (tag, props = {}, ...children) =>
  fill(document.createElementNS(SVG_NS, tag), props, children);

// Repeatable random numbers, so every visitor sees the same made-up data.
export function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, calm ? 0 : ms));

// Title row shared by every demo. Returns the element the demo draws into.
export function frame(root, title, intro) {
  const body = h('div', { class: 'demo-body' });
  root.append(
    h('div', { class: 'demo-head' },
      h('h3', { class: 'demo-title' }, title),
      h('span', { class: 'demo-note' }, 'Demo · made-up data')),
    h('p', { class: 'demo-intro' }, intro),
    body);
  return body;
}

let groups = 0;

// A row of radio buttons drawn as squares.
export function choice(label, options, selected, onchange) {
  groups += 1;
  const name = `demo-choice-${groups}`;
  return h('fieldset', { class: 'choice' },
    h('legend', {}, label),
    h('div', { class: 'choice-row' }, options.map((option, index) =>
      h('label', { class: 'pill' },
        h('input', {
          type: 'radio', name, checked: index === selected, onchange: () => onchange(index),
        }),
        h('span', {}, option)))));
}
