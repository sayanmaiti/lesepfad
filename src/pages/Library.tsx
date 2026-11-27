import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LEVELS, LEVEL_INFO, unitsFor } from '../content';
import { PASS_MARK, levelState, useProgress, useUnlockAll } from '../store';
import type { Level } from '../types';

export default function Library() {
  const [level, setLevel] = useState<Level>('A1');
  const { progress } = useProgress();
  const [unlockAll] = useUnlockAll();
  const st = levelState(level, progress, unlockAll);

  return (
    <div className="stack">
      <header>
        <p className="muted small">All stories</p>
        <h1>Library</h1>
      </header>
      <div className="chips" role="tablist">
        {LEVELS.map((lv) => (
          <button key={lv} role="tab" aria-selected={lv === level} className={'chip' + (lv === level ? ' chip-on' : '')} onClick={() => setLevel(lv)}>
            {lv}
          </button>
        ))}
      </div>
      <p className="muted small">{LEVEL_INFO[level].name}: {LEVEL_INFO[level].blurb}</p>
      {!st.unlocked && <div className="card muted">This level is locked. Pass 80% of the previous level to open it.</div>}
      {st.unlocked && unitsFor(level).map((u) => (
        <section key={u.unit} className="stack-sm">
          <h2 className="h3" lang="de">{u.unit}</h2>
          {u.lessons.map((l) => {
            const score = progress[l.id];
            return (
              <Link key={l.id} to={`/read/${l.id}`} className="card lesson">
                <div className="grow">
                  <div className="lesson-title" lang="de">{l.title}</div>
                  <div className="muted small">{l.genre} · {l.minutes} min · {l.questions.length} questions</div>
                </div>
                {score !== undefined && <span className={'badge' + (score >= PASS_MARK ? ' badge-ok' : '')}>{score}%</span>}
              </Link>
            );
          })}
        </section>
      ))}
    </div>
  );
}
