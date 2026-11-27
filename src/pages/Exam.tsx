import { Link } from 'react-router-dom';
import { HEADLINE_SETS, lessonsFor } from '../content';
import { levelState, useProgress, useUnlockAll } from '../store';

export default function Exam() {
  const { progress } = useProgress();
  const [unlockAll] = useUnlockAll();
  const b1 = levelState('B1', progress, unlockAll);
  const teil2 = lessonsFor('B1').filter((l) => l.genre.includes('Teil 2'));

  return (
    <div className="stack">
      <header>
        <p className="muted small">Exam mode</p>
        <h1>telc Deutsch B1 · Reading</h1>
      </header>
      <p className="muted">Practise each part on its own, with a timer and no hints. Each part is worth 25 points.</p>
      {!b1.unlocked && <div className="card muted">Exam practice opens with level B1. You can preview it with “Unlock all levels” on the Path tab.</div>}

      <section className="card dark stack-sm">
        <div className="small upper">Teil 1 · Global understanding</div>
        <p className="small">Match 5 short texts to 10 headlines. 5 headlines are left over.</p>
        {HEADLINE_SETS.map((s) =>
          b1.unlocked
            ? <Link key={s.id} to={`/exam/teil1/${s.id}`} className="btn btn-accent">Start: <span lang="de">{s.title}</span> · {s.minutes} min</Link>
            : <span key={s.id} className="btn btn-disabled" lang="de">{s.title}</span>,
        )}
      </section>

      <section className="card stack-sm">
        <div className="small upper">Teil 2 · Detailed understanding</div>
        <p className="small muted">One newspaper text, 5 multiple-choice questions.</p>
        {teil2.map((l) => (b1.unlocked
          ? <Link key={l.id} to={`/read/${l.id}`} className="lesson-link" lang="de">{l.title}</Link>
          : <span key={l.id} className="muted" lang="de">{l.title}</span>))}
      </section>

      <section className="card stack-sm">
        <div className="small upper">Teil 3 · Selective understanding</div>
        <p className="small muted">10 situations, 12 adverts. Coming soon: add sets to the content folder.</p>
      </section>
    </div>
  );
}
