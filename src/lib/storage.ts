import {
  createEmptyDailyProgress,
  EARLY_UNLOCK_SCENARIO_COST,
  getComboMultiplier,
  getDailyProgressForToday,
  getDailyQuests,
  getModuleSolvedCount,
  VALID_DAILY_QUEST_IDS,
} from '@/lib/motivation';
import type {
  CourseId,
  DailyProgress,
  DailyQuestId,
  LeagueId,
  LeagueInfo,
  ReignsScenario,
  UserState,
} from '@/types/luxlab';

export { EARLY_UNLOCK_SCENARIO_COST };

export const STORAGE_KEY = 'luxlab_state_v1';
export const STREAK_FREEZE_COST = 120;

export const LEAGUES: readonly LeagueInfo[] = [
  { id: 'tungsten', name: 'Вольфрамовая', minXp: 0, maxXp: 299, kelvinHint: '2700K' },
  { id: 'fluorescent', name: 'Люминесцентная', minXp: 300, maxXp: 799, kelvinHint: '4000K' },
  { id: 'led', name: 'Светодиодная', minXp: 800, maxXp: 1499, kelvinHint: '5000K' },
  { id: 'laser', name: 'Лазерная', minXp: 1500, maxXp: null, kelvinHint: '6500K' },
] as const;

export interface LeaderboardEntry {
  id: string;
  name: string;
  group: string;
  xp: number;
  streak: number;
  isCurrentUser: boolean;
  rank: number;
}

export interface HeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

const PEERS_BY_LEAGUE: Record<
  LeagueId,
  Array<{ id: string; name: string; group: string; xp: number; streak: number }>
> = {
  tungsten: [
    { id: 'bot-t1', name: 'Алина Кравцова', group: 'СТ-21', xp: 275, streak: 6 },
    { id: 'bot-t2', name: 'Даниил Романов', group: 'ОП-14', xp: 210, streak: 4 },
    { id: 'bot-t3', name: 'Софья Орлова', group: 'СТ-22', xp: 165, streak: 3 },
    { id: 'bot-t4', name: 'Марк Тимофеев', group: 'ФТ-11', xp: 95, streak: 2 },
    { id: 'bot-t5', name: 'Егор Власов', group: 'СТ-21', xp: 45, streak: 1 },
  ],
  fluorescent: [
    { id: 'bot-f1', name: 'Полина Громова', group: 'СТ-31', xp: 740, streak: 12 },
    { id: 'bot-f2', name: 'Артём Савельев', group: 'ОП-22', xp: 615, streak: 9 },
    { id: 'bot-f3', name: 'Варвара Ильина', group: 'СТ-32', xp: 520, streak: 7 },
    { id: 'bot-f4', name: 'Никита Козлов', group: 'ЭО-21', xp: 410, streak: 5 },
    { id: 'bot-f5', name: 'Тимур Захаров', group: 'СТ-31', xp: 335, streak: 4 },
  ],
  led: [
    { id: 'bot-l1', name: 'Кира Мельникова', group: 'СТ-41', xp: 1420, streak: 21 },
    { id: 'bot-l2', name: 'Илья Соколов', group: 'ОП-31', xp: 1260, streak: 18 },
    { id: 'bot-l3', name: 'Мария Волкова', group: 'СТ-42', xp: 1090, streak: 14 },
    { id: 'bot-l4', name: 'Глеб Чернов', group: 'ФТ-31', xp: 940, streak: 11 },
    { id: 'bot-l5', name: 'Дарья Никитина', group: 'СТ-41', xp: 830, streak: 9 },
  ],
  laser: [
    { id: 'bot-z1', name: 'Максим Лебедев', group: 'МАГ-11', xp: 2840, streak: 42 },
    { id: 'bot-z2', name: 'Вероника Белова', group: 'МАГ-12', xp: 2410, streak: 34 },
    { id: 'bot-z3', name: 'Роман Кузнецов', group: 'СТ-41', xp: 2050, streak: 28 },
    { id: 'bot-z4', name: 'Анна Морозова', group: 'ОП-41', xp: 1790, streak: 23 },
    { id: 'bot-z5', name: 'Степан Егоров', group: 'МАГ-11', xp: 1580, streak: 19 },
  ],
};

export function formatDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function diffDaysBetweenKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function createDefaultUserState(todayKey: string = formatDateKey()): UserState {
  return {
    version: 1,
    xp: 0,
    lux: 0,
    streak: 0,
    streakFreezes: 0,
    lastActiveDate: null,
    activityByDate: {},
    answeredQuestionIds: [],
    completedModules: [],
    completedScenarioIds: [],
    unlockedScenarioIds: [],
    mistakeIds: [],
    maxCombo: 0,
    perfectLessons: 0,
    completedLessonsCount: 0,
    dailyProgress: createEmptyDailyProgress(todayKey),
    demoMode: false,
    displayName: 'Инженер-светотехник',
  };
}

function sanitizeNonNegativeInt(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

function sanitizeActivityMap(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const clean: Record<string, number> = {};
  for (const [key, count] of Object.entries(value as Record<string, unknown>)) {
    if (typeof count === 'number' && Number.isFinite(count) && count >= 0) {
      clean[key] = Math.floor(count);
    }
  }
  return clean;
}

function sanitizeDailyProgress(value: unknown, fallbackDate: string): DailyProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return createEmptyDailyProgress(fallbackDate);
  }
  const obj = value as Record<string, unknown>;
  const date =
    typeof obj.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(obj.date)
      ? obj.date
      : fallbackDate;
  const rawClaimed = sanitizeStringArray(obj.claimedQuestIds);
  const claimedQuestIds = rawClaimed.filter((id): id is DailyQuestId =>
    (VALID_DAILY_QUEST_IDS as readonly string[]).includes(id),
  );

  return {
    date,
    solvedCount: sanitizeNonNegativeInt(obj.solvedCount, 0),
    maxComboToday: sanitizeNonNegativeInt(obj.maxComboToday, 0),
    completedRuns: sanitizeNonNegativeInt(obj.completedRuns, 0),
    claimedQuestIds,
  };
}

export function loadUserState(): UserState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createDefaultUserState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultUserState();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createDefaultUserState();
    }
    const data = parsed as Record<string, unknown>;
    const todayKey = formatDateKey();
    const defaults = createDefaultUserState(todayKey);

    return {
      version: 1,
      xp: sanitizeNonNegativeInt(data.xp, defaults.xp),
      lux: sanitizeNonNegativeInt(data.lux, defaults.lux),
      streak: sanitizeNonNegativeInt(data.streak, defaults.streak),
      streakFreezes: sanitizeNonNegativeInt(data.streakFreezes, defaults.streakFreezes),
      lastActiveDate:
        typeof data.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.lastActiveDate)
          ? data.lastActiveDate
          : null,
      activityByDate: sanitizeActivityMap(data.activityByDate),
      answeredQuestionIds: sanitizeStringArray(data.answeredQuestionIds),
      completedModules: sanitizeStringArray(data.completedModules),
      completedScenarioIds: sanitizeStringArray(data.completedScenarioIds),
      unlockedScenarioIds: sanitizeStringArray(data.unlockedScenarioIds),
      mistakeIds: sanitizeStringArray(data.mistakeIds),
      maxCombo: sanitizeNonNegativeInt(data.maxCombo, defaults.maxCombo),
      perfectLessons: sanitizeNonNegativeInt(data.perfectLessons, defaults.perfectLessons),
      completedLessonsCount: sanitizeNonNegativeInt(
        data.completedLessonsCount,
        defaults.completedLessonsCount,
      ),
      dailyProgress: sanitizeDailyProgress(data.dailyProgress, todayKey),
      demoMode: typeof data.demoMode === 'boolean' ? data.demoMode : defaults.demoMode,
      displayName:
        typeof data.displayName === 'string' && data.displayName.trim().length > 0
          ? data.displayName.trim().slice(0, 32)
          : defaults.displayName,
    };
  } catch {
    return createDefaultUserState();
  }
}

export function saveUserState(state: UserState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted modes
  }
}

export function resetUserState(): UserState {
  const fresh = createDefaultUserState();
  saveUserState(fresh);
  return fresh;
}

export function updateStreakForDate(
  state: Pick<UserState, 'streak' | 'streakFreezes' | 'lastActiveDate'>,
  todayKey: string,
): Pick<UserState, 'streak' | 'streakFreezes' | 'lastActiveDate'> {
  if (!state.lastActiveDate) {
    return {
      streak: 1,
      streakFreezes: state.streakFreezes,
      lastActiveDate: todayKey,
    };
  }

  const diff = diffDaysBetweenKeys(state.lastActiveDate, todayKey);
  if (diff <= 0) {
    return {
      streak: Math.max(1, state.streak),
      streakFreezes: state.streakFreezes,
      lastActiveDate: state.lastActiveDate,
    };
  }
  if (diff === 1) {
    return {
      streak: state.streak + 1,
      streakFreezes: state.streakFreezes,
      lastActiveDate: todayKey,
    };
  }
  if (diff === 2 && state.streakFreezes > 0) {
    return {
      streak: state.streak + 1,
      streakFreezes: state.streakFreezes - 1,
      lastActiveDate: todayKey,
    };
  }

  return {
    streak: 1,
    streakFreezes: state.streakFreezes,
    lastActiveDate: todayKey,
  };
}

export function recordQuestionOutcome(
  state: UserState,
  params: {
    questionId: string;
    isCorrect: boolean;
    comboAfterAnswer?: number;
    xpDelta?: number;
    luxDelta?: number;
    todayKey?: string;
  },
): UserState {
  const todayKey = params.todayKey ?? formatDateKey();
  const streakUpdate = updateStreakForDate(state, todayKey);
  const combo = params.isCorrect ? Math.max(1, Math.floor(params.comboAfterAnswer ?? 1)) : 0;
  const multiplier = params.isCorrect ? getComboMultiplier(combo) : 1;
  const xpGain = params.xpDelta ?? (params.isCorrect ? Math.round(15 * multiplier) : 2);
  const luxGain = params.luxDelta ?? (params.isCorrect ? Math.round(8 * multiplier) : 0);

  const nextAnswered =
    params.isCorrect && !state.answeredQuestionIds.includes(params.questionId)
      ? [...state.answeredQuestionIds, params.questionId]
      : state.answeredQuestionIds;

  let nextMistakes = state.mistakeIds;
  if (params.isCorrect) {
    nextMistakes = state.mistakeIds.filter((id) => id !== params.questionId);
  } else if (!state.mistakeIds.includes(params.questionId)) {
    nextMistakes = [...state.mistakeIds, params.questionId];
  }

  const baseDaily = getDailyProgressForToday(state, todayKey);
  const nextDaily: DailyProgress = {
    ...baseDaily,
    solvedCount: baseDaily.solvedCount + (params.isCorrect ? 1 : 0),
    maxComboToday: Math.max(baseDaily.maxComboToday, combo),
  };

  return {
    ...state,
    ...streakUpdate,
    xp: state.xp + xpGain,
    lux: state.lux + luxGain,
    activityByDate: {
      ...state.activityByDate,
      [todayKey]: (state.activityByDate[todayKey] ?? 0) + 1,
    },
    answeredQuestionIds: nextAnswered,
    mistakeIds: nextMistakes,
    maxCombo: Math.max(state.maxCombo, combo),
    dailyProgress: nextDaily,
  };
}

export function recordModuleCompleted(
  state: UserState,
  courseId: CourseId,
  moduleNumber: number,
): UserState {
  const key = `${courseId}:${moduleNumber}`;
  if (state.completedModules.includes(key)) {
    return state;
  }
  return {
    ...state,
    completedModules: [...state.completedModules, key],
  };
}

export function recordLessonCompleted(
  state: UserState,
  params: {
    courseId?: CourseId;
    moduleNumber?: number;
    moduleQuestionCount?: number;
    isStageDrill?: boolean;
    isPerfect: boolean;
    todayKey?: string;
  },
): UserState {
  const todayKey = params.todayKey ?? formatDateKey();
  const baseDaily = getDailyProgressForToday(state, todayKey);

  let nextCompletedModules = state.completedModules;
  if (params.courseId !== undefined && params.moduleNumber !== undefined) {
    const modKey = `${params.courseId}:${params.moduleNumber}`;
    if (!nextCompletedModules.includes(modKey)) {
      const solvedInModule = getModuleSolvedCount(
        state.answeredQuestionIds,
        params.courseId,
        params.moduleNumber,
      );
      const isFullySolved =
        params.moduleQuestionCount !== undefined &&
        params.moduleQuestionCount > 0 &&
        solvedInModule >= params.moduleQuestionCount;
      const isFullLessonRun = !params.isStageDrill;

      if (isFullySolved || isFullLessonRun) {
        nextCompletedModules = [...nextCompletedModules, modKey];
      }
    }
  }

  return {
    ...state,
    completedModules: nextCompletedModules,
    completedLessonsCount: state.completedLessonsCount + 1,
    perfectLessons: state.perfectLessons + (params.isPerfect ? 1 : 0),
    dailyProgress: {
      ...baseDaily,
      completedRuns: baseDaily.completedRuns + 1,
    },
  };
}

export function recordScenarioWon(
  state: UserState,
  scenario: Pick<ReignsScenario, 'id' | 'rewardXp' | 'rewardLux'>,
  todayKey: string = formatDateKey(),
): UserState {
  const streakUpdate = updateStreakForDate(state, todayKey);
  const firstWin = !state.completedScenarioIds.includes(scenario.id);
  const xpGain = firstWin ? scenario.rewardXp : Math.round(scenario.rewardXp * 0.4);
  const luxGain = firstWin ? scenario.rewardLux : Math.round(scenario.rewardLux * 0.4);
  const baseDaily = getDailyProgressForToday(state, todayKey);

  return {
    ...state,
    ...streakUpdate,
    xp: state.xp + xpGain,
    lux: state.lux + luxGain,
    activityByDate: {
      ...state.activityByDate,
      [todayKey]: (state.activityByDate[todayKey] ?? 0) + 3,
    },
    completedScenarioIds: firstWin
      ? [...state.completedScenarioIds, scenario.id]
      : state.completedScenarioIds,
    dailyProgress: {
      ...baseDaily,
      completedRuns: baseDaily.completedRuns + 1,
    },
  };
}

export function claimDailyQuest(
  state: UserState,
  questId: DailyQuestId,
  todayKey: string = formatDateKey(),
): { ok: boolean; state: UserState; error?: string } {
  const quests = getDailyQuests(state, todayKey);
  const quest = quests.find((q) => q.id === questId);
  if (!quest) {
    return { ok: false, state, error: 'Контракт не найден.' };
  }
  if (!quest.completed) {
    return { ok: false, state, error: 'Условие контракта ещё не выполнено.' };
  }
  if (quest.claimed) {
    return { ok: false, state, error: 'Награда за контракт уже получена.' };
  }

  const baseDaily = getDailyProgressForToday(state, todayKey);
  return {
    ok: true,
    state: {
      ...state,
      xp: state.xp + quest.rewardXp,
      lux: state.lux + quest.rewardLux,
      dailyProgress: {
        ...baseDaily,
        claimedQuestIds: [...baseDaily.claimedQuestIds, questId],
      },
    },
  };
}

export function unlockScenarioWithLux(
  state: UserState,
  scenarioId: string,
  cost: number = EARLY_UNLOCK_SCENARIO_COST,
): { ok: boolean; state: UserState; error?: string } {
  if (state.unlockedScenarioIds.includes(scenarioId)) {
    return { ok: true, state };
  }
  if (state.lux < cost) {
    return {
      ok: false,
      state,
      error: `Недостаточно Люксов (нужно ${cost}).`,
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      lux: state.lux - cost,
      unlockedScenarioIds: [...state.unlockedScenarioIds, scenarioId],
    },
  };
}

export function buyStreakFreeze(
  state: UserState,
): { ok: boolean; state: UserState; error?: string } {
  if (state.lux < STREAK_FREEZE_COST) {
    return {
      ok: false,
      state,
      error: `Недостаточно Люксов (нужно ${STREAK_FREEZE_COST}).`,
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      lux: state.lux - STREAK_FREEZE_COST,
      streakFreezes: state.streakFreezes + 1,
    },
  };
}

export function setDemoMode(state: UserState, enabled: boolean): UserState {
  return { ...state, demoMode: enabled };
}

export function setDisplayName(state: UserState, name: string): UserState {
  const clean = name.trim().slice(0, 32);
  if (clean.length === 0) return state;
  return { ...state, displayName: clean };
}

export function getLeagueForXp(xp: number): LeagueInfo {
  for (let i = LEAGUES.length - 1; i >= 0; i--) {
    if (xp >= LEAGUES[i].minXp) {
      return LEAGUES[i];
    }
  }
  return LEAGUES[0];
}

export function getNextLeague(xp: number): LeagueInfo | null {
  const current = getLeagueForXp(xp);
  const idx = LEAGUES.findIndex((l) => l.id === current.id);
  return idx >= 0 && idx + 1 < LEAGUES.length ? LEAGUES[idx + 1] : null;
}

export function getHeatmapDays(
  activityByDate: Record<string, number>,
  weeks = 12,
  endDate: Date = new Date(),
): HeatmapDay[] {
  const totalDays = weeks * 7;
  const days: HeatmapDay[] = [];
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

  for (let offset = totalDays - 1; offset >= 0; offset--) {
    const d = new Date(end);
    d.setDate(end.getDate() - offset);
    const key = formatDateKey(d);
    const count = activityByDate[key] ?? 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (count >= 10) level = 4;
    else if (count >= 6) level = 3;
    else if (count >= 3) level = 2;
    else if (count >= 1) level = 1;
    days.push({ date: key, count, level });
  }

  return days;
}

export function getLeaderboardForLeague(
  leagueId: LeagueId,
  userXp: number,
  userName: string,
  userStreak = 0,
): LeaderboardEntry[] {
  const userLeague = getLeagueForXp(userXp);
  const entries = PEERS_BY_LEAGUE[leagueId].map((peer) => ({
    ...peer,
    isCurrentUser: false,
  }));

  if (userLeague.id === leagueId) {
    entries.push({
      id: 'current-user',
      name: userName,
      group: 'ВЫ',
      xp: userXp,
      streak: userStreak,
      isCurrentUser: true,
    });
  }

  entries.sort((a, b) => b.xp - a.xp);
  return entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}
