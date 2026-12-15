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

function getGaugeColorClass(val: number): string {
  if (val <= 14 || val >= 86) return 'bg-[var(--status-crit)]';
  if (val <= 24 || val >= 76) return 'bg-[var(--status-warn)]';
  return 'bg-[var(--status-ok)]';
}

function getGaugeTextClass(val: number): string {
  if (val <= 14 || val >= 86) return 'text-[var(--status-crit)]';
  if (val <= 24 || val >= 76) return 'text-[var(--status-warn)]';
  return 'text-[var(--text-primary)]';
}

export function ScaleMeters({ metrics, previewImpacts }: ScaleMetersProps) {
  return (
    <div
      aria-label="Приборные шкалы сценария"
      className="instrument-panel grid grid-cols-4 gap-2 rounded-[12px] p-2.5"
    >
      {METRIC_KEYS.map((key) => {
        const value = metrics[key];
        const impact = previewImpacts[key];
        const Icon = METRIC_ICONS[key];
        const meta = METRIC_META[key];

        return (
          <div key={key} className="flex flex-col items-center gap-1.5">
            <div className="flex h-3 items-center justify-center">
              {impact !== 'none' && (
                <span
                  data-testid={`preview-pip-${key}`}
                  aria-label={`Влияние на ${meta.label}: ${impact === 'large' ? 'сильное' : 'умеренное'}`}
                  className={cn(
                    'rounded-full bg-[var(--accent-primary)] animate-pulse',
                    impact === 'large' ? 'h-2 w-2' : 'h-[5px] w-[5px]',
                  )}
                />
              )}
            </div>

            <div className="relative flex h-12 w-full flex-col justify-end overflow-hidden rounded-[6px] border border-[var(--border-hairline)] bg-[var(--surface-chassis)] p-1">
              <div
                className={cn(
                  'w-full rounded-[3px] transition-all duration-200',
                  getGaugeColorClass(value),
                )}
                style={{ height: `${Math.max(4, Math.min(100, value))}%` }}
              />
              {/* Calibration ticks at 15%, 50%, 85% */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-[15%] h-px bg-[var(--status-crit)]/35"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[var(--border-reticle)]/70"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-[15%] h-px bg-[var(--status-crit)]/35"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <Icon
                  className="h-4 w-4 text-[var(--text-primary)] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
                  strokeWidth={1.75}
                />
              </div>
            </div>

            <div className="text-center leading-tight">
              <div className="font-mono text-[10px] uppercase tracking-[0.04em] text-[var(--text-muted)]">
                {meta.shortLabel}
              </div>
              <div
                className={cn(
                  'font-mono text-xs font-semibold tabular-nums',
                  getGaugeTextClass(value),
                )}
              >
                {value}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
