import { describe, expect, it } from 'vitest';
import {
  applyReignsChoice,
  createReignsSession,
  getPreviewImpacts,
  INITIAL_METRICS,
  isScenarioUnlocked,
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
});
