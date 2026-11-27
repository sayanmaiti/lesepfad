export type Level = 'A1' | 'A2' | 'B1';

export interface GlossaryItem {
  /** Exact text as it appears in the paragraphs, e.g. "Wochenmarkt" or "zu Fuß". */
  match: string;
  /** Dictionary form, e.g. "der Wochenmarkt". */
  lemma: string;
  /** Part of speech, e.g. "Nomen · m". */
  pos: string;
  /** English meaning. */
  en: string;
}

export type Question =
  | { type: 'rf'; text: string; answer: boolean; why?: string }
  | { type: 'mc'; text: string; options: string[]; answer: number; why?: string };

export interface Lesson {
  id: string;
  level: Level;
  unit: string;
  title: string;
  genre: string;
  minutes: number;
  paragraphs: string[];
  glossary: GlossaryItem[];
  questions: Question[];
}

/** telc B1 Lesen Teil 1: match headlines to short texts. */
export interface HeadlineSet {
  id: string;
  title: string;
  minutes: number;
  texts: string[];
  headlines: string[];
  /** For each text, the index of the correct headline. */
  answers: number[];
}

export type Tag = 'schwer' | 'gelernt';

export interface SavedWord {
  key: string;
  word: string;
  lemma?: string;
  pos?: string;
  en?: string;
  level: Level;
  lessonId: string;
  lessonTitle: string;
  sentence: string;
  tag: Tag;
  savedAt: number;
}
