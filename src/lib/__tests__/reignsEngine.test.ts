import { describe, expect, it } from 'vitest';
import { COURSES, REIGNS_SCENARIOS } from '@/data/contentLoader';
import {
  applyReignsChoice,
  createReignsSession,
  getPreviewImpacts,
  getScenarioUnlockProgress,
  INITIAL_METRICS,
  isScenarioUnlocked,
  METRIC_KEYS,
} from '@/lib/reignsEngine';
import type { ReignsScenario } from '@/types/luxlab';

const sampleScenario: ReignsScenario = {
  id: 'sc-test',
  title: 'Тестовый сценарий',
  subtitle: 'Фотометрия',
  location: 'Класс 101',
  brief: 'Удержите баланс',
  unlockedByDefault: false,
  unlockCourseId: 'part2',
  unlockModuleNumber: 1,
  rewardXp: 150,
  rewardLux: 75,
  cards: [
    {
      id: 'c1',
      role: 'Директор',
      tag: 'CCT',
      prompt: 'Вопрос 1',
      formulaHint: 'E = Φ/S',
      left: {
        label: 'Влево',
        effects: { norms: 10, budget: -15, energy: 0, comfort: 20 },
        feedback: 'Фидбэк влево',
      },
      right: {
        label: 'Вправо',
        effects: { norms: -55, budget: 10, energy: 5, comfort: -10 },
        feedback: 'Фидбэк вправо',
      },
    },
    {
      id: 'c2',
      role: 'Инженер',
      tag: 'UGR',
      prompt: 'Вопрос 2',
      formulaHint: 'UGR <= 19',
      left: {
        label: 'Норма',
        effects: { norms: 5, budget: 5, energy: 5, comfort: 5 },
        feedback: 'Хорошо',
      },
      right: {
        label: 'Перебор',
        effects: { norms: 60, budget: 0, energy: 0, comfort: 0 },
        feedback: 'Слишком',
      },
    },
  ],
};

describe('reignsEngine', () => {
  it('applies metric deltas and wins after completing all cards cleanly', () => {
    let state = createReignsSession(sampleScenario);
    expect(state.metrics).toEqual(INITIAL_METRICS);
    expect(state.status).toBe('playing');

    state = applyReignsChoice(sampleScenario, state, 'left');
    expect(state.metrics).toEqual({ norms: 60, budget: 35, energy: 50, comfort: 70 });
    expect(state.status).toBe('playing');
    expect(state.cardIndex).toBe(1);
    expect(state.lastFeedback?.feedback).toBe('Фидбэк влево');

    state = applyReignsChoice(sampleScenario, state, 'left');
    expect(state.status).toBe('won');
  });

  it('triggers loss when any metric drops to <= 0 or reaches >= 100', () => {
    const lowStart = createReignsSession(sampleScenario);
    const lostLow = applyReignsChoice(sampleScenario, lowStart, 'right');
    expect(lostLow.status).toBe('lost');
    expect(lostLow.metrics.norms).toBe(0);
    expect(lostLow.failReason?.metric).toBe('norms');
    expect(lostLow.failReason?.bound).toBe('low');

    let highState = createReignsSession(sampleScenario);
    highState = applyReignsChoice(sampleScenario, highState, 'left'); // norms = 60
    highState = applyReignsChoice(sampleScenario, highState, 'right'); // norms = 100
    expect(highState.status).toBe('lost');
    expect(highState.metrics.norms).toBe(100);
    expect(highState.failReason?.metric).toBe('norms');
    expect(highState.failReason?.bound).toBe('high');
  });

  it('computes preview impact pips and checks scenario unlock rules including Lux early unlock', () => {
    const preview = getPreviewImpacts(sampleScenario.cards[0], 'left');
    expect(preview).toEqual({
      norms: 'small',
      budget: 'large',
      energy: 'none',
      comfort: 'large',
    });

    expect(
      isScenarioUnlocked(sampleScenario, {
        demoMode: false,
        completedModules: [],
        unlockedScenarioIds: [],
      }),
    ).toBe(false);

    expect(
      isScenarioUnlocked(sampleScenario, {
        demoMode: true,
        completedModules: [],
        unlockedScenarioIds: [],
      }),
    ).toBe(true);

    expect(
      isScenarioUnlocked(sampleScenario, {
        demoMode: false,
        completedModules: ['part2:1'],
        unlockedScenarioIds: [],
      }),
    ).toBe(true);

    expect(
      isScenarioUnlocked(sampleScenario, {
        demoMode: false,
        completedModules: [],
        unlockedScenarioIds: ['sc-test'],
      }),
    ).toBe(true);
  });

  it('requires all course modules 1..requiredModuleCount to unlock a course final boss and reports progress', () => {
    const bossScenario: ReignsScenario = {
      ...sampleScenario,
      id: 'sc-boss-test',
      unlockCourseId: 'part4',
      unlockModuleNumber: 6,
      requiredModuleCount: 6,
    };

    const partialState = {
      demoMode: false,
      completedModules: ['part4:1', 'part4:2', 'part4:3', 'part4:6'],
      unlockedScenarioIds: [],
    };
    expect(isScenarioUnlocked(bossScenario, partialState)).toBe(false);
    expect(getScenarioUnlockProgress(bossScenario, partialState)).toEqual({
      completed: 4,
      total: 6,
      unlocked: false,
    });

    const fullState = {
      demoMode: false,
      completedModules: ['part4:1', 'part4:2', 'part4:3', 'part4:4', 'part4:5', 'part4:6'],
      unlockedScenarioIds: [],
    };
    expect(isScenarioUnlocked(bossScenario, fullState)).toBe(true);
    expect(getScenarioUnlockProgress(bossScenario, fullState)).toEqual({
      completed: 6,
      total: 6,
      unlocked: true,
    });

    const demoState = {
      demoMode: true,
      completedModules: ['part4:1'],
      unlockedScenarioIds: [],
    };
    expect(getScenarioUnlockProgress(bossScenario, demoState)).toEqual({
      completed: 1,
      total: 6,
      unlocked: true,
    });

    const luxUnlockedState = {
      demoMode: false,
      completedModules: [],
      unlockedScenarioIds: ['sc-boss-test'],
    };
    expect(isScenarioUnlocked(bossScenario, luxUnlockedState)).toBe(true);
  });

  it('validates all 5 course final bosses: 1:1 course coverage, 45 unique roles, academic fixes, and winnable trajectories in 1..99', () => {
    expect(REIGNS_SCENARIOS).toHaveLength(5);

    const courseIds = new Set(COURSES.map((c) => c.id));
    const bossCourseIds = new Set(REIGNS_SCENARIOS.map((s) => s.unlockCourseId));
    expect(bossCourseIds).toEqual(courseIds);

    const allRoles = new Set<string>();
    for (const scenario of REIGNS_SCENARIOS) {
      const course = COURSES.find((c) => c.id === scenario.unlockCourseId);
      expect(course).toBeDefined();
      expect(scenario.unlockedByDefault).toBe(false);
      expect(scenario.cards).toHaveLength(9);
      expect(scenario.requiredModuleCount).toBe(course?.modules.length);
      expect(scenario.unlockModuleNumber).toBe(course?.modules.length);

      for (const card of scenario.cards) {
        allRoles.add(card.role);
      }

      // Verify at least one full winning trajectory exists where every metric stays strictly within 1..99 on every turn
      let winningPathFound = false;
      const totalMasks = 1 << scenario.cards.length;
      for (let mask = 0; mask < totalMasks; mask += 1) {
        let session = createReignsSession(scenario);
        let valid = true;
        for (let step = 0; step < scenario.cards.length; step += 1) {
          const dir = (mask & (1 << step)) === 0 ? 'left' : 'right';
          session = applyReignsChoice(scenario, session, dir);
          for (const key of METRIC_KEYS) {
            if (session.metrics[key] <= 0 || session.metrics[key] >= 100) {
              valid = false;
              break;
            }
          }
          if (!valid || session.status === 'lost') {
            valid = false;
            break;
          }
        }
        if (valid && session.status === 'won') {
          winningPathFound = true;
          break;
        }
      }
      expect(winningPathFound, `No winnable 1..99 trajectory for ${scenario.id}`).toBe(true);
    }

    expect(allRoles.size).toBe(45);

    // Academic accuracy checks
    const sc01Card9 = REIGNS_SCENARIOS.find((s) => s.id === 'sc-01-photometry')?.cards[8];
    expect(sc01Card9?.formulaHint).toContain('0,6');
    expect(sc01Card9?.formulaHint).not.toContain('0,7');

    const sc02Card3 = REIGNS_SCENARIOS.find((s) => s.id === 'sc-02-colorimetry')?.cards[2];
    expect(sc02Card3?.tag).toBe('Биннинг / SDCM');
    expect(sc02Card3?.tag).not.toMatch(/метамер/i);
  });
});
