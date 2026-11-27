import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { HEADLINE_SETS } from '../content';
import { BackLink, NotFound } from '../ui';

const LETTERS = 'abcdefghij';

export default function ExamTeil1() {
  const { id } = useParams();
  const set = HEADLINE_SETS.find((s) => s.id === id);
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [done, setDone] = useState(false);
  const [left, setLeft] = useState((set?.minutes ?? 20) * 60);

  useEffect(() => {
    if (done) return;
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [done]);
  useEffect(() => { if (left === 0) setDone(true); }, [left]);

  if (!set) return <NotFound />;
  const correct = set.answers.filter((a, i) => picks[i] === a).length;
  const used = new Set(Object.values(picks));
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');

  return (
    <div className="stack">
      <div className="row">
        <BackLink to="/exam" />
        <div className="grow">
          <div className="muted small upper">telc B1 · Reading Teil 1</div>
          <div className="strong" lang="de">{set.title}</div>
        </div>
        <span className="timer" aria-live="off">{mm}:{ss}</span>
      </div>

      {done && (
        <section className="card result result-ok">
          <div className="result-score">{correct * 5}/25</div>
          <div><div className="strong">{correct} of {set.texts.length} correct</div><div className="small">5 points per text, as in the real exam.</div></div>
        </section>
      )}

      <section className="card stack-xs">
        <div className="small strong">Headlines</div>
        <ol className="headlines" lang="de">
          {set.headlines.map((h, i) => (
            <li key={i} className={used.has(i) ? 'used' : ''}><span className="strong">{LETTERS[i]}</span> {h}</li>
          ))}
        </ol>
      </section>

      {set.texts.map((t, i) => {
        const pick = picks[i];
        const ok = pick === set.answers[i];
        return (
          <section key={i} className="card stack-sm">
            <div className="small strong accent">Text {i + 1}</div>
            <p className="exam-text" lang="de">{t}</p>
            <label className="row">
              <span className="small">Headline</span>
              <select
                className={'select grow' + (done ? (ok ? ' opt-ok' : ' opt-bad') : '')}
                value={pick ?? ''}
                disabled={done}
                onChange={(e) => setPicks({ ...picks, [i]: Number(e.target.value) })}
              >
                <option value="" disabled>Choose a–j</option>
                {set.headlines.map((h, hi) => <option key={hi} value={hi} lang="de">{LETTERS[hi]}) {h}</option>)}
              </select>
            </label>
            {done && !ok && <p className="feedback fb-bad">Correct answer: <span lang="de">{LETTERS[set.answers[i]]}) {set.headlines[set.answers[i]]}</span></p>}
          </section>
        );
      })}

      {!done
        ? <button className="btn" onClick={() => setDone(true)}>Submit</button>
        : <button className="btn btn-ghost" onClick={() => { setPicks({}); setDone(false); setLeft(set.minutes * 60); }}>Try again</button>}
    </div>
  );
}
