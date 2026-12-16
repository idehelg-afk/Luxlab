import * as React from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'neutral' | 'accent' | 'science' | 'ok' | 'warn' | 'crit' | 'dark';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[#EFECE4] text-[#5A6270] border-[#111317]/10',
  accent: 'bg-[#F59E0B]/14 text-[#B45309] border-[#F59E0B]/35',
  science: 'bg-[#0284C7]/10 text-[#0284C7] border-[#0284C7]/25',
  ok: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
  warn: 'bg-[#F59E0B]/14 text-[#B45309] border-[#F59E0B]/35',
  crit: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25',
  dark: 'bg-white/[0.08] text-[#F3F5F8] border-white/[0.12]',
};

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[8px] border px-2.5 py-0.5 font-mono text-[11px] leading-tight uppercase tracking-[0.06em] tabular-nums',
        BADGE_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
