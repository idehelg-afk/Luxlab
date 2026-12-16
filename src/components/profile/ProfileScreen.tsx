import { useEffect, useState } from 'react';
import {
  Award,
  Check,
  Flame,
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
    <div className="space-y-8 text-left">
      {/* Editorial Profile Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-5">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7DD3FC]">
            РАНГ 0{rank.level} / 05 · ПРОФИЛЬ ИНЖЕНЕРА
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F5F7FA]">
            {rank.title}
          </h1>
          <p className="text-sm text-[#B8C1CC]">
            Квалификация, витрина фотометрических приборов, активность за 12 недель и рейтинг лиг
          </p>
        </div>

        <Badge variant="accent" className="h-8 rounded-[10px] px-3.5 text-xs">
          Лига: {league.name}
        </Badge>
      </div>

      {/* 2-Column Editorial Top Row (Zero Nested Cards Inside Cards) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="brilliant-card rounded-[18px] p-5 sm:p-6 space-y-5 lg:col-span-7">
          <div className="min-w-0 space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#FFB347]">
              ЛИЧНАЯ КАРТОЧКА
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
                  className="h-10 min-w-[200px] flex-1 rounded-[10px] border border-[#FFB347] bg-[#0E1012] px-3.5 text-sm text-[#F5F7FA] focus:outline-none"
                />
                <Button variant="primary" size="sm" onClick={handleSaveName} className="h-10 rounded-[10px] px-4">
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Сохранить</span>
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <h2 className="truncate font-display text-2xl font-bold text-[#F5F7FA]">
                  {userState.displayName}
                </h2>
                <button
                  type="button"
                  aria-label="Изменить имя инженера"
                  onClick={() => setEditingName(true)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border border-white/[0.12] bg-[#1B1F26] text-[#B8C1CC] hover:border-[#FFB347] hover:text-[#F5F7FA] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}

            <div className="text-sm text-[#B8C1CC]">
              Освоено задач:{' '}
              <span className="font-mono font-semibold tabular-nums text-[#F5F7FA]">
                {userState.answeredQuestionIds.length}
              </span>
            </div>
          </div>

          {/* Rank Progress — Hairline Separated */}
          <div className="border-t border-white/[0.08] pt-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
              <span className="uppercase tracking-[0.06em] text-[#B8C1CC]">
                {rank.nextRankTitle
                  ? `До звания «${rank.nextRankTitle}»`
                  : 'Высшая квалификация подтверждена'}
              </span>
              <span className="font-semibold text-[#F5F7FA]">
                {rank.nextMinXp !== null ? `${userState.xp} / ${rank.nextMinXp} XP` : `${userState.xp} XP`}
              </span>
            </div>
            <Progress value={rank.progressPct} showTicks={false} className="h-2 rounded-full" />
          </div>

          {/* 4 High-Contrast KPI Readouts — Hairline Grid */}
          <div className="grid grid-cols-2 divide-y divide-white/[0.08] border-t border-white/[0.08] sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
            <div className="pt-4 pb-2 pr-3 sm:pb-0">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#B8C1CC]">
                <Zap className="h-3.5 w-3.5 text-[#7DD3FC]" strokeWidth={1.75} />
                <span>Опыт XP</span>
              </div>
              <div className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA] tabular-nums">
                {userState.xp}
              </div>
            </div>

            <div className="pt-4 pb-2 sm:px-3 sm:pb-0">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#FFB347]">
                <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Люксы</span>
              </div>
              <div className="mt-1.5 font-mono text-xl font-bold text-[#FFB347] tabular-nums">
                {userState.lux}
              </div>
            </div>

            <div className="pt-4 pr-3 sm:px-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#B8C1CC]">
                <Flame className="h-3.5 w-3.5 text-[#E5534B]" strokeWidth={1.75} />
                <span>Страйк</span>
              </div>
              <div className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA] tabular-nums">
                {userState.streak} дн.
              </div>
            </div>

            <div className="pt-4 sm:pl-3">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[#B8C1CC]">
                <Award className="h-3.5 w-3.5 text-[#2FD08F]" strokeWidth={1.75} />
                <span>Макс. комбо</span>
              </div>
              <div className="mt-1.5 font-mono text-xl font-bold text-[#F5F7FA] tabular-nums">
                x{userState.maxCombo}
              </div>
            </div>
          </div>
        </section>

        {/* Right Top Card: League, Freeze, Demo & Reset */}
        <section className="brilliant-card flex flex-col justify-between rounded-[18px] p-5 sm:p-6 space-y-5 lg:col-span-5">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 font-mono text-xs tabular-nums">
                <span className="uppercase tracking-[0.06em] text-[#B8C1CC]">
                  {nextLeague ? `До лиги «${nextLeague.name}»` : 'Лазерная лига открыта'}
                </span>
                <span className="font-semibold text-[#F5F7FA]">
                  {nextLeague ? `${userState.xp} / ${nextLeague.minXp} XP` : `${userState.xp} XP`}
                </span>
              </div>
              <Progress
                value={leagueProgress}
                showTicks={false}
                indicatorClassName="bg-[#7DD3FC]"
                className="h-2 rounded-full"
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              <div className="flex items-start gap-2.5">
                <Snowflake
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#7DD3FC]"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-sm font-semibold text-[#F5F7FA]">
                    Заморозка страйка (в запасе: {userState.streakFreezes})
                  </div>
                  <div className="text-xs text-[#B8C1CC]">
                    Защищает ударную серию при пропуске 1 суток
                  </div>
                </div>
              </div>

              <Button
                variant="secondary"
                size="sm"
                disabled={userState.lux < STREAK_FREEZE_COST}
                onClick={handleFreeze}
                className="h-9 shrink-0 rounded-[10px] px-3.5 font-mono text-xs tabular-nums"
              >
                {STREAK_FREEZE_COST} лк
              </Button>
            </div>

            {freezeNotice && (
              <p className="text-xs font-medium text-[#FFB347]">{freezeNotice}</p>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              <div className="flex items-start gap-2.5">
                <Shield
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB347]"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-sm font-semibold text-[#F5F7FA]">
                    Демо-режим симулятора
                  </div>
                  <div className="text-xs text-[#B8C1CC]">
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
                    ? 'border-transparent bg-[#FFB347]'
                    : 'border-white/[0.16] bg-[#0E1012]',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-5 w-5 rounded-full transition-transform',
                    userState.demoMode
                      ? 'translate-x-5 bg-[#0E1012]'
                      : 'translate-x-0 bg-[#B8C1CC]',
                  )}
                />
              </button>
            </div>
          </div>

          <div className="border-t border-white/[0.08] pt-4">
            {!confirmReset ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setConfirmReset(true)}
                className="h-10 w-full rounded-[12px]"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Сбросить прогресс устройства</span>
              </Button>
            ) : (
              <div className="space-y-2.5 border-t border-[#E5534B]/40 pt-3">
                <p className="text-xs text-[#F5F7FA]">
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
                    className="flex-1 rounded-[10px]"
                  >
                    Подтвердить сброс
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 rounded-[10px]"
                  >
                    Отмена
                  </Button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* 6-Instrument Artifacts Vault (Flat Top-Level Cards) */}
      <ArtifactsVault userState={userState} />

      {/* Bottom 2-Column Editorial Row: 12-Week Heatmap + League Leaderboard */}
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
