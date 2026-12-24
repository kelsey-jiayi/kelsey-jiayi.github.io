// Fill in survey answers for an invented crowd that never took the survey, and see what
// happens to the link between two answers. Position in the plot is the two traits both
// groups share, so the closest respondents are the ones that look closest.
import { h, svg, seeded, frame, choice } from './util.js';

const CROWD = 240;
const RESPONDENTS = 34;
const CLOSE = 0.17;
const MATCHES = 3;
const MODES = ['Not yet', 'Each answer separately', 'Borrow from one person'];
const [BLANK, SEPARATE, BORROW] = [0, 1, 2];

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const share = (people, test) => (people.length ? people.filter(test).length / people.length : 0);
const percent = (value) => `${Math.round(value * 100)}%`;

export function makePeople(seed = 17) {
  const random = seeded(seed);
  const taken = [];
  const place = (gap, allowed = () => true) => {
    for (;;) {
      const spot = { x: 0.03 + random() * 0.94, y: 0.03 + random() * 0.94 };
      if (allowed(spot) && taken.every((other) => distance(spot, other) > gap)) {
        taken.push(spot);
        return spot;
      }
    }
  };

  // Nobody older with a high income took the survey.
  const survey = Array.from({ length: RESPONDENTS }, () => {
    const spot = place(0.1, ({ x, y }) => x < 0.6 || y < 0.55);
    const eat = random() < 0.5;
    return Object.assign(spot, { eat, cook: random() < 0.86 ? eat : !eat });
  });

  const crowd = Array.from({ length: CROWD }, () => {
    const spot = place(0.042);
    const closest = [...survey].sort((a, b) => distance(a, spot) - distance(b, spot)).slice(0, MATCHES);
    const matched = distance(closest[0], spot) <= CLOSE;
    return Object.assign(spot, {
      closest,
      donor: matched ? closest[Math.floor(random() * MATCHES)] : null,
    });
  });

  // The same share of Yes as the survey, handed out with no regard for the other answer.
  ['eat', 'cook'].forEach((key) => {
    const yes = Math.round(share(survey, (p) => p[key]) * CROWD);
    crowd
      .map((person) => [random(), person])
      .sort((a, b) => a[0] - b[0])
      .forEach(([, person], i) => { person[`${key}Alone`] = i < yes; });
  });
  return { survey, crowd };
}

export function answersFor(person, mode) {
  if (mode === SEPARATE) return { eat: person.eatAlone, cook: person.cookAlone };
  if (mode === BORROW && person.donor) return { eat: person.donor.eat, cook: person.donor.cook };
  return null;
}

export function summary(answers) {
  return [
    share(answers, (a) => a.eat),
    share(answers, (a) => a.cook),
    share(answers.filter((a) => a.eat), (a) => a.cook),
  ];
}

export default function fusion(root) {
  const { survey, crowd } = makePeople();
  const truth = summary(survey);
  let mode = BLANK;
  // Start with someone matched, but far enough from their matches for the lines to show.
  const gap = (p) => (p.donor && p.donor.eat && p.donor.cook ? distance(p, p.closest[0]) : 0);
  let chosen = crowd.reduce((best, p, i) => (gap(p) > gap(crowd[best]) ? i : best), 0);

  const body = frame(root, 'Borrow an answer',
    'The large dots took a survey. The small ones never did. Click anyone in the crowd to see who they match, then fill in everybody.');

  const spot = (p) => `translate(${(p.x * 300).toFixed(1)} ${((1 - p.y) * 300).toFixed(1)})`;
  const person = (p, r, name) => svg('g', { class: name, transform: spot(p) },
    svg('path', { class: 'eat', d: `M0,${-r}A${r},${r} 0 0 0 0,${r}Z` }),
    svg('path', { class: 'cook', d: `M0,${-r}A${r},${r} 0 0 1 0,${r}Z` }),
    svg('circle', { r }));
  const paint = (node, answers) => {
    node.classList.toggle('filled', Boolean(answers));
    node.classList.toggle('eats', Boolean(answers && answers.eat));
    node.classList.toggle('cooks', Boolean(answers && answers.cook));
  };

  const crowdDots = crowd.map((p) => person(p, 4, 'person'));
  const surveyDots = survey.map((p) => person(p, 7.5, 'person respondent'));
  surveyDots.forEach((dot, i) => paint(dot, survey[i]));
  const lines = Array.from({ length: MATCHES }, () => svg('line', {}));
  const ring = svg('circle', { class: 'chosen', r: 8 });
  const plot = svg('svg', {
    class: 'fusion-plot', viewBox: '0 0 300 300', 'aria-hidden': 'true', onclick: pickNearest,
  }, crowdDots, lines, surveyDots, ring);

  const story = h('p', { class: 'fusion-story', 'aria-live': 'polite' });
  const rows = ['Want to eat better', 'Cook at home', 'Of those who want to eat better, cook at home'].map((label, i) => {
    const bar = h('i', {});
    const tick = h('b', {});
    tick.style.left = percent(truth[i]);
    const value = h('strong', {});
    return {
      bar,
      value,
      node: h('div', { class: 'fusion-row' },
        h('p', {}, h('span', {}, label), value),
        h('span', { class: 'rank-track' }, bar, tick),
        h('small', {}, `Survey: ${percent(truth[i])}`)),
    };
  });
  const verdict = h('p', { class: 'demo-status', 'aria-live': 'polite' });

  body.append(
    h('div', { class: 'controls' },
      choice('Fill in the crowd', MODES, mode, (i) => { mode = i; update(); })),
    h('div', { class: 'fusion-stage' },
      h('div', {},
        h('div', { class: 'fusion-axes' }, h('span', { class: 'axis-text' }, '↑ Higher income'), h('span', { class: 'axis-text' }, 'Older →')),
        plot,
        h('p', { class: 'legend fusion-legend' },
          h('span', { class: 'half half-eat' }, 'Wants to eat better'),
          h('span', { class: 'half half-cook' }, 'Cooks at home'),
          h('span', { class: 'half half-no' }, 'No'),
          h('span', { class: 'half half-none' }, 'No close match'))),
      h('div', {},
        story,
        h('button', { type: 'button', class: 'ask', onclick: pickAnother }, 'Pick someone else'),
        h('div', { class: 'fusion-rows' }, rows.map(({ node }) => node)))),
    verdict);

  function pickNearest(event) {
    const box = plot.getBoundingClientRect();
    const click = {
      x: (event.clientX - box.left) / box.width,
      y: 1 - (event.clientY - box.top) / box.height,
    };
    chosen = crowd.reduce((best, p, i) => (distance(p, click) < distance(crowd[best], click) ? i : best), 0);
    update();
  }

  function pickAnother() {
    chosen = (chosen + 1 + Math.floor(Math.random() * (CROWD - 1))) % CROWD;
    update();
  }

  function tellStory(p) {
    const say = (answers) =>
      `${answers.eat ? 'wants' : 'doesn’t want'} to eat better, ${answers.cook ? 'cooks' : 'doesn’t cook'} at home`;
    if (mode === SEPARATE) {
      return `This person ${say(answersFor(p, mode))}. Each answer was handed out on its own, so nobody checked that they fit together.`;
    }
    if (!p.donor) {
      return 'Nobody in the survey is close to this person in age and income, so they are flagged and left blank.';
    }
    return `The lines show the ${MATCHES} closest respondents in age and income. This person borrows both answers from one of them: ${say(p.donor)}.`;
  }

  function update() {
    const p = crowd[chosen];
    crowd.forEach((other, i) => {
      paint(crowdDots[i], answersFor(other, mode === BLANK && i === chosen ? BORROW : mode));
      crowdDots[i].classList.toggle('flagged', !other.donor && (mode === BORROW || (mode === BLANK && i === chosen)));
    });
    ring.setAttribute('transform', spot(p));
    lines.forEach((line, i) => {
      const to = p.closest[i];
      const shown = mode !== SEPARATE && p.donor;
      line.setAttribute('class', shown ? (to === p.donor ? 'match donor' : 'match') : 'hidden');
      line.setAttribute('x1', p.x * 300);
      line.setAttribute('y1', (1 - p.y) * 300);
      line.setAttribute('x2', to.x * 300);
      line.setAttribute('y2', (1 - to.y) * 300);
    });
    story.textContent = tellStory(p);

    const filled = crowd.map((other) => answersFor(other, mode)).filter(Boolean);
    const result = summary(filled);
    rows.forEach(({ bar, value }, i) => {
      bar.style.width = filled.length ? percent(result[i]) : '0';
      value.textContent = filled.length ? percent(result[i]) : '–';
    });
    verdict.textContent = [
      'Nobody else in the crowd has answers yet. Choose a way to fill them in.',
      `The two totals match the survey, but the link between them is gone: ${percent(result[2])} instead of ${percent(truth[2])}.`,
      `The totals stay close and the link survives. ${CROWD - filled.length} people had no close match, so they stay blank instead of getting a guess.`,
    ][mode];
  }

  update();
}
