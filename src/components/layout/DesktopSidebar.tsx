import { BookMarked, BookOpen, Flame, Gauge, SlidersHorizontal, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { ActiveTab, UserState } from '@/types/luxlab';

export interface DesktopHeaderProps {
  userState: UserState;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenGlossary: () => void;
}

export type DesktopSidebarProps = DesktopHeaderProps;

const HEADER_NAV: Array<{
  id: ActiveTab;
  label: string;
  Icon: typeof BookOpen;
}> = [
  { id: 'courses', label: 'Обучение', Icon: BookOpen },
  { id: 'reigns', label: 'Симулятор', Icon: SlidersHorizontal },
  { id: 'profile', label: 'Профиль', Icon: Gauge },
];

export function DesktopHeader({
  userState,
  activeTab,
  onSelectTab,
  onOpenGlossary,
}: DesktopHeaderProps) {
  const mistakeCount = userState.mistakeIds.length;

  return (
    <header
      aria-label="Верхняя панель навигации"
      className="hidden lg:block sticky top-0 z-40 border-b border-white/[0.08] bg-[#0E1012] select-none"
    >
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-6 px-6">
        {/* Left: Crisp LUXLAB Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('courses')}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-white/[0.12] bg-[#14171B] group-hover:border-[#FFB347]/60"
          >
            <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none">
              <circle cx="14" cy="14" r="3.6" fill="#FFB347" />
              <circle cx="14" cy="14" r="8.2" stroke="#7DD3FC" strokeWidth="1.2" strokeOpacity="0.72" />
              <path
                d="M14 2.5v3.2M14 22.3v3.2M2.5 14h3.2M22.3 14h3.2M5.8 5.8l2.2 2.2M20 20l2.2 2.2M22.2 5.8L20 8M8 20l-2.2 2.2"
                stroke="#FFB347"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="font-display text-lg font-bold tracking-[0.16em] text-[#F5F7FA]">
            LUXLAB
          </span>
        </button>

        {/* Center: 3 Tactile Navigation Tabs with Spring Indicator */}
        <nav
          aria-label="Разделы студии"
          className="flex items-center gap-1 rounded-[12px] border border-white/[0.08] bg-[#14171B] p-1"
        >
          {HEADER_NAV.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(id)}
                className={cn(
                  'relative flex h-9 items-center gap-2 rounded-[9px] px-4 text-sm font-medium cursor-pointer',
                  active
                    ? 'text-[#0E1012] font-semibold'
                    : 'text-[#B8C1CC] hover:text-[#F5F7FA]',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-header-active"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute inset-0 rounded-[9px] bg-[#FFB347] border-b-2 border-[#A86A14]"
                  />
                )}
                <Icon className="relative z-10 h-4 w-4" strokeWidth={1.75} />
                <span className="relative z-10">{label}</span>
                {id === 'courses' && mistakeCount > 0 && (
                  <span
                    className={cn(
                      'relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold tabular-nums',
                      active
                        ? 'bg-[#0E1012] text-[#FFB347]'
                        : 'bg-[#E5534B] text-[#0E1012]',
                    )}
                  >
                    {mistakeCount > 99 ? '99+' : mistakeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Compact High-Contrast Matte Pills */}
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span
            title="Ударный режим (дней подряд)"
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-white/[0.09] bg-[#14171B] px-3 text-[#F5F7FA]"
          >
            <Flame className="h-3.5 w-3.5 text-[#E5534B]" strokeWidth={1.75} />
            <span className="font-semibold">{userState.streak}</span>
          </span>

          <span
            title="Баланс Люксов"
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#FFB347]/35 bg-[#FFB347]/12 px-3 text-[#FFB347]"
          >
            <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="font-semibold">{userState.lux} лк</span>
          </span>

          <button
            type="button"
            onClick={onOpenGlossary}
            className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-white/[0.12] border-b-[3px] border-b-[#07080A] bg-[#1B1F26] px-3.5 font-sans text-xs font-medium text-[#F5F7FA] hover:border-[#7DD3FC]/55 hover:text-[#7DD3FC] active:translate-y-[1px] cursor-pointer"
          >
            <BookMarked className="h-3.5 w-3.5 text-[#7DD3FC]" strokeWidth={1.75} />
            <span>Глоссарий</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export const DesktopSidebar = DesktopHeader;
