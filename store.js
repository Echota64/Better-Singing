// Profiles live in this browser only. One entry per user name.
const KEY = 'better-singing.v1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { users: {} }; } catch { return { users: {} }; } };
let db = read();
const write = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); return true; } catch { return false; } };
export const day = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const idOf = name => 'u:' + name.trim().toLocaleLowerCase();

export const store = {
  get user() { return db.users[db.current] || null; },
  list: () => Object.values(db.users).sort((a, b) => (b.seen || 0) - (a.seen || 0)),
  exists: name => !!db.users[idOf(name)],
  open(name) { const id = idOf(name); if (!db.users[id]) return false; db.current = id; db.users[id].seen = Date.now(); write(); return true; },
  create(name, level) {
    const id = idOf(name);
    db.users[id] = { name: name.trim(), level, created: Date.now(), seen: Date.now(), headphones: false, guide: 0.7, range: null, type: null, ranges: [], log: [], hiss: 0, lessons: {} };
    db.current = id; return write();
  },
  signOut() { db.current = null; write(); },
  remove() { delete db.users[db.current]; db.current = null; write(); },
  save: patch => { Object.assign(db.users[db.current], patch); return write(); },
  log(entry) {
    const u = db.users[db.current];
    u.log.push({ at: Date.now(), day: day(), ...entry });
    if (u.log.length > 1500) u.log.splice(0, u.log.length - 1500);
    return write();
  },
  exportText() { return JSON.stringify({ app: 'better-singing', user: db.users[db.current] }, null, 1); },
  importText(text) {
    const u = JSON.parse(text)?.user;
    const num = v => typeof v === 'number' && isFinite(v);
    if (!u || typeof u.name !== 'string' || !u.name.trim() || !Array.isArray(u.log)) throw new Error('bad file');
    if (u.range && !(num(u.range.low) && num(u.range.high) && u.range.low < u.range.high)) u.range = null;
    const id = idOf(u.name);
    db.users[id] = {
      name: u.name.trim().slice(0, 40), level: [1, 2, 3].includes(u.level) ? u.level : 1, created: +u.created || Date.now(), seen: Date.now(),
      headphones: !!u.headphones, guide: num(u.guide) ? u.guide : 0.7, range: u.range || null, type: typeof u.type === 'string' ? u.type : null,
      ranges: (Array.isArray(u.ranges) ? u.ranges : []).filter(r => num(r?.low) && num(r?.high)), hiss: +u.hiss || 0,
      lessons: u.lessons && typeof u.lessons === 'object' ? u.lessons : {},
      log: u.log.filter(e => e && num(e.at) && typeof e.id === 'string').map(e => ({ at: e.at, day: day(new Date(e.at)), id: e.id, skill: String(e.skill), sec: +e.sec || 0, score: num(e.score) ? e.score : undefined })),
    };
    db.current = id; write();
  },
};

/** Days in a row with practice, counting back from today (or yesterday if today is still open). */
export function streak(log, now = new Date()) {
  const days = new Set(log.map(e => e.day)), d = new Date(now);
  if (!days.has(day(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(day(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
