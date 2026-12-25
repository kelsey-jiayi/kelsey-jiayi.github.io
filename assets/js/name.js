// A name as slabs of ink that always fill the page. The typeface can stretch from half to
// one and a half times its normal width, so letters trade width with each other.
import { CAPITAL, BASELINE, ink } from './letters.js';
import { WIDTHS, family } from './widths.js';

const START = [1.7, 0.7, 0.6, 1, 0.7, 1.3];
const GAP = 0.014;

export function createName(root, onChange) {
  const words = root.textContent.trim().toUpperCase().split(/\s+/);
  const letters = [...words.join('')].map((letter) => {
    const node = document.createElement('span');
    node.className = 'letter';
    node.textContent = letter;
    node.setAttribute('aria-hidden', 'true');
    root.append(node);
    return { letter, node };
  });
  let weights = letters.map((_, i) => START[i % START.length]);
  let focus = -1;

  // Picks the letter width closest to its slot, then squeezes away the small difference.
  function fitLetter(letter, slot, size) {
    const options = WIDTHS.map((percent) => {
      const { left, width } = ink(letter, percent);
      return { percent, left, squeeze: slot / (width * size) };
    });
    options.sort((a, b) => Math.abs(Math.log(a.squeeze)) - Math.abs(Math.log(b.squeeze)));
    return options[0];
  }

  // One line on wide screens. On narrow ones, a line per word, or one word cut in half.
  function lineLengths(narrow) {
    if (!narrow) return [letters.length];
    if (words.length > 1) return words.map((word) => word.length);
    const first = Math.ceil(letters.length / 2);
    return [first, letters.length - first];
  }

  function layout() {
    const { width, height } = root.getBoundingClientRect();
    const lines = lineLengths(width < 700 || width < height * 1.05);
    const gap = Math.max(width, height) * GAP;
    const tall = (height - gap * (lines.length - 1)) / lines.length;
    const size = tall / CAPITAL;
    // Where a new word starts on the same line, leave a wider gap before it.
    const starts = words.slice(0, -1).map((_, i) => words.slice(0, i + 1).join('').length);
    let first = 0;
    lines.forEach((length, row) => {
      // An I stretched as far as the others is only a black box.
      const share = weights.slice(first, first + length).map((weight, i) => (letters[first + i].letter === 'I' ? weight * 0.5 : weight));
      const total = share.reduce((a, b) => a + b, 0);
      const spaces = starts.filter((start) => start > first && start < first + length).length;
      const room = width - gap * (length - 1) - gap * 2.5 * spaces;
      const top = row * (tall + gap);
      const from = first;
      let x = 0;
      letters.slice(first, first + length).forEach((item, i) => {
        if (i && starts.includes(from + i)) x += gap * 2.5;
        const slot = (share[i] / total) * room;
        const { percent, left, squeeze } = fitLetter(item.letter, slot, size);
        item.font = `900 ${size}px ${family(percent)}`;
        item.squeeze = squeeze;
        item.baseline = top + tall;
        item.x = x - left * size * squeeze;
        item.slot = [x, x + slot, top, top + tall];
        item.node.style.fontSize = `${size}px`;
        item.node.style.fontStretch = `${percent}%`;
        item.node.style.transform = `translate(${item.x}px, ${item.baseline - size * BASELINE}px) scaleX(${squeeze})`;
        x += slot + gap;
      });
      first += length;
    });
    root.classList.add('set');
    onChange();
  }

  return {
    layout,
    // The letter under the mouse takes room from the others.
    lean(clientX, clientY) {
      const box = root.getBoundingClientRect();
      const x = clientX - box.left;
      const y = clientY - box.top;
      const at = letters.findIndex(({ slot }) => slot && x >= slot[0] && x <= slot[1] && y >= slot[2] - 20 && y <= slot[3] + 20);
      if (at === focus || at < 0) return;
      focus = at;
      weights = letters.map((_, i) => (i === at ? 2.3 : Math.abs(i - at) === 1 ? 0.95 : 0.65));
      layout();
    },
    middle() {
      const box = root.getBoundingClientRect();
      return { x: box.left + scrollX + box.width * 0.62, y: box.top + scrollY + box.height * 0.52 };
    },
    paint(target) {
      const box = root.getBoundingClientRect();
      target.fillStyle = getComputedStyle(root).color;
      letters.forEach(({ letter, font, squeeze, baseline, x }) => {
        target.save();
        target.translate(box.left + scrollX + x, box.top + scrollY + baseline);
        target.scale(squeeze, 1);
        target.font = font;
        target.fillText(letter, 0, 0);
        target.restore();
      });
    },
  };
}
