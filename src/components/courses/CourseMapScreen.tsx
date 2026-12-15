import { useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { COURSES, loadQuestionsByIds, loadQuestionsForModule } from '@/data/contentLoader';
import { splitIntoLessons } from '@/lib/lessonEngine';
import { GlossaryDrawer } from '@/components/courses/GlossaryDrawer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Course, CourseId, CourseModuleMeta, LuxQuestion, TrainingStage, UserState } from '@/types/luxlab';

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
  questions: LuxQuestion[];
}

export interface CourseMapScreenProps {
  userState: UserState;
  onStartLesson: (req: ActiveLessonRequest) => void;
  onOpenReignsScenario: (scenarioId: string) => void;
}

export function CourseMapScreen({
  userState,
  onStartLesson,
  onOpenReignsScenario,
}: CourseMapScreenProps) {
  const [selectedCourse, setSelectedCourse] = useState<CourseId>('base');
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [expandedModuleKey, setExpandedModuleKey] = useState<string | null>('base:1');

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

      // Prefer unanswered questions first, then slice into micro-lessons of 5-8
      const answeredSet = new Set(userState.answeredQuestionIds);
      const sorted = [
        ...pool.filter((q) => !answeredSet.has(q.id)),
        ...pool.filter((q) => answeredSet.has(q.id)),
      ];
      const chunks = splitIntoLessons(sorted);
      const chosen = chunks[Math.min(lessonIdx, chunks.length - 1)] ?? sorted.slice(0, 7);

      onStartLesson({
        title: `М${mod.moduleNumber}. ${mod.title}`,
        subtitle: stage
          ? `${course.shortTitle} · Этап: ${STAGE_LABELS[stage]}`
          : `${course.shortTitle} · Урок ${lessonIdx + 1} из ${chunks.length}`,
        courseId: course.id,
        moduleNumber: mod.moduleNumber,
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
        subtitle: `Повторение сложных заданий (${qs.length} шт.)`,
        questions: qs,
      });
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-[var(--font-display)] text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Курсы и тренажёр
          </h1>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            1 091 задание · 43 модуля · микроуроки по 5–8 вопросов
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setGlossaryOpen(true)}
          className="shrink-0 gap-1.5"
        >
          <BookMarked className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
          <span>Глоссарий</span>
        </Button>
      </div>

      {userState.mistakeIds.length > 0 && (
        <div className="instrument-card flex items-center justify-between gap-3 rounded-[12px] border-[var(--status-warn)]/40 p-3.5">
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
            onClick={handleStartMistakes}
          >
            {loadingKey === 'mistakes' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" strokeWidth={2} />
            )}
            <span>Повторить</span>
          </Button>
        </div>
      )}

      <Tabs
        value={selectedCourse}
        onValueChange={(v) => setSelectedCourse(v as CourseId)}
      >
        <TabsList className="grid grid-cols-5 gap-1">
          {COURSES.map((course) => (
            <TabsTrigger
              key={course.id}
              value={course.id}
              className="px-1 text-[11px]"
            >
              {course.id === 'base'
                ? 'База'
                : course.id === 'formulas'
                  ? 'Формулы'
                  : course.id === 'part2'
                    ? 'Ч.2'
                    : course.id === 'part3'
                      ? 'Ч.3'
                      : 'Ч.4'}
            </TabsTrigger>
          ))}
        </TabsList>

        {COURSES.map((course) => {
          const completedInCourse = course.modules.filter((m) =>
            userState.completedModules.includes(`${course.id}:${m.moduleNumber}`),
          ).length;
          const coursePct = Math.round((completedInCourse / course.modules.length) * 100);

          return (
            <TabsContent key={course.id} value={course.id} className="space-y-3">
              <div className="instrument-panel rounded-[12px] p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={course.kind === 'trainer' ? 'accent' : 'neutral'}>
                        {course.kind === 'trainer' ? 'Тренажёр' : 'Курс'}
                      </Badge>
                      <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                        {course.totalQuestions} заданий · {course.modules.length} мод.
                      </span>
                    </div>
                    <h2 className="mt-1.5 font-[var(--font-display)] text-base font-semibold text-[var(--text-primary)]">
                      {course.title}
                    </h2>
                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                      {course.subtitle}
                    </p>
                  </div>
                </div>
                <div className="mt-3 space-y-1">
                  <div className="flex justify-between font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    <span>ПРОГРЕСС КУРСА</span>
                    <span>
                      {completedInCourse}/{course.modules.length} МОД. ({coursePct}%)
                    </span>
                  </div>
                  <Progress value={coursePct} />
                </div>
              </div>

              <div className="space-y-2.5">
                {course.modules.map((mod) => {
                  const modKey = `${course.id}:${mod.moduleNumber}`;
                  const isCompleted = userState.completedModules.includes(modKey);
                  const isExpanded = expandedModuleKey === modKey;
                  const lessonCount = Math.max(1, Math.round(mod.questionCount / 7));

                  return (
                    <article
                      key={modKey}
                      className="instrument-card rounded-[12px] p-3.5"
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedModuleKey(isExpanded ? null : modKey)
                        }
                        className="flex w-full items-start justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-semibold text-[var(--accent-primary)] tabular-nums">
                              М{String(mod.moduleNumber).padStart(2, '0')}
                            </span>
                            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                              · {mod.questionCount} заданий
                            </span>
                            {isCompleted && (
                              <Badge variant="ok" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" strokeWidth={2} />
                                <span>Пройден</span>
                              </Badge>
                            )}
                          </div>
                          <h3 className="mt-1 text-sm font-medium leading-snug text-[var(--text-primary)]">
                            {mod.title}
                          </h3>
                        </div>

                        <ChevronRight
                          className={`mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                            isExpanded ? 'rotate-90 text-[var(--accent-primary)]' : ''
                          }`}
                          strokeWidth={1.75}
                        />
                      </button>

                      <div className="mt-2.5">
                        <Progress value={isCompleted ? 100 : 0} />
                      </div>

                      {isExpanded && (
                        <div className="mt-3 space-y-3 border-t border-[var(--border-hairline)] pt-3">
                          <div className="space-y-1.5">
                            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                              Доступные этапы модуля
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {mod.stages.map((stage) => {
                                const btnKey = `${course.id}:${mod.moduleNumber}:${stage}:0`;
                                const busy = loadingKey === btnKey;
                                return (
                                  <Button
                                    key={stage}
                                    variant="secondary"
                                    size="sm"
                                    disabled={busy}
                                    onClick={() => handleLaunchModule(course, mod, stage, 0)}
                                    className="text-xs"
                                  >
                                    {busy ? (
                                      <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                      <Play className="h-3 w-3 text-[var(--accent-primary)]" strokeWidth={2} />
                                    )}
                                    <span>{STAGE_LABELS[stage]}</span>
                                  </Button>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={loadingKey === `${course.id}:${mod.moduleNumber}:all:0`}
                              onClick={() => handleLaunchModule(course, mod, undefined, 0)}
                              className="flex-1"
                            >
                              {loadingKey === `${course.id}:${mod.moduleNumber}:all:0` ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Play className="h-3.5 w-3.5" strokeWidth={2} />
                              )}
                              <span>
                                Начать микроурок ({lessonCount > 1 ? `1/${lessonCount}` : `${mod.questionCount} вопр.`})
                              </span>
                            </Button>

                            {mod.linkedScenarioId && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => onOpenReignsScenario(mod.linkedScenarioId!)}
                                className="gap-1.5"
                              >
                                <SlidersHorizontal
                                  className="h-3.5 w-3.5 text-[var(--accent-primary)]"
                                  strokeWidth={1.75}
                                />
                                <span>Кейс Reigns</span>
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>

      <GlossaryDrawer open={glossaryOpen} onOpenChange={setGlossaryOpen} />
    </div>
  );
}
