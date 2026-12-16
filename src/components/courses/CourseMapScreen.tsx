import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Loader2,
  Lock,
  Play,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  COURSES,
  loadQuestions,
  loadQuestionsByIds,
  loadQuestionsForModule,
  REIGNS_SCENARIOS,
} from '@/data/contentLoader';
import { splitIntoLessons } from '@/lib/lessonEngine';
import {
  EARLY_UNLOCK_SCENARIO_COST,
  getCourseSolvedCount,
  getDailyQuests,
  getModuleSolvedCount,
} from '@/lib/motivation';
import { isScenarioUnlocked } from '@/lib/reignsEngine';
import { formatDateKey } from '@/lib/storage';
import { DailyQuestsPanel } from '@/components/courses/DailyQuestsPanel';
import { OpticalBenchHero } from '@/components/courses/OpticalBenchHero';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type {
  Course,
  CourseId,
  CourseModuleMeta,
  DailyQuestId,
  LuxQuestion,
  TrainingStage,
  UserState,
} from '@/types/luxlab';

const STAGE_LABELS: Record<TrainingStage, string> = {
  theory: 'Теория',
  recognition: 'Узнавание',
  restoration: 'Пропуск',
  trap: 'Ловушка',
};

const COURSE_SPECTRUM: Record<
  CourseId,
  { color: string; softBg: string; border: string; indicator: string }
> = {
  base: {
    color: '#22D3EE',
    softBg: 'rgba(34, 211, 238, 0.14)',
    border: 'rgba(34, 211, 238, 0.50)',
    indicator: 'bg-[#22D3EE]',
  },
  formulas: {
    color: '#F5A623',
    softBg: 'rgba(245, 166, 35, 0.16)',
    border: 'rgba(245, 166, 35, 0.55)',
    indicator: 'bg-[#F5A623]',
  },
  part2: {
    color: '#FF5A4E',
    softBg: 'rgba(255, 90, 78, 0.15)',
    border: 'rgba(255, 90, 78, 0.50)',
    indicator: 'bg-[#FF5A4E]',
  },
  part3: {
    color: '#2FD08F',
    softBg: 'rgba(47, 208, 143, 0.15)',
    border: 'rgba(47, 208, 143, 0.50)',
    indicator: 'bg-[#2FD08F]',
  },
  part4: {
    color: '#FBBF24',
    softBg: 'rgba(251, 191, 36, 0.15)',
    border: 'rgba(251, 191, 36, 0.50)',
    indicator: 'bg-[#FBBF24]',
  },
};

export interface ActiveLessonRequest {
  title: string;
  subtitle: string;
  courseId?: CourseId;
  moduleNumber?: number;
  moduleQuestionCount?: number;
  isStageDrill?: boolean;
  questions: LuxQuestion[];
}

export interface CourseMapScreenProps {
  userState: UserState;
  onStartLesson: (req: ActiveLessonRequest) => void;
  onOpenReignsScenario: (scenarioId: string) => void;
  onClaimQuest: (questId: DailyQuestId) => void;
  onUnlockScenarioWithLux: (scenarioId: string) => { ok: boolean; error?: string };
  onOpenProfile?: () => void;
}

export function CourseMapScreen({
  userState,
  onStartLesson,
  onOpenReignsScenario,
  onClaimQuest,
  onUnlockScenarioWithLux,
}: CourseMapScreenProps) {
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>('base');
  const [questsExpanded, setQuestsExpanded] = useState(false);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [allQuestions, setAllQuestions] = useState<LuxQuestion[] | null>(null);
  const [unlockNotice, setUnlockNotice] = useState<{ id: string; text: string; ok: boolean } | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    loadQuestions()
      .then((qs) => {
        if (active) setAllQuestions(qs);
      })
      .catch(() => {
        // Keep synchronous prefix-based progress if offline chunk load fails
      });
    return () => {
      active = false;
    };
  }, []);

  const answeredSet = useMemo(
    () => new Set(userState.answeredQuestionIds),
    [userState.answeredQuestionIds],
  );

  const totalQuestionsAllCourses = useMemo(
    () => COURSES.reduce((acc, c) => acc + c.totalQuestions, 0),
    [],
  );

  const totalSolvedAllCourses = answeredSet.size;

  const todayKey = formatDateKey();
  const dailyQuests = useMemo(
    () => getDailyQuests(userState, todayKey),
    [userState, todayKey],
  );
  const completedQuestsCount = dailyQuests.filter((q) => q.completed).length;
  const claimableQuestsCount = dailyQuests.filter((q) => q.completed && !q.claimed).length;

  const recommended = useMemo(() => {
    const activeCourse = COURSES.find((c) => c.id === selectedCourseId) ?? COURSES[0];
    const orderedCourses = [
      activeCourse,
      ...COURSES.filter((c) => c.id !== activeCourse.id),
    ];

    for (const course of orderedCourses) {
      for (const mod of course.modules) {
        const solved = getModuleSolvedCount(
          userState.answeredQuestionIds,
          course.id,
          mod.moduleNumber,
        );
        if (solved < mod.questionCount) {
          return { course, mod, solved };
        }
      }
    }

    const fallbackMod = COURSES[0].modules[0];
    return {
      course: COURSES[0],
      mod: fallbackMod,
      solved: getModuleSolvedCount(userState.answeredQuestionIds, COURSES[0].id, 1),
    };
  }, [selectedCourseId, userState.answeredQuestionIds]);

  const stageStatsByKey = useMemo(() => {
    if (!allQuestions) return null;
    const map = new Map<string, { solved: number; total: number }>();
    for (const q of allQuestions) {
      const key = `${q.courseId}:${q.moduleNumber}:${q.stage}`;
      const curr = map.get(key) ?? { solved: 0, total: 0 };
      curr.total += 1;
      if (answeredSet.has(q.id)) {
        curr.solved += 1;
      }
      map.set(key, curr);
    }
    return map;
  }, [allQuestions, answeredSet]);

  const handleLaunchModule = async (
    course: Course,
    mod: CourseModuleMeta,
    stage?: TrainingStage,
    lessonIdx = 0,
  ) => {
    const key = `${course.id}:${mod.moduleNumber}:${stage ?? 'all'}:${lessonIdx}`;
    setLoadingKey(key);
    try {
      const pool = await loadQuestionsForModule(course.id, mod.moduleNumber, stage);
      if (pool.length === 0) return;

      const sorted = [
        ...pool.filter((q) => !answeredSet.has(q.id)),
        ...pool.filter((q) => answeredSet.has(q.id)),
      ];
      const chunks = splitIntoLessons(sorted);
      const chosen = chunks[Math.min(lessonIdx, chunks.length - 1)] ?? sorted.slice(0, 7);

      onStartLesson({
        title: `М${String(mod.moduleNumber).padStart(2, '0')}. ${mod.title}`,
        subtitle: stage
          ? `${course.shortTitle} · Этап: ${STAGE_LABELS[stage]}`
          : `${course.shortTitle} · Микроурок (${chosen.length} вопр.)`,
        courseId: course.id,
        moduleNumber: mod.moduleNumber,
        moduleQuestionCount: mod.questionCount,
        isStageDrill: Boolean(stage),
        questions: chosen,
      });
    } finally {
      setLoadingKey(null);
    }
  };

  const handleStartMistakes = async () => {
    if (userState.mistakeIds.length === 0) return;
    setLoadingKey('mistakes');
    try {
      const qs = await loadQuestionsByIds(userState.mistakeIds.slice(0, 8));
      if (qs.length === 0) return;
      onStartLesson({
        title: 'Работа над ошибками',
        subtitle: `Калибровка сложных заданий (${qs.length} шт.)`,
        questions: qs,
      });
    } finally {
      setLoadingKey(null);
    }
  };

  const handleOpenFormulaTrainer = () => {
    const formulaCourse = COURSES.find((c) => c.id === 'formulas');
    if (!formulaCourse) return;
    setSelectedCourseId('formulas');
    const targetMod =
      formulaCourse.modules.find(
        (m) =>
          getModuleSolvedCount(userState.answeredQuestionIds, 'formulas', m.moduleNumber) <
          m.questionCount,
      ) ?? formulaCourse.modules[0];
    void handleLaunchModule(formulaCourse, targetMod);
  };

  const handleEarlyUnlockScenario = (scenarioId: string) => {
    const res = onUnlockScenarioWithLux(scenarioId);
    if (res.ok) {
      setUnlockNotice({
        id: scenarioId,
        text: 'Допуск открыт. Можно запускать инженерный объект.',
        ok: true,
      });
    } else {
      setUnlockNotice({
        id: scenarioId,
        text: res.error ?? 'Недостаточно Люксов.',
        ok: false,
      });
    }
  };

  const activeCourse = COURSES.find((c) => c.id === selectedCourseId) ?? COURSES[0];
  const activeSpectrum = COURSE_SPECTRUM[activeCourse.id];
  const activeCourseSolved = getCourseSolvedCount(userState.answeredQuestionIds, activeCourse.id);
  const activeCoursePct = Math.min(
    100,
    Math.round((activeCourseSolved / Math.max(1, activeCourse.totalQuestions)) * 100),
  );

  const firstUnlockedScenario =
    REIGNS_SCENARIOS.find((s) => isScenarioUnlocked(s, userState)) ?? REIGNS_SCENARIOS[0];

  return (
    <div className="space-y-8">
      {/* Editorial Light-Art Hero */}
      <OpticalBenchHero
        recommendedCourse={recommended.course}
        recommendedModule={recommended.mod}
        moduleSolved={recommended.solved}
        totalSolvedAllCourses={totalSolvedAllCourses}
        totalQuestionsAllCourses={totalQuestionsAllCourses}
        mistakeCount={userState.mistakeIds.length}
        busyPrimary={
          loadingKey ===
          `${recommended.course.id}:${recommended.mod.moduleNumber}:all:0`
        }
        busySecondary={loadingKey === 'mistakes'}
        onContinueShift={() =>
          void handleLaunchModule(recommended.course, recommended.mod)
        }
        onStartMistakes={() => void handleStartMistakes()}
        onOpenFormulaTrainer={handleOpenFormulaTrainer}
        onOpenReigns={() => onOpenReignsScenario(firstUnlockedScenario.id)}
      />

      {/* Compact Action Ribbon: Daily Quests Toggle + Mistakes Quick Badge */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/10 bg-[#121721]/85 px-4 py-2.5">
          <button
            type="button"
            aria-expanded={questsExpanded}
            onClick={() => setQuestsExpanded((prev) => !prev)}
            className="flex flex-1 items-center justify-between gap-3 text-left cursor-pointer min-w-[200px]"
          >
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2} />
              <span className="text-sm font-semibold text-[#F8FAFC]">
                Задания дня ({completedQuestsCount}/{dailyQuests.length})
              </span>
              {claimableQuestsCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-[var(--status-ok)] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0B0D11] tabular-nums">
                  +{claimableQuestsCount} к выдаче
                </span>
              )}
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-[#C8D1DF] transition-transform duration-200',
                questsExpanded && 'rotate-180 text-[var(--accent-primary)]',
              )}
              strokeWidth={2}
            />
          </button>

          {userState.mistakeIds.length > 0 && (
            <button
              type="button"
              disabled={loadingKey === 'mistakes'}
              onClick={() => void handleStartMistakes()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--accent-coral)]/45 bg-[var(--accent-coral-soft)] px-3 font-mono text-xs font-semibold text-[#F8FAFC] hover:border-[var(--accent-coral)] cursor-pointer tabular-nums"
            >
              {loadingKey === 'mistakes' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-coral)]" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-[var(--accent-coral)]" strokeWidth={2} />
              )}
              <span>Ошибки ({userState.mistakeIds.length})</span>
            </button>
          )}
        </div>

        {questsExpanded && (
          <DailyQuestsPanel
            userState={userState}
            onClaimQuest={onClaimQuest}
            layout="inline"
          />
        )}
      </div>

      {/* Spectral Course Selector Tabs */}
      <section aria-label="Банки курсов и тренажёров" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/10 pb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-cyan)]">
              ПРОГРАММА ОБУЧЕНИЯ
            </div>
            <h2 className="mt-1 font-[var(--font-display)] text-2xl font-bold tracking-[-0.02em] text-[#F8FAFC]">
              Пять курсов светотехники
            </h2>
          </div>
          <span className="font-mono text-xs text-[#C8D1DF] tabular-nums">
            43 модуля · 1 091 задание
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Выбор курса"
          className="flex gap-2.5 overflow-x-auto pb-1"
        >
          {COURSES.map((course) => {
            const selected = course.id === selectedCourseId;
            const spectrum = COURSE_SPECTRUM[course.id];
            const solved = getCourseSolvedCount(userState.answeredQuestionIds, course.id);
            const pct = Math.min(
              100,
              Math.round((solved / Math.max(1, course.totalQuestions)) * 100),
            );

            return (
              <button
                key={course.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedCourseId(course.id)}
                style={
                  selected
                    ? {
                        borderColor: spectrum.border,
                        backgroundColor: spectrum.softBg,
                      }
                    : undefined
                }
                className={cn(
                  'group relative flex min-w-[168px] shrink-0 flex-1 items-center justify-between gap-3 rounded-full border px-4 py-2.5 text-left cursor-pointer',
                  selected
                    ? 'text-[#F8FAFC]'
                    : 'border-white/10 bg-[#121721]/85 text-[#C8D1DF] hover:border-white/25 hover:text-[#F8FAFC]',
                )}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: spectrum.color,
                      boxShadow: selected ? `0 0 12px ${spectrum.color}` : undefined,
                    }}
                  />
                  <span className="truncate font-[var(--font-display)] text-sm font-semibold">
                    {course.shortTitle}
                  </span>
                </div>

                <span
                  className="shrink-0 font-mono text-xs font-semibold tabular-nums"
                  style={{ color: selected ? spectrum.color : '#C8D1DF' }}
                >
                  {pct}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Course Editorial Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.1em]">
              <span style={{ color: activeSpectrum.color }} className="font-semibold">
                {activeCourse.kind === 'trainer' ? 'ТРЕНАЖЁР ФОРМУЛ' : 'КУРС'}
              </span>
              <span className="text-white/25">·</span>
              <span className="text-[#C8D1DF] tabular-nums">
                {activeCourse.modules.length} модулей · {activeCourse.totalQuestions} заданий
              </span>
            </div>
            <h3 className="font-[var(--font-display)] text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#F8FAFC]">
              {activeCourse.title}
            </h3>
            <p className="max-w-2xl text-sm text-[#C8D1DF]">{activeCourse.subtitle}</p>
          </div>

          <div className="min-w-[200px] space-y-2 sm:text-right">
            <div className="flex items-center justify-between gap-3 font-mono text-xs tabular-nums sm:justify-end">
              <span className="text-[#C8D1DF]">Освоено</span>
              <span className="font-semibold text-[#F8FAFC]">
                {activeCourseSolved} / {activeCourse.totalQuestions} ({activeCoursePct}%)
              </span>
            </div>
            <Progress
              value={activeCoursePct}
              showTicks={false}
              indicatorClassName={activeSpectrum.indicator}
              className="h-2 rounded-full"
            />
          </div>
        </div>

        {/* Airy 2-Column Module Grid */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {activeCourse.modules.map((mod, idx) => {
            const modKey = `${activeCourse.id}:${mod.moduleNumber}`;
            const solved = getModuleSolvedCount(
              userState.answeredQuestionIds,
              activeCourse.id,
              mod.moduleNumber,
            );
            const legacyCompleted =
              solved === 0 && userState.completedModules.includes(modKey);
            const effectiveSolved = legacyCompleted ? mod.questionCount : solved;
            const isMastered = effectiveSolved >= mod.questionCount;
            const pct = Math.min(
              100,
              Math.round((effectiveSolved / Math.max(1, mod.questionCount)) * 100),
            );

            const linkedScenario = mod.linkedScenarioId
              ? REIGNS_SCENARIOS.find((s) => s.id === mod.linkedScenarioId)
              : undefined;
            const isPrimaryScenarioLink =
              linkedScenario &&
              linkedScenario.unlockCourseId === activeCourse.id &&
              linkedScenario.unlockModuleNumber === mod.moduleNumber;
            const scenarioUnlocked = linkedScenario
              ? isScenarioUnlocked(linkedScenario, userState)
              : false;
            const scenarioWon = linkedScenario
              ? userState.completedScenarioIds.includes(linkedScenario.id)
              : false;

            const launchAllKey = `${activeCourse.id}:${mod.moduleNumber}:all:0`;

            return (
              <motion.article
                key={modKey}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  type: 'spring',
                  stiffness: 380,
                  damping: 32,
                  delay: Math.min(idx * 0.02, 0.16),
                }}
                className={cn(
                  'editorial-card flex flex-col justify-between rounded-[16px] p-5 space-y-4',
                  isMastered && 'border-[var(--status-ok)]/40',
                )}
              >
                <div className="space-y-3.5">
                  {/* Module Number & Status */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] tabular-nums">
                        <span
                          className="font-bold"
                          style={{ color: isMastered ? '#2FD08F' : activeSpectrum.color }}
                        >
                          МОДУЛЬ {String(mod.moduleNumber).padStart(2, '0')}
                        </span>
                        <span className="text-white/25">·</span>
                        <span className="text-[#C8D1DF]">{mod.questionCount} задач</span>
                      </div>
                      <h4 className="font-[var(--font-display)] text-base sm:text-lg font-semibold leading-snug text-[#F8FAFC]">
                        {mod.title}
                      </h4>
                    </div>

                    {isMastered && (
                      <Badge variant="ok" className="shrink-0 gap-1">
                        <CheckCircle2 className="h-3 w-3" strokeWidth={2.2} />
                        <span>ГОТОВО</span>
                      </Badge>
                    )}
                  </div>

                  {/* Single Clean Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                      <span className="text-[#C8D1DF]">
                        Решено {effectiveSolved} / {mod.questionCount}
                      </span>
                      <span className="font-semibold text-[#F8FAFC]">{pct}%</span>
                    </div>
                    <Progress
                      value={pct}
                      showTicks={false}
                      indicatorClassName={isMastered ? 'bg-[#2FD08F]' : activeSpectrum.indicator}
                      className="h-1.5 rounded-full"
                    />
                  </div>

                  {/* Compact Stage Pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {mod.stages.map((stage) => {
                      const stageBtnKey = `${activeCourse.id}:${mod.moduleNumber}:${stage}:0`;
                      const busy = loadingKey === stageBtnKey;
                      const stats = stageStatsByKey?.get(
                        `${activeCourse.id}:${mod.moduleNumber}:${stage}`,
                      );

                      return (
                        <button
                          key={stage}
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleLaunchModule(activeCourse, mod, stage, 0)
                          }
                          className="inline-flex h-7 items-center gap-1.5 rounded-full border border-white/10 bg-[#111620] px-2.5 font-mono text-[11px] text-[#C8D1DF] hover:border-white/30 hover:text-[#F8FAFC] cursor-pointer disabled:opacity-45 tabular-nums"
                        >
                          {busy ? (
                            <Loader2 className="h-3 w-3 animate-spin text-[var(--accent-primary)]" />
                          ) : (
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: activeSpectrum.color }}
                            />
                          )}
                          <span>{STAGE_LABELS[stage]}</span>
                          {stats && (
                            <span className="text-[10px] text-[#93A1B8]">
                              {stats.solved}/{stats.total}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary CTA & Concise Linked Reigns Boss-Case Row */}
                <div className="space-y-3 border-t border-white/10 pt-3.5">
                  <div className="flex items-center gap-2.5">
                    <Button
                      variant={isMastered ? 'secondary' : 'primary'}
                      size="md"
                      disabled={loadingKey === launchAllKey}
                      onClick={() =>
                        void handleLaunchModule(activeCourse, mod, undefined, 0)
                      }
                      className="h-10 flex-1 rounded-full text-xs sm:text-sm"
                    >
                      {loadingKey === launchAllKey ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-current" strokeWidth={2} />
                      )}
                      <span>
                        {isMastered
                          ? 'Повторить урок'
                          : effectiveSolved > 0
                            ? 'Продолжить'
                            : 'Начать'}
                      </span>
                    </Button>

                    {linkedScenario && !isPrimaryScenarioLink && scenarioUnlocked && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenReignsScenario(linkedScenario.id)}
                        title={linkedScenario.title}
                        className="h-10 shrink-0 rounded-full px-3.5 gap-1.5 text-xs"
                      >
                        <SlidersHorizontal
                          className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                          strokeWidth={1.85}
                        />
                        <span>Кейс</span>
                      </Button>
                    )}
                  </div>

                  {linkedScenario && isPrimaryScenarioLink && (
                    <div className="space-y-1.5 border-t border-white/8 pt-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <SlidersHorizontal
                            className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                            strokeWidth={2}
                          />
                          <span className="truncate font-medium text-[#F8FAFC]">
                            Reigns: {linkedScenario.title}
                          </span>
                          {scenarioWon && (
                            <span className="font-mono text-[10px] font-semibold text-[var(--status-ok)]">
                              СДАН
                            </span>
                          )}
                        </div>

                        {scenarioUnlocked ? (
                          <button
                            type="button"
                            onClick={() => onOpenReignsScenario(linkedScenario.id)}
                            className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-semibold text-[var(--accent-primary)] hover:text-[var(--accent-bright)] cursor-pointer"
                          >
                            <span>Играть</span>
                            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEarlyUnlockScenario(linkedScenario.id)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--accent-primary)]/45 bg-[var(--accent-soft)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[#0B0D11] cursor-pointer tabular-nums"
                          >
                            <Lock className="h-3 w-3" strokeWidth={2} />
                            <Sun className="h-3 w-3" strokeWidth={2} />
                            <span>Открыть за {EARLY_UNLOCK_SCENARIO_COST} лк</span>
                          </button>
                        )}
                      </div>

                      {unlockNotice?.id === linkedScenario.id && (
                        <p
                          className={cn(
                            'text-xs',
                            unlockNotice.ok
                              ? 'text-[var(--status-ok)]'
                              : 'text-[var(--status-crit)]',
                          )}
                        >
                          {unlockNotice.text}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
