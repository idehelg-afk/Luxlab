import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  Lock,
  MapPin,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { getCourseById, REIGNS_SCENARIOS } from '@/data/contentLoader';
import { EARLY_UNLOCK_SCENARIO_COST } from '@/lib/motivation';
import {
  applyReignsChoice,
  createReignsSession,
  getPreviewImpacts,
  isScenarioUnlocked,
  METRIC_META,
  type ReignsSessionState,
} from '@/lib/reignsEngine';
import { ScaleMeters } from '@/components/reigns/ScaleMeters';
import { SwipeCardDeck } from '@/components/reigns/SwipeCardDeck';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ReignsScenario, UserState } from '@/types/luxlab';

export interface ReignsScreenProps {
  userState: UserState;
  initialScenarioId?: string | null;
  onClearInitialScenario?: () => void;
  onScenarioWon: (scenario: ReignsScenario) => void;
  onEnableDemoMode: () => void;
  onUnlockScenarioWithLux: (scenarioId: string) => { ok: boolean; error?: string };
}

export function ReignsScreen({
  userState,
  initialScenarioId,
  onClearInitialScenario,
  onScenarioWon,
  onEnableDemoMode,
  onUnlockScenarioWithLux,
}: ReignsScreenProps) {
  const [activeScenario, setActiveScenario] = useState<ReignsScenario | null>(null);
  const [session, setSession] = useState<ReignsSessionState | null>(null);
  const [previewDir, setPreviewDir] = useState<'left' | 'right' | null>(null);
  const [winReported, setWinReported] = useState(false);
  const [awardedReward, setAwardedReward] = useState<{ xp: number; lux: number } | null>(null);
  const [unlockNotice, setUnlockNotice] = useState<{ id: string; text: string; ok: boolean } | null>(
    null,
  );

  useEffect(() => {
    if (!initialScenarioId) return;
    const found = REIGNS_SCENARIOS.find((s) => s.id === initialScenarioId);
    if (found && isScenarioUnlocked(found, userState)) {
      setActiveScenario(found);
      setSession(createReignsSession(found));
      setPreviewDir(null);
      setWinReported(false);
      setAwardedReward(null);
    }
    onClearInitialScenario?.();
  }, [initialScenarioId, userState, onClearInitialScenario]);

  const startScenario = (scenario: ReignsScenario) => {
    setActiveScenario(scenario);
    setSession(createReignsSession(scenario));
    setPreviewDir(null);
    setWinReported(false);
    setAwardedReward(null);
  };

  const handleChoose = (direction: 'left' | 'right') => {
    if (!activeScenario || !session) return;
    const next = applyReignsChoice(activeScenario, session, direction);
    setSession(next);
    setPreviewDir(null);
    if (next.status === 'won' && !winReported) {
      const firstWin = !userState.completedScenarioIds.includes(activeScenario.id);
      setAwardedReward({
        xp: firstWin ? activeScenario.rewardXp : Math.round(activeScenario.rewardXp * 0.4),
        lux: firstWin ? activeScenario.rewardLux : Math.round(activeScenario.rewardLux * 0.4),
      });
      setWinReported(true);
      onScenarioWon(activeScenario);
    }
  };

  const handleUnlockWithLux = (scenario: ReignsScenario) => {
    const res = onUnlockScenarioWithLux(scenario.id);
    if (res.ok) {
      setUnlockNotice({
        id: scenario.id,
        text: 'Допуск открыт. Объект готов к запуску.',
        ok: true,
      });
    } else {
      setUnlockNotice({
        id: scenario.id,
        text: res.error ?? 'Недостаточно Люксов.',
        ok: false,
      });
    }
  };

  if (activeScenario && session) {
    const currentCard = activeScenario.cards[session.cardIndex];
    const nextCard = activeScenario.cards[session.cardIndex + 1];
    const thirdCard = activeScenario.cards[session.cardIndex + 2];
    const previewImpacts = getPreviewImpacts(currentCard, previewDir);

    return (
      <section className="space-y-4 pb-6">
        <div className="instrument-panel flex flex-wrap items-center justify-between gap-3 rounded-[12px] px-4 py-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setActiveScenario(null);
              setSession(null);
            }}
            className="gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>К объектам</span>
          </Button>
          <div className="min-w-0 text-right">
            <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
              {activeScenario.title}
            </div>
            <div className="truncate font-mono text-[11px] text-[var(--text-muted)]">
              {activeScenario.location}
            </div>
          </div>
        </div>

        {/* 2-Column Engineering Cockpit on lg:+ (Gauges top on mobile, right column on desktop) */}
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
          {/* Gauges & Decision Telemetry Log */}
          <div className="order-1 space-y-3.5 lg:order-2 lg:col-span-5">
            <ScaleMeters metrics={session.metrics} previewImpacts={previewImpacts} />

            {session.lastFeedback ? (
              <div
                data-testid="reigns-feedback"
                className="tactile-card rounded-[12px] p-4 space-y-2 text-xs"
              >
                <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                  <FileSpreadsheet className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>Бортовой журнал: {session.lastFeedback.choiceLabel}</span>
                </div>
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  {session.lastFeedback.feedback}
                </p>
                {session.lastFeedback.formulaHint && (
                  <div className="formula-pill rounded-[7px] px-2.5 py-1.5 text-[11px] text-[var(--text-muted)]">
                    {session.lastFeedback.formulaHint}
                  </div>
                )}
              </div>
            ) : (
              <div className="hidden lg:block instrument-panel rounded-[12px] p-4 space-y-1.5 text-xs">
                <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Бортовой журнал решений
                </div>
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  Наклоните карточку мышью или наведите на вариант ответа, чтобы увидеть прогноз
                  воздействия на 4 приборные шкалы до принятия решения.
                </p>
              </div>
            )}
          </div>

          {/* Active Card Deck or Win/Loss Outcome */}
          <div className="order-2 lg:order-1 lg:col-span-7">
            {session.status === 'playing' && currentCard && (
              <SwipeCardDeck
                card={currentCard}
                nextCard={nextCard}
                thirdCard={thirdCard}
                cardNumber={session.cardIndex + 1}
                totalCards={activeScenario.cards.length}
                onChoose={handleChoose}
                onPreviewDirection={setPreviewDir}
              />
            )}

            {session.status === 'lost' && session.failReason && (
              <div className="tactile-card rounded-[16px] border-[var(--status-crit)]/55 p-6 space-y-3.5">
                <div className="flex items-center gap-2 text-[var(--status-crit)]">
                  <AlertOctagon className="h-5 w-5" strokeWidth={2} />
                  <span className="font-mono text-xs uppercase tracking-[0.08em]">
                    КРИТ. · {METRIC_META[session.failReason.metric].label} (
                    {session.failReason.bound === 'low' ? '0' : '100'})
                  </span>
                </div>
                <h2 className="font-[var(--font-display)] text-xl font-semibold text-[var(--text-primary)]">
                  {session.failReason.title}
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  {session.failReason.detail}
                </p>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => startScenario(activeScenario)}
                    className="flex-1"
                  >
                    <RotateCcw className="h-4 w-4" strokeWidth={2} />
                    <span>Пройти заново</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => {
                      setActiveScenario(null);
                      setSession(null);
                    }}
                  >
                    К списку объектов
                  </Button>
                </div>
              </div>
            )}

            {session.status === 'won' && (
              <div className="tactile-card rounded-[16px] border-[var(--status-ok)]/55 p-6 space-y-4">
                <div className="flex items-center gap-2 text-[var(--status-ok)]">
                  <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
                  <span className="font-mono text-xs uppercase tracking-[0.08em]">
                    Объект сдан · баланс удержан
                  </span>
                </div>
                <h2 className="font-[var(--font-display)] text-xl font-semibold text-[var(--text-primary)]">
                  {activeScenario.title}
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Все {activeScenario.cards.length} инженерных решений приняты без выхода приборных
                  шкал в аварийную зону.
                </p>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="instrument-panel rounded-[10px] p-3 text-center">
                    <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      Начислено XP
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--accent-primary)] tabular-nums">
                      +{awardedReward?.xp ?? activeScenario.rewardXp}
                    </div>
                  </div>
                  <div className="instrument-panel rounded-[10px] p-3 text-center">
                    <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                      Люксы
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)] tabular-nums">
                      +{awardedReward?.lux ?? activeScenario.rewardLux}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setActiveScenario(null);
                      setSession(null);
                    }}
                    className="flex-1"
                  >
                    К списку объектов
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={() => startScenario(activeScenario)}
                  >
                    Пройти ещё раз
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-5 w-5 text-[var(--accent-primary)]" strokeWidth={1.75} />
            <h1 className="font-[var(--font-display)] text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              Инженерный симулятор Reigns
            </h1>
          </div>
          <p className="mt-1 max-w-2xl text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            Принимайте светотехнические решения на реальных объектах. Свайпайте карточки или
            используйте клавиши стрелок на ПК, удерживая все 4 шкалы в коридоре 1..99.
          </p>
        </div>

        <div className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
          Баланс допуска: <span className="font-semibold text-[var(--accent-primary)]">{userState.lux} лк</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {REIGNS_SCENARIOS.map((scenario) => {
          const unlocked = isScenarioUnlocked(scenario, userState);
          const completed = userState.completedScenarioIds.includes(scenario.id);
          const unlockCourse = getCourseById(scenario.unlockCourseId);

          return (
            <article
              key={scenario.id}
              className="tactile-card flex flex-col justify-between rounded-[14px] p-5 space-y-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {completed ? (
                      <Badge variant="ok">Сдан</Badge>
                    ) : unlocked ? (
                      <Badge variant="accent">Доступен</Badge>
                    ) : (
                      <Badge variant="neutral" className="gap-1">
                        <Lock className="h-3 w-3" strokeWidth={1.75} />
                        <span>Закрыт</span>
                      </Badge>
                    )}
                    <Badge variant="neutral">{scenario.cards.length} решений</Badge>
                  </div>

                  <span className="font-mono text-xs font-semibold text-[var(--accent-primary)] tabular-nums">
                    +{scenario.rewardLux} лк
                  </span>
                </div>

                <div>
                  <h2 className="font-[var(--font-display)] text-lg font-semibold leading-snug text-[var(--text-primary)]">
                    {scenario.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{scenario.subtitle}</p>
                </div>

                <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" strokeWidth={1.75} />
                  <span>{scenario.location}</span>
                </div>

                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  {scenario.brief}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-3.5">
                <div className="flex items-center justify-between font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span>Награда за приёмку</span>
                  <span>+{scenario.rewardXp} XP · +{scenario.rewardLux} лк</span>
                </div>

                {unlocked ? (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => startScenario(scenario)}
                    className="w-full"
                  >
                    <Play className="h-4 w-4" strokeWidth={2} />
                    <span>{completed ? 'Переиграть объект' : 'Запустить объект'}</span>
                  </Button>
                ) : (
                  <div className="space-y-2">
                    <div className="font-mono text-[10px] text-[var(--text-muted)]">
                      Бесплатный допуск после {unlockCourse?.shortTitle ?? scenario.unlockCourseId}{' '}
                      М{String(scenario.unlockModuleNumber).padStart(2, '0')}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleUnlockWithLux(scenario)}
                        className="gap-1 font-mono text-xs tabular-nums"
                      >
                        <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        <span>Открыть за {EARLY_UNLOCK_SCENARIO_COST} лк</span>
                      </Button>

                      <Button variant="outline" size="sm" onClick={onEnableDemoMode}>
                        Демо-режим
                      </Button>
                    </div>

                    {unlockNotice?.id === scenario.id && (
                      <p
                        className={cn(
                          'text-[11px]',
                          unlockNotice.ok
                            ? 'text-[var(--status-ok)]'
                            : 'text-[var(--status-crit)]',
                        )}
                      >
                        {unlockNotice.text}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
