import { useEffect, useState } from 'react';
import { Award, Flame } from 'lucide-react';
import { motion } from 'motion/react';
import { getLeaderboardForLeague, getLeagueForXp, LEAGUES } from '@/lib/storage';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { LeagueId } from '@/types/luxlab';

export interface LeagueLeaderboardProps {
  userXp: number;
  userName: string;
  userStreak: number;
}

const SHORT_LEAGUE_LABELS: Record<LeagueId, string> = {
  tungsten: 'Вольфр.',
  fluorescent: 'Люмин.',
  led: 'Светод.',
  laser: 'Лазер.',
};

export function LeagueLeaderboard({ userXp, userName, userStreak }: LeagueLeaderboardProps) {
  const currentLeague = getLeagueForXp(userXp);
  const [selectedLeague, setSelectedLeague] = useState<LeagueId>(currentLeague.id);

  useEffect(() => {
    setSelectedLeague(currentLeague.id);
  }, [currentLeague.id]);

  const activeLeagueMeta =
    LEAGUES.find((l) => l.id === selectedLeague) ?? currentLeague;
  const entries = getLeaderboardForLeague(
    selectedLeague,
    userXp,
    userName,
    userStreak,
  );

  return (
    <section className="studio-card flex h-full flex-col justify-between rounded-[20px] p-5 sm:p-6 space-y-4 text-left">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#F59E0B]/12 text-[#B45309]">
              <Award className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <h2 className="font-display text-base font-bold text-[#111317]">
              Лиги и рейтинг
            </h2>
          </div>
          <Badge variant="accent" className="rounded-[8px]">
            {currentLeague.name}
          </Badge>
        </div>

        {/* Controlled Spring Pill League Filter */}
        <div
          role="group"
          aria-label="Фильтр лиг"
          className="grid grid-cols-4 gap-1 rounded-[12px] border border-[#111317]/[0.08] bg-[#F7F6F2] p-1"
        >
          {LEAGUES.map((league) => {
            const active = selectedLeague === league.id;
            return (
              <button
                key={league.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedLeague(league.id)}
                className={cn(
                  'relative min-h-9 rounded-[9px] px-1.5 py-1.5 text-center text-[11px] font-medium cursor-pointer transition-colors',
                  active
                    ? 'font-semibold text-[#111317]'
                    : 'text-[#5A6270] hover:text-[#111317]',
                )}
              >
                {active && (
                  <motion.span
                    layoutId="league-tab-pill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    className="absolute inset-0 rounded-[9px] border border-[#111317]/[0.08] bg-white"
                  />
                )}
                <span className="relative z-10">{SHORT_LEAGUE_LABELS[league.id]}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.05em] text-[#5A6270] tabular-nums">
          <span>Лига: {activeLeagueMeta.name}</span>
          <span>
            {activeLeagueMeta.minXp}
            {activeLeagueMeta.maxXp !== null ? `–${activeLeagueMeta.maxXp}` : '+'} XP ·{' '}
            {activeLeagueMeta.kelvinHint}
          </span>
        </div>

        {/* Hairline-divided Leaderboard Rows */}
        <div className="divide-y divide-[#111317]/[0.08] border-t border-[#111317]/[0.08]">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className={cn(
                'flex items-center justify-between gap-2 px-2.5 py-2.5 text-xs transition-colors',
                entry.isCurrentUser &&
                  'rounded-[10px] bg-[#F59E0B]/[0.12] border-l-2 border-l-[#F59E0B]',
              )}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={cn(
                    'flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold tabular-nums',
                    entry.rank === 1
                      ? 'bg-[#F59E0B] text-[#111317]'
                      : 'border border-[#111317]/[0.08] bg-[#F7F6F2] text-[#5A6270]',
                  )}
                >
                  {entry.rank}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#111317]">
                    {entry.name}
                    {entry.isCurrentUser && (
                      <span className="ml-1.5 font-mono text-[10px] font-semibold uppercase text-[#B45309]">
                        · Вы
                      </span>
                    )}
                  </div>
                  <div className="font-mono text-[10px] text-[#8B93A1]">
                    {entry.group}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                <span className="inline-flex items-center gap-1 text-[11px] text-[#5A6270]">
                  <Flame className="h-3.5 w-3.5 text-[#DC2626]" strokeWidth={1.75} />
                  {entry.streak}
                </span>
                <span className="min-w-[60px] text-right font-semibold text-[#111317]">
                  {entry.xp} XP
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
