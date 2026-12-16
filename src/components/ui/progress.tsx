import * as React from 'react';
import * as ProgressPrimitive from '@radix-ui/react-progress';
import { cn } from '@/lib/utils';

export interface ProgressProps
  extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
  showTicks?: boolean;
  indicatorClassName?: string;
}

export const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  ProgressProps
>(({ className, value = 0, showTicks = false, indicatorClassName, ...props }, ref) => {
  const clamped = Math.max(0, Math.min(100, value ?? 0));
  return (
    <ProgressPrimitive.Root
      ref={ref}
      value={clamped}
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-[#111317]/[0.07]',
        className,
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className={cn(
          'h-full w-full flex-1 rounded-full bg-[#F59E0B] transition-transform duration-300 ease-out',
          indicatorClassName,
        )}
        style={{ transform: `translateX(-${100 - clamped}%)` }}
      />
      {showTicks && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex justify-evenly"
        >
          <span className="h-full w-px bg-white/40" />
          <span className="h-full w-px bg-white/40" />
          <span className="h-full w-px bg-white/40" />
        </div>
      )}
    </ProgressPrimitive.Root>
  );
});

Progress.displayName = 'Progress';
