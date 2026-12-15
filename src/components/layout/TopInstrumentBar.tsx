import { Flame, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { KelvinMode } from '@/types/luxlab';

const KELVIN_OPTIONS: readonly KelvinMode[] = ['2700', '4000', '6500'];

export interface TopInstrumentBarProps {
  kelvinMode: KelvinMode;
  streak: number;
  lux: number;
  onChangeKelvin: (mode: KelvinMode) => void;
}

export function TopInstrumentBar({
  kelvinMode,
  streak,
  lux,
  onChangeKelvin,
}: TopInstrumentBarProps) {
  return (
    <header className="sticky top-0 z-30 h-[52px] border-b border-[var(--border-hairline)] bg-[var(--surface-panel)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-md items-center justify-between gap-2 px-3">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 rounded-full bg-[var(--accent-primary)] ring-4 ring-[var(--accent-soft)]"
          />
          <span className="font-[var(--font-display)] text-sm font-bold tracking-[0.12em] text-[var(--text-primary)]">
            LUXLAB
          </span>
        </div>

        <div
          role="group"
          aria-label="Цветовая температура интерфейса"
          className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-0.5"
        >
          {KELVIN_OPTIONS.map((mode) => {
            const active = kelvinMode === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeKelvin(mode)}
                className={cn(
                  'rounded-full px-2 py-1 font-mono text-[10px] font-semibold tracking-[0.04em] tabular-nums cursor-pointer',
                  active
                    ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]',
                )}
              >
                {mode}K
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span
            title="Ударный режим (дней подряд)"
            className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-1.5 py-1 text-[var(--text-primary)]"
          >
            <Flame className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <span>{streak}</span>
          </span>
          <span
            title="Баланс Люксов"
            className="inline-flex items-center gap-1 rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-1.5 py-1 text-[var(--text-primary)]"
          >
            <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <span>{lux}</span>
          </span>
        </div>
      </div>
    </header>
  );
}
