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
          'max-w-full lg:max-w-[1160px] rounded-t-[24px] border-t-[3px] border-x border-[#111317]/[0.10] bg-white text-[#111317]',
          isCorrect ? 'border-t-[#16A34A]' : 'border-t-[#DC2626]',
        )}
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between lg:gap-8 lg:px-6 lg:py-3">
          <DrawerHeader className="flex-1 px-5 pt-3 pb-2 lg:px-2 lg:py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-[10px]',
                    isCorrect
                      ? 'bg-[#16A34A]/12 text-[#16A34A]'
                      : 'bg-[#DC2626]/12 text-[#DC2626]',
                  )}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="h-5 w-5" strokeWidth={1.75} />
                  ) : (
                    <XCircle className="h-5 w-5" strokeWidth={1.75} />
                  )}
                </span>
                <DrawerTitle
                  className={cn(
                    'font-mono text-sm font-bold uppercase tracking-[0.1em]',
                    isCorrect ? 'text-[#16A34A]' : 'text-[#DC2626]',
                  )}
                >
                  {isCorrect ? 'ВЕРНО' : 'ОШИБКА'}
                </DrawerTitle>
              </div>

              <Badge variant="science" className="gap-1.5">
                <FileText className="h-3 w-3" strokeWidth={1.75} />
                <span>{question.sourceSlide}</span>
              </Badge>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 border-y border-[#111317]/[0.08] py-3 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8B93A1]">
                  Эталонный ключ
                </div>
                <div
                  data-testid="feedback-correct-answer"
                  className="mt-1 font-mono text-sm sm:text-[15px] font-semibold text-[#0284C7] tabular-nums break-words"
                >
                  {canonical}
                </div>
              </div>

              <div className="lg:col-span-7 lg:border-l lg:border-[#111317]/[0.08] lg:pl-4">
                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8B93A1]">
                  Пояснение
                </div>
                <DrawerDescription
                  data-testid="feedback-explanation"
                  className="mt-1 text-sm leading-relaxed text-[#5A6270]"
                >
                  {question.explanation}
                </DrawerDescription>
              </div>
            </div>

            {!isCorrect && (
              <div className="mt-2.5 flex items-center gap-2 text-xs font-medium text-[#B45309]">
                <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" strokeWidth={1.75} />
                <span>Задание вернётся через 2–3 шага и добавлено в «Повторение ошибок».</span>
              </div>
            )}
          </DrawerHeader>

          <DrawerFooter className="shrink-0 px-5 py-3.5 lg:mt-0 lg:w-[240px] lg:px-0 lg:py-2">
            <Button
              variant="primary"
              size="lg"
              onClick={onNext}
              className="h-12 w-full rounded-[14px] text-sm"
            >
              <span>{isLastQuestion ? 'Завершить урок' : 'Далее'}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Button>
            <span className="hidden lg:block text-center font-mono text-[11px] text-[#8B93A1]">
              Нажмите Enter для перехода
            </span>
          </DrawerFooter>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
