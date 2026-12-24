// Filter an invented town, meet the persona that stands for the people left, and ask it
// a question. Every person, answer and reply is made up, and no AI model is called.
import { h, svg, seeded, frame, choice, wait } from './util.js';

const AGES = ['18–34', '35–54', '55+'];
const PLACES = ['Downtown', 'Suburbs', 'Countryside'];
const HOBBIES = ['Cooking', 'Cycling', 'Live music'];
const SHOPS = ['Shops mostly online', 'Buys from local markets', 'Does one big weekly shop'];
const NEWS = ['Gets news on their phone', 'Listens to the radio', 'Watches the evening news'];
const YEARS = [27, 44, 63];
const NAMES = [
  ['Robin Vale', 'Sasha Lind', 'Noor Castell'],
  ['Alex Marrow', 'Jo Penhallow', 'Dana Whitlock'],
  ['Frances Oake', 'Morgan Teller', 'Lee Harrow'],
];

const WEEKEND = [
  'Something slow on the stove and people around the table.',
  'Out on the bike before anyone else is up, then a coffee I’ve earned.',
  'A small gig on Saturday night and no plans at all on Sunday.',
];
const WEEKEND_PLACE = [
  'Everything is a short walk away, so I rarely plan ahead.',
  'It’s quiet where I live, so half the time home is the plan.',
  'Town is a long way off, so when I go I make a day of it.',
];
const BUYING = [
  'I read the reviews first, then order it that night.',
  'I ask the person selling it. If they know their stuff, I trust them.',
  'I stick to a list. New things have to earn a place on it.',
];
const BUYING_AGE = [
  'Price matters, but so does who made it.',
  'If it saves me time, I’ll pay a bit more.',
  'I’d rather buy one good one than three cheap ones.',
];
const ADS = [
  'Anything that follows me around the internet for a week.',
  'Shouting. If I reach for the volume, you’ve lost me.',
  'Being told I need something I’ve never heard of.',
];
const ADS_HOBBY = [
  'And show me someone who can actually cook.',
  'And nobody smiles like that riding in the rain.',
  'And pick a song because it fits, not because it’s famous.',
];

const QUESTIONS = [
  ['What does a good weekend look like?', (p) => `${WEEKEND[p.hobby]} ${WEEKEND_PLACE[p.place]}`],
  ['How do you decide what to buy?', (p) => `${BUYING[p.shop]} ${BUYING_AGE[p.age]}`],
  ['What puts you off an advert?', (p) => `${ADS[p.news]} ${ADS_HOBBY[p.hobby]}`],
];

function makeTown() {
  const random = seeded(11);
  const pick = (weights) => {
    let r = random() * weights.reduce((a, b) => a + b, 0);
    return weights.findIndex((w) => (r -= w) < 0);
  };
  const person = (age, place, hobby) => ({
    age,
    place,
    hobby,
    car: random() < [0.25, 0.75, 0.92][place],
    shop: pick([[6, 3, 1], [3, 2, 5], [1, 5, 4]][place]),
    news: pick([[8, 1, 1], [4, 4, 2], [1, 3, 6]][age]),
  });
  const town = [];
  AGES.forEach((_, a) => PLACES.forEach((__, p) => HOBBIES.forEach((___, k) => {
    for (let i = 0; i < 4; i += 1) town.push(person(a, p, k));
  })));
  while (town.length < 240) town.push(person(pick([4, 3, 3]), pick([4, 4, 2]), pick([4, 3, 3])));
  return town
    .map((p) => [random(), p])
    .sort((a, b) => a[0] - b[0])
    .map(([, p]) => p);
}

function mostCommon(people, key) {
  const counts = new Map();
  people.forEach((p) => counts.set(p[key], (counts.get(p[key]) || 0) + 1));
  return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}

export default function personas(root) {
  const town = makeTown();
  const filters = { age: null, place: 0, hobby: null };
  let persona;
  let turn = 0;

  const body = frame(root, 'Meet a persona',
    'Each dot is one invented person in an invented town. Choose an audience, then talk to the persona that stands for it.');

  const pick = (key) => (index) => {
    filters[key] = index === 0 ? null : index - 1;
    update();
  };

  const dots = town.map(() => svg('circle', { r: 4 }));
  const crowd = svg('svg', { class: 'crowd', viewBox: '-150 -150 300 300', 'aria-hidden': 'true' }, dots);
  const count = h('p', { class: 'crowd-count', 'aria-live': 'polite' });
  const name = h('p', { class: 'persona-name' });
  const line = h('p', { class: 'persona-line' });
  const facts = h('ul', { class: 'persona-facts' });
  const reply = h('p', { class: 'persona-reply', 'aria-live': 'polite' });
  const buttons = QUESTIONS.map(([question], index) =>
    h('button', { type: 'button', class: 'ask', 'aria-pressed': 'false', onclick: () => ask(index) }, question));

  body.append(
    h('div', { class: 'controls controls-rows' },
      choice('Age', ['Any', ...AGES], 0, pick('age')),
      choice('Lives in', ['Any', ...PLACES], 1, pick('place')),
      choice('Enjoys', ['Any', ...HOBBIES], 0, pick('hobby'))),
    h('div', { class: 'persona-stage' },
      h('div', { class: 'crowd-box' }, crowd, count),
      h('div', { class: 'persona-card' },
        name, line, facts,
        h('div', { class: 'asks' }, buttons),
        reply)));

  function ask(index) {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    reply.textContent = `“${QUESTIONS[index][1](persona)}”`;
  }

  // Matching people gather in the middle; everyone else drifts to an outer ring.
  function arrange(matches) {
    const inside = new Set(matches);
    let inner = 0;
    let outer = matches.length + 34;
    town.forEach((p, i) => {
      const isIn = inside.has(p);
      const n = isIn ? inner++ : outer++;
      const radius = 8.5 * Math.sqrt(n + 0.5);
      const angle = n * 2.39996;
      const x = (radius * Math.cos(angle)).toFixed(1);
      const y = (radius * Math.sin(angle)).toFixed(1);
      dots[i].style.transform = `translate(${x}px, ${y}px)`;
      dots[i].classList.toggle('in', isIn);
    });
  }

  async function showFacts() {
    turn += 1;
    const mine = turn;
    const car = persona.car ? 'Owns a car' : 'Doesn’t own a car';
    const clash = persona.car ? 'Nobody at home has a car' : 'Drives to work every day';
    const clashItem = h('li', {}, h('span', {}, clash));
    facts.replaceChildren(
      h('li', {}, car),
      h('li', {}, SHOPS[persona.shop]),
      h('li', {}, NEWS[persona.news]),
      clashItem);
    await wait(1100);
    if (mine !== turn) return;
    clashItem.classList.add('dropped');
    clashItem.append(h('small', {}, `Removed: contradicts “${car}”`));
  }

  function update() {
    const matches = town.filter((p) =>
      Object.entries(filters).every(([key, value]) => value === null || p[key] === value));
    persona = Object.fromEntries(
      ['age', 'place', 'hobby', 'car', 'shop', 'news'].map((key) => [key, mostCommon(matches, key)]));
    arrange(matches);
    count.textContent = `${matches.length} of ${town.length} people match`;
    name.textContent = NAMES[persona.age][persona.place];
    line.textContent = `${YEARS[persona.age]} · ${PLACES[persona.place]} · ${HOBBIES[persona.hobby]}`;
    showFacts();
    ask(0);
  }

  update();
}
