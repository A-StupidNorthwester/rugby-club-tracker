'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { KEY, sample, isTracker, posOf } from '../lib/tracker';
import Login from '../components/Login';
import Week from '../components/Week';
import Goals from '../components/Goals';
import Squad from '../components/Squad';
import Standards from '../components/Standards';

const TABS = [['schedule', 'My week'], ['goals', 'Fitness goals'], ['squad', 'Squad'], ['standards', 'Position standards']];

function readLocal() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return isTracker(s) ? s : null; } catch { return null; }
}

export default function Home() {
  const [phase, setPhase] = useState('loading');        // loading | login | app
  const [data, setData] = useState(null);
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('schedule');
  const [note, setNote] = useState('');
  const [loginMsg, setLoginMsg] = useState('');
  const timer = useRef(null);

  // Change the data: copy it, let fn edit the copy, then save (see the effect below).
  const update = useCallback(fn => setData(d => { const n = structuredClone(d); fn(n); return n; }), []);

  async function openAccount(u) {
    setLoginMsg('Loading your squad…');
    const { data: row, error } = await supabase.from('tracker_data').select('data').eq('user_id', u.id).maybeSingle();
    if (error) { setLoginMsg('Signed in, but the database answered: ' + error.message + ' Has supabase/schema.sql been run?'); setPhase('login'); return; }
    // Saved online before? Use that. First sign-in: keep this browser's data (or the sample) and save it to the account.
    setData(isTracker(row?.data) ? row.data : readLocal() || sample());
    setUser(u); setLoginMsg(''); setPhase('app');
  }

  // Start-up: no Supabase keys → browser-only mode. Otherwise resume a session or show sign-in.
  useEffect(() => {
    if (!supabase) { setData(readLocal() || sample()); setPhase('app'); return; }
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) openAccount(s.session.user); else setPhase('login');
    });
  }, []);

  // Tabs follow the address (#schedule, #goals …) so each tab has its own link.
  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); setTab(TABS.some(t => t[0] === h) ? h : 'schedule'); };
    const onHash = () => { read(); window.scrollTo(0, 0); };
    read(); window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Save every change: to this browser, and (signed in) to Supabase once typing pauses.
  useEffect(() => {
    if (!data || phase !== 'app') return;
    let local = true;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { local = false; }
    if (!user) { setNote(local ? 'Saved in this browser.' : 'This browser is not letting the page save. Use "Copy backup" on the Squad tab.'); return; }
    setNote('Saving to your account…');
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      const { error } = await supabase.from('tracker_data').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
      setNote(error ? 'Could not save online: ' + error.message + ' Your changes are kept in this browser.' : `Saved to your account (${user.email}).`);
    }, 600);
  }, [data, user, phase]);

  async function signOut() {
    clearTimeout(timer.current);
    await supabase.auth.signOut();
    try { localStorage.removeItem(KEY); } catch {}       // don't leave this account's data on a shared computer
    setUser(null); setData(null); setLoginMsg('Signed out.'); setPhase('login');
  }

  const player = data && (data.players.find(p => p.id === data.currentId) || data.players[0]);
  const choose = id => update(d => { d.currentId = id; });
  const props = { data, player, update };

  return (
    <>
      <header className="top band">
        <div className="brand">
          <svg className="ball" viewBox="0 0 64 40" aria-hidden="true">
            <ellipse cx="32" cy="20" rx="30" ry="17" fill="var(--ball)" />
            <path d="M8 13 C24 2 40 2 56 13" stroke="var(--chalk)" strokeWidth="2.5" fill="none" />
            <path d="M8 27 C24 38 40 38 56 27" stroke="var(--chalk)" strokeWidth="2.5" fill="none" />
            <path d="M26 20h12M28 16v8M32 16v8M36 16v8" stroke="var(--chalk)" strokeWidth="2" />
          </svg>
          <div>
            <h1>Rugby club tracker</h1>
            <p className="sub">Fitness by position, and a week that fits practice, class and work.</p>
          </div>
        </div>
        {phase === 'app' && (
          <div className="headr">
            {data.players.length > 0 && (
              <label className="who">Player
                <select value={player.id} onChange={e => choose(e.target.value)}>
                  {data.players.map(p => <option key={p.id} value={p.id}>{p.name} · #{posOf(p).n} {posOf(p).name}</option>)}
                </select>
              </label>
            )}
            {user && <div className="account"><span>{user.email}</span><button type="button" onClick={signOut}>Sign out</button></div>}
          </div>
        )}
      </header>

      {phase === 'loading' && <p className="band hint" role="status">Loading…</p>}
      {phase === 'login' && <Login message={loginMsg} onSignedIn={openAccount} />}

      {phase === 'app' && (
        <>
          <nav className="tabs scroll" aria-label="Sections">
            {TABS.map(([id, name]) => <a key={id} href={'#' + id} aria-current={tab === id ? 'page' : undefined}>{name}</a>)}
          </nav>
          <main>
            {!player && tab !== 'squad' && tab !== 'standards'
              ? <p className="band hint">No players yet. Add one on the <a href="#squad">Squad</a> tab.</p>
              : <>
                  {tab === 'schedule' && <Week key={player.id} {...props} />}
                  {tab === 'goals' && <Goals key={player.id} {...props} />}
                </>}
            {tab === 'squad' && <Squad data={data} update={update} replace={s => setData(s)} openPlayer={id => { choose(id); location.hash = 'goals'; }} />}
            {tab === 'standards' && <Standards data={data} update={update} />}
          </main>
        </>
      )}

      <footer className="band foot">
        {note && phase === 'app' && <p>{note}</p>}
        <p>Made for MIS325</p>
      </footer>
    </>
  );
}
