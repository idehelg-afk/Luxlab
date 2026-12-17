import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Flame,
  LogOut,
  Pencil,
  RotateCcw,
  Shield,
  Snowflake,
  Sparkles,
  Sun,
  Target,
  Zap,
} from 'lucide-react';
import { getEngineerRank } from '@/lib/motivation';
import { validatePlayerName } from '@/lib/playerDatabase';
import { getLeagueForXp, getNextLeague, STREAK_FREEZE_COST } from '@/lib/storage';
import { ActivityHeatmap } from '@/components/profile/ActivityHeatmap';
import { ArtifactsVault } from '@/components/profile/ArtifactsVault';
import { LeagueLeaderboard } from '@/components/profile/LeagueLeaderboard';
import CountUp from '@/components/CountUp';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { UserState } from '@/types/luxlab';

export interface ProfileScreenProps {
  userState: UserState;
  onChangeDisplayName: (name: string) => void;
  onRenamePlayer?: (name: string) => Promise<{ ok: boolean; error?: string }>;
  onSwitchUser?: () => void;
  onToggleDemoMode: (enabled: boolean) => void;
  onBuyFreeze: () => { ok: boolean; error?: string };
  onResetProgress: () => void;
  onStartMistakes?: () => void;
  busyMistakes?: boolean;
}

function summarizeMistakeTopics(mistakeIds: string[]): string {
  if (mistakeIds.length === 0) {
    return 'Все решённые задания усвоены чисто — журнал ошибок пуст.';
  }
  const topics = new Set<string>();
  for (const id of mistakeIds) {
    if (id.startsWith('F-')) topics.add('Формулы');
    else if (id.startsWith('M')) topics.add('Часть II · Оптика');
    else if (id.startsWith('III-')) topics.add('Часть III · Колориметрия');
    else if (id.startsWith('4-')) topics.add('Часть IV · Зрение и СОИ');
    else topics.add('Базовый курс');
  }
  return `Затронутые разделы: ${Array.from(topics).join(', ')}.`;
}

export function ProfileScreen({
  userState,
  onChangeDisplayName,
  onRenamePlayer,
  onSwitchUser,
  onToggleDemoMode,
  onBuyFreeze,
  onResetProgress,
  onStartMistakes,
  busyMistakes = false,
}: ProfileScreenProps) {
  const [freezeNotice, setFreezeNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(userState.displayName);
  const [nameError, setNameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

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

  const mistakeCount = userState.mistakeIds.length;
  const mistakeTopicHint = useMemo(
    () => summarizeMistakeTopics(userState.mistakeIds),
    [userState.mistakeIds],
  );

  const handleSaveName = async () => {
    if (savingName) return;
    const validation = validatePlayerName(draftName);
    if (!validation.ok) {
      setNameError(validation.error);
      return;
    }

    if (onRenamePlayer) {
      setSavingName(true);
      setNameError(null);
      try {
        const res = await onRenamePlayer(validation.normalized);
        if (!res.ok) {
          setNameError(res.error ?? 'Не удалось сохранить имя.');
          return;
        }
        setDraftName(validation.normalized);
        setEditingName(false);
      } finally {
        setSavingName(false);
      }
      return;
    }

    onChangeDisplayName(validation.normalized);
    setDraftName(validation.normalized);
    setNameError(null);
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
    <div className="space-y-7 text-left text-[#111317]">
      {/* Architectural Light Studio Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#111317]/[0.08] pb-5">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0284C7]">
            РАНГ 0{rank.level} / 05 · ПРОФИЛЬ ИНЖЕНЕРА
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111317]">
            {rank.title}
          </h1>
          <p className="text-sm text-[#5A6270]">
            Квалификация, работа над ошибками, тепловая карта активности и витрина оптических
            приборов
          </p>
        </div>

        <Badge variant="accent" className="h-9 rounded-[10px] px-3.5 text-xs">
          Лига: {league.name}
        </Badge>
      </header>

      {/* 12-Column Architectural Bento Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Top Left (7 cols): Engineer Dossier, Animated Metrics & Controls */}
        <section className="studio-card flex flex-col justify-between rounded-[22px] p-5 sm:p-7 space-y-6 lg:col-span-7">
          <div className="space-y-5">
            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="w-full min-w-0 space-y-2 sm:w-auto sm:flex-1">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[#B45309]">
                  ЛИЧНОЕ ДОСЬЕ
                </div>

                {editingName ? (
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={draftName}
                        maxLength={32}
                        aria-label="Имя инженера"
                        onChange={(e) => {
                          setDraftName(e.target.value);
                          if (nameError) setNameError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void handleSaveName();
                          if (e.key === 'Escape') {
                            setDraftName(userState.displayName);
                            setNameError(null);
                            setEditingName(false);
                          }
                        }}
                        className="h-10 min-w-[200px] flex-1 rounded-[10px] border border-[#F59E0B] bg-[#F7F6F2] px-3.5 text-sm font-medium text-[#111317] focus:bg-white focus:outline-none"
                      />
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={savingName}
                        onClick={() => void handleSaveName()}
                        className="h-10 rounded-[10px] px-4"
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>{savingName ? 'Сохраняем...' : 'Сохранить'}</span>
                      </Button>
                    </div>
                    {nameError && (
                      <p role="alert" className="text-xs font-medium text-[#DC2626]">
                        {nameError}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <h2 className="break-words font-display text-xl sm:text-[26px] font-bold tracking-[-0.02em] text-[#111317]">
                      {userState.displayName}
                    </h2>
                    <button
                      type="button"
                      aria-label="Изменить имя инженера"
                      onClick={() => {
                        setNameError(null);
                        setEditingName(true);
                      }}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] border border-[#111317]/[0.10] bg-[#F7F6F2] text-[#5A6270] hover:border-[#F59E0B] hover:text-[#111317] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 rounded-[10px] border border-[#111317]/[0.08] bg-[#F7F6F2] px-3 py-1.5 font-mono text-xs text-[#5A6270] tabular-nums">
                <Award className="h-3.5 w-3.5 text-[#16A34A]" strokeWidth={1.75} />
                <span>Макс. комбо:</span>
                <strong className="text-[#111317]">x{userState.maxCombo}</strong>
              </div>
            </div>

            {/* 4 Animated KPI Readouts */}
            <div className="grid grid-cols-2 divide-y divide-[#111317]/[0.08] border-y border-[#111317]/[0.08] sm:grid-cols-4 sm:divide-y-0 sm:divide-x">
              <div className="py-4 pr-3">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#5A6270]">
                  <Zap className="h-3.5 w-3.5 text-[#0284C7]" strokeWidth={1.75} />
                  <span>Опыт XP</span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#111317] tabular-nums">
                  <CountUp to={userState.xp} duration={0.8} />
                </div>
              </div>

              <div className="py-4 sm:px-3.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#B45309]">
                  <Sun className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.75} />
                  <span>Люксы</span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#B45309] tabular-nums">
                  <CountUp to={userState.lux} duration={0.8} />
                </div>
              </div>

              <div className="py-4 pr-3 sm:px-3.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#5A6270]">
                  <Flame className="h-3.5 w-3.5 text-[#DC2626]" strokeWidth={1.75} />
                  <span>Страйк</span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#111317] tabular-nums">
                  <CountUp to={userState.streak} duration={0.7} />{' '}
                  <span className="text-xs font-medium text-[#5A6270]">дн.</span>
                </div>
              </div>

              <div className="py-4 sm:pl-3.5">
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#5A6270]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" strokeWidth={1.75} />
                  <span>Решено</span>
                </div>
                <div className="mt-1.5 font-mono text-2xl font-bold text-[#111317] tabular-nums">
                  <CountUp to={userState.answeredQuestionIds.length} duration={0.8} />
                </div>
              </div>
            </div>

            {/* Dual Progress Bars: Rank + League */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                  <span className="truncate uppercase tracking-[0.04em] text-[#5A6270]">
                    {rank.nextRankTitle
                      ? `До «${rank.nextRankTitle}»`
                      : 'Высший ранг'}
                  </span>
                  <span className="shrink-0 font-semibold text-[#111317]">
                    {rank.nextMinXp !== null
                      ? `${userState.xp}/${rank.nextMinXp}`
                      : `${userState.xp} XP`}
                  </span>
                </div>
                <Progress
                  value={rank.progressPct}
                  showTicks={false}
                  indicatorClassName="bg-[#F59E0B]"
                  className="h-2 rounded-full"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] tabular-nums">
                  <span className="truncate uppercase tracking-[0.04em] text-[#5A6270]">
                    {nextLeague
                      ? `До лиги «${nextLeague.name}»`
                      : 'Лазерная лига'}
                  </span>
                  <span className="shrink-0 font-semibold text-[#111317]">
                    {nextLeague
                      ? `${userState.xp}/${nextLeague.minXp}`
                      : `${userState.xp} XP`}
                  </span>
                </div>
                <Progress
                  value={leagueProgress}
                  showTicks={false}
                  indicatorClassName="bg-[#0284C7]"
                  className="h-2 rounded-full"
                />
              </div>
            </div>
          </div>

          {/* Controls Strip: Streak Freeze, Demo Toggle, Reset */}
          <div className="space-y-4 border-t border-[#111317]/[0.08] pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Snowflake
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0284C7]"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-sm font-semibold text-[#111317]">
                    Заморозка страйка (в запасе: {userState.streakFreezes})
                  </div>
                  <div className="text-xs text-[#5A6270]">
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
              <p className="text-xs font-medium text-[#B45309]">{freezeNotice}</p>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-[#111317]/[0.07] pt-4">
              <div className="flex items-start gap-2.5">
                <Shield
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
                  strokeWidth={1.75}
                />
                <div>
                  <div className="text-sm font-semibold text-[#111317]">
                    Демо-режим симулятора
                  </div>
                  <div className="text-xs text-[#5A6270]">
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
                    ? 'border-[#B45309]/30 bg-[#F59E0B]'
                    : 'border-[#111317]/[0.15] bg-[#EFECE4]',
                )}
              >
                <span
                  className={cn(
                    'inline-block h-5 w-5 rounded-full transition-transform',
                    userState.demoMode
                      ? 'translate-x-5 bg-[#111317]'
                      : 'translate-x-0 bg-white border border-[#111317]/15',
                  )}
                />
              </button>
            </div>

            <div className="border-t border-[#111317]/[0.07] pt-4">
              {!confirmReset ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  {onSwitchUser && (
                    <Button
                      variant="secondary"
                      size="sm"
                      data-testid="switch-user-button"
                      onClick={onSwitchUser}
                      className="h-10 w-full rounded-[12px] sm:w-auto"
                    >
                      <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>Сменить пользователя</span>
                    </Button>
                  )}
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setConfirmReset(true)}
                    className="h-10 w-full rounded-[12px] sm:w-auto"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Сбросить прогресс устройства</span>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5 rounded-[14px] border border-[#DC2626]/25 bg-[#DC2626]/[0.04] p-3.5">
                  <p className="text-xs font-medium text-[#111317]">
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
          </div>
        </section>

        {/* Top Right (5 cols): «Повторение ошибок» Actionable Bento Card */}
        <section className="studio-card flex flex-col justify-between rounded-[22px] p-5 sm:p-7 space-y-6 lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-[11px]',
                    mistakeCount > 0
                      ? 'bg-[#DC2626]/10 text-[#DC2626]'
                      : 'bg-[#16A34A]/10 text-[#16A34A]',
                  )}
                >
                  <Target className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5A6270]">
                  Повторение ошибок
                </span>
              </div>

              <Badge variant={mistakeCount > 0 ? 'crit' : 'ok'}>
                {mistakeCount > 0 ? 'ТРЕБУЕТ РАЗБОРА' : 'ЧИСТЫЙ ЖУРНАЛ'}
              </Badge>
            </div>

            <div className="space-y-1">
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-5xl font-bold tracking-[-0.04em] text-[#111317] tabular-nums">
                  <CountUp to={mistakeCount} duration={0.7} />
                </span>
                <span className="text-sm font-medium text-[#5A6270]">
                  {mistakeCount === 1
                    ? 'задание в очереди'
                    : mistakeCount >= 2 && mistakeCount <= 4
                      ? 'задания в очереди'
                      : 'заданий в очереди'}
                </span>
              </div>

              <h2 className="pt-1 font-display text-xl font-bold text-[#111317]">
                {mistakeCount > 0
                  ? 'Точечный разбор сложных задач'
                  : 'Ошибок к повторению пока нет'}
              </h2>
            </div>

            <p className="text-sm leading-relaxed text-[#5A6270]">{mistakeTopicHint}</p>

            <div className="rounded-[14px] border border-[#111317]/[0.07] bg-[#F7F6F2] p-4 space-y-1.5">
              <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0284C7]">
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.75} />
                <span>Методика интервальной коррекции</span>
              </div>
              <p className="text-xs leading-relaxed text-[#5A6270]">
                {mistakeCount > 0
                  ? 'Короткий тренажёр соберёт до 8 ошибочных заданий из вашего журнала, чтобы закрепить формулы и снять ловушки.'
                  : 'Продолжайте проходить модули — любое задание с ошибкой автоматически попадёт сюда для быстрой повторной отработки.'}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-[#111317]/[0.08] pt-4">
            <Button
              variant={mistakeCount > 0 ? 'primary' : 'secondary'}
              size="lg"
              disabled={mistakeCount === 0 || busyMistakes || !onStartMistakes}
              onClick={() => onStartMistakes?.()}
              className="h-12 w-full rounded-[14px] text-sm"
            >
              <span>
                {busyMistakes
                  ? 'Загружаем задания...'
                  : mistakeCount > 0
                    ? 'Отработать ошибки'
                    : 'Ошибок нет — отличная точность'}
              </span>
              {mistakeCount > 0 && !busyMistakes && (
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              )}
            </Button>
          </div>
        </section>

        {/* Middle Row: 12-Week Activity Heatmap (7 cols) + League Leaderboard (5 cols) */}
        <div className="lg:col-span-7">
          <ActivityHeatmap activityByDate={userState.activityByDate} />
        </div>
        <div className="lg:col-span-5">
          <LeagueLeaderboard
            playerId={userState.playerId}
            userXp={userState.xp}
            userName={userState.displayName}
            userStreak={userState.streak}
            completedModulesCount={userState.completedModules.length}
          />
        </div>

        {/* Bottom Row: Full-Width Optical Artifacts Vault (12 cols) */}
        <div className="lg:col-span-12 pt-2">
          <ArtifactsVault userState={userState} />
        </div>
      </div>
    </div>
  );
}
