import { type PointerEvent, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Loader2,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { Course, CourseModuleMeta } from '@/types/luxlab';

const BEAM_ANGLES = [
  { deg: 24, label: '24°', desc: 'Узкий' },
  { deg: 60, label: '60°', desc: 'Средний' },
  { deg: 100, label: '100°', desc: 'Широкий' },
] as const;

const DISTANCES_M = [1.5, 2.0, 2.5, 3.0, 3.5, 4.0] as const;
const LUMINOUS_FLUX_LM = 1200;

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
  const [tiltDeg, setTiltDeg] = useState<number>(0);

  const metrics = computeOpticalBenchMetrics(beamAngle, distanceM);
  const modPct = Math.min(
    100,
    Math.round((moduleSolved / Math.max(1, recommendedModule.questionCount)) * 100),
  );

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    setTiltDeg(Math.max(-9, Math.min(9, Number((normX * 18).toFixed(2)))));
  };

  // Light-art installation geometry (viewBox 0 0 420 236)
  const sourceX = 210;
  const sourceY = 28;
  const planeY = 132 + ((distanceM - 1.5) / 2.5) * 68;
  const beamHeight = planeY - sourceY;
  const halfAngleRad = ((beamAngle / 2) * Math.PI) / 180;
  const tiltRad = (tiltDeg * Math.PI) / 180;
  const axisBottomX = sourceX + Math.tan(tiltRad) * beamHeight;
  const visualSpread = Math.min(178, Math.tan(halfAngleRad) * beamHeight * 0.94);
  const leftX = Math.max(18, axisBottomX - visualSpread);
  const rightX = Math.min(402, axisBottomX + visualSpread);
  const innerLeftX = sourceX + (leftX - sourceX) * 0.52;
  const innerRightX = sourceX + (rightX - sourceX) * 0.52;

  // Dynamic luminance intensity factor for vivid visual feedback
  const glowFactor = Math.min(1, Math.max(0.28, Math.log10(metrics.illuminanceLx + 10) / 3.4));
  const beamColor = beamAngle === 24 ? '#22D3EE' : beamAngle === 60 ? '#F5A623' : '#FFB84D';
  const beamCoreColor = beamAngle === 24 ? '#E0FAFF' : '#FFF7E6';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
      aria-label="Оптический стенд и текущая смена"
      className="relative overflow-hidden rounded-[22px] border border-white/10 bg-[#111620]/75 p-5 sm:p-7 lg:p-9"
    >
      {/* Ambient gallery light halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -right-24 h-72 w-72 rounded-full opacity-25 blur-3xl"
        style={{
          background:
            beamAngle === 24
              ? 'radial-gradient(circle, #22D3EE 0%, transparent 70%)'
              : 'radial-gradient(circle, #F5A623 0%, transparent 70%)',
        }}
      />

      <div className="relative z-10 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center lg:gap-10">
        {/* Left Zone: Awakening Bangkok Editorial Typography */}
        <div className="space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] tabular-nums">
            <span className="inline-flex items-center gap-2 text-[var(--accent-primary)] font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] shadow-[0_0_8px_#F5A623]" />
              {String(recommendedModule.moduleNumber).padStart(2, '0')} / {recommendedCourse.shortTitle}
            </span>
            <span className="text-white/25">·</span>
            <span className="text-[var(--text-secondary)]">
              ОСВОЕНО {totalSolvedAllCourses} / {totalQuestionsAllCourses}
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-[var(--font-display)] text-3xl font-bold leading-[1.08] tracking-[-0.03em] text-[#F8FAFC] sm:text-4xl lg:text-[44px]">
              {recommendedModule.title}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[#C8D1DF] sm:text-[15px]">
              Микроурок на 5–8 задач с мгновенным разбором формул, комбо-множителем и привязкой к
              слайдам светотехники.
            </p>
          </div>

          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between font-mono text-xs tabular-nums">
              <span className="uppercase tracking-[0.08em] text-[#C8D1DF]">Прогресс модуля</span>
              <span className="font-semibold text-[#F8FAFC]">
                {moduleSolved} из {recommendedModule.questionCount} ({modPct}%)
              </span>
            </div>
            <Progress value={modPct} showTicks={false} aria-label="Прогресс рекомендуемого модуля" className="h-2.5 rounded-full" />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Button
              variant="primary"
              size="lg"
              disabled={busyPrimary}
              onClick={onContinueShift}
              className="h-12 rounded-full px-6 text-sm font-semibold shadow-[0_8px_28px_-6px_rgba(245,166,35,0.55)]"
            >
              {busyPrimary ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4 fill-current" strokeWidth={2} />
              )}
              <span>{moduleSolved > 0 ? 'Продолжить урок' : 'Начать урок'}</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </Button>

            {mistakeCount > 0 ? (
              <Button
                variant="outline"
                size="lg"
                disabled={busySecondary}
                onClick={onStartMistakes}
                className="h-12 rounded-full border-[var(--accent-coral)]/45 bg-[var(--accent-coral-soft)] px-5 text-sm text-[#F8FAFC] hover:border-[var(--accent-coral)]"
              >
                {busySecondary ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-[var(--accent-coral)]" strokeWidth={2} />
                )}
                <span>Разбор ошибок ({mistakeCount})</span>
              </Button>
            ) : onOpenReigns ? (
              <Button
                variant="outline"
                size="lg"
                onClick={onOpenReigns}
                className="h-12 rounded-full border-white/15 bg-white/[0.03] px-5 text-sm text-[#F8FAFC] hover:border-[var(--accent-cyan)]/60 hover:bg-[var(--accent-cyan-soft)]"
              >
                <SlidersHorizontal className="h-4 w-4 text-[var(--accent-cyan)]" strokeWidth={1.85} />
                <span>Симулятор Reigns</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="lg"
                onClick={onOpenFormulaTrainer}
                className="h-12 rounded-full border-white/15 bg-white/[0.03] px-5 text-sm text-[#F8FAFC] hover:border-[var(--accent-cyan)]/60"
              >
                <Calculator className="h-4 w-4 text-[var(--accent-cyan)]" strokeWidth={1.85} />
                <span>Тренажёр формул</span>
              </Button>
            )}
          </div>
        </div>

        {/* Right Zone: Light-Art Photometric Installation (The Void / Optical Bench) */}
        <div className="light-art-frame rounded-[18px] p-3.5 sm:p-4 space-y-3 lg:col-span-6">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#C8D1DF]">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: beamColor,
                  boxShadow: `0 0 10px ${beamColor}`,
                }}
              />
              <span>Фотометрическая инсталляция · Φ = 1200 лм</span>
            </div>
            <span className="font-mono text-[11px] font-medium text-[var(--accent-cyan)] tabular-nums">
              E₀ = I / r²
            </span>
          </div>

          {/* Interactive Light-Art SVG Stage */}
          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setTiltDeg(0)}
            className="relative overflow-hidden rounded-[14px] border border-white/10 bg-[#06090F]"
          >
            <svg
              viewBox="0 0 420 236"
              className="block h-[196px] w-full sm:h-[220px]"
              role="img"
              aria-label={`Оптический стенд: угол КСС ${beamAngle} градусов, дистанция ${distanceM.toFixed(1)} м, освещённость ${metrics.illuminanceLx} люкс`}
            >
              <defs>
                <radialGradient id="void-ambient" cx="50%" cy="28%" r="68%">
                  <stop offset="0%" stopColor="#22D3EE" stopOpacity="0.22" />
                  <stop offset="55%" stopColor="#0E2A3A" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#06090F" stopOpacity="0" />
                </radialGradient>

                <linearGradient id="luxlab-beam-cone" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={beamCoreColor} stopOpacity={0.78 * glowFactor} />
                  <stop offset="35%" stopColor={beamColor} stopOpacity={0.34 * glowFactor} />
                  <stop offset="100%" stopColor={beamColor} stopOpacity="0.04" />
                </linearGradient>

                <linearGradient id="luxlab-beam-core" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.85 * glowFactor} />
                  <stop offset="45%" stopColor={beamColor} stopOpacity={0.38 * glowFactor} />
                  <stop offset="100%" stopColor={beamColor} stopOpacity="0" />
                </linearGradient>

                <radialGradient id="luxlab-spot-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.9 * glowFactor} />
                  <stop offset="38%" stopColor={beamColor} stopOpacity={0.55 * glowFactor} />
                  <stop offset="100%" stopColor={beamColor} stopOpacity="0" />
                </radialGradient>

                <radialGradient id="luxlab-floor-bloom" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor={beamColor} stopOpacity={0.28 * glowFactor} />
                  <stop offset="100%" stopColor={beamColor} stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Deep atmospheric light-art backdrop */}
              <rect width="420" height="236" fill="url(#void-ambient)" />

              {/* Concentric luminous perspective portals ("The Void" tunnel) */}
              {[
                { x: 46, y: 18, w: 328, h: 196, op: 0.14 },
                { x: 86, y: 34, w: 248, h: 158, op: 0.22 },
                { x: 124, y: 50, w: 172, h: 118, op: 0.30 },
                { x: 158, y: 66, w: 104, h: 82, op: 0.36 },
              ].map((portal, idx) => (
                <rect
                  key={idx}
                  x={portal.x}
                  y={portal.y}
                  width={portal.w}
                  height={portal.h}
                  rx="10"
                  fill="none"
                  stroke="#22D3EE"
                  strokeOpacity={portal.op}
                  strokeWidth={idx === 3 ? '1.3' : '0.9'}
                />
              ))}

              {/* Subtle perspective horizon lines */}
              <line x1="0" y1="226" x2="158" y2="148" stroke="#22D3EE" strokeOpacity="0.16" strokeWidth="0.8" />
              <line x1="420" y1="226" x2="262" y2="148" stroke="#22D3EE" strokeOpacity="0.16" strokeWidth="0.8" />

              {/* Wide bloom on target surface */}
              <ellipse
                cx={(leftX + rightX) / 2}
                cy={planeY + 4}
                rx={Math.max(36, (rightX - leftX) * 0.72)}
                ry="18"
                fill="url(#luxlab-floor-bloom)"
              />

              {/* Volumetric outer beam cone */}
              <polygon
                points={`${sourceX},${sourceY} ${leftX},${planeY} ${rightX},${planeY}`}
                fill="url(#luxlab-beam-cone)"
              />

              {/* Intense inner core ray */}
              <polygon
                points={`${sourceX},${sourceY} ${innerLeftX},${planeY} ${innerRightX},${planeY}`}
                fill="url(#luxlab-beam-core)"
              />

              {/* Sharp spectral boundary beams */}
              <line
                x1={sourceX}
                y1={sourceY}
                x2={leftX}
                y2={planeY}
                stroke={beamColor}
                strokeOpacity="0.85"
                strokeWidth="1.35"
              />
              <line
                x1={sourceX}
                y1={sourceY}
                x2={rightX}
                y2={planeY}
                stroke={beamColor}
                strokeOpacity="0.85"
                strokeWidth="1.35"
              />

              {/* Optical axis ray */}
              <line
                x1={sourceX}
                y1={sourceY}
                x2={axisBottomX}
                y2={planeY}
                stroke="#F8FAFC"
                strokeOpacity="0.55"
                strokeWidth="1"
                strokeDasharray="3 4"
              />

              {/* Illuminated measurement plane */}
              <line
                x1="24"
                y1={planeY}
                x2="396"
                y2={planeY}
                stroke="#FFFFFF"
                strokeOpacity="0.28"
                strokeWidth="1.2"
              />

              {/* Illuminated spot ellipse */}
              <ellipse
                cx={(leftX + rightX) / 2}
                cy={planeY}
                rx={Math.max(14, (rightX - leftX) / 2)}
                ry="6.5"
                fill="url(#luxlab-spot-glow)"
              />
              <circle cx={axisBottomX} cy={planeY} r="3.5" fill="#2FD08F" />

              {/* Sculptural luminaire emitter */}
              <line x1="210" y1="0" x2="210" y2="14" stroke="#93A1B8" strokeWidth="2" />
              <rect
                x="184"
                y="14"
                width="52"
                height="13"
                rx="4"
                fill="#161D29"
                stroke="#C8D1DF"
                strokeWidth="1.3"
              />
              <line
                x1="191"
                y1="27"
                x2="229"
                y2="27"
                stroke={beamCoreColor}
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Minimal live annotations */}
              <text
                x="26"
                y={planeY - 8}
                fill="#C8D1DF"
                fontSize="11"
                fontFamily="JetBrains Mono, monospace"
              >
                r = {distanceM.toFixed(1)} м
              </text>
              <text
                x="394"
                y={planeY - 8}
                textAnchor="end"
                fill={beamColor}
                fontSize="11"
                fontWeight="600"
                fontFamily="JetBrains Mono, monospace"
              >
                α = {beamAngle}°
              </text>
            </svg>
          </div>

          {/* Live Photometric Ribbon */}
          <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
            <div className="min-w-0 overflow-hidden rounded-[10px] border border-white/10 bg-[#0B0D11]/85 px-2 py-2 sm:px-3">
              <div className="truncate text-[9px] uppercase tracking-normal text-[#93A1B8] sm:text-[10px] sm:tracking-[0.06em]">
                Сила света I
              </div>
              <div
                data-testid="bench-intensity"
                className="mt-0.5 truncate text-xs font-bold text-[#F8FAFC] sm:text-sm"
              >
                {metrics.intensityCd} кд
              </div>
            </div>

            <div className="min-w-0 overflow-hidden rounded-[10px] border border-[var(--accent-primary)]/45 bg-[var(--accent-soft)] px-2 py-2 sm:px-3">
              <div className="truncate text-[9px] uppercase tracking-normal text-[var(--accent-primary)] sm:text-[10px] sm:tracking-[0.06em]">
                Освещённость E₀
              </div>
              <div
                data-testid="bench-illuminance"
                className="mt-0.5 truncate text-xs font-bold text-[var(--accent-primary)] sm:text-sm"
              >
                {metrics.illuminanceLx} лк
              </div>
            </div>

            <div className="min-w-0 overflow-hidden rounded-[10px] border border-white/10 bg-[#0B0D11]/85 px-2 py-2 sm:px-3">
              <div className="truncate text-[9px] uppercase tracking-normal text-[#93A1B8] sm:text-[10px] sm:tracking-[0.06em]">
                Пятно D
              </div>
              <div
                data-testid="bench-diameter"
                className="mt-0.5 truncate text-xs font-bold text-[var(--accent-cyan)] sm:text-sm"
              >
                {metrics.spotDiameterM.toFixed(2)} м
              </div>
            </div>
          </div>

          {/* Sleek Bottom Control Strip */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#C8D1DF]">
                Угол КСС
              </div>
              <div
                role="group"
                aria-label="Угол КСС"
                className="grid grid-cols-3 gap-1 rounded-[10px] border border-white/10 bg-[#0B0D11] p-1"
              >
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
                        'rounded-[7px] py-1.5 font-mono text-xs font-semibold tabular-nums cursor-pointer',
                        active
                          ? 'bg-[var(--accent-primary)] text-[#0B0D11]'
                          : 'text-[#C8D1DF] hover:text-[#F8FAFC]',
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.08em] text-[#C8D1DF] tabular-nums">
                <span>Дистанция r</span>
                <span className="text-[#F8FAFC]">{distanceM.toFixed(1)} м</span>
              </div>
              <div
                role="group"
                aria-label="Дистанция подвеса"
                className="grid grid-cols-6 gap-1 rounded-[10px] border border-white/10 bg-[#0B0D11] p-1"
              >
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
                        'rounded-[6px] py-1.5 font-mono text-[11px] font-semibold tabular-nums cursor-pointer',
                        active
                          ? 'bg-[var(--accent-cyan)] text-[#0B0D11]'
                          : 'text-[#C8D1DF] hover:text-[#F8FAFC]',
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
    </motion.section>
  );
}
