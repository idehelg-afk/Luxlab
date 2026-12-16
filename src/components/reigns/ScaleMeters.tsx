import { AlertTriangle, Eye, ShieldCheck, Wallet, Zap } from 'lucide-react';
import { METRIC_KEYS, METRIC_META, type PreviewImpactLevel } from '@/lib/reignsEngine';
import { cn } from '@/lib/utils';
import type { ReignsEffects, ReignsMetricKey } from '@/types/luxlab';

const METRIC_ICONS: Record<ReignsMetricKey, typeof ShieldCheck> = {
  norms: ShieldCheck,
  budget: Wallet,
  energy: Zap,
  comfort: Eye,
};

const METRIC_FULL_LABELS: Record<ReignsMetricKey, string> = {
  norms: 'Освещённость и нормы',
  budget: 'Бюджет проекта',
  energy: 'Энергоэффективность',
  comfort: 'Зрительный комфорт',
};

export interface ScaleMetersProps {
  metrics: ReignsEffects;
  previewImpacts: Record<ReignsMetricKey, PreviewImpactLevel>;
}

function getMeterState(val: number): 'danger' | 'warn' | 'nominal' {
  if (val <= 20 || val >= 80) return 'danger';
  if (val <= 28 || val >= 72) return 'warn';
  return 'nominal';
}

function getFillHex(state: 'danger' | 'warn' | 'nominal'): string {
  if (state === 'danger') return '#DC2626';
  if (state === 'warn') return '#F59E0B';
  return '#0284C7';
}

function getValueTextClass(state: 'danger' | 'warn' | 'nominal'): string {
  if (state === 'danger') return 'text-[#DC2626]';
  if (state === 'warn') return 'text-[#B45309]';
  return 'text-[#111317]';
}

export function ScaleMeters({ metrics, previewImpacts }: ScaleMetersProps) {
  return (
    <div aria-label="Приборные шкалы сценария" className="w-full">
      {/* Responsive single-mount grid: 4 compact columns on mobile, 1 vertical stack of 4 rich telemetry cards on desktop */}
      <div className="grid grid-cols-4 gap-2 lg:grid-cols-1 lg:gap-3">
        {METRIC_KEYS.map((key) => {
          const value = metrics[key];
          const impact = previewImpacts[key];
          const Icon = METRIC_ICONS[key];
          const meta = METRIC_META[key];
          const state = getMeterState(value);
          const fillHex = getFillHex(state);
          const fillPct = Math.max(4, Math.min(100, value));
          const isDanger = state === 'danger';

          return (
            <div
              key={key}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-[14px] border bg-white px-2 py-2.5 lg:items-stretch lg:gap-2.5 lg:px-4 lg:py-3.5 transition-colors shadow-[0_1px_2px_rgba(17,19,23,0.04)]',
                isDanger
                  ? 'border-[#DC2626]/50 bg-[#DC2626]/[0.04]'
                  : impact !== 'none'
                    ? 'border-[#F59E0B]/60'
                    : 'border-[#E4E2DC]',
              )}
            >
              {/* Mobile Compact Header + Impact Pip / Desktop Top Row */}
              <div className="flex w-full items-center justify-center lg:justify-between gap-2">
                <div className="hidden lg:flex items-center gap-2 min-w-0">
                  <span
                    className={cn(
                      'flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border',
                      isDanger
                        ? 'border-[#DC2626]/30 bg-[#DC2626]/10 text-[#DC2626]'
                        : 'border-[#E4E2DC] bg-[#F7F6F2] text-[#0284C7]',
                    )}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <span className="truncate text-xs font-semibold text-[#111317]">
                    {METRIC_FULL_LABELS[key]}
                  </span>
                </div>

                {/* Single impact preview pip (works on both mobile and desktop) */}
                <div className="flex h-3.5 items-center justify-center gap-1.5">
                  {impact !== 'none' && (
                    <span
                      data-testid={`preview-pip-${key}`}
                      aria-label={`Влияние на ${meta.label}: ${impact === 'large' ? 'сильное' : 'умеренное'}`}
                      className={cn(
                        'rounded-full bg-[#F59E0B] ring-2 ring-[#F59E0B]/35',
                        impact === 'large' ? 'h-3 w-3' : 'h-2 w-2',
                      )}
                    />
                  )}
                  <span
                    className={cn(
                      'hidden lg:inline font-mono text-sm font-bold tabular-nums',
                      getValueTextClass(state),
                    )}
                  >
                    {value}
                  </span>
                </div>
              </div>

              {/* Mobile Vertical Vessel */}
              <div className="relative flex h-11 w-11 items-end justify-center overflow-hidden rounded-[11px] border border-[#E4E2DC] bg-[#F0EEE9] lg:hidden">
                <div
                  className="w-full transition-all duration-200 ease-out"
                  style={{
                    height: `${fillPct}%`,
                    backgroundColor: fillHex,
                    opacity: 0.9,
                  }}
                />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <Icon className="h-4 w-4 text-[#111317]" strokeWidth={1.75} />
                </div>
                <div
                  className="pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-200 ease-out"
                  style={{ clipPath: `inset(${100 - fillPct}% 0 0 0)` }}
                >
                  <Icon className="h-4 w-4 text-white" strokeWidth={1.75} />
                </div>
              </div>

              {/* Mobile Label + Value */}
              <div className="flex items-center gap-1 font-mono text-[10px] leading-none tabular-nums lg:hidden">
                <span className="uppercase tracking-[0.04em] text-[#565E6C]">
                  {meta.shortLabel}
                </span>
                <span className={cn('font-bold', getValueTextClass(state))}>{value}</span>
              </div>

              {/* Desktop Horizontal Telemetry Bar with Danger Corridor Markers */}
              <div className="hidden lg:block space-y-1.5">
                <div className="relative h-2.5 w-full overflow-hidden rounded-full border border-[#E4E2DC] bg-[#F0EEE9]">
                  {/* Safe corridor markers at 20% and 80% */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-[20%] z-10 w-px bg-[#111317]/20"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-[80%] z-10 w-px bg-[#111317]/20"
                  />
                  <div
                    className="h-full rounded-full transition-all duration-200 ease-out"
                    style={{
                      width: `${fillPct}%`,
                      backgroundColor: fillHex,
                    }}
                  />
                </div>

                <div className="flex items-center justify-between font-mono text-[10px] text-[#7A8291] tabular-nums">
                  <span>0</span>
                  {isDanger ? (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#DC2626]">
                      <AlertTriangle className="h-3 w-3" strokeWidth={1.75} />
                      <span>{value <= 20 ? 'Критично низко' : 'Критично высоко'}</span>
                    </span>
                  ) : (
                    <span>Рабочий коридор 20–80</span>
                  )}
                  <span>100</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
