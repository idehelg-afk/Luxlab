import { BookMarked, BookOpen, Flame, Gauge, SlidersHorizontal, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import { GLOSSARY_TERMS } from '@/data/glossary';
import { getDailyProgressForToday, getDailyQuests, getEngineerRank } from '@/lib/motivation';
import { formatDateKey } from '@/lib/storage';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { ActiveTab, UserState } from '@/types/luxlab';

export interface DesktopSidebarProps {
  userState: UserState;
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenGlossary: () => void;
}

const SIDEBAR_NAV: Array<{
  id: ActiveTab;
  label: string;
  sublabel: string;
  Icon: typeof BookOpen;
}> = [
  {
    id: 'courses',
    label: 'Лаборатория курсов',
    sublabel: '5 банков · 1 091 задача',
    Icon: BookOpen,
  },
  {
    id: 'reigns',
    label: 'Симулятор Reigns',
    sublabel: 'Инженерные кейсы',
    Icon: SlidersHorizontal,
  },
  {
    id: 'profile',
    label: 'Досье инженера',
    sublabel: 'Приборы и рейтинг',
    Icon: Gauge,
  },
];

export function DesktopSidebar({
  userState,
  activeTab,
  onSelectTab,
  onOpenGlossary,
}: DesktopSidebarProps) {
  const todayKey = formatDateKey();
  const rank = getEngineerRank(userState.xp);
  const daily = getDailyProgressForToday(userState, todayKey);
  const quests = getDailyQuests(userState, todayKey);
  const claimableCount = quests.filter((q) => q.completed && !q.claimed).length;

  const dailyGoalTarget = 5;
  const dailyGoalCurrent = Math.min(dailyGoalTarget, daily.solvedCount);
  const ringRadius = 18;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - dailyGoalCurrent / dailyGoalTarget);

  return (
    <aside
      aria-label="Навигационная стойка студии"
      className="hidden lg:flex lg:w-[232px] xl:w-[248px] shrink-0 sticky top-0 h-dvh flex-col justify-between border-r border-[var(--border-hairline)] bg-[#0D1117]/90 backdrop-blur-md p-4 select-none"
    >
      <div className="space-y-5">
        {/* Brand emblem & Engineer Rank */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[var(--border-reticle)] bg-[var(--surface-chassis)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            >
              <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none">
                <circle cx="14" cy="14" r="3.6" fill="#F5A623" />
                <circle
                  cx="14"
                  cy="14"
                  r="8.5"
                  stroke="#3B4A62"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
                <path
                  d="M14 2.5v3.5M14 22v3.5M2.5 14H6M22 14h3.5M5.9 5.9l2.4 2.4M19.7 19.7l2.4 2.4M22.1 5.9l-2.4 2.4M8.3 19.7l-2.4 2.4"
                  stroke="#F5A623"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-[var(--font-display)] text-base font-bold tracking-[0.14em] text-[var(--text-primary)]">
                  LUXLAB
                </span>
                <span className="rounded-[4px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[var(--accent-primary)]">
                  v2.0
                </span>
              </div>
              <div className="truncate font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Photometric Studio
              </div>
            </div>
          </div>

          <div className="instrument-panel rounded-[10px] p-3 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                Ранг 0{rank.level}
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                {rank.nextMinXp !== null ? `${userState.xp} / ${rank.nextMinXp} XP` : `${userState.xp} XP`}
              </span>
            </div>
            <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {rank.title}
            </div>
            <Progress value={rank.progressPct} aria-label="Прогресс звания инженера" />
          </div>
        </div>

        {/* Main navigation */}
        <nav aria-label="Разделы студии" className="space-y-1.5">
          <div className="px-2 pb-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Рабочие контуры
          </div>

          {SIDEBAR_NAV.map(({ id, label, sublabel, Icon }) => {
            const active = activeTab === id;
            const badgeValue =
              id === 'courses'
                ? claimableCount > 0
                  ? `+${claimableCount}`
                  : userState.mistakeIds.length > 0
                    ? String(userState.mistakeIds.length)
                    : null
                : null;

            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(id)}
                className={cn(
                  'relative flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-left cursor-pointer',
                  active
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--surface-card)]/60 hover:text-[var(--text-primary)]',
                )}
              >
                {active && (
                  <motion.div
                    layoutId="desktop-nav-active"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-[10px] border border-[var(--accent-primary)]/50 bg-[var(--surface-card)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  />
                )}

                <span
                  className={cn(
                    'relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border',
                    active
                      ? 'border-transparent bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-muted)]',
                  )}
                >
                  <Icon className="h-4 w-4" strokeWidth={1.85} />
                </span>

                <div className="relative z-10 min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold leading-tight">{label}</div>
                  <div className="mt-0.5 truncate font-mono text-[10px] text-[var(--text-muted)]">
                    {sublabel}
                  </div>
                </div>

                {badgeValue && (
                  <span
                    className={cn(
                      'relative z-10 shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums',
                      claimableCount > 0
                        ? 'bg-[var(--status-ok)] text-[#0A0C0F]'
                        : 'bg-[var(--status-warn)] text-[#0A0C0F]',
                    )}
                  >
                    {badgeValue}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-2">
            <button
              type="button"
              onClick={onOpenGlossary}
              className="tactile-card-interactive flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2.5 text-left cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--accent-primary)]">
                  <BookMarked className="h-3.5 w-3.5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                    Глоссарий
                  </div>
                  <div className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
                    {GLOSSARY_TERMS.length} терминов СИ
                  </div>
                </div>
              </div>
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom shift telemetry summary */}
      <div className="instrument-panel rounded-[12px] p-3 space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
            <svg viewBox="0 0 44 44" className="h-11 w-11 -rotate-90">
              <circle
                cx="22"
                cy="22"
                r={ringRadius}
                fill="none"
                stroke="#252F3F"
                strokeWidth="3.5"
              />
              <circle
                cx="22"
                cy="22"
                r={ringRadius}
                fill="none"
                stroke={dailyGoalCurrent >= dailyGoalTarget ? '#2FD08F' : '#F5A623'}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="absolute font-mono text-[10px] font-bold text-[var(--text-primary)] tabular-nums">
              {dailyGoalCurrent}/{dailyGoalTarget}
            </span>
          </div>

          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
              Норма смены
            </div>
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              {dailyGoalCurrent >= dailyGoalTarget ? 'Калибровка сдана' : 'Решите 5 задач'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 border-t border-[var(--border-hairline)] pt-2.5 font-mono tabular-nums">
          <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <Flame className="h-3 w-3 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>СТРАЙК</span>
            </div>
            <div className="mt-0.5 text-xs font-bold text-[var(--text-primary)]">
              {userState.streak} дн.
            </div>
          </div>

          <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2.5 py-1.5">
            <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <Sun className="h-3 w-3 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>ЛЮКСЫ</span>
            </div>
            <div className="mt-0.5 text-xs font-bold text-[var(--accent-primary)]">
              {userState.lux} лк
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
