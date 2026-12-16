import { BookMarked, Flame, Sun } from 'lucide-react';

export interface TopInstrumentBarProps {
  xp: number;
  streak: number;
  lux: number;
  onOpenGlossary: () => void;
  onSelectHome?: () => void;
}

export function TopInstrumentBar({
  streak,
  lux,
  onOpenGlossary,
  onSelectHome,
}: TopInstrumentBarProps) {
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-[#E4E2DC] bg-[#F7F6F2]/90 text-[#111317] backdrop-blur-md transition-colors duration-200 lg:hidden">
      <div className="flex h-full w-full items-center justify-between gap-2 px-4">
        <button
          type="button"
          onClick={onSelectHome}
          className="flex min-w-0 items-center gap-2 text-left cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#E4E2DC] bg-white"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <circle cx="12" cy="12" r="3.2" fill="#F59E0B" />
              <circle
                cx="12"
                cy="12"
                r="7"
                stroke="#0284C7"
                strokeWidth="1.2"
                strokeOpacity="0.82"
              />
              <path
                d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.4 5.4l1.9 1.9M16.7 16.7l1.9 1.9M18.6 5.4l-1.9 1.9M7.3 16.7l-1.9 1.9"
                stroke="#F59E0B"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="font-display text-sm font-bold tracking-[0.14em] text-[#111317]">
            LUXLAB
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <span
              title="Ударный режим (дней подряд)"
              className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-[#E4E2DC] bg-white px-2 text-[#111317]"
            >
              <Flame className="h-3.5 w-3.5 text-[#DC2626]" strokeWidth={1.75} />
              <span className="font-semibold">{streak}</span>
            </span>
            <span
              title="Баланс Люксов"
              className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-2 text-[#B45309]"
            >
              <Sun className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.75} />
              <span className="font-semibold">{lux}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenGlossary}
            aria-label="Открыть глоссарий"
            className="inline-flex h-8 items-center gap-1.5 rounded-[9px] border border-[#E4E2DC] bg-white px-2.5 text-xs font-medium text-[#111317] hover:border-[#0284C7]/45 cursor-pointer"
          >
            <BookMarked className="h-3.5 w-3.5 text-[#0284C7]" strokeWidth={1.75} />
            <span className="hidden sm:inline">Глоссарий</span>
          </button>
        </div>
      </div>
    </header>
  );
}
