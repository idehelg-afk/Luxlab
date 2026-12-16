import { useEffect, useState } from 'react';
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
  const [scrolled, setScrolled] = useState(false);
  const mistakeCount = userState.mistakeIds.length;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      aria-label="Верхняя панель навигации"
      className={cn(
        'hidden lg:block sticky top-0 z-40 select-none backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-200 text-[#111317]',
        scrolled
          ? 'border-b border-[#E4E2DC] bg-[#F7F6F2]/95 shadow-[0_1px_12px_-4px_rgba(17,19,23,0.08)]'
          : 'border-b border-[#111317]/[0.06] bg-[#F7F6F2]/85',
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-[1600px] items-center justify-between gap-6 px-5 sm:px-8 lg:px-12">
        {/* Left: Crisp LUXLAB Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('courses')}
          className="group flex items-center gap-3 text-left cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-[#E4E2DC] bg-white transition-colors group-hover:border-[#F59E0B]/70"
          >
            <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none">
              <circle cx="14" cy="14" r="3.6" fill="#F59E0B" />
              <circle
                cx="14"
                cy="14"
                r="8.2"
                stroke="#0284C7"
                strokeWidth="1.25"
                strokeOpacity="0.82"
              />
              <path
                d="M14 2.5v3.2M14 22.3v3.2M2.5 14h3.2M22.3 14h3.2M5.8 5.8l2.2 2.2M20 20l2.2 2.2M22.2 5.8L20 8M8 20l-2.2 2.2"
                stroke="#F59E0B"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-bold tracking-[0.14em] text-[#111317]">
              LUXLAB
            </span>
            <span className="hidden xl:inline font-mono text-[10px] uppercase tracking-[0.12em] text-[#7A8291]">
              STUDIO
            </span>
          </div>
        </button>

        {/* Center: 3 Navigation Tabs with Spring layoutId Pill */}
        <nav
          aria-label="Разделы студии"
          className="flex items-center gap-1 rounded-[14px] border border-[#E4E2DC] bg-[#F0EEE9] p-1"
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
                  'relative flex h-9 items-center gap-2 rounded-[10px] px-4 text-sm font-medium cursor-pointer',
                  active
                    ? 'text-[#111317] font-semibold'
                    : 'text-[#565E6C] hover:text-[#111317]',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="desktop-header-active"
                    transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                    className="absolute inset-0 rounded-[10px] border border-[#111317]/[0.08] bg-white shadow-[0_1px_3px_rgba(17,19,23,0.08)]"
                  />
                )}
                <Icon
                  className={cn('relative z-10 h-4 w-4', active && 'text-[#D97706]')}
                  strokeWidth={1.75}
                />
                <span className="relative z-10">{label}</span>
                {id === 'courses' && mistakeCount > 0 && (
                  <span className="relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#DC2626] px-1.5 font-mono text-[10px] font-bold text-white tabular-nums">
                    {mistakeCount > 99 ? '99+' : mistakeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Streak, Lux & Glossary */}
        <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
          <span
            title="Ударный режим (дней подряд)"
            className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border border-[#E4E2DC] bg-white px-3 text-[#111317]"
          >
            <Flame className="h-3.5 w-3.5 text-[#DC2626]" strokeWidth={1.75} />
            <span className="font-semibold">{userState.streak}</span>
          </span>

          <span
            title="Баланс Люксов"
            className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-3 text-[#B45309]"
          >
            <Sun className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.75} />
            <span className="font-semibold">{userState.lux} лк</span>
          </span>

          <button
            type="button"
            onClick={onOpenGlossary}
            className="inline-flex h-9 items-center gap-1.5 rounded-[11px] border border-[#E4E2DC] bg-white px-3.5 font-sans text-xs font-medium text-[#111317] hover:border-[#0284C7]/45 hover:text-[#0284C7] cursor-pointer active:translate-y-[1px]"
          >
            <BookMarked className="h-3.5 w-3.5 text-[#0284C7]" strokeWidth={1.75} />
            <span>Глоссарий</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export const DesktopSidebar = DesktopHeader;
