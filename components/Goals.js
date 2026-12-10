'use client';
import { useState } from 'react';
import { METRICS, M, GROUPS, posOf, progress, targetOf, fmtVal, parseVal, niceDate, localDate, uid } from '../lib/tracker';

export default function Goals({ data, player, update }) {
  const pos = posOf(player), grp = GROUPS[pos.g];
  const [tMetric, setTMetric] = useState('bronco');
  const [tValue, setTValue] = useState('');
  const [tDate, setTDate] = useState(localDate);
  const [tErr, setTErr] = useState('');
  const [gMetric, setGMetric] = useState('bronco');
  const [gDraft, setGDraft] = useState(null);       // null = show the saved goal
  const [gErr, setGErr] = useState('');

  const saved = player.goals[gMetric];
  const gValue = gDraft?.value ?? (saved ? fmtVal(gMetric, saved.value) : '');
  const gDate = gDraft?.date ?? (saved?.date || '');
  const gRange = !!M[gMetric].range;
  const withP = fn => update(d => fn(d.players.find(x => x.id === player.id)));

  function saveTest(e) {
    e.preventDefault();
    const v = parseVal(tMetric, tValue);
    if (v == null || isNaN(v) || v <= 0) { setTErr(M[tMetric].time ? 'Enter a time like 5:10.' : 'Enter a number greater than 0.'); return; }
    if (!tDate) { setTErr('Pick a date.'); return; }
    withP(p => p.tests.push({ id: uid(), metric: tMetric, value: v, date: tDate }));
    setTErr(''); setTValue('');
  }
  function saveGoal(e) {
    e.preventDefault();
    if (gRange) return;
    const v = parseVal(gMetric, gValue);
    if (v == null) { withP(p => { delete p.goals[gMetric]; }); setGErr(''); setGDraft(null); return; }
    if (isNaN(v) || v <= 0) { setGErr(M[gMetric].time ? 'Enter a time like 4:50.' : 'Enter a number greater than 0.'); return; }
    withP(p => { p.goals[gMetric] = { value: v, date: gDate }; });
    setGErr(''); setGDraft(null);
  }

  const rows = [...player.tests].sort((a, b) => a.date < b.date ? 1 : -1);
  return (
    <section className="view band">
      <div className="vhead">
        <h2>{player.name} · #{pos.n} {pos.name}</h2>
        <p className="pill">{grp.name} focus: {grp.focus}</p>
      </div>

      <div className="metrics">
        {METRICS.map(m => {
          const pr = progress(data, player, m.id), tg = targetOf(data, player, m.id);
          const tgt = m.range ? `${tg.min}–${tg.max} kg` : fmtVal(m.id, tg.v) + (m.time ? '' : ' ' + m.unit);
          const gap = pr && !pr.met ? (m.range ? `${+pr.gap.toFixed(1)} kg outside range` : (m.time ? Math.round(pr.gap) + ' s' : fmtVal(m.id, pr.gap) + ' ' + m.unit) + ' to go') : '';
          return (
            <div key={m.id} className={'metric' + (pr?.met ? ' met' : '')}>
              <h4>{m.name}</h4>
              <div className="big">{pr ? <>{fmtVal(m.id, pr.t.value)}<small>{m.time ? '' : m.unit}</small></> : <small>No result yet</small>}</div>
              <div className="meter" role="img" aria-label={pr ? Math.round(pr.pct) + '% of target' : 'no result'}><i style={{ width: (pr ? pr.pct : 0) + '%' }} /></div>
              <div className="tg">{tg.personal ? 'My goal' : 'Position target'}: <b>{tgt}</b>{tg.personal && tg.date ? ' by ' + niceDate(tg.date) : ''}</div>
              <div className="tg">{pr ? <>{pr.met ? <span className="ok">Target met</span> : gap} · tested {niceDate(pr.t.date)}</> : 'Log a test below'}</div>
            </div>
          );
        })}
      </div>

      <div className="cols">
        <form className="card" onSubmit={saveTest} autoComplete="off">
          <h3>Log a test result</h3>
          <div className="row">
            <label>Test <select value={tMetric} onChange={e => setTMetric(e.target.value)}>{METRICS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <label>Result <span className="unitwrap"><input inputMode="decimal" required value={tValue} onChange={e => setTValue(e.target.value)} placeholder={M[tMetric].time ? 'e.g. 5:10' : ''} /><span className="unit">{M[tMetric].unit}</span></span></label>
          </div>
          <label>Date <input type="date" required value={tDate} onChange={e => setTDate(e.target.value)} /></label>
          {tErr && <p className="err" role="alert">{tErr}</p>}
          <button className="primary" type="submit">Save result</button>
        </form>

        <form className="card" onSubmit={saveGoal} autoComplete="off">
          <h3>Set a personal goal</h3>
          <p className="hint">Leave blank to use your position target.</p>
          <div className="row">
            <label>Test <select value={gMetric} onChange={e => { setGMetric(e.target.value); setGDraft(null); }}>{METRICS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <label>Goal <span className="unitwrap"><input inputMode="decimal" disabled={gRange} value={gValue} onChange={e => setGDraft({ value: e.target.value, date: gDate })} placeholder={gRange ? 'Set on Position standards' : M[gMetric].time ? 'e.g. 4:50' : ''} /><span className="unit">{M[gMetric].unit}</span></span></label>
          </div>
          <label>By <input type="date" disabled={gRange} value={gDate} onChange={e => setGDraft({ value: gValue, date: e.target.value })} /></label>
          {gErr && <p className="err" role="alert">{gErr}</p>}
          <button className="primary" type="submit">Save goal</button>
        </form>
      </div>

      <div className="card">
        <h3>Test history</h3>
        <table className="stack">
          <thead><tr><th>Date</th><th>Test</th><th className="num">Result</th><th /></tr></thead>
          <tbody>
            {rows.length ? rows.map(t => (
              <tr key={t.id}>
                <td data-l="Date">{niceDate(t.date)}</td>
                <td data-l="Test">{M[t.metric].name}</td>
                <td data-l="Result" className="num">{fmtVal(t.metric, t.value)} {M[t.metric].time ? '' : M[t.metric].unit}</td>
                <td><button type="button" className="link" onClick={() => withP(p => { p.tests = p.tests.filter(x => x.id !== t.id); })}>Delete</button></td>
              </tr>
            )) : <tr><td colSpan={4}>No tests yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
