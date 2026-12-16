import { motion, useScroll, type MotionProps } from 'motion/react';
import { cn } from '@/lib/utils';

export interface ScrollProgressProps
  extends Omit<React.HTMLAttributes<HTMLElement>, keyof MotionProps> {
  kelvin?: number;
  style?: MotionProps['style'];
  ref?: React.Ref<HTMLDivElement>;
}

function getKelvinBarColor(kelvin: number): string {
  if (kelvin < 3400) return '#F59E0B';
  if (kelvin <= 4700) return '#111317';
  return '#0284C7';
}

export function ScrollProgress({
  className,
  kelvin = 2700,
  ref,
  style,
  ...props
}: ScrollProgressProps) {
  const { scrollYProgress } = useScroll();

  return (
    <motion.div
      ref={ref}
      aria-hidden="true"
      data-testid="scroll-progress"
      data-kelvin={kelvin}
      className={cn(
        'pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left transition-colors duration-300',
        className,
      )}
      style={{
        scaleX: scrollYProgress,
        backgroundColor: getKelvinBarColor(kelvin),
        ...style,
      }}
      {...props}
    />
  );
}
