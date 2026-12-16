import { BookMarked, Flame, Sun } from 'lucide-react';
import { getEngineerRank } from '@/lib/motivation';
import { Button } from '@/components/ui/button';

export interface TopInstrumentBarProps {
  xp: number;
  streak: number;
  lux: number;
  onOpenGlossary: () => void;
}

export function TopInstrumentBar({
  xp,
  streak,
  lux,
  onOpenGlossary,
}: TopInstrumentBarProps) {
  const rank = getEngineerRank(xp);

  return (
    <header className="sticky top-0 z-30 h-[56px] border-b border-[var(--border-hairline)] bg-[var(--surface-panel)]/95 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex h-full max-w-4xl items-center justify-between gap-2 px-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-reticle)] bg-[var(--surface-chassis)]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <circle cx="12" cy="12" r="3.2" fill="#F5A623" />
              <path
                d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"
                stroke="#F5A623"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="font-[var(--font-display)] text-sm font-bold tracking-[0.12em] text-[var(--text-primary)]">
              LUXLAB
            </div>
            <div className="hidden truncate font-mono text-[10px] text-[var(--text-muted)] sm:block">
              Ранг {rank.level}/5 · {rank.title}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onOpenGlossary}
            className="h-8 gap-1.5 px-2.5 text-xs"
          >
            <BookMarked className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <span className="hidden xs:inline sm:inline">Глоссарий</span>
          </Button>

          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <span
              title="Ударный режим (дней подряд)"
              className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2 text-[var(--text-primary)]"
            >
              <Flame className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>{streak}</span>
            </span>
            <span
              title="Баланс Люксов"
              className="inline-flex h-8 items-center gap-1 rounded-[7px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2 text-[var(--text-primary)]"
            >
              <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>{lux}</span>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
