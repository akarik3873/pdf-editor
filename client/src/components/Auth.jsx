import { useState } from 'react';
import { supabase, isSupabaseConfigured } from '../supabaseClient';
import '../styles/Auth.css';

export default function Auth() {
  const [mode, setMode] = useState('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const fn = mode === 'signIn' ? supabase.auth.signInWithPassword : supabase.auth.signUp;
      const { error } = await fn.call(supabase.auth, { email, password });
      if (error) throw error;
    } catch (err) {
      setError(err.message || 'Auth failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-shell">
      <form className="auth" onSubmit={submit}>
        <h1>{mode === 'signIn' ? 'Sign in' : 'Create account'}</h1>
        {!isSupabaseConfigured() && (
          <div className="auth__note">
            Supabase keys are not configured yet. Fill in <code>.env</code> and reload.
          </div>
        )}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
        />
        {error && <div className="auth__error">{error}</div>}
        <button type="submit" disabled={busy}>
          {busy ? '...' : mode === 'signIn' ? 'Sign in' : 'Sign up'}
        </button>
        <div
          className="auth__link"
          onClick={() => setMode(mode === 'signIn' ? 'signUp' : 'signIn')}
        >
          {mode === 'signIn' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
        </div>
      </form>
    </div>
  );
}
