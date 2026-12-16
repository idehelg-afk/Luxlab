import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calculator,
  Loader2,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { motion, type PanInfo, useMotionValue, useTransform } from 'motion/react';
import { KelvinLightSphere } from '@/components/courses/KelvinLightSphere';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { Course, CourseModuleMeta } from '@/types/luxlab';

const BEAM_ANGLES = [
  { deg: 24, label: '24°' },
  { deg: 60, label: '60°' },
  { deg: 100, label: '100°' },
] as const;

const DISTANCES_M = [1.5, 2.0, 2.5, 3.0, 3.5, 4.0] as const;
const LUMINOUS_FLUX_LM = 1200;

const KELVIN_PRESETS = [
  { k: 2700, label: '2700K', role: 'Уют · Вольфрам', dot: '#FFB347' },
  { k: 4000, label: '4000K', role: 'Фокус · Нейтраль', dot: '#F5F7FA' },
  { k: 6500, label: '6500K', role: 'Дневной · Небо', dot: '#7DD3FC' },
] as const;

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
}: OpticalBenchHeroProps) {
  const [beamAngle, setBeamAngle] = useState<24 | 60 | 100>(60);
  const [distanceM, setDistanceM] = useState<number>(2.0);
  const [kelvin, setKelvin] = useState<number>(3800);
  const [demoChoice, setDemoChoice] = useState<DemoChoice>('none');

  const dragX = useMotionValue(0);
  const dragRotate = useTransform(dragX, [-110, 0, 110], [-4, 0, 4]);

  const metrics = computeOpticalBenchMetrics(beamAngle, distanceM);
  const modPct = Math.min(
    100,
    Math.round((moduleSolved / Math.max(1, recommendedModule.questionCount)) * 100),
  );

  // Subtly modulate sphere luminance intensity from optical bench illuminance
  const sphereIntensity = Math.min(
    1.18,
    Math.max(0.82, 0.78 + Math.log10(metrics.illuminanceLx + 10) * 0.12),
  );

  const handleSelectKelvin = (nextK: number) => {
    setKelvin(nextK);
    if (nextK <= 2900) {
      setDemoChoice('left');
    } else if (nextK >= 6000) {
      setDemoChoice('right');
    } else {
      setDemoChoice('none');
    }
  };

  const handleDemoDecision = (dir: 'left' | 'right') => {
    setDemoChoice(dir);
    setKelvin(dir === 'left' ? 2700 : 6500);
  };

  const handleMiniDrag = () => {
    const x = dragX.get();
    if (x <= -24) {
      setKelvin(2700);
    } else if (x >= 24) {
      setKelvin(6500);
    }
  };

  const handleMiniDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x <= -42 || info.velocity.x < -280) {
      handleDemoDecision('left');
    } else if (info.offset.x >= 42 || info.velocity.x > 280) {
      handleDemoDecision('right');
    } else {
      // Snap sphere temperature back to committed demo choice on incomplete drag
      setKelvin(demoChoice === 'left' ? 2700 : demoChoice === 'right' ? 6500 : 4000);
    }
  };

  // Compact KSS polar beam schematic geometry (viewBox 0 0 260 88)
  const sourceX = 130;
  const sourceY = 12;
  const planeY = 46 + ((distanceM - 1.5) / 2.5) * 28;
  const halfRad = ((beamAngle / 2) * Math.PI) / 180;
  const spread = Math.min(106, Math.tan(halfRad) * (planeY - sourceY) * 0.92);
  const leftX = sourceX - spread;
  const rightX = sourceX + spread;
  const beamStroke = kelvin <= 3100 ? '#FFB347' : kelvin >= 5600 ? '#7DD3FC' : '#F5F7FA';

  const demoInsight =
    demoChoice === 'left'
      ? '2700K · Тёплый спектр сохраняет уют кофейни и снижает меланопсиновую нагрузку вечером.'
      : demoChoice === 'right'
        ? '6500K · Холодный дневной свет держит тонус, но при E < 300 лк выглядит тускло по кривой Круитхофа.'
        : 'Свайпните карточку или выберите температуру — сфера Кельвинов перестроится в реальном времени.';

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
      aria-label="Оптический стенд и текущая смена"
      className="space-y-6 bg-[#0E1012]"
    >
      {/* Upper Cinema Stage: Typography Left + Wide-Open Unobstructed WebGL Sphere Right (Top on Mobile) */}
      <div className="relative overflow-hidden bg-[#0E1012] pt-[216px] pb-4 sm:pt-[244px] lg:flex lg:min-h-[456px] lg:items-center lg:py-10">
        {/* Pure WebGL Kelvin Sphere Backdrop */}
        <KelvinLightSphere kelvin={kelvin} intensity={sphereIntensity} />

        <div className="relative z-10 grid w-full grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
          {/* Left Column: Crisp Editorial Typography & Tactile Brilliant Controls */}
          <div className="space-y-6 text-left lg:col-span-6">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] tabular-nums">
            <span className="inline-flex items-center gap-2 font-semibold text-[#FFB347]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FFB347]" />
              {String(recommendedModule.moduleNumber).padStart(2, '0')} / {recommendedCourse.shortTitle}
            </span>
            <span className="text-white/25">·</span>
            <span className="text-[#B8C1CC]">
              ОСВОЕНО {totalSolvedAllCourses} / {totalQuestionsAllCourses}
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl font-bold leading-[1.06] tracking-[-0.03em] text-[#F5F7FA] sm:text-4xl lg:text-[46px]">
              {recommendedModule.title}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#B8C1CC] sm:text-[15px]">
              Интерактивные микроуроки по фотометрии, оптике и колориметрии с мгновенным разбором
              формул и инженерным симулятором.
            </p>
          </div>

          {/* Module Progress */}
          <div className="max-w-md space-y-2">
            <div className="flex items-center justify-between font-mono text-xs tabular-nums">
              <span className="uppercase tracking-[0.08em] text-[#B8C1CC]">Прогресс модуля</span>
              <span className="font-semibold text-[#F5F7FA]">
                {moduleSolved} из {recommendedModule.questionCount} ({modPct}%)
              </span>
            </div>
            <Progress
              value={modPct}
              showTicks={false}
              aria-label="Прогресс рекомендуемого модуля"
              className="h-2.5 rounded-full"
            />
          </div>

          {/* Tactile Brilliant 3D Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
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
              <span>{moduleSolved > 0 ? 'Продолжить урок' : 'Начать урок'}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Button>

            {mistakeCount > 0 ? (
              <Button
                variant="secondary"
                size="lg"
                disabled={busySecondary}
                onClick={onStartMistakes}
                className="h-12 rounded-[14px] border-[#E5534B]/45 px-5 text-sm text-[#F5F7FA]"
              >
                {busySecondary ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-[#E5534B]" strokeWidth={1.75} />
                )}
                <span>Разбор ошибок ({mistakeCount})</span>
              </Button>
            ) : onOpenReigns ? (
              <Button
                variant="secondary"
                size="lg"
                onClick={onOpenReigns}
                className="h-12 rounded-[14px] px-5 text-sm"
              >
                <SlidersHorizontal className="h-4 w-4 text-[#7DD3FC]" strokeWidth={1.75} />
                <span>Симулятор Reigns</span>
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="lg"
                onClick={onOpenFormulaTrainer}
                className="h-12 rounded-[14px] px-5 text-sm"
              >
                <Calculator className="h-4 w-4 text-[#7DD3FC]" strokeWidth={1.75} />
                <span>Тренажёр формул</span>
              </Button>
            )}
          </div>

          {/* Real Lighting Engineering Kelvin Scale Chips */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between max-w-md font-mono text-[10px] uppercase tracking-[0.12em] text-[#8490A0]">
              <span>Шкала цветовой температуры</span>
              <span className="text-[#F5F7FA] tabular-nums">{kelvin}K</span>
            </div>
            <div
              role="group"
              aria-label="Выбор цветовой температуры сферы"
              className="flex flex-wrap gap-2"
            >
              {KELVIN_PRESETS.map((preset) => {
                const active = Math.abs(kelvin - preset.k) < 350;
                return (
                  <button
                    key={preset.k}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSelectKelvin(preset.k)}
                    className={cn(
                      'inline-flex h-9 items-center gap-2 rounded-[10px] border px-3 font-mono text-xs cursor-pointer tabular-nums',
                      active
                        ? 'border-white/25 border-b-[3px] border-b-[#07080A] bg-[#1B1F26] text-[#F5F7FA] font-semibold'
                        : 'border-white/[0.08] bg-[#14171B] text-[#B8C1CC] hover:border-white/[0.16] hover:text-[#F5F7FA]',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: preset.dot }}
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

          {/* Right Column: Open Unobstructed Stage for WebGL KelvinLightSphere */}
          <div className="hidden lg:flex lg:col-span-6 lg:min-h-[376px] lg:flex-col lg:items-end lg:justify-end">
            <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8490A0] tabular-nums">
              ФОТОМЕТРИЧЕСКАЯ СФЕРА · <span className="text-[#F5F7FA]">{kelvin}K</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Lab Strip Below Sphere: Single Matte Surface Panel (Zero Nested Cards) */}
      <div className="brilliant-card rounded-[20px] p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-0">
          {/* Left Half: Interactive Reigns Kelvin Sandbox */}
          <div
            data-testid="hero-reigns-demo"
            className="flex flex-col justify-between space-y-4 text-left lg:col-span-6 lg:pr-6"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FFB347]">
                ЖИВАЯ ДИЛЕММА · КЕЛЬВИНЫ
              </span>
              <span className="font-mono text-[11px] font-semibold text-[#7DD3FC] tabular-nums">
                CCT = {kelvin}K
              </span>
            </div>

            <motion.div
              style={{ x: dragX, rotate: dragRotate }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.45}
              onDrag={handleMiniDrag}
              onDragEnd={handleMiniDragEnd}
              className="cursor-grab active:cursor-grabbing select-none touch-pan-y py-1"
            >
              <p className="font-display text-base sm:text-lg font-semibold leading-snug text-[#F5F7FA]">
                Вечерний зал кофейни: оставить тёплые лампы 2700K или перевести на 6500K для
                работы с ноутбуками?
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#B8C1CC]">{demoInsight}</p>
            </motion.div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="hero-demo-choice-left"
                aria-pressed={demoChoice === 'left'}
                onClick={() => handleDemoDecision('left')}
                className={cn(
                  'flex min-h-11 items-center justify-start gap-2 rounded-[12px] border px-3.5 py-2 text-left text-xs font-semibold cursor-pointer active:translate-y-[2px]',
                  demoChoice === 'left'
                    ? 'border-[#FFB347] border-b-[3px] border-b-[#A86A14] bg-[#FFB347] text-[#0E1012]'
                    : 'border-white/[0.12] border-b-[3px] border-b-[#07080A] bg-[#1B1F26] text-[#F5F7FA] hover:border-[#FFB347]/60',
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
                  'flex min-h-11 items-center justify-end gap-2 rounded-[12px] border px-3.5 py-2 text-right text-xs font-semibold cursor-pointer active:translate-y-[2px]',
                  demoChoice === 'right'
                    ? 'border-[#7DD3FC] border-b-[3px] border-b-[#2B7FA8] bg-[#7DD3FC] text-[#0E1012]'
                    : 'border-white/[0.12] border-b-[3px] border-b-[#07080A] bg-[#1B1F26] text-[#F5F7FA] hover:border-[#7DD3FC]/60',
                )}
              >
                <span className="truncate font-mono tabular-nums">6500K · Тонус</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Right Half: Compact Photometric Bench E₀ = I / r² (Hairline Separated) */}
          <div className="border-t border-white/[0.08] pt-5 space-y-3.5 text-left lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em]">
              <span className="text-[#B8C1CC]">ФОТОМЕТРИЧЕСКИЙ СТЕНД · Φ = 1200 лм</span>
              <span className="font-semibold text-[#7DD3FC] tabular-nums">E₀ = I / r²</span>
            </div>

            {/* Minimal Engineering Beam Diagram */}
            <svg
              viewBox="0 0 260 88"
              className="block h-[84px] w-full"
              role="img"
              aria-label={`Оптический стенд: угол КСС ${beamAngle} градусов, дистанция ${distanceM.toFixed(1)} м, освещённость ${metrics.illuminanceLx} люкс`}
            >
              <line
                x1="12"
                y1={planeY}
                x2="248"
                y2={planeY}
                stroke="rgba(255,255,255,0.16)"
                strokeWidth="1"
              />
              <polygon
                points={`${sourceX},${sourceY} ${leftX},${planeY} ${rightX},${planeY}`}
                fill={beamStroke}
                fillOpacity="0.12"
              />
              <line
                x1={sourceX}
                y1={sourceY}
                x2={leftX}
                y2={planeY}
                stroke={beamStroke}
                strokeOpacity="0.82"
                strokeWidth="1.25"
              />
              <line
                x1={sourceX}
                y1={sourceY}
                x2={rightX}
                y2={planeY}
                stroke={beamStroke}
                strokeOpacity="0.82"
                strokeWidth="1.25"
              />
              <line
                x1={sourceX}
                y1={sourceY}
                x2={sourceX}
                y2={planeY}
                stroke="#F5F7FA"
                strokeOpacity="0.35"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <rect x="116" y="4" width="28" height="8" rx="3" fill="#1B1F26" stroke="#B8C1CC" strokeWidth="1" />
              <circle cx={sourceX} cy={planeY} r="3" fill="#2FD08F" />
              <text
                x="12"
                y={planeY - 6}
                fill="#B8C1CC"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                r = {distanceM.toFixed(1)} м
              </text>
              <text
                x="248"
                y={planeY - 6}
                textAnchor="end"
                fill={beamStroke}
                fontSize="10"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                α = {beamAngle}°
              </text>
            </svg>

            {/* Hairline-Separated Live Photometric Readouts (Zero Nested Card Boxes) */}
            <div className="grid grid-cols-3 divide-x divide-white/[0.08] border-y border-white/[0.08] py-2.5 font-mono tabular-nums">
              <div className="pr-2.5">
                <div className="truncate text-[10px] uppercase tracking-[0.06em] text-[#8490A0]">
                  Сила света I
                </div>
                <div
                  data-testid="bench-intensity"
                  className="mt-0.5 truncate text-sm font-bold text-[#F5F7FA]"
                >
                  {metrics.intensityCd} кд
                </div>
              </div>

              <div className="px-2.5">
                <div className="truncate text-[10px] uppercase tracking-[0.06em] text-[#FFB347]">
                  Освещённость E₀
                </div>
                <div
                  data-testid="bench-illuminance"
                  className="mt-0.5 truncate text-sm font-bold text-[#FFB347]"
                >
                  {metrics.illuminanceLx} лк
                </div>
              </div>

              <div className="pl-2.5">
                <div className="truncate text-[10px] uppercase tracking-[0.06em] text-[#8490A0]">
                  Пятно D
                </div>
                <div
                  data-testid="bench-diameter"
                  className="mt-0.5 truncate text-sm font-bold text-[#7DD3FC]"
                >
                  {metrics.spotDiameterM.toFixed(2)} м
                </div>
              </div>
            </div>

            {/* Compact Angle & Distance Controls */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#8490A0]">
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
                          'h-8 rounded-[8px] border font-mono text-xs font-semibold tabular-nums cursor-pointer',
                          active
                            ? 'border-transparent border-b-2 border-b-[#A86A14] bg-[#FFB347] text-[#0E1012]'
                            : 'border-white/[0.10] bg-[#1B1F26] text-[#B8C1CC] hover:text-[#F5F7FA]',
                        )}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#8490A0] tabular-nums">
                  <span>Дистанция r</span>
                  <span className="text-[#F5F7FA]">{distanceM.toFixed(1)} м</span>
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
                          'h-8 rounded-[7px] border font-mono text-[11px] font-semibold tabular-nums cursor-pointer',
                          active
                            ? 'border-transparent border-b-2 border-b-[#2B7FA8] bg-[#7DD3FC] text-[#0E1012]'
                            : 'border-white/[0.10] bg-[#1B1F26] text-[#B8C1CC] hover:text-[#F5F7FA]',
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
      </div>
    </motion.section>
  );
}
