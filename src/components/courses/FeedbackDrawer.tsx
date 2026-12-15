import { ArrowRight, CheckCircle2, FileText, RotateCcw, XCircle } from 'lucide-react';
import { formatCorrectAnswer } from '@/lib/answerChecker';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { cn } from '@/lib/utils';
import type { LuxQuestion } from '@/types/luxlab';

export interface FeedbackDrawerProps {
  open: boolean;
  isCorrect: boolean | null;
  question: LuxQuestion;
  isLastQuestion: boolean;
  onNext: () => void;
}

export function FeedbackDrawer({
  open,
  isCorrect,
  question,
  isLastQuestion,
  onNext,
}: FeedbackDrawerProps) {
  // Strictly never mount/reveal answer, explanation, or sourceSlide before submission
  if (!open || isCorrect === null) {
    return null;
  }

  const canonical = formatCorrectAnswer(question);

  return (
    <Drawer open={open} dismissible={false}>
      <DrawerContent
        data-testid="feedback-drawer"
        className={cn(
          'border-t-2',
          isCorrect ? 'border-t-[var(--status-ok)]' : 'border-t-[var(--status-crit)]',
        )}
      >
        <DrawerHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-[var(--status-ok)]" strokeWidth={2} />
              ) : (
                <XCircle className="h-5 w-5 text-[var(--status-crit)]" strokeWidth={2} />
              )}
              <DrawerTitle
                className={cn(
                  'font-mono text-sm uppercase tracking-[0.08em]',
                  isCorrect ? 'text-[var(--status-ok)]' : 'text-[var(--status-crit)]',
                )}
              >
                {isCorrect ? 'ВЕРНО' : 'ОШИБКА'}
              </DrawerTitle>
            </div>

            <Badge variant="neutral" className="gap-1">
              <FileText className="h-3 w-3" strokeWidth={1.75} />
              <span>{question.sourceSlide}</span>
            </Badge>
          </div>

          <div className="mt-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
              Эталонный ключ
            </div>
            <div
              data-testid="feedback-correct-answer"
              className="mt-1 font-mono text-sm font-medium text-[var(--text-primary)] tabular-nums break-words"
            >
              {canonical}
            </div>
          </div>

          <DrawerDescription
            data-testid="feedback-explanation"
            className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]"
          >
            {question.explanation}
          </DrawerDescription>

          {!isCorrect && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--status-warn)]/35 bg-[var(--status-warn-soft)] px-2.5 py-1.5 text-xs text-[var(--status-warn)]">
              <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Задание вернётся через 2–3 шага и добавлено в «Работу над ошибками».</span>
            </div>
          )}
        </DrawerHeader>

        <DrawerFooter>
          <Button variant="primary" size="lg" onClick={onNext} className="w-full">
            <span>{isLastQuestion ? 'Завершить урок' : 'Далее'}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
