import type { LuxQuestion } from '@/types/luxlab';

export const LESSON_MIN_SIZE = 5;
export const LESSON_MAX_SIZE = 8;
export const DEFAULT_LESSON_SIZE = 7;

export interface PreparedQuestion {
  question: LuxQuestion;
  displayOptions: string[];
  leftItems: string[];
  rightItems: string[];
}

export interface LessonQueueItem {
  key: string;
  question: LuxQuestion;
  prepared: PreparedQuestion;
  isRetry: boolean;
  retryCount: number;
}

export interface LessonSessionState {
  queue: LessonQueueItem[];
  currentIndex: number;
  initialCount: number;
  correctFirstTryIds: string[];
  missedIds: string[];
  correctFirstTryCount: number;
  awaitingNext: boolean;
  lastAnswerCorrect: boolean | null;
  isComplete: boolean;
}

export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Splits a pool of module/stage questions into balanced micro-lessons of 5-8 questions.
 */
export function splitIntoLessons(
  questions: readonly LuxQuestion[],
  preferredSize: number = DEFAULT_LESSON_SIZE,
): LuxQuestion[][] {
  if (questions.length === 0) return [];
  if (questions.length <= LESSON_MAX_SIZE) {
    return [[...questions]];
  }

  const clampedPref = Math.max(LESSON_MIN_SIZE, Math.min(LESSON_MAX_SIZE, preferredSize));
  const lessonCount = Math.max(1, Math.round(questions.length / clampedPref));
  const baseSize = Math.floor(questions.length / lessonCount);
  const remainder = questions.length % lessonCount;

  const chunks: LuxQuestion[][] = [];
  let cursor = 0;
  for (let i = 0; i < lessonCount; i++) {
    const size = baseSize + (i < remainder ? 1 : 0);
    chunks.push(questions.slice(cursor, cursor + size));
    cursor += size;
  }
  return chunks;
}

export function prepareQuestionForDisplay(
  question: LuxQuestion,
  rng: () => number = Math.random,
): PreparedQuestion {
  if (question.type === 'matching') {
    const opts = question.options ?? [];
    const leftItems = opts
      .filter((o) => o.startsWith('L::'))
      .map((o) => o.slice(3));
    const rightRaw = opts
      .filter((o) => o.startsWith('R::'))
      .map((o) => o.slice(3));
    const rightItems = shuffleArray(rightRaw, rng);
    return {
      question,
      displayOptions: [],
      leftItems,
      rightItems,
    };
  }

  if (question.type === 'true_false') {
    const opts = question.options && question.options.length > 0
      ? [...question.options]
      : ['Верно', 'Неверно'];
    return {
      question,
      displayOptions: opts,
      leftItems: [],
      rightItems: [],
    };
  }

  if (question.type === 'ordering') {
    const source = question.options ?? (Array.isArray(question.correctAnswer) ? question.correctAnswer : []);
    let shuffled = shuffleArray(source, rng);
    // Avoid giving the already-sorted answer on first render if possible
    if (
      Array.isArray(question.correctAnswer) &&
      shuffled.length > 1 &&
      shuffled.every((v, idx) => v === question.correctAnswer[idx])
    ) {
      shuffled = [...shuffled.slice(1), shuffled[0]];
    }
    return {
      question,
      displayOptions: shuffled,
      leftItems: [],
      rightItems: [],
    };
  }

  const displayOptions = question.options && question.options.length > 0
    ? shuffleArray(question.options, rng)
    : [];

  return {
    question,
    displayOptions,
    leftItems: [],
    rightItems: [],
  };
}

export function createLessonSession(
  questions: readonly LuxQuestion[],
  rng: () => number = Math.random,
): LessonSessionState {
  const queue: LessonQueueItem[] = questions.map((question, idx) => ({
    key: `${question.id}::0::${idx}`,
    question,
    prepared: prepareQuestionForDisplay(question, rng),
    isRetry: false,
    retryCount: 0,
  }));

  return {
    queue,
    currentIndex: 0,
    initialCount: questions.length,
    correctFirstTryIds: [],
    missedIds: [],
    correctFirstTryCount: 0,
    awaitingNext: false,
    lastAnswerCorrect: null,
    isComplete: queue.length === 0,
  };
}

export function submitLessonAnswer(
  session: LessonSessionState,
  isCorrect: boolean,
  rng: () => number = Math.random,
): LessonSessionState {
  if (session.isComplete || session.awaitingNext) {
    return session;
  }

  const currentItem = session.queue[session.currentIndex];
  if (!currentItem) {
    return { ...session, isComplete: true };
  }

  const qId = currentItem.question.id;
  const alreadyMissed = session.missedIds.includes(qId);
  const alreadyCorrectFirstTry = session.correctFirstTryIds.includes(qId);

  const nextCorrectFirstTryIds =
    isCorrect && !currentItem.isRetry && !alreadyMissed && !alreadyCorrectFirstTry
      ? [...session.correctFirstTryIds, qId]
      : session.correctFirstTryIds;

  const nextMissedIds =
    !isCorrect && !alreadyMissed
      ? [...session.missedIds, qId]
      : session.missedIds;

  let nextQueue = session.queue;
  if (!isCorrect) {
    // Re-insert 2-3 steps ahead (or at the end if fewer steps remain)
    const offset = rng() < 0.5 ? 2 : 3;
    const insertAt = Math.min(session.queue.length, session.currentIndex + 1 + offset);
    const retryItem: LessonQueueItem = {
      key: `${qId}::retry-${currentItem.retryCount + 1}::${session.queue.length}`,
      question: currentItem.question,
      prepared: prepareQuestionForDisplay(currentItem.question, rng),
      isRetry: true,
      retryCount: currentItem.retryCount + 1,
    };
    nextQueue = [
      ...session.queue.slice(0, insertAt),
      retryItem,
      ...session.queue.slice(insertAt),
    ];
  }

  return {
    ...session,
    queue: nextQueue,
    correctFirstTryIds: nextCorrectFirstTryIds,
    missedIds: nextMissedIds,
    correctFirstTryCount: nextCorrectFirstTryIds.length,
    awaitingNext: true,
    lastAnswerCorrect: isCorrect,
  };
}

export function advanceLesson(session: LessonSessionState): LessonSessionState {
  if (session.isComplete) return session;
  const nextIndex = session.currentIndex + 1;
  if (nextIndex >= session.queue.length) {
    return {
      ...session,
      currentIndex: nextIndex,
      awaitingNext: false,
      lastAnswerCorrect: null,
      isComplete: true,
    };
  }
  return {
    ...session,
    currentIndex: nextIndex,
    awaitingNext: false,
    lastAnswerCorrect: null,
  };
}
