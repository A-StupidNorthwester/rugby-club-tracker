'use client';
import { useState } from 'react';
import { GROUPS, METRICS, fmtVal, parseVal } from '../lib/tracker';

const COLS = METRICS.flatMap(m => m.range
  ? [['massMin', 'Body mass min', 'kg'], ['massMax', 'Body mass max', 'kg']]
  : [[m.id, m.name, m.unit]]);

function Cell({ g, k, name, value, onSave }) {
  const shown = k === 'bronco' ? fmtVal('bronco', value) : String(value);
  const [draft, setDraft] = useState(null);
  return (
    <input inputMode="decimal" aria-label={GROUPS[g].name + ' ' + name} value={draft ?? shown}
      onChange={e => setDraft(e.target.value)}
      onBlur={() => {
        if (draft == null) return;
        const v = parseVal(k === 'bronco' ? 'bronco' : 's10', draft);
        setDraft(null);
        if (v != null && !isNaN(v) && v > 0) onSave(v);
      }}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
  );
}

export default function Standards({ data, update }) {
  return (
    <section className="view band">
      <div className="vhead"><h2>Position standards</h2><p className="hint">Suggested starting targets for a men&apos;s college club side. Edit any number to fit your club.</p></div>
      <div className="card scroll">
        <table className="std">
          <thead><tr><th>Group</th>{COLS.map(c => <th key={c[0]} className="num">{c[1]}<br /><small>{c[2]}</small></th>)}</tr></thead>
          <tbody>
            {Object.entries(GROUPS).map(([g, G]) => (
              <tr key={g}>
                <td><b>{G.name}</b><br /><small>{G.nums}</small></td>
                {COLS.map(([k, name]) => (
                  <td key={k} className="num">
                    <Cell g={g} k={k} name={name} value={data.standards[g][k]} onSave={v => update(d => { d.standards[g][k] = v; })} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="groups">
        {Object.values(GROUPS).map(G => (
          <div className="card" key={G.name}>
            <h3>{G.name} <small style={{ fontWeight: 600, color: 'var(--muted)' }}>{G.nums}</small></h3>
            <p>{G.focus}</p>
            <p><b>{G.gym}</b> gym sessions a week, plus team practice.</p>
          </div>
        ))}
      </div>
    </section>
  );
}
