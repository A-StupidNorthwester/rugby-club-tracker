// Rugby club tracker: the data rules (no screen code here).
// Positions, fitness targets, sample squad, and the maths for schedules and goals.

export const KEY = 'rugbyTracker.v1';                       // localStorage key (keep it, so saved data loads)
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DAY_START = 6 * 60, DAY_END = 23 * 60;        // week grid shows 6 am – 11 pm
export const HOUR_PX = 40;

export const TYPES = {
  practice: { label: 'Team practice', team: true },
  match:    { label: 'Match', team: true },
  class:    { label: 'Class' },
  work:     { label: 'Work' },
  study:    { label: 'Study' },
  gym:      { label: 'Gym' },
  other:    { label: 'Other' }
};
export const PERSONAL = Object.keys(TYPES).filter(k => !TYPES[k].team);
export const TRAINING = ['practice', 'match', 'gym'];

export const GROUPS = {
  front:  { name: 'Front row',     nums: '1–3',        gym: 3, focus: 'Scrum strength, neck and trunk, repeated short efforts.' },
  locks:  { name: 'Locks',         nums: '4–5',        gym: 3, focus: 'Lineout jumping power, mauling strength, work rate.' },
  back:   { name: 'Back row',      nums: '6–8',        gym: 3, focus: 'Tackle-and-get-up repeat efforts, breakdown strength, aerobic engine.' },
  half:   { name: 'Halfbacks',     nums: '9–10',       gym: 2, focus: 'Acceleration, agility and the biggest running load on the team.' },
  centre: { name: 'Centres',       nums: '12–13',      gym: 3, focus: 'Collision strength with backline speed.' },
  out:    { name: 'Outside backs', nums: '11, 14, 15', gym: 2, focus: 'Top speed, aerial skills, high-speed running.' }
};
export const POSITIONS = [
  [1, 'Loosehead prop', 'front'], [2, 'Hooker', 'front'], [3, 'Tighthead prop', 'front'],
  [4, 'Lock', 'locks'], [5, 'Lock', 'locks'],
  [6, 'Blindside flanker', 'back'], [7, 'Openside flanker', 'back'], [8, 'Number 8', 'back'],
  [9, 'Scrum-half', 'half'], [10, 'Fly-half', 'half'],
  [11, 'Left wing', 'out'], [12, 'Inside centre', 'centre'], [13, 'Outside centre', 'centre'],
  [14, 'Right wing', 'out'], [15, 'Fullback', 'out']
].map(([n, name, g]) => ({ n, name, g }));

// lower: smaller is better (times). range: the target is a min–max band.
export const METRICS = [
  { id: 'bronco', name: 'Bronco test', unit: 'min:sec', lower: true, time: true },
  { id: 's10',    name: '10 m sprint', unit: 's', lower: true },
  { id: 's40',    name: '40 m sprint', unit: 's', lower: true },
  { id: 'squat',  name: 'Back squat 1RM', unit: 'kg' },
  { id: 'bench',  name: 'Bench press 1RM', unit: 'kg' },
  { id: 'chin',   name: 'Chin-ups', unit: 'reps' },
  { id: 'mass',   name: 'Body mass', unit: 'kg', range: true }
];
export const M = Object.fromEntries(METRICS.map(m => [m.id, m]));

export const DEFAULT_STD = {
  front:  { bronco: 330, s10: 1.95, s40: 5.6,  squat: 180, bench: 130, chin: 8,  massMin: 105, massMax: 120 },
  locks:  { bronco: 315, s10: 1.90, s40: 5.4,  squat: 170, bench: 115, chin: 10, massMin: 100, massMax: 115 },
  back:   { bronco: 300, s10: 1.80, s40: 5.2,  squat: 160, bench: 110, chin: 12, massMin: 92,  massMax: 105 },
  half:   { bronco: 285, s10: 1.75, s40: 5.0,  squat: 130, bench: 90,  chin: 14, massMin: 75,  massMax: 88 },
  centre: { bronco: 290, s10: 1.72, s40: 4.95, squat: 145, bench: 100, chin: 14, massMin: 85,  massMax: 98 },
  out:    { bronco: 285, s10: 1.70, s40: 4.85, squat: 130, bench: 90,  chin: 14, massMin: 78,  massMax: 92 }
};

/* ---------- small helpers ---------- */
export const uid = () => Math.random().toString(36).slice(2, 9);
export const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
export const toHHMM = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export const clock = m => { const h = Math.floor(m / 60), mm = m % 60, h12 = ((h + 11) % 12) + 1; return h12 + (mm ? ':' + String(mm).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); };
export const span = e => clock(toMin(e.start)) + '–' + clock(toMin(e.end));
export const todayIdx = () => (new Date().getDay() + 6) % 7;
export const localDate = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const niceDate = s => { if (!s) return ''; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); };
export const label = e => e.label || TYPES[e.type].label;
export const fmtVal = (id, v) => v == null || v === '' ? '—' : M[id].time ? Math.floor(v / 60) + ':' + String(Math.round(v % 60)).padStart(2, '0') : String(+(+v).toFixed(2));
export const parseVal = (id, s) => {
  s = String(s).trim(); if (!s) return null;
  if (M[id].time && s.includes(':')) { const [a, b] = s.split(':').map(Number); return isNaN(a) || isNaN(b) ? NaN : a * 60 + b; }
  return Number(s);
};

/* ---------- sample squad (first visit) ---------- */
export function sample() {
  const ev = (day, type, label, start, end) => ({ id: uid(), day, type, label, start, end });
  const t = (metric, value, date) => ({ id: uid(), metric, value, date });
  return {
    standards: JSON.parse(JSON.stringify(DEFAULT_STD)),
    team: [
      ev(0, 'practice', 'Fitness and film', '18:00', '19:00'),
      ev(1, 'practice', 'Field practice', '17:30', '19:30'),
      ev(3, 'practice', 'Field practice', '17:30', '19:30'),
      ev(5, 'match', 'Match day', '12:00', '15:00')
    ],
    players: [
      { id: 'p1', name: 'Marcus Reyes', pos: 1, year: 'Junior',
        events: [ev(0, 'class', 'BIO 106', '09:10', '10:00'), ev(2, 'class', 'BIO 106', '09:10', '10:00'), ev(4, 'class', 'BIO 106', '09:10', '10:00'),
                 ev(1, 'class', 'ACCT 230', '10:35', '11:50'), ev(3, 'class', 'ACCT 230', '10:35', '11:50'),
                 ev(3, 'work', 'Grocery shift', '16:00', '20:00'), ev(6, 'work', 'Grocery shift', '10:00', '16:00'), ev(0, 'gym', 'Lower body', '15:00', '16:00')],
        tests: [t('bronco', 352, '2026-09-05'), t('bronco', 338, '2026-11-14'), t('s10', 2.02, '2026-11-14'), t('s40', 5.8, '2026-11-14'),
                t('squat', 165, '2026-09-05'), t('squat', 175, '2026-11-14'), t('bench', 125, '2026-11-14'), t('chin', 6, '2026-11-14'), t('mass', 112, '2026-11-14')],
        goals: { squat: { value: 185, date: '2027-03-01' } } },
      { id: 'p2', name: 'Jordan Okafor', pos: 7, year: 'Sophomore',
        events: [ev(0, 'class', 'MIS 325', '13:30', '14:45'), ev(2, 'class', 'MIS 325', '13:30', '14:45'), ev(1, 'class', 'STAT 212', '09:00', '10:15'),
                 ev(3, 'class', 'STAT 212', '09:00', '10:15'), ev(4, 'work', 'Rec centre desk', '14:00', '18:00'), ev(2, 'study', 'Study group', '19:00', '21:00')],
        tests: [t('bronco', 305, '2026-09-05'), t('bronco', 296, '2026-11-14'), t('s10', 1.82, '2026-11-14'), t('s40', 5.25, '2026-11-14'),
                t('squat', 150, '2026-11-14'), t('bench', 105, '2026-11-14'), t('chin', 13, '2026-11-14'), t('mass', 96, '2026-11-14')],
        goals: {} },
      { id: 'p3', name: 'Liam Chen', pos: 10, year: 'Senior',
        events: [ev(0, 'class', 'FIN 425 (evening)', '18:00', '19:15'), ev(1, 'class', 'MKTG 360', '12:00', '13:15'), ev(3, 'class', 'MKTG 360', '12:00', '13:15'),
                 ev(2, 'work', 'Campus tutoring', '15:00', '18:00'), ev(4, 'work', 'Campus tutoring', '09:00', '12:00')],
        tests: [t('bronco', 290, '2026-11-14'), t('s10', 1.78, '2026-11-14'), t('s40', 5.05, '2026-11-14'), t('squat', 125, '2026-11-14'),
                t('bench', 92, '2026-11-14'), t('chin', 15, '2026-11-14'), t('mass', 82, '2026-11-14')],
        goals: { s10: { value: 1.72, date: '2027-02-15' } } },
      { id: 'p4', name: 'Sam Patel', pos: 14, year: 'Freshman',
        events: [ev(0, 'class', 'ENGL 101', '10:10', '11:00'), ev(2, 'class', 'ENGL 101', '10:10', '11:00'), ev(4, 'class', 'ENGL 101', '10:10', '11:00'),
                 ev(1, 'class', 'MATH 171', '13:30', '14:45'), ev(3, 'class', 'MATH 171', '13:30', '14:45'), ev(6, 'study', 'Weekly review', '14:00', '16:00')],
        tests: [t('s10', 1.71, '2026-11-14'), t('s40', 4.9, '2026-11-14'), t('bronco', 288, '2026-11-14'), t('chin', 11, '2026-11-14'), t('mass', 80, '2026-11-14')],
        goals: {} }
    ],
    currentId: 'p1'
  };
}
export const isTracker = s => !!s && Array.isArray(s.players) && Array.isArray(s.team) && !!s.standards;

/* ---------- players + schedules ---------- */
export const posOf = p => POSITIONS.find(x => x.n === +p.pos) || POSITIONS[0];
export const groupOf = p => posOf(p).g;
export const allEvents = (data, p) => [...data.team.map(e => ({ ...e, team: true })), ...p.events];
export const overlaps = (a, b) => a.day === b.day && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);

export function clashesFor(data, p) {          // pairs that overlap (team vs team doesn't count)
  const list = allEvents(data, p), out = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (a.team && b.team) continue;
    if (overlaps(a, b)) out.push(a.team ? [b, a] : [a, b]);
  }
  return out;
}
export function hoursFor(data, p) {
  const h = Object.fromEntries(Object.keys(TYPES).map(k => [k, 0]));
  for (const e of allEvents(data, p)) h[e.type] += (toMin(e.end) - toMin(e.start)) / 60;
  return h;
}
export const trainingHours = (data, p) => { const h = hoursFor(data, p); return TRAINING.reduce((s, k) => s + h[k], 0); };

export function suggestFor(data, p) {          // free 1-hour gym slots that fit around everything else
  const want = GROUPS[groupOf(p)].gym;
  const events = allEvents(data, p);
  const have = p.events.filter(e => e.type === 'gym');
  const need = Math.max(0, want - have.length);
  const matchDays = data.team.filter(e => e.type === 'match').map(e => e.day);
  const blocked = new Set(matchDays.flatMap(d => [d, (d + 6) % 7]));         // match day + the day before
  const practiceDays = new Set(data.team.filter(e => e.type === 'practice').map(e => e.day));
  const gymDays = new Set(have.map(e => e.day));
  const days = [0, 1, 2, 3, 4, 5, 6].filter(d => !blocked.has(d) && !gymDays.has(d))
    .sort((a, b) => practiceDays.has(a) - practiceDays.has(b) || a - b);     // days without practice first
  const out = [];
  for (const d of days) {
    if (out.length >= need) break;
    for (let s = 7 * 60; s <= 20 * 60; s += 30) {
      const buf = { day: d, start: toHHMM(s - 15), end: toHHMM(s + 75) };     // 15 min travel buffer
      if (!events.some(e => overlaps(e, buf))) { out.push({ day: d, start: toHHMM(s), end: toHHMM(s + 60) }); break; }
    }
  }
  return { want, have: have.length, need, out };
}

export function layoutDay(list) {               // side-by-side lanes for overlapping blocks
  list = list.map(e => ({ ...e })).sort((a, b) => toMin(a.start) - toMin(b.start));
  let cluster = [], end = -1;
  const flush = () => { const lanes = Math.max(...cluster.map(e => e.lane)) + 1; cluster.forEach(e => { e.lanes = lanes; }); cluster = []; };
  for (const e of list) {
    if (toMin(e.start) >= end && cluster.length) flush();
    const used = cluster.filter(c => toMin(c.end) > toMin(e.start)).map(c => c.lane);
    e.lane = 0; while (used.includes(e.lane)) e.lane++;
    cluster.push(e); end = Math.max(end, toMin(e.end));
  }
  if (cluster.length) flush();
  return list;
}

/* ---------- fitness goals ---------- */
export const latest = (p, id) => p.tests.filter(t => t.metric === id).sort((a, b) => a.date < b.date ? 1 : -1)[0];
export function targetOf(data, p, id) {
  const std = data.standards[groupOf(p)], g = p.goals[id];
  if (M[id].range) return { min: std.massMin, max: std.massMax, personal: false };
  return g && g.value != null ? { v: g.value, date: g.date, personal: true } : { v: std[id], personal: false };
}
export function progress(data, p, id) {
  const t = latest(p, id), tg = targetOf(data, p, id);
  if (!t) return null;
  if (M[id].range) {
    const met = t.value >= tg.min && t.value <= tg.max;
    const off = t.value < tg.min ? tg.min - t.value : t.value > tg.max ? t.value - tg.max : 0;
    return { met, pct: met ? 100 : Math.max(5, 100 - off / tg.min * 400), gap: off, t };
  }
  const met = M[id].lower ? t.value <= tg.v : t.value >= tg.v;
  const pct = Math.min(100, (M[id].lower ? tg.v / t.value : t.value / tg.v) * 100);
  return { met, pct, gap: Math.abs(t.value - tg.v), t };
}
export const metCount = (data, p) => METRICS.filter(m => progress(data, p, m.id)?.met).length;
