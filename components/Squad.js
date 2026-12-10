'use client';
import { useState } from 'react';
import { DAYS, TYPES, METRICS, POSITIONS, posOf, clashesFor, trainingHours, metCount, toMin, span, label, uid, sample, isTracker } from '../lib/tracker';

export default function Squad({ data, update, replace, openPlayer }) {
  const [armed, setArmed] = useState(null);
  const [name, setName] = useState('');
  const [pos, setPos] = useState(1);
  const [year, setYear] = useState('Freshman');
  const [tm, setTm] = useState({ type: 'practice', day: 0, start: '17:00', end: '19:00', label: '' });
  const [tmErr, setTmErr] = useState('');
  const [box, setBox] = useState('');
  const [msg, setMsg] = useState('');
  const [resetArmed, setResetArmed] = useState(false);

  function addPlayer(e) {
    e.preventDefault();
    const n = name.trim(); if (!n) return;
    const id = uid();
    update(d => { d.players.push({ id, name: n, pos: +pos, year, events: [], tests: [], goals: {} }); d.currentId = id; });
    setName('');
  }
  function addTeam(e) {
    e.preventDefault();
    if (toMin(tm.end) <= toMin(tm.start)) { setTmErr('The end time must be after the start time.'); return; }
    update(d => { d.team.push({ id: uid(), ...tm, day: +tm.day, label: tm.label.trim() }); });
    setTmErr(''); setTm(t => ({ ...t, label: '' }));
  }
  async function copy() {
    const txt = JSON.stringify(data);
    try { await navigator.clipboard.writeText(txt); setMsg('Backup copied. Paste it into a note or email to yourself.'); }
    catch { setBox(txt); setMsg('Copy was blocked, so the backup is in the box below. Select it and copy it yourself.'); }
  }
  function doImport() {
    try { const s = JSON.parse(box); if (!isTracker(s)) throw 0; replace(s); setBox(''); setMsg('Backup imported.'); }
    catch { setMsg('That does not look like a backup from this app.'); }
  }
  function reset() {
    if (!resetArmed) { setResetArmed(true); return; }
    replace(sample()); setResetArmed(false); setMsg('Sample squad restored.');
  }

  return (
    <section className="view band">
      <div className="vhead"><h2>Squad</h2><p className="hint">Coach and captain view. Click a name to open that player. The first four players are a sample squad.</p></div>
      <div className="card">
        <table className="stack">
          <thead><tr><th>Player</th><th>Position</th><th>Year</th><th className="num">Training hrs</th><th className="num">Targets met</th><th>Clashes</th><th /></tr></thead>
          <tbody>
            {data.players.length ? data.players.map(p => {
              const ps = posOf(p), c = clashesFor(data, p).length;
              return (
                <tr key={p.id}>
                  <td data-l="Player"><button type="button" className="link" onClick={() => openPlayer(p.id)}>{p.name}</button></td>
                  <td data-l="Position">#{ps.n} {ps.name}</td>
                  <td data-l="Year">{p.year}</td>
                  <td data-l="Training hrs" className="num">{+trainingHours(data, p).toFixed(1)} h</td>
                  <td data-l="Targets met" className="num">{metCount(data, p)} / {METRICS.length}</td>
                  <td data-l="Clashes">{c ? <span className="tag bad">{c} clash{c > 1 ? 'es' : ''}</span> : <span className="tag good">None</span>}</td>
                  <td><button type="button" className="link" onClick={() => {
                    if (armed !== p.id) { setArmed(p.id); return; }
                    update(d => { d.players = d.players.filter(x => x.id !== p.id); }); setArmed(null);
                  }}>{armed === p.id ? 'Sure? Remove' : 'Remove'}</button></td>
                </tr>
              );
            }) : <tr><td colSpan={7}>No players yet. Add one below.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="cols">
        <form className="card" onSubmit={addPlayer} autoComplete="off">
          <h3>Add a player</h3>
          <label>Name <input required maxLength={40} value={name} onChange={e => setName(e.target.value)} /></label>
          <div className="row">
            <label>Position <select value={pos} onChange={e => setPos(e.target.value)}>{POSITIONS.map(p => <option key={p.n} value={p.n}>#{p.n} {p.name}</option>)}</select></label>
            <label>Year <select value={year} onChange={e => setYear(e.target.value)}>{['Freshman', 'Sophomore', 'Junior', 'Senior', 'Grad'].map(y => <option key={y}>{y}</option>)}</select></label>
          </div>
          <button className="primary" type="submit">Add player</button>
        </form>

        <form className="card" onSubmit={addTeam} autoComplete="off">
          <h3>Team practice and matches</h3>
          <ul className="slots">
            {data.team.length ? [...data.team].sort((a, b) => a.day - b.day || toMin(a.start) - toMin(b.start)).map(e => (
              <li key={e.id}>
                <span><i className="k" style={{ background: `var(--c-${e.type})` }} />{DAYS[e.day]} · {label(e)}</span>
                <span className="t">{span(e)} <button type="button" className="link" onClick={() => update(d => { d.team = d.team.filter(x => x.id !== e.id); })}>Delete</button></span>
              </li>
            )) : <li>No team sessions yet.</li>}
          </ul>
          <div className="row">
            <label>Type <select value={tm.type} onChange={e => setTm({ ...tm, type: e.target.value })}><option value="practice">{TYPES.practice.label}</option><option value="match">{TYPES.match.label}</option></select></label>
            <label>Day <select value={tm.day} onChange={e => setTm({ ...tm, day: +e.target.value })}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></label>
          </div>
          <div className="row">
            <label>Start <input type="time" required step={900} value={tm.start} onChange={e => setTm({ ...tm, start: e.target.value })} /></label>
            <label>End <input type="time" required step={900} value={tm.end} onChange={e => setTm({ ...tm, end: e.target.value })} /></label>
          </div>
          <label>Label <input maxLength={40} placeholder="e.g. Field practice, vs. Rival U" value={tm.label} onChange={e => setTm({ ...tm, label: e.target.value })} /></label>
          {tmErr && <p className="err" role="alert">{tmErr}</p>}
          <button className="primary" type="submit">Add to team schedule</button>
        </form>
      </div>

      <details className="card">
        <summary>Back up or move your data</summary>
        <p className="hint">Copy the backup and keep it somewhere safe, or paste a backup below and import it.</p>
        <div className="btns">
          <button type="button" onClick={copy}>Copy backup</button>
          <button type="button" className="danger" onClick={reset}>{resetArmed ? 'Click again to reset everything' : 'Reset to sample squad'}</button>
        </div>
        <label>Paste backup <textarea rows={4} value={box} onChange={e => setBox(e.target.value)} /></label>
        <button type="button" onClick={doImport}>Import</button>
        <p className="hint" role="status">{msg}</p>
      </details>
    </section>
  );
}
