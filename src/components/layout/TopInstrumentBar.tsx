import { BookMarked, Flame, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface TopInstrumentBarProps {
  xp: number;
  streak: number;
  lux: number;
  onOpenGlossary: () => void;
}

export function TopInstrumentBar({
  streak,
  lux,
  onOpenGlossary,
}: TopInstrumentBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[var(--border-hairline)] bg-[#0B0D11]/92 backdrop-blur-xl lg:hidden">
      <div className="mx-auto flex h-full max-w-4xl items-center justify-between gap-2 px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-white/15 bg-[#121721]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <circle cx="12" cy="12" r="3.2" fill="#F5A623" />
              <circle cx="12" cy="12" r="7" stroke="#22D3EE" strokeWidth="1.1" strokeOpacity="0.65" />
              <path
                d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M18.6 5.4l-1.9 1.9M7.3 16.7l-1.9 1.9"
                stroke="#F5A623"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <span className="font-[var(--font-display)] text-sm font-bold tracking-[0.14em] text-[var(--text-primary)]">
            LUXLAB
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <span
              title="Ударный режим (дней подряд)"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-white/10 bg-[#121721] px-2.5 text-[var(--text-primary)]"
            >
              <Flame className="h-3.5 w-3.5 text-[var(--accent-coral)]" strokeWidth={2} />
              <span className="font-semibold">{streak}</span>
            </span>
            <span
              title="Баланс Люксов"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-soft)] px-2.5 text-[var(--accent-primary)]"
            >
              <Sun className="h-3.5 w-3.5" strokeWidth={2} />
              <span className="font-semibold">{lux}</span>
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenGlossary}
            aria-label="Открыть глоссарий"
            className="h-8 gap-1.5 rounded-full px-2.5 text-xs"
          >
            <BookMarked className="h-3.5 w-3.5 text-[var(--accent-cyan)]" strokeWidth={1.85} />
            <span className="hidden sm:inline">Глоссарий</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
