import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LESSONS, getLesson } from '../content';
import { PASS_MARK, useProgress, useWords } from '../store';
import { BackLink, NotFound } from '../ui';

export default function Quiz() {
  const { id } = useParams();
  const lesson = getLesson(id);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const { record } = useProgress();
  const { words } = useWords();
  if (!lesson) return <NotFound />;

  const qs = lesson.questions.map((q) =>
    q.type === 'rf' ? { ...q, options: ['Richtig', 'Falsch'], ok: q.answer ? 0 : 1 } : { ...q, ok: q.answer },
  );
  const score = qs.filter((q, i) => answers[i] === q.ok).length;
  const pct = qs.length ? Math.round((score / qs.length) * 100) : 0;
  const ready = Object.keys(answers).length === qs.length;
  const idx = LESSONS.findIndex((l) => l.id === lesson.id);
  const next = LESSONS[idx + 1];
  const hardHere = words.filter((w) => w.lessonId === lesson.id && w.tag === 'schwer').length;

  const check = () => { setChecked(true); record(lesson.id, pct); };
  const reset = () => { setAnswers({}); setChecked(false); };

  return (
    <div className="stack">
      <div className="row">
        <BackLink to={`/read/${lesson.id}`} label="Back to text" />
        <div className="grow">
          <div className="muted small">{lesson.level} · <span lang="de">{lesson.title}</span></div>
          <div className="strong">{qs.every((q) => q.type === 'rf') ? 'True or false?' : 'Questions'}</div>
        </div>
        <Link to={`/read/${lesson.id}`} className="small strong">Text</Link>
      </div>

      {checked && (
        <section className={'card result' + (pct >= PASS_MARK ? ' result-ok' : '')}>
          <div className="result-score">{score}/{qs.length}</div>
          <div>
            <div className="strong">{pct >= PASS_MARK ? 'Passed' : 'Not passed yet'}</div>
            <div className="small">You need {PASS_MARK}% to pass. {hardHere > 0 && `${hardHere} hard word${hardHere > 1 ? 's' : ''} saved.`}</div>
          </div>
        </section>
      )}

      {qs.map((q, qi) => {
        const right = answers[qi] === q.ok;
        return (
          <section key={qi} className="card stack-sm">
            <div className="row top"><span className="qnum">{qi + 1}</span><span className="qtext" lang="de">{q.text}</span></div>
            <div className={q.type === 'rf' ? 'grid2' : 'stack-xs'}>
              {q.options.map((opt, oi) => {
                let cls = 'opt';
                if (checked && oi === q.ok) cls += ' opt-ok';
                else if (checked && answers[qi] === oi) cls += ' opt-bad';
                else if (answers[qi] === oi) cls += ' opt-on';
                return (
                  <button key={oi} className={cls} disabled={checked} aria-pressed={answers[qi] === oi} onClick={() => setAnswers({ ...answers, [qi]: oi })} lang="de">
                    {q.type === 'mc' && <span className="opt-letter">{'abc'[oi]}</span>}{opt}
                  </button>
                );
              })}
            </div>
            {checked && (
              <p className={'feedback ' + (right ? 'fb-ok' : 'fb-bad')}>
                <strong>{right ? 'Correct. ' : 'Not quite. '}</strong><span lang="de">{q.why}</span>
              </p>
            )}
          </section>
        );
      })}

      {!checked ? (
        <button className="btn" disabled={!ready} onClick={check}>Check answers</button>
      ) : (
        <div className="stack-xs">
          {next ? <Link to={`/read/${next.id}`} className="btn">Next story</Link> : <Link to="/" className="btn">Back to your path</Link>}
          <button className="btn btn-ghost" onClick={reset}>Try again</button>
        </div>
      )}
    </div>
  );
}
