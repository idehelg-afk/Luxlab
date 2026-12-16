import { Award, Flame } from 'lucide-react';
import { getLeaderboardForLeague, getLeagueForXp, LEAGUES } from '@/lib/storage';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import type { LeagueId } from '@/types/luxlab';

export interface LeagueLeaderboardProps {
  userXp: number;
  userName: string;
  userStreak: number;
}

export function LeagueLeaderboard({ userXp, userName, userStreak }: LeagueLeaderboardProps) {
  const currentLeague = getLeagueForXp(userXp);

  return (
    <section className="brilliant-card rounded-[18px] p-5 space-y-4 text-left">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-[#FFB347]" strokeWidth={1.75} />
          <h2 className="font-display text-base font-bold text-[#F5F7FA]">
            Лиги и рейтинг
          </h2>
        </div>
        <Badge variant="accent" className="rounded-[8px]">
          {currentLeague.name}
        </Badge>
      </div>

      <Tabs defaultValue={currentLeague.id}>
        <TabsList className="grid grid-cols-4 gap-1 rounded-[10px]">
          {LEAGUES.map((league) => (
            <TabsTrigger
              key={league.id}
              value={league.id}
              className="rounded-[7px] px-1 text-[11px]"
            >
              {league.id === 'tungsten'
                ? 'Вольфр.'
                : league.id === 'fluorescent'
                  ? 'Люмин.'
                  : league.id === 'led'
                    ? 'Светод.'
                    : 'Лазер.'}
            </TabsTrigger>
          ))}
        </TabsList>

        {LEAGUES.map((league) => {
          const entries = getLeaderboardForLeague(
            league.id as LeagueId,
            userXp,
            userName,
            userStreak,
          );
          return (
            <TabsContent key={league.id} value={league.id} className="space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.06em] text-[#B8C1CC] tabular-nums">
                <span>Лига: {league.name}</span>
                <span>
                  {league.minXp}
                  {league.maxXp !== null ? `–${league.maxXp}` : '+'} XP · {league.kelvinHint}
                </span>
              </div>

              {/* Hairline-divided rows directly inside the parent card */}
              <div className="divide-y divide-white/[0.08] border-t border-white/[0.08]">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className={cn(
                      'flex items-center justify-between gap-2 px-2 py-2.5 text-xs',
                      entry.isCurrentUser && 'bg-[#FFB347]/10',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold tabular-nums',
                          entry.rank === 1
                            ? 'bg-[#FFB347] text-[#0E1012]'
                            : 'border border-white/[0.12] bg-[#0E1012] text-[#B8C1CC]',
                        )}
                      >
                        {entry.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-semibold text-[#F5F7FA]">
                          {entry.name}
                        </div>
                        <div className="font-mono text-[10px] text-[#B8C1CC]">
                          {entry.group}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#B8C1CC]">
                        <Flame className="h-3.5 w-3.5 text-[#E5534B]" strokeWidth={1.75} />
                        {entry.streak}
                      </span>
                      <span className="min-w-[58px] text-right font-semibold text-[#F5F7FA]">
                        {entry.xp} XP
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </TabsContent>
          );
        })}
      </Tabs>
    </section>
  );
}
