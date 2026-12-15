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
  rewardXp: number;
  rewardLux: number;
  cards: ReignsCard[];
}

export type KelvinMode = '2700' | '4000' | '6500';

export type LeagueId = 'tungsten' | 'fluorescent' | 'led' | 'laser';

export interface LeagueInfo {
  id: LeagueId;
  name: string;
  minXp: number;
  maxXp: number | null;
  kelvinHint: string;
}

export interface UserState {
  version: 1;
  xp: number;
  lux: number;
  streak: number;
  streakFreezes: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  activityByDate: Record<string, number>; // YYYY-MM-DD -> answered/actions count
  answeredQuestionIds: string[];
  completedModules: string[]; // e.g. "base:1"
  completedScenarioIds: string[];
  mistakeIds: string[];
  kelvinMode: KelvinMode;
  demoMode: boolean;
  displayName: string;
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
