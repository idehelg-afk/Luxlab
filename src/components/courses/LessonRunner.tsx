import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Flame, RotateCcw, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { checkAnswer } from '@/lib/answerChecker';
import {
  advanceLesson,
  createLessonSession,
  type LessonSessionState,
  type PreparedQuestion,
  submitLessonAnswer,
} from '@/lib/lessonEngine';
import { getComboMultiplier } from '@/lib/motivation';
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
  onComboAnswer?: (
    question: LuxQuestion,
    isCorrect: boolean,
    comboAfterAnswer: number,
  ) => void;
  onLessonComplete?: (summary: {
    totalQuestions: number;
    correctFirstTry: number;
    missedIds: string[];
    maxCombo: number;
  }) => void;
  onExit: () => void;
}

export function LessonRunner({
  title,
  subtitle,
  questions,
  rng,
  onQuestionAnswered,
  onComboAnswer,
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
  const [combo, setCombo] = useState(0);
  const [bestComboInLesson, setBestComboInLesson] = useState(0);
  const [earnedRewards, setEarnedRewards] = useState({ xp: 0, lux: 0 });

  useEffect(() => {
    if (session.isComplete && !completedNotified) {
      setCompletedNotified(true);
      onLessonComplete?.({
        totalQuestions: session.initialCount,
        correctFirstTry: session.correctFirstTryCount,
        missedIds: session.missedIds,
        maxCombo: bestComboInLesson,
      });
    }
  }, [session, completedNotified, bestComboInLesson, onLessonComplete]);

  const canSubmit = Boolean(
    currentItem && !session.awaitingNext && isAnswerReady(currentItem.prepared, answerValue),
  );

  const handleSubmit = useCallback(() => {
    if (!currentItem || session.awaitingNext || !isAnswerReady(currentItem.prepared, answerValue)) {
      return;
    }
    const ok = checkAnswer(currentItem.question, answerValue);
    const nextCombo = ok ? combo + 1 : 0;
    const multiplier = ok ? getComboMultiplier(nextCombo) : 1;
    const xpGain = ok ? Math.round(15 * multiplier) : 2;
    const luxGain = ok ? Math.round(8 * multiplier) : 0;

    setCombo(nextCombo);
    if (nextCombo > bestComboInLesson) {
      setBestComboInLesson(nextCombo);
    }

    onQuestionAnswered?.(currentItem.question, ok);
    onComboAnswer?.(currentItem.question, ok, nextCombo);

    setEarnedRewards((prev) => ({
      xp: prev.xp + xpGain,
      lux: prev.lux + luxGain,
    }));
    setSession((prev) => submitLessonAnswer(prev, ok, rng));
  }, [
    currentItem,
    session.awaitingNext,
    answerValue,
    combo,
    bestComboInLesson,
    onQuestionAnswered,
    onComboAnswer,
    rng,
  ]);

  const handleNext = useCallback(() => {
    const nextSession = advanceLesson(session);
    const nextItem = nextSession.queue[nextSession.currentIndex];
    setSession(nextSession);
    if (nextItem) {
      setAnswerValue(getInitialAnswerValue(nextItem.prepared));
    }
  }, [session]);

  // Safe desktop keyboard shortcuts: [1..4] for choice/true_false, [Enter] to check/advance
  useEffect(() => {
    if (session.isComplete || !currentItem) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;

      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl) {
        const tag = activeEl.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          activeEl.getAttribute('contenteditable') === 'true' ||
          activeEl.isContentEditable
        ) {
          return;
        }
      }

      const dialogs = Array.from(document.querySelectorAll('[role="dialog"]'));
      const hasForeignDialog = dialogs.some(
        (d) => d.getAttribute('data-testid') !== 'feedback-drawer',
      );
      if (hasForeignDialog) return;

      if (session.awaitingNext) {
        if (e.key === 'Enter') {
          if (
            activeEl &&
            activeEl.tagName === 'BUTTON' &&
            !activeEl.closest('[data-testid="feedback-drawer"]')
          ) {
            return;
          }
          e.preventDefault();
          handleNext();
        }
        return;
      }

      if (dialogs.length > 0) return;

      const qType = currentItem.question.type;
      const supportsNumericHotkey =
        qType === 'single_choice' || qType === 'true_false' || qType === 'multiple_choice';

      if (supportsNumericHotkey && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const opts = currentItem.prepared.displayOptions;
        if (idx >= 0 && idx < opts.length) {
          e.preventDefault();
          const chosenOpt = opts[idx];
          if (qType === 'multiple_choice') {
            setAnswerValue((prev) => {
              const arr = Array.isArray(prev) ? prev : [];
              return arr.includes(chosenOpt)
                ? arr.filter((x) => x !== chosenOpt)
                : [...arr, chosenOpt];
            });
          } else {
            setAnswerValue(chosenOpt);
          }
        }
        return;
      }

      if (e.key === 'Enter') {
        const isActionButton =
          activeEl &&
          activeEl.tagName === 'BUTTON' &&
          activeEl.getAttribute('role') !== 'radio' &&
          activeEl.getAttribute('role') !== 'checkbox';
        if (isActionButton) return;

        if (isAnswerReady(currentItem.prepared, answerValue)) {
          e.preventDefault();
          handleSubmit();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [session.isComplete, session.awaitingNext, currentItem, answerValue, handleSubmit, handleNext]);

  if (session.isComplete || !currentItem) {
    const accuracy =
      session.initialCount > 0
        ? Math.round((session.correctFirstTryCount / session.initialCount) * 100)
        : 100;

    return (
      <section className="mx-auto max-w-2xl space-y-4 py-4">
        <div className="tactile-card rounded-[16px] p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[var(--status-ok)]">
              <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
              <span className="font-mono text-xs uppercase tracking-[0.08em]">
                Урок завершён
              </span>
            </div>
            {accuracy === 100 && (
              <Badge variant="ok">100% БЕЗ ОШИБОК</Badge>
            )}
          </div>

          <h2 className="mt-2.5 font-[var(--font-display)] text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
          )}

          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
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
                Лучшая серия
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--accent-primary)] tabular-nums">
                {bestComboInLesson}
              </div>
            </div>
            <div className="instrument-panel rounded-[10px] p-3 text-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Награда XP
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--accent-primary)] tabular-nums">
                +{earnedRewards.xp}
              </div>
            </div>
            <div className="instrument-panel rounded-[10px] p-3 text-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Люксы
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                +{earnedRewards.lux}
              </div>
            </div>
          </div>

          {session.missedIds.length > 0 && (
            <div className="mt-3.5 flex items-center gap-2 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-3 py-2.5 text-xs text-[var(--text-secondary)]">
              <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>
                Ошибочных шагов отработано повторно:{' '}
                <strong className="font-mono tabular-nums text-[var(--text-primary)]">
                  {session.missedIds.length}
                </strong>
              </span>
            </div>
          )}

          <Button variant="primary" size="lg" onClick={onExit} className="mt-6 w-full">
            Вернуться в лабораторию курсов
          </Button>
        </div>
      </section>
    );
  }

  const progressPct = Math.round((session.currentIndex / session.queue.length) * 100);
  const activeMultiplier = getComboMultiplier(combo);
  const promptParts = currentItem.question.prompt.split('\n');
  const showChoiceHotkeyHint =
    currentItem.question.type === 'single_choice' ||
    currentItem.question.type === 'true_false' ||
    currentItem.question.type === 'multiple_choice';

  return (
    <section className="mx-auto max-w-3xl space-y-4 pb-8">
      {/* Lesson Top Telemetry Bar */}
      <div className="instrument-panel rounded-[12px] p-3 sm:p-3.5 space-y-2.5">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={onExit}
            aria-label="Выйти из урока"
            className="h-9 w-9 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </Button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
                {title}
              </span>
              <span className="shrink-0 font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                {session.currentIndex + 1} / {session.queue.length}
              </span>
            </div>
            {subtitle && (
              <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                {subtitle}
              </div>
            )}
          </div>
        </div>

        <Progress value={progressPct} aria-label="Прогресс урока" />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 font-mono text-[11px] tabular-nums">
          <div className="flex items-center gap-2">
            <span
              data-testid="lesson-combo-counter"
              className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2 py-0.5 text-[var(--text-secondary)]"
            >
              <Flame
                className={
                  combo > 0
                    ? 'h-3.5 w-3.5 text-[var(--accent-primary)]'
                    : 'h-3.5 w-3.5 text-[var(--text-muted)]'
                }
                strokeWidth={1.75}
              />
              <span>Серия: {combo}</span>
            </span>

            {activeMultiplier > 1 && (
              <motion.span
                key={activeMultiplier}
                initial={{ scale: 0.75, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                data-testid="lesson-combo-multiplier"
                className="inline-flex items-center rounded-[6px] bg-[var(--accent-primary)] px-2 py-0.5 font-bold text-[var(--accent-ink)]"
              >
                КОМБО x{activeMultiplier.toFixed(1)}
              </motion.span>
            )}
          </div>

          <div className="text-[var(--text-muted)]">
            Смена: <span className="text-[var(--accent-primary)]">+{earnedRewards.xp} XP</span> ·{' '}
            <span className="text-[var(--text-primary)]">+{earnedRewards.lux} лк</span>
          </div>
        </div>
      </div>

      {/* Main Question Stage */}
      <article className="tactile-card rounded-[14px] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="neutral">{currentItem.question.id}</Badge>
            <Badge variant="accent">{STAGE_LABELS[currentItem.question.stage]}</Badge>
            <Badge variant="neutral">УР.{currentItem.question.difficulty}</Badge>
          </div>

          <div className="flex items-center gap-2">
            {showChoiceHotkeyHint && (
              <span className="hidden md:inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)]">
                <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-1.5 py-0.5">
                  1–4
                </kbd>
                <span>выбор</span>
              </span>
            )}
            {currentItem.isRetry && (
              <Badge variant="warn" className="gap-1">
                <RotateCcw className="h-3 w-3" strokeWidth={2} />
                <span>Повтор</span>
              </Badge>
            )}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <p className="text-base font-medium leading-[1.5] text-[var(--text-primary)] sm:text-[17px]">
            {promptParts[0]}
          </p>
          {promptParts.slice(1).map((line, idx) => (
            <div
              key={idx}
              className="formula-pill rounded-[8px] px-3.5 py-2.5 text-[15px] leading-snug text-[var(--text-primary)]"
            >
              {line}
            </div>
          ))}
        </div>

        <div className="mt-5">
          <QuestionRenderer
            key={currentItem.key}
            prepared={currentItem.prepared}
            value={answerValue}
            disabled={session.awaitingNext}
            onChange={setAnswerValue}
          />
        </div>
      </article>

      <div className="flex items-center justify-between gap-3">
        <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
          <kbd className="rounded border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-1.5 py-0.5 text-[var(--text-secondary)]">
            Enter
          </kbd>
          <span>проверить / далее</span>
        </span>

        <Button
          variant="primary"
          size="lg"
          disabled={!canSubmit}
          onClick={handleSubmit}
          className="w-full md:w-auto md:min-w-[240px] md:ml-auto"
        >
          Проверить ответ
        </Button>
      </div>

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
