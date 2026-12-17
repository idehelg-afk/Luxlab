import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Award, Cloud, Database, Flame, RefreshCw, Users } from 'lucide-react';
import { motion } from 'motion/react';
import {
  fetchLeaderboard,
  getLocalLeaderboardPlayers,
  isCloudDatabaseConfigured,
  normalizePlayerNameKey,
} from '@/lib/playerDatabase';
import { getLeaderboardForLeague, getLeagueForXp, LEAGUES } from '@/lib/storage';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { LeagueId, PlayerRecord } from '@/types/luxlab';

export interface LeagueLeaderboardProps {
  playerId?: string;
  userXp: number;
  userName: string;
  userStreak: number;
  completedModulesCount?: number;
}

const SHORT_LEAGUE_LABELS: Record<LeagueId, string> = {
  tungsten: 'Вольфр.',
  fluorescent: 'Люмин.',
  led: 'Светод.',
  laser: 'Лазер.',
};

export function LeagueLeaderboard({
  playerId,
  userXp,
  userName,
  userStreak,
  completedModulesCount,
}: LeagueLeaderboardProps) {
  const currentLeague = getLeagueForXp(userXp);
  const [selectedLeague, setSelectedLeague] = useState<LeagueId>(currentLeague.id);
  const [players, setPlayers] = useState<PlayerRecord[]>(() =>
    isCloudDatabaseConfigured() ? [] : getLocalLeaderboardPlayers(),
  );
  const [source, setSource] = useState<'supabase' | 'local'>(() =>
    isCloudDatabaseConfigured() ? 'supabase' : 'local',
  );
  const [loading, setLoading] = useState<boolean>(() => isCloudDatabaseConfigured());
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setSelectedLeague(currentLeague.id);
  }, [currentLeague.id]);

  const loadBoard = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    try {
      const result = await fetchLeaderboard();
      if (!mountedRef.current || requestIdRef.current !== reqId) return;
      setPlayers(result.players);
      setSource(result.source);
      setError(result.error ?? null);
    } finally {
      if (mountedRef.current && requestIdRef.current === reqId) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isCloudDatabaseConfigured()) {
      requestIdRef.current += 1;
      setPlayers(getLocalLeaderboardPlayers());
      setSource('local');
      setLoading(false);
      setError(null);
      return;
    }
    void loadBoard();
  }, [loadBoard, playerId]);

  const handleRefresh = () => {
    if (loading) return;
    void loadBoard();
  };

  const activeLeagueMeta =
    LEAGUES.find((l) => l.id === selectedLeague) ?? currentLeague;

  const entries = useMemo(
    () =>
      getLeaderboardForLeague(players, selectedLeague, {
        playerId,
        name: userName,
        xp: userXp,
        streak: userStreak,
        completedModulesCount,
      }),
    [players, selectedLeague, playerId, userName, userXp, userStreak, completedModulesCount],
  );

  const totalParticipants = useMemo(() => {
    const currentKey = normalizePlayerNameKey(userName);
    const hasCurrent = players.some(
      (p) => (playerId && p.id === playerId) || (currentKey && p.nameKey === currentKey),
    );
    return players.length + (hasCurrent || !currentKey ? 0 : 1);
  }, [players, playerId, userName]);

  return (
    <section className="studio-card flex h-full flex-col justify-between rounded-[20px] p-5 sm:p-6 space-y-4 text-left">
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#F59E0B]/12 text-[#B45309]">
              <Award className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-[#111317]">
                Лиги и рейтинг
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span
                  data-testid="leaderboard-source-badge"
                  className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#5A6270]"
                >
                  {source === 'supabase' ? (
                    <Cloud className="h-3 w-3 text-[#0284C7]" strokeWidth={1.75} />
                  ) : (
                    <Database className="h-3 w-3 text-[#5A6270]" strokeWidth={1.75} />
                  )}
                  <span>{source === 'supabase' ? 'Облачная база' : 'Локальная база'}</span>
                </span>
                <span className="font-mono text-[10px] text-[#8B93A1] tabular-nums">
                  · Участников: {totalParticipants}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Badge variant="accent" className="rounded-[8px]">
              {currentLeague.name}
            </Badge>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              aria-label="Обновить рейтинг"
              title="Обновить рейтинг"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[#111317]/[0.10] bg-[#F7F6F2] text-[#5A6270] transition-colors hover:border-[#F59E0B] hover:text-[#111317] disabled:opacity-45 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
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

        {error && (
          <p className="rounded-[10px] border border-[#F59E0B]/30 bg-[#F59E0B]/[0.08] px-3 py-2 text-[11px] font-medium text-[#B45309]">
            {error}
          </p>
        )}

        {/* Hairline-divided Leaderboard Rows or Empty League State */}
        {entries.length === 0 ? (
          <div
            data-testid="leaderboard-empty-state"
            className="flex flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-[#111317]/[0.12] bg-[#F7F6F2] px-4 py-6 text-center"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#111317]/[0.08] bg-white text-[#5A6270]">
              <Users className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div className="text-xs font-semibold text-[#111317]">
              В этой лиге пока нет участников
            </div>
            <p className="max-w-[260px] text-[11px] leading-relaxed text-[#5A6270]">
              Наберите от{' '}
              <span className="font-mono font-semibold text-[#111317] tabular-nums">
                {activeLeagueMeta.minXp} XP
              </span>
              , чтобы открыть лигу «{activeLeagueMeta.name}» первым.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#111317]/[0.08] border-t border-[#111317]/[0.08]">
            {entries.map((entry) => (
              <div
                key={entry.id}
                data-testid={`leaderboard-row-${entry.id}`}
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
                    <div className="font-mono text-[10px] text-[#8B93A1] tabular-nums">
                      Модулей пройдено: {entry.completedModulesCount}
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
        )}
      </div>
    </section>
  );
}
