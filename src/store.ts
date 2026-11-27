import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { Session } from '@supabase/supabase-js';
import { LESSONS, LEVELS } from './content';
import { supabase } from './supabase';
import type { Level, SavedWord, Tag } from './types';

// Data is always kept in the browser (localStorage) so the app works offline.
// When signed in, every change is also saved to Supabase, and on sign-in the
// local and cloud copies are merged.
const PREFIX = 'lesepfad.';
const listeners = new Set<() => void>();
const cache = new Map<string, unknown>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };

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
  notify();
}

function useStored<T>(key: string, fallback: T): [T, (v: T) => void] {
  const value = useSyncExternalStore(subscribe, () => read(key, fallback));
  const set = useCallback((v: T) => write(key, v), [key]);
  return [value, set];
}

/* Auth and sync status */
type SyncState = { session: Session | null; status: 'off' | 'idle' | 'syncing' | 'error'; error?: string };
let sync: SyncState = { session: null, status: supabase ? 'idle' : 'off' };
const setSync = (s: Partial<SyncState>) => { sync = { ...sync, ...s }; notify(); };

export function useSync() {
  return useSyncExternalStore(subscribe, () => sync);
}

function reportError(e: unknown) {
  console.error('[lesepfad] sync error', e);
  setSync({ status: 'error', error: e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e) });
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
      if (supabase && sync.session) {
        supabase.from('progress')
          .upsert({ lesson_id: lessonId, best_score: best, updated_at: new Date().toISOString() })
          .then(({ error }) => error && reportError(error));
      }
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

type WordRow = {
  key: string; word: string; lemma: string | null; pos: string | null; en: string | null; level: string;
  lesson_id: string; lesson_title: string; sentence: string; tag: Tag; saved_at: string;
};
const toRow = (w: SavedWord): WordRow => ({
  key: w.key, word: w.word, lemma: w.lemma ?? null, pos: w.pos ?? null, en: w.en ?? null, level: w.level,
  lesson_id: w.lessonId, lesson_title: w.lessonTitle, sentence: w.sentence, tag: w.tag, saved_at: new Date(w.savedAt).toISOString(),
});
const fromRow = (r: WordRow): SavedWord => ({
  key: r.key, word: r.word, lemma: r.lemma ?? undefined, pos: r.pos ?? undefined, en: r.en ?? undefined, level: r.level as Level,
  lessonId: r.lesson_id, lessonTitle: r.lesson_title, sentence: r.sentence, tag: r.tag, savedAt: Date.parse(r.saved_at),
});

export function useWords() {
  const [words, setWords] = useStored<SavedWord[]>('words', EMPTY_WORDS);
  const tagOf = useCallback((key: string): Tag | undefined => words.find((w) => w.key === key)?.tag, [words]);
  const setTag = useCallback(
    (entry: Omit<SavedWord, 'tag' | 'savedAt'>, tag: Tag | null) => {
      const rest = words.filter((w) => w.key !== entry.key);
      const saved: SavedWord | null = tag ? { ...entry, tag, savedAt: Date.now() } : null;
      setWords(saved ? [saved, ...rest] : rest);
      if (supabase && sync.session) {
        const q = saved ? supabase.from('words').upsert(toRow(saved)) : supabase.from('words').delete().eq('key', entry.key);
        q.then(({ error }) => error && reportError(error));
      }
    },
    [words, setWords],
  );
  return { words, tagOf, setTag };
}

export const TAG_LABEL: Record<Tag, string> = { schwer: 'Schwer', gelernt: 'Gelernt' };

/* Merge local and cloud data after sign-in. */
async function pullAndMerge() {
  if (!supabase) return;
  setSync({ status: 'syncing', error: undefined });
  try {
    const [p, w] = await Promise.all([
      supabase.from('progress').select('lesson_id,best_score'),
      supabase.from('words').select('*'),
    ]);
    if (p.error) throw p.error;
    if (w.error) throw w.error;

    // Progress: keep the best score from either side.
    const local = read<Progress>('progress', EMPTY_PROGRESS);
    const merged: Progress = { ...local };
    for (const r of p.data as { lesson_id: string; best_score: number }[]) {
      merged[r.lesson_id] = Math.max(merged[r.lesson_id] ?? 0, r.best_score);
    }
    const remoteP = new Map((p.data as { lesson_id: string; best_score: number }[]).map((r) => [r.lesson_id, r.best_score]));
    const upP = Object.entries(merged)
      .filter(([id, s]) => (remoteP.get(id) ?? -1) < s)
      .map(([lesson_id, best_score]) => ({ lesson_id, best_score }));

    // Words: union by key; the most recently saved version wins.
    const byKey = new Map<string, SavedWord>();
    for (const r of w.data as WordRow[]) byKey.set(r.key, fromRow(r));
    const remoteKeys = new Map([...byKey].map(([k, v]) => [k, v.savedAt]));
    for (const lw of read<SavedWord[]>('words', EMPTY_WORDS)) {
      const cur = byKey.get(lw.key);
      if (!cur || lw.savedAt > cur.savedAt) byKey.set(lw.key, lw);
    }
    const mergedWords = [...byKey.values()].sort((a, b) => b.savedAt - a.savedAt);
    const upW = mergedWords.filter((x) => (remoteKeys.get(x.key) ?? -1) < x.savedAt).map(toRow);

    if (upP.length) { const { error } = await supabase.from('progress').upsert(upP); if (error) throw error; }
    if (upW.length) { const { error } = await supabase.from('words').upsert(upW); if (error) throw error; }

    write('progress', merged);
    write('words', mergedWords);
    setSync({ status: 'idle' });
  } catch (e) {
    reportError(e);
  }
}

/** Call once at the top of the app. */
export function useAuthListener() {
  useEffect(() => {
    if (!supabase) return;
    let lastUser: string | null = null;
    supabase.auth.getSession().then(({ data }) => {
      setSync({ session: data.session });
      if (data.session) { lastUser = data.session.user.id; pullAndMerge(); }
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSync({ session });
      const uid = session?.user.id ?? null;
      if (uid && uid !== lastUser) { lastUser = uid; pullAndMerge(); }
      if (!uid) lastUser = null;
    });
    return () => data.subscription.unsubscribe();
  }, []);
}

export async function sendCode(email: string) {
  if (!supabase) throw new Error('Sync is not configured.');
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + '/account' } });
  if (error) throw error;
}

export async function verifyCode(email: string, token: string) {
  if (!supabase) throw new Error('Sync is not configured.');
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw error;
}

export async function signOut() {
  await supabase?.auth.signOut();
}

export const syncNow = pullAndMerge;
