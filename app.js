/* Rugby club tracker – plain JavaScript, no libraries.
   Everything the app knows lives in one object called `state`, saved to localStorage. */
{
const KEY = 'rugbyTracker.v1';
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DAY_START = 6 * 60, DAY_END = 23 * 60;          // grid shows 6 am – 11 pm

const TYPES = {
  practice: { label: 'Team practice', team: true },
  match:    { label: 'Match', team: true },
  class:    { label: 'Class' },
  work:     { label: 'Work' },
  study:    { label: 'Study' },
  gym:      { label: 'Gym' },
  other:    { label: 'Other' }
};
const PERSONAL = Object.keys(TYPES).filter(k => !TYPES[k].team);
const TRAINING = ['practice', 'match', 'gym'];

const GROUPS = {
  front:  { name: 'Front row',     nums: '1–3',       gym: 3, focus: 'Scrum strength, neck and trunk, repeated short efforts.' },
  locks:  { name: 'Locks',         nums: '4–5',       gym: 3, focus: 'Lineout jumping power, mauling strength, work rate.' },
  back:   { name: 'Back row',      nums: '6–8',       gym: 3, focus: 'Tackle-and-get-up repeat efforts, breakdown strength, aerobic engine.' },
  half:   { name: 'Halfbacks',     nums: '9–10',      gym: 2, focus: 'Acceleration, agility and the biggest running load on the team.' },
  centre: { name: 'Centres',       nums: '12–13',     gym: 3, focus: 'Collision strength with backline speed.' },
  out:    { name: 'Outside backs', nums: '11, 14, 15', gym: 2, focus: 'Top speed, aerial skills, high-speed running.' }
};
const POSITIONS = [
  [1, 'Loosehead prop', 'front'], [2, 'Hooker', 'front'], [3, 'Tighthead prop', 'front'],
  [4, 'Lock', 'locks'], [5, 'Lock', 'locks'],
  [6, 'Blindside flanker', 'back'], [7, 'Openside flanker', 'back'], [8, 'Number 8', 'back'],
  [9, 'Scrum-half', 'half'], [10, 'Fly-half', 'half'],
  [11, 'Left wing', 'out'], [12, 'Inside centre', 'centre'], [13, 'Outside centre', 'centre'],
  [14, 'Right wing', 'out'], [15, 'Fullback', 'out']
].map(([n, name, g]) => ({ n, name, g }));

// lower:true → smaller is better (times). range:true → target is a min–max band.
const METRICS = [
  { id: 'bronco', name: 'Bronco test', unit: 'min:sec', lower: true, time: true },
  { id: 's10',    name: '10 m sprint', unit: 's', lower: true },
  { id: 's40',    name: '40 m sprint', unit: 's', lower: true },
  { id: 'squat',  name: 'Back squat 1RM', unit: 'kg' },
  { id: 'bench',  name: 'Bench press 1RM', unit: 'kg' },
  { id: 'chin',   name: 'Chin-ups', unit: 'reps' },
  { id: 'mass',   name: 'Body mass', unit: 'kg', range: true }
];
const M = Object.fromEntries(METRICS.map(m => [m.id, m]));

const DEFAULT_STD = {
  front:  { bronco: 330, s10: 1.95, s40: 5.6,  squat: 180, bench: 130, chin: 8,  massMin: 105, massMax: 120 },
  locks:  { bronco: 315, s10: 1.90, s40: 5.4,  squat: 170, bench: 115, chin: 10, massMin: 100, massMax: 115 },
  back:   { bronco: 300, s10: 1.80, s40: 5.2,  squat: 160, bench: 110, chin: 12, massMin: 92,  massMax: 105 },
  half:   { bronco: 285, s10: 1.75, s40: 5.0,  squat: 130, bench: 90,  chin: 14, massMin: 75,  massMax: 88 },
  centre: { bronco: 290, s10: 1.72, s40: 4.95, squat: 145, bench: 100, chin: 14, massMin: 85,  massMax: 98 },
  out:    { bronco: 285, s10: 1.70, s40: 4.85, squat: 130, bench: 90,  chin: 14, massMin: 78,  massMax: 92 }
};

/* ---------- helpers ---------- */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9);
const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const toHHMM = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const clock = m => { const h = Math.floor(m / 60), mm = m % 60, h12 = ((h + 11) % 12) + 1; return h12 + (mm ? ':' + String(mm).padStart(2, '0') : '') + (h < 12 ? ' am' : ' pm'); };
const span = e => clock(toMin(e.start)) + '–' + clock(toMin(e.end));
const todayIdx = (new Date().getDay() + 6) % 7;
const localDate = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const niceDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); };
const fmtVal = (id, v) => v == null || v === '' ? '—' : M[id].time ? Math.floor(v / 60) + ':' + String(Math.round(v % 60)).padStart(2, '0') : String(+(+v).toFixed(2));
const parseVal = (id, s) => {
  s = String(s).trim(); if (!s) return null;
  if (M[id].time && s.includes(':')) { const [a, b] = s.split(':').map(Number); return isNaN(a) || isNaN(b) ? NaN : a * 60 + b; }
  return Number(s);
};

/* ---------- sample data (used on first open) ---------- */
function sample() {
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

/* ---------- load / save ---------- */
let canSave = true, state;
try { state = JSON.parse(localStorage.getItem(KEY)); } catch { canSave = false; }
if (!state || !Array.isArray(state.players)) state = sample();
/* ---------- Supabase (online database + login) ----------
   config.js is made from the .env.local file (on your laptop) or from
   Vercel's environment variables (online). Without it the app runs in
   "this browser only" mode, which is how the Claude artifact works. */
const CFG = window.SUPABASE_CONFIG && window.SUPABASE_CONFIG.url && window.SUPABASE_CONFIG.key ? window.SUPABASE_CONFIG : null;
let db = null, user = null, cloudTimer = null;
function cloudSave() {
  if (!db || !user) return;
  clearTimeout(cloudTimer);
  $('saveNote').textContent = 'Saving to your account…';
  cloudTimer = setTimeout(async () => {
    const { error } = await db.from('tracker_data').upsert({ user_id: user.id, data: state, updated_at: new Date().toISOString() });
    $('saveNote').textContent = error ? 'Could not save online: ' + error.message + ' Your changes are kept in this browser.' : 'Saved to your account (' + user.email + ').';
  }, 600);                                  // wait for typing to pause, then save once
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); canSave = true; } catch { canSave = false; }
  if (db && user) return cloudSave();
  $('saveNote').textContent = canSave ? 'Saved in this browser.' : 'This browser is not letting the page save. Use "Copy backup" on the Squad tab to keep your data.';
}
const player = () => state.players.find(p => p.id === state.currentId) || state.players[0];
const posOf = p => POSITIONS.find(x => x.n === +p.pos) || POSITIONS[0];
const groupOf = p => posOf(p).g;
const allEvents = p => [...state.team.map(e => ({ ...e, team: true })), ...p.events];

/* ---------- schedule logic ---------- */
const overlaps = (a, b) => a.day === b.day && toMin(a.start) < toMin(b.end) && toMin(b.start) < toMin(a.end);
function clashesFor(p) {
  const list = allEvents(p), out = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j];
    if (a.team && b.team) continue;
    if (overlaps(a, b)) out.push(a.team ? [b, a] : [a, b]);
  }
  return out;
}
function hoursFor(p) {
  const h = Object.fromEntries(Object.keys(TYPES).map(k => [k, 0]));
  for (const e of allEvents(p)) h[e.type] += (toMin(e.end) - toMin(e.start)) / 60;
  return h;
}
function suggestFor(p) {
  const want = GROUPS[groupOf(p)].gym;
  const events = allEvents(p);
  const have = p.events.filter(e => e.type === 'gym');
  const need = Math.max(0, want - have.length);
  const matchDays = state.team.filter(e => e.type === 'match').map(e => e.day);
  const blocked = new Set(matchDays.flatMap(d => [d, (d + 6) % 7]));       // match day + day before
  const practiceDays = new Set(state.team.filter(e => e.type === 'practice').map(e => e.day));
  const gymDays = new Set(have.map(e => e.day));
  const days = [0, 1, 2, 3, 4, 5, 6].filter(d => !blocked.has(d) && !gymDays.has(d))
    .sort((a, b) => practiceDays.has(a) - practiceDays.has(b) || a - b);   // non-practice days first
  const out = [];
  for (const d of days) {
    if (out.length >= need) break;
    for (let s = 7 * 60; s <= 20 * 60; s += 30) {
      const slot = { day: d, start: toHHMM(s), end: toHHMM(s + 60) };
      const buf = { day: d, start: toHHMM(s - 15), end: toHHMM(s + 75) };   // 15 min travel buffer
      if (!events.some(e => overlaps(e, buf))) { out.push(slot); break; }
    }
  }
  return { want, have: have.length, need, out };
}
function layoutDay(list) {           // put overlapping events side by side
  list.sort((a, b) => toMin(a.start) - toMin(b.start));
  let cluster = [], end = -1;
  const flush = () => { const lanes = Math.max(...cluster.map(e => e._lane)) + 1; cluster.forEach(e => e._lanes = lanes); cluster = []; };
  for (const e of list) {
    if (toMin(e.start) >= end && cluster.length) flush();
    const used = cluster.filter(c => toMin(c.end) > toMin(e.start)).map(c => c._lane);
    e._lane = 0; while (used.includes(e._lane)) e._lane++;
    cluster.push(e); end = Math.max(end, toMin(e.end));
  }
  if (cluster.length) flush();
  return list;
}

/* ---------- render: my week ---------- */
let editing = null, suggestions = [];
function renderSchedule() {
  const p = player(), clashes = clashesFor(p), clashIds = new Set(clashes.flat().map(e => e.id));
  $('weekTitle').textContent = p.name.split(' ')[0] + "'s week";
  const evs = allEvents(p);
  const hourPx = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hour')) || 40;

  let g = '<div class="dh"></div>' + DAYS.map((d, i) => `<div class="dh${i === todayIdx ? ' today' : ''}">${d}</div>`).join('');
  g += '<div class="times">' + Array.from({ length: 17 }, (_, i) => i ? `<span style="top:${i * hourPx}px">${clock(DAY_START + i * 60)}</span>` : '').join('') + '</div>';
  g += DAYS.map((_, d) => '<div class="col">' + layoutDay(evs.filter(e => e.day === d).map(e => ({ ...e }))).map(e => {
    const s = Math.max(toMin(e.start), DAY_START), en = Math.min(toMin(e.end), DAY_END);
    if (en <= s) return '';
    const w = 100 / e._lanes;
    const cls = ['ev', e.team ? 'team' : '', clashIds.has(e.id) ? 'clash' : '', editing === e.id ? 'sel' : ''].join(' ');
    return `<button type="button" class="${cls}" data-id="${esc(e.id)}" style="top:${(s - DAY_START) / 60 * hourPx}px;height:${(en - s) / 60 * hourPx - 2}px;left:calc(${e._lane * w}% + 2px);width:calc(${w}% - 4px);background:var(--c-${e.type})" title="${esc((e.label || TYPES[e.type].label) + ', ' + span(e))}"><b>${esc(e.label || TYPES[e.type].label)}</b><small>${esc(span(e))}</small></button>`;
  }).join('') + '</div>').join('');
  $('weekGrid').innerHTML = g;

  $('dayList').innerHTML = DAYS.map((d, i) => {
    const items = evs.filter(e => e.day === i).sort((a, b) => toMin(a.start) - toMin(b.start));
    return `<div class="day"><h3 class="${i === todayIdx ? 'today' : ''}">${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][i]}</h3>` +
      (items.length ? items.map(e => `<button type="button" class="it${clashIds.has(e.id) ? ' clash' : ''}" data-id="${esc(e.id)}"><span class="t">${esc(clock(toMin(e.start)))}</span><span><i class="k" style="background:var(--c-${e.type})"></i><b>${esc(e.label || TYPES[e.type].label)}</b><br><small>${esc(TYPES[e.type].label)} · until ${esc(clock(toMin(e.end)))}${clashIds.has(e.id) ? ' · <strong style="color:var(--red)">clash</strong>' : ''}</small></span></button>`).join('')
        : '<div class="empty">Free day</div>') + '</div>';
  }).join('');

  $('clashes').innerHTML = clashes.length ? `<strong>${clashes.length} clash${clashes.length > 1 ? 'es' : ''} this week.</strong><ul>` +
    clashes.map(([a, b]) => `<li>${DAYS[a.day]}: ${esc(a.label || TYPES[a.type].label)} (${esc(span(a))}) overlaps ${esc(b.label || TYPES[b.type].label)} (${esc(span(b))})</li>`).join('') +
    '</ul><p class="hint">Tell your coach early if you will be late or miss practice.</p>' : '';

  const h = hoursFor(p), max = Math.max(1, ...Object.values(h));
  const train = TRAINING.reduce((s, k) => s + h[k], 0);
  $('hours').innerHTML = Object.keys(TYPES).filter(k => h[k]).map(k =>
    `<div class="br"><span>${TYPES[k].label}</span><div class="tr"><div class="fl" style="width:${h[k] / max * 100}%;background:var(--c-${k})"></div></div><span class="v">${+h[k].toFixed(1)} h</span></div>`).join('') +
    `<p class="hint">Training total: <b>${+train.toFixed(1)} h</b> · Class + work + study: <b>${+(h.class + h.work + h.study).toFixed(1)} h</b></p>`;

  const sg = suggestFor(p); suggestions = sg.out;
  const grp = GROUPS[groupOf(p)];
  $('suggestNote').textContent = `${grp.name} aim for ${sg.want} gym sessions a week. You have ${sg.have}.` +
    (sg.need ? (sg.out.length < sg.need ? ' Not enough free time found for all of them.' : '') : ' You are on track.') + ' No lifting on match day or the day before.';
  $('suggestList').innerHTML = suggestions.map(s => `<li><span>${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][s.day]}</span><span class="t">${esc(span(s))}</span></li>`).join('');
  $('addSuggest').hidden = !suggestions.length;
}
function fillEventForm(e) {
  editing = e ? e.id : null;
  $('evId').value = e ? e.id : '';
  $('evType').value = e ? e.type : 'class';
  $('evDay').value = e ? e.day : todayIdx;
  $('evLabel').value = e ? e.label : '';
  $('evStart').value = e ? e.start : '09:00';
  $('evEnd').value = e ? e.end : '10:00';
  $('evFormTitle').textContent = e ? 'Edit ' + (e.label || TYPES[e.type].label) : 'Add to my week';
  $('evSave').textContent = e ? 'Update' : 'Add';
  $('evDelete').hidden = $('evCancel').hidden = !e;
  $('evErr').textContent = '';
}

/* ---------- render: goals ---------- */
const latest = (p, id) => p.tests.filter(t => t.metric === id).sort((a, b) => a.date < b.date ? 1 : -1)[0];
function targetOf(p, id) {
  const std = state.standards[groupOf(p)], g = p.goals[id];
  if (M[id].range) return { min: std.massMin, max: std.massMax, personal: false };
  return g && g.value != null ? { v: g.value, date: g.date, personal: true } : { v: std[id], personal: false };
}
function progress(p, id) {
  const t = latest(p, id), tg = targetOf(p, id);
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
const metCount = p => METRICS.filter(m => progress(p, m.id)?.met).length;
function renderGoals() {
  const p = player(), pos = posOf(p), grp = GROUPS[pos.g];
  $('goalsTitle').textContent = p.name + ' · #' + pos.n + ' ' + pos.name;
  $('posFocus').textContent = grp.name + ' focus: ' + grp.focus;
  $('metricCards').innerHTML = METRICS.map(m => {
    const pr = progress(p, m.id), tg = targetOf(p, m.id);
    const tgt = m.range ? `${tg.min}–${tg.max} kg` : fmtVal(m.id, tg.v) + (m.time ? '' : ' ' + m.unit);
    const gap = pr && !pr.met ? (m.range ? `${+pr.gap.toFixed(1)} kg outside range` : (m.time ? Math.round(pr.gap) + ' s' : fmtVal(m.id, pr.gap) + ' ' + m.unit) + ' to go') : '';
    return `<div class="metric${pr?.met ? ' met' : ''}"><h4>${m.name}</h4>
      <div class="big">${pr ? esc(fmtVal(m.id, pr.t.value)) + `<small>${m.time ? '' : m.unit}</small>` : '<small>No result yet</small>'}</div>
      <div class="meter" role="img" aria-label="${pr ? Math.round(pr.pct) + '% of target' : 'no result'}"><i style="width:${pr ? pr.pct : 0}%"></i></div>
      <div class="tg">${tg.personal ? 'My goal' : 'Position target'}: <b>${esc(tgt)}</b>${tg.personal && tg.date ? ' by ' + esc(niceDate(tg.date)) : ''}</div>
      <div class="tg">${pr ? (pr.met ? '<span class="ok">Target met</span>' : esc(gap)) + ' · tested ' + esc(niceDate(pr.t.date)) : 'Log a test below'}</div></div>`;
  }).join('');
  const rows = [...p.tests].sort((a, b) => a.date < b.date ? 1 : -1);
  $('testRows').innerHTML = rows.length ? rows.map(t => `<tr><td>${esc(niceDate(t.date))}</td><td>${esc(M[t.metric].name)}</td><td class="num">${esc(fmtVal(t.metric, t.value))} ${M[t.metric].time ? '' : M[t.metric].unit}</td><td><button type="button" class="link" data-del-test="${esc(t.id)}">Delete</button></td></tr>`).join('')
    : '<tr><td colspan="4">No tests yet.</td></tr>';
  syncUnits();
}
function syncUnits() {
  $('tUnit').textContent = M[$('tMetric').value].unit;
  $('gUnit').textContent = M[$('gMetric').value].unit;
  const g = player().goals[$('gMetric').value];
  $('gValue').value = g ? fmtVal($('gMetric').value, g.value) : '';
  $('gDate').value = g?.date || '';
  $('gValue').disabled = $('gDate').disabled = M[$('gMetric').value].range;
  $('gValue').placeholder = M[$('gMetric').value].range ? 'Set on Position standards' : M[$('gMetric').value].time ? 'e.g. 4:50' : '';
}

/* ---------- render: squad ---------- */
let armed = null;
function renderSquad() {
  $('squadRows').innerHTML = state.players.map(p => {
    const pos = posOf(p), c = clashesFor(p).length, h = hoursFor(p);
    return `<tr><td><button type="button" class="link" data-open="${esc(p.id)}">${esc(p.name)}</button></td><td>#${pos.n} ${esc(pos.name)}</td><td>${esc(p.year)}</td>
      <td class="num">${+TRAINING.reduce((s, k) => s + h[k], 0).toFixed(1)} h</td><td class="num">${metCount(p)} / ${METRICS.length}</td>
      <td>${c ? `<span class="tag bad">${c} clash${c > 1 ? 'es' : ''}</span>` : '<span class="tag good">None</span>'}</td>
      <td><button type="button" class="link" data-del-player="${esc(p.id)}">${armed === p.id ? 'Sure? Remove' : 'Remove'}</button></td></tr>`;
  }).join('') || '<tr><td colspan="7">No players yet. Add one below.</td></tr>';
  $('teamList').innerHTML = [...state.team].sort((a, b) => a.day - b.day || toMin(a.start) - toMin(b.start)).map(e =>
    `<li><span><i class="k" style="display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;background:var(--c-${e.type})"></i>${DAYS[e.day]} · ${esc(e.label || TYPES[e.type].label)}</span><span class="t">${esc(span(e))} <button type="button" class="link" data-del-team="${esc(e.id)}">Delete</button></span></li>`).join('') || '<li>No team sessions yet.</li>';
}

/* ---------- render: standards ---------- */
function renderStandards() {
  const cols = METRICS.flatMap(m => m.range ? [['massMin', 'Body mass min', 'kg'], ['massMax', 'Body mass max', 'kg']] : [[m.id, m.name, m.unit]]);
  $('stdTable').innerHTML = `<thead><tr><th>Group</th>${cols.map(c => `<th class="num">${c[1]}<br><small>${c[2]}</small></th>`).join('')}</tr></thead><tbody>` +
    Object.entries(GROUPS).map(([g, G]) => `<tr><td><b>${G.name}</b><br><small>${G.nums}</small></td>${cols.map(([k, name]) =>
      `<td class="num"><input data-std="${g}" data-k="${k}" aria-label="${esc(G.name + ' ' + name)}" value="${esc(k === 'bronco' ? fmtVal('bronco', state.standards[g][k]) : state.standards[g][k])}" inputmode="decimal"></td>`).join('')}</tr>`).join('') + '</tbody>';
  $('groupCards').innerHTML = Object.values(GROUPS).map(G => `<div class="card"><h3>${G.name} <small style="font-weight:600;color:var(--muted)">${G.nums}</small></h3><p>${G.focus}</p><p><b>${G.gym}</b> gym sessions a week, plus team practice.</p></div>`).join('');
}

/* ---------- routing + render all ---------- */
const VIEWS = ['schedule', 'goals', 'squad', 'standards'];
function route() {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'schedule';
  VIEWS.forEach(n => { $('v-' + n).hidden = n !== v; });
  document.querySelectorAll('.tabs a').forEach(a => {
    if (a.dataset.tab === v) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}
function render() {
  if (!state.players.find(p => p.id === state.currentId) && state.players[0]) state.currentId = state.players[0].id;
  $('playerSel').innerHTML = state.players.map(p => `<option value="${esc(p.id)}">${esc(p.name)} · #${posOf(p).n} ${esc(posOf(p).name)}</option>`).join('');
  $('playerSel').value = state.currentId;
  if (state.players.length) { renderSchedule(); renderGoals(); }
  renderSquad(); renderStandards(); save();
}

/* ---------- static selects ---------- */
$('legend').innerHTML = Object.entries(TYPES).map(([k, t]) => `<span><i style="background:var(--c-${k})"></i>${t.label}</span>`).join('');
$('evType').innerHTML = PERSONAL.map(k => `<option value="${k}">${TYPES[k].label}</option>`).join('');
$('evDay').innerHTML = $('tmDay').innerHTML = DAYS.map((d, i) => `<option value="${i}">${d}</option>`).join('');
$('tMetric').innerHTML = $('gMetric').innerHTML = METRICS.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
$('pPos').innerHTML = POSITIONS.map(p => `<option value="${p.n}">#${p.n} ${p.name}</option>`).join('');
$('tDate').value = localDate();

/* ---------- events ---------- */
$('playerSel').addEventListener('change', e => { state.currentId = e.target.value; fillEventForm(null); render(); });
window.addEventListener('hashchange', () => { route(); scrollTo(0, 0); });

function onBlockClick(ev) {
  const b = ev.target.closest('[data-id]'); if (!b) return;
  const e = player().events.find(x => x.id === b.dataset.id);
  if (!e) { $('evErr').textContent = 'Team practice and matches are changed on the Squad tab.'; return; }
  fillEventForm(e); renderSchedule();
  $('evForm').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
}
$('weekGrid').addEventListener('click', onBlockClick);
$('dayList').addEventListener('click', onBlockClick);

$('evForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const d = { type: $('evType').value, day: +$('evDay').value, label: $('evLabel').value.trim(), start: $('evStart').value, end: $('evEnd').value };
  if (!d.start || !d.end || toMin(d.end) <= toMin(d.start)) { $('evErr').textContent = 'The end time must be after the start time.'; return; }
  const p = player();
  if (editing) Object.assign(p.events.find(x => x.id === editing), d);
  else p.events.push({ id: uid(), ...d });
  fillEventForm(null); render();
});
$('evDelete').addEventListener('click', () => { const p = player(); p.events = p.events.filter(x => x.id !== editing); fillEventForm(null); render(); });
$('evCancel').addEventListener('click', () => { fillEventForm(null); renderSchedule(); });
$('addSuggest').addEventListener('click', () => {
  const grp = groupOf(player());
  suggestions.forEach(s => player().events.push({ id: uid(), type: 'gym', label: grp === 'half' || grp === 'out' ? 'Speed + strength' : 'Strength', ...s }));
  render();
});

$('tMetric').addEventListener('change', syncUnits);
$('gMetric').addEventListener('change', syncUnits);
$('testForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const id = $('tMetric').value, v = parseVal(id, $('tValue').value);
  if (v == null || isNaN(v) || v <= 0) { $('tErr').textContent = M[id].time ? 'Enter a time like 5:10.' : 'Enter a number greater than 0.'; return; }
  if (!$('tDate').value) { $('tErr').textContent = 'Pick a date.'; return; }
  player().tests.push({ id: uid(), metric: id, value: v, date: $('tDate').value });
  $('tErr').textContent = ''; $('tValue').value = ''; render();
});
$('goalForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const id = $('gMetric').value, v = parseVal(id, $('gValue').value);
  if (M[id].range) return;
  if (v == null) { delete player().goals[id]; $('gErr').textContent = ''; render(); return; }
  if (isNaN(v) || v <= 0) { $('gErr').textContent = M[id].time ? 'Enter a time like 4:50.' : 'Enter a number greater than 0.'; return; }
  player().goals[id] = { value: v, date: $('gDate').value };
  $('gErr').textContent = ''; render();
});
$('testRows').addEventListener('click', ev => {
  const id = ev.target.dataset.delTest; if (!id) return;
  player().tests = player().tests.filter(t => t.id !== id); render();
});

$('squadRows').addEventListener('click', ev => {
  const o = ev.target.dataset.open, d = ev.target.dataset.delPlayer;
  if (o) { state.currentId = o; fillEventForm(null); render(); location.hash = 'goals'; }
  if (d) {
    if (armed !== d) { armed = d; renderSquad(); return; }
    state.players = state.players.filter(p => p.id !== d); armed = null; render();
  }
});
$('playerForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const name = $('pName').value.trim(); if (!name) return;
  const p = { id: uid(), name, pos: +$('pPos').value, year: $('pYear').value, events: [], tests: [], goals: {} };
  state.players.push(p); state.currentId = p.id; $('pName').value = ''; render();
});
$('teamForm').addEventListener('submit', ev => {
  ev.preventDefault();
  const d = { id: uid(), type: $('tmType').value, day: +$('tmDay').value, label: $('tmLabel').value.trim(), start: $('tmStart').value, end: $('tmEnd').value };
  if (toMin(d.end) <= toMin(d.start)) { $('tmErr').textContent = 'The end time must be after the start time.'; return; }
  $('tmErr').textContent = ''; $('tmLabel').value = ''; state.team.push(d); render();
});
$('teamList').addEventListener('click', ev => {
  const id = ev.target.dataset.delTeam; if (!id) return;
  state.team = state.team.filter(e => e.id !== id); render();
});

$('stdTable').addEventListener('change', ev => {
  const i = ev.target; if (!i.dataset.std) return;
  const v = parseVal(i.dataset.k === 'bronco' ? 'bronco' : 's10', i.value);
  if (v == null || isNaN(v) || v <= 0) { i.value = state.standards[i.dataset.std][i.dataset.k]; return; }
  state.standards[i.dataset.std][i.dataset.k] = v; render();
});

$('copyData').addEventListener('click', async () => {
  const txt = JSON.stringify(state);
  try { await navigator.clipboard.writeText(txt); $('dataMsg').textContent = 'Backup copied. Paste it into a note or email to yourself.'; }
  catch { $('importBox').value = txt; $('importBox').select(); $('dataMsg').textContent = 'Copy was blocked, so the backup is in the box above. Select it and copy it yourself.'; }
});
$('importData').addEventListener('click', () => {
  try {
    const s = JSON.parse($('importBox').value);
    if (!Array.isArray(s.players) || !Array.isArray(s.team) || !s.standards) throw 0;
    state = s; render(); $('dataMsg').textContent = 'Backup imported.'; $('importBox').value = '';
  } catch { $('dataMsg').textContent = 'That does not look like a backup from this app.'; }
});
let resetArmed = false;
$('resetData').addEventListener('click', () => {
  if (!resetArmed) { resetArmed = true; $('resetData').textContent = 'Click again to reset everything'; return; }
  state = sample(); resetArmed = false; $('resetData').textContent = 'Reset to sample squad'; fillEventForm(null); render();
  $('dataMsg').textContent = 'Sample squad restored.';
});

/* label table cells on phones (.stack tables) */
const stackObs = new MutationObserver(() => { for (const c of document.querySelectorAll('.stack td:not([data-l])')) { let i = 0, q = c; while (q = q.previousElementSibling) i += q.colSpan; c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || ''; } });
stackObs.observe(document.body, { childList: true, subtree: true });

/* ---------- login screen ---------- */
let signUpMode = false;
function showLogin(msg) {
  document.body.classList.add('locked');
  $('login').hidden = false;
  $('loginMsg').textContent = msg || '';
  $('account').hidden = true;
}
function setMode(up) {
  signUpMode = up;
  $('loginTitle').textContent = up ? 'Create your account' : 'Sign in';
  $('loginBtn').textContent = up ? 'Create account' : 'Sign in';
  $('loginSwap').textContent = up ? 'Have an account? Sign in' : 'New here? Create an account';
  $('lPass').autocomplete = up ? 'new-password' : 'current-password';
  $('loginMsg').textContent = '';
}
async function openAccount(u) {
  user = u;
  $('loginMsg').textContent = 'Loading your squad…';
  const { data, error } = await db.from('tracker_data').select('data').eq('user_id', u.id).maybeSingle();
  if (error) { showLogin('Signed in, but the database answered: ' + error.message + ' Has supabase/schema.sql been run?'); return; }
  if (data && data.data && Array.isArray(data.data.players)) state = data.data;   // saved online before
  // first sign-in: keep what is in this browser (or the sample squad) and save it to the account
  document.body.classList.remove('locked');
  $('login').hidden = true;
  $('account').hidden = false;
  $('whoEmail').textContent = u.email;
  fillEventForm(null); render(); route();
}
$('loginSwap').addEventListener('click', () => setMode(!signUpMode));
$('loginForm').addEventListener('submit', async ev => {
  ev.preventDefault();
  const email = $('lEmail').value.trim(), password = $('lPass').value;
  if (password.length < 6) { $('loginMsg').textContent = 'Passwords need at least 6 characters.'; return; }
  $('loginBtn').disabled = true; $('loginMsg').textContent = signUpMode ? 'Creating your account…' : 'Signing in…';
  const { data, error } = signUpMode ? await db.auth.signUp({ email, password }) : await db.auth.signInWithPassword({ email, password });
  $('loginBtn').disabled = false;
  if (error) { $('loginMsg').textContent = /fetch/i.test(error.message) ? 'Could not reach the database. Check your internet connection, or the Supabase URL in the settings.' : error.message; return; }
  if (!data.session) { $('loginMsg').textContent = 'Account created, but Supabase wants the email confirmed first. Turn off "Confirm email" in Supabase (Authentication > Sign In / Providers), or confirm from your inbox.'; return; }
  $('lPass').value = '';
  openAccount(data.session.user);
});
$('signOut').addEventListener('click', async () => {
  clearTimeout(cloudTimer);
  await db.auth.signOut();
  user = null;
  try { localStorage.removeItem(KEY); } catch {}     // don't leave this account's data on a shared computer
  state = sample();
  setMode(false); showLogin('Signed out.');
});

function loadScript(src) {
  return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
}
async function boot() {
  if (!CFG) { $('account').hidden = true; fillEventForm(null); render(); route(); return; }
  showLogin('Connecting…');
  try { await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'); }
  catch { showLogin('Could not load the Supabase library. Check your internet connection and refresh.'); return; }
  db = window.supabase.createClient(CFG.url, CFG.key);
  const { data } = await db.auth.getSession();
  if (data.session) openAccount(data.session.user); else { setMode(false); showLogin(''); }
}
boot();
}
