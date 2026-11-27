import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TAG_LABEL, useWords } from '../store';
import type { SavedWord, Tag } from '../types';

type Filter = Tag | 'all';

function exportCsv(words: SavedWord[]) {
  const cell = (s?: string) => `"${(s ?? '').replace(/"/g, '""')}"`;
  const rows = [['Wort', 'Grundform', 'Wortart', 'English', 'Tag', 'Level', 'Text', 'Satz']]
    .concat(words.map((w) => [w.word, w.lemma ?? '', w.pos ?? '', w.en ?? '', TAG_LABEL[w.tag], w.level, w.lessonTitle, w.sentence]));
  const blob = new Blob(['﻿' + rows.map((r) => r.map(cell).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'lesepfad-woerter.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function Words() {
  const { words, setTag } = useWords();
  const [filter, setFilter] = useState<Filter>('schwer');
  const [q, setQ] = useState('');
  const count = (f: Filter) => (f === 'all' ? words.length : words.filter((w) => w.tag === f).length);
  const shown = words
    .filter((w) => filter === 'all' || w.tag === filter)
    .filter((w) => !q || [w.word, w.lemma, w.en].some((s) => s?.toLowerCase().includes(q.toLowerCase())));
  const filters: { f: Filter; label: string; de?: boolean }[] = [
    { f: 'schwer', label: 'Schwer', de: true },
    { f: 'gelernt', label: 'Gelernt', de: true },
    { f: 'all', label: 'All' },
  ];

  return (
    <div className="stack">
      <header className="row between bottom">
        <div>
          <p className="muted small">Tagged while reading</p>
          <h1>My words</h1>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => exportCsv(words)} disabled={!words.length}>Export CSV</button>
      </header>

      <label className="search">
        <span className="sr-only">Search words</span>
        <input type="search" placeholder="Search words" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>

      <div className="chips">
        {filters.map(({ f, label, de }) => (
          <button key={f} className={'chip' + (filter === f ? ' chip-on' : '')} onClick={() => setFilter(f)} lang={de ? 'de' : undefined}>
            {label} · {count(f)}
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <div className="card muted">
          {words.length === 0 ? (
            <>Nothing saved yet. While reading, tap a word and choose <span lang="de">„Schwer“</span>. <Link to="/library">Open the library</Link></>
          ) : 'No words match.'}
        </div>
      )}

      {shown.map((w) => (
        <section key={w.key} className="card stack-xs">
          <div className="row between baseline">
            <span className="word" lang="de">{w.lemma ?? w.word}</span>
            <span className="muted small" lang="de">{[w.pos, w.level].filter(Boolean).join(' · ')}</span>
          </div>
          {w.en && <div>{w.en}</div>}
          <div className="sentence" lang="de">„{w.sentence}“</div>
          <div className="row">
            <Link to={`/read/${w.lessonId}`} className="small grow muted" lang="de">{w.lessonTitle}</Link>
            {(['schwer', 'gelernt'] as Tag[]).map((t) => (
              <button
                key={t}
                lang="de"
                className={'pill' + (w.tag === t ? (t === 'schwer' ? ' pill-hard' : ' pill-done') : '')}
                aria-pressed={w.tag === t}
                onClick={() => setTag(w, t)}
              >
                {TAG_LABEL[t]}
              </button>
            ))}
            <button className="pill" aria-label={`Remove ${w.word}`} onClick={() => setTag(w, null)}>×</button>
          </div>
        </section>
      ))}
    </div>
  );
}
