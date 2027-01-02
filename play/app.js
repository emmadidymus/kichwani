'use strict';
const app = document.getElementById('app');
const BLUE = '#0070a8', INK = '#1c1c1e', YELLOW = '#fcd116', RAISED = '#2c2c2e', WHITE = '#fff';
// iPhones report gravity with the opposite sign to other phones.
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let categories = [], adult = false, match = null, current = null, round = null;
const typed = {a: '', b: '', rounds: 3};

/* ---------- match rules (same as the Android app) ---------- */
const points = ok => ok ? 2 : 0;
const newMatch = (a, b, rounds) => ({names: [a, b], totals: [0, 0], rounds, played: 0});
const turn = m => m.played % 2;
const tieBreak = m => m.played >= m.rounds * 2;
const over = m => m.played >= m.rounds * 2 && m.played % 2 === 0 && m.totals[0] !== m.totals[1];
const seconds = () => match && tieBreak(match) ? 30 : 60;

/* ---------- small helpers ---------- */
function el(tag, props, ...kids) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (key === 'style') node.style.cssText = value;
    else if (key === 'onclick') node.addEventListener('click', value);
    else node[key] = value;
  }
  node.append(...kids.filter(k => k !== null && k !== undefined));
  return node;
}
function screen(className, ...kids) {
  stopRound();
  const node = el('div', {className: 'screen ' + className}, ...kids);
  app.replaceChildren(node);
  return node;
}
const text = (s, size, extra = '') => el('div', {style: `font-size:${size}rem;${extra}`}, s);
const bold = (s, size, extra = '') => text(s, size, 'font-weight:700;' + extra);
const pill = (label, bg, color, onclick) => el('button', {
  className: 'pill' + (bg === 'transparent' ? ' plain' : ''), style: `background:${bg};color:${color}`, onclick}, label);
const header = (title, back) => el('div', {className: 'header'},
  el('button', {onclick: back}, '‹ Rudi'), el('b', {}, title), el('span'));
function doodle(name, size, color) {
  const url = `url(d_${name}.png)`;
  return el('span', {className: 'doodle',
    style: `width:${size}rem;height:${size}rem;-webkit-mask-image:${url};mask-image:${url};${color ? 'background:' + color : ''}`});
}
function card(name, about, picture, size, bg, ink, height, onclick) {
  return el('button', {className: 'card', style: `background:${bg};color:${ink};${height ? 'height:' + height + 'rem' : ''}`, onclick},
    doodle(picture, size), el('b', {}, name), el('small', {}, about));
}
function doodleName(c) {
  if (c.adult) return c.name.startsWith('Mapenzi') ? 'mapenzi' : 'wakubwa';
  const found = {Vyakula: 'vyakula', Maisha: 'maisha', Maeneo: 'maeneo', Bongo: 'mastaa', Mpira: 'mpira'};
  const key = Object.keys(found).find(k => c.name.startsWith(k));
  return key ? found[key] : 'igiza';
}
function deckColour(c) {
  if (c.adult) return c.name.startsWith('Mapenzi') ? YELLOW : RAISED;
  return [BLUE, YELLOW, INK, YELLOW, INK, BLUE][categories.filter(x => !x.adult).indexOf(c) % 6];
}
const inkOn = colour => colour === YELLOW ? INK : WHITE;
function draw(c) {
  if (!c.deck.length) {
    c.deck = c.words.slice();
    for (let i = c.deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [c.deck[i], c.deck[j]] = [c.deck[j], c.deck[i]];
    }
  }
  return c.deck.pop();
}

/* ---------- sound and screen wake ---------- */
let audio = null;
function unlockAudio() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  if (!audio) audio = new Context();
  if (audio.state !== 'running') audio.resume();
}
function beep(freq, ms, delay = 0) {
  if (!audio) return;
  const osc = audio.createOscillator(), gain = audio.createGain(), start = audio.currentTime + delay;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.35, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + ms / 1000);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + ms / 1000);
}
let lock = null;
async function stayAwake() {
  try { lock = await navigator.wakeLock.request('screen'); } catch (e) { /* older phones */ }
}

/* ---------- screens ---------- */
function showHome() {
  adult = false;
  match = null;
  const root = screen('cream middle',
    el('h1', {}, 'Kichwani'),
    text('Weka simu kichwani, wenzako wakupe vidokezo.', 1.05, 'color:var(--muted)'),
    el('div', {className: 'row', style: 'align-self:stretch;margin-top:.9rem'},
      card('FAMILIA/MARAFIKI', 'Kwa kila mtu', 'igiza', 3.6, BLUE, WHITE, 7.9, () => { adult = false; showMode(); })),
    el('div', {style: 'margin-top:.9rem'}, pill('Jinsi ya kucheza', WHITE, INK, showHowTo)));
  const edge = el('div', {className: 'pindo edge'});
  app.append(edge);
}
function showHowTo() {
  const steps = [['Chagua kundi', 'Kisha bonyeza Anza.'],
    ['Weka Simu Kichwani', 'Kioo kiwaangalie wenzako.'],
    ['Sikiliza vidokezo', 'Wasitaje neno lenyewe!'],
    ['Umepatia?', 'Inamisha chini, au gusa kulia.'],
    ['Imekushinda?', 'Inamisha juu, au gusa kushoto.'],
    ['Rudisha Wima', 'Neno Jipya linakuja. Una sekunde 60 tu.']];
  screen('cream', header('Jinsi ya kucheza', showHome),
    el('div', {className: 'steps'}, ...steps.map(([a, b], i) =>
      el('div', {className: 'step'}, el('i', {}, String(i + 1)), el('div', {}, el('b', {}, a), el('small', {}, b))))));
}
function showMode() {
  match = null;
  screen(adult ? 'black' : 'cream', header('Mnachezaje?', showHome),
    el('div', {className: 'row', style: 'margin-top:1.25rem'},
      card('Cheza Kawaida', 'Bila timu', 'igiza', 4.5, BLUE, WHITE, 10.5, showList),
      card('Timu Mbili', 'Shindaneni', 'mastaa', 4.5, YELLOW, INK, 10.5, showSetup)));
}
function showSetup() {
  const first = el('input', {placeholder: 'Timu A', value: typed.a, maxLength: 14, enterKeyHint: 'done'});
  const second = el('input', {placeholder: 'Timu B', value: typed.b, maxLength: 14, enterKeyHint: 'done'});
  const keep = () => { typed.a = first.value.trim(); typed.b = second.value.trim(); };
  const choices = [2, 3, 5].map(n => {
    const button = pill(String(n), WHITE, INK, () => { typed.rounds = n; mark(); });
    button.style.minWidth = '4.5rem';
    return button;
  });
  const mark = () => choices.forEach((b, i) => b.style.background = [2, 3, 5][i] === typed.rounds ? YELLOW : WHITE);
  mark();
  screen(adult ? 'black' : 'cream',
    header('Timu Mbili', () => { keep(); showMode(); }),
    el('div', {className: 'row', style: 'margin-top:.5rem'}, first, second),
    text('Raundi kwa kila timu', .95, 'text-align:center;margin:.75rem 0 .25rem'),
    el('div', {className: 'row'}, ...choices),
    el('div', {style: 'text-align:center;margin-top:.9rem'}, pill('Anza mashindano', BLUE, WHITE, () => {
      keep();
      const a = typed.a || 'Timu A';
      let b = typed.b || 'Timu B';
      if (a.toLowerCase() === b.toLowerCase()) b += ' 2';
      match = newMatch(a, b, typed.rounds);
      showList();
    })));
}
function leaveList() {
  if (!match) return showMode();
  const shade = el('div', {className: 'shade'});
  shade.append(el('div', {className: 'sheet'},
    bold('Acha mashindano?', 1.3), text('Alama za timu zitafutwa.', 1),
    el('div', {className: 'row', style: 'margin-top:1rem'},
      pill('Hapana', '#e5e5ea', INK, () => shade.remove()),
      pill('Ndiyo', BLUE, WHITE, showMode))));
  app.append(shade);
}
function showList() {
  let title = adult ? 'Wakubwa tu' : 'Chagua kundi';
  if (match) {
    title = 'Zamu ya ' + match.names[turn(match)] + '  ·  ' +
      (tieBreak(match) ? 'Raundi ya ziada' : 'Raundi ' + (Math.floor(match.played / 2) + 1) + '/' + match.rounds);
  }
  const shown = categories.filter(c => c.adult === adult);
  const columns = shown.length === 3 || shown.length > 4 ? 3 : 2;
  const grid = el('div', {className: 'grid', style: `grid-template-columns:repeat(${columns},1fr)`},
    ...shown.map(c => {
      const colour = deckColour(c);
      return card(c.name, c.about, doodleName(c), c.adult ? 4.5 : 2.6, colour, inkOn(colour), shown.length === 2 ? 11 : 0,
        () => { current = c; showReady(); });
    }));
  screen(adult ? 'black' : 'cream', header(title, leaveList), grid);
}
function showReady() {
  const colour = deckColour(current), ink = inkOn(colour);
  const root = screen('', header('', showList),
    el('div', {className: 'row', style: 'flex:1;align-items:center;gap:1.75rem'},
      doodle(doodleName(current), 9.4),
      el('div', {},
        el('h2', {}, current.name),
        match ? bold('Zamu ya ' + match.names[turn(match)], 1.25) : null,
        text('Kadi ' + current.words.length, 1.1),
        text('Sekunde ' + seconds(), 1.1),
        el('div', {style: 'margin-top:.9rem'},
          pill('Anza!', colour === YELLOW ? INK : YELLOW, colour === YELLOW ? YELLOW : INK, begin)))));
  root.style.background = colour;
  root.style.color = ink;
}

/* ---------- a round ---------- */
async function begin() {
  unlockAudio();
  // iPhone only lets a tap ask for the tilt sensor.
  if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') {
    try { await DeviceMotionEvent.requestPermission(); } catch (e) { /* tapping still works */ }
  }
  stayAwake();
  countdown(3);
}
const quitButton = () => el('button', {className: 'quit', ariaLabel: 'Toka', onclick: e => { e.stopPropagation(); showList(); }}, '✕');
function countdown(n) {
  const number = bold(String(n), 7.5, 'color:var(--yellow)');
  screen('black middle', quitButton(), text('Weka simu kwenye paji la uso', 1.35), number);
  const state = {left: n, timer: 0};
  round = state;
  beep(880, 120);
  state.timer = setInterval(() => {
    if (document.hidden) return;
    if (--state.left === 0) return startRound();
    number.textContent = state.left;
    beep(880, 120);
  }, 1000);
}
function startRound() {
  stopRound();
  const timer = el('div', {className: 'timer'}, String(seconds()));
  const wordBox = el('div', {className: 'word'});
  const quit = quitButton();
  quit.addEventListener('pointerdown', e => e.stopPropagation());
  const root = screen('play', quit, timer, wordBox,
    el('div', {className: 'hints'}, el('span', {}, '‹ Ruka'), el('span', {}, 'Umepatia ›')));
  app.append(el('div', {className: 'pindo edge'}));
  const r = {playing: true, left: seconds() * 1000, last: performance.now(), score: 0, list: [], word: '',
    waiting: false, armed: false, timer: 0, pause: 0};
  round = r;
  const show = s => {
    wordBox.style.fontSize = (s.length <= 10 ? 4.7 : s.length <= 18 ? 3.7 : 2.8) + 'rem';
    wordBox.textContent = s;
  };
  r.next = () => { r.waiting = false; r.word = draw(current); root.className = 'screen play'; show(r.word); };
  r.answer = ok => {
    if (r.waiting) return;
    r.waiting = true;
    r.score += points(ok);
    r.list.push([r.word, ok]);
    root.className = 'screen play ' + (ok ? 'yes' : 'no');
    show(ok ? 'UMEPATIA!' : 'RUKA');
    if (ok) { beep(1000, 100); beep(1500, 150, .1); } else beep(220, 250);
    if (navigator.vibrate) navigator.vibrate(ok ? 120 : 300);
    r.pause = setTimeout(r.next, 800);
  };
  root.addEventListener('pointerdown', e => {
    if (e.target.closest('.quit')) return;
    // When the screen is turned by CSS, "right" runs down the physical display.
    const sideways = matchMedia('(orientation: portrait)').matches;
    r.answer(sideways ? e.clientY > innerHeight / 2 : e.clientX > innerWidth / 2);
  });
  r.timer = setInterval(() => {
    const now = performance.now(), before = Math.ceil(r.left / 1000);
    if (!document.hidden) r.left -= Math.min(now - r.last, 250);
    r.last = now;
    if (r.left <= 0) return endRound();
    const s = Math.ceil(r.left / 1000);
    timer.textContent = s;
    if (s <= 5 && s !== before) beep(880, 80);
  }, 100);
  r.next();
}
function stopRound() {
  if (!round) return;
  clearInterval(round.timer);
  clearTimeout(round.pause);
  round = null;
}
window.addEventListener('devicemotion', e => {
  const r = round, g = e.accelerationIncludingGravity;
  if (!r || !r.playing || !g || g.z === null) return;
  // z is about 0 with the phone upright, negative with the screen facing the floor.
  const z = IOS ? -g.z : g.z;
  if (Math.abs(z) < 4) r.armed = true;
  else if (r.armed && !r.waiting && Math.abs(z) > 7) { r.armed = false; r.answer(z < 0); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && round) stayAwake(); });

function endRound() {
  const r = round;
  if (!r.waiting) r.list.push([r.word, null]);   // time ran out: no points lost
  stopRound();
  [0, .25, .5].forEach(d => beep(660, 220, d));
  if (navigator.vibrate) navigator.vibrate(700);
  const side = el('div', {className: 'side'});
  if (!match) {
    side.append(bold(r.score >= 16 ? 'Umetisha!' : r.score >= 8 ? 'Safi sana!' : 'Jaribu tena!', 1.4),
      bold('Alama ' + r.score, 3, 'color:var(--dark)'),
      el('div', {style: 'margin-top:.8rem'}, pill('Cheza tena', '#005c8c', WHITE, showReady)),
      pill('Makundi', 'transparent', '#005c8c', showList));
  } else {
    const who = turn(match), m = match;
    m.totals[who] += r.score;
    m.played++;
    side.append(bold(m.names[who], 1.25), bold('Alama ' + r.score, 2.5, 'color:var(--dark)'),
      text('Jumla', .9, 'color:var(--muted)'),
      ...m.names.map((n, i) => text(n + ': Alama ' + m.totals[i], 1.05, i === who ? 'font-weight:700' : '')),
      el('div', {style: 'margin-top:.6rem'},
        pill(over(m) ? 'Angalia mshindi' : 'Endelea', '#005c8c', WHITE, () => over(m) ? showWinner() : showList())));
  }
  const words = el('div', {className: 'words'}, ...r.list.map(([w, ok]) =>
    el('p', {className: ok ? 'ok' : ''}, (ok === null ? '–   ' : ok ? '✔ +2   ' : '✘   ') + w)));
  screen('cream result', side, words);
}
function showWinner() {
  const m = match, w = m.totals[0] > m.totals[1] ? 0 : 1;
  const root = screen('middle',
    doodle('mastaa', 4.5, INK),
    el('h2', {}, m.names[w] + ' mshindi!'),
    bold('Alama ' + m.totals[w], 1.9),
    text(m.names[1 - w] + ': Alama ' + m.totals[1 - w], 1.1),
    el('div', {className: 'row', style: 'margin-top:1rem'},
      pill('Mwanzo', WHITE, INK, showHome),
      pill('Cheza tena', INK, YELLOW, () => { match = newMatch(m.names[0], m.names[1], m.rounds); showList(); })));
  root.style.background = YELLOW;
  root.style.color = INK;
}

/* ---------- start ---------- */
function resize() {
  // Everything is sized from the short side of the screen, so it fits every phone.
  const short = Math.min(innerWidth, innerHeight);
  document.documentElement.style.fontSize = Math.max(13, Math.min(short / 23.5, 28)) + 'px';
}
function parse(source) {
  const list = [];
  for (const raw of source.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('@')) {
      const [f, name, about] = line.slice(1).split('|');
      list.push({adult: f === 'W', name, about, words: [], deck: []});
    } else if (list.length) list[list.length - 1].words.push(line);
  }
  return list;
}
addEventListener('resize', resize);
resize();
fetch('kadi.txt').then(r => r.text()).then(t => { categories = parse(t); showHome(); })
  .catch(() => app.replaceChildren(el('div', {className: 'screen black middle'}, 'Imeshindikana kupakia. Fungua tena.')));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
