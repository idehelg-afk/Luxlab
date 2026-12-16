import * as React from 'react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'dark' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'btn-tactile-primary',
  secondary: 'btn-tactile-secondary',
  dark: 'bg-[#111317] text-white border border-[#111317] border-b-[3px] border-b-[#000000] hover:bg-[#1E242E] font-semibold',
  outline:
    'bg-white text-[#111317] border border-[#111317]/12 hover:bg-[#F7F6F2] hover:border-[#111317]/22 font-medium',
  ghost:
    'bg-transparent text-[#5A6270] hover:text-[#111317] hover:bg-[#111317]/[0.05] border border-transparent font-medium',
  danger:
    'bg-[#DC2626]/10 text-[#DC2626] border border-[#DC2626]/25 hover:bg-[#DC2626]/16 font-medium',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3.5 text-xs rounded-[10px]',
  md: 'min-h-11 px-4 text-sm rounded-[12px]',
  lg: 'min-h-12 px-5 text-sm rounded-[14px]',
  icon: 'h-10 w-10 p-0 rounded-[10px]',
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
