import type { HeadlineSet, Lesson, Level } from '../types';
import a1 from './a1.json';
import a2 from './a2.json';
import b1 from './b1.json';
import teil1 from './exam-teil1.json';

// To add stories: append lesson objects to a1.json, a2.json or b1.json.
// Lessons with the same "unit" are grouped together, in file order.
export const LEVELS: Level[] = ['A1', 'A2', 'B1'];

export const LESSONS: Lesson[] = [...a1, ...a2, ...b1] as Lesson[];
export const HEADLINE_SETS: HeadlineSet[] = teil1 as HeadlineSet[];

export const LEVEL_INFO: Record<Level, { name: string; blurb: string }> = {
  A1: { name: 'Foundations', blurb: 'Short everyday texts, true/false questions' },
  A2: { name: 'Building up', blurb: 'Emails, notices, short articles' },
  B1: { name: 'Exam ready', blurb: 'telc B1 formats: Teil 1, 2 and 3' },
};

export function lessonsFor(level: Level): Lesson[] {
  return LESSONS.filter((l) => l.level === level);
}

export function getLesson(id: string | undefined): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

export function unitsFor(level: Level): { unit: string; lessons: Lesson[] }[] {
  const out: { unit: string; lessons: Lesson[] }[] = [];
  for (const l of lessonsFor(level)) {
    const u = out.find((x) => x.unit === l.unit);
    if (u) u.lessons.push(l);
    else out.push({ unit: l.unit, lessons: [l] });
  }
  return out;
}
