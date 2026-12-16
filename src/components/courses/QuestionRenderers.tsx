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

const LETTER_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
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
    <div role="radiogroup" className="space-y-3">
      {options.map((opt, idx) => {
        const selected = value === opt;
        const letter = LETTER_KEYS[idx] ?? String(idx + 1);
        return (
          <button
            key={`${idx}-${opt}`}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(opt)}
            className={cn(
              'group flex min-h-[60px] w-full items-center gap-3.5 rounded-[14px] border border-b-[3px] px-4 py-3.5 text-left cursor-pointer active:translate-y-[1px] active:border-b-2 disabled:cursor-default disabled:active:translate-y-0',
              selected
                ? 'border-[#F59E0B] border-b-[#B45309] bg-[#F59E0B]/[0.10] text-[#111317]'
                : 'border-[#111317]/[0.10] border-b-[#111317]/[0.16] bg-white text-[#111317] hover:border-[#111317]/[0.24] hover:bg-[#FAFAF7]',
            )}
          >
            <span
              className={cn(
                'flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border font-mono text-xs font-bold tabular-nums',
                selected
                  ? 'border-[#B45309]/40 bg-[#F59E0B] text-[#111317]'
                  : 'border-[#111317]/[0.10] bg-[#F7F6F2] text-[#5A6270] group-hover:border-[#111317]/[0.20] group-hover:text-[#111317]',
              )}
            >
              {selected ? <Check className="h-4 w-4" strokeWidth={1.75} /> : letter}
            </span>
            <span
              className={cn(
                'flex-1 text-sm sm:text-[15px] font-medium leading-snug text-[#111317]',
                isFormulaTile && 'font-mono text-[#0284C7] font-semibold',
              )}
            >
              {opt}
            </span>
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-[#111317]/[0.08] bg-[#F7F6F2] px-1.5 font-mono text-[10px] text-[#8B93A1] tabular-nums"
            >
              {idx + 1}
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
    <div role="radiogroup" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {options.map((opt, idx) => {
        const selected = value === opt;
        const letter = LETTER_KEYS[idx] ?? String(idx + 1);
        return (
          <button
            key={opt}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(opt)}
            className={cn(
              'flex min-h-[82px] items-center justify-between gap-3 rounded-[16px] border border-b-[3px] px-5 py-4 font-semibold cursor-pointer active:translate-y-[1px] active:border-b-2 disabled:cursor-default',
              selected
                ? 'border-[#F59E0B] border-b-[#B45309] bg-[#F59E0B] text-[#111317]'
                : 'border-[#111317]/[0.10] border-b-[#111317]/[0.16] bg-white text-[#111317] hover:border-[#111317]/[0.24] hover:bg-[#FAFAF7]',
            )}
          >
            <span className="flex items-center gap-3">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border font-mono text-xs font-bold',
                  selected
                    ? 'border-[#111317]/20 bg-[#111317] text-[#F59E0B]'
                    : 'border-[#111317]/[0.10] bg-[#F7F6F2] text-[#5A6270]',
                )}
              >
                {selected ? <Check className="h-4 w-4" strokeWidth={1.75} /> : letter}
              </span>
              <span className="text-base">{opt}</span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                'hidden sm:inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border px-1.5 font-mono text-[10px] tabular-nums',
                selected
                  ? 'border-[#111317]/20 bg-[#111317]/10 text-[#111317]'
                  : 'border-[#111317]/[0.08] bg-[#F7F6F2] text-[#8B93A1]',
              )}
            >
              {idx + 1}
            </span>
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
    <div className="space-y-3">
      <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#5A6270]">
        Выберите все верные варианты
      </div>
      {options.map((opt, idx) => {
        const checked = value.includes(opt);
        const letter = LETTER_KEYS[idx] ?? String(idx + 1);
        return (
          <button
            key={`${idx}-${opt}`}
            type="button"
            role="checkbox"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => toggle(opt)}
            className={cn(
              'group flex min-h-[60px] w-full items-center gap-3.5 rounded-[14px] border border-b-[3px] px-4 py-3.5 text-left cursor-pointer active:translate-y-[1px] active:border-b-2 disabled:cursor-default',
              checked
                ? 'border-[#F59E0B] border-b-[#B45309] bg-[#F59E0B]/[0.10] text-[#111317]'
                : 'border-[#111317]/[0.10] border-b-[#111317]/[0.16] bg-white text-[#111317] hover:border-[#111317]/[0.24] hover:bg-[#FAFAF7]',
            )}
          >
            <span
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border font-mono text-xs font-bold',
                checked
                  ? 'border-[#B45309]/40 bg-[#F59E0B] text-[#111317]'
                  : 'border-[#111317]/[0.14] bg-[#F7F6F2] text-[#5A6270]',
              )}
            >
              {checked ? <Check className="h-4 w-4" strokeWidth={1.75} /> : letter}
            </span>
            <span className="flex-1 text-sm sm:text-[15px] font-medium leading-snug text-[#111317]">
              {opt}
            </span>
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-[#111317]/[0.08] bg-[#F7F6F2] px-1.5 font-mono text-[10px] text-[#8B93A1] tabular-nums"
            >
              {idx + 1}
            </span>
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
    <div className="space-y-4">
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
          className="min-h-14 w-full rounded-[14px] border border-[#111317]/[0.14] bg-[#F7F6F2] px-4 py-3.5 font-mono text-base sm:text-lg font-medium text-[#111317] tabular-nums placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-[#8B93A1] focus:border-[#0284C7] focus:bg-white focus:outline-none disabled:opacity-60"
        />
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#5A6270]">
          Быстрая вставка:
        </span>
        {quickSymbols.map((sym) => (
          <button
            key={sym}
            type="button"
            disabled={disabled}
            onClick={() => onChange(`${value}${sym}`)}
            className="min-h-9 rounded-[9px] border border-[#111317]/[0.12] border-b-2 border-b-[#111317]/[0.18] bg-white px-3 py-1 font-mono text-xs font-semibold text-[#0284C7] hover:border-[#0284C7]/50 hover:bg-[#0284C7]/[0.05] active:translate-y-[1px] cursor-pointer disabled:opacity-45"
          >
            {sym}
          </button>
        ))}
      </div>

      <p className="rounded-[12px] border border-[#111317]/[0.07] bg-[#F7F6F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#5A6270]">
        {hint}
      </p>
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
    <div className="space-y-3.5" data-testid="matching-control">
      <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[#5A6270]">
        <Link2 className="h-3.5 w-3.5 text-[#0284C7]" strokeWidth={1.75} />
        <span>Выберите элемент слева, затем пару справа</span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8B93A1]">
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
                  'flex min-h-[54px] w-full items-start justify-between gap-2 rounded-[13px] border border-b-[3px] p-3 text-left text-xs sm:text-sm font-medium leading-snug cursor-pointer disabled:cursor-default',
                  active
                    ? 'border-[#F59E0B] border-b-[#B45309] bg-[#F59E0B]/[0.12] text-[#111317]'
                    : chipNum
                      ? 'border-[#0284C7]/45 border-b-[#0284C7]/60 bg-[#0284C7]/[0.06] text-[#111317]'
                      : 'border-[#111317]/[0.10] border-b-[#111317]/[0.16] bg-white text-[#111317] hover:border-[#111317]/[0.22]',
                )}
              >
                <span className="break-words">{left}</span>
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] font-mono text-[10px] font-bold tabular-nums',
                    chipNum
                      ? 'bg-[#F59E0B] text-[#111317]'
                      : active
                        ? 'bg-[#111317] text-white'
                        : 'border border-[#111317]/[0.10] bg-[#F7F6F2] text-[#5A6270]',
                  )}
                >
                  {chipNum ?? idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8B93A1]">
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
                  'flex min-h-[54px] w-full items-start justify-between gap-2 rounded-[13px] border border-b-[3px] p-3 text-left text-xs sm:text-sm font-medium leading-snug cursor-pointer disabled:cursor-default',
                  chipNum
                    ? 'border-[#F59E0B] border-b-[#B45309] bg-[#F59E0B]/[0.12] text-[#111317]'
                    : 'border-[#111317]/[0.10] border-b-[#111317]/[0.16] bg-white text-[#111317] hover:border-[#0284C7]/50 hover:bg-[#0284C7]/[0.04]',
                )}
              >
                <span className="break-words">{right}</span>
                {chipNum && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] bg-[#F59E0B] font-mono text-[10px] font-bold text-[#111317] tabular-nums">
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
    <div className="space-y-3" data-testid="ordering-control">
      <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#5A6270]">
        Выстройте правильную последовательность сверху вниз
      </div>
      {items.map((item, idx) => (
        <div
          key={item}
          className="flex min-h-[58px] items-center justify-between gap-3 rounded-[14px] border border-[#111317]/[0.10] border-b-[3px] border-b-[#111317]/[0.16] bg-white px-4 py-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#0284C7]/25 bg-[#0284C7]/[0.08] font-mono text-xs font-bold text-[#0284C7] tabular-nums">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <span className="text-sm sm:text-[15px] font-medium leading-snug text-[#111317]">
              {item}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={disabled || idx === 0}
              aria-label={`Поднять «${item}» выше`}
              onClick={() => move(idx, -1)}
              className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-[#111317]/[0.12] bg-[#F7F6F2] text-[#111317] hover:border-[#F59E0B] hover:bg-[#F59E0B]/10 cursor-pointer disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={disabled || idx === items.length - 1}
              aria-label={`Опустить «${item}» ниже`}
              onClick={() => move(idx, 1)}
              className="flex h-9 w-9 items-center justify-center rounded-[9px] border border-[#111317]/[0.12] bg-[#F7F6F2] text-[#111317] hover:border-[#F59E0B] hover:bg-[#F59E0B]/10 cursor-pointer disabled:opacity-30"
            >
              <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
