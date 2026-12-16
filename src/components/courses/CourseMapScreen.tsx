import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Cpu,
  Layers,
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
  getInstrumentArtifacts,
  getModuleSolvedCount,
} from '@/lib/motivation';
import { isScenarioUnlocked } from '@/lib/reignsEngine';
import { ArtifactSchematicSvg, CourseSchematicSvg } from '@/components/courses/CourseSvgSchematics';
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
  onOpenProfile,
}: CourseMapScreenProps) {
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>('base');
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [allQuestions, setAllQuestions] = useState<LuxQuestion[] | null>(null);
  const [unlockNotice, setUnlockNotice] = useState<{ id: string; text: string; ok: boolean } | null>(
    null,
  );

  // Preload question bank in background for stage-level solved counts without blocking initial render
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

  // Find next recommended incomplete module (prioritizing active course first, then all courses)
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

  // Precompute stage counts once questions chunk is loaded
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
  const activeCourseSolved = getCourseSolvedCount(userState.answeredQuestionIds, activeCourse.id);
  const activeCoursePct = Math.min(
    100,
    Math.round((activeCourseSolved / Math.max(1, activeCourse.totalQuestions)) * 100),
  );

  const artifacts = getInstrumentArtifacts(userState);
  const featuredArtifact = artifacts.find((a) => !a.unlocked) ?? artifacts[artifacts.length - 1];

  return (
    <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_304px] xl:items-start xl:gap-6">
      {/* Main Studio Stage */}
      <div className="min-w-0 space-y-5">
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
        />

        {/* Inline Daily Quests & Mistakes for < xl screens */}
        <div className="space-y-3 xl:hidden">
          <DailyQuestsPanel
            userState={userState}
            onClaimQuest={onClaimQuest}
            layout="inline"
          />

          {userState.mistakeIds.length > 0 && (
            <div className="tactile-card flex flex-wrap items-center justify-between gap-3 rounded-[12px] border-[var(--status-warn)]/45 p-3.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warn)]"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    Работа над ошибками
                  </div>
                  <div className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                    В очереди повторения: {userState.mistakeIds.length}
                  </div>
                </div>
              </div>

              <Button
                variant="primary"
                size="sm"
                disabled={loadingKey === 'mistakes'}
                onClick={() => void handleStartMistakes()}
              >
                {loadingKey === 'mistakes' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" strokeWidth={2} />
                )}
                <span>Отработать</span>
              </Button>
            </div>
          )}
        </div>

        {/* 5 Course Cartridges */}
        <section aria-label="Банки курсов и тренажёров" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <h2 className="font-[var(--font-display)] text-sm font-semibold uppercase tracking-[0.04em] text-[var(--text-primary)]">
                Контентные картриджи (5 банков)
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              43 модуля · 1 091 вопрос
            </span>
          </div>

          <div
            role="tablist"
            aria-label="Выбор курса"
            className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5"
          >
            {COURSES.map((course) => {
              const selected = course.id === selectedCourseId;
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
                  className={cn(
                    'relative flex flex-col justify-between overflow-hidden rounded-[12px] border p-3 text-left cursor-pointer',
                    selected
                      ? 'border-[var(--accent-primary)] bg-[var(--surface-card-elevated)] shadow-[inset_0_1px_0_rgba(255,255,255,0.09)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--border-reticle)] hover:bg-[var(--surface-card-elevated)]/70',
                  )}
                >
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[2.5px] bg-[var(--accent-primary)]"
                    />
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={cn(
                          'font-mono text-[10px] uppercase tracking-[0.08em]',
                          selected ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]',
                        )}
                      >
                        {course.kind === 'trainer' ? 'Тренажёр' : 'Курс'}
                      </span>
                      <div className="mt-0.5 font-[var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                        {course.shortTitle}
                      </div>
                    </div>
                    <CourseSchematicSvg courseId={course.id} active={selected} className="h-9 w-14 shrink-0" />
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[10px] tabular-nums">
                      <span className="text-[var(--text-secondary)]">
                        {solved} / {course.totalQuestions}
                      </span>
                      <span
                        className={cn(
                          'font-semibold',
                          pct >= 100
                            ? 'text-[var(--status-ok)]'
                            : selected
                              ? 'text-[var(--accent-primary)]'
                              : 'text-[var(--text-muted)]',
                        )}
                      >
                        {pct}%
                      </span>
                    </div>
                    <Progress value={pct} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Course Header & Bento Grid of Modules */}
        <section aria-label={`Модули курса ${activeCourse.title}`} className="space-y-3.5">
          <div className="instrument-panel flex flex-col justify-between gap-3 rounded-[14px] p-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={activeCourse.kind === 'trainer' ? 'accent' : 'neutral'}>
                  {activeCourse.kind === 'trainer' ? 'Тренажёр формул' : 'Теория и расчёт'}
                </Badge>
                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  {activeCourse.modules.length} модулей · {activeCourse.totalQuestions} заданий
                </span>
              </div>
              <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
                {activeCourse.title}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">{activeCourse.subtitle}</p>
            </div>

            <div className="min-w-[180px] space-y-1.5 sm:text-right">
              <div className="flex items-center justify-between gap-3 font-mono text-[11px] tabular-nums sm:justify-end">
                <span className="text-[var(--text-muted)]">ОСВОЕНО</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {activeCourseSolved} / {activeCourse.totalQuestions} ({activeCoursePct}%)
                </span>
              </div>
              <Progress value={activeCoursePct} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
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
              const isInProgress =
                !isMastered &&
                (effectiveSolved > 0 || userState.completedModules.includes(modKey));
              const pct = Math.min(
                100,
                Math.round((effectiveSolved / Math.max(1, mod.questionCount)) * 100),
              );

              const linkedScenario = mod.linkedScenarioId
                ? REIGNS_SCENARIOS.find((s) => s.id === mod.linkedScenarioId)
                : undefined;
              // Show full boss-case card on the primary unlock module (or first linked module)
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
              const segments = 5;
              const filledSegments = Math.round((pct / 100) * segments);

              return (
                <motion.article
                  key={modKey}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 380,
                    damping: 32,
                    delay: Math.min(idx * 0.025, 0.2),
                  }}
                  className={cn(
                    'tactile-card flex flex-col justify-between rounded-[14px] p-4 space-y-3.5',
                    isMastered && 'border-[var(--status-ok)]/35',
                  )}
                >
                  <div className="space-y-3">
                    {/* Top Row: Large Index + Status Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border font-mono text-sm font-bold tabular-nums',
                            isMastered
                              ? 'border-[var(--status-ok)]/40 bg-[var(--status-ok-soft)] text-[var(--status-ok)]'
                              : isInProgress
                                ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)]',
                          )}
                        >
                          {String(mod.moduleNumber).padStart(2, '0')}
                        </div>
                        <div className="min-w-0">
                          <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)] tabular-nums">
                            Модуль {String(mod.moduleNumber).padStart(2, '0')} · {mod.questionCount}{' '}
                            задач
                          </div>
                          <h3 className="mt-0.5 text-sm font-semibold leading-snug text-[var(--text-primary)]">
                            {mod.title}
                          </h3>
                        </div>
                      </div>

                      {isMastered ? (
                        <Badge variant="ok" className="shrink-0 gap-1">
                          <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                          <span>ОСВОЕНО</span>
                        </Badge>
                      ) : isInProgress ? (
                        <Badge variant="accent" className="shrink-0">
                          В РАБОТЕ
                        </Badge>
                      ) : (
                        <Badge variant="neutral" className="shrink-0">
                          ДОСТУПЕН
                        </Badge>
                      )}
                    </div>

                    {/* Segmented Calibration Progress */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                        <span className="text-[var(--text-muted)]">
                          решено {effectiveSolved} / {mod.questionCount}
                        </span>
                        <span className="font-semibold text-[var(--text-primary)]">{pct}%</span>
                      </div>
                      <div
                        aria-hidden="true"
                        className="grid grid-cols-5 gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-1"
                      >
                        {Array.from({ length: segments }, (_, sIdx) => (
                          <span
                            key={sIdx}
                            className={cn(
                              'h-1.5 rounded-[2px] transition-colors',
                              sIdx < filledSegments
                                ? isMastered
                                  ? 'bg-[var(--status-ok)]'
                                  : 'bg-[var(--accent-primary)]'
                                : 'bg-[var(--surface-panel)]',
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Training Stage Pills */}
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
                            className="inline-flex min-h-7 items-center gap-1.5 rounded-[7px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-2.5 py-1 font-mono text-[11px] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-45 tabular-nums"
                          >
                            {busy ? (
                              <Loader2 className="h-3 w-3 animate-spin text-[var(--accent-primary)]" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)]" />
                            )}
                            <span>{STAGE_LABELS[stage]}</span>
                            {stats && (
                              <span className="text-[10px] text-[var(--text-muted)]">
                                {stats.solved}/{stats.total}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* Linked Boss-Case Callout */}
                    {linkedScenario && isPrimaryScenarioLink && (
                      <div className="rounded-[10px] border border-[var(--accent-primary)]/35 bg-[var(--surface-panel)] p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-primary)]">
                            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Босс-кейс объекта</span>
                          </div>
                          {scenarioWon ? (
                            <Badge variant="ok">СДАН</Badge>
                          ) : scenarioUnlocked ? (
                            <Badge variant="accent">ОТКРЫТ</Badge>
                          ) : (
                            <Badge variant="neutral" className="gap-1">
                              <Lock className="h-2.5 w-2.5" strokeWidth={1.75} />
                              <span>ЗАКРЫТ</span>
                            </Badge>
                          )}
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-[var(--text-primary)]">
                            {linkedScenario.title}
                          </div>
                          <div className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                            {linkedScenario.location} · +{linkedScenario.rewardXp} XP / +
                            {linkedScenario.rewardLux} лк
                          </div>
                        </div>

                        {scenarioUnlocked ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onOpenReignsScenario(linkedScenario.id)}
                            className="w-full h-8 text-xs justify-between"
                          >
                            <span>Запустить симулятор Reigns</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                          </Button>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] text-[var(--text-muted)]">
                              Пройдите модуль или откройте досрочно:
                            </span>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleEarlyUnlockScenario(linkedScenario.id)}
                              className="h-8 gap-1.5 font-mono text-xs tabular-nums"
                            >
                              <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                              <span>Открыть за {EARLY_UNLOCK_SCENARIO_COST} лк</span>
                            </Button>
                          </div>
                        )}

                        {unlockNotice?.id === linkedScenario.id && (
                          <p
                            className={cn(
                              'text-[11px]',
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

                  {/* Module Primary CTA */}
                  <div className="flex items-center gap-2 border-t border-[var(--border-hairline)] pt-3">
                    <Button
                      variant={isMastered ? 'secondary' : 'primary'}
                      size="sm"
                      disabled={loadingKey === launchAllKey}
                      onClick={() =>
                        void handleLaunchModule(activeCourse, mod, undefined, 0)
                      }
                      className="flex-1"
                    >
                      {loadingKey === launchAllKey ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Play className="h-3.5 w-3.5" strokeWidth={2} />
                      )}
                      <span>
                        {isMastered
                          ? 'Повторить микроурок'
                          : effectiveSolved > 0
                            ? 'Продолжить модуль'
                            : 'Начать микроурок'}
                      </span>
                    </Button>

                    {linkedScenario && !isPrimaryScenarioLink && scenarioUnlocked && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onOpenReignsScenario(linkedScenario.id)}
                        title={linkedScenario.title}
                        className="shrink-0 gap-1"
                      >
                        <SlidersHorizontal
                          className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                          strokeWidth={1.75}
                        />
                        <span>Кейс</span>
                      </Button>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        </section>
      </div>

      {/* Right Sticky Telemetry Column (Wide Desktop xl: >= 1280px) */}
      <aside
        aria-label="Панель телеметрии и контрактов"
        className="hidden xl:block sticky top-5 space-y-4"
      >
        <DailyQuestsPanel
          userState={userState}
          onClaimQuest={onClaimQuest}
          layout="rail"
        />

        {/* Mistake Queue Telemetry */}
        <section className="tactile-card rounded-[14px] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={cn(
                  'h-4 w-4',
                  userState.mistakeIds.length > 0
                    ? 'text-[var(--status-warn)]'
                    : 'text-[var(--status-ok)]',
                )}
                strokeWidth={1.75}
              />
              <h2 className="font-[var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                Журнал ошибок
              </h2>
            </div>
            <Badge variant={userState.mistakeIds.length > 0 ? 'warn' : 'ok'}>
              {userState.mistakeIds.length} шт.
            </Badge>
          </div>

          {userState.mistakeIds.length > 0 ? (
            <>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Задания с ошибками собраны в отдельный калибровочный сет для закрепления формул.
              </p>
              <Button
                variant="secondary"
                size="sm"
                disabled={loadingKey === 'mistakes'}
                onClick={() => void handleStartMistakes()}
                className="w-full"
              >
                {loadingKey === 'mistakes' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={2} />
                )}
                <span>Запустить разбор ({userState.mistakeIds.length})</span>
              </Button>
            </>
          ) : (
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Очередь повторения пуста — все решённые задания откалиброваны без долгов.
            </p>
          )}
        </section>

        {/* Next Collectible Instrument Artifact Preview */}
        {featuredArtifact && (
          <section className="tactile-card rounded-[14px] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
                <h2 className="font-[var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
                  Приборный допуск
                </h2>
              </div>
              <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {artifacts.filter((a) => a.unlocked).length} / {artifacts.length}
              </span>
            </div>

            <div className="rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-2.5">
              <ArtifactSchematicSvg
                artifactId={featuredArtifact.id}
                unlocked={featuredArtifact.unlocked}
                className="h-16 w-full"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase text-[var(--accent-primary)]">
                  {featuredArtifact.code} · {featuredArtifact.unitTag}
                </span>
                <Badge variant={featuredArtifact.unlocked ? 'ok' : 'neutral'}>
                  {featuredArtifact.unlocked ? 'ДОПУСК ПОЛУЧЕН' : 'ЗАКРЫТ'}
                </Badge>
              </div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {featuredArtifact.title}
              </div>
              <p className="text-[11px] leading-snug text-[var(--text-secondary)]">
                {featuredArtifact.conditionLabel}
              </p>
            </div>

            {onOpenProfile && (
              <Button
                variant="outline"
                size="sm"
                onClick={onOpenProfile}
                className="w-full h-8 text-xs justify-between"
              >
                <span>Открыть витрину приборов</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              </Button>
            )}
          </section>
        )}
      </aside>
    </div>
  );
}
