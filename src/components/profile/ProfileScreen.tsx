import { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Flame,
  Gauge,
  Pencil,
  RotateCcw,
  Shield,
  Snowflake,
  Sun,
  Zap,
} from 'lucide-react';
import { getEngineerRank } from '@/lib/motivation';
import { getLeagueForXp, getNextLeague, STREAK_FREEZE_COST } from '@/lib/storage';
import { ActivityHeatmap } from '@/components/profile/ActivityHeatmap';
import { ArtifactsVault } from '@/components/profile/ArtifactsVault';
import { LeagueLeaderboard } from '@/components/profile/LeagueLeaderboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { UserState } from '@/types/luxlab';

export interface ProfileScreenProps {
  userState: UserState;
  onChangeDisplayName: (name: string) => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onBuyFreeze: () => { ok: boolean; error?: string };
  onResetProgress: () => void;
}

export function ProfileScreen({
  userState,
  onChangeDisplayName,
  onToggleDemoMode,
  onBuyFreeze,
  onResetProgress,
}: ProfileScreenProps) {
  const [freezeNotice, setFreezeNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(userState.displayName);

  useEffect(() => {
    setDraftName(userState.displayName);
  }, [userState.displayName]);

  const rank = getEngineerRank(userState.xp);
  const league = getLeagueForXp(userState.xp);
  const nextLeague = getNextLeague(userState.xp);
  const leagueProgress = nextLeague
    ? Math.min(
        100,
        Math.round(((userState.xp - league.minXp) / (nextLeague.minXp - league.minXp)) * 100),
      )
    : 100;

  const handleSaveName = () => {
    const clean = draftName.trim().slice(0, 32);
    if (clean.length > 0) {
      onChangeDisplayName(clean);
      setDraftName(clean);
    } else {
      setDraftName(userState.displayName);
    }
    setEditingName(false);
  };

  const handleFreeze = () => {
    const res = onBuyFreeze();
    if (res.ok) {
      setFreezeNotice('Заморозка страйка добавлена в инвентарь.');
    } else {
      setFreezeNotice(res.error ?? 'Не удалось купить заморозку.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <h1 className="font-[var(--font-display)] text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Инженерное досье
            </h1>
          </div>
          <p className="mt-0.5 text-xs sm:text-sm text-[var(--text-secondary)]">
            Квалификация, витрина фотометрических приборов, матрица активности и рейтинг лиг
          </p>
        </div>
        <Badge variant="accent">Лига: {league.name}</Badge>
      </div>

      {/* Bento Grid Top Row: Engineer Dossier (7 cols) + Shift Controls (5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="tactile-card rounded-[14px] p-4 sm:p-5 space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--accent-primary)]">
                РАНГ 0{rank.level} / 05 · ЛИЧНАЯ КАРТОЧКА
              </div>

              {editingName ? (
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={draftName}
                    maxLength={32}
                    aria-label="Имя инженера"
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveName();
                    }}
                    className="h-9 min-w-[200px] flex-1 rounded-[8px] border border-[var(--accent-primary)] bg-[var(--surface-chassis)] px-3 text-sm text-[var(--text-primary)] focus:outline-none"
                  />
                  <Button variant="primary" size="sm" onClick={handleSaveName}>
                    <Check className="h-3.5 w-3.5" strokeWidth={2.2} />
                    <span>Сохранить</span>
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="truncate font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
                    {userState.displayName}
                  </h2>
                  <button
                    type="button"
                    aria-label="Изменить имя инженера"
                    onClick={() => setEditingName(true)}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              )}

              <div className="text-xs text-[var(--text-secondary)]">
                Звание: <strong className="text-[var(--text-primary)]">{rank.title}</strong> ·
                Освоено задач:{' '}
                <span className="font-mono tabular-nums text-[var(--text-primary)]">
                  {userState.answeredQuestionIds.length}
                </span>
              </div>
            </div>
          </div>

          {/* Engineer Rank Progress */}
          <div className="instrument-panel rounded-[10px] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
              <span className="uppercase tracking-[0.06em] text-[var(--text-muted)]">
                {rank.nextRankTitle
                  ? `До звания «${rank.nextRankTitle}»`
                  : 'Высшая квалификация подтверждена'}
              </span>
              <span className="font-semibold text-[var(--text-primary)]">
                {rank.nextMinXp !== null ? `${userState.xp} / ${rank.nextMinXp} XP` : `${userState.xp} XP`}
              </span>
            </div>
            <Progress value={rank.progressPct} />
          </div>

          {/* 4 KPI Readouts */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="instrument-panel rounded-[10px] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <Zap className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
                <span>Опыт XP</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                {userState.xp}
              </div>
            </div>

            <div className="instrument-panel rounded-[10px] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
                <span>Люксы</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-[var(--accent-primary)] tabular-nums">
                {userState.lux}
              </div>
            </div>

            <div className="instrument-panel rounded-[10px] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <Flame className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
                <span>Страйк</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                {userState.streak} дн.
              </div>
            </div>

            <div className="instrument-panel rounded-[10px] p-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <Award className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
                <span>Макс. комбо</span>
              </div>
              <div className="mt-1.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                x{userState.maxCombo}
              </div>
            </div>
          </div>
        </section>

        {/* Right Top Card: League Progress, Streak Freeze, Demo Mode & Reset */}
        <section className="tactile-card flex flex-col justify-between rounded-[14px] p-4 sm:p-5 space-y-4 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  {nextLeague ? `До лиги «${nextLeague.name}»` : 'Лазерная лига открыта'}
                </span>
                <span className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
                  {nextLeague ? `${userState.xp} / ${nextLeague.minXp} XP` : `${userState.xp} XP`}
                </span>
              </div>
              <Progress value={leagueProgress} />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3.5">
              <div className="flex items-start gap-2">
                <Snowflake
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Заморозка страйка (в запасе: {userState.streakFreezes})
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Защищает ударную серию при пропуске 1 суток
                  </div>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                disabled={userState.lux < STREAK_FREEZE_COST}
                onClick={handleFreeze}
                className="shrink-0 font-mono text-xs tabular-nums"
              >
                {STREAK_FREEZE_COST} лк
              </Button>
            </div>

            {freezeNotice && (
              <p className="text-xs text-[var(--accent-primary)]">{freezeNotice}</p>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3.5">
              <div className="flex items-start gap-2">
                <Shield
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Демо-режим симулятора
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    Открывает все 3 объекта Reigns без прохождения модулей
                  </div>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={userState.demoMode}
                aria-label="Демо-режим сценариев"
                onClick={() => onToggleDemoMode(!userState.demoMode)}
                className={cn(
                  'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 cursor-pointer',
                  userState.demoMode
                    ? 'border-transparent bg-[var(--accent-primary)]'
                    : 'border-[var(--border-reticle)] bg-[var(--surface-panel)]',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-5 w-5 rounded-full transition-transform',
                    userState.demoMode
                      ? 'translate-x-5 bg-[var(--accent-ink)]'
                      : 'translate-x-0 bg-[var(--text-secondary)]',
                  )}
                />
              </button>
            </div>
          </div>

          <div className="border-t border-[var(--border-hairline)] pt-3.5">
            {!confirmReset ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmReset(true)}
                className="w-full"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Сбросить прогресс устройства</span>
              </Button>
            ) : (
              <div className="space-y-2 rounded-[10px] border border-[var(--status-crit)]/40 bg-[var(--status-crit-soft)] p-3">
                <p className="text-xs text-[var(--text-primary)]">
                  Удалить XP, Люксы, приборы, страйк и историю прохождения?
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="flex-1"
                  >
                    Подтвердить сброс
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1"
                  >
                    Отмена
                  </Button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Full-Width 6-Instrument Artifacts Vault */}
      <ArtifactsVault userState={userState} />

      {/* Bottom Bento Row: 12-Week Heatmap + League Leaderboard */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ActivityHeatmap activityByDate={userState.activityByDate} />
        </div>
        <div className="lg:col-span-6">
          <LeagueLeaderboard
            userXp={userState.xp}
            userName={userState.displayName}
            userStreak={userState.streak}
          />
        </div>
      </div>
    </div>
  );
}
