import type { Concept, Lesson, LessonSummary } from './models';
import { findLessonById, listConcepts, listLessons } from './repository';

export function getLessonSummaries(): LessonSummary[] {
  return listLessons().map(({ id, level, title, goal }) => ({ id, level, title, goal }));
}

export function getLesson(id: string): Lesson {
  const lesson = findLessonById(id);

  if (!lesson) {
    throw new Error('Lesson was not found.');
  }

  return lesson;
}

export function getConcepts(): Concept[] {
  return listConcepts();
}
