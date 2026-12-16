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
                <CheckCircle2 className="h-5 w-5 text-[var(--status-ok)]" strokeWidth={2.2} />
              ) : (
                <XCircle className="h-5 w-5 text-[var(--status-crit)]" strokeWidth={2.2} />
              )}
              <DrawerTitle
                className={cn(
                  'font-mono text-sm font-bold uppercase tracking-[0.1em]',
                  isCorrect ? 'text-[var(--status-ok)]' : 'text-[var(--status-crit)]',
                )}
              >
                {isCorrect ? 'ВЕРНО' : 'ОШИБКА'}
              </DrawerTitle>
            </div>

            <Badge variant="neutral" className="gap-1 text-[#C8D1DF]">
              <FileText className="h-3 w-3 text-[var(--accent-cyan)]" strokeWidth={1.85} />
              <span>{question.sourceSlide}</span>
            </Badge>
          </div>

          <div className="mt-3 rounded-[12px] border border-white/12 bg-[#0B0D11] p-3.5">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#C8D1DF]">
              Эталонный ключ
            </div>
            <div
              data-testid="feedback-correct-answer"
              className="mt-1 font-mono text-sm font-semibold text-[#F8FAFC] tabular-nums break-words"
            >
              {canonical}
            </div>
          </div>

          <DrawerDescription
            data-testid="feedback-explanation"
            className="mt-3 text-sm leading-relaxed text-[#C8D1DF]"
          >
            {question.explanation}
          </DrawerDescription>

          {!isCorrect && (
            <div className="mt-2.5 inline-flex items-center gap-2 rounded-[10px] border border-[var(--status-warn)]/40 bg-[var(--status-warn-soft)] px-3 py-2 text-xs text-[#F8FAFC]">
              <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[var(--status-warn)]" strokeWidth={2} />
              <span>Задание вернётся через 2–3 шага и добавлено в «Работу над ошибками».</span>
            </div>
          )}
        </DrawerHeader>

        <DrawerFooter>
          <Button
            variant="primary"
            size="lg"
            onClick={onNext}
            className="h-12 w-full rounded-full text-sm font-semibold"
          >
            <span>{isLastQuestion ? 'Завершить урок' : 'Далее'}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
