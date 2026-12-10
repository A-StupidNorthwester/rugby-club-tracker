'use client';
import { useMemo, useRef, useState } from 'react';
import {
  DAYS, DAY_NAMES, DAY_START, DAY_END, HOUR_PX, TYPES, PERSONAL, GROUPS,
  allEvents, clashesFor, hoursFor, suggestFor, layoutDay, groupOf, toMin, clock, span, label, todayIdx, uid
} from '../lib/tracker';

const blank = () => ({ id: '', type: 'class', day: todayIdx(), label: '', start: '09:00', end: '10:00' });

export default function Week({ data, player, update }) {
  const [form, setForm] = useState(blank);
  const [err, setErr] = useState('');
  const formRef = useRef(null);
  const today = todayIdx();

  const evs = allEvents(data, player);
  const clashes = useMemo(() => clashesFor(data, player), [data, player]);
  const clashIds = new Set(clashes.flat().map(e => e.id));
  const hours = hoursFor(data, player);
  const maxH = Math.max(1, ...Object.values(hours));
  const sg = suggestFor(data, player);
  const grp = GROUPS[groupOf(player)];
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  function pick(e) {
    if (e.team) { setErr('Team practice and matches are changed on the Squad tab.'); return; }
    setForm({ ...e }); setErr('');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    formRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }
  function submit(ev) {
    ev.preventDefault();
    if (!form.start || !form.end || toMin(form.end) <= toMin(form.start)) { setErr('The end time must be after the start time.'); return; }
    const item = { type: form.type, day: +form.day, label: form.label.trim(), start: form.start, end: form.end };
    update(d => {
      const p = d.players.find(x => x.id === player.id);
      if (form.id) Object.assign(p.events.find(x => x.id === form.id), item);
      else p.events.push({ id: uid(), ...item });
    });
    setForm(blank()); setErr('');
  }
  function remove() {
    update(d => { const p = d.players.find(x => x.id === player.id); p.events = p.events.filter(x => x.id !== form.id); });
    setForm(blank());
  }
  function addSuggested() {
    const name = grp === GROUPS.half || grp === GROUPS.out ? 'Speed + strength' : 'Strength';
    update(d => { const p = d.players.find(x => x.id === player.id); sg.out.forEach(s => p.events.push({ id: uid(), type: 'gym', label: name, ...s })); });
  }

  const train = hours.practice + hours.match + hours.gym;
  return (
    <section className="view band">
      <div className="vhead">
        <h2>{player.name.split(' ')[0]}&apos;s week</h2>
        <div className="legend">
          {Object.entries(TYPES).map(([k, t]) => <span key={k}><i style={{ background: `var(--c-${k})` }} />{t.label}</span>)}
        </div>
      </div>

      {clashes.length > 0 && (
        <div className="alerts" role="status">
          <strong>{clashes.length} clash{clashes.length > 1 ? 'es' : ''} this week.</strong>
          <ul>{clashes.map(([a, b], i) => <li key={i}>{DAYS[a.day]}: {label(a)} ({span(a)}) overlaps {label(b)} ({span(b)})</li>)}</ul>
          <p className="hint">Tell your coach early if you will be late or miss practice.</p>
        </div>
      )}

      <div className="week" aria-label="Weekly timetable">
        <div className="dh" />
        {DAYS.map((d, i) => <div key={d} className={'dh' + (i === today ? ' today' : '')}>{d}</div>)}
        <div className="times">
          {Array.from({ length: 16 }, (_, i) => <span key={i} style={{ top: (i + 1) * HOUR_PX }}>{clock(DAY_START + (i + 1) * 60)}</span>)}
        </div>
        {DAYS.map((_, d) => (
          <div className="col" key={d}>
            {layoutDay(evs.filter(e => e.day === d)).map(e => {
              const s = Math.max(toMin(e.start), DAY_START), en = Math.min(toMin(e.end), DAY_END);
              if (en <= s) return null;
              const w = 100 / e.lanes;
              const cls = ['ev', e.team && 'team', clashIds.has(e.id) && 'clash', form.id === e.id && 'sel'].filter(Boolean).join(' ');
              return (
                <button type="button" key={e.id} className={cls} onClick={() => pick(e)} title={label(e) + ', ' + span(e)}
                  style={{ top: (s - DAY_START) / 60 * HOUR_PX, height: (en - s) / 60 * HOUR_PX - 2, left: `calc(${e.lane * w}% + 2px)`, width: `calc(${w}% - 4px)`, background: `var(--c-${e.type})` }}>
                  <b>{label(e)}</b><small>{span(e)}</small>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="daylist">
        {DAY_NAMES.map((name, i) => {
          const items = evs.filter(e => e.day === i).sort((a, b) => toMin(a.start) - toMin(b.start));
          return (
            <div className="day" key={name}>
              <h3 className={i === today ? 'today' : ''}>{name}</h3>
              {items.length ? items.map(e => (
                <button type="button" key={e.id} className={'it' + (clashIds.has(e.id) ? ' clash' : '')} onClick={() => pick(e)}>
                  <span className="t">{clock(toMin(e.start))}</span>
                  <span><i className="k" style={{ background: `var(--c-${e.type})` }} /><b>{label(e)}</b><br />
                    <small>{TYPES[e.type].label} · until {clock(toMin(e.end))}{clashIds.has(e.id) && <> · <strong style={{ color: 'var(--red)' }}>clash</strong></>}</small></span>
                </button>
              )) : <div className="empty">Free day</div>}
            </div>
          );
        })}
      </div>

      <div className="cols">
        <form className="card" onSubmit={submit} autoComplete="off" ref={formRef}>
          <h3>{form.id ? 'Edit ' + label(form) : 'Add to my week'}</h3>
          <div className="row">
            <label>What
              <select value={form.type} onChange={e => set('type', e.target.value)}>
                {PERSONAL.map(k => <option key={k} value={k}>{TYPES[k].label}</option>)}
              </select>
            </label>
            <label>Day
              <select value={form.day} onChange={e => set('day', +e.target.value)}>
                {DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select>
            </label>
          </div>
          <label>Label <input value={form.label} onChange={e => set('label', e.target.value)} placeholder="e.g. ECON 101, Shift at café" maxLength={40} /></label>
          <div className="row">
            <label>Start <input type="time" required step={900} value={form.start} onChange={e => set('start', e.target.value)} /></label>
            <label>End <input type="time" required step={900} value={form.end} onChange={e => set('end', e.target.value)} /></label>
          </div>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="btns">
            <button type="submit" className="primary">{form.id ? 'Update' : 'Add'}</button>
            {form.id && <button type="button" className="danger" onClick={remove}>Delete</button>}
            {form.id && <button type="button" onClick={() => { setForm(blank()); setErr(''); }}>Cancel</button>}
          </div>
          <p className="hint">Click any block in your week to edit it. Team practice and matches are set on the Squad tab.</p>
        </form>

        <div className="card">
          <h3>Week at a glance</h3>
          <div className="bars">
            {Object.keys(TYPES).filter(k => hours[k]).map(k => (
              <div className="br" key={k}>
                <span>{TYPES[k].label}</span>
                <div className="tr"><div className="fl" style={{ width: hours[k] / maxH * 100 + '%', background: `var(--c-${k})` }} /></div>
                <span className="v">{+hours[k].toFixed(1)} h</span>
              </div>
            ))}
            <p className="hint">Training total: <b>{+train.toFixed(1)} h</b> · Class + work + study: <b>{+(hours.class + hours.work + hours.study).toFixed(1)} h</b></p>
          </div>
          <h3 className="mt">Suggested gym sessions</h3>
          <p className="hint">
            {grp.name} aim for {sg.want} gym sessions a week. You have {sg.have}.
            {sg.need ? (sg.out.length < sg.need ? ' Not enough free time found for all of them.' : '') : ' You are on track.'} No lifting on match day or the day before.
          </p>
          <ul className="slots">{sg.out.map(s => <li key={s.day}><span>{DAY_NAMES[s.day]}</span><span className="t">{span(s)}</span></li>)}</ul>
          {sg.out.length > 0 && <button type="button" className="primary" onClick={addSuggested}>Add these to my week</button>}
        </div>
      </div>
    </section>
  );
}
