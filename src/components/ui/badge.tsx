import * as React from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'neutral' | 'accent' | 'ok' | 'warn' | 'crit';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral:
    'bg-[var(--surface-panel)] text-[var(--text-secondary)] border-[var(--border-hairline)]',
  accent:
    'bg-[var(--accent-soft)] text-[var(--accent-primary)] border-[var(--accent-primary)]/35',
  ok: 'bg-[var(--status-ok-soft)] text-[var(--status-ok)] border-[var(--status-ok)]/35',
  warn: 'bg-[var(--status-warn-soft)] text-[var(--status-warn)] border-[var(--status-warn)]/35',
  crit: 'bg-[var(--status-crit-soft)] text-[var(--status-crit)] border-[var(--status-crit)]/35',
};

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 font-mono text-[11px] leading-tight uppercase tracking-[0.06em] tabular-nums',
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
