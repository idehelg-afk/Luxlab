import { describe, expect, it } from 'vitest';
import {
  EARLY_UNLOCK_SCENARIO_COST,
  getComboMultiplier,
  getCourseSolvedCount,
  getDailyProgressForToday,
  getDailyQuests,
  getEngineerRank,
  getInstrumentArtifacts,
  getModuleSolvedCount,
  parseQuestionIdMeta,
} from '@/lib/motivation';
import { createDefaultUserState } from '@/lib/storage';

describe('motivation engine', () => {
  it('computes combo multipliers at thresholds 3 and 5', () => {
    expect(EARLY_UNLOCK_SCENARIO_COST).toBe(90);
    expect(getComboMultiplier(0)).toBe(1);
    expect(getComboMultiplier(1)).toBe(1);
    expect(getComboMultiplier(2)).toBe(1);
    expect(getComboMultiplier(3)).toBe(1.5);
    expect(getComboMultiplier(4)).toBe(1.5);
    expect(getComboMultiplier(5)).toBe(2);
    expect(getComboMultiplier(9)).toBe(2);
  });

  it('computes 5 engineer ranks and percentage progress to next rank', () => {
    const r1 = getEngineerRank(50);
    expect(r1.level).toBe(1);
    expect(r1.title).toBe('Стажёр фотометрии');
    expect(r1.nextRankTitle).toBe('Лаборант-оптик');
    expect(r1.progressPct).toBe(25);

    expect(getEngineerRank(200).title).toBe('Лаборант-оптик');
    expect(getEngineerRank(550).title).toBe('Инженер-светотехник');
    expect(getEngineerRank(1000).title).toBe('Ведущий светодизайнер');

    const r5 = getEngineerRank(1850);
    expect(r5.level).toBe(5);
    expect(r5.title).toBe('Главный метролог света');
    expect(r5.nextRankTitle).toBeNull();
    expect(r5.progressPct).toBe(100);
  });

  it('resets daily progress cleanly on a new date without mutating state', () => {
    const state = createDefaultUserState('2026-04-10');
    state.dailyProgress = {
      date: '2026-04-10',
      solvedCount: 6,
      maxComboToday: 4,
      completedRuns: 2,
      claimedQuestIds: ['q-solve-5'],
    };

    const sameDay = getDailyProgressForToday(state, '2026-04-10');
    expect(sameDay.solvedCount).toBe(6);
    expect(sameDay.claimedQuestIds).toContain('q-solve-5');

    const nextDay = getDailyProgressForToday(state, '2026-04-11');
    expect(nextDay).toEqual({
      date: '2026-04-11',
      solvedCount: 0,
      maxComboToday: 0,
      completedRuns: 0,
      claimedQuestIds: [],
    });
    // Original state untouched
    expect(state.dailyProgress.date).toBe('2026-04-10');
    expect(state.dailyProgress.solvedCount).toBe(6);
  });

  it('evaluates 3 daily engineering contracts and resets them next day', () => {
    const state = createDefaultUserState('2026-04-10');
    state.dailyProgress = {
      date: '2026-04-10',
      solvedCount: 5,
      maxComboToday: 3,
      completedRuns: 0,
      claimedQuestIds: ['q-solve-5'],
    };

    const questsToday = getDailyQuests(state, '2026-04-10');
    expect(questsToday).toHaveLength(3);

    const qSolve = questsToday.find((q) => q.id === 'q-solve-5')!;
    expect(qSolve.completed).toBe(true);
    expect(qSolve.claimed).toBe(true);
    expect(qSolve.rewardXp).toBe(40);
    expect(qSolve.rewardLux).toBe(35);

    const qCombo = questsToday.find((q) => q.id === 'q-combo-3')!;
    expect(qCombo.completed).toBe(true);
    expect(qCombo.claimed).toBe(false);
    expect(qCombo.rewardXp).toBe(50);
    expect(qCombo.rewardLux).toBe(45);

    const qRun = questsToday.find((q) => q.id === 'q-finish-run')!;
    expect(qRun.completed).toBe(false);
    expect(qRun.rewardXp).toBe(70);
    expect(qRun.rewardLux).toBe(60);

    // Next day: all quests should appear fresh and unclaimed
    const questsTomorrow = getDailyQuests(state, '2026-04-11');
    expect(questsTomorrow.every((q) => !q.completed && !q.claimed && q.current === 0)).toBe(true);
  });

  it('unlocks all 6 optical instrument artifacts when conditions are met', () => {
    const fresh = createDefaultUserState('2026-04-10');
    const initialArts = getInstrumentArtifacts(fresh);
    expect(initialArts).toHaveLength(6);
    expect(initialArts.every((a) => !a.unlocked)).toBe(true);

    const veteran = {
      ...fresh,
      completedLessonsCount: 1,
      maxCombo: 5,
      completedScenarioIds: ['sc-01-photometry'],
      answeredQuestionIds: Array.from({ length: 25 }, (_, i) => `01.${String(i + 1).padStart(2, '0')}`),
      perfectLessons: 1,
      streak: 3,
    };

    const unlockedArts = getInstrumentArtifacts(veteran);
    expect(unlockedArts.every((a) => a.unlocked)).toBe(true);
  });

  it('synchronously parses question IDs across all 5 content banks for instant progress', () => {
    expect(parseQuestionIdMeta('01.04')).toEqual({ courseId: 'base', moduleNumber: 1 });
    expect(parseQuestionIdMeta('10.08')).toEqual({ courseId: 'base', moduleNumber: 10 });
    expect(parseQuestionIdMeta('F-03.12')).toEqual({ courseId: 'formulas', moduleNumber: 3 });
    expect(parseQuestionIdMeta('M02-Т05')).toEqual({ courseId: 'part2', moduleNumber: 2 });
    expect(parseQuestionIdMeta('III-07-019')).toEqual({ courseId: 'part3', moduleNumber: 7 });
    expect(parseQuestionIdMeta('4-06-D13')).toEqual({ courseId: 'part4', moduleNumber: 6 });
    expect(parseQuestionIdMeta('unknown-id')).toBeNull();

    const answered = [
      '01.01',
      '01.02',
      '01.02', // duplicate guarded
      '02.01',
      'F-01.05',
      'M01-Т01',
      'III-04-002',
      '4-02-A01',
    ];

    expect(getModuleSolvedCount(answered, 'base', 1)).toBe(2);
    expect(getModuleSolvedCount(answered, 'base', 2)).toBe(1);
    expect(getCourseSolvedCount(answered, 'base')).toBe(3);
    expect(getModuleSolvedCount(answered, 'formulas', 1)).toBe(1);
    expect(getModuleSolvedCount(answered, 'part2', 1)).toBe(1);
    expect(getModuleSolvedCount(answered, 'part3', 4)).toBe(1);
    expect(getModuleSolvedCount(answered, 'part4', 2)).toBe(1);
  });
});
