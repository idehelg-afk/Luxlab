import type {
  ReignsCard,
  ReignsEffects,
  ReignsMetricKey,
  ReignsScenario,
  UserState,
} from '@/types/luxlab';

export const METRIC_KEYS: readonly ReignsMetricKey[] = [
  'norms',
  'budget',
  'energy',
  'comfort',
] as const;

export const INITIAL_METRICS: ReignsEffects = {
  norms: 50,
  budget: 50,
  energy: 50,
  comfort: 50,
};

export interface MetricFailureCopy {
  label: string;
  shortLabel: string;
  lowTitle: string;
  lowDetail: string;
  highTitle: string;
  highDetail: string;
}

export const METRIC_META: Record<ReignsMetricKey, MetricFailureCopy> = {
  norms: {
    label: 'Нормы',
    shortLabel: 'Нормы',
    lowTitle: 'Объект не прошёл приёмку по нормам',
    lowDetail:
      'Показатели освещённости, пульсации или защитного угла упали ниже допустимого минимума СП 52 / СанПиН.',
    highTitle: 'Избыточное перезаложение по нормам',
    highDetail:
      'Проект заблокирован из-за экстремальной перестраховки: дублирующие требования парализовали эксплуатацию объекта.',
  },
  budget: {
    label: 'Бюджет',
    shortLabel: 'Бюджет',
    lowTitle: 'Смета проекта исчерпана',
    lowDetail:
      'Стоимость оборудования, оптики и автоматики полностью вышла за пределы согласованного финансирования.',
    highTitle: 'Чрезмерная экономия сорвала проект',
    highDetail:
      'Агрессивное урезание сметы оставило объект без резерва надёжности и привело к отказу заказчика от приёмки.',
  },
  energy: {
    label: 'Энергия',
    shortLabel: 'Энергия',
    lowTitle: 'Критическое энергопотребление',
    lowDetail:
      'Удельная установленная мощность Вт/м² и ночные потери светового потока превысили допустимый лимит сети.',
    highTitle: 'Свет принесён в жертву экономии ватт',
    highDetail:
      'Гонка за предельными лм/Вт без учёта спектра и оптики нарушила функциональное назначение установки.',
  },
  comfort: {
    label: 'Комфорт',
    shortLabel: 'Комфорт',
    lowTitle: 'Критическое зрительное утомление',
    lowDetail:
      'Слепящее действие, провалы контраста или жёсткая пульсация сделали световую среду непригодной для глаз.',
    highTitle: 'Декоративный перекос среды',
    highDetail:
      'Погоня за визуальными эффектами разрушила строгий баланс инженерных требований и безопасности.',
  },
};

export interface ReignsFailReason {
  metric: ReignsMetricKey;
  bound: 'low' | 'high';
  title: string;
  detail: string;
}

export interface ReignsLastFeedback {
  direction: 'left' | 'right';
  choiceLabel: string;
  feedback: string;
  formulaHint: string;
  effects: ReignsEffects;
}

export interface ReignsSessionState {
  scenarioId: string;
  cardIndex: number;
  metrics: ReignsEffects;
  status: 'playing' | 'won' | 'lost';
  failReason: ReignsFailReason | null;
  lastFeedback: ReignsLastFeedback | null;
  decisionsMade: number;
}

export type PreviewImpactLevel = 'none' | 'small' | 'large';

function clampMetric(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function createReignsSession(scenario: ReignsScenario): ReignsSessionState {
  return {
    scenarioId: scenario.id,
    cardIndex: 0,
    metrics: { ...INITIAL_METRICS },
    status: scenario.cards.length === 0 ? 'won' : 'playing',
    failReason: null,
    lastFeedback: null,
    decisionsMade: 0,
  };
}

export function applyReignsChoice(
  scenario: ReignsScenario,
  state: ReignsSessionState,
  direction: 'left' | 'right',
): ReignsSessionState {
  if (state.status !== 'playing') {
    return state;
  }

  const card = scenario.cards[state.cardIndex];
  if (!card) {
    return { ...state, status: 'won' };
  }

  const choice = direction === 'left' ? card.left : card.right;
  const nextMetrics: ReignsEffects = {
    norms: clampMetric(state.metrics.norms + choice.effects.norms),
    budget: clampMetric(state.metrics.budget + choice.effects.budget),
    energy: clampMetric(state.metrics.energy + choice.effects.energy),
    comfort: clampMetric(state.metrics.comfort + choice.effects.comfort),
  };

  const lastFeedback: ReignsLastFeedback = {
    direction,
    choiceLabel: choice.label,
    feedback: choice.feedback,
    formulaHint: card.formulaHint,
    effects: choice.effects,
  };

  for (const key of METRIC_KEYS) {
    if (nextMetrics[key] <= 0) {
      const meta = METRIC_META[key];
      return {
        ...state,
        metrics: nextMetrics,
        status: 'lost',
        failReason: {
          metric: key,
          bound: 'low',
          title: meta.lowTitle,
          detail: meta.lowDetail,
        },
        lastFeedback,
        decisionsMade: state.decisionsMade + 1,
      };
    }
    if (nextMetrics[key] >= 100) {
      const meta = METRIC_META[key];
      return {
        ...state,
        metrics: nextMetrics,
        status: 'lost',
        failReason: {
          metric: key,
          bound: 'high',
          title: meta.highTitle,
          detail: meta.highDetail,
        },
        lastFeedback,
        decisionsMade: state.decisionsMade + 1,
      };
    }
  }

  const nextIndex = state.cardIndex + 1;
  const isWon = nextIndex >= scenario.cards.length;

  return {
    ...state,
    cardIndex: nextIndex,
    metrics: nextMetrics,
    status: isWon ? 'won' : 'playing',
    failReason: null,
    lastFeedback,
    decisionsMade: state.decisionsMade + 1,
  };
}

export function getPreviewImpacts(
  card: ReignsCard | undefined,
  direction: 'left' | 'right' | null,
): Record<ReignsMetricKey, PreviewImpactLevel> {
  if (!card || !direction) {
    return { norms: 'none', budget: 'none', energy: 'none', comfort: 'none' };
  }
  const effects = direction === 'left' ? card.left.effects : card.right.effects;
  const toLevel = (delta: number): PreviewImpactLevel => {
    const abs = Math.abs(delta);
    if (abs === 0) return 'none';
    return abs <= 12 ? 'small' : 'large';
  };
  return {
    norms: toLevel(effects.norms),
    budget: toLevel(effects.budget),
    energy: toLevel(effects.energy),
    comfort: toLevel(effects.comfort),
  };
}

export function isScenarioUnlocked(
  scenario: ReignsScenario,
  userState: Pick<UserState, 'demoMode' | 'completedModules' | 'unlockedScenarioIds'>,
): boolean {
  if (
    scenario.unlockedByDefault ||
    userState.demoMode ||
    userState.unlockedScenarioIds.includes(scenario.id)
  ) {
    return true;
  }

  if (typeof scenario.requiredModuleCount === 'number' && scenario.requiredModuleCount > 0) {
    for (let mod = 1; mod <= scenario.requiredModuleCount; mod += 1) {
      if (!userState.completedModules.includes(`${scenario.unlockCourseId}:${mod}`)) {
        return false;
      }
    }
    return true;
  }

  const requiredKey = `${scenario.unlockCourseId}:${scenario.unlockModuleNumber}`;
  return userState.completedModules.includes(requiredKey);
}

export function getScenarioUnlockProgress(
  scenario: ReignsScenario,
  userState: Pick<UserState, 'demoMode' | 'completedModules' | 'unlockedScenarioIds'>,
): { completed: number; total: number; unlocked: boolean } {
  const unlocked = isScenarioUnlocked(scenario, userState);

  if (typeof scenario.requiredModuleCount === 'number' && scenario.requiredModuleCount > 0) {
    const total = scenario.requiredModuleCount;
    let completed = 0;
    for (let mod = 1; mod <= total; mod += 1) {
      if (userState.completedModules.includes(`${scenario.unlockCourseId}:${mod}`)) {
        completed += 1;
      }
    }
    return { completed, total, unlocked };
  }

  const requiredKey = `${scenario.unlockCourseId}:${scenario.unlockModuleNumber}`;
  const completed = userState.completedModules.includes(requiredKey) ? 1 : 0;
  return { completed, total: 1, unlocked };
}
