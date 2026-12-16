import { useEffect, useState } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowLeft,
  CheckCircle2,
  FlaskConical,
  GraduationCap,
  History,
  Lock,
  MapPin,
  Play,
  RotateCcw,
  Sun,
  Thermometer,
} from 'lucide-react';
import { getCourseById, REIGNS_SCENARIOS } from '@/data/contentLoader';
import { EARLY_UNLOCK_SCENARIO_COST } from '@/lib/motivation';
import {
  applyReignsChoice,
  createReignsSession,
  getPreviewImpacts,
  getScenarioUnlockProgress,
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
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { ReignsEffects, ReignsScenario, UserState } from '@/types/luxlab';

export interface ReignsScreenProps {
  userState: UserState;
  initialScenarioId?: string | null;
  onClearInitialScenario?: () => void;
  onScenarioWon: (scenario: ReignsScenario) => void;
  onEnableDemoMode: () => void;
  onToggleDemoMode?: (enabled: boolean) => void;
  onUnlockScenarioWithLux: (scenarioId: string) => { ok: boolean; error?: string };
}

interface DecisionLogEntry {
  turn: number;
  role: string;
  choiceLabel: string;
  feedback: string;
}

function deriveOpticalTelemetry(scenarioId: string, metrics: ReignsEffects) {
  const baseKelvin =
    scenarioId === 'sc-02-colorimetry'
      ? 3000
      : scenarioId === 'sc-03-vision-norms'
        ? 4500
        : scenarioId === 'sc-04-formulas'
          ? 4200
          : scenarioId === 'sc-05-vision-models'
            ? 6500
            : 4000;
  const kelvinShift = Math.round((metrics.energy - metrics.comfort) * 18);
  const kelvin = Math.max(2700, Math.min(6500, Math.round((baseKelvin + kelvinShift) / 50) * 50));

  const baseLux =
    scenarioId === 'sc-03-vision-norms'
      ? 35
      : scenarioId === 'sc-02-colorimetry'
        ? 220
        : scenarioId === 'sc-04-formulas'
          ? 520
          : scenarioId === 'sc-05-vision-models'
            ? 140
            : 440;
  const luxMultiplier = 0.55 + (metrics.norms / 100) * 0.9;
  const lux = Math.max(10, Math.round(baseLux * luxMultiplier));

  const tintColor =
    kelvin <= 3300
      ? 'rgba(245, 158, 11, 0.20)'
      : kelvin >= 5200
        ? 'rgba(2, 132, 199, 0.16)'
        : 'rgba(255, 255, 255, 0.04)';

  return { kelvin, lux, tintColor };
}

export function ReignsScreen({
  userState,
  initialScenarioId,
  onClearInitialScenario,
  onScenarioWon,
  onEnableDemoMode,
  onToggleDemoMode,
  onUnlockScenarioWithLux,
}: ReignsScreenProps) {
  const [activeScenario, setActiveScenario] = useState<ReignsScenario | null>(null);
  const [session, setSession] = useState<ReignsSessionState | null>(null);
  const [decisionLog, setDecisionLog] = useState<DecisionLogEntry[]>([]);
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
      setDecisionLog([]);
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
    setDecisionLog([]);
    setPreviewDir(null);
    setShowFormula(false);
    setWinReported(false);
    setAwardedReward(null);
  };

  const handleChoose = (direction: 'left' | 'right') => {
    if (!activeScenario || !session) return;
    const currentCard = activeScenario.cards[session.cardIndex];
    const next = applyReignsChoice(activeScenario, session, direction);
    setSession(next);
    setPreviewDir(null);
    setShowFormula(false);

    if (currentCard && next.lastFeedback) {
      const entry: DecisionLogEntry = {
        turn: session.cardIndex + 1,
        role: currentCard.role,
        choiceLabel: next.lastFeedback.choiceLabel,
        feedback: next.lastFeedback.feedback,
      };
      setDecisionLog((prev) => [entry, ...prev]);
    }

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
        text: 'Допуск открыт. Финальный босс готов к запуску.',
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

  const handleToggleDemo = () => {
    if (onToggleDemoMode) {
      onToggleDemoMode(!userState.demoMode);
    } else {
      onEnableDemoMode();
    }
  };

  // Active Game Stage — Unified Light Studio 3-Zone Workspace
  if (activeScenario && session) {
    const currentCard = activeScenario.cards[session.cardIndex];
    const nextCard = activeScenario.cards[session.cardIndex + 1];
    const thirdCard = activeScenario.cards[session.cardIndex + 2];
    const previewImpacts = getPreviewImpacts(currentCard, previewDir);
    const turnNumber = Math.min(session.cardIndex + 1, activeScenario.cards.length);
    const turnPct = Math.round((session.cardIndex / activeScenario.cards.length) * 100);
    const telemetry = deriveOpticalTelemetry(activeScenario.id, session.metrics);

    return (
      <section
        aria-label={`Сценарий Reigns: ${activeScenario.title}`}
        className="w-full min-h-[calc(100dvh-64px)] bg-[#F7F6F2] text-[#111317] pb-24 lg:pb-8"
      >
        <div className="mx-auto flex w-full max-w-[1600px] min-h-[calc(100dvh-64px)] flex-col gap-4 px-4 py-4 sm:px-6 lg:gap-6 lg:px-10 lg:py-6">
          {/* Top Compact Mobile Controls + Title (Desktop uses left rail) */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setActiveScenario(null);
                setSession(null);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E4E2DC] bg-white px-3 text-xs font-semibold text-[#111317] hover:border-[#F59E0B] cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#D97706]" strokeWidth={1.75} />
              <span>К боссам</span>
            </button>

            <div className="min-w-0 flex-1 text-center">
              <div className="truncate font-display text-xs font-semibold text-[#111317]">
                {activeScenario.title}
              </div>
              <div className="font-mono text-[10px] text-[#0284C7] tabular-nums">
                Ход {turnNumber} / {activeScenario.cards.length}
              </div>
            </div>

            <button
              type="button"
              onClick={() => startScenario(activeScenario)}
              aria-label="Перезапустить сценарий"
              className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E4E2DC] bg-white text-[#565E6C] hover:border-[#0284C7] hover:text-[#111317] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>

          {/* 3-Zone Responsive Grid */}
          <div className="grid flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-12 lg:gap-6">
            {/* LEFT ZONE (3 cols): Scenario Brief, Turn Progress & 4 Clear ScaleMeters */}
            <aside className="flex flex-col gap-3 lg:col-span-3 lg:gap-4">
              {/* Desktop Scenario Header + Controls */}
              <div className="hidden lg:flex flex-col gap-3.5 rounded-[20px] border border-[#E4E2DC] bg-white p-5 text-left shadow-[0_1px_2px_rgba(17,19,23,0.04)]">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveScenario(null);
                      setSession(null);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E4E2DC] bg-[#F7F6F2] px-3 text-xs font-semibold text-[#111317] hover:border-[#F59E0B] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[#D97706]" strokeWidth={1.75} />
                    <span>К боссам</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => startScenario(activeScenario)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E4E2DC] bg-[#F7F6F2] px-3 text-xs font-medium text-[#565E6C] hover:border-[#0284C7] hover:text-[#111317] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Сброс</span>
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-[#B45309]">
                    <MapPin className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{activeScenario.location}</span>
                  </div>
                  <h1 className="font-display text-lg font-bold leading-snug text-[#111317]">
                    {activeScenario.title}
                  </h1>
                </div>

                <div className="space-y-1.5 border-t border-[#E4E2DC] pt-3">
                  <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                    <span className="text-[#565E6C]">Прогресс смены</span>
                    <span className="font-bold text-[#B45309]">
                      Ход {turnNumber} / {activeScenario.cards.length}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F0EEE9]">
                    <div
                      className="h-full rounded-full bg-[#F59E0B] transition-all duration-300"
                      style={{ width: `${Math.max(8, turnPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Single-Mount Responsive ScaleMeters */}
              <ScaleMeters metrics={session.metrics} previewImpacts={previewImpacts} />
            </aside>

            {/* CENTER ZONE (6 cols): Interactive 3D Swipe Card Deck */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <div className="flex flex-1 flex-col justify-between gap-4 rounded-[24px] border border-[#E4E2DC] bg-white p-4 sm:p-6 lg:p-7 shadow-[0_2px_12px_-4px_rgba(17,19,23,0.06)]">
                {session.status === 'playing' && currentCard && (
                  <>
                    {/* Role, Tag & Collapsible Formula Toggle */}
                    <div className="space-y-2.5 text-left">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate font-display text-base sm:text-lg font-bold text-[#111317]">
                            {currentCard.role}
                          </div>
                          <div className="truncate font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#0284C7]">
                            {currentCard.tag}
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-expanded={showFormula}
                          onClick={() => setShowFormula((prev) => !prev)}
                          className={cn(
                            'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border px-3.5 font-mono text-xs font-semibold cursor-pointer',
                            showFormula
                              ? 'border-[#0284C7]/45 bg-[#0284C7]/10 text-[#0284C7]'
                              : 'border-[#E4E2DC] bg-[#F7F6F2] text-[#565E6C] hover:border-[#0284C7]/45 hover:text-[#111317]',
                          )}
                        >
                          <FlaskConical className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>Формула</span>
                        </button>
                      </div>

                      {showFormula && (
                        <div className="rounded-[12px] border border-[#0284C7]/25 bg-[#F4FAFE] px-4 py-3 font-mono text-xs sm:text-[13px] font-medium leading-relaxed text-[#0284C7] tabular-nums">
                          {currentCard.formulaHint}
                        </div>
                      )}
                    </div>

                    {/* Dilemma Prompt */}
                    <p className="min-h-[52px] text-left font-display text-[16px] sm:text-[18px] lg:text-[20px] font-semibold leading-[1.4] tracking-[-0.01em] text-[#111317]">
                      {currentCard.prompt}
                    </p>

                    {/* 3D Swipe Deck */}
                    <SwipeCardDeck
                      card={currentCard}
                      scenarioId={activeScenario.id}
                      nextCard={nextCard}
                      thirdCard={thirdCard}
                      cardNumber={turnNumber}
                      totalCards={activeScenario.cards.length}
                      onChoose={handleChoose}
                      onPreviewDirection={setPreviewDir}
                    />

                    {/* Desktop keyboard hint */}
                    <div className="hidden lg:flex items-center justify-center gap-4 border-t border-[#E4E2DC] pt-3 font-mono text-[11px] text-[#7A8291]">
                      <span>
                        <kbd className="rounded border border-[#E4E2DC] bg-[#F7F6F2] px-1.5 py-0.5 text-[#111317]">
                          ←
                        </kbd>{' '}
                        или свайп влево
                      </span>
                      <span>·</span>
                      <span>
                        свайп вправо или{' '}
                        <kbd className="rounded border border-[#E4E2DC] bg-[#F7F6F2] px-1.5 py-0.5 text-[#111317]">
                          →
                        </kbd>
                      </span>
                    </div>
                  </>
                )}

                {session.status === 'lost' && session.failReason && (
                  <div className="my-auto space-y-5 py-4 text-left">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]">
                        <AlertOctagon className="h-6 w-6" strokeWidth={1.75} />
                      </div>
                      <div className="space-y-0.5">
                        <div className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#DC2626]">
                          АВАРИЯ · {METRIC_META[session.failReason.metric].label} (
                          {session.failReason.bound === 'low' ? '0' : '100'})
                        </div>
                        <h2 className="font-display text-2xl font-bold text-[#111317]">
                          {session.failReason.title}
                        </h2>
                      </div>
                    </div>
                    <p className="text-sm sm:text-base leading-relaxed text-[#565E6C]">
                      {session.failReason.detail}
                    </p>
                    <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                      <Button
                        variant="primary"
                        size="lg"
                        onClick={() => startScenario(activeScenario)}
                        className="flex-1 rounded-[14px]"
                      >
                        <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
                        <span>Пройти заново</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="lg"
                        onClick={() => {
                          setActiveScenario(null);
                          setSession(null);
                        }}
                        className="rounded-[14px]"
                      >
                        К боссам
                      </Button>
                    </div>
                  </div>
                )}

                {session.status === 'won' && (
                  <div className="my-auto space-y-5 py-4 text-left">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-[#16A34A]/30 bg-[#16A34A]/10 text-[#16A34A]">
                        <CheckCircle2 className="h-6 w-6" strokeWidth={1.75} />
                      </div>
                      <div className="space-y-0.5">
                        <div className="font-mono text-xs font-bold uppercase tracking-[0.1em] text-[#16A34A]">
                          ФИНАЛЬНЫЙ БОСС ПРОЙДЕН · БАЛАНС УДЕРЖАН
                        </div>
                        <h2 className="font-display text-2xl font-bold text-[#111317]">
                          {activeScenario.title}
                        </h2>
                      </div>
                    </div>
                    <p className="text-sm sm:text-base leading-relaxed text-[#565E6C]">
                      Все {activeScenario.cards.length} инженерных решений приняты без выхода шкал в
                      аварийную зону.
                    </p>

                    <div className="grid grid-cols-2 divide-x divide-[#E4E2DC] border-y border-[#E4E2DC] py-3.5 font-mono tabular-nums">
                      <div className="pr-4">
                        <div className="text-[10px] uppercase tracking-[0.08em] text-[#7A8291]">
                          Награда XP
                        </div>
                        <div className="mt-1 text-xl font-bold text-[#B45309]">
                          +{awardedReward?.xp ?? activeScenario.rewardXp}
                        </div>
                      </div>
                      <div className="pl-4">
                        <div className="text-[10px] uppercase tracking-[0.08em] text-[#7A8291]">
                          Люксы
                        </div>
                        <div className="mt-1 text-xl font-bold text-[#0284C7]">
                          +{awardedReward?.lux ?? activeScenario.rewardLux}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                      <Button
                        variant="primary"
                        size="lg"
                        onClick={() => {
                          setActiveScenario(null);
                          setSession(null);
                        }}
                        className="flex-1 rounded-[14px]"
                      >
                        К списку финальных боссов
                      </Button>
                      <Button
                        variant="secondary"
                        size="lg"
                        onClick={() => startScenario(activeScenario)}
                        className="rounded-[14px]"
                      >
                        Ещё раз
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT ZONE (3 cols): Live Optical Reaction Panel, Telemetry & Decision Log */}
            <aside className="flex flex-col gap-4 lg:col-span-3">
              <div className="flex flex-1 flex-col overflow-hidden rounded-[20px] border border-[#E4E2DC] bg-white text-left shadow-[0_1px_2px_rgba(17,19,23,0.04)]">
                {/* Single-Mount Live Object Scene Backdrop */}
                <div className="relative h-32 sm:h-40 lg:h-44 overflow-hidden border-b border-[#E4E2DC]">
                  <ReignsSceneBackdrop scenarioId={activeScenario.id} className="h-full w-full" />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 transition-colors duration-300"
                    style={{ backgroundColor: telemetry.tintColor }}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/15" />

                  <div className="absolute inset-x-3 top-3 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E4E2DC] bg-white/95 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#0284C7]">
                      <Activity className="h-3 w-3" strokeWidth={1.75} />
                      <span>Объект Live</span>
                    </span>
                    <span className="rounded-[8px] border border-[#F59E0B]/45 bg-white/95 px-2.5 py-1 font-mono text-[10px] font-bold text-[#B45309] tabular-nums">
                      {telemetry.kelvin}K
                    </span>
                  </div>
                </div>

                {/* Reactive Optical Telemetry */}
                <div className="grid grid-cols-2 divide-x divide-[#E4E2DC] border-b border-[#E4E2DC] px-4 py-3 font-mono tabular-nums">
                  <div className="pr-3">
                    <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.06em] text-[#7A8291]">
                      <Thermometer className="h-3 w-3 text-[#D97706]" strokeWidth={1.75} />
                      <span>Температура</span>
                    </div>
                    <div className="mt-1 text-base font-bold text-[#111317]">
                      {telemetry.kelvin} K
                    </div>
                  </div>
                  <div className="pl-3">
                    <div className="flex items-center gap-1 text-[10px] uppercase tracking-[0.06em] text-[#7A8291]">
                      <Sun className="h-3 w-3 text-[#0284C7]" strokeWidth={1.75} />
                      <span>Освещённость</span>
                    </div>
                    <div className="mt-1 text-base font-bold text-[#0284C7]">
                      {telemetry.lux} лк
                    </div>
                  </div>
                </div>

                {/* Latest Decision Feedback Callout */}
                <div className="p-4 space-y-3 flex-1 flex flex-col">
                  {session.lastFeedback ? (
                    <div
                      data-testid="reigns-feedback"
                      className="rounded-[14px] border border-[#F59E0B]/40 bg-[#FFFBF2] p-3.5 space-y-1"
                    >
                      <div className="font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[#B45309]">
                        Итог · {session.lastFeedback.choiceLabel}
                      </div>
                      <p className="text-xs leading-relaxed text-[#111317]">
                        {session.lastFeedback.feedback}
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-[14px] border border-[#E4E2DC] bg-[#F7F6F2] p-3.5 text-xs leading-relaxed text-[#565E6C]">
                      Примите первое инженерное решение, чтобы увидеть реакцию объекта и сдвиг
                      фотометрических показателей.
                    </div>
                  )}

                  {/* Scrollable Decision History Log */}
                  <div className="flex-1 flex flex-col min-h-0 pt-1">
                    <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#7A8291]">
                      <span className="inline-flex items-center gap-1.5">
                        <History className="h-3 w-3 text-[#0284C7]" strokeWidth={1.75} />
                        <span>Журнал решений</span>
                      </span>
                      <span className="tabular-nums">{decisionLog.length}</span>
                    </div>

                    <div
                      data-lenis-prevent=""
                      className="max-h-[180px] lg:max-h-[240px] flex-1 space-y-2 overflow-y-auto pr-1"
                    >
                      {decisionLog.length === 0 ? (
                        <div className="py-3 font-mono text-[11px] text-[#7A8291]">
                          Записей пока нет
                        </div>
                      ) : (
                        decisionLog.map((item) => (
                          <div
                            key={`${item.turn}-${item.choiceLabel}`}
                            className="rounded-[11px] border border-[#E4E2DC] bg-[#F7F6F2] p-2.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums">
                              <span className="truncate font-semibold text-[#0284C7]">
                                {item.role}
                              </span>
                              <span className="shrink-0 text-[#7A8291]">#{item.turn}</span>
                            </div>
                            <div className="text-[11px] font-semibold text-[#111317]">
                              {item.choiceLabel}
                            </div>
                            <div className="text-[11px] leading-snug text-[#565E6C]">
                              {item.feedback}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>
    );
  }

  // Scenario Selection — Unified Light Studio Gallery of 5 Final Bosses
  return (
    <section className="w-full min-h-[calc(100dvh-64px)] bg-[#F7F6F2] text-[#111317] pb-24 lg:pb-12 text-left">
      <div className="mx-auto max-w-[1600px] space-y-7 px-5 py-6 sm:px-8 lg:px-12 lg:py-8">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E2DC] pb-6">
          <div className="space-y-2">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B45309]">
              ФИНАЛЬНЫЕ БОССЫ КУРСОВ · REIGNS
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111317]">
              Пять инженерных объектов
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#565E6C]">
              У каждого курса свой финальный босс из 9 проектных дилемм. Свайпайте карточки или
              используйте стрелки клавиатуры, удерживая все 4 приборные шкалы в рабочем диапазоне от
              1 до 99.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex h-10 items-center gap-1.5 rounded-[11px] border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-4 font-mono text-xs font-semibold text-[#B45309] tabular-nums">
              <Sun className="h-3.5 w-3.5 text-[#F59E0B]" strokeWidth={1.75} />
              <span>Баланс: {userState.lux} лк</span>
            </span>
          </div>
        </header>

        {/* Professor / Reviewer Quick Demo Mode Banner */}
        <div className="studio-card flex flex-col gap-4 rounded-[20px] border border-[#E4E2DC] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-[#0284C7]/25 bg-[#0284C7]/10 text-[#0284C7]">
              <GraduationCap className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-sm sm:text-base font-bold text-[#111317]">
                  Демо-режим (для проверки преподавателем)
                </h2>
                <Badge variant={userState.demoMode ? 'ok' : 'neutral'}>
                  {userState.demoMode ? 'АКТИВЕН' : 'ВЫКЛЮЧЕН'}
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-[#565E6C]">
                {userState.demoMode
                  ? 'Все 5 финальных боссов открыты для свободной проверки формул, нормативов и механики.'
                  : 'Включите в 1 клик, чтобы открыть все 5 финальных боссов без прохождения всех 43 модулей.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-testid="reigns-demo-toggle"
            aria-pressed={userState.demoMode}
            onClick={handleToggleDemo}
            className={cn(
              'inline-flex h-10 shrink-0 items-center justify-center rounded-[12px] border px-4 text-xs font-semibold cursor-pointer',
              userState.demoMode
                ? 'border-[#16A34A]/35 bg-[#16A34A]/10 text-[#15803D] hover:bg-[#16A34A]/16'
                : 'border-[#0284C7]/35 bg-[#0284C7] text-white hover:bg-[#0369A1]',
            )}
          >
            {userState.demoMode ? 'Выключить демо-режим' : 'Включить демо-режим'}
          </button>
        </div>

        {/* 5 Final Boss Posters Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {REIGNS_SCENARIOS.map((scenario, idx) => {
            const progress = getScenarioUnlockProgress(scenario, userState);
            const unlocked = progress.unlocked;
            const completed = userState.completedScenarioIds.includes(scenario.id);
            const unlockCourse = getCourseById(scenario.unlockCourseId);
            const leadRole = scenario.cards[0]?.role ?? 'Инженер';
            const progressPct = Math.min(
              100,
              Math.round((progress.completed / Math.max(1, progress.total)) * 100),
            );

            return (
              <article
                key={scenario.id}
                data-testid={`reigns-poster-${scenario.id}`}
                className="studio-card-interactive flex flex-col justify-between overflow-hidden rounded-[22px]"
              >
                <div>
                  {/* Illustrated Light Studio Poster Header */}
                  <div className="relative h-52 overflow-hidden border-b border-[#E4E2DC]">
                    <ReignsSceneBackdrop scenarioId={scenario.id} className="h-full w-full" />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10" />

                    {/* Status + Reward Badges */}
                    <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
                      {completed ? (
                        <Badge variant="ok" className="bg-white/95">
                          СДАН
                        </Badge>
                      ) : unlocked ? (
                        <Badge variant="accent" className="bg-white/95">
                          ДОСТУПЕН
                        </Badge>
                      ) : (
                        <Badge variant="neutral" className="gap-1 bg-white/95 text-[#111317]">
                          <Lock className="h-3 w-3" strokeWidth={1.75} />
                          <span>ЗАКРЫТ</span>
                        </Badge>
                      )}

                      <span className="rounded-[9px] border border-[#F59E0B]/45 bg-white/95 px-2.5 py-1 font-mono text-[11px] font-bold text-[#B45309] tabular-nums">
                        +{scenario.rewardXp} XP · +{scenario.rewardLux} лк
                      </span>
                    </div>

                    {/* Course Tag Pill bottom-left */}
                    <div className="absolute left-4 bottom-3">
                      <span className="inline-flex items-center rounded-[8px] border border-white/25 bg-white/92 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#111317]">
                        БОСС 0{idx + 1} · {unlockCourse?.shortTitle ?? scenario.unlockCourseId}
                      </span>
                    </div>

                    {/* Lead character portrait medallion */}
                    <div className="absolute right-4 bottom-3 h-16 w-16 overflow-hidden rounded-[14px] border-2 border-white bg-white shadow-md">
                      <ReignsCharacterPortrait role={leadRole} scenarioId={scenario.id} />
                    </div>
                  </div>

                  {/* Poster Details */}
                  <div className="p-6 space-y-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[11px] text-[#0284C7]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#D97706]" strokeWidth={1.75} />
                      <span className="truncate">{scenario.location}</span>
                    </div>

                    <div className="font-mono text-[11px] text-[#7A8291]">
                      {scenario.courseTitle ?? unlockCourse?.title}
                    </div>

                    <h2 className="font-display text-xl font-bold leading-snug text-[#111317]">
                      {scenario.title}
                    </h2>

                    <p className="text-xs sm:text-[13px] leading-relaxed text-[#565E6C]">
                      {scenario.brief}
                    </p>
                  </div>
                </div>

                <div className="border-t border-[#E4E2DC] bg-[#FAFAF7] p-6 pt-4 space-y-3">
                  {/* Course Module Progress Indicator */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
                      <span className="text-[#565E6C]">
                        Пройдено модулей: {progress.completed} / {progress.total}
                      </span>
                      <span className="font-semibold text-[#111317]">{progressPct}%</span>
                    </div>
                    <Progress
                      value={progressPct}
                      showTicks={false}
                      indicatorClassName={completed ? 'bg-[#16A34A]' : 'bg-[#F59E0B]'}
                      className="h-1.5 rounded-full"
                    />
                  </div>

                  {unlocked ? (
                    <Button
                      variant="primary"
                      size="lg"
                      onClick={() => startScenario(scenario)}
                      className="h-11 w-full rounded-[13px] text-sm"
                    >
                      <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
                      <span>{completed ? 'Переиграть босса' : 'Играть'}</span>
                    </Button>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleUnlockWithLux(scenario)}
                          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[11px] border border-[#F59E0B]/45 bg-[#F59E0B]/12 px-3 font-mono text-xs font-semibold text-[#B45309] hover:bg-[#F59E0B] hover:text-[#111317] cursor-pointer tabular-nums"
                        >
                          <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
                          <span>За {EARLY_UNLOCK_SCENARIO_COST} лк</span>
                        </button>

                        <button
                          type="button"
                          onClick={onEnableDemoMode}
                          className="inline-flex h-10 items-center justify-center rounded-[11px] border border-[#E4E2DC] bg-white px-3 text-xs font-semibold text-[#111317] hover:border-[#0284C7] hover:text-[#0284C7] cursor-pointer"
                        >
                          Демо-режим
                        </button>
                      </div>

                      {unlockNotice?.id === scenario.id && (
                        <p
                          className={cn(
                            'text-xs font-medium',
                            unlockNotice.ok ? 'text-[#16A34A]' : 'text-[#DC2626]',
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
    </section>
  );
}
