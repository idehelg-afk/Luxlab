import { describe, expect, it } from 'vitest';
import {
  advanceLesson,
  createLessonSession,
  prepareQuestionForDisplay,
  splitIntoLessons,
  submitLessonAnswer,
} from '@/lib/lessonEngine';
import type { LuxQuestion } from '@/types/luxlab';

function makeQuestion(idx: number, overrides: Partial<LuxQuestion> = {}): LuxQuestion {
  return {
    id: `q-${idx}`,
    courseId: 'base',
    moduleNumber: 1,
    moduleTitle: 'Модуль 1',
    stage: 'theory',
    difficulty: 1,
    type: 'single_choice',
    prompt: `Вопрос ${idx}`,
    options: ['A', 'B', 'C', 'D'],
    correctAnswer: 'A',
    explanation: 'Пояснение',
    sourceSlide: 'Сл. 1',
    ...overrides,
  };
}

describe('lessonEngine', () => {
  it('splits question pools into lessons of 5-8 items', () => {
    const pool18 = Array.from({ length: 18 }, (_, i) => makeQuestion(i + 1));
    const lessons18 = splitIntoLessons(pool18);
    expect(lessons18.length).toBe(3);
    for (const lesson of lessons18) {
      expect(lesson.length).toBeGreaterThanOrEqual(5);
      expect(lesson.length).toBeLessThanOrEqual(8);
    }
    expect(lessons18.flat().length).toBe(18);

    const pool8 = Array.from({ length: 8 }, (_, i) => makeQuestion(i + 1));
    const lessons8 = splitIntoLessons(pool8);
    expect(lessons8).toHaveLength(1);
    expect(lessons8[0]).toHaveLength(8);
  });

  it('prepares matching questions by keeping left column order and shuffling right column separately', () => {
    const matchQ = makeQuestion(1, {
      type: 'matching',
      options: ['L::A', 'L::B', 'L::C', 'R::1', 'R::2', 'R::3'],
      correctAnswer: ['A => 1', 'B => 2', 'C => 3'],
    });
    // Deterministic rng that reverses order
    const prepared = prepareQuestionForDisplay(matchQ, () => 0.1);
    expect(prepared.leftItems).toEqual(['A', 'B', 'C']);
    expect(prepared.rightItems).toHaveLength(3);
    expect([...prepared.rightItems].sort()).toEqual(['1', '2', '3']);
  });

  it('re-inserts a missed question 2-3 steps ahead inside the active lesson session', () => {
    const questions = Array.from({ length: 6 }, (_, i) => makeQuestion(i + 1));
    let session = createLessonSession(questions, () => 0.5);
    expect(session.queue).toHaveLength(6);

    // Miss question 1 (index 0)
    session = submitLessonAnswer(session, false, () => 0.0); // offset = 2
    expect(session.queue).toHaveLength(7);
    expect(session.queue[3].question.id).toBe('q-1');
    expect(session.queue[3].isRetry).toBe(true);
    expect(session.missedIds).toContain('q-1');

    // Advance and answer correctly until finish
    session = advanceLesson(session);
    expect(session.currentIndex).toBe(1);

    while (!session.isComplete) {
      session = submitLessonAnswer(session, true);
      session = advanceLesson(session);
    }
    expect(session.isComplete).toBe(true);
    expect(session.correctFirstTryCount).toBe(5);
  });
});
