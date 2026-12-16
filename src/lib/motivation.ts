import type {
  CourseId,
  DailyProgress,
  DailyQuest,
  DailyQuestId,
  EngineerRank,
  InstrumentArtifact,
  UserState,
} from '@/types/luxlab';

export const EARLY_UNLOCK_SCENARIO_COST = 90;

export const ENGINEER_RANKS: ReadonlyArray<{
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  minXp: number;
}> = [
  { level: 1, title: 'Стажёр фотометрии', minXp: 0 },
  { level: 2, title: 'Лаборант-оптик', minXp: 200 },
  { level: 3, title: 'Инженер-светотехник', minXp: 550 },
  { level: 4, title: 'Ведущий светодизайнер', minXp: 1000 },
  { level: 5, title: 'Главный метролог света', minXp: 1700 },
] as const;

export const VALID_DAILY_QUEST_IDS: readonly DailyQuestId[] = [
  'q-solve-5',
  'q-combo-3',
  'q-finish-run',
] as const;

export function createEmptyDailyProgress(dateKey: string): DailyProgress {
  return {
    date: dateKey,
    solvedCount: 0,
    maxComboToday: 0,
    completedRuns: 0,
    claimedQuestIds: [],
  };
}

export function getDailyProgressForToday(
  state: Pick<UserState, 'dailyProgress'>,
  todayKey: string,
): DailyProgress {
  if (!state.dailyProgress || state.dailyProgress.date !== todayKey) {
    return createEmptyDailyProgress(todayKey);
  }
  return state.dailyProgress;
}

export function getComboMultiplier(combo: number): 1 | 1.5 | 2 {
  if (combo >= 5) return 2;
  if (combo >= 3) return 1.5;
  return 1;
}

export function getEngineerRank(xp: number): EngineerRank {
  const safeXp = Math.max(0, xp);
  let currentIdx = 0;
  for (let i = ENGINEER_RANKS.length - 1; i >= 0; i--) {
    if (safeXp >= ENGINEER_RANKS[i].minXp) {
      currentIdx = i;
      break;
    }
  }

  const current = ENGINEER_RANKS[currentIdx];
  const next = currentIdx + 1 < ENGINEER_RANKS.length ? ENGINEER_RANKS[currentIdx + 1] : null;
  const progressPct = next
    ? Math.min(
        100,
        Math.max(0, Math.round(((safeXp - current.minXp) / (next.minXp - current.minXp)) * 100)),
      )
    : 100;

  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextRankTitle: next ? next.title : null,
    nextMinXp: next ? next.minXp : null,
    progressPct,
  };
}

export function getDailyQuests(
  state: Pick<UserState, 'dailyProgress'>,
  todayKey: string,
): DailyQuest[] {
  const daily = getDailyProgressForToday(state, todayKey);
  const claimedSet = new Set<DailyQuestId>(daily.claimedQuestIds);

  const defs: Array<{
    id: DailyQuestId;
    title: string;
    description: string;
    rawCurrent: number;
    target: number;
    rewardXp: number;
    rewardLux: number;
  }> = [
    {
      id: 'q-solve-5',
      title: 'Калибровка смены',
      description: 'Решить 5 заданий за день',
      rawCurrent: daily.solvedCount,
      target: 5,
      rewardXp: 40,
      rewardLux: 35,
    },
    {
      id: 'q-combo-3',
      title: 'Точный расчёт',
      description: 'Серия 3 верных ответа подряд сегодня',
      rawCurrent: daily.maxComboToday,
      target: 3,
      rewardXp: 50,
      rewardLux: 45,
    },
    {
      id: 'q-finish-run',
      title: 'Полевой выезд',
      description: 'Завершить 1 микроурок или объект Reigns сегодня',
      rawCurrent: daily.completedRuns,
      target: 1,
      rewardXp: 70,
      rewardLux: 60,
    },
  ];

  return defs.map((def) => ({
    id: def.id,
    title: def.title,
    description: def.description,
    current: Math.min(def.target, def.rawCurrent),
    target: def.target,
    rewardXp: def.rewardXp,
    rewardLux: def.rewardLux,
    completed: def.rawCurrent >= def.target,
    claimed: claimedSet.has(def.id),
  }));
}

export function getInstrumentArtifacts(state: UserState): InstrumentArtifact[] {
  const uniqueAnsweredCount = new Set(state.answeredQuestionIds).size;
  const luxmeterUnlocked =
    state.completedLessonsCount >= 1 ||
    state.completedModules.length >= 1 ||
    uniqueAnsweredCount >= 5;
  const luxmeterProgress = luxmeterUnlocked ? 1 : 0;

  const interferometerUnlocked = state.streak >= 3 || state.xp >= 500;
  const interferometerProgress = interferometerUnlocked
    ? 3
    : Math.min(3, Math.max(state.streak, Math.floor((state.xp / 500) * 3)));

  return [
    {
      id: 'art-luxmeter',
      title: 'Люксметр Ю-116',
      code: 'INST-01',
      unitTag: 'E [лк]',
      conditionLabel: 'Завершить 1-й микроурок (или освоить 5 заданий)',
      technicalNote: 'Селеновый фотоэлемент с косинусной насадкой и корригирующим фильтром V(λ).',
      unlocked: luxmeterUnlocked,
      progressCurrent: luxmeterProgress,
      progressTarget: 1,
    },
    {
      id: 'art-ulbricht',
      title: 'Интегрирующая сфера Ульбрихта',
      code: 'INST-02',
      unitTag: 'Φ [лм]',
      conditionLabel: 'Набрать комбо-серию 5 верных ответов подряд',
      technicalNote: 'Фотометрический шар диффузного отражения ρ -> 1 для измерения полного потока Φ.',
      unlocked: state.maxCombo >= 5,
      progressCurrent: Math.min(5, state.maxCombo),
      progressTarget: 5,
    },
    {
      id: 'art-goniophotometer',
      title: 'Гониофотометр КСС',
      code: 'INST-03',
      unitTag: 'I(γ) [кд]',
      conditionLabel: 'Сдать 1-й объект в симуляторе Reigns',
      technicalNote: 'Двухосевой стенд снятия кривой силы света I(C, γ) в дальнем поле.',
      unlocked: state.completedScenarioIds.length >= 1,
      progressCurrent: Math.min(1, state.completedScenarioIds.length),
      progressTarget: 1,
    },
    {
      id: 'art-cie1931',
      title: 'Колориметр МКО 1931',
      code: 'INST-04',
      unitTag: 'x, y [XYZ]',
      conditionLabel: 'Освоить 25 уникальных заданий',
      technicalNote: 'Трёхканальный анализ координат цветности (x, y) и коррелированной CCT.',
      unlocked: uniqueAnsweredCount >= 25,
      progressCurrent: Math.min(25, uniqueAnsweredCount),
      progressTarget: 25,
    },
    {
      id: 'art-monochromator',
      title: 'Эталонный монохроматор',
      code: 'INST-05',
      unitTag: 'λ [нм]',
      conditionLabel: 'Пройти микроурок со 100% точностью без ошибок',
      technicalNote: 'Дифракционная решётка выделения узкой спектральной полосы Δλ.',
      unlocked: state.perfectLessons >= 1,
      progressCurrent: Math.min(1, state.perfectLessons),
      progressTarget: 1,
    },
    {
      id: 'art-interferometer',
      title: 'Лазерный интерферометр',
      code: 'INST-06',
      unitTag: 'Δφ [рад]',
      conditionLabel: 'Ударный режим 3+ дня или 500+ XP',
      technicalNote: 'Когерентный контроль оптической разности хода и волнового фронта.',
      unlocked: interferometerUnlocked,
      progressCurrent: interferometerProgress,
      progressTarget: 3,
    },
  ];
}

const QUESTION_PREFIX_RULES: ReadonlyArray<{
  regex: RegExp;
  courseId: CourseId;
}> = [
  { regex: /^F-(\d{2})\./, courseId: 'formulas' },
  { regex: /^(\d{2})\./, courseId: 'base' },
  { regex: /^M(\d{2})-/, courseId: 'part2' },
  { regex: /^III-(\d{2})-/, courseId: 'part3' },
  { regex: /^4-(\d{2})-/, courseId: 'part4' },
];

export function parseQuestionIdMeta(
  questionId: string,
): { courseId: CourseId; moduleNumber: number } | null {
  for (const rule of QUESTION_PREFIX_RULES) {
    const match = rule.regex.exec(questionId);
    if (match) {
      return {
        courseId: rule.courseId,
        moduleNumber: Number.parseInt(match[1], 10),
      };
    }
  }
  return null;
}

export function getModuleSolvedCount(
  answeredQuestionIds: readonly string[],
  courseId: CourseId,
  moduleNumber: number,
): number {
  if (answeredQuestionIds.length === 0) return 0;
  const uniqueIds = new Set(answeredQuestionIds);
  let count = 0;
  for (const qId of uniqueIds) {
    const meta = parseQuestionIdMeta(qId);
    if (meta && meta.courseId === courseId && meta.moduleNumber === moduleNumber) {
      count += 1;
    }
  }
  return count;
}

export function getCourseSolvedCount(
  answeredQuestionIds: readonly string[],
  courseId: CourseId,
): number {
  if (answeredQuestionIds.length === 0) return 0;
  const uniqueIds = new Set(answeredQuestionIds);
  let count = 0;
  for (const qId of uniqueIds) {
    const meta = parseQuestionIdMeta(qId);
    if (meta && meta.courseId === courseId) {
      count += 1;
    }
  }
  return count;
}
