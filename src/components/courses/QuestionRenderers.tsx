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
              'flex min-h-[48px] w-full items-center gap-3 rounded-[10px] border px-3.5 py-3 text-left cursor-pointer disabled:cursor-default',
              selected
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:border-[var(--border-reticle)] hover:bg-[var(--surface-card-elevated)]',
            )}
          >
            <span
              className={cn(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border font-mono text-[10px] tabular-nums',
                selected
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-reticle)] bg-[var(--surface-panel)] text-[var(--text-muted)]',
              )}
            >
              {selected ? <Check className="h-3 w-3" strokeWidth={2.5} /> : idx + 1}
            </span>
            <span className={cn('text-sm leading-snug', isFormulaTile && 'font-mono')}>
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
              'flex min-h-[60px] flex-col items-center justify-center rounded-[12px] border px-4 py-3 font-semibold cursor-pointer disabled:cursor-default',
              selected
                ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:border-[var(--border-reticle)]',
            )}
          >
            <span className="text-sm">{opt}</span>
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
      <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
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
              'flex min-h-[48px] w-full items-center gap-3 rounded-[10px] border px-3.5 py-3 text-left cursor-pointer disabled:cursor-default',
              checked
                ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:border-[var(--border-reticle)]',
            )}
          >
            <span
              className={cn(
                'flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border',
                checked
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-reticle)] bg-[var(--surface-panel)]',
              )}
            >
              {checked && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
            </span>
            <span className="text-sm leading-snug">{opt}</span>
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
    <div className="space-y-2.5">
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
          className="min-h-12 w-full rounded-[10px] border border-[var(--border-reticle)] bg-[var(--surface-panel)] px-3.5 py-3 font-mono text-sm text-[var(--text-primary)] tabular-nums placeholder:font-sans placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none disabled:opacity-60"
        />
      </label>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
          Вставка:
        </span>
        {quickSymbols.map((sym) => (
          <button
            key={sym}
            type="button"
            disabled={disabled}
            onClick={() => onChange(`${value}${sym}`)}
            className="min-h-8 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer disabled:opacity-45"
          >
            {sym}
          </button>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-[var(--text-muted)]">{hint}</p>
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

    // Auto-advance selection to next unpaired left item
    const nextUnpaired = leftItems.find((item) => !next[item]);
    setSelectedLeft(nextUnpaired ?? null);
  };

  return (
    <div className="space-y-3" data-testid="matching-control">
      <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
        <Link2 className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
        <span>Выберите элемент слева, затем пару справа</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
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
                  'flex min-h-[48px] w-full items-start justify-between gap-2 rounded-[10px] border p-2.5 text-left text-xs leading-snug cursor-pointer disabled:cursor-default',
                  active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : chipNum
                      ? 'border-[var(--border-reticle)] bg-[var(--surface-card-elevated)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)]',
                )}
              >
                <span className="break-words">{left}</span>
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] font-mono text-[10px] font-bold tabular-nums',
                    chipNum
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                      : 'border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-muted)]',
                  )}
                >
                  {chipNum ?? idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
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
                  'flex min-h-[48px] w-full items-start justify-between gap-2 rounded-[10px] border p-2.5 text-left text-xs leading-snug cursor-pointer disabled:cursor-default',
                  chipNum
                    ? 'border-[var(--accent-primary)]/70 bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-primary)] hover:border-[var(--border-reticle)]',
                )}
              >
                <span className="break-words">{right}</span>
                {chipNum && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-[var(--accent-primary)] font-mono text-[10px] font-bold text-[var(--accent-ink)] tabular-nums">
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
    <div className="space-y-2" data-testid="ordering-control">
      <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
        Выстройте правильную последовательность сверху вниз
      </div>
      {items.map((item, idx) => (
        <div
          key={item}
          className="instrument-card flex min-h-[52px] items-center justify-between gap-2.5 rounded-[10px] px-3 py-2"
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] font-mono text-xs font-semibold text-[var(--accent-primary)] tabular-nums">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <span className="text-sm leading-snug text-[var(--text-primary)]">{item}</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={disabled || idx === 0}
              aria-label={`Поднять «${item}» выше`}
              onClick={() => move(idx, -1)}
              className="flex h-9 w-9 items-center justify-center rounded-[7px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={disabled || idx === items.length - 1}
              aria-label={`Опустить «${item}» ниже`}
              onClick={() => move(idx, 1)}
              className="flex h-9 w-9 items-center justify-center rounded-[7px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer disabled:opacity-30"
            >
              <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
