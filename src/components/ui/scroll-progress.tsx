import { motion, useScroll, type MotionProps } from 'motion/react';
import { cn } from '@/lib/utils';

export interface ScrollProgressProps
  extends Omit<React.HTMLAttributes<HTMLElement>, keyof MotionProps> {
  kelvin?: 2700 | 4000 | 6500;
  style?: MotionProps['style'];
  ref?: React.Ref<HTMLDivElement>;
}

const KELVIN_BAR_COLOR: Record<2700 | 4000 | 6500, string> = {
  2700: '#F59E0B',
  4000: '#111317',
  6500: '#0284C7',
};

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
        backgroundColor: KELVIN_BAR_COLOR[kelvin],
        ...style,
      }}
      {...props}
    />
  );
}
