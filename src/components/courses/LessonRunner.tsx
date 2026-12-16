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
      <section className="mx-auto max-w-2xl py-6 text-left">
        <div className="brilliant-card rounded-[20px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#2FD08F]">
              <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em]">
                Урок завершён
              </span>
            </div>
            {accuracy === 100 && <Badge variant="ok">100% БЕЗ ОШИБОК</Badge>}
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#F5F7FA]">
              {title}
            </h2>
            {subtitle && <p className="text-sm text-[#B8C1CC]">{subtitle}</p>}
          </div>

          {/* Hairline-divided KPI strip (zero nested cards) */}
          <div className="grid grid-cols-2 divide-y divide-white/[0.08] border-y border-white/[0.08] sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
            <div className="py-3.5 pr-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#B8C1CC]">
                Точность
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#F5F7FA] tabular-nums">
                {accuracy}%
              </div>
            </div>
            <div className="py-3.5 sm:px-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#B8C1CC]">
                Лучшая серия
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#7DD3FC] tabular-nums">
                {bestComboInLesson}
              </div>
            </div>
            <div className="py-3.5 pr-3 sm:px-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#FFB347]">
                Награда XP
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#FFB347] tabular-nums">
                +{earnedRewards.xp}
              </div>
            </div>
            <div className="py-3.5 sm:pl-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#B8C1CC]">
                Люксы
              </div>
              <div className="mt-1 font-mono text-xl font-bold text-[#F5F7FA] tabular-nums">
                +{earnedRewards.lux}
              </div>
            </div>
          </div>

          {session.missedIds.length > 0 && (
            <div className="flex items-center gap-2.5 text-xs text-[#B8C1CC]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#FFB347]" strokeWidth={1.75} />
              <span>
                Ошибочных шагов отработано повторно:{' '}
                <strong className="font-mono tabular-nums text-[#F5F7FA]">
                  {session.missedIds.length}
                </strong>
              </span>
            </div>
          )}

          <Button
            variant="primary"
            size="lg"
            onClick={onExit}
            className="h-12 w-full rounded-[14px] text-sm"
          >
            Вернуться к курсам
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
    <section className="mx-auto max-w-3xl space-y-5 pb-8 text-left">
      {/* Focused Top Progress Bar */}
      <div className="brilliant-card rounded-[16px] p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="icon"
            onClick={onExit}
            aria-label="Выйти из урока"
            className="h-9 w-9 shrink-0 rounded-[10px]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          </Button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-display text-sm font-semibold text-[#F5F7FA] sm:text-base">
                {title}
              </span>
              <span className="shrink-0 font-mono text-xs font-bold text-[#F5F7FA] tabular-nums">
                {session.currentIndex + 1} / {session.queue.length}
              </span>
            </div>
            {subtitle && (
              <div className="truncate font-mono text-[11px] text-[#B8C1CC]">{subtitle}</div>
            )}
          </div>
        </div>

        <Progress
          value={progressPct}
          showTicks={false}
          aria-label="Прогресс урока"
          indicatorClassName="bg-[#7DD3FC]"
          className="h-2 rounded-full"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums">
          <div className="flex items-center gap-2">
            <span
              data-testid="lesson-combo-counter"
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-white/[0.09] bg-[#0E1012] px-3 py-1 text-[#F5F7FA]"
            >
              <Flame
                className={
                  combo > 0
                    ? 'h-3.5 w-3.5 text-[#E5534B]'
                    : 'h-3.5 w-3.5 text-[#8490A0]'
                }
                strokeWidth={1.75}
              />
              <span>Серия: {combo}</span>
            </span>

            {activeMultiplier > 1 && (
              <motion.span
                key={activeMultiplier}
                initial={{ scale: 0.78, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                data-testid="lesson-combo-multiplier"
                className="inline-flex items-center rounded-[9px] border-b-2 border-[#A86A14] bg-[#FFB347] px-3 py-1 font-bold text-[#0E1012]"
              >
                КОМБО x{activeMultiplier.toFixed(1)}
              </motion.span>
            )}
          </div>

          <div className="text-[#B8C1CC]">
            Смена: <span className="font-semibold text-[#FFB347]">+{earnedRewards.xp} XP</span> ·{' '}
            <span className="font-semibold text-[#F5F7FA]">+{earnedRewards.lux} лк</span>
          </div>
        </div>
      </div>

      {/* Main High-Contrast Question Card */}
      <motion.article
        key={currentItem.key}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        className="brilliant-card rounded-[18px] p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="neutral">{currentItem.question.id}</Badge>
            <Badge variant="accent">{STAGE_LABELS[currentItem.question.stage]}</Badge>
            <Badge variant="neutral">УР.{currentItem.question.difficulty}</Badge>
          </div>

          <div className="flex items-center gap-2">
            {showChoiceHotkeyHint && (
              <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-[#B8C1CC]">
                <kbd className="rounded border border-white/[0.14] bg-[#0E1012] px-1.5 py-0.5 text-[#F5F7FA]">
                  1–4
                </kbd>
                <span>выбор</span>
              </span>
            )}
            {currentItem.isRetry && (
              <Badge variant="warn" className="gap-1">
                <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                <span>Повтор</span>
              </Badge>
            )}
          </div>
        </div>

        <div className="mt-5 space-y-3.5">
          <p className="text-lg font-semibold leading-[1.45] text-[#F5F7FA] sm:text-xl">
            {promptParts[0]}
          </p>
          {promptParts.slice(1).map((line, idx) => (
            <div
              key={idx}
              className="formula-pill rounded-[10px] px-4 py-3 text-[15px] leading-snug text-[#F5F7FA]"
            >
              {line}
            </div>
          ))}
        </div>

        <div className="mt-6">
          <QuestionRenderer
            key={currentItem.key}
            prepared={currentItem.prepared}
            value={answerValue}
            disabled={session.awaitingNext}
            onChange={setAnswerValue}
          />
        </div>
      </motion.article>

      <div className="flex items-center justify-between gap-3">
        <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-xs text-[#B8C1CC]">
          <kbd className="rounded border border-white/[0.14] bg-[#14171B] px-2 py-0.5 text-[#F5F7FA]">
            Enter
          </kbd>
          <span>проверить / далее</span>
        </span>

        <Button
          variant="primary"
          size="lg"
          disabled={!canSubmit}
          onClick={handleSubmit}
          className="h-12 w-full rounded-[14px] text-sm md:ml-auto md:w-auto md:min-w-[240px]"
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
