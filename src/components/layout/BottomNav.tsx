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

export function BottomNav({ activeTab, onSelectTab, mistakeCount = 0 }: BottomNavProps) {
  return (
    <nav
      aria-label="Мобильная навигация"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.08] bg-[#0E1012] pb-safe lg:hidden"
    >
      <div className="mx-auto grid h-[60px] max-w-2xl grid-cols-3">
        {NAV_ITEMS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={cn(
                'relative flex min-h-[44px] flex-col items-center justify-center gap-1 cursor-pointer',
                active ? 'text-[#FFB347]' : 'text-[#B8C1CC] hover:text-[#F5F7FA]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="mobile-bottom-nav-active"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  aria-hidden="true"
                  className="absolute top-0 h-[2.5px] w-12 rounded-b-full bg-[#FFB347]"
                />
              )}
              <span className="relative">
                <Icon className="h-5 w-5" strokeWidth={1.75} />
                {id === 'courses' && mistakeCount > 0 && (
                  <span className="absolute -top-1 -right-2.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E5534B] px-1 font-mono text-[9px] font-bold text-[#0E1012] tabular-nums">
                    {mistakeCount > 99 ? '99+' : mistakeCount}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-medium leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
