import { useState } from 'react';
import {
  Flame,
  Gauge,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Snowflake,
  Sun,
  Zap,
} from 'lucide-react';
import { getLeagueForXp, getNextLeague, STREAK_FREEZE_COST } from '@/lib/storage';
import { ActivityHeatmap } from '@/components/profile/ActivityHeatmap';
import { LeagueLeaderboard } from '@/components/profile/LeagueLeaderboard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { KelvinMode, UserState } from '@/types/luxlab';

const KELVIN_CHOICES: Array<{ mode: KelvinMode; label: string; desc: string }> = [
  { mode: '2700', label: '2700K', desc: 'Вольфрам' },
  { mode: '4000', label: '4000K', desc: 'Нейтральный' },
  { mode: '6500', label: '6500K', desc: 'Дневной D65' },
];

export interface ProfileScreenProps {
  userState: UserState;
  onChangeKelvin: (mode: KelvinMode) => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onBuyFreeze: () => { ok: boolean; error?: string };
  onResetProgress: () => void;
}

export function ProfileScreen({
  userState,
  onChangeKelvin,
  onToggleDemoMode,
  onBuyFreeze,
  onResetProgress,
}: ProfileScreenProps) {
  const [freezeNotice, setFreezeNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const league = getLeagueForXp(userState.xp);
  const nextLeague = getNextLeague(userState.xp);
  const leagueProgress = nextLeague
    ? Math.min(
        100,
        Math.round(((userState.xp - league.minXp) / (nextLeague.minXp - league.minXp)) * 100),
      )
    : 100;

  const handleFreeze = () => {
    const res = onBuyFreeze();
    if (res.ok) {
      setFreezeNotice('Заморозка страйка добавлена в инвентарь.');
    } else {
      setFreezeNotice(res.error ?? 'Не удалось купить заморозку.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <h1 className="font-[var(--font-display)] text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Профиль прибора
            </h1>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            {userState.displayName} · Лига: {league.name}
          </p>
        </div>
        <Badge variant="accent">{userState.kelvinMode}K</Badge>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="instrument-card rounded-[12px] p-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
            <Zap className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <span>Опыт XP</span>
          </div>
          <div className="mt-1.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
            {userState.xp}
          </div>
        </div>

        <div className="instrument-card rounded-[12px] p-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
            <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <span>Люксы</span>
          </div>
          <div className="mt-1.5 font-mono text-lg font-bold text-[var(--accent-primary)] tabular-nums">
            {userState.lux}
          </div>
        </div>

        <div className="instrument-card rounded-[12px] p-3">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
            <Flame className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <span>Страйк</span>
          </div>
          <div className="mt-1.5 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
            {userState.streak} дн.
          </div>
        </div>
      </div>

      {/* League progress + Streak Freeze */}
      <section className="instrument-card rounded-[12px] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
            {nextLeague ? `До лиги «${nextLeague.name}»` : 'Максимальная лига достигнута'}
          </span>
          <span className="font-mono text-xs text-[var(--text-primary)] tabular-nums">
            {nextLeague ? `${userState.xp} / ${nextLeague.minXp} XP` : `${userState.xp} XP`}
          </span>
        </div>
        <Progress value={leagueProgress} />

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3">
          <div className="flex items-start gap-2">
            <Snowflake
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]"
              strokeWidth={1.75}
            />
            <div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Заморозка страйка (в наличии: {userState.streakFreezes})
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Сохраняет серию при пропуске 1 дня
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
      </section>

      <ActivityHeatmap activityByDate={userState.activityByDate} />

      <LeagueLeaderboard
        userXp={userState.xp}
        userName={userState.displayName}
        userStreak={userState.streak}
      />

      {/* Instrument Settings */}
      <section className="instrument-card rounded-[12px] p-4 space-y-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.75} />
          <h2 className="font-[var(--font-display)] text-sm font-semibold text-[var(--text-primary)]">
            Калибровка интерфейса
          </h2>
        </div>

        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Цветовая температура (Кельвины)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {KELVIN_CHOICES.map(({ mode, label, desc }) => {
              const active = userState.kelvinMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeKelvin(mode)}
                  className={cn(
                    'flex min-h-[52px] flex-col items-center justify-center rounded-[10px] border px-2 py-2 cursor-pointer',
                    active
                      ? 'border-transparent bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-primary)] hover:border-[var(--border-reticle)]',
                  )}
                >
                  <span className="font-mono text-xs font-bold tabular-nums">{label}</span>
                  <span
                    className={cn(
                      'text-[10px]',
                      active ? 'text-[var(--accent-ink)]/80' : 'text-[var(--text-muted)]',
                    )}
                  >
                    {desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-3">
          <div className="flex items-start gap-2">
            <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Демо-режим сценариев
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Открывает все 3 кейса тренажёра Reigns без прохождения модулей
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

        <div className="border-t border-[var(--border-hairline)] pt-3">
          {!confirmReset ? (
            <Button
              variant="danger"
              size="sm"
              onClick={() => setConfirmReset(true)}
              className="w-full"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Сбросить прогресс</span>
            </Button>
          ) : (
            <div className="space-y-2 rounded-[10px] border border-[var(--status-crit)]/40 bg-[var(--status-crit-soft)] p-3">
              <p className="text-xs text-[var(--text-primary)]">
                Удалить XP, Люксы, страйк и историю прохождения из памяти устройства?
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
  );
}
