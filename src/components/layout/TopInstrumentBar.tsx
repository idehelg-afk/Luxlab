import { BookMarked, Flame, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TopInstrumentBarProps {
  xp: number;
  streak: number;
  lux: number;
  onOpenGlossary: () => void;
  isDark?: boolean;
  onSelectHome?: () => void;
}

export function TopInstrumentBar({
  streak,
  lux,
  onOpenGlossary,
  isDark = false,
  onSelectHome,
}: TopInstrumentBarProps) {
  return (
    <header
      className={cn(
        'sticky top-0 z-30 h-14 border-b backdrop-blur-md transition-colors duration-200 lg:hidden',
        isDark
          ? 'border-white/[0.08] bg-[#0F1115]/88 text-[#F3F5F8]'
          : 'border-[#111317]/[0.08] bg-[#F7F6F2]/88 text-[#111317]',
      )}
    >
      <div className="flex h-full w-full items-center justify-between gap-2 px-4">
        <button
          type="button"
          onClick={onSelectHome}
          className="flex min-w-0 items-center gap-2 text-left cursor-pointer"
        >
          <span
            aria-hidden="true"
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border',
              isDark
                ? 'border-white/[0.12] bg-[#161920]'
                : 'border-[#111317]/[0.10] bg-white',
            )}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none">
              <circle cx="12" cy="12" r="3.2" fill="#F59E0B" />
              <circle
                cx="12"
                cy="12"
                r="7"
                stroke={isDark ? '#7DD3FC' : '#0284C7'}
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
          <span
            className={cn(
              'font-display text-sm font-bold tracking-[0.14em]',
              isDark ? 'text-[#F3F5F8]' : 'text-[#111317]',
            )}
          >
            LUXLAB
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <span
              title="Ударный режим (дней подряд)"
              className={cn(
                'inline-flex h-8 items-center gap-1 rounded-[9px] border px-2',
                isDark
                  ? 'border-white/[0.09] bg-[#161920] text-[#F3F5F8]'
                  : 'border-[#111317]/[0.08] bg-white text-[#111317]',
              )}
            >
              <Flame
                className={cn('h-3.5 w-3.5', isDark ? 'text-[#F87171]' : 'text-[#DC2626]')}
                strokeWidth={1.75}
              />
              <span className="font-semibold">{streak}</span>
            </span>
            <span
              title="Баланс Люксов"
              className={cn(
                'inline-flex h-8 items-center gap-1 rounded-[9px] border px-2',
                isDark
                  ? 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#F59E0B]'
                  : 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-[#B45309]',
              )}
            >
              <Sun className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.75} />
              <span className="font-semibold">{lux}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenGlossary}
            aria-label="Открыть глоссарий"
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-[9px] border px-2.5 text-xs font-medium cursor-pointer',
              isDark
                ? 'border-white/[0.12] bg-[#1D222B] text-[#F3F5F8] hover:border-[#7DD3FC]/55'
                : 'border-[#111317]/[0.10] bg-white text-[#111317] hover:border-[#0284C7]/45',
            )}
          >
            <BookMarked
              className={cn('h-3.5 w-3.5', isDark ? 'text-[#7DD3FC]' : 'text-[#0284C7]')}
              strokeWidth={1.75}
            />
            <span className="hidden sm:inline">Глоссарий</span>
          </button>
        </div>
      </div>
    </header>
  );
}
