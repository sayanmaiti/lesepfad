import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getLesson } from '../content';
import { useWords } from '../store';
import type { GlossaryItem, Lesson, Tag } from '../types';
import { BackLink, NotFound } from '../ui';

type Token = { t: string; word: boolean; gloss?: GlossaryItem; sentence: string };

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function tokenize(lesson: Lesson): Token[][] {
  const gloss = lesson.glossary;
  const glossRe = gloss.length ? new RegExp('(' + gloss.map((g) => esc(g.match)).join('|') + ')', 'g') : null;
  return lesson.paragraphs.map((para) => {
    const out: Token[] = [];
    const sentences = para.match(/[^.!?]+[.!?]*/g) ?? [para];
    for (const sentenceRaw of sentences) {
      const sentence = sentenceRaw.trim();
      const parts = glossRe ? sentenceRaw.split(glossRe) : [sentenceRaw];
      for (const part of parts) {
        if (!part) continue;
        const g = gloss.find((x) => x.match === part);
        if (g) { out.push({ t: part, word: true, gloss: g, sentence }); continue; }
        for (const piece of part.split(/([\p{L}\p{M}-]+)/u)) {
          if (piece) out.push({ t: piece, word: /^[\p{L}\p{M}-]+$/u.test(piece), sentence });
        }
      }
    }
    return out;
  });
}

export default function Reader() {
  const { id } = useParams();
  const lesson = getLesson(id);
  const paras = useMemo(() => (lesson ? tokenize(lesson) : []), [lesson]);
  const [sel, setSel] = useState<Token | null>(null);
  const [big, setBig] = useState(false);
  const { tagOf, setTag } = useWords();
  if (!lesson) return <NotFound />;

  const keyOf = (tk: Token) => tk.gloss?.lemma ?? tk.t;
  const selKey = sel ? keyOf(sel) : '';
  const selTag = sel ? tagOf(selKey) : undefined;

  const toggle = (tag: Tag) => {
    if (!sel) return;
    setTag(
      {
        key: selKey, word: sel.t, lemma: sel.gloss?.lemma, pos: sel.gloss?.pos, en: sel.gloss?.en,
        level: lesson.level, lessonId: lesson.id, lessonTitle: lesson.title, sentence: sel.sentence,
      },
      selTag === tag ? null : tag,
    );
  };

  return (
    <div className="stack reader">
      <div className="row">
        <BackLink to="/library" />
        <div className="grow">
          <div className="muted small">{lesson.level} · <span lang="de">{lesson.unit}</span></div>
          <div className="small strong">{lesson.genre} · about {lesson.minutes} min</div>
        </div>
        <button className="icon-btn" onClick={() => setBig(!big)} aria-label={big ? 'Smaller text' : 'Larger text'} aria-pressed={big}>Aa</button>
      </div>

      <article lang="de" className={'text' + (big ? ' text-big' : '')}>
        <h1>{lesson.title}</h1>
        {paras.map((tokens, i) => (
          <p key={i}>
            {tokens.map((tk, j) => {
              if (!tk.word) return <span key={j}>{tk.t}</span>;
              const tag = tagOf(keyOf(tk));
              const cls = ['w', tk.gloss ? 'w-gloss' : '', tag ? `w-${tag}` : '', sel === tk ? 'w-on' : ''].join(' ');
              return <button key={j} className={cls} onClick={() => setSel(tk)}>{tk.t}</button>;
            })}
          </p>
        ))}
      </article>

      <p className="muted small center">Tap any word. Underlined words have a translation.</p>

      <div className="reader-foot">
        {sel && (
          <div className="sheet" role="dialog" aria-label="Word">
            <div className="row between">
              <span className="sheet-word" lang="de">{sel.gloss?.lemma ?? sel.t}</span>
              <button className="sheet-close" onClick={() => setSel(null)} aria-label="Close">×</button>
            </div>
            {sel.gloss ? (
              <p className="sheet-en">{sel.gloss.en} <span className="sheet-pos" lang="de">· {sel.gloss.pos}</span></p>
            ) : (
              <p className="sheet-en">
                No translation in this lesson.{' '}
                <a href={`https://www.dict.cc/?s=${encodeURIComponent(sel.t)}`} target="_blank" rel="noreferrer">Look it up on dict.cc</a>
              </p>
            )}
            <div className="row">
              <button className={'pill grow' + (selTag === 'schwer' ? ' pill-hard' : '')} onClick={() => toggle('schwer')} aria-pressed={selTag === 'schwer'} lang="de">
                {selTag === 'schwer' ? '✓ Schwer' : 'Schwer'}
              </button>
              <button className={'pill grow' + (selTag === 'gelernt' ? ' pill-done' : '')} onClick={() => toggle('gelernt')} aria-pressed={selTag === 'gelernt'} lang="de">
                {selTag === 'gelernt' ? '✓ Gelernt' : 'Gelernt'}
              </button>
            </div>
          </div>
        )}
        <Link to={`/quiz/${lesson.id}`} className="btn">Answer questions ({lesson.questions.length})</Link>
      </div>
    </div>
  );
}
