import { Eye, ShieldCheck, Wallet, Zap } from 'lucide-react';
import { METRIC_KEYS, METRIC_META, type PreviewImpactLevel } from '@/lib/reignsEngine';
import { cn } from '@/lib/utils';
import type { ReignsEffects, ReignsMetricKey } from '@/types/luxlab';

const METRIC_ICONS: Record<ReignsMetricKey, typeof ShieldCheck> = {
  norms: ShieldCheck,
  budget: Wallet,
  energy: Zap,
  comfort: Eye,
};

export interface ScaleMetersProps {
  metrics: ReignsEffects;
  previewImpacts: Record<ReignsMetricKey, PreviewImpactLevel>;
}

function getVesselFillColor(val: number): string {
  if (val <= 14 || val >= 86) return '#FF5A4E';
  if (val <= 24 || val >= 76) return '#F5A623';
  return '#F2DFB4';
}

function getValueTextClass(val: number): string {
  if (val <= 14 || val >= 86) return 'text-[#FF7A70]';
  if (val <= 24 || val >= 76) return 'text-[#FFB84D]';
  return 'text-[#F8FAFC]';
}

export function ScaleMeters({ metrics, previewImpacts }: ScaleMetersProps) {
  return (
    <div
      aria-label="Приборные шкалы сценария"
      className="w-full px-3 py-2.5 sm:px-5 sm:py-3"
    >
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {METRIC_KEYS.map((key) => {
          const value = metrics[key];
          const impact = previewImpacts[key];
          const Icon = METRIC_ICONS[key];
          const meta = METRIC_META[key];
          const fillHex = getVesselFillColor(value);

          return (
            <div key={key} className="flex flex-col items-center gap-1">
              {/* Preview impact pip above each icon (Reigns signature mechanic) */}
              <div className="flex h-3.5 items-center justify-center">
                {impact !== 'none' && (
                  <span
                    data-testid={`preview-pip-${key}`}
                    aria-label={`Влияние на ${meta.label}: ${impact === 'large' ? 'сильное' : 'умеренное'}`}
                    className={cn(
                      'rounded-full bg-[#F5A623] shadow-[0_0_10px_rgba(245,166,35,0.9)] animate-pulse',
                      impact === 'large' ? 'h-3 w-3' : 'h-2 w-2',
                    )}
                  />
                )}
              </div>

              {/* Iconic vertical vessel with dual-layer high-contrast icon */}
              {(() => {
                const fillPct = Math.max(4, Math.min(100, value));
                return (
                  <div className="relative flex h-11 w-11 sm:h-12 sm:w-12 items-end justify-center overflow-hidden rounded-[12px] border border-[#E8CE97]/30 bg-[#23180B] shadow-inner">
                    <div
                      className="w-full transition-all duration-200 ease-out"
                      style={{
                        height: `${fillPct}%`,
                        backgroundColor: fillHex,
                        opacity: 0.94,
                      }}
                    />
                    {/* Light icon layer visible over unfilled dark background */}
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-[#F2DFB4]" strokeWidth={2.2} />
                    </div>
                    {/* Dark icon layer clipped strictly to the bright filled portion */}
                    <div
                      className="pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-200 ease-out"
                      style={{ clipPath: `inset(${100 - fillPct}% 0 0 0)` }}
                    >
                      <Icon className="h-5 w-5 text-[#1C1917]" strokeWidth={2.3} />
                    </div>
                  </div>
                );
              })()}

              {/* Label + crisp numeric readout */}
              <div className="flex items-center gap-1 font-mono text-[10px] leading-none tabular-nums">
                <span className="uppercase tracking-[0.04em] text-[#E8CE97]/85">
                  {meta.shortLabel}
                </span>
                <span className={cn('font-bold', getValueTextClass(value))}>
                  {value}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
