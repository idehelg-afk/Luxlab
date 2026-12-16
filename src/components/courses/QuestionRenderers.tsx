import { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Link2 } from 'lucide-react';
import type { PreparedQuestion } from '@/lib/lessonEngine';
import { cn } from '@/lib/utils';
import type { UserAnswerValue } from '@/types/luxlab';

export interface QuestionRendererProps {
  prepared: PreparedQuestion;
  value: UserAnswerValue;
  disabled: boolean;
  onChange: (value: UserAnswerValue) => void;
}

const OPEN_SYMBOLS = ['ν', 'λ', 'Φ', 'η', 'Ω', 'β'];
const CALC_SYMBOLS = ['× 10^', 'e-', ',', '−'];

export function QuestionRenderer({
  prepared,
  value,
  disabled,
  onChange,
}: QuestionRendererProps) {
  const { question, displayOptions, leftItems, rightItems } = prepared;

  switch (question.type) {
    case 'single_choice':
      return (
        <SingleChoiceControl
          options={displayOptions}
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={onChange}
        />
      );

    case 'true_false':
      return (
        <TrueFalseControl
          options={displayOptions}
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={onChange}
        />
      );

    case 'multiple_choice':
      return (
        <MultipleChoiceControl
          options={displayOptions}
          value={Array.isArray(value) ? value : []}
          disabled={disabled}
          onChange={onChange}
        />
      );

    case 'fill_blank':
      if (displayOptions.length > 0) {
        return (
          <SingleChoiceControl
            options={displayOptions}
            value={typeof value === 'string' ? value : ''}
            disabled={disabled}
            onChange={onChange}
            isFormulaTile
          />
        );
      }
      return (
        <TextInputControl
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={onChange}
          placeholder="Введите пропущенный термин или символ..."
          hint="Поддерживаются регистр, греческие символы и латинские аналоги (ν / v)."
          quickSymbols={OPEN_SYMBOLS}
        />
      );

    case 'calculation':
      return (
        <TextInputControl
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={onChange}
          placeholder="Например: 3,31e-19 Дж или 3.31 × 10^-19"
          hint="Допуск по округлению ±2%. Поддерживаются «,» и «.», научная запись и единицы СИ."
          quickSymbols={CALC_SYMBOLS}
        />
      );

    case 'matching':
      return (
        <MatchingControl
          leftItems={leftItems}
          rightItems={rightItems}
          value={
            typeof value === 'object' && value !== null && !Array.isArray(value) ? value : {}
          }
          disabled={disabled}
          onChange={onChange}
        />
      );

    case 'ordering':
      return (
        <OrderingControl
          items={Array.isArray(value) && value.length > 0 ? value : displayOptions}
          disabled={disabled}
          onChange={onChange}
        />
      );
  }
}

function SingleChoiceControl({
  options,
  value,
  disabled,
  onChange,
  isFormulaTile = false,
}: {
  options: string[];
  value: string;
  disabled: boolean;
  onChange: (v: string) => void;
  isFormulaTile?: boolean;
}) {
  return (
    <div role="radiogroup" className="space-y-2.5">
      {options.map((opt, idx) => {
        const selected = value === opt;
        return (
          <button
            key={`${idx}-${opt}`}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(opt)}
            className={cn(
              'flex min-h-[54px] w-full items-center gap-3.5 rounded-[12px] border border-b-[3px] px-4 py-3 text-left cursor-pointer active:translate-y-[2px] active:border-b disabled:cursor-default disabled:active:translate-y-0',
              selected
                ? 'border-[#FFB347] border-b-[#A86A14] bg-[#FFB347]/14 text-[#F5F7FA]'
                : 'border-white/[0.10] border-b-[#07080A] bg-[#1B1F26] text-[#F5F7FA] hover:border-white/[0.22] hover:bg-[#222731]',
            )}
          >
            <span
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs font-semibold tabular-nums',
                selected
                  ? 'border-[#FFB347] bg-[#FFB347] text-[#0E1012]'
                  : 'border-white/[0.16] bg-[#0E1012] text-[#B8C1CC]',
              )}
            >
              {selected ? <Check className="h-3.5 w-3.5" strokeWidth={1.75} /> : idx + 1}
            </span>
            <span className={cn('text-sm sm:text-[15px] leading-snug', isFormulaTile && 'font-mono')}>
              {opt}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function TrueFalseControl({
  options,
  value,
  disabled,
  onChange,
}: {
  options: string[];
  value: string;
  disabled: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <div role="radiogroup" className="grid grid-cols-2 gap-3">
      {options.map((opt) => {
        const selected = value === opt;
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(opt)}
            className={cn(
              'flex min-h-[64px] flex-col items-center justify-center rounded-[12px] border border-b-[3px] px-4 py-3 font-semibold cursor-pointer active:translate-y-[2px] active:border-b disabled:cursor-default',
              selected
                ? 'border-[#FFB347] border-b-[#A86A14] bg-[#FFB347] text-[#0E1012]'
                : 'border-white/[0.10] border-b-[#07080A] bg-[#1B1F26] text-[#F5F7FA] hover:border-white/[0.22] hover:bg-[#222731]',
            )}
          >
            <span className="text-base">{opt}</span>
          </button>
        );
      })}
    </div>
  );
}

function MultipleChoiceControl({
  options,
  value,
  disabled,
  onChange,
}: {
  options: string[];
  value: string[];
  disabled: boolean;
  onChange: (v: string[]) => void;
}) {
  const toggle = (opt: string) => {
    if (value.includes(opt)) {
      onChange(value.filter((item) => item !== opt));
    } else {
      onChange([...value, opt]);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#B8C1CC]">
        Выберите все верные варианты
      </div>
      {options.map((opt, idx) => {
        const checked = value.includes(opt);
        return (
          <button
            key={`${idx}-${opt}`}
            type="button"
            role="checkbox"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => toggle(opt)}
            className={cn(
              'flex min-h-[54px] w-full items-center gap-3.5 rounded-[12px] border border-b-[3px] px-4 py-3 text-left cursor-pointer active:translate-y-[2px] active:border-b disabled:cursor-default',
              checked
                ? 'border-[#FFB347] border-b-[#A86A14] bg-[#FFB347]/14 text-[#F5F7FA]'
                : 'border-white/[0.10] border-b-[#07080A] bg-[#1B1F26] text-[#F5F7FA] hover:border-white/[0.22] hover:bg-[#222731]',
            )}
          >
            <span
              className={cn(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border',
                checked
                  ? 'border-[#FFB347] bg-[#FFB347] text-[#0E1012]'
                  : 'border-white/[0.22] bg-[#0E1012]',
              )}
            >
              {checked && <Check className="h-3.5 w-3.5" strokeWidth={1.75} />}
            </span>
            <span className="text-sm sm:text-[15px] leading-snug">{opt}</span>
          </button>
        );
      })}
    </div>
  );
}

function TextInputControl({
  value,
  disabled,
  onChange,
  placeholder,
  hint,
  quickSymbols,
}: {
  value: string;
  disabled: boolean;
  onChange: (v: string) => void;
  placeholder: string;
  hint: string;
  quickSymbols: string[];
}) {
  return (
    <div className="space-y-3">
      <label className="block">
        <span className="sr-only">Поле ввода ответа</span>
        <input
          type="text"
          inputMode="text"
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label="Ответ"
          className="min-h-12 w-full rounded-[12px] border border-white/[0.16] bg-[#0E1012] px-4 py-3 font-mono text-base text-[#F5F7FA] tabular-nums placeholder:font-sans placeholder:text-[#8490A0] focus:border-[#7DD3FC] focus:outline-none disabled:opacity-60"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#B8C1CC]">
          Вставка:
        </span>
        {quickSymbols.map((sym) => (
          <button
            key={sym}
            type="button"
            disabled={disabled}
            onClick={() => onChange(`${value}${sym}`)}
            className="min-h-8 rounded-[8px] border border-white/[0.12] border-b-2 border-b-[#07080A] bg-[#1B1F26] px-3 py-1 font-mono text-xs font-medium text-[#F5F7FA] hover:border-[#7DD3FC] active:translate-y-[1px] cursor-pointer disabled:opacity-45"
          >
            {sym}
          </button>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-[#B8C1CC]">{hint}</p>
    </div>
  );
}

function MatchingControl({
  leftItems,
  rightItems,
  value,
  disabled,
  onChange,
}: {
  leftItems: string[];
  rightItems: string[];
  value: Record<string, string>;
  disabled: boolean;
  onChange: (v: Record<string, string>) => void;
}) {
  const [selectedLeft, setSelectedLeft] = useState<string | null>(leftItems[0] ?? null);

  const pairIndexByLeft = new Map<string, number>();
  const pairIndexByRight = new Map<string, number>();
  leftItems.forEach((left, idx) => {
    const right = value[left];
    if (right) {
      pairIndexByLeft.set(left, idx + 1);
      pairIndexByRight.set(right, idx + 1);
    }
  });

  const handleSelectLeft = (left: string) => {
    if (disabled) return;
    if (selectedLeft === left && value[left]) {
      const next = { ...value };
      delete next[left];
      onChange(next);
      return;
    }
    setSelectedLeft(left);
  };

  const handleSelectRight = (right: string) => {
    if (disabled) return;
    const targetLeft =
      selectedLeft ?? leftItems.find((item) => !value[item]) ?? leftItems[0] ?? null;
    if (!targetLeft) return;

    const next: Record<string, string> = {};
    for (const [k, v] of Object.entries(value)) {
      if (v !== right && k !== targetLeft) {
        next[k] = v;
      }
    }
    next[targetLeft] = right;
    onChange(next);

    const nextUnpaired = leftItems.find((item) => !next[item]);
    setSelectedLeft(nextUnpaired ?? null);
  };

  return (
    <div className="space-y-3" data-testid="matching-control">
      <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[#B8C1CC]">
        <Link2 className="h-3.5 w-3.5 text-[#7DD3FC]" strokeWidth={1.75} />
        <span>Выберите элемент слева, затем пару справа</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#B8C1CC]">
            Величина / термин
          </div>
          {leftItems.map((left, idx) => {
            const active = selectedLeft === left;
            const chipNum = pairIndexByLeft.get(left);
            return (
              <button
                key={left}
                type="button"
                disabled={disabled}
                data-testid={`match-left-${idx}`}
                onClick={() => handleSelectLeft(left)}
                className={cn(
                  'flex min-h-[50px] w-full items-start justify-between gap-2 rounded-[12px] border border-b-[3px] p-3 text-left text-xs sm:text-sm leading-snug cursor-pointer disabled:cursor-default',
                  active
                    ? 'border-[#FFB347] border-b-[#A86A14] bg-[#FFB347]/14 text-[#F5F7FA]'
                    : chipNum
                      ? 'border-white/[0.22] border-b-[#07080A] bg-[#222832] text-[#F5F7FA]'
                      : 'border-white/[0.10] border-b-[#07080A] bg-[#1B1F26] text-[#F5F7FA]',
                )}
              >
                <span className="break-words">{left}</span>
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] font-mono text-[10px] font-bold tabular-nums',
                    chipNum
                      ? 'bg-[#FFB347] text-[#0E1012]'
                      : 'border border-white/[0.14] bg-[#0E1012] text-[#B8C1CC]',
                  )}
                >
                  {chipNum ?? idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#B8C1CC]">
            Соответствие
          </div>
          {rightItems.map((right, idx) => {
            const chipNum = pairIndexByRight.get(right);
            return (
              <button
                key={right}
                type="button"
                disabled={disabled}
                data-testid={`match-right-${idx}`}
                onClick={() => handleSelectRight(right)}
                className={cn(
                  'flex min-h-[50px] w-full items-start justify-between gap-2 rounded-[12px] border border-b-[3px] p-3 text-left text-xs sm:text-sm leading-snug cursor-pointer disabled:cursor-default',
                  chipNum
                    ? 'border-[#FFB347]/75 border-b-[#A86A14] bg-[#FFB347]/14 text-[#F5F7FA]'
                    : 'border-white/[0.10] border-b-[#07080A] bg-[#1B1F26] text-[#F5F7FA] hover:border-white/[0.22]',
                )}
              >
                <span className="break-words">{right}</span>
                {chipNum && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] bg-[#FFB347] font-mono text-[10px] font-bold text-[#0E1012] tabular-nums">
                    {chipNum}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function OrderingControl({
  items,
  disabled,
  onChange,
}: {
  items: string[];
  disabled: boolean;
  onChange: (next: string[]) => void;
}) {
  const move = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const tmp = next[index];
    next[index] = next[target];
    next[target] = tmp;
    onChange(next);
  };

  return (
    <div className="space-y-2.5" data-testid="ordering-control">
      <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#B8C1CC]">
        Выстройте правильную последовательность сверху вниз
      </div>
      {items.map((item, idx) => (
        <div
          key={item}
          className="flex min-h-[54px] items-center justify-between gap-3 rounded-[12px] border border-white/[0.10] border-b-[3px] border-b-[#07080A] bg-[#1B1F26] px-3.5 py-2.5"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-white/[0.12] bg-[#0E1012] font-mono text-xs font-bold text-[#7DD3FC] tabular-nums">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <span className="text-sm sm:text-[15px] leading-snug text-[#F5F7FA]">{item}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={disabled || idx === 0}
              aria-label={`Поднять «${item}» выше`}
              onClick={() => move(idx, -1)}
              className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-white/[0.14] bg-[#0E1012] text-[#F5F7FA] hover:border-[#FFB347] cursor-pointer disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={disabled || idx === items.length - 1}
              aria-label={`Опустить «${item}» ниже`}
              onClick={() => move(idx, 1)}
              className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-white/[0.14] bg-[#0E1012] text-[#F5F7FA] hover:border-[#FFB347] cursor-pointer disabled:opacity-30"
            >
              <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
