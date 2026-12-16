import { BookOpen, Gauge, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { ActiveTab } from '@/types/luxlab';

export interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  mistakeCount?: number;
  isDark?: boolean;
}

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  Icon: typeof BookOpen;
}> = [
  { id: 'courses', label: 'Обучение', Icon: BookOpen },
  { id: 'reigns', label: 'Симулятор', Icon: SlidersHorizontal },
  { id: 'profile', label: 'Профиль', Icon: Gauge },
];

export function BottomNav({
  activeTab,
  onSelectTab,
  mistakeCount = 0,
  isDark = false,
}: BottomNavProps) {
  return (
    <nav
      aria-label="Мобильная навигация"
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-md pb-safe transition-colors duration-200 lg:hidden',
        isDark
          ? 'border-white/[0.08] bg-[#0F1115]/92'
          : 'border-[#111317]/[0.08] bg-white/92',
      )}
    >
      <div className="mx-auto grid h-[62px] max-w-2xl grid-cols-3 px-2 py-1.5">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={cn(
                'relative flex min-h-[44px] flex-col items-center justify-center gap-1 rounded-[12px] cursor-pointer',
                isDark
                  ? active
                    ? 'text-[#F59E0B]'
                    : 'text-[#A9B2C0] hover:text-[#F3F5F8]'
                  : active
                    ? 'text-[#111317]'
                    : 'text-[#5A6270] hover:text-[#111317]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-nav-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                  className={cn(
                    'absolute inset-x-2 inset-y-0.5 rounded-[12px]',
                    isDark
                      ? 'bg-[#F59E0B]/14 border border-[#F59E0B]/30'
                      : 'bg-[#F59E0B]/14 border border-[#F59E0B]/30',
                  )}
                />
              )}
              <span className="relative z-10">
                <Icon
                  className={cn('h-5 w-5', active && !isDark && 'text-[#D97706]')}
                  strokeWidth={1.75}
                />
                {id === 'courses' && mistakeCount > 0 && (
                  <span
                    className={cn(
                      'absolute -top-1 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold tabular-nums',
                      isDark ? 'bg-[#F87171] text-[#111317]' : 'bg-[#DC2626] text-white',
                    )}
                  >
                    {mistakeCount > 99 ? '99+' : mistakeCount}
                  </span>
                )}
              </span>
              <span className="relative z-10 text-[11px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
