import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Loader2,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import {
  motion,
  type PanInfo,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import { KelvinLightSphere } from '@/components/courses/KelvinLightSphere';
import { BlurFade } from '@/components/ui/blur-fade';
import { Button } from '@/components/ui/button';
import { NumberTicker } from '@/components/ui/number-ticker';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { Course, CourseModuleMeta } from '@/types/luxlab';

export type KelvinPreset = 2700 | 4000 | 6500;

const BEAM_ANGLES = [
  { deg: 24, label: '24°' },
  { deg: 60, label: '60°' },
  { deg: 100, label: '100°' },
] as const;

const DISTANCES_M = [1.5, 2.0, 2.5, 3.0, 3.5, 4.0] as const;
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

type DemoChoice = 'none' | 'left' | 'right';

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
  const [beamAngle, setBeamAngle] = useState<24 | 60 | 100>(60);
  const [distanceM, setDistanceM] = useState<number>(2.0);
  const [internalKelvin, setInternalKelvin] = useState<KelvinPreset>(2700);
  const [demoChoice, setDemoChoice] = useState<DemoChoice>('none');

  const activeKelvin = controlledKelvin ?? internalKelvin;
  const prefersReducedMotion = useReducedMotion();
  const isTest = import.meta.env.MODE === 'test';

  const labRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress: labScrollProgress } = useScroll({
    target: labRef,
    offset: ['start end', 'start 0.55'],
  });
  const labScale = useTransform(labScrollProgress, [0, 1], [0.96, 1]);

  const dragX = useMotionValue(0);
  const dragRotate = useTransform(dragX, [-110, 0, 110], [-4, 0, 4]);

  const metrics = computeOpticalBenchMetrics(beamAngle, distanceM);
  const modPct = Math.min(
    100,
    Math.round((moduleSolved / Math.max(1, recommendedModule.questionCount)) * 100),
  );

  const sphereIntensity = Math.min(
    1.18,
    Math.max(0.86, 0.84 + Math.log10(metrics.illuminanceLx + 10) * 0.10),
  );

  const commitKelvin = (nextK: KelvinPreset) => {
    setInternalKelvin(nextK);
    onKelvinChange?.(nextK);
  };

  const handleSelectKelvin = (nextK: KelvinPreset) => {
    commitKelvin(nextK);
    if (nextK === 2700) {
      setDemoChoice('left');
    } else if (nextK === 6500) {
      setDemoChoice('right');
    } else {
      setDemoChoice('none');
    }
  };

  const handleDemoDecision = (dir: 'left' | 'right') => {
    setDemoChoice(dir);
    commitKelvin(dir === 'left' ? 2700 : 6500);
  };

  const handleMiniDrag = () => {
    const x = dragX.get();
    if (x <= -24) {
      commitKelvin(2700);
    } else if (x >= 24) {
      commitKelvin(6500);
    }
  };

  const handleMiniDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x <= -42 || info.velocity.x < -280) {
      handleDemoDecision('left');
    } else if (info.offset.x >= 42 || info.velocity.x > 280) {
      handleDemoDecision('right');
    } else {
      commitKelvin(demoChoice === 'left' ? 2700 : demoChoice === 'right' ? 6500 : 4000);
    }
  };

  const activePreset =
    KELVIN_PRESETS.find((p) => p.k === activeKelvin) ?? KELVIN_PRESETS[0];

  // Large interactive Photometric Bench SVG geometry (viewBox 0 0 380 168)
  const sourceX = 190;
  const sourceY = 20;
  const planeY = 86 + ((distanceM - 1.5) / 2.5) * 52;
  const halfRad = ((beamAngle / 2) * Math.PI) / 180;
  const spread = Math.min(156, Math.tan(halfRad) * (planeY - sourceY) * 0.94);
  const leftX = sourceX - spread;
  const rightX = sourceX + spread;
  const beamColor =
    activeKelvin === 2700 ? '#F59E0B' : activeKelvin === 6500 ? '#7DD3FC' : '#F3F5F8';
  const poolOpacity = Math.min(0.62, Math.max(0.18, Math.log10(metrics.illuminanceLx + 10) * 0.18));

  const demoInsight =
    demoChoice === 'left'
      ? '2700K сохраняет вечерний комфорт по кривой Круитхофа и снижает меланопсиновую нагрузку на зрение гостей.'
      : demoChoice === 'right'
        ? '6500K повышает концентрацию днём, но при освещённости ниже 300 лк выглядит холодным и утомляет.'
        : 'Свайпните верхнюю карточку или выберите спектр — оптическая сфера и фотометрический стенд обновятся мгновенно.';

  return (
    <section aria-label="Оптический стенд и текущая смена" className="space-y-10 lg:space-y-14">
      {/* PART A — Light Studio Editorial Hero (min-h-[82dvh] lg:min-h-[85dvh], fluid 2-col) */}
      <div className="grid min-h-[78dvh] lg:min-h-[84dvh] grid-cols-1 items-center gap-8 py-2 sm:py-4 lg:grid-cols-12 lg:gap-12">
        {/* Left Column: Display Typography, Current Module Strip, CTAs & Kelvin Switcher */}
        <div className="order-2 space-y-6 text-left lg:order-1 lg:col-span-6">
          <BlurFade delay={0.02} duration={0.35} offset={8}>
            <div className="inline-flex flex-wrap items-center gap-2.5 rounded-full border border-[#111317]/[0.08] bg-white px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[#5A6270] tabular-nums">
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
              <p className="max-w-xl text-base leading-relaxed text-[#5A6270] sm:text-lg">
                Микроуроки по фотометрии, оптике и колориметрии с живым оптическим стендом и
                симулятором проектных решений.
              </p>
            </div>
          </BlurFade>

          {/* Compact Current Module Resume Strip */}
          <BlurFade delay={0.1} duration={0.4} offset={10}>
            <div className="max-w-xl rounded-[18px] border border-[#111317]/[0.08] bg-white p-4 space-y-2.5 shadow-[0_1px_2px_rgba(17,19,23,0.04),0_8px_24px_-14px_rgba(17,19,23,0.09)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#111317]">
                  {recommendedModule.title}
                </span>
                <span className="font-mono text-xs font-semibold text-[#5A6270] tabular-nums">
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
            </div>
          </BlurFade>

          {/* Interactive Kelvin Switcher 2700K · 4000K · 6500K with layoutId pill */}
          <BlurFade delay={0.18} duration={0.4} offset={10}>
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between max-w-md font-mono text-[11px] uppercase tracking-[0.12em] text-[#8B93A1]">
                <span>Цветовая температура студии</span>
                <span className="font-semibold text-[#111317] tabular-nums">{activeKelvin}K</span>
              </div>
              <div
                role="group"
                aria-label="Выбор цветовой температуры сферы"
                className="inline-flex flex-wrap items-center gap-1 rounded-[14px] border border-[#111317]/[0.08] bg-[#EFECE4] p-1"
              >
                {KELVIN_PRESETS.map((preset) => {
                  const active = activeKelvin === preset.k;
                  return (
                    <button
                      key={preset.k}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectKelvin(preset.k)}
                      className={cn(
                        'relative inline-flex h-9 items-center gap-2 rounded-[10px] px-3.5 font-mono text-xs cursor-pointer tabular-nums',
                        active
                          ? 'text-[#111317] font-semibold'
                          : 'text-[#5A6270] hover:text-[#111317]',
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
                      <span className="relative z-10 hidden font-sans text-[11px] font-normal text-[#8B93A1] sm:inline">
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

            {/* Redesigned Optical Lens WebGL Sphere */}
            <KelvinLightSphere
              kelvin={activeKelvin}
              intensity={sphereIntensity}
              className="absolute inset-0"
            />
          </div>

          {/* Minimal Monospace Optical Readout */}
          <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-3 rounded-full border border-[#111317]/[0.08] bg-white/90 px-4 py-1.5 font-mono text-[11px] text-[#5A6270] tabular-nums shadow-[0_1px_2px_rgba(17,19,23,0.04)]">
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

      {/* PART B — Dark Optical Laboratory (#0F1115, rounded-[28px], scroll scale 0.96 -> 1) */}
      <motion.div
        ref={labRef}
        style={prefersReducedMotion || isTest ? undefined : { scale: labScale }}
        className="lab-surface rounded-[28px] border border-white/[0.08] p-5 sm:p-8 lg:p-10 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)] origin-top"
      >
        {/* Lab Section Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/[0.08] pb-6 text-left">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#7DD3FC]">
              ОПТИЧЕСКАЯ ЛАБОРАТОРИЯ
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#F3F5F8]">
              Живой стенд и симулятор Кельвинов
            </h2>
          </div>

          <div className="inline-flex items-center gap-3 rounded-full border border-white/[0.10] bg-[#161920] px-4 py-1.5 font-mono text-xs text-[#A9B2C0] tabular-nums">
            <span>Φ = {LUMINOUS_FLUX_LM} лм</span>
            <span className="text-white/20">·</span>
            <span style={{ color: beamColor }} className="font-semibold">
              CCT = {activeKelvin}K
            </span>
          </div>
        </div>

        {/* 50/50 Desktop 2-Column Optical Lab Scene */}
        <div className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10">
          {/* Left Half: Live Interactive 3-Card Stacked Reigns Preview */}
          <div
            data-testid="hero-reigns-demo"
            className="flex flex-col justify-between space-y-5 text-left lg:col-span-6"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F59E0B]">
                ПРЕВЬЮ СИМУЛЯТОРА REIGNS
              </span>
              {onOpenReigns && (
                <button
                  type="button"
                  onClick={onOpenReigns}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap font-mono text-[11px] uppercase tracking-[0.08em] text-[#7DD3FC] hover:text-[#F3F5F8] cursor-pointer"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Все сценарии</span>
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>

            {/* 3-Card Visual Stack */}
            <div className="relative pt-4 pb-2">
              {/* Back Card 3 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-8 top-0 h-24 rounded-[20px] border border-white/[0.06] bg-[#161920]/70"
              />
              {/* Back Card 2 */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-2 h-24 rounded-[20px] border border-white/[0.08] bg-[#161920]"
              />

              {/* Interactive Top Dilemma Card */}
              <motion.div
                style={{ x: dragX, rotate: dragRotate }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.42}
                onDrag={handleMiniDrag}
                onDragEnd={handleMiniDragEnd}
                className="relative z-10 rounded-[22px] border border-white/[0.12] bg-[#1D222B] p-5 sm:p-6 cursor-grab active:cursor-grabbing select-none touch-pan-y"
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#A9B2C0]">
                  <span>АРХИТЕКТОР ИНТЕРЬЕРА · КАРТА 01 / 03</span>
                  <span className="rounded-md border border-white/[0.10] bg-[#161920] px-2 py-0.5 text-[#F3F5F8] tabular-nums">
                    {activeKelvin}K
                  </span>
                </div>

                <p className="mt-3.5 font-display text-lg sm:text-xl font-semibold leading-snug text-[#F3F5F8]">
                  Вечерний зал кофейни: оставить тёплые лампы 2700K или перевести на 6500K для
                  работы с ноутбуками?
                </p>

                <p className="mt-3 text-sm leading-relaxed text-[#A9B2C0]">{demoInsight}</p>

                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    data-testid="hero-demo-choice-left"
                    aria-pressed={demoChoice === 'left'}
                    onClick={() => handleDemoDecision('left')}
                    className={cn(
                      'flex min-h-11 items-center justify-between gap-2 rounded-[12px] border px-4 py-2.5 text-left text-xs font-semibold cursor-pointer active:translate-y-[1px]',
                      demoChoice === 'left'
                        ? 'border-[#F59E0B] border-b-[3px] border-b-[#B45309] bg-[#F59E0B] text-[#111317]'
                        : 'border-white/[0.12] bg-[#161920] text-[#F3F5F8] hover:border-[#F59E0B]/60',
                    )}
                  >
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                    <span className="truncate font-mono tabular-nums">2700K · Уют</span>
                  </button>

                  <button
                    type="button"
                    data-testid="hero-demo-choice-right"
                    aria-pressed={demoChoice === 'right'}
                    onClick={() => handleDemoDecision('right')}
                    className={cn(
                      'flex min-h-11 items-center justify-between gap-2 rounded-[12px] border px-4 py-2.5 text-right text-xs font-semibold cursor-pointer active:translate-y-[1px]',
                      demoChoice === 'right'
                        ? 'border-[#7DD3FC] border-b-[3px] border-b-[#0284C7] bg-[#7DD3FC] text-[#111317]'
                        : 'border-white/[0.12] bg-[#161920] text-[#F3F5F8] hover:border-[#7DD3FC]/60',
                    )}
                  >
                    <span className="truncate font-mono tabular-nums">6500K · Тонус</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  </button>
                </div>
              </motion.div>
            </div>

            {onOpenReigns && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenReigns}
                  className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-[12px] border border-white/[0.14] bg-[#161920] px-5 text-sm font-medium text-[#F3F5F8] hover:border-[#F59E0B]/55 hover:text-[#F59E0B] cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#F59E0B]" strokeWidth={1.75} />
                  <span>Открыть полный симулятор Reigns</span>
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>

          {/* Right Half: Large Interactive Photometric Bench E₀ = I / r² */}
          <div className="lab-card rounded-[22px] p-5 sm:p-6 space-y-5 text-left lg:col-span-6">
            <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.12em]">
              <span className="text-[#A9B2C0]">ФОТОМЕТРИЧЕСКИЙ СТЕНД</span>
              <span className="font-semibold text-[#7DD3FC] tabular-nums">E₀ = I / r²</span>
            </div>

            {/* Animated SVG Light Cone + Floor Illuminance Pool */}
            <div className="rounded-[16px] border border-white/[0.06] bg-[#0F1115] p-3">
              <svg
                viewBox="0 0 380 168"
                className="block h-[156px] w-full"
                role="img"
                aria-label={`Оптический стенд: угол КСС ${beamAngle} градусов, дистанция ${distanceM.toFixed(1)} м, освещённость ${metrics.illuminanceLx} люкс`}
              >
                <defs>
                  <linearGradient id="benchConeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={beamColor} stopOpacity="0.46" />
                    <stop offset="100%" stopColor={beamColor} stopOpacity="0.06" />
                  </linearGradient>
                  <radialGradient id="benchFloorPool" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={beamColor} stopOpacity={poolOpacity} />
                    <stop offset="65%" stopColor={beamColor} stopOpacity={poolOpacity * 0.35} />
                    <stop offset="100%" stopColor={beamColor} stopOpacity="0" />
                  </radialGradient>
                </defs>

                {/* Subtle reference height grid */}
                <line
                  x1="20"
                  y1={planeY}
                  x2="360"
                  y2={planeY}
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth="1"
                />

                {/* Illuminated Floor Light Pool */}
                <ellipse
                  cx={sourceX}
                  cy={planeY + 4}
                  rx={Math.max(24, spread * 1.06)}
                  ry={Math.max(7, Math.min(18, spread * 0.14))}
                  fill="url(#benchFloorPool)"
                />

                {/* Volumetric Light Cone */}
                <polygon
                  points={`${sourceX},${sourceY} ${leftX},${planeY} ${rightX},${planeY}`}
                  fill="url(#benchConeGrad)"
                />
                <line
                  x1={sourceX}
                  y1={sourceY}
                  x2={leftX}
                  y2={planeY}
                  stroke={beamColor}
                  strokeOpacity="0.82"
                  strokeWidth="1.4"
                />
                <line
                  x1={sourceX}
                  y1={sourceY}
                  x2={rightX}
                  y2={planeY}
                  stroke={beamColor}
                  strokeOpacity="0.82"
                  strokeWidth="1.4"
                />
                <line
                  x1={sourceX}
                  y1={sourceY}
                  x2={sourceX}
                  y2={planeY}
                  stroke="#F3F5F8"
                  strokeOpacity="0.32"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />

                {/* Ceiling Luminaire Fixture */}
                <rect
                  x="168"
                  y="7"
                  width="44"
                  height="13"
                  rx="4"
                  fill="#1D222B"
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="1.2"
                />
                <rect x="178" y="18" width="24" height="3.5" rx="1.5" fill={beamColor} />

                {/* Measurement Sensor Point */}
                <circle cx={sourceX} cy={planeY} r="3.5" fill="#4ADE80" />

                {/* Telemetry Callouts */}
                <text
                  x="22"
                  y={planeY - 8}
                  fill="#A9B2C0"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  r = {distanceM.toFixed(1)} м
                </text>
                <text
                  x="358"
                  y={planeY - 8}
                  textAnchor="end"
                  fill={beamColor}
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  α = {beamAngle}°
                </text>
                <text
                  x={sourceX}
                  y={Math.min(162, planeY + 22)}
                  textAnchor="middle"
                  fill="#788294"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  D = {metrics.spotDiameterM.toFixed(2)} м
                </text>
              </svg>
            </div>

            {/* Live Photometric Readouts with NumberTicker */}
            <div className="grid grid-cols-3 divide-x divide-white/[0.08] border-y border-white/[0.08] py-3 font-mono tabular-nums">
              <div className="pr-3">
                <div className="truncate text-[10px] uppercase tracking-[0.08em] text-[#788294]">
                  Сила света I
                </div>
                <div
                  data-testid="bench-intensity"
                  className="mt-1 truncate text-base sm:text-lg font-bold text-[#F3F5F8]"
                >
                  <NumberTicker value={metrics.intensityCd} /> кд
                </div>
              </div>

              <div className="px-3">
                <div className="truncate text-[10px] uppercase tracking-[0.08em] text-[#F59E0B]">
                  Освещённость E₀
                </div>
                <div
                  data-testid="bench-illuminance"
                  className="mt-1 truncate text-base sm:text-lg font-bold text-[#F59E0B]"
                >
                  <NumberTicker value={metrics.illuminanceLx} /> лк
                </div>
              </div>

              <div className="pl-3">
                <div className="truncate text-[10px] uppercase tracking-[0.08em] text-[#788294]">
                  Пятно D
                </div>
                <div
                  data-testid="bench-diameter"
                  className="mt-1 truncate text-base sm:text-lg font-bold text-[#7DD3FC]"
                >
                  <NumberTicker value={metrics.spotDiameterM} decimalPlaces={2} /> м
                </div>
              </div>
            </div>

            {/* Beam Angle & Distance Controls */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#788294]">
                  Угол КСС
                </div>
                <div role="group" aria-label="Угол КСС" className="grid grid-cols-3 gap-1.5">
                  {BEAM_ANGLES.map(({ deg, label }) => {
                    const active = beamAngle === deg;
                    return (
                      <button
                        key={deg}
                        type="button"
                        data-testid={`beam-angle-${deg}`}
                        aria-pressed={active}
                        onClick={() => setBeamAngle(deg)}
                        className={cn(
                          'h-9 rounded-[10px] border font-mono text-xs font-semibold tabular-nums cursor-pointer',
                          active
                            ? 'border-transparent border-b-2 border-b-[#B45309] bg-[#F59E0B] text-[#111317]'
                            : 'border-white/[0.10] bg-[#1D222B] text-[#A9B2C0] hover:border-white/[0.20] hover:text-[#F3F5F8]',
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.1em] text-[#788294] tabular-nums">
                  <span>Дистанция r</span>
                  <span className="text-[#F3F5F8]">{distanceM.toFixed(1)} м</span>
                </div>
                <div role="group" aria-label="Дистанция подвеса" className="grid grid-cols-6 gap-1">
                  {DISTANCES_M.map((d) => {
                    const active = distanceM === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        data-testid={`beam-dist-${d}`}
                        aria-pressed={active}
                        onClick={() => setDistanceM(d)}
                        className={cn(
                          'h-9 rounded-[8px] border font-mono text-[11px] font-semibold tabular-nums cursor-pointer',
                          active
                            ? 'border-transparent border-b-2 border-b-[#0284C7] bg-[#7DD3FC] text-[#111317]'
                            : 'border-white/[0.10] bg-[#1D222B] text-[#A9B2C0] hover:border-white/[0.20] hover:text-[#F3F5F8]',
                        )}
                      >
                        {d.toFixed(1)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
