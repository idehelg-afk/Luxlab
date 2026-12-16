import { Fragment, useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Flame,
  Lightbulb,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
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
import { NumberTicker } from '@/components/ui/number-ticker';
import { Progress } from '@/components/ui/progress';
import type { LuxQuestion, QuestionType, TrainingStage, UserAnswerValue } from '@/types/luxlab';

const STAGE_LABELS: Record<TrainingStage, string> = {
  theory: 'Теория',
  recognition: 'Узнавание',
  restoration: 'Пропуск',
  trap: 'Ловушка',
};

const STAGE_HINTS: Record<TrainingStage, string> = {
  theory: 'Опирайтесь на физический смысл величины и строгие определения СИ.',
  recognition: 'Сопоставьте ключевые признаки формулы, прибора или светового явления.',
  restoration: 'Проверьте размерность и точное обозначение пропущенного элемента.',
  trap: 'Внимание к единицам измерения, степеням десятки и граничным условиям.',
};

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single_choice: 'Выбор одного ответа',
  true_false: 'Верно или неверно',
  multiple_choice: 'Множественный выбор',
  fill_blank: 'Заполнение пропуска',
  calculation: 'Инженерный расчёт',
  matching: 'Сопоставление пар',
  ordering: 'Последовательность этапов',
};

function renderFormattedNotation(text: string) {
  const tokens = text.split(/([_^]\{[^}]+\}|[_^][A-Za-z0-9+\-−]+)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('^{') && token.endsWith('}')) {
      return (
        <sup key={idx} className="text-[0.72em] leading-none">
          {token.slice(2, -1)}
        </sup>
      );
    }
    if (token.startsWith('_{') && token.endsWith('}')) {
      return (
        <sub key={idx} className="text-[0.72em] leading-none">
          {token.slice(2, -1)}
        </sub>
      );
    }
    if (token.startsWith('^') && token.length > 1) {
      return (
        <sup key={idx} className="text-[0.72em] leading-none">
          {token.slice(1)}
        </sup>
      );
    }
    if (token.startsWith('_') && token.length > 1) {
      return (
        <sub key={idx} className="text-[0.72em] leading-none">
          {token.slice(1)}
        </sub>
      );
    }
    return <Fragment key={idx}>{token}</Fragment>;
  });
}

function extractFormulaCallout(prompt: string): string | null {
  const match = prompt.match(
    /([A-Za-zА-Яа-яΦλνΩηβρτα][A-Za-z0-9_⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]*\s*=\s*[^.,;?!\n]{2,36})/,
  );
  return match ? match[1].trim() : null;
}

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
      <section className="flex min-h-[100dvh] w-full items-center justify-center bg-[#F7F6F2] px-4 py-10 text-left text-[#111317] sm:px-8">
        <div className="studio-card w-full max-w-3xl rounded-[24px] p-6 sm:p-10 space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-[#16A34A]">
              <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-[#16A34A]/10">
                <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
              </span>
              <span className="font-mono text-xs font-semibold uppercase tracking-[0.12em]">
                Урок завершён
              </span>
            </div>
            {accuracy === 100 && <Badge variant="ok">100% БЕЗ ОШИБОК</Badge>}
          </div>

          <div className="space-y-1.5">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111317]">
              {title}
            </h2>
            {subtitle && <p className="text-sm text-[#5A6270]">{subtitle}</p>}
          </div>

          <div className="grid grid-cols-2 divide-y divide-[#111317]/[0.08] border-y border-[#111317]/[0.08] sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
            <div className="py-4 pr-3">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8B93A1]">
                Точность
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#111317] tabular-nums">
                <NumberTicker value={accuracy} />%
              </div>
            </div>
            <div className="py-4 sm:px-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8B93A1]">
                Лучшая серия
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#0284C7] tabular-nums">
                <NumberTicker value={bestComboInLesson} />
              </div>
            </div>
            <div className="py-4 pr-3 sm:px-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#B45309]">
                Награда XP
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#B45309] tabular-nums">
                +<NumberTicker value={earnedRewards.xp} />
              </div>
            </div>
            <div className="py-4 sm:pl-4">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8B93A1]">
                Люксы
              </div>
              <div className="mt-1.5 font-mono text-2xl font-bold text-[#111317] tabular-nums">
                +<NumberTicker value={earnedRewards.lux} />
              </div>
            </div>
          </div>

          {session.missedIds.length > 0 && (
            <div className="flex items-center gap-2.5 rounded-[12px] border border-[#F59E0B]/30 bg-[#F59E0B]/[0.08] px-4 py-3 text-xs text-[#5A6270]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={1.75} />
              <span>
                Ошибочных шагов отработано повторно:{' '}
                <strong className="font-mono tabular-nums text-[#111317]">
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
  const inlineFormula = promptParts.length === 1 ? extractFormulaCallout(promptParts[0]) : null;
  const showChoiceHotkeyHint =
    currentItem.question.type === 'single_choice' ||
    currentItem.question.type === 'true_false' ||
    currentItem.question.type === 'multiple_choice';

  return (
    <section className="flex min-h-[100dvh] w-full flex-col bg-[#F7F6F2] text-left text-[#111317]">
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-5 px-4 py-4 sm:px-8 sm:py-6 lg:px-12 lg:py-7">
        {/* Focus-mode Top Control Bar */}
        <header className="studio-card rounded-[18px] px-4 py-3.5 sm:px-6 sm:py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Button
                variant="secondary"
                size="icon"
                onClick={onExit}
                aria-label="Выйти из урока"
                className="h-10 w-10 shrink-0 rounded-[11px]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              </Button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate font-display text-sm font-bold text-[#111317] sm:text-base">
                    {title}
                  </span>
                </div>
                {subtitle && (
                  <div className="truncate font-mono text-[11px] text-[#5A6270]">{subtitle}</div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
              <span
                data-testid="lesson-combo-counter"
                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#111317]/[0.08] bg-[#F7F6F2] px-3 py-1.5 font-semibold text-[#111317]"
              >
                <Flame
                  className={
                    combo > 0
                      ? 'h-3.5 w-3.5 text-[#DC2626]'
                      : 'h-3.5 w-3.5 text-[#8B93A1]'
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
                  className="inline-flex items-center rounded-[10px] border-b-2 border-[#B45309] bg-[#F59E0B] px-3 py-1.5 font-bold text-[#111317]"
                >
                  КОМБО x{activeMultiplier.toFixed(1)}
                </motion.span>
              )}

              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-[10px] border border-[#111317]/[0.08] bg-white px-3 py-1.5 text-[#5A6270]">
                <span>Смена:</span>
                <strong className="text-[#B45309]">+{earnedRewards.xp} XP</strong>
                <span>·</span>
                <strong className="text-[#111317]">+{earnedRewards.lux} лк</strong>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Progress
              value={progressPct}
              showTicks={false}
              aria-label="Прогресс урока"
              indicatorClassName="bg-[#0284C7]"
              className="h-2 flex-1 rounded-full"
            />
            <span className="shrink-0 font-mono text-xs font-bold text-[#111317] tabular-nums">
              {session.currentIndex + 1} / {session.queue.length}
            </span>
          </div>
        </header>

        {/* Desktop Wide 2-Column Split-Screen Workspace */}
        <motion.div
          key={currentItem.key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
          className="grid flex-1 grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8"
        >
          {/* Left Column (5 cols): Prompt, Formula Callout & Context */}
          <article className="studio-card rounded-[22px] p-4 sm:p-7 space-y-4 sm:space-y-5 lg:col-span-5 lg:sticky lg:top-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111317]/[0.08] pb-3.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge variant="neutral">{currentItem.question.id}</Badge>
                <Badge variant="science">{STAGE_LABELS[currentItem.question.stage]}</Badge>
                <Badge variant="neutral">УР.{currentItem.question.difficulty}</Badge>
              </div>

              {currentItem.isRetry && (
                <Badge variant="warn" className="gap-1">
                  <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
                  <span>Повтор</span>
                </Badge>
              )}
            </div>

            <div className="space-y-4">
              <p className="font-display text-lg font-semibold leading-[1.42] tracking-[-0.015em] text-[#111317] sm:text-[21px]">
                {promptParts[0]}
              </p>

              {promptParts.slice(1).map((line, idx) => (
                <div
                  key={idx}
                  className="rounded-[14px] border border-[#0284C7]/20 bg-[#0284C7]/[0.06] px-4 py-3.5 font-mono text-base sm:text-lg font-semibold leading-snug text-[#0284C7] tabular-nums"
                >
                  {renderFormattedNotation(line)}
                </div>
              ))}

              {inlineFormula && (
                <div className="rounded-[14px] border border-[#0284C7]/20 bg-[#0284C7]/[0.05] px-4 py-3 space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#5A6270]">
                    Ключевое выражение
                  </div>
                  <div className="font-mono text-base sm:text-lg font-semibold text-[#0284C7] tabular-nums">
                    {renderFormattedNotation(inlineFormula)}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 border-t border-[#111317]/[0.08] pt-4">
              <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[#5A6270]">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" strokeWidth={1.75} />
                <span>{STAGE_HINTS[currentItem.question.stage]}</span>
              </div>

              <div className="flex items-center gap-2 font-mono text-[11px] text-[#8B93A1]">
                <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" strokeWidth={1.75} />
                <span className="truncate">{currentItem.question.moduleTitle}</span>
              </div>
            </div>
          </article>

          {/* Right Column (7 cols): Tactile Answer Surface & Primary Action */}
          <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-7">
            <div className="studio-card rounded-[22px] p-4 sm:p-7 space-y-4 sm:space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111317]/[0.08] pb-3.5">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A6270]">
                  {QUESTION_TYPE_LABELS[currentItem.question.type]}
                </span>

                {showChoiceHotkeyHint && (
                  <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8B93A1]">
                    <kbd className="rounded-[6px] border border-[#111317]/[0.12] bg-[#F7F6F2] px-1.5 py-0.5 text-[#111317]">
                      1–4
                    </kbd>
                    <span>выбор ответа</span>
                  </span>
                )}
              </div>

              <QuestionRenderer
                key={currentItem.key}
                prepared={currentItem.prepared}
                value={answerValue}
                disabled={session.awaitingNext}
                onChange={setAnswerValue}
              />
            </div>

            {/* Bottom Action Bar (non-occluding on mobile, clean right-aligned on desktop) */}
            <div className="flex items-center justify-between gap-3 pb-safe">
              <span className="hidden md:inline-flex items-center gap-1.5 font-mono text-xs text-[#5A6270]">
                <kbd className="rounded-[6px] border border-[#111317]/[0.12] bg-white px-2 py-0.5 text-[#111317]">
                  Enter
                </kbd>
                <span>проверить / далее</span>
              </span>

              <Button
                variant="primary"
                size="lg"
                disabled={!canSubmit}
                onClick={handleSubmit}
                className="h-12 w-full rounded-[14px] text-sm sm:ml-auto sm:w-auto sm:min-w-[260px]"
              >
                Проверить ответ
              </Button>
            </div>
          </div>
        </motion.div>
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
