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

const LUMINOUS_FLUX_LM = 1200;

const KELVIN_PRESETS: Array<{
  k: KelvinPreset;
  label: string;
  role: string;
  dot: string;
  halo: string;
}> = [
  {
    k: 2700,
    label: '2700K',
    role: 'Тёплый',
    dot: '#F59E0B',
    halo: 'radial-gradient(circle, rgba(245,158,11,0.20) 0%, rgba(245,158,11,0.06) 44%, rgba(247,246,242,0) 72%)',
  },
  {
    k: 4000,
    label: '4000K',
    role: 'Нейтральный',
    dot: '#111317',
    halo: 'radial-gradient(circle, rgba(17,19,23,0.10) 0%, rgba(51,65,85,0.04) 44%, rgba(247,246,242,0) 72%)',
  },
  {
    k: 6500,
    label: '6500K',
    role: 'Дневной',
    dot: '#0284C7',
    halo: 'radial-gradient(circle, rgba(2,132,199,0.18) 0%, rgba(125,211,252,0.08) 44%, rgba(247,246,242,0) 72%)',
  },
];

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
  kelvin?: KelvinPreset;
  onKelvinChange?: (k: KelvinPreset) => void;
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
  const [internalKelvin, setInternalKelvin] = useState<KelvinPreset>(2700);
  const activeKelvin = controlledKelvin ?? internalKelvin;

  const modPct = Math.min(
    100,
    Math.round((moduleSolved / Math.max(1, recommendedModule.questionCount)) * 100),
  );

  const handleSelectKelvin = (nextK: KelvinPreset) => {
    setInternalKelvin(nextK);
    onKelvinChange?.(nextK);
  };

  const activePreset =
    KELVIN_PRESETS.find((p) => p.k === activeKelvin) ?? KELVIN_PRESETS[0];

  return (
    <section aria-label="Светлая студия и текущая смена">
      {/* Unified Light Studio Editorial Hero */}
      <div className="grid min-h-[76dvh] lg:min-h-[82dvh] grid-cols-1 items-center gap-8 py-2 sm:py-4 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Display Typography, Current Module Strip, CTAs & Kelvin Switcher */}
        <div className="order-2 space-y-6 text-left lg:order-1 lg:col-span-6">
          <BlurFade delay={0.02} duration={0.35} offset={8}>
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#E4E2DC] bg-white px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#565E6C] tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#111317]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: activePreset.dot }}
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

          {/* Interactive Kelvin Switcher 2700K · 4000K · 6500K with layoutId pill */}
          <BlurFade delay={0.18} duration={0.4} offset={10}>
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between max-w-md font-mono text-[11px] uppercase tracking-[0.12em] text-[#7A8291]">
                <span>Цветовая температура студии</span>
                <span className="font-semibold text-[#111317] tabular-nums">{activeKelvin}K</span>
              </div>
              <div
                role="group"
                aria-label="Выбор цветовой температуры сферы"
                className="inline-flex flex-wrap items-center gap-1 rounded-[14px] border border-[#E4E2DC] bg-[#F0EEE9] p-1"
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
                        'relative inline-flex h-9 items-center gap-2 rounded-[10px] px-3.5 font-mono text-xs cursor-pointer tabular-nums',
                        active
                          ? 'text-[#111317] font-semibold'
                          : 'text-[#565E6C] hover:text-[#111317]',
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-kelvin-pill"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-[10px] border border-[#111317]/[0.08] bg-white shadow-[0_1px_4px_rgba(17,19,23,0.08)]"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className="relative z-10 h-2 w-2 rounded-full"
                        style={{ backgroundColor: preset.dot }}
                      />
                      <span className="relative z-10">{preset.label}</span>
                      <span className="relative z-10 hidden font-sans text-[11px] font-normal text-[#7A8291] sm:inline">
                        {preset.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </BlurFade>
        </div>

        {/* Right Column: Spacious Optical Stage hosting WebGL Optical Lens Sphere */}
        <div className="order-1 relative flex flex-col items-center justify-center lg:order-2 lg:col-span-6">
          <div className="relative flex aspect-square w-full max-w-[440px] sm:max-w-[520px] lg:max-w-[600px] items-center justify-center">
            {/* Soft Reactive Kelvin Radial Ambient Halo */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full transition-all duration-500"
              style={{ background: activePreset.halo }}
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
