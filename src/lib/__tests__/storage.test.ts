import { beforeEach, describe, expect, it } from 'vitest';
import {
  buyStreakFreeze,
  claimDailyQuest,
  clearActiveSessionState,
  createDefaultUserState,
  createRegisteredUserState,
  EARLY_UNLOCK_SCENARIO_COST,
  getHeatmapDays,
  getLeaderboardForLeague,
  getLeagueForXp,
  loadUserState,
  recordLessonCompleted,
  recordQuestionOutcome,
  recordScenarioWon,
  saveUserState,
  setDemoMode,
  setDisplayName,
  STORAGE_KEY,
  STREAK_FREEZE_COST,
  unlockScenarioWithLux,
} from '@/lib/storage';
import type { PlayerRecord, ReignsScenario } from '@/types/luxlab';

describe('storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists and loads versioned state in localStorage while migrating legacy v1 saves', () => {
    // Simulate legacy v1 JSON with kelvinMode and missing v2 fields
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        xp: 340,
        lux: 115,
        streak: 4,
        streakFreezes: 1,
        lastActiveDate: '2026-04-10',
        activityByDate: { '2026-04-10': 7 },
        answeredQuestionIds: ['01.01', '01.02'],
        completedModules: ['base:1'],
        completedScenarioIds: ['sc-01-photometry'],
        mistakeIds: ['02.01'],
        kelvinMode: '6500',
        demoMode: true,
        displayName: 'Алексей',
      }),
    );

    const loaded = loadUserState();
    expect(loaded.xp).toBe(340);
    expect(loaded.lux).toBe(115);
    expect(loaded.streak).toBe(4);
    expect(loaded.answeredQuestionIds).toEqual(['01.01', '01.02']);
    expect(loaded.completedModules).toEqual(['base:1']);
    expect(loaded.completedScenarioIds).toEqual(['sc-01-photometry']);
    expect(loaded.mistakeIds).toEqual(['02.01']);
    expect(loaded.demoMode).toBe(true);
    expect(loaded.displayName).toBe('Алексей');
    expect(loaded.isRegistered).toBe(true);
    expect(loaded.playerId).toBeDefined();
    expect(loaded.unlockedScenarioIds).toEqual([]);
    expect(loaded.maxCombo).toBe(0);
    expect(loaded.perfectLessons).toBe(0);
    expect(loaded.completedLessonsCount).toBe(0);
    expect('kelvinMode' in loaded).toBe(false);

    const updated = setDemoMode(setDisplayName(loaded, '  Инженер Оптик  '), false);
    saveUserState(updated);
    const reloaded = loadUserState();
    expect(reloaded.displayName).toBe('Инженер Оптик');
    expect(reloaded.demoMode).toBe(false);
  });

  it('awards XP/Lux with combo multipliers, tracks streak, and consumes streak freeze', () => {
    let state = createDefaultUserState('2026-04-01');
    state = recordQuestionOutcome(state, {
      questionId: '01.01',
      isCorrect: true,
      xpDelta: 20,
      luxDelta: 150,
      todayKey: '2026-04-01',
    });
    expect(state.xp).toBe(20);
    expect(state.lux).toBe(150);
    expect(state.streak).toBe(1);
    expect(state.activityByDate['2026-04-01']).toBe(1);

    // Combo x1.5 on 3rd consecutive correct answer: round(15*1.5)=23 XP, round(8*1.5)=12 Lux
    state = recordQuestionOutcome(state, {
      questionId: '01.03',
      isCorrect: true,
      comboAfterAnswer: 3,
      todayKey: '2026-04-01',
    });
    expect(state.xp).toBe(20 + 23);
    expect(state.lux).toBe(150 + 12);
    expect(state.maxCombo).toBe(3);
    expect(state.dailyProgress.maxComboToday).toBe(3);
    expect(state.dailyProgress.solvedCount).toBe(2);

    // Combo x2.0 on 5th consecutive correct answer: 30 XP, 16 Lux
    state = recordQuestionOutcome(state, {
      questionId: '01.04',
      isCorrect: true,
      comboAfterAnswer: 5,
      todayKey: '2026-04-01',
    });
    expect(state.xp).toBe(43 + 30);
    expect(state.lux).toBe(162 + 16);
    expect(state.maxCombo).toBe(5);

    // Buy streak freeze (120 Lux)
    const purchase = buyStreakFreeze(state);
    expect(purchase.ok).toBe(true);
    state = purchase.state;
    expect(state.lux).toBe(178 - STREAK_FREEZE_COST);
    expect(state.streakFreezes).toBe(1);

    // Consecutive day increments streak
    state = recordQuestionOutcome(state, {
      questionId: '01.02',
      isCorrect: false,
      todayKey: '2026-04-02',
    });
    expect(state.streak).toBe(2);
    expect(state.mistakeIds).toContain('01.02');

    // Skip 2026-04-03, return on 2026-04-04 -> consumes 1 freeze and preserves streak
    state = recordQuestionOutcome(state, {
      questionId: '01.02',
      isCorrect: true,
      todayKey: '2026-04-04',
    });
    expect(state.streakFreezes).toBe(0);
    expect(state.streak).toBe(3);
    expect(state.mistakeIds).not.toContain('01.02');
  });

  it('tracks completed lessons, perfect runs, daily quest claims, and early scenario unlock with Lux', () => {
    let state = createDefaultUserState('2026-04-12');
    for (let i = 1; i <= 5; i++) {
      state = recordQuestionOutcome(state, {
        questionId: `01.0${i}`,
        isCorrect: true,
        comboAfterAnswer: i,
        todayKey: '2026-04-12',
      });
    }

    state = recordLessonCompleted(state, {
      courseId: 'base',
      moduleNumber: 1,
      isPerfect: true,
      todayKey: '2026-04-12',
    });

    expect(state.completedLessonsCount).toBe(1);
    expect(state.perfectLessons).toBe(1);
    expect(state.completedModules).toContain('base:1');
    expect(state.dailyProgress.completedRuns).toBe(1);

    // Claim q-solve-5 (+40 XP, +35 Lux) and q-finish-run (+70 XP, +60 Lux)
    const xpBeforeClaim = state.xp;
    const luxBeforeClaim = state.lux;
    const claim1 = claimDailyQuest(state, 'q-solve-5', '2026-04-12');
    expect(claim1.ok).toBe(true);
    state = claim1.state;
    expect(state.xp).toBe(xpBeforeClaim + 40);
    expect(state.lux).toBe(luxBeforeClaim + 35);

    // Duplicate claim rejected
    expect(claimDailyQuest(state, 'q-solve-5', '2026-04-12').ok).toBe(false);

    const claim2 = claimDailyQuest(state, 'q-finish-run', '2026-04-12');
    expect(claim2.ok).toBe(true);
    state = claim2.state;

    // Early unlock scenario for 90 Lux
    const luxBeforeUnlock = state.lux;
    expect(luxBeforeUnlock).toBeGreaterThanOrEqual(EARLY_UNLOCK_SCENARIO_COST);
    const unlockRes = unlockScenarioWithLux(state, 'sc-03-vision-norms');
    expect(unlockRes.ok).toBe(true);
    state = unlockRes.state;
    expect(state.lux).toBe(luxBeforeUnlock - EARLY_UNLOCK_SCENARIO_COST);
    expect(state.unlockedScenarioIds).toContain('sc-03-vision-norms');
  });

  it('computes leagues, real-player leaderboard ranking without bots, scenario rewards, and 12-week heatmap', () => {
    expect(getLeagueForXp(0).name).toBe('Вольфрамовая');
    expect(getLeagueForXp(350).name).toBe('Люминесцентная');
    expect(getLeagueForXp(900).name).toBe('Светодиодная');
    expect(getLeagueForXp(1600).name).toBe('Лазерная');

    const realPlayers: PlayerRecord[] = [
      {
        id: 'p-1',
        name: 'Анна Светлова',
        nameKey: 'анна светлова',
        xp: 220,
        lux: 80,
        streak: 4,
        completedModulesCount: 2,
        completedScenariosCount: 0,
        updatedAt: '2026-04-10T10:00:00.000Z',
      },
      {
        id: 'p-2',
        name: 'Дмитрий Фотон',
        nameKey: 'дмитрий фотон',
        xp: 90,
        lux: 30,
        streak: 2,
        completedModulesCount: 1,
        completedScenariosCount: 0,
        updatedAt: '2026-04-10T11:00:00.000Z',
      },
    ];

    const board = getLeaderboardForLeague(realPlayers, 'tungsten', {
      playerId: 'p-3',
      name: 'Студент',
      xp: 145,
      streak: 3,
    });
    expect(board).toHaveLength(3);
    expect(board.map((e) => e.name)).toEqual(['Анна Светлова', 'Студент', 'Дмитрий Фотон']);
    const me = board.find((e) => e.isCurrentUser);
    expect(me).toBeDefined();
    expect(me?.rank).toBe(2);
    expect(me?.xp).toBe(145);

    // Empty league contains zero bots
    expect(getLeaderboardForLeague(realPlayers, 'laser')).toEqual([]);

    // Registered user state restores snapshot safely and clearActiveSessionState logs out
    const registered = createRegisteredUserState({
      ...realPlayers[0],
      stateSnapshot: {
        ...createDefaultUserState('2026-04-10'),
        xp: 180,
        completedModules: ['base:1', 'base:2'],
      },
    });
    expect(registered.isRegistered).toBe(true);
    expect(registered.playerId).toBe('p-1');
    expect(registered.displayName).toBe('Анна Светлова');
    expect(registered.xp).toBe(220);
    expect(registered.completedModules).toEqual(['base:1', 'base:2']);

    const cleared = clearActiveSessionState();
    expect(cleared.isRegistered).toBe(false);
    expect(cleared.playerId).toBeUndefined();

    const days = getHeatmapDays({ '2026-04-10': 5 }, 12, new Date('2026-04-10T12:00:00Z'));
    expect(days).toHaveLength(84);
    expect(days[days.length - 1].count).toBe(5);
    expect(days[days.length - 1].level).toBeGreaterThan(0);

    const mockScenario = {
      id: 'sc-01-photometry',
      rewardXp: 120,
      rewardLux: 60,
    } as ReignsScenario;
    const afterWin = recordScenarioWon(createDefaultUserState('2026-04-10'), mockScenario, '2026-04-10');
    expect(afterWin.xp).toBe(120);
    expect(afterWin.lux).toBe(60);
    expect(afterWin.completedScenarioIds).toContain('sc-01-photometry');
    expect(afterWin.dailyProgress.completedRuns).toBe(1);
  });

  it('sanitizes corrupted or mistyped localStorage payloads safely', () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(['unexpected', 'array']));
    expect(loadUserState()).toEqual(createDefaultUserState());

    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        xp: null,
        lux: 'bad',
        streak: -5,
        streakFreezes: Number.NaN,
        activityByDate: ['not-a-map'],
        demoMode: 'yes',
        displayName: 123,
        mistakeIds: ['01.01', 42],
        unlockedScenarioIds: ['sc-02-colorimetry', 99],
        maxCombo: -3,
        perfectLessons: 'none',
        dailyProgress: 'corrupted',
      }),
    );
    const sanitized = loadUserState();
    expect(sanitized.xp).toBe(0);
    expect(sanitized.lux).toBe(0);
    expect(sanitized.streak).toBe(0);
    expect(sanitized.streakFreezes).toBe(0);
    expect(sanitized.activityByDate).toEqual({});
    expect(sanitized.demoMode).toBe(false);
    expect(sanitized.displayName).toBe('Инженер-светотехник');
    expect(sanitized.isRegistered).toBe(false);
    expect(sanitized.playerId).toBeUndefined();
    expect(sanitized.mistakeIds).toEqual(['01.01']);
    expect(sanitized.unlockedScenarioIds).toEqual(['sc-02-colorimetry']);
    expect(sanitized.maxCombo).toBe(0);
    expect(sanitized.perfectLessons).toBe(0);
    expect(sanitized.dailyProgress.solvedCount).toBe(0);
  });
});
