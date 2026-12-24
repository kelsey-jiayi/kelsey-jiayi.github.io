// Add an invented country two ways: with new code each time, or from a settings file
// that passes through checks and a person's approval.
import { h, frame, choice, wait } from './util.js';

const COUNTRIES = [
  { name: 'Velmora', money: 'florin', gap: false },
  { name: 'Caldrin', money: 'mark', gap: true },
];

const BY_HAND = [
  ['Load the country’s data', 'New code'],
  ['Match the filters to its questions', 'New code'],
  ['Adapt the persona generator', 'New code'],
  ['Add the country to the app', 'New code'],
  ['Test and release', 'By a person'],
];

const BY_SETTINGS = [
  ['Read the settings file', 'Automatic'],
  ['Check the data', 'Automatic'],
  ['Make test personas', 'Automatic'],
  ['Review them with AI', 'Automatic'],
  ['Approve the release', 'By a person'],
];

const CHECK = 1;
const APPROVE = 4;

export default function automation(root) {
  let country = COUNTRIES[0];
  let fromSettings = true;
  let turn = 0;

  const body = frame(root, 'Add a new country',
    'Try both invented countries. One of them has a problem in its data.');

  const file = h('pre', { class: 'code', tabindex: '0', 'aria-label': 'What a person writes' });
  const steps = h('ol', { class: 'steps' });
  const status = h('p', { class: 'demo-status', 'aria-live': 'polite' });
  const action = h('button', { type: 'button', class: 'action' });

  body.append(
    h('div', { class: 'controls' },
      choice('Country', COUNTRIES.map((c) => c.name), 0, (i) => { country = COUNTRIES[i]; reset(); }),
      choice('How', ['Settings file', 'Custom code'], 0, (i) => { fromSettings = i === 0; reset(); })),
    h('div', { class: 'auto-stage' },
      h('div', {}, h('p', { class: 'mini-label' }, 'What a person writes'), file),
      h('div', {}, h('p', { class: 'mini-label' }, 'What happens'), steps)),
    h('div', { class: 'auto-foot' }, action, status));

  function writeFile(state) {
    const id = country.name.toLowerCase();
    file.textContent = fromSettings
      ? [
        `country:   ${country.name}`,
        `currency:  ${country.money}`,
        'language:  English',
        'age:       question 4',
        'income:    question 9',
        `status:    ${state}`,
      ].join('\n')
      : [
        `if country == "${id}":`,
        `    data = load_${id}()`,
        `    filters = ${id}_filters(data)`,
        `    persona = ${id}_persona(filters)`,
        '    ...',
        '# and again for the next country',
      ].join('\n');
  }

  function setAction(label, onclick) {
    action.textContent = label;
    action.onclick = onclick;
    action.disabled = !onclick;
  }

  function mark(index, state, note) {
    const step = steps.children[index];
    step.dataset.state = state;
    if (note) step.querySelector('small').textContent = note;
  }

  function reset() {
    turn += 1;
    const list = fromSettings ? BY_SETTINGS : BY_HAND;
    steps.replaceChildren(...list.map(([label, kind]) =>
      h('li', { 'data-state': 'idle' }, h('span', {}, label), h('small', {}, kind))));
    writeFile('test');
    status.textContent = '';
    setAction(`Add ${country.name}`, () => run(0));
  }

  async function run(from, fixed = false) {
    turn += 1;
    const mine = turn;
    const list = fromSettings ? BY_SETTINGS : BY_HAND;
    setAction('Running…', null);
    status.textContent = '';
    for (let i = from; i < list.length; i += 1) {
      if (fromSettings && i === APPROVE) {
        mark(i, 'waiting', 'Waiting for a person');
        status.textContent = 'Everything passed. Nothing is released until a person says yes.';
        setAction('Approve', approve);
        return;
      }
      mark(i, 'running');
      await wait(fromSettings ? 650 : 1000);
      if (mine !== turn) return;
      if (fromSettings && i === CHECK && country.gap && !fixed) {
        mark(i, 'stopped', 'Stopped: income answers have no labels');
        status.textContent = 'The check stopped the run before any persona was made.';
        setAction('Add the missing labels', () => {
          mark(i, 'idle', 'Labels added, checking again');
          run(CHECK, true);
        });
        return;
      }
      mark(i, 'done', fixed && i === CHECK ? 'Passed after the fix' : null);
    }
    const extra = country.gap
      ? 'Its missing income labels only turned up in testing.'
      : 'The next country needs them all again.';
    status.textContent = `${country.name} is live after four pieces of new code. ${extra}`;
    setAction('Start again', reset);
  }

  function approve() {
    mark(APPROVE, 'done', 'Approved');
    writeFile('live');
    status.textContent = `${country.name} is live, with no new code. The next country needs only its own settings file.`;
    setAction('Start again', reset);
  }

  reset();
}
