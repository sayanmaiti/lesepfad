import { useCallback, useSyncExternalStore } from 'react';
import { LESSONS, LEVELS } from './content';
import type { Level, SavedWord, Tag } from './types';

// All personal data lives in the browser (localStorage) for now.
// To add accounts later, replace read/write below with calls to a backend.
const PREFIX = 'lesepfad.';
const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();

function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  let value = fallback;
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw) value = JSON.parse(raw) as T;
  } catch { /* ignore */ }
  cache.set(key, value);
  return value;
}

function write<T>(key: string, value: T) {
  cache.set(key, value);
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}

function useStored<T>(key: string, fallback: T): [T, (v: T) => void] {
  const value = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => read(key, fallback),
  );
  const set = useCallback((v: T) => write(key, v), [key]);
  return [value, set];
}

/* Progress: best score per lesson, 0–100. */
export type Progress = Record<string, number>;
const EMPTY_PROGRESS: Progress = {};
export const PASS_MARK = 60;

export function useProgress() {
  const [progress, setProgress] = useStored<Progress>('progress', EMPTY_PROGRESS);
  const record = useCallback(
    (lessonId: string, score: number) => {
      const best = Math.max(score, progress[lessonId] ?? 0);
      setProgress({ ...progress, [lessonId]: best });
    },
    [progress, setProgress],
  );
  return { progress, record };
}

export function useUnlockAll() {
  return useStored<boolean>('unlockAll', false);
}

/** A level opens when 80% of the previous level's lessons are passed. */
export function levelState(level: Level, progress: Progress, unlockAll: boolean) {
  const lessons = LESSONS.filter((l) => l.level === level);
  const passed = lessons.filter((l) => (progress[l.id] ?? 0) >= PASS_MARK).length;
  const idx = LEVELS.indexOf(level);
  let unlocked = idx === 0 || unlockAll;
  if (!unlocked) {
    const prev = LESSONS.filter((l) => l.level === LEVELS[idx - 1]);
    const prevPassed = prev.filter((l) => (progress[l.id] ?? 0) >= PASS_MARK).length;
    unlocked = prev.length > 0 && prevPassed / prev.length >= 0.8;
  }
  return { unlocked, passed, total: lessons.length };
}

/* Saved words with German tags. */
const EMPTY_WORDS: SavedWord[] = [];

export function useWords() {
  const [words, setWords] = useStored<SavedWord[]>('words', EMPTY_WORDS);
  const tagOf = useCallback((key: string): Tag | undefined => words.find((w) => w.key === key)?.tag, [words]);
  const setTag = useCallback(
    (entry: Omit<SavedWord, 'tag' | 'savedAt'>, tag: Tag | null) => {
      const rest = words.filter((w) => w.key !== entry.key);
      setWords(tag ? [{ ...entry, tag, savedAt: Date.now() }, ...rest] : rest);
    },
    [words, setWords],
  );
  return { words, tagOf, setTag };
}

export const TAG_LABEL: Record<Tag, string> = { schwer: 'Schwer', gelernt: 'Gelernt' };
