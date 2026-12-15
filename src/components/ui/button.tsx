import * as React from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent-primary)] text-[var(--accent-ink)] hover:bg-[var(--accent-bright)] font-semibold border border-transparent',
  secondary:
    'bg-[var(--surface-card-elevated)] text-[var(--text-primary)] hover:border-[var(--border-reticle)] border border-[var(--border-hairline)] font-medium',
  outline:
    'bg-transparent text-[var(--text-primary)] border border-[var(--border-hairline)] hover:bg-[var(--surface-card)] hover:border-[var(--border-reticle)] font-medium',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-card)] border border-transparent font-medium',
  danger:
    'bg-[var(--status-crit-soft)] text-[var(--status-crit)] border border-[var(--status-crit)]/40 hover:bg-[var(--status-crit)]/20 font-medium',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-xs rounded-[8px]',
  md: 'min-h-11 px-4 text-sm rounded-[8px]',
  lg: 'min-h-12 px-5 text-sm rounded-[8px]',
  icon: 'h-11 w-11 p-0 rounded-[8px]',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap select-none cursor-pointer disabled:pointer-events-none disabled:opacity-45',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  ),
);

Button.displayName = 'Button';
