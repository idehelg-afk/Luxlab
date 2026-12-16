import * as React from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'btn-tactile-primary',
  secondary: 'btn-tactile-secondary',
  outline:
    'bg-[#14171B] text-[var(--text-primary)] border border-white/[0.12] border-b-[3px] border-b-[#07080A] hover:bg-[#1B1F26] hover:border-white/[0.20] active:translate-y-[2px] active:border-b font-medium',
  ghost:
    'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[#1B1F26] border border-transparent font-medium',
  danger:
    'bg-[var(--status-crit-soft)] text-[var(--status-crit)] border border-[var(--status-crit)]/40 border-b-[3px] border-b-[#6B1D19] hover:bg-[var(--status-crit)]/20 active:translate-y-[2px] active:border-b font-medium',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 text-xs rounded-[10px]',
  md: 'min-h-11 px-4 text-sm rounded-[12px]',
  lg: 'min-h-12 px-5 text-sm rounded-[12px]',
  icon: 'h-11 w-11 p-0 rounded-[10px]',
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
