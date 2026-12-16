import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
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

// Strict Kelvin-range course spectrum (zero forbidden colors)
const COURSE_SPECTRUM: Record<
  CourseId,
  { color: string; indicator: string }
> = {
  base: {
    color: '#7DD3FC',
    indicator: 'bg-[#7DD3FC]',
  },
  formulas: {
    color: '#FFB347',
    indicator: 'bg-[#FFB347]',
  },
  part2: {
    color: '#F5F7FA',
    indicator: 'bg-[#F5F7FA]',
  },
  part3: {
    color: '#2FD08F',
    indicator: 'bg-[#2FD08F]',
  },
  part4: {
    color: '#E5A93C',
    indicator: 'bg-[#E5A93C]',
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

  // Determine the first unfinished module in the active course for the highlighted path medallion
  const activeModuleNumber = useMemo(() => {
    const nextUnfinished = activeCourse.modules.find((m) => {
      const solved = getModuleSolvedCount(
        userState.answeredQuestionIds,
        activeCourse.id,
        m.moduleNumber,
      );
      const legacyDone =
        solved === 0 &&
        userState.completedModules.includes(`${activeCourse.id}:${m.moduleNumber}`);
      return !legacyDone && solved < m.questionCount;
    });
    return nextUnfinished?.moduleNumber ?? activeCourse.modules[0]?.moduleNumber ?? 1;
  }, [activeCourse, userState.answeredQuestionIds, userState.completedModules]);

  const firstUnlockedScenario =
    REIGNS_SCENARIOS.find((s) => isScenarioUnlocked(s, userState)) ?? REIGNS_SCENARIOS[0];

  return (
    <div className="space-y-8">
      {/* Brilliant Hero with WebGL KelvinLightSphere & Live Dilemma */}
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

      {/* Collapsible Daily Quests Ribbon */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-white/[0.09] bg-[#14171B] px-4 py-2.5">
          <button
            type="button"
            aria-expanded={questsExpanded}
            onClick={() => setQuestsExpanded((prev) => !prev)}
            className="flex flex-1 items-center justify-between gap-3 text-left cursor-pointer min-w-[200px]"
          >
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="h-4 w-4 text-[#FFB347]" strokeWidth={1.75} />
              <span className="text-sm font-semibold text-[#F5F7FA]">
                Задания дня ({completedQuestsCount}/{dailyQuests.length})
              </span>
              {claimableQuestsCount > 0 && (
                <span className="inline-flex items-center rounded-full bg-[#2FD08F] px-2 py-0.5 font-mono text-[10px] font-bold text-[#0E1012] tabular-nums">
                  +{claimableQuestsCount} к выдаче
                </span>
              )}
            </div>
            <ChevronDown
              className={cn(
                'h-4 w-4 text-[#B8C1CC] transition-transform duration-200',
                questsExpanded && 'rotate-180 text-[#FFB347]',
              )}
              strokeWidth={1.75}
            />
          </button>

          {userState.mistakeIds.length > 0 && (
            <button
              type="button"
              disabled={loadingKey === 'mistakes'}
              onClick={() => void handleStartMistakes()}
              className="inline-flex h-8 items-center gap-1.5 rounded-[10px] border border-[#E5534B]/45 bg-[#E5534B]/14 px-3 font-mono text-xs font-semibold text-[#F5F7FA] hover:border-[#E5534B] cursor-pointer tabular-nums"
            >
              {loadingKey === 'mistakes' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5534B]" strokeWidth={1.75} />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-[#E5534B]" strokeWidth={1.75} />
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

      {/* Brilliant Course Selector & Interactive Learning Path */}
      <section aria-label="Банки курсов и тренажёров" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2 border-b border-white/[0.08] pb-4 text-left">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7DD3FC]">
              МАРШРУТ ОБУЧЕНИЯ
            </div>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-[-0.02em] text-[#F5F7FA]">
              Пять курсов светотехники
            </h2>
          </div>
          <span className="font-mono text-xs text-[#B8C1CC] tabular-nums">
            43 модуля · 1 091 задание
          </span>
        </div>

        {/* 5 Kelvin-Tinted Course Tabs with Spring layoutId Indicator */}
        <div
          role="tablist"
          aria-label="Выбор курса"
          className="flex gap-2 overflow-x-auto pb-1"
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
                className={cn(
                  'relative flex min-w-[168px] shrink-0 flex-1 items-center justify-between gap-3 rounded-[12px] border px-4 py-2.5 text-left cursor-pointer',
                  selected
                    ? 'border-white/[0.18] text-[#F5F7FA]'
                    : 'border-white/[0.08] bg-[#14171B] text-[#B8C1CC] hover:border-white/[0.16] hover:text-[#F5F7FA]',
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="active-course-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="pointer-events-none absolute inset-0 rounded-[11px] bg-[#1B1F26] border-b-[3px] border-b-[#FFB347]"
                  />
                )}

                <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: spectrum.color }}
                  />
                  <span className="truncate font-display text-sm font-semibold">
                    {course.shortTitle}
                  </span>
                </div>

                <span
                  className="relative z-10 shrink-0 font-mono text-xs font-semibold tabular-nums"
                  style={{ color: selected ? spectrum.color : '#B8C1CC' }}
                >
                  {pct}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Course Editorial Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 text-left sm:flex-row sm:items-end">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.1em]">
              <span style={{ color: activeSpectrum.color }} className="font-semibold">
                {activeCourse.kind === 'trainer' ? 'ТРЕНАЖЁР ФОРМУЛ' : 'КУРС'}
              </span>
              <span className="text-white/25">·</span>
              <span className="text-[#B8C1CC] tabular-nums">
                {activeCourse.modules.length} модулей · {activeCourse.totalQuestions} заданий
              </span>
            </div>
            <h3 className="font-display text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#F5F7FA]">
              {activeCourse.title}
            </h3>
            <p className="max-w-2xl text-sm text-[#B8C1CC]">{activeCourse.subtitle}</p>
          </div>

          <div className="min-w-[200px] space-y-2 sm:text-right">
            <div className="flex items-center justify-between gap-3 font-mono text-xs tabular-nums sm:justify-end">
              <span className="text-[#B8C1CC]">Освоено</span>
              <span className="font-semibold text-[#F5F7FA]">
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

        {/* Brilliant Learning Path (Continuous Vertical Luminous Trajectory + Checkpoints) */}
        <div
          data-testid="learning-path"
          className="relative mx-auto max-w-4xl space-y-4 pl-14 sm:pl-16"
        >
          {/* Continuous Vertical Track Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-7 bottom-7 left-[22px] sm:left-[23px] w-[2px] bg-white/[0.10]"
          />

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
            const isCurrentActive = mod.moduleNumber === activeModuleNumber && !isMastered;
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

            // SVG progress ring geometry (r = 18, circumference ≈ 113.1)
            const ringR = 18;
            const ringC = 2 * Math.PI * ringR;
            const ringOffset = ringC * (1 - pct / 100);
            const ringStroke = isMastered
              ? '#2FD08F'
              : isCurrentActive
                ? '#FFB347'
                : activeSpectrum.color;

            return (
              <div key={modKey} className="space-y-4">
                <motion.article
                  data-testid={`learning-path-node-${mod.moduleNumber}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 380,
                    damping: 32,
                    delay: Math.min(idx * 0.02, 0.14),
                  }}
                  className="relative"
                >
                  {/* Step Medallion with SVG Progress Ring */}
                  <div
                    aria-hidden="true"
                    className={cn(
                      'absolute -left-14 sm:-left-16 top-5 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-[#0E1012]',
                      isCurrentActive && 'ring-2 ring-[#FFB347]/65 ring-offset-2 ring-offset-[#0E1012]',
                    )}
                  >
                    <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
                      <circle
                        cx="22"
                        cy="22"
                        r={ringR}
                        fill="#14171B"
                        stroke="rgba(255,255,255,0.12)"
                        strokeWidth="2.5"
                      />
                      <circle
                        cx="22"
                        cy="22"
                        r={ringR}
                        fill="none"
                        stroke={ringStroke}
                        strokeWidth="2.75"
                        strokeLinecap="round"
                        strokeDasharray={ringC}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-bold tabular-nums">
                      {isMastered ? (
                        <Check className="h-4 w-4 text-[#2FD08F]" strokeWidth={1.75} />
                      ) : (
                        <span className={isCurrentActive ? 'text-[#FFB347]' : 'text-[#F5F7FA]'}>
                          {String(mod.moduleNumber).padStart(2, '0')}
                        </span>
                      )}
                    </span>
                  </div>

                  {/* Single Clean Brilliant Module Card (Zero Nested Cards) */}
                  <div
                    className={cn(
                      'brilliant-card rounded-[16px] p-5 text-left space-y-4',
                      isCurrentActive && 'border-[#FFB347]/45',
                      isMastered && 'border-[#2FD08F]/35',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] tabular-nums">
                          <span
                            className="font-bold"
                            style={{
                              color: isMastered
                                ? '#2FD08F'
                                : isCurrentActive
                                  ? '#FFB347'
                                  : activeSpectrum.color,
                            }}
                          >
                            ШАГ {String(mod.moduleNumber).padStart(2, '0')}
                          </span>
                          <span className="text-white/25">·</span>
                          <span className="text-[#B8C1CC]">{mod.questionCount} задач</span>
                          {isCurrentActive && (
                            <>
                              <span className="text-white/25">·</span>
                              <span className="text-[#FFB347]">ТЕКУЩИЙ</span>
                            </>
                          )}
                        </div>
                        <h4 className="font-display text-base sm:text-lg font-semibold leading-snug text-[#F5F7FA]">
                          {mod.title}
                        </h4>
                      </div>

                      {isMastered && (
                        <Badge variant="ok" className="shrink-0">
                          ГОТОВО
                        </Badge>
                      )}
                    </div>

                    {/* Progress Row */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                        <span className="text-[#B8C1CC]">
                          Решено {effectiveSolved} / {mod.questionCount}
                        </span>
                        <span className="font-semibold text-[#F5F7FA]">{pct}%</span>
                      </div>
                      <Progress
                        value={pct}
                        showTicks={false}
                        indicatorClassName={
                          isMastered ? 'bg-[#2FD08F]' : activeSpectrum.indicator
                        }
                        className="h-1.5 rounded-full"
                      />
                    </div>

                    {/* Stage Chips + Primary 3D Start Button */}
                    <div className="flex flex-col gap-3 border-t border-white/[0.08] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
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
                              className="inline-flex h-7 items-center gap-1.5 rounded-[8px] border border-white/[0.09] bg-[#0E1012] px-2.5 font-mono text-[11px] text-[#B8C1CC] hover:border-white/[0.22] hover:text-[#F5F7FA] cursor-pointer disabled:opacity-45 tabular-nums"
                            >
                              {busy ? (
                                <Loader2
                                  className="h-3 w-3 animate-spin text-[#FFB347]"
                                  strokeWidth={1.75}
                                />
                              ) : (
                                <span
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ backgroundColor: activeSpectrum.color }}
                                />
                              )}
                              <span>{STAGE_LABELS[stage]}</span>
                              {stats && (
                                <span className="text-[10px] text-[#8490A0]">
                                  {stats.solved}/{stats.total}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {linkedScenario && !isPrimaryScenarioLink && scenarioUnlocked && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onOpenReignsScenario(linkedScenario.id)}
                            title={linkedScenario.title}
                            className="h-10 rounded-[10px] px-3 gap-1.5 text-xs"
                          >
                            <SlidersHorizontal
                              className="h-3.5 w-3.5 text-[#7DD3FC]"
                              strokeWidth={1.75}
                            />
                            <span>Кейс</span>
                          </Button>
                        )}

                        <Button
                          variant={isMastered ? 'secondary' : 'primary'}
                          size="sm"
                          disabled={loadingKey === launchAllKey}
                          onClick={() =>
                            void handleLaunchModule(activeCourse, mod, undefined, 0)
                          }
                          className="h-10 rounded-[12px] px-4 text-xs sm:text-sm"
                        >
                          {loadingKey === launchAllKey ? (
                            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                          ) : (
                            <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
                          )}
                          <span>
                            {isMastered
                              ? 'Повторить'
                              : effectiveSolved > 0
                                ? 'Продолжить'
                                : 'Начать'}
                          </span>
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.article>

                {/* Dedicated Reigns Checkpoint Node directly on the Learning Path */}
                {linkedScenario && isPrimaryScenarioLink && (
                  <div
                    data-testid={`learning-path-checkpoint-${linkedScenario.id}`}
                    className="relative"
                  >
                    <div
                      aria-hidden="true"
                      className="absolute -left-14 sm:-left-16 top-4 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-[12px] border border-[#FFB347]/55 bg-[#1B1F26]"
                    >
                      <SlidersHorizontal
                        className="h-4 w-4 text-[#FFB347]"
                        strokeWidth={1.75}
                      />
                    </div>

                    <div className="brilliant-card rounded-[16px] border-[#FFB347]/35 px-5 py-4 text-left space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FFB347]">
                            <span>ЧЕКПОИНТ REIGNS</span>
                            {scenarioWon && (
                              <span className="text-[#2FD08F]">· СДАН</span>
                            )}
                          </div>
                          <div className="font-display text-sm sm:text-base font-semibold text-[#F5F7FA]">
                            {linkedScenario.title}
                          </div>
                        </div>

                        {scenarioUnlocked ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onOpenReignsScenario(linkedScenario.id)}
                            className="h-9 rounded-[10px] px-3.5 text-xs"
                          >
                            <span>Играть</span>
                            <ArrowUpRight className="h-3.5 w-3.5 text-[#FFB347]" strokeWidth={1.75} />
                          </Button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleEarlyUnlockScenario(linkedScenario.id)}
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[#FFB347]/45 border-b-[3px] border-b-[#7A4D0D] bg-[#FFB347]/14 px-3 font-mono text-xs font-semibold text-[#FFB347] hover:bg-[#FFB347] hover:text-[#0E1012] cursor-pointer active:translate-y-[2px] tabular-nums"
                          >
                            <Lock className="h-3 w-3" strokeWidth={1.75} />
                            <Sun className="h-3 w-3" strokeWidth={1.75} />
                            <span>Открыть за {EARLY_UNLOCK_SCENARIO_COST} лк</span>
                          </button>
                        )}
                      </div>

                      {unlockNotice?.id === linkedScenario.id && (
                        <p
                          className={cn(
                            'text-xs',
                            unlockNotice.ok ? 'text-[#2FD08F]' : 'text-[#E5534B]',
                          )}
                        >
                          {unlockNotice.text}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
