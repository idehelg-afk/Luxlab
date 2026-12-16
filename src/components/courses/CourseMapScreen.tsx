import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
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
import { getScenarioUnlockProgress, isScenarioUnlocked } from '@/lib/reignsEngine';
import { formatDateKey } from '@/lib/storage';
import SpotlightCard from '@/components/SpotlightCard';
import { CourseSchematicSvg } from '@/components/courses/CourseSvgSchematics';
import { DailyQuestsPanel } from '@/components/courses/DailyQuestsPanel';
import { type KelvinPreset, OpticalBenchHero } from '@/components/courses/OpticalBenchHero';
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
  restoration: 'Восстановление',
  trap: 'Ловушки',
};

const STAGE_FILTERS: Array<{ id: 'all' | TrainingStage; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'theory', label: 'Теория' },
  { id: 'recognition', label: 'Узнавание' },
  { id: 'restoration', label: 'Восстановление' },
  { id: 'trap', label: 'Ловушки' },
];

// Strict v5 Light Studio Kelvin course accents
const COURSE_SPECTRUM: Record<
  CourseId,
  { color: string; spotlight: string; indicator: string; ring: string; tagBg: string }
> = {
  base: {
    color: '#0284C7',
    spotlight: '#0284C7',
    indicator: 'bg-[#0284C7]',
    ring: 'ring-[#0284C7]/45',
    tagBg: 'bg-[#0284C7]/10 text-[#0284C7] border-[#0284C7]/25',
  },
  formulas: {
    color: '#D97706',
    spotlight: '#F59E0B',
    indicator: 'bg-[#F59E0B]',
    ring: 'ring-[#F59E0B]/55',
    tagBg: 'bg-[#F59E0B]/14 text-[#B45309] border-[#F59E0B]/35',
  },
  part2: {
    color: '#111317',
    spotlight: '#334155',
    indicator: 'bg-[#111317]',
    ring: 'ring-[#111317]/35',
    tagBg: 'bg-[#EFECE4] text-[#111317] border-[#111317]/15',
  },
  part3: {
    color: '#16A34A',
    spotlight: '#16A34A',
    indicator: 'bg-[#16A34A]',
    ring: 'ring-[#16A34A]/45',
    tagBg: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
  },
  part4: {
    color: '#0284C7',
    spotlight: '#0284C7',
    indicator: 'bg-[#0284C7]',
    ring: 'ring-[#0284C7]/45',
    tagBg: 'bg-[#0284C7]/10 text-[#0284C7] border-[#0284C7]/25',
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
  activeKelvin?: KelvinPreset;
  onKelvinChange?: (k: KelvinPreset) => void;
  onStartMistakes?: () => void;
  busyMistakes?: boolean;
}

export function CourseMapScreen({
  userState,
  onStartLesson,
  onOpenReignsScenario,
  onClaimQuest,
  onUnlockScenarioWithLux,
  activeKelvin,
  onKelvinChange,
  onStartMistakes: onStartMistakesProp,
  busyMistakes: busyMistakesProp,
}: CourseMapScreenProps) {
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>('base');
  const [activeStageFilter, setActiveStageFilter] = useState<'all' | TrainingStage>('all');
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
  const overallPct = Math.min(
    100,
    Math.round((totalSolvedAllCourses / Math.max(1, totalQuestionsAllCourses)) * 100),
  );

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

  const handleInternalStartMistakes = async () => {
    if (userState.mistakeIds.length === 0) return;
    setLoadingKey('mistakes');
    try {
      const qs = await loadQuestionsByIds(userState.mistakeIds);
      if (qs.length === 0) return;
      const chunks = splitIntoLessons(qs);
      const chosen = chunks[0] ?? qs.slice(0, 8);
      onStartLesson({
        title: 'Работа над ошибками',
        subtitle: `Калибровка сложных заданий (${chosen.length} шт.)`,
        questions: chosen,
      });
    } finally {
      setLoadingKey(null);
    }
  };

  const handleStartMistakes = () => {
    if (onStartMistakesProp) {
      onStartMistakesProp();
      return;
    }
    void handleInternalStartMistakes();
  };

  const busyMistakes = busyMistakesProp ?? loadingKey === 'mistakes';

  const handleOpenFormulaTrainer = () => {
    const formulaCourse = COURSES.find((c) => c.id === 'formulas');
    if (!formulaCourse) return;
    setSelectedCourseId('formulas');
    setActiveStageFilter('all');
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

  const activeModule = useMemo(() => {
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
    return nextUnfinished ?? activeCourse.modules[0];
  }, [activeCourse, userState.answeredQuestionIds, userState.completedModules]);

  const activeModuleNumber = activeModule?.moduleNumber ?? 1;

  // Filter modules when a specific stage filter is active
  const visibleModules = useMemo(() => {
    if (activeStageFilter === 'all') return activeCourse.modules;
    return activeCourse.modules.filter((m) => m.stages.includes(activeStageFilter));
  }, [activeCourse.modules, activeStageFilter]);

  const courseLinkedScenario = useMemo(() => {
    const scenarioId = activeCourse.modules.find((m) => m.linkedScenarioId)?.linkedScenarioId;
    if (scenarioId) {
      const found = REIGNS_SCENARIOS.find((s) => s.id === scenarioId);
      if (found) return found;
    }
    return REIGNS_SCENARIOS.find((s) => s.unlockCourseId === activeCourse.id) ?? REIGNS_SCENARIOS[0];
  }, [activeCourse]);

  const firstUnlockedScenario =
    REIGNS_SCENARIOS.find((s) => isScenarioUnlocked(s, userState)) ?? REIGNS_SCENARIOS[0];

  const courseBossProgress = courseLinkedScenario
    ? getScenarioUnlockProgress(courseLinkedScenario, userState)
    : null;
  const courseScenarioUnlocked = courseBossProgress?.unlocked ?? false;
  const courseScenarioWon = courseLinkedScenario
    ? userState.completedScenarioIds.includes(courseLinkedScenario.id)
    : false;
  const courseBossPct = courseBossProgress
    ? Math.min(
        100,
        Math.round((courseBossProgress.completed / Math.max(1, courseBossProgress.total)) * 100),
      )
    : 0;

  const handleSelectCourse = (courseId: CourseId) => {
    setSelectedCourseId(courseId);
    setActiveStageFilter('all');
  };

  return (
    <div className="space-y-12 lg:space-y-16">
      {/* 1. Light Studio Hero + Dark Optical Laboratory */}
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
        busySecondary={busyMistakes}
        onContinueShift={() =>
          void handleLaunchModule(recommended.course, recommended.mod)
        }
        onStartMistakes={handleStartMistakes}
        onOpenFormulaTrainer={handleOpenFormulaTrainer}
        onOpenReigns={() => onOpenReignsScenario(firstUnlockedScenario.id)}
        kelvin={activeKelvin}
        onKelvinChange={onKelvinChange}
      />

      {/* 2. Wide Bento Status + Collapsible Daily Quests Bar */}
      <section aria-label="Статус прогресса и задания дня" className="space-y-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Overall Progress & Quick Resume Card */}
          <div className="studio-card flex flex-col justify-between gap-4 rounded-[20px] p-5 text-left sm:flex-row sm:items-center lg:col-span-5">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#8B93A1] tabular-nums">
                <span>ОБЩИЙ ПРОГРЕСС СТУДИИ</span>
                <span className="font-semibold text-[#111317]">{overallPct}%</span>
              </div>
              <Progress value={overallPct} showTicks={false} className="h-2 rounded-full" />
              <div className="flex items-center justify-between gap-2 text-xs text-[#5A6270] tabular-nums">
                <span className="truncate">
                  Далее: М{String(recommended.mod.moduleNumber).padStart(2, '0')} · {recommended.course.shortTitle}
                </span>
                <span className="shrink-0 font-mono">
                  {totalSolvedAllCourses} / {totalQuestionsAllCourses}
                </span>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              disabled={
                loadingKey ===
                `${recommended.course.id}:${recommended.mod.moduleNumber}:all:0`
              }
              onClick={() => void handleLaunchModule(recommended.course, recommended.mod)}
              className="h-10 shrink-0 rounded-[12px] px-4 text-xs"
            >
              <Play className="h-3.5 w-3.5 fill-current text-[#D97706]" strokeWidth={1.75} />
              <span>Продолжить</span>
            </Button>
          </div>

          {/* Daily Quests Trigger + Mistakes Quick Action */}
          <div className="studio-card flex flex-wrap items-center justify-between gap-3 rounded-[20px] px-5 py-4 lg:col-span-7">
            <button
              type="button"
              aria-expanded={questsExpanded}
              onClick={() => setQuestsExpanded((prev) => !prev)}
              className="flex min-w-[200px] flex-1 items-center justify-between gap-3 text-left cursor-pointer"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-[#F59E0B]/30 bg-[#F59E0B]/12">
                  <ClipboardCheck className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
                </span>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-semibold text-[#111317]">
                      Задания дня ({completedQuestsCount}/{dailyQuests.length})
                    </span>
                    {claimableQuestsCount > 0 && (
                      <span className="inline-flex items-center rounded-full bg-[#16A34A] px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">
                        +{claimableQuestsCount} к выдаче
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#5A6270]">
                    Выполняйте инженерные контракты и получайте Люксы и XP
                  </p>
                </div>
              </div>
              <ChevronDown
                className={cn(
                  'h-4 w-4 shrink-0 text-[#5A6270] transition-transform duration-200',
                  questsExpanded && 'rotate-180 text-[#D97706]',
                )}
                strokeWidth={1.75}
              />
            </button>

            {userState.mistakeIds.length > 0 && (
              <button
                type="button"
                disabled={busyMistakes}
                onClick={handleStartMistakes}
                className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border border-[#DC2626]/30 bg-[#DC2626]/[0.08] px-3.5 font-mono text-xs font-semibold text-[#DC2626] hover:bg-[#DC2626]/14 cursor-pointer tabular-nums"
              >
                {busyMistakes ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>Ошибки ({userState.mistakeIds.length})</span>
              </button>
            )}
          </div>
        </div>

        {questsExpanded && (
          <DailyQuestsPanel
            userState={userState}
            onClaimQuest={onClaimQuest}
            layout="inline"
          />
        )}
      </section>

      {/* 3. «Пять курсов светотехники» Asymmetric Bento Grid + 2-Column Module Map */}
      <section aria-label="Банки курсов и тренажёров" className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#111317]/[0.08] pb-5 text-left">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#0284C7]">
              ПРОГРАММА ОБУЧЕНИЯ
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111317]">
              Пять курсов светотехники
            </h2>
          </div>
          <span className="font-mono text-xs text-[#5A6270] tabular-nums">
            43 модуля · 1 091 задание
          </span>
        </div>

        {/* Asymmetric 6-Column Bento Grid: Top 2 wide (col-span-3), Bottom 3 (col-span-2) */}
        <div
          role="tablist"
          aria-label="Выбор курса"
          className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-6"
        >
          {COURSES.map((course, idx) => {
            const selected = course.id === selectedCourseId;
            const spectrum = COURSE_SPECTRUM[course.id];
            const solved = getCourseSolvedCount(userState.answeredQuestionIds, course.id);
            const pct = Math.min(
              100,
              Math.round((solved / Math.max(1, course.totalQuestions)) * 100),
            );
            const isTopFeature = idx < 2;

            return (
              <SpotlightCard
                key={course.id}
                theme="light"
                spotlightColor={spectrum.spotlight}
                intensity={0.22}
                borderGlow={0.85}
                className={cn(
                  'transition-all duration-200',
                  isTopFeature ? 'lg:col-span-3' : 'lg:col-span-2',
                  selected && `ring-2 ${spectrum.ring}`,
                )}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectCourse(course.id)}
                  className="flex h-full w-full flex-col justify-between gap-5 p-5 sm:p-6 text-left cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em]">
                        <span
                          className={cn(
                            'inline-flex items-center rounded-[7px] border px-2 py-0.5 font-semibold',
                            spectrum.tagBg,
                          )}
                        >
                          {course.kind === 'trainer' ? 'ТРЕНАЖЁР' : `КУРС 0${idx + 1}`}
                        </span>
                        <span className="text-[#8B93A1] tabular-nums">
                          {course.modules.length} мод. · {course.totalQuestions} зад.
                        </span>
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-bold leading-snug tracking-[-0.02em] text-[#111317]">
                        {course.shortTitle}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#5A6270] line-clamp-2">
                        {course.subtitle}
                      </p>
                    </div>

                    <div className="shrink-0 rounded-[12px] border border-[#111317]/[0.06] bg-[#F7F6F2] p-2">
                      <CourseSchematicSvg
                        courseId={course.id}
                        active={selected}
                        surface="light"
                        className={isTopFeature ? 'h-12 w-20' : 'h-10 w-16'}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                      <span className="text-[#5A6270]">
                        {solved} / {course.totalQuestions}
                      </span>
                      <span
                        className="font-semibold"
                        style={{ color: selected ? spectrum.color : '#111317' }}
                      >
                        {pct}%
                      </span>
                    </div>
                    <Progress
                      value={pct}
                      showTicks={false}
                      indicatorClassName={spectrum.indicator}
                      className="h-1.5 rounded-full"
                    />
                  </div>
                </button>
              </SpotlightCard>
            );
          })}
        </div>

        {/* 4. 2-Column Course Module Map (Left Sticky 4-Col Summary + Right 8-Col Learning Path) */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Left Sticky Course Control Column */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:col-span-4">
            <div className="studio-card rounded-[22px] p-5 sm:p-6 space-y-5 text-left">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5">
                  <div
                    className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
                    style={{ color: activeSpectrum.color }}
                  >
                    {activeCourse.kind === 'trainer' ? 'ТРЕНАЖЁР ФОРМУЛ' : 'АКТИВНЫЙ КУРС'}
                  </div>
                  <h3 className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-[#111317]">
                    {activeCourse.title}
                  </h3>
                </div>
                <div className="shrink-0 rounded-[12px] border border-[#111317]/[0.06] bg-[#F7F6F2] p-2">
                  <CourseSchematicSvg
                    courseId={activeCourse.id}
                    active
                    surface="light"
                    className="h-10 w-16"
                  />
                </div>
              </div>

              <p className="text-sm leading-relaxed text-[#5A6270]">{activeCourse.subtitle}</p>

              {/* Active Course Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                  <span className="text-[#5A6270]">Прогресс курса</span>
                  <span className="font-semibold text-[#111317]">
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

              {/* Quick Start Active Course CTA */}
              {activeModule && (
                <Button
                  variant="primary"
                  size="md"
                  disabled={
                    loadingKey ===
                    `${activeCourse.id}:${activeModule.moduleNumber}:${activeStageFilter}:0`
                  }
                  onClick={() =>
                    void handleLaunchModule(
                      activeCourse,
                      activeModule,
                      activeStageFilter === 'all' ? undefined : activeStageFilter,
                      0,
                    )
                  }
                  className="w-full rounded-[13px]"
                >
                  <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
                  <span>
                    {activeCourseSolved > 0 ? 'Продолжить курс' : 'Начать курс'} · М
                    {String(activeModule.moduleNumber).padStart(2, '0')}
                  </span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                </Button>
              )}

              {/* Stage Filter Controls (aria-pressed buttons — NEVER role="tab") */}
              <div className="space-y-2 border-t border-[#111317]/[0.08] pt-4">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[#8B93A1]">
                  <span>Фильтр этапа</span>
                  <span className="tabular-nums">{visibleModules.length} мод.</span>
                </div>
                <div
                  role="group"
                  aria-label="Фильтр этапов курса"
                  className="flex flex-wrap gap-1.5"
                >
                  {STAGE_FILTERS.map((filter) => {
                    const active = activeStageFilter === filter.id;
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setActiveStageFilter(filter.id)}
                        className={cn(
                          'relative inline-flex h-8 items-center rounded-[9px] px-3 font-mono text-[11px] font-medium cursor-pointer',
                          active
                            ? 'text-[#111317] font-semibold'
                            : 'border border-[#111317]/[0.08] bg-[#F7F6F2] text-[#5A6270] hover:border-[#111317]/[0.18] hover:text-[#111317]',
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="course-stage-filter"
                            transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                            className="absolute inset-0 rounded-[9px] border border-[#F59E0B]/45 bg-[#F59E0B]/16"
                          />
                        )}
                        <span className="relative z-10">{filter.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Light Studio Linked Final Boss Status Card */}
            {courseLinkedScenario && courseBossProgress && (
              <div className="studio-card rounded-[22px] border border-[#F59E0B]/35 p-5 text-left space-y-3.5">
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em]">
                  <span className="text-[#B45309]">ФИНАЛЬНЫЙ БОСС КУРСА</span>
                  {courseScenarioWon ? (
                    <Badge variant="ok">ПРОЙДЕН</Badge>
                  ) : courseScenarioUnlocked ? (
                    <Badge variant="science">ОТКРЫТ</Badge>
                  ) : (
                    <Badge variant="neutral">ЗАКРЫТ</Badge>
                  )}
                </div>

                <div className="space-y-1">
                  <h4 className="font-display text-base font-bold text-[#111317]">
                    {courseLinkedScenario.title}
                  </h4>
                  <p className="text-xs leading-relaxed text-[#565E6C] line-clamp-2">
                    {courseLinkedScenario.location}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                    <span className="text-[#565E6C]">Допуск по модулям</span>
                    <span className="font-semibold text-[#111317]">
                      {courseBossProgress.completed} / {courseBossProgress.total}
                    </span>
                  </div>
                  <Progress
                    value={courseBossPct}
                    showTicks={false}
                    indicatorClassName={courseScenarioWon ? 'bg-[#16A34A]' : 'bg-[#F59E0B]'}
                    className="h-1.5 rounded-full"
                  />
                </div>

                {courseScenarioUnlocked ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onOpenReignsScenario(courseLinkedScenario.id)}
                    className="h-10 w-full rounded-[11px] text-xs"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>{courseScenarioWon ? 'Переиграть босса' : 'Пройти финального босса'}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleEarlyUnlockScenario(courseLinkedScenario.id)}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[11px] border border-[#F59E0B]/45 bg-[#F59E0B]/12 px-4 font-mono text-xs font-semibold text-[#B45309] hover:bg-[#F59E0B] hover:text-[#111317] cursor-pointer tabular-nums"
                  >
                    <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Открыть за {EARLY_UNLOCK_SCENARIO_COST} лк</span>
                  </button>
                )}

                {unlockNotice?.id === courseLinkedScenario.id && (
                  <p
                    className={cn(
                      'text-xs font-medium',
                      unlockNotice.ok ? 'text-[#16A34A]' : 'text-[#DC2626]',
                    )}
                  >
                    {unlockNotice.text}
                  </p>
                )}
              </div>
            )}
          </aside>

          {/* Right 8-Column Learning Path & Modules */}
          <div className="lg:col-span-8">
            <div
              data-testid="learning-path"
              className="relative space-y-4 pl-12 sm:pl-15"
            >
              {/* Continuous Vertical Track Line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-7 bottom-7 left-[20px] sm:left-[23px] w-[2px] bg-[#111317]/[0.09]"
              />

              {visibleModules.length === 0 && (
                <div className="studio-card rounded-[18px] p-6 text-left space-y-2">
                  <p className="text-sm font-semibold text-[#111317]">
                    В этом курсе нет модулей с выбранным этапом.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveStageFilter('all')}
                    className="font-mono text-xs font-semibold text-[#0284C7] hover:underline cursor-pointer"
                  >
                    Показать все модули курса
                  </button>
                </div>
              )}

              {visibleModules.map((mod, idx) => {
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

                const launchStage =
                  activeStageFilter === 'all' ? undefined : activeStageFilter;
                const launchKey = `${activeCourse.id}:${mod.moduleNumber}:${launchStage ?? 'all'}:0`;

                // SVG progress ring geometry (r = 18, circumference ≈ 113.1)
                const ringR = 18;
                const ringC = 2 * Math.PI * ringR;
                const ringOffset = ringC * (1 - pct / 100);
                const ringStroke = isMastered
                  ? '#16A34A'
                  : isCurrentActive
                    ? '#F59E0B'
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
                        delay: Math.min(idx * 0.02, 0.12),
                      }}
                      className="relative"
                    >
                      {/* Step Medallion with SVG Progress Ring */}
                      <div
                        aria-hidden="true"
                        className={cn(
                          'absolute -left-12 sm:-left-15 top-5 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-[#F7F6F2]',
                          isCurrentActive &&
                            'ring-2 ring-[#F59E0B]/55 ring-offset-2 ring-offset-[#F7F6F2]',
                        )}
                      >
                        <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
                          <circle
                            cx="22"
                            cy="22"
                            r={ringR}
                            fill="#FFFFFF"
                            stroke="rgba(17,19,23,0.10)"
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
                            <Check className="h-4 w-4 text-[#16A34A]" strokeWidth={1.75} />
                          ) : (
                            <span className={isCurrentActive ? 'text-[#D97706]' : 'text-[#111317]'}>
                              {String(mod.moduleNumber).padStart(2, '0')}
                            </span>
                          )}
                        </span>
                      </div>

                      {/* Clean Light Studio Module Card */}
                      <div
                        className={cn(
                          'studio-card-interactive rounded-[18px] p-5 text-left space-y-4',
                          isCurrentActive && 'border-[#F59E0B]/55',
                          isMastered && 'border-[#16A34A]/35',
                        )}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] tabular-nums">
                              <span
                                className="font-bold"
                                style={{
                                  color: isMastered
                                    ? '#16A34A'
                                    : isCurrentActive
                                      ? '#D97706'
                                      : activeSpectrum.color,
                                }}
                              >
                                ШАГ {String(mod.moduleNumber).padStart(2, '0')}
                              </span>
                              <span className="text-[#111317]/20">·</span>
                              <span className="text-[#5A6270]">{mod.questionCount} задач</span>
                              {isCurrentActive && (
                                <>
                                  <span className="text-[#111317]/20">·</span>
                                  <span className="text-[#D97706] font-semibold">ТЕКУЩИЙ</span>
                                </>
                              )}
                            </div>
                            <h4 className="font-display text-base sm:text-lg font-semibold leading-snug text-[#111317]">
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
                            <span className="text-[#5A6270]">
                              Решено {effectiveSolved} / {mod.questionCount}
                            </span>
                            <span className="font-semibold text-[#111317]">{pct}%</span>
                          </div>
                          <Progress
                            value={pct}
                            showTicks={false}
                            indicatorClassName={
                              isMastered ? 'bg-[#16A34A]' : activeSpectrum.indicator
                            }
                            className="h-1.5 rounded-full"
                          />
                        </div>

                        {/* Stage Chips + Action Button */}
                        <div className="flex flex-col gap-3 border-t border-[#111317]/[0.07] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex flex-wrap gap-1.5">
                            {mod.stages.map((stage) => {
                              const stageBtnKey = `${activeCourse.id}:${mod.moduleNumber}:${stage}:0`;
                              const busy = loadingKey === stageBtnKey;
                              const stats = stageStatsByKey?.get(
                                `${activeCourse.id}:${mod.moduleNumber}:${stage}`,
                              );
                              const isHighlighted = activeStageFilter === stage;

                              return (
                                <button
                                  key={stage}
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    void handleLaunchModule(activeCourse, mod, stage, 0)
                                  }
                                  className={cn(
                                    'inline-flex h-7 items-center gap-1.5 rounded-[8px] border px-2.5 font-mono text-[11px] cursor-pointer disabled:opacity-45 tabular-nums',
                                    isHighlighted
                                      ? 'border-[#F59E0B]/45 bg-[#F59E0B]/14 text-[#111317] font-semibold'
                                      : 'border-[#111317]/[0.08] bg-[#F7F6F2] text-[#5A6270] hover:border-[#111317]/[0.20] hover:text-[#111317]',
                                  )}
                                >
                                  {busy ? (
                                    <Loader2
                                      className="h-3 w-3 animate-spin text-[#D97706]"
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
                                    <span className="text-[10px] text-[#8B93A1]">
                                      {stats.solved}/{stats.total}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              variant={isMastered ? 'secondary' : 'primary'}
                              size="sm"
                              disabled={loadingKey === launchKey}
                              onClick={() =>
                                void handleLaunchModule(activeCourse, mod, launchStage, 0)
                              }
                              className="h-10 rounded-[12px] px-4 text-xs sm:text-sm"
                            >
                              {loadingKey === launchKey ? (
                                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                              ) : (
                                <Play className="h-3.5 w-3.5 fill-current" strokeWidth={1.75} />
                              )}
                              <span>
                                {launchStage
                                  ? STAGE_LABELS[launchStage]
                                  : isMastered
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
                  </div>
                );
              })}

              {/* Culminating Course Final Boss Card (always visible at end of learning-path, outside stage filter) */}
              {courseLinkedScenario && courseBossProgress && (
                <div
                  data-testid="learning-path-final-boss"
                  className="relative pt-2"
                >
                  <div
                    aria-hidden="true"
                    className={cn(
                      'absolute -left-12 sm:-left-15 top-6 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-[14px] border-2 bg-white shadow-[0_2px_8px_rgba(17,19,23,0.08)]',
                      courseScenarioWon
                        ? 'border-[#16A34A] text-[#16A34A]'
                        : 'border-[#F59E0B] text-[#D97706]',
                    )}
                  >
                    <SlidersHorizontal className="h-5 w-5" strokeWidth={1.75} />
                  </div>

                  <div
                    className={cn(
                      'studio-card rounded-[20px] border-2 p-5 sm:p-6 text-left space-y-4',
                      courseScenarioWon
                        ? 'border-[#16A34A]/40'
                        : 'border-[#F59E0B]/45',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
                          <span className="text-[#B45309]">ФИНАЛЬНЫЙ БОСС КУРСА · REIGNS</span>
                          <span className="text-[#111317]/20">·</span>
                          <span className="text-[#565E6C] tabular-nums">
                            {courseLinkedScenario.cards.length} решений
                          </span>
                        </div>
                        <h4 className="font-display text-lg sm:text-xl font-bold text-[#111317]">
                          {courseLinkedScenario.title}
                        </h4>
                        <p className="text-xs sm:text-sm leading-relaxed text-[#565E6C]">
                          {courseLinkedScenario.subtitle}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {courseScenarioWon ? (
                          <Badge variant="ok">СДАН</Badge>
                        ) : courseScenarioUnlocked ? (
                          <Badge variant="science">ОТКРЫТ</Badge>
                        ) : (
                          <Badge variant="neutral" className="gap-1">
                            <Lock className="h-3 w-3" strokeWidth={1.75} />
                            <span>ЗАКРЫТ</span>
                          </Badge>
                        )}
                        <Badge variant="accent">
                          +{courseLinkedScenario.rewardXp} XP · +{courseLinkedScenario.rewardLux} лк
                        </Badge>
                      </div>
                    </div>

                    <div className="space-y-1.5 rounded-[14px] border border-[#E4E2DC] bg-[#F7F6F2] p-3.5">
                      <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                        <span className="text-[#565E6C]">
                          Пройдено модулей: {courseBossProgress.completed} / {courseBossProgress.total}
                        </span>
                        <span className="font-semibold text-[#111317]">{courseBossPct}%</span>
                      </div>
                      <Progress
                        value={courseBossPct}
                        showTicks={false}
                        indicatorClassName={courseScenarioWon ? 'bg-[#16A34A]' : 'bg-[#F59E0B]'}
                        className="h-2 rounded-full"
                      />
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      {courseScenarioUnlocked ? (
                        <Button
                          variant="primary"
                          size="md"
                          onClick={() => onOpenReignsScenario(courseLinkedScenario.id)}
                          className="rounded-[12px] px-5 text-sm"
                        >
                          <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
                          <span>
                            {courseScenarioWon
                              ? 'Переиграть финального босса'
                              : 'Пройти финального босса'}
                          </span>
                          <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                        </Button>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleEarlyUnlockScenario(courseLinkedScenario.id)}
                            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[12px] border border-[#F59E0B]/45 bg-[#F59E0B]/14 px-4 font-mono text-xs font-semibold text-[#B45309] hover:bg-[#F59E0B] hover:text-[#111317] cursor-pointer tabular-nums"
                          >
                            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>Открыть досрочно за {EARLY_UNLOCK_SCENARIO_COST} лк</span>
                          </button>
                          <p className="text-xs text-[#565E6C]">
                            Откроется автоматически после всех {courseBossProgress.total} модулей или в
                            Демо-режиме для проверки.
                          </p>
                        </div>
                      )}
                    </div>

                    {unlockNotice?.id === courseLinkedScenario.id && (
                      <p
                        className={cn(
                          'text-xs font-medium',
                          unlockNotice.ok ? 'text-[#16A34A]' : 'text-[#DC2626]',
                        )}
                      >
                        {unlockNotice.text}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
