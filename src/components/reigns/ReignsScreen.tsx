import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  Lock,
  MapPin,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { getCourseById, REIGNS_SCENARIOS } from '@/data/contentLoader';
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
import type { ReignsScenario, UserState } from '@/types/luxlab';

export interface ReignsScreenProps {
  userState: UserState;
  initialScenarioId?: string | null;
  onClearInitialScenario?: () => void;
  onScenarioWon: (scenario: ReignsScenario) => void;
  onEnableDemoMode: () => void;
}

export function ReignsScreen({
  userState,
  initialScenarioId,
  onClearInitialScenario,
  onScenarioWon,
  onEnableDemoMode,
}: ReignsScreenProps) {
  const [activeScenario, setActiveScenario] = useState<ReignsScenario | null>(null);
  const [session, setSession] = useState<ReignsSessionState | null>(null);
  const [previewDir, setPreviewDir] = useState<'left' | 'right' | null>(null);
  const [winReported, setWinReported] = useState(false);
  const [awardedReward, setAwardedReward] = useState<{ xp: number; lux: number } | null>(null);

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

  if (activeScenario && session) {
    const currentCard = activeScenario.cards[session.cardIndex];
    const nextCard = activeScenario.cards[session.cardIndex + 1];
    const previewImpacts = getPreviewImpacts(currentCard, previewDir);

    return (
      <section className="space-y-3.5 pb-4">
        <div className="flex items-center justify-between gap-2">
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
            <span>Сценарии</span>
          </Button>
          <div className="min-w-0 text-right">
            <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
              {activeScenario.title}
            </div>
            <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
              {activeScenario.location}
            </div>
          </div>
        </div>

        <ScaleMeters metrics={session.metrics} previewImpacts={previewImpacts} />

        {session.lastFeedback && (
          <div
            data-testid="reigns-feedback"
            className="instrument-panel rounded-[10px] px-3 py-2.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--accent-primary)]">
              <span>Последнее решение: {session.lastFeedback.choiceLabel}</span>
            </div>
            <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
              {session.lastFeedback.feedback}
            </p>
          </div>
        )}

        {session.status === 'playing' && currentCard && (
          <SwipeCardDeck
            card={currentCard}
            nextCard={nextCard}
            cardNumber={session.cardIndex + 1}
            totalCards={activeScenario.cards.length}
            onChoose={handleChoose}
            onPreviewDirection={setPreviewDir}
          />
        )}

        {session.status === 'lost' && session.failReason && (
          <div className="instrument-card rounded-[14px] border-[var(--status-crit)]/50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-[var(--status-crit)]">
              <AlertOctagon className="h-5 w-5" strokeWidth={2} />
              <span className="font-mono text-xs uppercase tracking-[0.08em]">
                КРИТ. · {METRIC_META[session.failReason.metric].label} (
                {session.failReason.bound === 'low' ? '0' : '100'})
              </span>
            </div>
            <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
              {session.failReason.title}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {session.failReason.detail}
            </p>
            <div className="flex gap-2 pt-2">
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
                К списку
              </Button>
            </div>
          </div>
        )}

        {session.status === 'won' && (
          <div className="instrument-card rounded-[14px] border-[var(--status-ok)]/50 p-5 space-y-3">
            <div className="flex items-center gap-2 text-[var(--status-ok)]">
              <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
              <span className="font-mono text-xs uppercase tracking-[0.08em]">
                Объект сдан · баланс удержан
              </span>
            </div>
            <h2 className="font-[var(--font-display)] text-lg font-semibold text-[var(--text-primary)]">
              {activeScenario.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Все {activeScenario.cards.length} инженерных решений приняты без выхода приборных
              шкал в критическую зону.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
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
            <div className="flex gap-2 pt-2">
              <Button
                variant="primary"
                size="md"
                onClick={() => {
                  setActiveScenario(null);
                  setSession(null);
                }}
                className="flex-1"
              >
                К сценариям
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => startScenario(activeScenario)}
              >
                Ещё раз
              </Button>
            </div>
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-[var(--accent-primary)]" strokeWidth={1.75} />
          <h1 className="font-[var(--font-display)] text-xl font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
            Инженерный симулятор
          </h1>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          Свайпайте карточки решений влево или вправо. Удерживайте все 4 приборные шкалы в диапазоне
          от 1 до 99.
        </p>
      </div>

      <div className="space-y-3">
        {REIGNS_SCENARIOS.map((scenario) => {
          const unlocked = isScenarioUnlocked(scenario, userState);
          const completed = userState.completedScenarioIds.includes(scenario.id);
          const unlockCourse = getCourseById(scenario.unlockCourseId);

          return (
            <article
              key={scenario.id}
              className="instrument-card rounded-[12px] p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {completed ? (
                      <Badge variant="ok">Пройден</Badge>
                    ) : unlocked ? (
                      <Badge variant="accent">Доступен</Badge>
                    ) : (
                      <Badge variant="neutral" className="gap-1">
                        <Lock className="h-3 w-3" strokeWidth={1.75} />
                        <span>Закрыт</span>
                      </Badge>
                    )}
                    <Badge variant="neutral">{scenario.cards.length} карт</Badge>
                  </div>
                  <h2 className="mt-2 font-[var(--font-display)] text-base font-semibold text-[var(--text-primary)]">
                    {scenario.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{scenario.subtitle}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
                <span>{scenario.location}</span>
              </div>

              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {scenario.brief}
              </p>

              <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                <div className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
                  +{scenario.rewardXp} XP · +{scenario.rewardLux} Люксов
                </div>

                {unlocked ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => startScenario(scenario)}
                  >
                    <Play className="h-3.5 w-3.5" strokeWidth={2} />
                    <span>{completed ? 'Переиграть' : 'Запустить'}</span>
                  </Button>
                ) : (
                  <div className="flex flex-col items-end gap-1">
                    <span className="font-mono text-[10px] text-[var(--text-muted)] text-right">
                      Откроется после {unlockCourse?.shortTitle ?? scenario.unlockCourseId} М
                      {scenario.unlockModuleNumber}
                    </span>
                    <Button variant="outline" size="sm" onClick={onEnableDemoMode}>
                      Открыть в Демо-режиме
                    </Button>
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
