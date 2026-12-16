import { BookOpen, Gauge, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { ActiveTab } from '@/types/luxlab';

export interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  mistakeCount?: number;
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
}: BottomNavProps) {
  return (
    <nav
      aria-label="Мобильная навигация"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#E4E2DC] bg-white/95 backdrop-blur-md pb-safe transition-colors duration-200 lg:hidden"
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
                active ? 'text-[#111317]' : 'text-[#565E6C] hover:text-[#111317]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-nav-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                  className="absolute inset-x-2 inset-y-0.5 rounded-[12px] border border-[#F59E0B]/35 bg-[#F59E0B]/14"
                />
              )}
              <span className="relative z-10">
                <Icon
                  className={cn('h-5 w-5', active && 'text-[#D97706]')}
                  strokeWidth={1.75}
                />
                {id === 'courses' && mistakeCount > 0 && (
                  <span className="absolute -top-1 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 font-mono text-[9px] font-bold text-white tabular-nums">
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
