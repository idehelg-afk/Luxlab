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
          isCorrect ? 'border-t-[#2FD08F]' : 'border-t-[#E5534B]',
        )}
      >
        <DrawerHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {isCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-[#2FD08F]" strokeWidth={1.75} />
              ) : (
                <XCircle className="h-5 w-5 text-[#E5534B]" strokeWidth={1.75} />
              )}
              <DrawerTitle
                className={cn(
                  'font-mono text-sm font-bold uppercase tracking-[0.1em]',
                  isCorrect ? 'text-[#2FD08F]' : 'text-[#E5534B]',
                )}
              >
                {isCorrect ? 'ВЕРНО' : 'ОШИБКА'}
              </DrawerTitle>
            </div>

            <Badge variant="neutral" className="gap-1 text-[#B8C1CC]">
              <FileText className="h-3 w-3 text-[#7DD3FC]" strokeWidth={1.75} />
              <span>{question.sourceSlide}</span>
            </Badge>
          </div>

          <div className="mt-3 border-y border-white/[0.08] py-3">
            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#B8C1CC]">
              Эталонный ключ
            </div>
            <div
              data-testid="feedback-correct-answer"
              className="mt-1 font-mono text-sm font-semibold text-[#F5F7FA] tabular-nums break-words"
            >
              {canonical}
            </div>
          </div>

          <DrawerDescription
            data-testid="feedback-explanation"
            className="mt-3 text-sm leading-relaxed text-[#B8C1CC]"
          >
            {question.explanation}
          </DrawerDescription>

          {!isCorrect && (
            <div className="mt-2.5 flex items-center gap-2 border-t border-white/[0.08] pt-2.5 text-xs text-[#FFB347]">
              <RotateCcw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span>Задание вернётся через 2–3 шага и добавлено в «Работу над ошибками».</span>
            </div>
          )}
        </DrawerHeader>

        <DrawerFooter>
          <Button
            variant="primary"
            size="lg"
            onClick={onNext}
            className="h-12 w-full rounded-[14px] text-sm"
          >
            <span>{isLastQuestion ? 'Завершить урок' : 'Далее'}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
