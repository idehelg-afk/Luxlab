import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  FlaskConical,
  Lock,
  MapPin,
  Play,
  RotateCcw,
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
import {
  ReignsCharacterPortrait,
  ReignsSceneBackdrop,
} from '@/components/reigns/ReignsArtwork';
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
  const [showFormula, setShowFormula] = useState(false);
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
      setShowFormula(false);
      setWinReported(false);
      setAwardedReward(null);
    }
    onClearInitialScenario?.();
  }, [initialScenarioId, userState, onClearInitialScenario]);

  const startScenario = (scenario: ReignsScenario) => {
    setActiveScenario(scenario);
    setSession(createReignsSession(scenario));
    setPreviewDir(null);
    setShowFormula(false);
    setWinReported(false);
    setAwardedReward(null);
  };

  const handleChoose = (direction: 'left' | 'right') => {
    if (!activeScenario || !session) return;
    const next = applyReignsChoice(activeScenario, session, direction);
    setSession(next);
    setPreviewDir(null);
    setShowFormula(false);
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

  // Active Game Stage — Iconic Colorful Reigns Layout
  if (activeScenario && session) {
    const currentCard = activeScenario.cards[session.cardIndex];
    const nextCard = activeScenario.cards[session.cardIndex + 1];
    const thirdCard = activeScenario.cards[session.cardIndex + 2];
    const previewImpacts = getPreviewImpacts(currentCard, previewDir);

    return (
      <section
        aria-label={`Сценарий Reigns: ${activeScenario.title}`}
        className="relative overflow-hidden rounded-[22px] border border-white/15 bg-[#091426] min-h-[600px] sm:min-h-[660px] flex flex-col items-center justify-center p-2.5 sm:p-6"
      >
        {/* Full-bleed atmospheric scenario backdrop */}
        <div className="pointer-events-none absolute inset-0">
          <ReignsSceneBackdrop scenarioId={activeScenario.id} className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/45" />
        </div>

        {/* Exit button overlaid cleanly */}
        <div className="relative z-20 mb-2 flex w-full max-w-[440px] items-center justify-between lg:absolute lg:top-5 lg:left-5 lg:mb-0 lg:w-auto">
          <button
            type="button"
            onClick={() => {
              setActiveScenario(null);
              setSession(null);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-[#121721]/85 px-3.5 text-xs font-semibold text-[#F8FAFC] backdrop-blur-md hover:border-[#F5A623] hover:bg-[#1C1917] cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#F5A623]" strokeWidth={2.2} />
            <span>К объектам</span>
          </button>
        </div>

        {/* Central High-Contrast Parchment Game Column (Reigns Reference #2) */}
        <div className="relative z-10 flex w-full max-w-[440px] flex-col overflow-hidden rounded-[20px] border-[3px] border-[#24190C] shadow-[0_24px_70px_rgba(0,0,0,0.72)]">
          {/* Top Espresso-Wood Bar with 4 Scale Vessels */}
          <div className="bg-[#382815] border-b-2 border-[#24190C]">
            <ScaleMeters metrics={session.metrics} previewImpacts={previewImpacts} />
          </div>

          {/* Warm Parchment Center Stage */}
          <div className="flex flex-col justify-between bg-gradient-to-b from-[#F2DFB4] to-[#E5CB96] px-4 py-3.5 sm:px-5 sm:py-4 text-[#1C1917] space-y-3">
            {session.status === 'playing' && currentCard && (
              <>
                {/* Compact last-decision feedback strip */}
                {session.lastFeedback && (
                  <div
                    data-testid="reigns-feedback"
                    className="rounded-[10px] border border-[#382815]/25 bg-[#382815]/10 px-3 py-2 text-xs leading-snug text-[#1C1917]"
                  >
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-[#6B3F14]">
                      Итог ({session.lastFeedback.choiceLabel}):{' '}
                    </span>
                    <span className="font-medium text-[#1C1917]">
                      {session.lastFeedback.feedback}
                    </span>
                  </div>
                )}

                {/* Large, legible dilemma prompt */}
                <p className="min-h-[56px] text-center text-[15px] sm:text-[16px] font-semibold leading-[1.38] text-[#1C1917]">
                  {currentCard.prompt}
                </p>

                {/* Swipe Card Deck with Colorful Portrait & Speech Banner */}
                <SwipeCardDeck
                  card={currentCard}
                  scenarioId={activeScenario.id}
                  nextCard={nextCard}
                  thirdCard={thirdCard}
                  cardNumber={session.cardIndex + 1}
                  totalCards={activeScenario.cards.length}
                  onChoose={handleChoose}
                  onPreviewDirection={setPreviewDir}
                />

                {/* Character Name + Tag + Formula Toggle */}
                <div className="space-y-2 pt-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-[var(--font-display)] text-sm font-bold text-[#1C1917]">
                        {currentCard.role}
                      </div>
                      <div className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#5C4326]">
                        {currentCard.tag}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-expanded={showFormula}
                      onClick={() => setShowFormula((prev) => !prev)}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#382815]/35 bg-[#382815]/12 px-3 font-mono text-[11px] font-semibold text-[#2A1C0E] hover:bg-[#382815] hover:text-[#F2DFB4] cursor-pointer"
                    >
                      <FlaskConical className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Формула</span>
                    </button>
                  </div>

                  {showFormula && (
                    <div className="rounded-[10px] border border-[#24190C] bg-[#2B1F11] px-3 py-2 font-mono text-xs leading-snug text-[#F2DFB4] tabular-nums">
                      {currentCard.formulaHint}
                    </div>
                  )}
                </div>
              </>
            )}

            {session.status === 'lost' && session.failReason && (
              <div className="space-y-4 py-3 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FF5A4E] text-[#F8FAFC] shadow-md">
                  <AlertOctagon className="h-6 w-6" strokeWidth={2.2} />
                </div>
                <div className="space-y-1">
                  <div className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#9E261E]">
                    АВАРИЯ · {METRIC_META[session.failReason.metric].label} (
                    {session.failReason.bound === 'low' ? '0' : '100'})
                  </div>
                  <h2 className="font-[var(--font-display)] text-xl font-bold text-[#1C1917]">
                    {session.failReason.title}
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[#3A2B1C]">
                  {session.failReason.detail}
                </p>
                <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => startScenario(activeScenario)}
                    className="flex-1 rounded-full"
                  >
                    <RotateCcw className="h-4 w-4" strokeWidth={2} />
                    <span>Пройти заново</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScenario(null);
                      setSession(null);
                    }}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-[#382815]/40 bg-[#382815] px-4 text-sm font-semibold text-[#F8FAFC] hover:bg-[#4A351D] cursor-pointer"
                  >
                    К объектам
                  </button>
                </div>
              </div>
            )}

            {session.status === 'won' && (
              <div className="space-y-4 py-3 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#1C8A5C] text-[#F8FAFC] shadow-md">
                  <CheckCircle2 className="h-6 w-6" strokeWidth={2.2} />
                </div>
                <div className="space-y-1">
                  <div className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#176B48]">
                    ОБЪЕКТ СДАН · БАЛАНС УДЕРЖАН
                  </div>
                  <h2 className="font-[var(--font-display)] text-xl font-bold text-[#1C1917]">
                    {activeScenario.title}
                  </h2>
                </div>
                <p className="text-sm leading-relaxed text-[#3A2B1C]">
                  Все {activeScenario.cards.length} инженерных решений приняты без выхода шкал в
                  аварийную зону.
                </p>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-[12px] bg-[#382815] p-3 text-center">
                    <div className="font-mono text-[10px] uppercase text-[#E8CE97]">Награда XP</div>
                    <div className="mt-0.5 font-mono text-lg font-bold text-[#F5A623] tabular-nums">
                      +{awardedReward?.xp ?? activeScenario.rewardXp}
                    </div>
                  </div>
                  <div className="rounded-[12px] bg-[#382815] p-3 text-center">
                    <div className="font-mono text-[10px] uppercase text-[#E8CE97]">Люксы</div>
                    <div className="mt-0.5 font-mono text-lg font-bold text-[#F8FAFC] tabular-nums">
                      +{awardedReward?.lux ?? activeScenario.rewardLux}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2 sm:flex-row">
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setActiveScenario(null);
                      setSession(null);
                    }}
                    className="flex-1 rounded-full"
                  >
                    К списку объектов
                  </Button>
                  <button
                    type="button"
                    onClick={() => startScenario(activeScenario)}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-[#382815]/40 bg-[#382815] px-4 text-sm font-semibold text-[#F8FAFC] hover:bg-[#4A351D] cursor-pointer"
                  >
                    Ещё раз
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Espresso-Wood Status Bar */}
          <div className="flex items-center justify-between gap-3 bg-[#382815] px-4 py-2.5 border-t-2 border-[#24190C] font-mono text-[11px] text-[#F2DFB4] tabular-nums">
            <span className="truncate font-semibold">{activeScenario.title}</span>
            <span className="shrink-0 font-bold text-[#F5A623]">
              {Math.min(session.cardIndex + 1, activeScenario.cards.length)} /{' '}
              {activeScenario.cards.length}
            </span>
          </div>
        </div>
      </section>
    );
  }

  // Scenario Selection — 3 Vibrant Wide Illustrated Posters
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--accent-primary)]">
            ИНЖЕНЕРНЫЙ СИМУЛЯТОР
          </div>
          <h1 className="font-[var(--font-display)] text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#F8FAFC]">
            Симулятор Reigns
          </h1>
          <p className="max-w-2xl text-sm text-[#C8D1DF]">
            Свайпайте карточки или нажимайте стрелки на клавиатуре, удерживая все 4 шкалы в рабочем
            коридоре от 1 до 99.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-3.5 font-mono text-xs font-semibold text-[var(--accent-primary)] tabular-nums">
            <Sun className="h-3.5 w-3.5" strokeWidth={2} />
            <span>Баланс: {userState.lux} лк</span>
          </span>

          {!userState.demoMode && (
            <Button
              variant="outline"
              size="sm"
              onClick={onEnableDemoMode}
              className="h-9 rounded-full px-3.5 text-xs"
            >
              Открыть демо-доступ
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {REIGNS_SCENARIOS.map((scenario) => {
          const unlocked = isScenarioUnlocked(scenario, userState);
          const completed = userState.completedScenarioIds.includes(scenario.id);
          const unlockCourse = getCourseById(scenario.unlockCourseId);
          const leadRole = scenario.cards[0]?.role ?? 'Инженер';

          return (
            <article
              key={scenario.id}
              data-testid={`reigns-poster-${scenario.id}`}
              className="editorial-card flex flex-col justify-between overflow-hidden rounded-[20px]"
            >
              <div>
                {/* Rich Illustrated Poster Header */}
                <div className="relative h-48 overflow-hidden border-b border-white/10">
                  <ReignsSceneBackdrop scenarioId={scenario.id} className="h-full w-full" />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#161D29] via-black/15 to-transparent" />

                  {/* Status + Reward Top Badges */}
                  <div className="absolute inset-x-3.5 top-3.5 flex items-center justify-between gap-2">
                    {completed ? (
                      <Badge variant="ok" className="bg-[#0B0D11]/80 backdrop-blur-sm">
                        СДАН
                      </Badge>
                    ) : unlocked ? (
                      <Badge variant="accent" className="bg-[#0B0D11]/80 backdrop-blur-sm">
                        ДОСТУПЕН
                      </Badge>
                    ) : (
                      <Badge variant="neutral" className="gap-1 bg-[#0B0D11]/80 backdrop-blur-sm">
                        <Lock className="h-3 w-3" strokeWidth={2} />
                        <span>ЗАКРЫТ</span>
                      </Badge>
                    )}

                    <span className="rounded-full border border-[#F5A623]/45 bg-[#0B0D11]/85 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#F5A623] backdrop-blur-sm tabular-nums">
                      +{scenario.rewardXp} XP · +{scenario.rewardLux} лк
                    </span>
                  </div>

                  {/* Lead character portrait medallion */}
                  <div className="absolute right-4 bottom-3 h-16 w-16 overflow-hidden rounded-[14px] border-2 border-[#E8CE97] shadow-lg">
                    <ReignsCharacterPortrait role={leadRole} scenarioId={scenario.id} />
                  </div>
                </div>

                {/* Editorial Poster Content */}
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#C8D1DF]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" strokeWidth={2} />
                    <span className="truncate">{scenario.location}</span>
                  </div>

                  <h2 className="font-[var(--font-display)] text-xl font-bold leading-snug text-[#F8FAFC]">
                    {scenario.title}
                  </h2>

                  <p className="text-xs leading-relaxed text-[#C8D1DF]">{scenario.brief}</p>
                </div>
              </div>

              <div className="border-t border-white/10 p-5 pt-4 space-y-2.5">
                {unlocked ? (
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => startScenario(scenario)}
                    className="h-11 w-full rounded-full text-sm font-semibold"
                  >
                    <Play className="h-4 w-4 fill-current" strokeWidth={2} />
                    <span>{completed ? 'Переиграть' : 'Играть'}</span>
                  </Button>
                ) : (
                  <div className="space-y-2.5">
                    <div className="font-mono text-[11px] text-[#C8D1DF]">
                      Бесплатно после: {unlockCourse?.shortTitle ?? scenario.unlockCourseId} · М
                      {String(scenario.unlockModuleNumber).padStart(2, '0')}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleUnlockWithLux(scenario)}
                        className="h-10 rounded-full gap-1 font-mono text-xs tabular-nums"
                      >
                        <Sun className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                        <span>За {EARLY_UNLOCK_SCENARIO_COST} лк</span>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={onEnableDemoMode}
                        className="h-10 rounded-full text-xs"
                      >
                        Демо-режим
                      </Button>
                    </div>

                    {unlockNotice?.id === scenario.id && (
                      <p
                        className={cn(
                          'text-xs',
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
