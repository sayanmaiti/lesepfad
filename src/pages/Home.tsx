import { Link } from 'react-router-dom';
import { LEVELS, LEVEL_INFO, lessonsFor, unitsFor } from '../content';
import { PASS_MARK, levelState, useProgress, useSync, useUnlockAll } from '../store';
import { LockIcon } from '../ui';

export default function Home() {
  const { progress } = useProgress();
  const [unlockAll, setUnlockAll] = useUnlockAll();
  const sync = useSync();
  const states = LEVELS.map((lv) => ({ lv, ...levelState(lv, progress, unlockAll) }));
  const current = [...states].reverse().find((s) => s.unlocked && s.passed < s.total) ?? states[0];
  const next = lessonsFor(current.lv).find((l) => (progress[l.id] ?? 0) < PASS_MARK) ?? lessonsFor(current.lv)[0];

  return (
    <div className="stack">
      <header className="row between bottom">
        <div>
          <p className="muted small">Lesepfad</p>
          <h1>Your reading path</h1>
        </div>
        {sync.status !== 'off' && (
          <Link to="/account" className={'sync-chip' + (sync.session ? ' sync-on' : '')}>
            {sync.session ? (sync.status === 'error' ? 'Sync issue' : 'Synced') : 'Sign in to sync'}
          </Link>
        )}
      </header>

      {next && (
        <section className="hero">
          <div className="hero-meta"><span>Continue</span><span>{next.level} · {next.unit}</span></div>
          <h2 lang="de">{next.title}</h2>
          <p className="hero-sub">{next.genre} · about {next.minutes} min · {next.questions.length} questions</p>
          <Link to={`/read/${next.id}`} className="btn btn-light">Start reading</Link>
        </section>
      )}

      {states.map((s) => (
        <section key={s.lv} className="card stack-sm">
          <div className="row between">
            <div>
              <h2 className="h2">{s.lv} · {LEVEL_INFO[s.lv].name}</h2>
              <p className="muted small">{LEVEL_INFO[s.lv].blurb}</p>
            </div>
            {s.unlocked ? <span className="muted small">{s.passed}/{s.total} passed</span> : <LockIcon />}
          </div>
          <div className="bar"><div style={{ width: `${s.total ? (s.passed / s.total) * 100 : 0}%` }} /></div>
          {s.unlocked ? (
            <ul className="units">
              {unitsFor(s.lv).map((u) => {
                const done = u.lessons.filter((l) => (progress[l.id] ?? 0) >= PASS_MARK).length;
                return (
                  <li key={u.unit}>
                    <Link to={`/read/${u.lessons.find((l) => (progress[l.id] ?? 0) < PASS_MARK)?.id ?? u.lessons[0].id}`} className="unit">
                      <span className={'dot' + (done === u.lessons.length ? ' dot-done' : '')}>{done === u.lessons.length ? '✓' : done}</span>
                      <span className="grow" lang="de">{u.unit}</span>
                      <span className="muted small">{done}/{u.lessons.length}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted small">Unlocks when you pass 80% of the previous level.</p>
          )}
        </section>
      ))}

      <label className="toggle muted small">
        <input type="checkbox" checked={unlockAll} onChange={(e) => setUnlockAll(e.target.checked)} />
        Unlock all levels (for testing)
      </label>
    </div>
  );
}
