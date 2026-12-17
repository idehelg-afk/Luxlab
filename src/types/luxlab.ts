export type CourseId = 'base' | 'formulas' | 'part2' | 'part3' | 'part4';

export type QuestionType =
  | 'single_choice'
  | 'multiple_choice'
  | 'true_false'
  | 'matching'
  | 'ordering'
  | 'fill_blank'
  | 'calculation';

export type TrainingStage = 'theory' | 'recognition' | 'restoration' | 'trap';

export interface LuxQuestion {
  id: string;
  courseId: CourseId;
  moduleNumber: number;
  moduleTitle: string;
  stage: TrainingStage;
  difficulty: 1 | 2 | 3;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation: string;
  sourceSlide: string;
}

export interface CourseModuleMeta {
  moduleNumber: number;
  title: string;
  questionCount: number;
  stages: TrainingStage[];
  linkedScenarioId?: string;
}

export interface Course {
  id: CourseId;
  title: string;
  shortTitle: string;
  subtitle: string;
  kind: 'course' | 'trainer';
  totalQuestions: number;
  modules: CourseModuleMeta[];
}

export type ReignsMetricKey = 'norms' | 'budget' | 'energy' | 'comfort';

export type ReignsEffects = Record<ReignsMetricKey, number>;

export interface ReignsChoice {
  label: string;
  effects: ReignsEffects;
  feedback: string;
}

export interface ReignsCard {
  id: string;
  role: string;
  tag: string;
  prompt: string;
  formulaHint: string;
  left: ReignsChoice;
  right: ReignsChoice;
}

export interface ReignsScenario {
  id: string;
  title: string;
  subtitle: string;
  location: string;
  brief: string;
  unlockedByDefault: boolean;
  unlockCourseId: CourseId;
  unlockModuleNumber: number;
  requiredModuleCount?: number;
  courseTitle?: string;
  rewardXp: number;
  rewardLux: number;
  cards: ReignsCard[];
}

export type LeagueId = 'tungsten' | 'fluorescent' | 'led' | 'laser';

export interface LeagueInfo {
  id: LeagueId;
  name: string;
  minXp: number;
  maxXp: number | null;
  kelvinHint: string;
}

export type DailyQuestId = 'q-solve-5' | 'q-combo-3' | 'q-finish-run';

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  solvedCount: number;
  maxComboToday: number;
  completedRuns: number;
  claimedQuestIds: DailyQuestId[];
}

export interface DailyQuest {
  id: DailyQuestId;
  title: string;
  description: string;
  current: number;
  target: number;
  rewardXp: number;
  rewardLux: number;
  completed: boolean;
  claimed: boolean;
}

export type InstrumentArtifactId =
  | 'art-luxmeter'
  | 'art-ulbricht'
  | 'art-goniophotometer'
  | 'art-cie1931'
  | 'art-monochromator'
  | 'art-interferometer';

export interface InstrumentArtifact {
  id: InstrumentArtifactId;
  title: string;
  code: string;
  unitTag: string;
  conditionLabel: string;
  technicalNote: string;
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
}

export interface EngineerRank {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  minXp: number;
  nextRankTitle: string | null;
  nextMinXp: number | null;
  progressPct: number;
}

export interface UserState {
  version: 1;
  playerId?: string;
  isRegistered?: boolean;
  xp: number;
  lux: number;
  streak: number;
  streakFreezes: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  activityByDate: Record<string, number>; // YYYY-MM-DD -> answered/actions count
  answeredQuestionIds: string[];
  completedModules: string[]; // e.g. "base:1"
  completedScenarioIds: string[];
  unlockedScenarioIds: string[]; // scenarios unlocked early for Lux
  mistakeIds: string[];
  maxCombo: number;
  perfectLessons: number;
  completedLessonsCount: number;
  dailyProgress: DailyProgress;
  demoMode: boolean;
  displayName: string;
}

export interface PlayerRecord {
  id: string;
  name: string;
  nameKey: string;
  xp: number;
  lux: number;
  streak: number;
  completedModulesCount: number;
  completedScenariosCount: number;
  updatedAt: string;
  stateSnapshot?: UserState;
}

export type ActiveTab = 'courses' | 'reigns' | 'profile';

export type UserAnswerValue =
  | string
  | string[]
  | Record<string, string>;

export interface GlossaryTerm {
  id: string;
  term: string;
  symbol?: string;
  unit?: string;
  formula?: string;
  category: 'Фотометрия' | 'Оптика' | 'Колориметрия' | 'Зрение и СОИ' | 'Приёмники';
  definition: string;
}
