import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { checkAnswer } from '@/lib/answerChecker';
import {
  advanceLesson,
  createLessonSession,
  type LessonSessionState,
  type PreparedQuestion,
  submitLessonAnswer,
} from '@/lib/lessonEngine';
import { FeedbackDrawer } from '@/components/courses/FeedbackDrawer';
import { QuestionRenderer } from '@/components/courses/QuestionRenderers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import type { LuxQuestion, TrainingStage, UserAnswerValue } from '@/types/luxlab';

const STAGE_LABELS: Record<TrainingStage, string> = {
  theory: 'Теория',
  recognition: 'Узнавание',
  restoration: 'Пропуск',
  trap: 'Ловушка',
};

function getInitialAnswerValue(prepared: PreparedQuestion): UserAnswerValue {
  switch (prepared.question.type) {
    case 'multiple_choice':
      return [];
    case 'matching':
      return {};
    case 'ordering':
      return [...prepared.displayOptions];
    default:
      return '';
  }
}

function isAnswerReady(prepared: PreparedQuestion, value: UserAnswerValue): boolean {
  switch (prepared.question.type) {
    case 'single_choice':
    case 'true_false':
    case 'fill_blank':
    case 'calculation':
      return typeof value === 'string' && value.trim().length > 0;
    case 'multiple_choice':
      return Array.isArray(value) && value.length > 0;
    case 'matching':
      return (
        typeof value === 'object' &&
        value !== null &&
        !Array.isArray(value) &&
        Object.keys(value).length === prepared.leftItems.length &&
        prepared.leftItems.length > 0
      );
    case 'ordering':
      return Array.isArray(value) && value.length === prepared.displayOptions.length;
  }
}

export interface LessonRunnerProps {
  title: string;
  subtitle?: string;
  questions: LuxQuestion[];
  rng?: () => number;
  onQuestionAnswered?: (question: LuxQuestion, isCorrect: boolean) => void;
  onLessonComplete?: (summary: {
    totalQuestions: number;
    correctFirstTry: number;
    missedIds: string[];
  }) => void;
  onExit: () => void;
}

export function LessonRunner({
  title,
  subtitle,
  questions,
  rng,
  onQuestionAnswered,
  onLessonComplete,
  onExit,
}: LessonRunnerProps) {
  const [session, setSession] = useState<LessonSessionState>(() =>
    createLessonSession(questions, rng),
  );
  const currentItem = session.queue[session.currentIndex];
  const [answerValue, setAnswerValue] = useState<UserAnswerValue>(() =>
    currentItem ? getInitialAnswerValue(currentItem.prepared) : '',
  );
  const [completedNotified, setCompletedNotified] = useState(false);
  const [earnedRewards, setEarnedRewards] = useState({ xp: 0, lux: 0 });

  useEffect(() => {
    if (session.isComplete && !completedNotified) {
      setCompletedNotified(true);
      onLessonComplete?.({
        totalQuestions: session.initialCount,
        correctFirstTry: session.correctFirstTryCount,
        missedIds: session.missedIds,
      });
    }
  }, [session, completedNotified, onLessonComplete]);

  if (session.isComplete || !currentItem) {
    const accuracy =
      session.initialCount > 0
        ? Math.round((session.correctFirstTryCount / session.initialCount) * 100)
        : 100;
    const earnedXp = earnedRewards.xp;
    const earnedLux = earnedRewards.lux;

    return (
      <section className="space-y-4 py-2">
        <div className="instrument-card rounded-[14px] p-5">
          <div className="flex items-center gap-2 text-[var(--status-ok)]">
            <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
            <span className="font-mono text-xs uppercase tracking-[0.08em]">
              Урок завершён
            </span>
          </div>

          <h2 className="mt-2 font-[var(--font-display)] text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="instrument-panel rounded-[10px] p-3 text-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Точность
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                {accuracy}%
              </div>
            </div>
            <div className="instrument-panel rounded-[10px] p-3 text-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Награда XP
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--accent-primary)] tabular-nums">
                +{earnedXp}
              </div>
            </div>
            <div className="instrument-panel rounded-[10px] p-3 text-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Люксы
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                +{earnedLux}
              </div>
            </div>
          </div>

          {session.missedIds.length > 0 && (
            <div className="mt-3 flex items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-3 py-2 text-xs text-[var(--text-secondary)]">
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>
                Ошибочных шагов отработано повторно: <strong className="font-mono tabular-nums text-[var(--text-primary)]">{session.missedIds.length}</strong>
              </span>
            </div>
          )}

          <Button variant="primary" size="lg" onClick={onExit} className="mt-5 w-full">
            Вернуться к курсам
          </Button>
        </div>
      </section>
    );
  }

  const progressPct = Math.round(((session.currentIndex) / session.queue.length) * 100);
  const canSubmit = !session.awaitingNext && isAnswerReady(currentItem.prepared, answerValue);

  const handleSubmit = () => {
    if (!canSubmit) return;
    const ok = checkAnswer(currentItem.question, answerValue);
    onQuestionAnswered?.(currentItem.question, ok);
    setEarnedRewards((prev) => ({
      xp: prev.xp + (ok ? 15 : 2),
      lux: prev.lux + (ok ? 8 : 0),
    }));
    setSession((prev) => submitLessonAnswer(prev, ok, rng));
  };

  const handleNext = () => {
    const nextSession = advanceLesson(session);
    const nextItem = nextSession.queue[nextSession.currentIndex];
    setSession(nextSession);
    if (nextItem) {
      setAnswerValue(getInitialAnswerValue(nextItem.prepared));
    }
  };

  const promptParts = currentItem.question.prompt.split('\n');

  return (
    <section className="space-y-4 pb-6">
      <div className="flex items-center gap-2.5">
        <Button
          variant="outline"
          size="icon"
          onClick={onExit}
          aria-label="Выйти из урока"
          className="h-10 w-10 shrink-0"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
        </Button>

        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-medium text-[var(--text-secondary)]">
              {title}
            </span>
            <span className="shrink-0 font-mono text-xs text-[var(--text-primary)] tabular-nums">
              {session.currentIndex + 1} / {session.queue.length}
            </span>
          </div>
          <Progress value={progressPct} aria-label="Прогресс урока" />
        </div>
      </div>

      <article className="instrument-card rounded-[12px] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
          <div className="flex items-center gap-1.5">
            <Badge variant="neutral">{currentItem.question.id}</Badge>
            <Badge variant="accent">{STAGE_LABELS[currentItem.question.stage]}</Badge>
            <Badge variant="neutral">УР.{currentItem.question.difficulty}</Badge>
          </div>
          {currentItem.isRetry && (
            <Badge variant="warn" className="gap-1">
              <RotateCcw className="h-3 w-3" strokeWidth={2} />
              <span>Повтор</span>
            </Badge>
          )}
        </div>

        <div className="mt-3.5 space-y-2.5">
          <p className="text-base font-medium leading-[1.45] text-[var(--text-primary)]">
            {promptParts[0]}
          </p>
          {promptParts.slice(1).map((line, idx) => (
            <div
              key={idx}
              className="formula-pill rounded-[8px] px-3 py-2 text-[15px] leading-snug text-[var(--text-primary)]"
            >
              {line}
            </div>
          ))}
        </div>

        <div className="mt-4">
          <QuestionRenderer
            key={currentItem.key}
            prepared={currentItem.prepared}
            value={answerValue}
            disabled={session.awaitingNext}
            onChange={setAnswerValue}
          />
        </div>
      </article>

      <Button
        variant="primary"
        size="lg"
        disabled={!canSubmit}
        onClick={handleSubmit}
        className="w-full"
      >
        Проверить ответ
      </Button>

      <FeedbackDrawer
        open={session.awaitingNext}
        isCorrect={session.lastAnswerCorrect}
        question={currentItem.question}
        isLastQuestion={session.currentIndex + 1 >= session.queue.length}
        onNext={handleNext}
      />
    </section>
  );
}
