// Starts each demo found on the page. An empty demo box stays hidden (see demos.css),
// so a demo that fails to start leaves no trace and doesn't affect the others.
import personas from './personas.js';
import automation from './automation.js';
import usage from './usage.js';
import sources from './sources.js';
import segments from './segments.js';
import fusion from './fusion.js';

const demos = { personas, automation, usage, sources, segments, fusion };

document.querySelectorAll('[data-demo]').forEach((root) => {
  try {
    demos[root.dataset.demo](root);
  } catch (error) {
    root.replaceChildren();
    console.error(`Demo "${root.dataset.demo}" could not start`, error);
  }
});
