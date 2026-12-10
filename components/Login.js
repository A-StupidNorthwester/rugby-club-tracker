'use client';
import { useState } from 'react';
import { supabase } from '../lib/supabase';

// Email + password sign-in. "Confirm email" is turned off in Supabase,
// so a new account can use the app straight away.
export default function Login({ message, onSignedIn }) {
  const [signUp, setSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (password.length < 6) { setMsg('Passwords need at least 6 characters.'); return; }
    setBusy(true); setMsg(signUp ? 'Creating your account…' : 'Signing in…');
    const { data, error } = signUp
      ? await supabase.auth.signUp({ email: email.trim(), password })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) { setMsg(/fetch/i.test(error.message) ? 'Could not reach the database. Check your internet connection.' : error.message); return; }
    if (!data.session) { setMsg('Account created, but Supabase wants the email confirmed first. Turn off "Confirm email" in Supabase (Authentication > Sign In / Providers).'); return; }
    setPassword('');
    onSignedIn(data.session.user);
  }

  return (
    <section className="login band">
      <form className="card" onSubmit={submit}>
        <h2>{signUp ? 'Create your account' : 'Sign in'}</h2>
        <p className="hint">Your schedule, goals and squad are saved to your account, so they are there on any device.</p>
        <label>Email <input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Password <input type="password" required minLength={6} autoComplete={signUp ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} /></label>
        {(msg || message) && <p className="err" role="status">{msg || message}</p>}
        <button type="submit" className="primary" disabled={busy}>{signUp ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="link swap" onClick={() => { setSignUp(!signUp); setMsg(''); }}>
          {signUp ? 'Have an account? Sign in' : 'New here? Create an account'}
        </button>
      </form>
    </section>
  );
}
