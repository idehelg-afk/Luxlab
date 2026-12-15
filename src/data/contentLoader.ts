import coursesRaw from '@content/json/courses.json';
import reignsRaw from '@content/json/reigns_scenarios.json';
import type { Course, CourseId, LuxQuestion, ReignsScenario, TrainingStage } from '@/types/luxlab';

export const COURSES: Course[] = coursesRaw as Course[];
export const REIGNS_SCENARIOS: ReignsScenario[] = reignsRaw as ReignsScenario[];

let questionsPromise: Promise<LuxQuestion[]> | null = null;

/**
 * Lazy-loads the 1,091-question bank in a separate Vite chunk and caches the promise.
 */
export function loadQuestions(): Promise<LuxQuestion[]> {
  if (!questionsPromise) {
    questionsPromise = import('@content/json/questions.json').then(
      (mod) => mod.default as LuxQuestion[],
    );
  }
  return questionsPromise;
}

export async function loadQuestionsForModule(
  courseId: CourseId,
  moduleNumber: number,
  stage?: TrainingStage,
): Promise<LuxQuestion[]> {
  const all = await loadQuestions();
  return all.filter(
    (q) =>
      q.courseId === courseId &&
      q.moduleNumber === moduleNumber &&
      (stage ? q.stage === stage : true),
  );
}

export async function loadQuestionsByIds(ids: string[]): Promise<LuxQuestion[]> {
  if (ids.length === 0) return [];
  const idSet = new Set(ids);
  const all = await loadQuestions();
  const byId = new Map<string, LuxQuestion>();
  for (const q of all) {
    if (idSet.has(q.id)) {
      byId.set(q.id, q);
    }
  }
  return ids.map((id) => byId.get(id)).filter((q): q is LuxQuestion => Boolean(q));
}

export function getCourseById(courseId: CourseId): Course | undefined {
  return COURSES.find((c) => c.id === courseId);
}
