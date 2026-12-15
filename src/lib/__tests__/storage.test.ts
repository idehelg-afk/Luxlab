import { beforeEach, describe, expect, it } from 'vitest';
import {
  buyStreakFreeze,
  createDefaultUserState,
  getHeatmapDays,
  getLeaderboardForLeague,
  getLeagueForXp,
  loadUserState,
  recordQuestionOutcome,
  recordScenarioWon,
  saveUserState,
  setDemoMode,
  setKelvinMode,
  STORAGE_KEY,
  STREAK_FREEZE_COST,
} from '@/lib/storage';
import type { ReignsScenario } from '@/types/luxlab';

describe('storage', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('persists and loads versioned state in localStorage', () => {
    let state = createDefaultUserState();
    state = setKelvinMode(state, '6500');
    state = setDemoMode(state, true);
    saveUserState(state);

    expect(window.localStorage.getItem(STORAGE_KEY)).toBeTruthy();
    const loaded = loadUserState();
    expect(loaded.kelvinMode).toBe('6500');
    expect(loaded.demoMode).toBe(true);
  });

  it('awards XP/Lux, tracks streak and consumes streak freeze when 1 day is missed', () => {
    let state = createDefaultUserState();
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

    // Buy streak freeze (120 Lux)
    const purchase = buyStreakFreeze(state);
    expect(purchase.ok).toBe(true);
    state = purchase.state;
    expect(state.lux).toBe(150 - STREAK_FREEZE_COST);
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

  it('computes leagues, leaderboard ranking, scenario rewards, and 12-week heatmap', () => {
    expect(getLeagueForXp(0).name).toBe('Вольфрамовая');
    expect(getLeagueForXp(350).name).toBe('Люминесцентная');
    expect(getLeagueForXp(900).name).toBe('Светодиодная');
    expect(getLeagueForXp(1600).name).toBe('Лазерная');

    const board = getLeaderboardForLeague('tungsten', 145, 'Студент');
    const me = board.find((e) => e.isCurrentUser);
    expect(me).toBeDefined();
    expect(me?.xp).toBe(145);
    for (let i = 1; i < board.length; i++) {
      expect(board[i - 1].xp).toBeGreaterThanOrEqual(board[i].xp);
    }

    const days = getHeatmapDays({ '2026-04-10': 5 }, 12, new Date('2026-04-10T12:00:00Z'));
    expect(days).toHaveLength(84);
    expect(days[days.length - 1].count).toBe(5);
    expect(days[days.length - 1].level).toBeGreaterThan(0);

    const mockScenario = {
      id: 'sc-01-photometry',
      rewardXp: 120,
      rewardLux: 60,
    } as ReignsScenario;
    const afterWin = recordScenarioWon(createDefaultUserState(), mockScenario, '2026-04-10');
    expect(afterWin.xp).toBe(120);
    expect(afterWin.lux).toBe(60);
    expect(afterWin.completedScenarioIds).toContain('sc-01-photometry');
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
        kelvinMode: '9999',
        mistakeIds: ['01.01', 42],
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
    expect(sanitized.kelvinMode).toBe('2700');
    expect(sanitized.mistakeIds).toEqual(['01.01']);
  });
});
