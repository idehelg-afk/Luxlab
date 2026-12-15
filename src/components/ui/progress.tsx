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
>(({ className, value = 0, showTicks = true, indicatorClassName, ...props }, ref) => {
  const clamped = Math.max(0, Math.min(100, value ?? 0));
  return (
    <ProgressPrimitive.Root
      ref={ref}
      value={clamped}
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-[4px] bg-[var(--surface-panel)] border border-[var(--border-hairline)]',
        className,
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        className={cn(
          'h-full w-full flex-1 bg-[var(--accent-primary)] transition-transform duration-200 ease-out',
          indicatorClassName,
        )}
        style={{ transform: `translateX(-${100 - clamped}%)` }}
      />
      {showTicks && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex justify-evenly"
        >
          <span className="h-full w-px bg-[var(--border-hairline)]/80" />
          <span className="h-full w-px bg-[var(--border-hairline)]/80" />
          <span className="h-full w-px bg-[var(--border-hairline)]/80" />
        </div>
      )}
    </ProgressPrimitive.Root>
  );
});

Progress.displayName = 'Progress';
