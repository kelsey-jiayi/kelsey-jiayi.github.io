import { $, $$, mirror, startRing, still } from './base.js';
import { createTimeline } from './timeline.js';

// The squares and the pile change often, so the mirror reads them separately from the text around them.
const career = { head: null, squares: null, pile: null };
const refresh = (part) => { if (career[part]) career[part].refresh(); };

const timeline = createTimeline($('.timeline'), { onOpen: open, onChange: () => refresh('squares') });
career.head = mirror.add($('.career'), { skip: [$('.timeline'), $('.pile')] });
career.squares = mirror.add($('.timeline'));
career.pile = mirror.add($('.pile'), { tilted: true });
mirror.add($('.about'));
mirror.add($('.research'));

// ── The pile of jobs ──
const pile = $('.pile');
const sheets = $$('.sheet');
const ON_TOP = [-0.8, 0.7, -0.5, 0.9, -0.7];
const BENEATH = [2.6, -3.1, 1.7, -2.2, 3.6];
let order = [...sheets].reverse();
let spread = false;

function stack() {
  pile.classList.toggle('piled', !spread);
  pile.classList.toggle('spread', spread);
  order.forEach((sheet, height) => {
    const covered = !spread && height < order.length - 1;
    const tilt = (covered ? BENEATH : ON_TOP)[sheets.indexOf(sheet)];
    sheet.inert = covered;
    sheet.dataset.tilt = tilt;
    sheet.style.transform = `rotate(${tilt}deg)`;
    if (covered) sheet.dataset.under = 'yes'; else delete sheet.dataset.under;
  });
  pile.append(...(spread ? sheets : order));
  timeline.mark(spread ? null : order[order.length - 1].id);
  refresh('pile');
}

function open(id) {
  const sheet = document.getElementById(id);
  order = [...order.filter((other) => other !== sheet), sheet];
  stack();
  // If the sheet landed out of sight, bring it into view.
  const target = spread ? sheet : pile;
  const { top } = target.getBoundingClientRect();
  if (top > innerHeight * 0.72 || top < 0) target.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
}

$('[data-spread]').addEventListener('click', (event) => {
  spread = !spread;
  event.currentTarget.textContent = spread ? 'Stack them again' : 'Show all five jobs';
  stack();
  mirror.refreshAll();
});

// Coming back from a project page puts that job on top again.
const cameFrom = sheets.find((sheet) => `#${sheet.id}` === location.hash);
if (cameFrom) order = [...order.filter((sheet) => sheet !== cameFrom), cameFrom];
stack();
if (cameFrom) $('.career').scrollIntoView();
startRing();
