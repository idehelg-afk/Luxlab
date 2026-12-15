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
    <section className="instrument-card rounded-[12px] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
            Лиги и рейтинг
          </h2>
        </div>
        <Badge variant="accent">{currentLeague.name}</Badge>
      </div>

      <Tabs defaultValue={currentLeague.id}>
        <TabsList className="grid grid-cols-4 gap-1">
          {LEAGUES.map((league) => (
            <TabsTrigger
              key={league.id}
              value={league.id}
              className="px-1 text-[10px]"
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
            <TabsContent key={league.id} value={league.id} className="space-y-2">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)] tabular-nums">
                <span>Лига: {league.name}</span>
                <span>
                  {league.minXp}
                  {league.maxXp !== null ? `–${league.maxXp}` : '+'} XP · {league.kelvinHint}
                </span>
              </div>

              <div className="divide-y divide-[var(--border-hairline)] rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-panel)]">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className={cn(
                      'flex items-center justify-between gap-2 px-3 py-2.5 text-xs',
                      entry.isCurrentUser && 'bg-[var(--accent-soft)]',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] font-mono text-[11px] font-bold tabular-nums',
                          entry.rank === 1
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                            : 'border border-[var(--border-hairline)] bg-[var(--surface-chassis)] text-[var(--text-secondary)]',
                        )}
                      >
                        {entry.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium text-[var(--text-primary)]">
                          {entry.name}
                        </div>
                        <div className="font-mono text-[10px] text-[var(--text-muted)]">
                          {entry.group}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 font-mono tabular-nums">
                      <span className="inline-flex items-center gap-0.5 text-[11px] text-[var(--text-muted)]">
                        <Flame className="h-3 w-3 text-[var(--accent-primary)]" strokeWidth={1.75} />
                        {entry.streak}
                      </span>
                      <span className="min-w-[54px] text-right font-semibold text-[var(--text-primary)]">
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
