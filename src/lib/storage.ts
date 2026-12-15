import type {
  CourseId,
  KelvinMode,
  LeagueId,
  LeagueInfo,
  ReignsScenario,
  UserState,
} from '@/types/luxlab';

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

export function createDefaultUserState(): UserState {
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
    mistakeIds: [],
    kelvinMode: '2700',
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
    const defaults = createDefaultUserState();
    const kelvinMode: KelvinMode =
      data.kelvinMode === '2700' || data.kelvinMode === '4000' || data.kelvinMode === '6500'
        ? data.kelvinMode
        : defaults.kelvinMode;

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
      mistakeIds: sanitizeStringArray(data.mistakeIds),
      kelvinMode,
      demoMode: typeof data.demoMode === 'boolean' ? data.demoMode : defaults.demoMode,
      displayName:
        typeof data.displayName === 'string' && data.displayName.trim().length > 0
          ? data.displayName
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
    xpDelta?: number;
    luxDelta?: number;
    todayKey?: string;
  },
): UserState {
  const todayKey = params.todayKey ?? formatDateKey();
  const streakUpdate = updateStreakForDate(state, todayKey);
  const xpGain = params.xpDelta ?? (params.isCorrect ? 15 : 2);
  const luxGain = params.luxDelta ?? (params.isCorrect ? 8 : 0);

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

export function recordScenarioWon(
  state: UserState,
  scenario: Pick<ReignsScenario, 'id' | 'rewardXp' | 'rewardLux'>,
  todayKey: string = formatDateKey(),
): UserState {
  const streakUpdate = updateStreakForDate(state, todayKey);
  const firstWin = !state.completedScenarioIds.includes(scenario.id);
  const xpGain = firstWin ? scenario.rewardXp : Math.round(scenario.rewardXp * 0.4);
  const luxGain = firstWin ? scenario.rewardLux : Math.round(scenario.rewardLux * 0.4);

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

export function setKelvinMode(state: UserState, mode: KelvinMode): UserState {
  return { ...state, kelvinMode: mode };
}

export function setDemoMode(state: UserState, enabled: boolean): UserState {
  return { ...state, demoMode: enabled };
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
