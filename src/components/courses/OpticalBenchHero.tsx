import { type PointerEvent, useState } from 'react';
import { AlertTriangle, Calculator, Loader2, Play, Sliders } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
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
    const normX = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 .. +0.5
    setTiltDeg(Math.max(-8, Math.min(8, Number((normX * 16).toFixed(2)))));
  };

  // SVG geometry for beam cone inside viewBox 0 0 360 196
  const sourceX = 180;
  const sourceY = 24;
  // Map distance 1.5..4.0m to workplane Y 112..166
  const planeY = 112 + ((distanceM - 1.5) / 2.5) * 54;
  const beamHeight = planeY - sourceY;
  const halfAngleRad = ((beamAngle / 2) * Math.PI) / 180;
  const tiltRad = (tiltDeg * Math.PI) / 180;
  const axisBottomX = sourceX + Math.tan(tiltRad) * beamHeight;
  // Clamp visual spread so wide 100 deg stays cleanly framed on the bench
  const visualSpread = Math.min(148, Math.tan(halfAngleRad) * beamHeight * 0.92);
  const leftX = Math.max(18, axisBottomX - visualSpread);
  const rightX = Math.min(342, axisBottomX + visualSpread);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
      aria-label="Оптический стенд и текущая смена"
      className="tactile-card relative overflow-hidden rounded-[16px] p-4 sm:p-5 lg:p-6"
    >
      {/* Corner drafting registration marks */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 left-3 font-mono text-[10px] text-[var(--border-reticle)] select-none"
      >
        +
      </span>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 right-3 font-mono text-[10px] text-[var(--border-reticle)] select-none"
      >
        +
      </span>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
        {/* Left Column: Shift Status & Instant Launch */}
        <div className="space-y-4 md:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">АКТИВНАЯ СМЕНА</Badge>
            <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
              ОСВОЕНО {totalSolvedAllCourses} / {totalQuestionsAllCourses} ЗАДАЧ
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono text-xs uppercase tracking-[0.06em] text-[var(--accent-primary)]">
              {recommendedCourse.shortTitle} · Модуль{' '}
              {String(recommendedModule.moduleNumber).padStart(2, '0')}
            </div>
            <h1 className="font-[var(--font-display)] text-xl font-semibold leading-tight tracking-[-0.02em] text-[var(--text-primary)] sm:text-2xl">
              {recommendedModule.title}
            </h1>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Микроурок из 5–8 заданий с мгновенным разбором формул, комбо-множителем и привязкой к
              слайдам курса.
            </p>
          </div>

          <div className="instrument-panel rounded-[10px] p-3 space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
              <span className="uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Прогресс модуля
              </span>
              <span className="font-semibold text-[var(--text-primary)]">
                решено {moduleSolved} из {recommendedModule.questionCount} ({modPct}%)
              </span>
            </div>
            <Progress value={modPct} aria-label="Прогресс рекомендуемого модуля" />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
            <Button
              variant="primary"
              size="lg"
              disabled={busyPrimary}
              onClick={onContinueShift}
              className="flex-1 min-w-[190px]"
            >
              {busyPrimary ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-4 w-4" strokeWidth={2.2} />
              )}
              <span>Продолжить смену</span>
            </Button>

            {mistakeCount > 0 ? (
              <Button
                variant="secondary"
                size="lg"
                disabled={busySecondary}
                onClick={onStartMistakes}
                className="gap-1.5"
              >
                {busySecondary ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-[var(--status-warn)]" strokeWidth={1.85} />
                )}
                <span>Ошибки ({mistakeCount})</span>
              </Button>
            ) : (
              <Button
                variant="outline"
                size="lg"
                onClick={onOpenFormulaTrainer}
                className="gap-1.5"
              >
                <Calculator className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={1.85} />
                <span>Тренажёр формул</span>
              </Button>
            )}
          </div>
        </div>

        {/* Right Column: Interactive Photometric Optical Bench */}
        <div className="instrument-panel rounded-[14px] p-3.5 space-y-3 md:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              <Sliders className="h-3.5 w-3.5 text-[var(--accent-primary)]" strokeWidth={1.75} />
              <span>Фотометрический стенд · Φ = 1200 лм</span>
            </div>
            <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
              E₀ = I / r²
            </span>
          </div>

          <div
            onPointerMove={handlePointerMove}
            onPointerLeave={() => setTiltDeg(0)}
            className="relative overflow-hidden rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)]"
          >
            <svg
              viewBox="0 0 360 196"
              className="block h-[168px] w-full sm:h-[182px]"
              role="img"
              aria-label={`Оптический стенд: угол КСС ${beamAngle} градусов, дистанция ${distanceM.toFixed(1)} м, освещённость ${metrics.illuminanceLx} люкс`}
            >
              <defs>
                <linearGradient id="luxlab-beam-cone" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFF6E5" stopOpacity="0.46" />
                  <stop offset="45%" stopColor="#F5A623" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#F5A623" stopOpacity="0.03" />
                </linearGradient>
                <radialGradient id="luxlab-spot-glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FFB84D" stopOpacity="0.55" />
                  <stop offset="70%" stopColor="#F5A623" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#F5A623" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Subtle calibration grid */}
              <line x1="20" y1="68" x2="340" y2="68" stroke="#1B2330" strokeWidth="1" />
              <line x1="20" y1="118" x2="340" y2="118" stroke="#1B2330" strokeWidth="1" />
              <line x1="180" y1="12" x2="180" y2="184" stroke="#1B2330" strokeWidth="1" />

              {/* Angular polar reference arcs around source */}
              <path
                d="M 146 24 A 34 34 0 0 0 214 24"
                fill="none"
                stroke="#252F3F"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
              <path
                d="M 122 24 A 58 58 0 0 0 238 24"
                fill="none"
                stroke="#252F3F"
                strokeWidth="1"
                strokeDasharray="2 3"
              />

              {/* Light cone */}
              <polygon
                points={`${sourceX},${sourceY} ${leftX},${planeY} ${rightX},${planeY}`}
                fill="url(#luxlab-beam-cone)"
              />
              <line
                x1={sourceX}
                y1={sourceY}
                x2={leftX}
                y2={planeY}
                stroke="#F5A623"
                strokeOpacity="0.55"
                strokeWidth="1.15"
              />
              <line
                x1={sourceX}
                y1={sourceY}
                x2={rightX}
                y2={planeY}
                stroke="#F5A623"
                strokeOpacity="0.55"
                strokeWidth="1.15"
              />

              {/* Optical axis */}
              <line
                x1={sourceX}
                y1={sourceY}
                x2={axisBottomX}
                y2={planeY}
                stroke="#F3F5F8"
                strokeOpacity="0.65"
                strokeWidth="1.1"
                strokeDasharray="3 3"
              />

              {/* Workplane line & calibration ticks */}
              <line
                x1="20"
                y1={planeY}
                x2="340"
                y2={planeY}
                stroke="#3B4A62"
                strokeWidth="1.4"
              />
              {[40, 85, 130, 180, 230, 275, 320].map((tx) => (
                <line
                  key={tx}
                  x1={tx}
                  y1={planeY - 3}
                  x2={tx}
                  y2={planeY + 3}
                  stroke="#3B4A62"
                  strokeWidth="1"
                />
              ))}

              {/* Illuminated spot ellipse on workplane */}
              <ellipse
                cx={(leftX + rightX) / 2}
                cy={planeY}
                rx={Math.max(10, (rightX - leftX) / 2)}
                ry="5"
                fill="url(#luxlab-spot-glow)"
              />
              <circle cx={axisBottomX} cy={planeY} r="3" fill="#2FD08F" />

              {/* Luminaire housing */}
              <line x1="180" y1="0" x2="180" y2="12" stroke="#647287" strokeWidth="2" />
              <rect
                x="158"
                y="12"
                width="44"
                height="12"
                rx="3"
                fill="#161C26"
                stroke="#9AA6B8"
                strokeWidth="1.4"
              />
              <line x1="165" y1="24" x2="195" y2="24" stroke="#FFB84D" strokeWidth="2.4" />

              {/* Dimension labels inside schematic */}
              <text
                x="24"
                y={planeY - 7}
                fill="#9AA6B8"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                r = {distanceM.toFixed(1)} м
              </text>
              <text
                x="336"
                y={planeY - 7}
                textAnchor="end"
                fill="#F5A623"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
              >
                α = {beamAngle}°
              </text>
            </svg>
          </div>

          {/* Real-time photometric gauges */}
          <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
            <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2.5 py-2">
              <div className="text-[9px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Сила света I
              </div>
              <div
                data-testid="bench-intensity"
                className="mt-0.5 text-xs font-bold text-[var(--text-primary)] sm:text-sm"
              >
                {metrics.intensityCd} кд
              </div>
            </div>

            <div className="rounded-[8px] border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2.5 py-2">
              <div className="text-[9px] uppercase tracking-[0.06em] text-[var(--accent-primary)]">
                Освещённость E₀
              </div>
              <div
                data-testid="bench-illuminance"
                className="mt-0.5 text-xs font-bold text-[var(--accent-primary)] sm:text-sm"
              >
                {metrics.illuminanceLx} лк
              </div>
            </div>

            <div className="rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] px-2.5 py-2">
              <div className="text-[9px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Пятно D
              </div>
              <div
                data-testid="bench-diameter"
                className="mt-0.5 text-xs font-bold text-[var(--text-primary)] sm:text-sm"
              >
                {metrics.spotDiameterM.toFixed(2)} м
              </div>
            </div>
          </div>

          {/* Tactile Bench Controls: Beam Angle & Distance r */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                Угол КСС светильника
              </div>
              <div
                role="group"
                aria-label="Угол КСС"
                className="grid grid-cols-3 gap-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-1"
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
                        'rounded-[6px] py-1.5 font-mono text-xs font-semibold tabular-nums cursor-pointer',
                        active
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                      )}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)] tabular-nums">
                <span>Дистанция подвеса r</span>
                <span className="text-[var(--text-primary)]">{distanceM.toFixed(1)} м</span>
              </div>
              <div
                role="group"
                aria-label="Дистанция подвеса"
                className="grid grid-cols-6 gap-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-1"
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
                        'rounded-[5px] py-1.5 font-mono text-[11px] font-semibold tabular-nums cursor-pointer',
                        active
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-ink)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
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
