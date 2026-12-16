import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Loader2,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import { KelvinLightSphere } from '@/components/courses/KelvinLightSphere';
import { BlurFade } from '@/components/ui/blur-fade';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { Course, CourseModuleMeta } from '@/types/luxlab';

export type KelvinPreset = 2700 | 4000 | 6500;

export const KELVIN_MIN = 1800;
export const KELVIN_MAX = 7500;
export const KELVIN_STEP = 50;

const LUMINOUS_FLUX_LM = 1200;

const KELVIN_PRESETS: Array<{
  k: KelvinPreset;
  label: string;
  role: string;
  dot: string;
}> = [
  { k: 2700, label: '2700K', role: 'Тёплый', dot: '#F59E0B' },
  { k: 4000, label: '4000K', role: 'Нейтральный', dot: '#111317' },
  { k: 6500, label: '6500K', role: 'Дневной', dot: '#0284C7' },
];

function describeKelvinSpectrum(kelvin: number): {
  label: string;
  dot: string;
  halo: string;
} {
  if (kelvin < 2350) {
    return {
      label: 'Свечной янтарь',
      dot: '#EA580C',
      halo: 'radial-gradient(circle, rgba(234,88,12,0.22) 0%, rgba(245,158,11,0.08) 44%, rgba(247,246,242,0) 72%)',
    };
  }
  if (kelvin < 3250) {
    return {
      label: 'Тёплый вольфрам',
      dot: '#F59E0B',
      halo: 'radial-gradient(circle, rgba(245,158,11,0.20) 0%, rgba(245,158,11,0.06) 44%, rgba(247,246,242,0) 72%)',
    };
  }
  if (kelvin < 3800) {
    return {
      label: 'Мягкий белый',
      dot: '#D97706',
      halo: 'radial-gradient(circle, rgba(217,119,6,0.14) 0%, rgba(148,163,184,0.05) 44%, rgba(247,246,242,0) 72%)',
    };
  }
  if (kelvin <= 4500) {
    return {
      label: 'Нейтральный белый',
      dot: '#111317',
      halo: 'radial-gradient(circle, rgba(17,19,23,0.10) 0%, rgba(51,65,85,0.04) 44%, rgba(247,246,242,0) 72%)',
    };
  }
  if (kelvin < 5800) {
    return {
      label: 'Дневной свет',
      dot: '#0EA5E9',
      halo: 'radial-gradient(circle, rgba(14,165,233,0.16) 0%, rgba(125,211,252,0.07) 44%, rgba(247,246,242,0) 72%)',
    };
  }
  return {
    label: 'Холодный дневной',
    dot: '#0284C7',
    halo: 'radial-gradient(circle, rgba(2,132,199,0.20) 0%, rgba(125,211,252,0.08) 44%, rgba(247,246,242,0) 72%)',
  };
}

export function computeOpticalBenchMetrics(angleDeg: number, distanceM: number) {
  const halfRad = ((angleDeg / 2) * Math.PI) / 180;
  const solidAngleSr = 2 * Math.PI * (1 - Math.cos(halfRad));
  const intensityCd = LUMINOUS_FLUX_LM / solidAngleSr;
  const illuminanceLx = intensityCd / (distanceM * distanceM);
  const spotDiameterM = 2 * distanceM * Math.tan(halfRad);

  return {
    solidAngleSr,
    intensityCd: Math.round(intensityCd),
    illuminanceLx: Math.round(illuminanceLx),
    spotDiameterM,
  };
}

export interface OpticalBenchHeroProps {
  recommendedCourse: Course;
  recommendedModule: CourseModuleMeta;
  moduleSolved: number;
  totalSolvedAllCourses: number;
  totalQuestionsAllCourses: number;
  mistakeCount: number;
  busyPrimary: boolean;
  busySecondary: boolean;
  onContinueShift: () => void;
  onStartMistakes: () => void;
  onOpenFormulaTrainer: () => void;
  onOpenReigns?: () => void;
  kelvin?: number;
  onKelvinChange?: (k: number) => void;
}

export function OpticalBenchHero({
  recommendedCourse,
  recommendedModule,
  moduleSolved,
  totalSolvedAllCourses,
  totalQuestionsAllCourses,
  mistakeCount,
  busyPrimary,
  busySecondary,
  onContinueShift,
  onStartMistakes,
  onOpenFormulaTrainer,
  onOpenReigns,
  kelvin: controlledKelvin,
  onKelvinChange,
}: OpticalBenchHeroProps) {
  const [internalKelvin, setInternalKelvin] = useState<number>(2700);
  const activeKelvin = controlledKelvin ?? internalKelvin;

  const modPct = Math.min(
    100,
    Math.round((moduleSolved / Math.max(1, recommendedModule.questionCount)) * 100),
  );

  const handleSelectKelvin = (nextK: number) => {
    const clamped = Math.max(KELVIN_MIN, Math.min(KELVIN_MAX, Math.round(nextK)));
    setInternalKelvin(clamped);
    onKelvinChange?.(clamped);
  };

  const spectrum = describeKelvinSpectrum(activeKelvin);

  return (
    <section aria-label="Светлая студия и текущая смена">
      {/* Unified Light Studio Editorial Hero — compact balanced rhythm */}
      <div className="grid grid-cols-1 items-center gap-6 py-2 sm:py-3 lg:grid-cols-12 lg:gap-10 lg:py-4">
        {/* Left Column: Display Typography, Current Module Strip, CTAs & Continuous Kelvin Slider */}
        <div className="order-2 space-y-5 text-left lg:order-1 lg:col-span-6">
          <BlurFade delay={0.02} duration={0.35} offset={8}>
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#E4E2DC] bg-white px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#565E6C] tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#111317]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: spectrum.dot }}
                />
                {String(recommendedModule.moduleNumber).padStart(2, '0')} · {recommendedCourse.shortTitle}
              </span>
              <span className="text-[#111317]/20">/</span>
              <span>
                Освоено {totalSolvedAllCourses} из {totalQuestionsAllCourses}
              </span>
            </div>
          </BlurFade>

          <BlurFade delay={0.06} duration={0.4} offset={10}>
            <div className="space-y-4">
              <h1
                className="font-display font-bold tracking-[-0.035em] leading-[1.02] text-[#111317]"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4.75rem)' }}
              >
                Инженерная студия светотехники
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[#565E6C] sm:text-lg">
                Микроуроки по фотометрии, оптике, колориметрии и моделям зрения с финальными
                инженерными кейсами Reigns для каждого из пяти курсов.
              </p>
            </div>
          </BlurFade>

          {/* Compact Current Module Resume Strip */}
          <BlurFade delay={0.1} duration={0.4} offset={10}>
            <div className="max-w-xl rounded-[18px] border border-[#E4E2DC] bg-white p-4 space-y-2.5 shadow-[0_1px_2px_rgba(17,19,23,0.04),0_8px_24px_-14px_rgba(17,19,23,0.09)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#111317]">
                  {recommendedModule.title}
                </span>
                <span className="font-mono text-xs font-semibold text-[#565E6C] tabular-nums">
                  {moduleSolved} / {recommendedModule.questionCount} ({modPct}%)
                </span>
              </div>
              <Progress
                value={modPct}
                showTicks={false}
                aria-label="Прогресс рекомендуемого модуля"
                className="h-2 rounded-full"
              />
            </div>
          </BlurFade>

          {/* Primary & Secondary CTAs */}
          <BlurFade delay={0.14} duration={0.4} offset={10}>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="primary"
                size="lg"
                disabled={busyPrimary}
                onClick={onContinueShift}
                className="h-12 rounded-[14px] px-6 text-sm"
              >
                {busyPrimary ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Play className="h-4 w-4 fill-current" strokeWidth={1.75} />
                )}
                <span>{moduleSolved > 0 ? 'Продолжить' : 'Начать урок'}</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Button>

              {mistakeCount > 0 ? (
                <Button
                  variant="secondary"
                  size="lg"
                  disabled={busySecondary}
                  onClick={onStartMistakes}
                  className="h-12 rounded-[14px] border-[#DC2626]/30 px-5 text-sm text-[#111317]"
                >
                  {busySecondary ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-[#DC2626]" strokeWidth={1.75} />
                  )}
                  <span>Ошибки ({mistakeCount})</span>
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={onOpenFormulaTrainer}
                  className="h-12 rounded-[14px] px-5 text-sm"
                >
                  <Calculator className="h-4 w-4 text-[#0284C7]" strokeWidth={1.75} />
                  <span>Тренажёр формул</span>
                </Button>
              )}

              {onOpenReigns && (
                <Button
                  variant="outline"
                  size="lg"
                  onClick={onOpenReigns}
                  className="h-12 rounded-[14px] px-5 text-sm"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#D97706]" strokeWidth={1.75} />
                  <span>5 боссов Reigns</span>
                </Button>
              )}
            </div>
          </BlurFade>

          {/* Continuous Kelvin Temperature Slider (1800K–7500K) + Quick Presets */}
          <BlurFade delay={0.18} duration={0.4} offset={10}>
            <div className="max-w-md space-y-3 rounded-[16px] border border-[#E4E2DC] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(17,19,23,0.04)]">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-[#7A8291]">
                <span>Цветовая температура</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#111317] tabular-nums">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: spectrum.dot }}
                  />
                  {activeKelvin}K ·{' '}
                  <span className="font-sans text-[11px] font-medium normal-case tracking-normal text-[#565E6C]">
                    {spectrum.label}
                  </span>
                </span>
              </div>

              <div className="space-y-1.5">
                <input
                  type="range"
                  min={KELVIN_MIN}
                  max={KELVIN_MAX}
                  step={KELVIN_STEP}
                  value={activeKelvin}
                  data-testid="kelvin-slider"
                  aria-label="Цветовая температура сферы в Кельвинах"
                  aria-valuetext={`${activeKelvin}K — ${spectrum.label}`}
                  onChange={(e) => handleSelectKelvin(Number(e.target.value))}
                  className="kelvin-range w-full"
                />
                <div className="flex items-center justify-between font-mono text-[10px] text-[#7A8291] tabular-nums">
                  <span>1800K</span>
                  <span>4000K</span>
                  <span>7500K</span>
                </div>
              </div>

              <div
                role="group"
                aria-label="Быстрые пресеты цветовой температуры"
                className="flex flex-wrap items-center gap-1.5 pt-0.5"
              >
                {KELVIN_PRESETS.map((preset) => {
                  const active = activeKelvin === preset.k;
                  return (
                    <button
                      key={preset.k}
                      type="button"
                      data-testid={`kelvin-preset-${preset.k}`}
                      aria-pressed={active}
                      onClick={() => handleSelectKelvin(preset.k)}
                      className={cn(
                        'relative inline-flex h-8 items-center gap-1.5 rounded-[9px] border px-2.5 font-mono text-[11px] cursor-pointer tabular-nums transition-colors',
                        active
                          ? 'border-[#111317]/20 bg-[#F0EEE9] text-[#111317] font-semibold'
                          : 'border-[#E4E2DC] bg-white text-[#565E6C] hover:border-[#111317]/20 hover:text-[#111317]',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-kelvin-pill"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-[8px] border border-[#111317]/[0.10] bg-[#F0EEE9]"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="relative z-10 h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: preset.dot }}
                      />
                      <span className="relative z-10">{preset.label}</span>
                      <span className="relative z-10 hidden font-sans text-[10px] font-normal text-[#7A8291] sm:inline">
                        {preset.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </BlurFade>
        </div>

        {/* Right Column: Balanced Optical Stage hosting WebGL Optical Lens Sphere */}
        <div className="order-1 relative flex flex-col items-center justify-center lg:order-2 lg:col-span-6">
          <div className="relative flex aspect-square w-full max-w-[320px] sm:max-w-[390px] lg:max-w-[460px] items-center justify-center">
            {/* Soft Reactive Kelvin Radial Ambient Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full transition-all duration-300"
              style={{ background: spectrum.halo }}
            />

            {/* Minimal Studio Optical Calibration Reticle */}
            <svg
              viewBox="0 0 400 400"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
              fill="none"
            >
              <circle
                cx="200"
                cy="200"
                r="172"
                stroke="rgba(17,19,23,0.06)"
                strokeWidth="1"
                strokeDasharray="3 6"
              />
              <circle cx="200" cy="200" r="144" stroke="rgba(17,19,23,0.05)" strokeWidth="1" />
              <path
                d="M200 18v12M200 370v12M18 200h12M370 200h12"
                stroke="rgba(17,19,23,0.14)"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
            </svg>

            {/* Smooth Optical Lens WebGL Sphere */}
            <KelvinLightSphere
              kelvin={activeKelvin}
              intensity={1.0}
              className="absolute inset-0"
            />
          </div>

          {/* Minimal Monospace Optical Readout */}
          <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-3 rounded-full border border-[#E4E2DC] bg-white/95 px-4 py-1.5 font-mono text-[11px] text-[#565E6C] tabular-nums shadow-[0_1px_2px_rgba(17,19,23,0.04)]">
            <span>
              CCT <strong className="font-semibold text-[#111317]">{activeKelvin}K</strong>
            </span>
            <span className="text-[#111317]/20">·</span>
            <span>
              CRI <strong className="font-semibold text-[#111317]">≥ 95</strong>
            </span>
            <span className="text-[#111317]/20">·</span>
            <span className="font-semibold text-[#0284C7]">E₀ = I / r²</span>
          </div>
        </div>
      </div>
    </section>
  );
}
