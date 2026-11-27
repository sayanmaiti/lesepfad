import { useState } from 'react';
import { sendCode, signOut, syncNow, useSync, verifyCode } from '../store';
import { BackLink } from '../ui';

export default function Account() {
  const sync = useSync();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr('');
    try { await fn(); } catch (e) { setErr(e instanceof Error ? e.message : 'Something went wrong.'); }
    setBusy(false);
  };

  return (
    <div className="stack">
      <div className="row">
        <BackLink to="/" />
        <div className="grow">
          <p className="muted small">Account</p>
          <h1>Sync</h1>
        </div>
      </div>

      {sync.status === 'off' && (
        <div className="card muted">Sync isn't set up for this version of the app. Your data is saved in this browser only.</div>
      )}

      {sync.status !== 'off' && sync.session && (
        <section className="card stack-sm">
          <div className="strong">Signed in</div>
          <div className="muted">{sync.session.user.email}</div>
          <div className="small">
            {sync.status === 'syncing' && 'Syncing…'}
            {sync.status === 'idle' && 'Your words and progress are saved to your account and shared across your devices.'}
            {sync.status === 'error' && <span className="accent">Sync problem: {sync.error}</span>}
          </div>
          <div className="row">
            <button className="btn btn-ghost btn-sm grow" onClick={() => syncNow()}>Sync now</button>
            <button className="btn btn-ghost btn-sm grow" onClick={() => signOut()}>Sign out</button>
          </div>
        </section>
      )}

      {sync.status !== 'off' && !sync.session && (
        <section className="card stack-sm">
          <p>Sign in to keep your words and progress safe and use them on your phone and laptop. No password needed.</p>
          {!sent ? (
            <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); run(async () => { await sendCode(email.trim()); setSent(true); }); }}>
              <label className="stack-xs">
                <span className="small strong">Email</span>
                <input className="input" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <button className="btn" disabled={busy || !email}>Email me a sign-in code</button>
            </form>
          ) : (
            <form className="stack-sm" onSubmit={(e) => { e.preventDefault(); run(() => verifyCode(email.trim(), code.trim())); }}>
              <p className="small muted">We sent an email to {email}. Enter the code from it, or tap the link in it on this device.</p>
              <label className="stack-xs">
                <span className="small strong">Code</span>
                <input className="input" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} />
              </label>
              <button className="btn" disabled={busy || code.trim().length < 6}>Sign in</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setSent(false); setCode(''); }}>Use a different email</button>
            </form>
          )}
          {err && <p className="feedback fb-bad">{err}</p>}
        </section>
      )}

      <p className="small muted">Words you tagged before signing in are added to your account automatically.</p>
    </div>
  );
}
