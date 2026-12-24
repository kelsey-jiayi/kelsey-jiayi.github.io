// Redraws the page onto a small canvas, so the glass ring has something to bend.
// Browsers don't let a page photograph itself. This design is only flat paper, black
// boxes and text, so reading each box and word back from the layout is enough.
import { family } from './widths.js';

const WORDS = /[^\s-]+-?|-/g;

const scratch = document.createElement('canvas').getContext('2d');
const metrics = new Map();
function fontMetrics(font) {
  if (!metrics.has(font)) {
    scratch.font = font;
    const m = scratch.measureText('H');
    metrics.set(font, { up: m.fontBoundingBoxAscent, down: m.fontBoundingBoxDescent });
  }
  return metrics.get(font);
}

const clear = (colour) => colour === 'transparent' || colour === 'rgba(0, 0, 0, 0)';

export function createMirror(grain) {
  const parts = [];

  // Reads one element and everything in it. Positions are relative to the page.
  function read(part) {
    const { element } = part;
    const items = [];
    const undo = [];
    const planes = part.tilted ? [...element.querySelectorAll('[data-tilt]')] : [];
    planes.forEach((plane) => { undo.push([plane, plane.style.transform]); plane.style.transform = 'none'; });

    const range = document.createRange();
    const visit = (node, plane) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.textContent.trim()) words(node, plane);
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || node.hidden || part.skip.includes(node)) return;
      const css = getComputedStyle(node);
      if (css.display === 'none' || css.opacity === '0') return;
      if (node.matches('input, svg')) return;
      const box = node.getBoundingClientRect();
      if (planes.includes(node)) {
        plane = {
          angle: (Number(node.dataset.tilt) * Math.PI) / 180,
          x: box.left + scrollX + box.width / 2,
          y: box.top + scrollY + box.height / 2,
        };
      }
      const line = parseFloat(css.borderTopWidth);
      if (!clear(css.backgroundColor) || line) {
        items.push({
          kind: 'box', plane, x: box.left + scrollX, y: box.top + scrollY, w: box.width, h: box.height,
          fill: clear(css.backgroundColor) ? null : css.backgroundColor, line, ink: css.borderTopColor,
          topOnly: line > 0 && !parseFloat(css.borderBottomWidth),
        });
      }
      // Only the paper: sheets lower in the pile, and the demos.
      if (node.dataset.under) return;
      node.childNodes.forEach((child) => visit(child, plane));
    };

    const words = (node, plane) => {
      const css = getComputedStyle(node.parentElement);
      const size = parseFloat(css.fontSize);
      const fonts = css.fontFamily.includes('Anybody') ? family(parseFloat(css.fontStretch)) : css.fontFamily;
      const font = `${css.fontWeight} ${size}px ${fonts}`;
      const { up, down } = fontMetrics(font);
      const link = node.parentElement.closest('a, button');
      const underline = link && getComputedStyle(link).textDecorationLine.includes('underline');
      const down90 = css.writingMode.startsWith('vertical');
      for (const match of node.textContent.matchAll(WORDS)) {
        range.setStart(node, match.index);
        range.setEnd(node, match.index + match[0].length);
        const box = range.getClientRects()[0];
        if (!box) continue;
        const middle = (box.top + box.bottom) / 2 + (up - down) / 2;
        items.push({
          kind: 'word', plane, x: box.left + scrollX, y: box.top + scrollY, w: box.width, h: box.height,
          text: match[0], font, size, ink: css.color, underline, down90,
          baseline: down90 ? (box.left + box.right) / 2 + scrollX - (up - down) / 2 : middle + scrollY,
        });
      }
    };

    visit(element, null);
    undo.forEach(([plane, transform]) => { plane.style.transform = transform; });
    part.items = items;
    part.stale = false;
  }

  function draw(ctx, item) {
    if (item.kind === 'box') {
      if (item.fill) { ctx.fillStyle = item.fill; ctx.fillRect(item.x, item.y, item.w, item.h); }
      if (item.topOnly) {
        ctx.fillStyle = item.ink;
        ctx.fillRect(item.x, item.y, item.w, item.line);
      } else if (item.line) {
        ctx.strokeStyle = item.ink;
        ctx.lineWidth = item.line;
        ctx.strokeRect(item.x + item.line / 2, item.y + item.line / 2, item.w - item.line, item.h - item.line);
      }
    } else {
      ctx.fillStyle = item.ink;
      ctx.font = item.font;
      ctx.save();
      if (item.down90) {
        ctx.translate(item.baseline, item.y);
        ctx.rotate(Math.PI / 2);
      } else {
        ctx.translate(item.x, item.baseline);
      }
      ctx.fillText(item.text, 0, 0);
      if (item.underline) ctx.fillRect(0, item.size * 0.2, item.down90 ? item.h : item.w, item.size * 0.1);
      ctx.restore();
    }
  }

  return {
    add(element, options = {}) {
      const part = { element, items: [], stale: true, skip: [], ...options };
      parts.push(part);
      return { refresh: () => { part.stale = true; } };
    },
    refreshAll() { parts.forEach((part) => { part.stale = true; }); },
    get stale() { return parts.some((part) => part.stale); },
    // Draws the square of page that starts at (x, y) and is `side` wide.
    paint(ctx, x, y, side, density) {
      parts.forEach((part) => { if (part.stale && !part.paint) read(part); part.stale = false; });
      ctx.setTransform(density, 0, 0, density, -x * density, -y * density);
      for (const part of parts) {
        if (part.paint) { part.paint(ctx); continue; }
        for (const item of part.items) {
          const slack = item.plane ? 60 : 4;
          if (item.x > x + side + slack || item.x + item.w < x - slack || item.y > y + side + slack || item.y + item.h < y - slack) continue;
          if (item.plane) {
            const { x: px, y: py, angle } = item.plane;
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(angle);
            ctx.translate(-px, -py);
            draw(ctx, item);
            ctx.restore();
          } else draw(ctx, item);
        }
      }
      ctx.fillStyle = ctx.createPattern(grain, 'repeat');
      ctx.fillRect(x, y, side, side);
    },
  };
}

// One tile of photocopier dirt, used by the page and by the mirror.
export function makeGrain(side = 640) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = side;
  const ctx = tile.getContext('2d');
  const speck = (count, colour, largest) => {
    ctx.fillStyle = colour;
    for (let i = 0; i < count; i++) {
      const size = 0.5 + Math.random() ** 4 * largest;
      ctx.fillRect(Math.random() * side, Math.random() * side, size, size * (0.6 + Math.random()));
    }
  };
  speck(4200, 'rgba(19, 18, 16, 0.13)', 1);
  speck(22, 'rgba(19, 18, 16, 0.6)', 1.6);
  speck(7000, 'rgba(255, 250, 235, 0.24)', 1.1);
  speck(110, 'rgba(255, 250, 235, 0.6)', 1.8);
  return tile;
}
