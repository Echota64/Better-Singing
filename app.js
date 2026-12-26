import { L, lang, setLang, num } from './i18n.js';
import { store, streak, day } from './store.js';
import { audio } from './audio.js';
import { noteName, isBlack, StableNote } from './pitch.js';
import { TYPES, typeById, classify } from './voice.js';
import { songs as songList, songById } from './songs.js';
import { EXERCISES, LESSONS, SKILLS, LEVELS, exById, lessonById, lessonDone, todaysPlan } from './course.js';
import { buildScale, buildEar, buildSong } from './timeline.js';
import { Lane, FreeLane } from './lane.js';

const main = document.querySelector('main'), $ = (s, r = main) => r.querySelector(s), $$ = (s, r = main) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
let cleanup = [], viewId = 0;
const onLeave = f => cleanup.push(f);
const go = h => { if (location.hash === h) route(); else location.hash = h; };
const plural = (n, w) => `${n} ${L(n === 1 ? w : w + 's')}`;
const dayNumber = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);

/** The part of the measured range that is healthy to train in. */
function trainingRange(u) {
  const t = typeById(u.type);
  if (u.range) return { low: u.range.low + 1, high: Math.max(u.range.low + 8, u.range.high - 2) };
  if (t) return { low: t.low + 2, high: t.high - 4 };
  return { low: 50, high: 65 };
}

function toast(text) {
  const el = document.getElementById('toast'); el.textContent = text; el.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 5000);
}
const micProblem = e => ({
  NotAllowedError: L("The microphone is blocked. Click the icon next to the address, allow the microphone, then try again."),
  NotFoundError: L("No microphone found. Plug one in and try again."),
  NotReadableError: L("Another program is using the microphone. Close it and try again."),
  InsecureError: L("The browser only allows the microphone on https pages. Open the app from its GitHub Pages address."),
}[e?.name] || L("The microphone did not start. Check that it is connected and allowed for this page."));

// ---- Shared pieces ----
function keyboard({ from = 36, to = 84, range, mark = [], label = '' }) {
  const whites = []; for (let m = from; m <= to; m++) if (!isBlack(m)) whites.push(m);
  const W = 100 / whites.length, xOf = m => whites.indexOf(m) * W, on = m => range && m >= Math.round(range.low) && m <= Math.round(range.high);
  const cls = m => (mark.includes(m) ? ' mark' : on(m) ? ' on' : '');
  return `<div class="keys" role="img" aria-label="${esc(label || (range ? L('Piano keys lit from {a} to {b}', { a: noteName(range.low), b: noteName(range.high) }) : L("Piano keyboard")))}">${
    whites.map(m => `<i class="w${cls(m)}" data-m="${m}" style="left:${xOf(m)}%;width:${W}%">${m % 12 === 0 ? `<b>${noteName(m)}</b>` : ''}</i>`).join('')}${
    Array.from({ length: to - from + 1 }, (_, i) => from + i).filter(isBlack).map(m => `<i class="k${cls(m)}" data-m="${m}" style="left:${xOf(m - 1) + W * 0.68}%;width:${W * 0.64}%"></i>`).join('')}</div>`;
}
const lightKeys = (el, range, now) => $$('.keys i', el).forEach(k => {
  const m = +k.dataset.m; k.classList.toggle('on', !!range && m >= Math.round(range.low) && m <= Math.round(range.high)); k.classList.toggle('mark', now != null && m === Math.round(now));
});
const lastScore = id => { const l = store.user.log.filter(e => e.id === id && e.score != null); return l.length ? Math.max(...l.map(e => e.score)) : null; };
const best = id => { const s = lastScore(id); return s == null ? '' : `<span class="best">${L('Best {n}', { n: s })}</span>`; };
const row = (href, title, text, side = '', done = false) => `<li><a class="row${done ? ' done' : ''}" href="${href}"><span class="tick" aria-hidden="true"></span><span class="grow"><strong>${esc(title)}</strong><small>${esc(text)}</small></span>${side}${done ? `<span class="sr">${L("Done")}</span>` : ''}</a></li>`;
const back = (href, text) => `<a class="back" href="${href}">${L('Back to {x}', { x: esc(text) })}</a>`;
const page = html => { main.innerHTML = html; };

// ---- Welcome ----
function welcome() {
  const users = store.list();
  page(`<section class="welcome">
    <div class="intro">
      <h1>${L("Every voice has a place on the keyboard. Find yours, then train it.")}</h1>
      <div class="types">${TYPES.map(t => `<div class="span"><span style="margin-left:${(t.low - 36) / 49 * 100}%;width:${(t.high - t.low + 1) / 49 * 100}%">${L(t.name).replace(/ \(.*/, '')}</span></div>`).join('')}${keyboard({ label: L("Usual ranges of the six voice types over a piano keyboard") })}</div>
    </div>
    <div class="signin">
      ${users.length ? `<h2>${L("Who is singing?")}</h2><ul class="people">${users.map(u => `<li><button class="person" data-name="${esc(u.name)}">${esc(u.name)}</button></li>`).join('')}</ul><h2>${L("Someone new")}</h2>` : `<h2>${L("Start singing")}</h2>`}
      <form>
        <label for="name">${L("Your name")}</label><input id="name" maxlength="40" autocomplete="nickname" required>
        <fieldset><legend>${L("Your experience")}</legend>
          <label class="opt"><input type="radio" name="level" value="1" checked><span><b>${L("I am just starting")}</b>${L("Breath, posture and singing in tune")}</span></label>
          <label class="opt"><input type="radio" name="level" value="2"><span><b>${L("I sing now and then")}</b>${L("Registers, vowels, support and leaps")}</span></label>
          <label class="opt"><input type="radio" name="level" value="3"><span><b>${L("I am experienced")}</b>${L("Dynamics, agility, vibrato, full range")}</span></label></fieldset>
        <button class="primary">${L("Create my profile")}</button>
      </form>
      <p class="quiet">${L("Profiles have no password and stay in this browser. Nothing you sing is uploaded.")}</p>
      ${isIOS && !standalone() ? `<p class="watch">${L("On iPhone and iPad, add the app to your home screen first and create your profile there. Safari can delete saved data after a week without a visit, and the installed app keeps its own profiles.")}</p>` : ''}
      <label class="link">${L("Restore a backup file")}<input type="file" accept=".json,application/json" hidden id="restore"></label>
    </div></section>`);
  $$('.person').forEach(b => { b.onclick = () => { store.open(b.dataset.name); go('#today'); }; });
  $('form').onsubmit = e => {
    e.preventDefault(); const name = $('#name').value.trim(); if (!name) return;
    if (store.exists(name)) { store.open(name); toast(L('Welcome back, {x}.', { x: store.user.name })); return go('#today'); }
    navigator.storage?.persist?.().catch(() => {});
    if (!store.create(name, +$('[name=level]:checked').value)) toast(L("This browser does not allow saving, so progress will be lost when you close the page."));
    go('#voice');
  };
  bindRestore();
}
function bindRestore() {
  $('#restore').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { store.importText(await f.text()); toast(L('Restored the profile of {x}.', { x: store.user.name })); go('#today'); } catch { toast(L("That file is not a Better Singing backup.")); }
    e.target.value = '';
  };
}

// ---- Today ----
function today() {
  const u = store.user, t = typeById(u.type), plan = todaysPlan(u, songList(), dayNumber()), log = u.log.filter(e => e.day === day());
  const items = plan.map(p => {
    if (p.type === 'lesson') { const l = lessonById(p.id); return row('#lesson/' + l.id, L(l.title), L('Lesson: ') + l.ex.map(e => L(exById(e).name)).join(', '), '', lessonDone(u, l)); }
    const x = p.type === 'song' ? songById(p.id) : exById(p.id);
    return row(`#${p.type}/${p.id}`, p.type === 'song' ? x.title : L(x.name), p.type === 'song' ? L('Sing-along to finish') : L(x.about), '', log.some(e => e.id === p.id));
  }).join('');
  const s = streak(u.log), week = u.log.filter(e => Date.now() - e.at < 7 * 864e5).reduce((a, e) => a + (e.sec || 0), 0);
  page(`<section class="stage">
      <div class="stagehead"><h1>${L('Hello, {x}', { x: esc(u.name) })}</h1>
      ${t ? `<p>${L('Your voice type: {x}', { x: `<b>${L(t.name)}</b>` })}${u.range ? L(', from {a} to {b}', { a: noteName(u.range.low), b: noteName(u.range.high) }) : ''}. <a href="#voice">${L("Measure again")}</a></p>` : `<p>${L("Find out your voice type so every exercise fits your range.")}</p><a class="button primary" href="#voice">${L("Find my voice type")}</a>`}</div>
      ${keyboard({ range: u.range || (t && { low: t.low, high: t.high }) })}</section>
    <div class="cols"><section><h2>${L("Today's session")}</h2><p class="quiet">${L("About ten minutes. Start with the warm-up.")}</p><ul class="rows">${items}</ul></section>
    <aside><h2>${L("This week")}</h2><p>${s ? L('{x} in a row.', { x: `<b>${plural(s, 'day')}</b>` }) : L("Sing something today to start a streak.")} ${week >= 60 ? L('{x} of practice in the last seven days.', { x: `<b>${plural(Math.round(week / 60), 'minute')}</b>` }) : ''}</p>
      <h2>${L("Look after your voice")}</h2><p>${L("Singing should never hurt. If it scratches or tightens, rest and drink water. If you stay hoarse for more than three weeks, see a doctor.")}</p></aside></div>`);
}

// ---- Lessons ----
function learn() {
  const u = store.user;
  page(`<h1>${L("Learn")}</h1><p class="lead">${L("Fifteen lessons from the first breath to the full range. Go in order, or jump to what you need.")}</p>${[1, 2, 3].map(lv => `<section><h2>${L(LEVELS[lv])}</h2><ul class="rows">${
    LESSONS.filter(l => l.level === lv).map(l => row('#lesson/' + l.id, L(l.title), l.ex.map(e => L(exById(e).name)).join(', '), '', lessonDone(u, l))).join('')}</ul></section>`).join('')}`);
}
function lesson(id) {
  const l = lessonById(id), u = store.user; if (!l) return go('#learn');
  const i = LESSONS.indexOf(l), next = LESSONS[i + 1], done = lessonDone(u, l);
  page(`${back('#learn', L("lessons"))}<article class="read"><h1>${L(l.title)}</h1><p class="lead">${L(l.why)}</p>
    <h2>${L("How to do it")}</h2><ol>${l.how.map(h => `<li>${L(h)}</li>`).join('')}</ol>
    <p class="watch"><b>${L("Watch out for:")}</b> ${L(l.watch)}</p>
    <h2>${L("Now practise")}</h2><ul class="rows">${l.ex.map(e => { const x = exById(e); return row(`#ex/${e}/${l.id}`, L(x.name), L(x.about), best(e), !!u.lessons[l.id + '/' + e]); }).join('')}</ul>
    ${done && next ? `<p><a class="button primary" href="#lesson/${next.id}">${L('Next lesson: {x}', { x: L(next.title) })}</a></p>` : ''}</article>`);
}
function exercises() {
  page(`<h1>${L("Exercises")}</h1><p class="lead">${L("Everything from the lessons, sorted by what it trains.")}</p>${Object.entries(SKILLS).filter(([k]) => k !== 'song').map(([k, name]) => `<section><h2>${L(name)}</h2><ul class="rows">${
    EXERCISES.filter(e => e.skill === k).map(e => row('#ex/' + e.id, L(e.name), L(e.about), `<span class="lv">${L(LEVELS[e.level])}</span>${best(e.id)}`)).join('')}</ul></section>`).join('')}`);
}
function songs() {
  const r = trainingRange(store.user);
  page(`<h1>${L("Songs")}</h1><p class="lead">${L("Each song is moved into your range automatically.")}</p>
    <a class="own" href="#own"><strong>${L("Sing with your own track")}</strong><span>${L("Load a song or karaoke file from this device, add the lyrics and see your pitch while you sing.")}</span></a>
    ${[1, 2, 3].map(lv => `<section><h2>${L({ 1: 'Easy', 2: 'Medium', 3: 'Demanding' }[lv])}</h2><ul class="rows">${songList().filter(s => s.level === lv).map(s => row('#song/' + s.id, s.title, s.origin, `${s.hi - s.lo > r.high - r.low ? `<span class="lv">${L("Wider than your range")}</span>` : ''}${best(s.id)}`)).join('')}</ul></section>`).join('')}`);
}

// ---- Finishing an exercise ----
function finish({ id, skill, sec, score, lessonId }) {
  const u = store.user;
  if (lessonId) u.lessons[lessonId + '/' + id] = day();
  if (!store.log({ id, skill, sec: Math.round(sec), score })) toast(L("This result could not be saved. The browser storage is full or blocked."));
}
const doneLinks = lessonId => lessonId ? `<a class="button" href="#lesson/${lessonId}">${L("Back to the lesson")}</a>` : `<a class="button" href="#today">${L("Back to today")}</a>`;

function feedback(r, ex) {
  const out = [];
  if (ex?.swell) out.push(r.swell > 0.6 ? L("Your volume followed the swell well.") : L("The volume stayed too flat. Start softer than feels natural, so there is room to grow."));
  if (ex?.vibrato) {
    if (r.vib.length) { const m = f => r.vib.reduce((a, v) => a + v[f], 0) / r.vib.length; out.push(L('Vibrato heard: about {a} waves a second, {b} cents wide.', { a: num(m('rate')), b: Math.round(m('extent') * 100) })); }
    else out.push(L("No regular vibrato yet. That is fine: a calm, steady note comes first."));
  }
  if (Math.abs(r.cents) >= 12) out.push(r.cents < 0 ? L('You sang about {n} cents flat on average. Keep the air moving and think of the upper edge of the note.', { n: -r.cents }) : L('You sang about {n} cents sharp on average. Use less push and relax your jaw.', { n: r.cents }));
  else out.push(L("Your notes were centred, neither flat nor sharp overall."));
  if (r.voiced < 0.7) out.push(L("Some notes were cut short. Hold each one to the end of its bar."));
  return out;
}

// ---- Exercise screen ----
function exercise(id, lessonId) {
  const ex = exById(id); if (!ex) return go('#exercises');
  const head = `${lessonId && lessonById(lessonId) ? back('#lesson/' + lessonId, L(lessonById(lessonId).title)) : back('#exercises', L("exercises"))}<h1>${L(ex.name)}</h1><p class="lead">${L(ex.about)}</p>`;
  ({ steps: stepsView, breath: breathView, hiss: hissView, scale: laneView, ear: laneView })[ex.kind](ex, head, lessonId);
}

function laneView(ex, head, lessonId) {
  const make = () => { const u = store.user, g = u.headphones && ex.kind !== 'ear'; return { ...(ex.kind === 'ear' ? buildEar(ex, trainingRange(u)) : buildScale(ex, trainingRange(u), g)), guide: g }; };
  player({ head, how: L(ex.how), make, id: ex.id, skill: ex.skill, ex, lessonId });
}
function song(id) {
  const s = songById(id); if (!s) return go('#songs');
  const opt = { speed: 1, key: 0 };
  player({ head: `${back('#songs', L("songs"))}<h1>${s.title}</h1><p class="lead">${s.origin}</p>`, how: s.tip, id, skill: 'song', song: s, seconds: 5,
    make: () => ({ ...buildSong(s, trainingRange(store.user), opt), guide: store.user.headphones }),
    extra: `<label>${L("Speed")} <select id="speed">${[60, 75, 90, 100, 110].map(v => `<option value="${v / 100}"${v === 100 ? ' selected' : ''}>${v}%</option>`).join('')}</select></label>
      <span class="step">${L("Key")} <button type="button" id="kd" aria-label="${L("Lower key")}">−</button><output id="kv">0</output><button type="button" id="ku" aria-label="${L("Higher key")}">+</button></span>`,
    bind: redo => {
      $('#speed').onchange = e => { opt.speed = +e.target.value; redo(); };
      const k = d => { opt.key = Math.max(-7, Math.min(7, opt.key + d)); $('#kv').textContent = opt.key > 0 ? '+' + opt.key : opt.key; redo(); };
      $('#kd').onclick = () => k(-1); $('#ku').onclick = () => k(1);
    } });
}

function player({ head, how, make, id, skill, ex, song, lessonId, seconds = 6, extra = '', bind }) {
  const u = store.user, my = viewId;
  page(`${head}<p class="how">${how}</p>
    <div class="lane"><canvas aria-label="${L("Pitch lane: bars show the notes to sing, the line shows your voice")}"></canvas><p class="verdict" aria-live="off"></p></div>
    ${song ? '<div class="lyrics" aria-hidden="true"><p class="cur"></p><p class="nxt"></p></div>' : ''}
    <div class="controls"><button class="primary" id="go">${L("Start")}</button><button id="pause" hidden>${L("Pause")}</button><button id="stop" hidden>${L("Stop")}</button>
      <span class="setup">${extra}<label class="check"><input type="checkbox" id="phones"${u.headphones ? ' checked' : ''}> ${L("I wear headphones")}</label></span></div>
    <p class="quiet" id="note"></p><div class="result" aria-live="polite"></div>`);
  let lane, tl, url;
  const canvas = $('canvas'), verdict = $('.verdict');
  const words = song && song.lines.map(l => l.map((n, i) => { const s = song.notes[n].syl; return `<span data-n="${n}">${esc(s.replace(/-$/, ''))}</span>${s.endsWith('-') || i === l.length - 1 ? '' : ' '}`; }).join(''));
  let shownLine = -1, sungIdx = -2;
  const lyrics = t => {
    let i = tl.notes.findIndex(n => n.t + n.d > t); if (i < 0) i = tl.notes.length - 1;
    const line = tl.notes[i].line;
    if (line !== shownLine) { shownLine = line; $('.cur').innerHTML = words[line]; $('.nxt').innerHTML = words[line + 1] || ''; sungIdx = -2; }
    const at = t >= tl.notes[i].t ? i : i - 1;
    if (at !== sungIdx) { sungIdx = at; $$('.cur span').forEach(s => s.classList.toggle('sung', +s.dataset.n <= at)); }
  };
  const prepare = () => {
    lane?.stop(); tl = make(); shownLine = -1;
    lane = new Lane({ canvas, notes: tl.notes, sounds: tl.sounds, guide: tl.guide, level: u.level, volume: u.guide, seconds, onFrame, onEnd });
    if (song) lyrics(0);
    $('#note').textContent = (tl.stretch ? L("This goes beyond your comfortable range. Sing the highest notes lightly, or an octave lower. ") : '') +
      (u.headphones ? L("The melody plays along with you.") : ex?.kind === 'ear' ? '' : L("With headphones on, the melody can play along without confusing the microphone."));
  };
  const onFrame = (t, r) => {
    if (song) lyrics(t);
    const n = tl.notes.find(n => t >= n.t && t < n.t + n.d), p = lane.trace[lane.trace.length - 1];
    let text = '';
    if (n?.demo) text = L("Listen");
    else if (n && n.glideTo == null && p?.[1] != null) { const d = p[1] - n.midi; text = Math.abs(d) <= lane.tol ? L("On pitch") : d < 0 ? L("Higher") : L("Lower"); }
    if (text !== verdict.textContent) { verdict.textContent = text; verdict.dataset.ok = text === L("On pitch"); }
  };
  const mode = on => { $('#go').hidden = on; $('#pause').hidden = $('#stop').hidden = !on; $('.setup').inert = on; $('#pause').textContent = L("Pause"); if (!on) verdict.textContent = ''; };
  const onEnd = (r, rec) => {
    if (my !== viewId) { if (rec) URL.revokeObjectURL(rec); return; }
    mode(false); $('#go').textContent = L("Sing again");
    if (url) URL.revokeObjectURL(url); url = rec;
    const heard = r.voiced > 0.15;
    if (heard) finish({ id, skill, sec: lane.end, score: r.score, lessonId });
    $('.result').innerHTML = heard ? `<h2>${L('{n} out of 100', { n: r.score })}</h2><p>${feedback(r, ex).join(' ')}</p>${url ? `<h3>${L("Listen back")}</h3><audio controls></audio>` : ''}<p>${doneLinks(lessonId)}</p>`
      : `<h2>${L("I could not hear you")}</h2><p>${L("Move closer to the microphone, check that the right one is selected in your browser, and sing at talking volume or louder. This round was not counted.")}</p>`;
    if (heard && url) $('.result audio').src = url;
    $('.result').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  $('#go').onclick = async () => {
    $('#go').disabled = true;
    try { await audio.mic(u.headphones); } catch (e) { if (my === viewId) { toast(micProblem(e)); $('#go').disabled = false; } return; }
    if (my !== viewId) return audio.closeMic();
    $('#go').disabled = false; $('.result').innerHTML = ''; prepare(); lane.start(); mode(true); $('#pause').focus(); keepAwake();
  };
  $('#pause').onclick = async () => { $('#pause').textContent = await lane.togglePause() ? L("Continue") : L("Pause"); };
  $('#stop').onclick = () => { prepare(); mode(false); $('#go').focus(); };
  $('#phones').onchange = e => { store.save({ headphones: e.target.checked }); prepare(); };
  bind?.(prepare); prepare();
  onLeave(() => { lane.stop(); audio.closeMic(); if (url) URL.revokeObjectURL(url); });
}
async function keepAwake() { try { const l = await navigator.wakeLock?.request('screen'); if (l) onLeave(() => l.release()); } catch { /* optional */ } }

// ---- Guided body steps ----
function stepsView(ex, head, lessonId) {
  let i = 0, left = 0, timer, paused = false;
  page(`${head}<div class="card"><h2 id="st"></h2><p id="tx"></p><p class="count" id="ct"></p></div><div class="controls"><button class="primary" id="go">${L("Start")}</button><button id="skip" hidden>${L("Next step")}</button></div><div class="result" aria-live="polite"></div>`);
  const total = ex.steps.reduce((a, s) => a + s[2], 0);
  const show = () => { const s = ex.steps[i]; $('#st').textContent = L(s[0]); $('#tx').textContent = L(s[1]); left = s[2]; $('#ct').textContent = plural(left, 'second'); };
  const next = () => {
    if (++i < ex.steps.length) { show(); return; }
    clearInterval(timer); timer = null; $('#skip').hidden = true; $('#go').textContent = L("Do it again"); i = 0;
    finish({ id: ex.id, skill: ex.skill, sec: total, lessonId });
    $('.card').hidden = true; $('.result').innerHTML = `<h2>${L("Loose and ready")}</h2><p>${L("Notice how your neck and jaw feel now. That is the feeling to sing with.")}</p><p>${doneLinks(lessonId)}</p>`;
  };
  show();
  $('#go').onclick = () => {
    if (!timer) { paused = false; $('.card').hidden = false; $('.result').innerHTML = ''; show(); $('#skip').hidden = false; timer = setInterval(() => { if (paused) return; if (--left <= 0) next(); else $('#ct').textContent = plural(left, 'second'); }, 1000); $('#go').textContent = L("Pause"); }
    else { paused = !paused; $('#go').textContent = paused ? L("Continue") : L("Pause"); }
  };
  $('#skip').onclick = next; onLeave(() => clearInterval(timer));
}

// ---- Breathing ----
const PHASE = { in: 'Breathe in', hold: 'Suspend', out: 'Breathe out', pulse: 'Pulse on "s"' };
function breathView(ex, head, lessonId) {
  const my = viewId; let raf, starting;
  page(`${head}<p class="how">${L(ex.how)}</p><div class="breath"><div class="ribs"></div><div class="say"><strong>${L("Ready")}</strong><span></span></div></div><p class="round"></p>
    <div class="controls"><button class="primary" id="go">${L("Start")}</button></div><div class="result" aria-live="polite"></div>`);
  const plan = [];
  for (let r = 0, t = 0; r < ex.rounds; r++) for (const [k, d] of ex.phases) { const len = d + (ex.grow || 0) * r; plan.push({ k, t, d: len, r, levels: [], frames: 0, loud: 0 }); t += len; }
  const total = plan[plan.length - 1].t + plan[plan.length - 1].d, ribs = $('.ribs');
  const size = v => { ribs.style.transform = `scale(${0.55 + 0.45 * v}, ${0.8 + 0.2 * v})`; };
  size(0);
  const reset = () => { cancelAnimationFrame(raf); raf = null; size(0); $('.say strong').textContent = L("Ready"); $('.say span').textContent = ''; $('.round').textContent = ''; $('#go').textContent = L("Start again"); };
  $('#go').onclick = async () => {
    if (raf) return reset();
    if (starting) return; starting = true;
    let mic = false;
    try { if (ex.listen) { await audio.mic(store.user.headphones); mic = true; } else await audio.wake(); } catch (e) { if (my === viewId) toast(micProblem(e) + L(" You can still follow the breathing.")); }
    starting = false; if (my !== viewId) return audio.closeMic();
    plan.forEach(p => { p.levels = []; p.frames = p.loud = 0; }); $('.result').innerHTML = ''; $('#go').textContent = L("Stop"); keepAwake();
    const t0 = performance.now() + 400; let cur = null;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const t = Math.max(0, (performance.now() - t0) / 1000);
      if (t >= total) { cancelAnimationFrame(raf); raf = null; return end(mic); }
      const p = plan.findLast(p => p.t <= t), f = (t - p.t) / p.d;
      if (p !== cur) { cur = p; $('.say strong').textContent = p.k === 'out' && ex.listen ? L("Hiss \"sss\"") : L(PHASE[p.k]); $('.round').textContent = L('Round {a} of {b}', { a: p.r + 1, b: ex.rounds }); if (audio.ctx?.state === 'running' && !mic) audio.click(audio.ctx.currentTime, p.k === 'in'); }
      $('.say span').textContent = Math.ceil(p.d - (t - p.t));
      size(p.k === 'in' ? f : p.k === 'hold' ? 1 : p.k === 'pulse' ? 0.75 + 0.25 * Math.abs(Math.cos((t - p.t) * Math.PI * 1.5)) : 1 - f);
      if (mic && p.k === 'out' && t - p.t > 0.7 && p.d - (t - p.t) > 0.5) { const r = audio.read(); p.frames++; if (r.loud) { p.loud++; p.levels.push(20 * Math.log10(r.level)); } } else if (mic) audio.read();
    };
    frame();
  };
  const end = mic => {
    reset(); let score, text = L("Shake out your arms and breathe normally for a moment.");
    if (mic) {
      const outs = plan.filter(p => p.k === 'out' && p.loud > p.frames * 0.5 && p.levels.length > 20);
      if (outs.length) {
        const sd = outs.reduce((a, p) => { const m = p.levels.reduce((x, y) => x + y, 0) / p.levels.length; return a + Math.sqrt(p.levels.reduce((x, y) => x + (y - m) ** 2, 0) / p.levels.length); }, 0) / outs.length;
        score = Math.round(Math.max(0, Math.min(100, 100 - (sd - 0.8) * 14)));
        text = score >= 80 ? L("Your air stream was very even. Take this feeling into long notes.") : score >= 55 ? L("Mostly even. Hold a little air back at the start so the end does not fade.") : L("The hiss swelled and faded a lot. Make it thinner and quieter, and keep your ribs wide.");
      } else text = L("The hiss was too quiet to measure. Sit closer to the microphone next time.");
    }
    finish({ id: ex.id, skill: ex.skill, sec: total, score, lessonId });
    $('.result').innerHTML = `<h2>${score == null ? L("Done") : L('Steadiness {n} out of 100', { n: score })}</h2><p>${text}</p><p>${doneLinks(lessonId)}</p>`;
  };
  onLeave(() => { cancelAnimationFrame(raf); audio.closeMic(); });
}

function hissView(ex, head, lessonId) {
  const my = viewId; let raf;
  page(`${head}<p class="how">${L(ex.how)}</p><div class="breath"><div class="ribs"></div><div class="say"><strong>${L("Ready")}</strong><span>${num(0)}</span></div></div>
    <p class="round">${store.user.hiss ? L('Your best: {n} seconds', { n: num(store.user.hiss) }) : ''}</p><div class="controls"><button class="primary" id="go">${L("Start")}</button></div><div class="result" aria-live="polite"></div>`);
  $('#go').onclick = async () => {
    if (raf) { cancelAnimationFrame(raf); raf = null; $('#go').textContent = L("Start"); $('.say strong').textContent = L("Ready"); return; }
    try { await audio.mic(store.user.headphones); } catch (e) { if (my === viewId) toast(micProblem(e)); return; }
    if (my !== viewId) return audio.closeMic();
    $('.result').innerHTML = ''; $('#go').textContent = L("Stop"); $('.say strong').textContent = L("Breathe in, then hiss"); $('.say span').textContent = num(0); keepAwake();
    let begin = null, last = 0, floor = [], gate = null; const t0 = performance.now();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const now = performance.now(), r = audio.read(), t = now - t0;
      if (t < 1200) { if (t > 300) floor.push(r.level); return; }       // learn the room noise first
      if (gate == null) gate = Math.max(0.004, floor.sort((a, b) => a - b)[floor.length >> 1] * 2.5 || 0);
      if (r.level > gate) { if (begin == null) { begin = now; $('.say strong').textContent = L("Keep going"); } last = now; }
      if (begin != null) {
        const s = (last - begin) / 1000; $('.say span').textContent = num(s); $('.ribs').style.transform = `scale(${Math.max(0.55, 1 - s / 60)},${Math.max(0.8, 1 - s / 130)})`;
        if (now - last > 500) { if (s < 2) { begin = null; $('.say strong').textContent = L("Breathe in, then hiss"); } else end(s); }
      }
    };
    frame();
  };
  const end = s => {
    cancelAnimationFrame(raf); raf = null; $('#go').textContent = L("Try again"); $('.say strong').textContent = L("Done");
    const record = s > store.user.hiss; if (record) store.save({ hiss: s });
    finish({ id: ex.id, skill: ex.skill, sec: s + 6, lessonId });
    $('.round').textContent = L('Your best: {n} seconds', { n: num(store.user.hiss) });
    $('.result').innerHTML = `<h2>${num(s)} ${L('seconds')}</h2><p>${record ? L("That is your best so far. ") : ''}${s < 15 ? L("Try a thinner hiss: less air out means a longer line.") : s < 30 ? L("A solid breath for long phrases. Now keep it equally loud to the end.") : L("Excellent control. Now bring that economy into your singing.")}</p><p>${doneLinks(lessonId)}</p>`;
  };
  onLeave(() => { cancelAnimationFrame(raf); audio.closeMic(); });
}

// ---- Voice type test ----
function voice() {
  const u = store.user, my = viewId, got = {}; let raf;
  const STEPS = [
    { k: 'comfort', title: 'Sing a comfortable note', text: 'Say "ah" the way you talk, then hold it as a sung note. Do this for a few seconds.', pick: v => v[v.length >> 1] },
    { k: 'low', title: 'Slide down to your lowest note', text: 'Sing "ah" and walk down step by step. Hold each note for a second. Stop where the tone turns into a creak or only air is left.', pick: v => v[0] },
    { k: 'high', title: 'Climb to your highest note', text: 'Now go up step by step on "ah" or "oo", holding each note for a second. Stop before it squeezes or flips into a thin, airy sound.', pick: v => v[v.length - 1] },
  ];
  const intro = () => {
    page(`<article class="read"><h1>${L("Find your voice type")}</h1><p class="lead">${L("Three short tasks, about two minutes. You sing, the app listens and lights up the keys.")}</p>
      <ul class="plain"><li>${L("Find a quiet room.")}</li><li>${L("Hum for a minute first. A cold voice tests smaller than it is.")}</li><li>${L("Stop if anything hurts.")}</li></ul>
      <div class="controls"><button class="primary" id="go">${L("Start the test")}</button><a class="button" href="#today">${L("Skip for now")}</a></div>
      <details><summary>${L("I already know my voice type")}</summary><div class="chips">${TYPES.map(t => `<button data-t="${t.id}">${L(t.name)}</button>`).join('')}</div></details></article>`);
    $('#go').onclick = async () => { try { await audio.mic(u.headphones); } catch (e) { if (my === viewId) toast(micProblem(e)); return; } if (my === viewId) run(0); else audio.closeMic(); };
    $$('[data-t]').forEach(b => { b.onclick = () => { store.save({ type: b.dataset.t, range: null }); go('#today'); }; });
  };
  const run = i => {
    const s = STEPS[i], stable = new StableNote(0.5), seen = [];
    page(`<h1>${L(s.title)}</h1><p class="lead">${L(s.text)}</p><p class="big" aria-live="off"><span id="now">Listening</span></p>${keyboard({ from: 33, to: 89 })}
      <p class="round" id="found">${L("Hold a note until its key lights up.")}</p>
      <div class="controls"><button class="primary" id="ok" disabled>${i < 2 ? L("Keep this and go on") : L("Show my voice type")}</button><button id="again">${L("Clear and repeat")}</button></div>`);
    const show = () => { const v = [...seen].sort((a, b) => a - b), best = v.length && s.pick(v); got[s.k] = v.length ? best : undefined; $('#ok').disabled = !v.length; $('#found').textContent = v.length ? `${L({ comfort: 'Comfortable note so far:', low: 'Lowest note so far:', high: 'Highest note so far:' }[s.k])} ${noteName(best)}` : L("Hold a note until its key lights up."); };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const r = audio.read(), m = stable.push(r.t, r.midi);
      $('#now').textContent = r.midi == null ? L("Listening") : noteName(r.midi);
      if (m != null) { seen.push(m); if (seen.length > 3000) seen.splice(1, 1); show(); }
      lightKeys(main, seen.length ? { low: Math.min(...seen), high: Math.max(...seen) } : null, r.midi);
    };
    frame();
    $('#again').onclick = () => { seen.length = 0; stable.q = []; show(); };
    $('#ok').onclick = () => { cancelAnimationFrame(raf); i < 2 ? run(i + 1) : result(); };
  };
  const result = () => {
    audio.closeMic();
    let low = Math.round(Math.min(got.low, got.comfort)), high = Math.round(Math.max(got.high, got.comfort));
    const draw = () => {
      const list = classify({ low, high, comfort: got.comfort }), t = list[0], close = list[1].distance - t.distance < 5, small = high - low < 9;
      page(`<section class="stage"><div class="stagehead"><h1>${small ? L("That was a very small range") : L(t.name)}</h1><p>${small ? L("The test needs at least nine half steps to say something useful. Repeat it and hold the lowest and highest notes a little longer.") : L(t.about)}</p></div>${keyboard({ from: 33, to: 89, range: { low, high } })}</section>
        <div class="read"><p>${L('You sang from {a} to {b}, {n} half steps.', { a: `<b>${noteName(low)}</b>`, b: `<b>${noteName(high)}</b>`, n: high - low })}${!small && close ? ' ' + L('You are close to {x} too, so try songs for both.', { x: `<b>${L(list[1].name)}</b>` }) : ''}</p>
        <p class="quiet">${L("This is an estimate from your range. A teacher also listens to tone colour and where your registers change, and the result often moves as you train.")}</p>
        <div class="adjust"><span class="step">${L("Lowest")} <button id="ld" aria-label="${L("Lower lowest note")}">−</button><output>${noteName(low)}</output><button id="lu" aria-label="${L("Raise lowest note")}">+</button></span>
        <span class="step">${L("Highest")} <button id="hd" aria-label="${L("Lower highest note")}">−</button><output>${noteName(high)}</output><button id="hu" aria-label="${L("Raise highest note")}">+</button></span></div>
        <div class="controls"><button class="primary" id="save"${small ? ' disabled' : ''}>${L("Save and start training")}</button><button id="redo">${L("Repeat the test")}</button></div></div>`);
      const b = (id, f) => { $(id).onclick = () => { f(); low = Math.max(33, low); high = Math.min(89, high); draw(); $(id).focus(); }; };
      b('#ld', () => low--); b('#lu', () => { if (low < high - 1) low++; }); b('#hd', () => { if (high > low + 1) high--; }); b('#hu', () => high++);
      $('#redo').onclick = () => go('#voice');
      $('#save').onclick = () => { u.ranges.push({ day: day(), low, high }); store.save({ range: { low, high }, type: t.id }); go('#today'); };
    };
    draw();
  };
  onLeave(() => { cancelAnimationFrame(raf); audio.closeMic(); });
  intro();
}

// ---- Own track ----
function own() {
  const my = viewId; let lane, url, begun = 0;
  page(`${back('#songs', L("songs"))}<h1>${L("Sing with your own track")}</h1><p class="lead">${L("The file stays on this device. Use headphones so the microphone hears only you.")}</p>
    <div class="controls"><label class="button">${L("Choose an audio file")}<input type="file" accept="audio/*,video/mp4" id="file" class="sr"></label><span id="fn" class="quiet">${L("You can also sing without a track.")}</span></div>
    <audio controls hidden></audio>
    <div class="lane"><canvas aria-label="${L("Your pitch as a moving line")}"></canvas><p class="verdict"></p></div>
    <div class="controls"><button class="primary" id="go">${L("Start listening")}</button></div>
    <label for="words">${L("Lyrics")}</label><textarea id="words" rows="12" placeholder="${L("Paste the lyrics here so you can read along.")}"></textarea>`);
  const a = $('audio');
  lane = new FreeLane($('canvas'));
  $('#file').onchange = e => { const f = e.target.files[0]; if (!f) return; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(f); a.src = url; a.hidden = false; $('#fn').textContent = f.name; };
  a.onerror = () => { if (url) toast(L("This file cannot be played here. Try an MP3, M4A or WAV file.")); };
  const stop = () => { if (!begun) return; const sec = (Date.now() - begun) / 1000; begun = 0; if (sec > 30) finish({ id: 'own', skill: 'song', sec }); };
  $('#go').onclick = async () => {
    if (lane.running) { lane.stop(); a.pause(); stop(); $('.verdict').textContent = ''; $('#go').textContent = L("Start listening"); return; }
    try { await audio.mic(true); } catch (e) { if (my === viewId) toast(micProblem(e)); return; }
    if (my !== viewId) return audio.closeMic();
    lane = new FreeLane($('canvas'), r => { const v = r.midi == null ? '' : noteName(r.midi); if ($('.verdict').textContent !== v) $('.verdict').textContent = v; });
    lane.start(); begun = Date.now(); $('#go').textContent = L("Stop"); if (url) a.play().catch(() => {}); keepAwake();
  };
  onLeave(() => { lane.stop(); a.pause(); stop(); audio.closeMic(); if (url) URL.revokeObjectURL(url); });
}

// ---- Progress ----
function progress() {
  const u = store.user, scored = u.log.filter(e => e.score != null && e.skill !== 'breath').slice(-30);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return { d, min: u.log.filter(e => e.day === day(d)).reduce((a, e) => a + (e.sec || 0), 0) / 60 }; });
  const top = Math.max(10, ...days.map(d => d.min)), first = u.ranges[0], last = u.ranges[u.ranges.length - 1];
  const chart = () => { const X = i => 40 + i * (550 / Math.max(1, scored.length - 1)), Y = v => 150 - v * 1.35; return `<svg viewBox="0 0 600 170" class="chart" role="img" aria-label="${L(`${L("Pitch scores")} of your last {a} rounds, latest {b}`, { a: scored.length, b: scored[scored.length - 1].score })}">${[0, 50, 100].map(v => `<line x1="40" x2="590" y1="${Y(v)}" y2="${Y(v)}"/><text x="30" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join('')}<polyline points="${scored.map((e, i) => `${X(i)},${Y(e.score)}`).join(' ')}"/>${scored.map((e, i) => `<circle cx="${X(i)}" cy="${Y(e.score)}" r="4"><title>${esc(((exById(e.id) && L(exById(e.id).name)) || songById(e.id)?.title || e.id) + ': ' + e.score)}</title></circle>`).join('')}</svg>`; };
  const skills = Object.entries(SKILLS).map(([k, name]) => { const l = u.log.filter(e => e.skill === k && e.score != null).slice(-10); return l.length ? { name: L(name), v: Math.round(l.reduce((a, e) => a + e.score, 0) / l.length) } : null; }).filter(Boolean);
  page(`<h1>${L("Progress")}</h1>
    <section><h2>${L("Your range")}</h2>${last ? `${keyboard({ from: 33, to: 89, range: last })}<p>${L('{a} to {b}, {n} half steps.', { a: noteName(last.low), b: noteName(last.high), n: last.high - last.low })}${u.ranges.length > 1 ? ' ' + L('Your first test covered {n}.', { n: first.high - first.low }) : L(" Measure again in about a month to see it grow.")} <a href="#voice">${L("Measure again")}</a></p>` : `<p>${L("Not measured yet.")} <a href="#voice">${L("Find your voice type")}</a></p>`}</section>
    <section><h2>${L("Pitch scores")}</h2>${scored.length > 1 ? `${chart()}<p class="quiet">${L('Your last {n} rounds, oldest on the left.', { n: scored.length })}</p>` : `<p>${L("Finish two sung exercises or songs to see your curve.")}</p>`}</section>
    <div class="cols even"><section><h2>${L("By skill")}</h2>${skills.length ? `<ul class="bars">${skills.map(s => `<li><span>${s.name}</span><i><b style="width:${s.v}%"></b></i><span>${s.v}</span></li>`).join('')}</ul><p class="quiet">${L("Average of your last ten rounds in each skill.")}</p>` : `<p>${L("Scores appear here once you have practised.")}</p>`}${u.hiss ? `<p>${L("Longest hiss:")} <b>${num(u.hiss)} ${L('seconds')}</b></p>` : ''}</section>
    <section><h2>${L("Last seven days")}</h2><ul class="week">${days.map(d => `<li><i style="height:${d.min / top * 100}px"></i><b>${Math.round(d.min) || ''}</b><span>${d.d.toLocaleDateString(lang(), { weekday: 'short' })}</span></li>`).join('')}</ul><p class="quiet">${L("Minutes of practice.")}</p></section></div>`);
}

// ---- Settings ----
function settings() {
  const u = store.user;
  page(`<div class="read"><h1>${esc(u.name)}</h1>
    <section><h2>${L("Language")}</h2><select id="lg" aria-label="${L("Language")}"><option value="en"${lang() === 'en' ? ' selected' : ''}>English</option><option value="de"${lang() === 'de' ? ' selected' : ''}>Deutsch</option></select></section>
    <section><h2>${L("Training")}</h2>
      <label for="lv">${L("Level")}</label><select id="lv">${[1, 2, 3].map(l => `<option value="${l}"${u.level === l ? ' selected' : ''}>${L(LEVELS[l])}</option>`).join('')}</select><p class="quiet">${L("Sets your daily session and how exact your pitch has to be.")}</p>
      <label class="check"><input type="checkbox" id="ph"${u.headphones ? ' checked' : ''}> ${L("I wear headphones")}</label>
      <label for="vol">${L("Volume of piano and melody")}</label><input type="range" id="vol" min="0.1" max="1.5" step="0.1" value="${u.guide}">
      <p>${L("Voice type:")} <b>${L(typeById(u.type)?.name || 'not measured')}</b>. <a href="#voice">${L("Measure again")}</a></p></section>
    <section><h2>${L("Install on this device")}</h2><p>${installHelp()}</p>${installEvent ? `<button class="primary" id="inst">${L("Install app")}</button>` : ''}</section>
    <section><h2>${L("Your data")}</h2><p>${L("Your profile lives only in this browser. Save a backup to move it to another device or keep it safe.")}</p>
      <div class="controls"><button id="backup">${L("Save backup")}</button><label class="button">${L("Restore backup")}<input type="file" accept=".json,application/json" class="sr" id="restore"></label></div></section>
    <section><h2>${L("Profile")}</h2><div class="controls"><button id="switch">${L("Switch singer")}</button><button id="del" class="danger">${L("Delete this profile")}</button></div><div id="sure"></div></section></div>`);
  $('#lg').onchange = e => switchLang(e.target.value);
  $('#lv').onchange = e => store.save({ level: +e.target.value });
  $('#ph').onchange = e => store.save({ headphones: e.target.checked });
  $('#vol').onchange = async e => { store.save({ guide: +e.target.value }); await audio.wake(); const b = audio.bus(u.guide); audio.note(60, audio.ctx.currentTime, 0.6, 0.25, b); };
  if (installEvent) $('#inst').onclick = install;
  $('#backup').onclick = () => { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([store.exportText()], { type: 'application/json' })); a.href = url; a.download = `better-singing-${day()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); };
  bindRestore();
  $('#switch').onclick = () => { store.signOut(); go('#welcome'); };
  $('#del').onclick = () => { $('#sure').innerHTML = `<p>${L('Delete the profile and all progress of {x}? This cannot be undone.', { x: esc(u.name) })}</p><div class="controls"><button class="danger" id="yes">${L("Delete for good")}</button><button id="no">${L("Keep it")}</button></div>`; $('#no').focus(); $('#yes').onclick = () => { store.remove(); go('#welcome'); }; $('#no').onclick = () => { $('#sure').innerHTML = ''; }; };
}

// ---- Installing ----
let installEvent = null;
// iPads report themselves as a Mac, but only they have a touch screen.
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const installHelp = () => standalone() ? L("The app is installed and works offline.")
  : installEvent ? L("Adds Better Singing to your desktop or home screen. It then opens in its own window and works offline.")
  : /Android/.test(navigator.userAgent) ? L('In Chrome, open the menu with the three dots and choose "Install app" or "Add to Home screen".')
  : isIOS ? L("In Safari, tap Share, then \"Add to Home Screen\".")
  : /Mac/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent) && !/Chrome|Edg/.test(navigator.userAgent) ? L("In Safari, open the File menu and choose \"Add to Dock\".")
  : L("In Chrome or Edge, click the install icon at the right end of the address bar. Firefox on some systems cannot install web apps; use Chrome or Edge there.");
async function install() { if (!installEvent) return; installEvent.prompt(); await installEvent.userChoice; installEvent = null; document.getElementById('install').hidden = true; if (location.hash === '#settings') route(); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; document.getElementById('install').hidden = false; if (location.hash === '#settings') route(); });
addEventListener('appinstalled', () => { installEvent = null; document.getElementById('install').hidden = true; toast(L("Better Singing is installed.")); });
document.getElementById('install').onclick = install;

// ---- Language ----
const langButton = document.getElementById('lang');
function chrome() {
  document.documentElement.lang = lang();
  document.querySelectorAll('nav a').forEach(a => { a.textContent = L(a.dataset.en); });
  document.getElementById('install').textContent = L('Install app');
  document.getElementById('me').title = L('Settings');
  document.querySelector('nav').setAttribute('aria-label', L('Main'));
  langButton.textContent = lang() === 'de' ? 'English' : 'Deutsch'; langButton.lang = lang() === 'de' ? 'en' : 'de';
}
const switchLang = l => { const typed = $('#name')?.value; setLang(l); chrome(); route(); if (typed && $('#name')) $('#name').value = typed; };
langButton.onclick = () => switchLang(lang() === 'de' ? 'en' : 'de');

// ---- Router ----
const views = { today, learn, lesson, exercises, ex: exercise, songs, song, own, progress, settings, voice };
const section = { lesson: 'learn', ex: 'exercises', song: 'songs', own: 'songs' };
function route() {
  cleanup.forEach(f => f()); cleanup = []; viewId++;
  let [name, a, b] = location.hash.slice(1).split('/');
  const u = store.user;
  document.body.classList.toggle('signedout', !u);
  if (!u) { document.title = 'Better Singing'; return welcome(); }
  if (!views[name]) name = 'today';
  document.querySelectorAll('nav a').forEach(l => { const on = l.hash === '#' + (section[name] || name); on ? l.setAttribute('aria-current', 'page') : l.removeAttribute('aria-current'); });
  const me = document.getElementById('me'); me.textContent = u.name;
  views[name](a, b);
  const h = $('h1'); document.title = (h ? h.textContent + ' | ' : '') + 'Better Singing';
  scrollTo(0, 0);
  if (route.ready && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } route.ready = true;
}
addEventListener('hashchange', route);
chrome();
route();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
