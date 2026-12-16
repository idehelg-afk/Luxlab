import { useEffect, useRef, type ComponentPropsWithoutRef } from 'react';
import { useInView, useMotionValue, useSpring } from 'motion/react';
import { cn } from '@/lib/utils';

export interface NumberTickerProps extends ComponentPropsWithoutRef<'span'> {
  value: number;
  startValue?: number;
  direction?: 'up' | 'down';
  delay?: number;
  decimalPlaces?: number;
  useGrouping?: boolean;
}

function formatNumber(val: number, decimalPlaces: number, useGrouping: boolean): string {
  const rounded = Number(val.toFixed(decimalPlaces));
  if (!useGrouping) {
    return decimalPlaces > 0 ? rounded.toFixed(decimalPlaces) : String(Math.round(rounded));
  }
  return Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
    useGrouping,
  }).format(rounded);
}

export function NumberTicker({
  value,
  startValue,
  direction = 'up',
  delay = 0,
  className,
  decimalPlaces = 0,
  useGrouping = false,
  ...props
}: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const initialVal = startValue ?? value;
  const isTest = import.meta.env.MODE === 'test';
  const motionValue = useMotionValue(direction === 'down' ? value : initialVal);
  const springValue = useSpring(motionValue, {
    damping: 34,
    stiffness: 180,
  });
  const isInView = useInView(ref, { once: true, margin: '0px' });

  useEffect(() => {
    const target = direction === 'down' ? initialVal : value;
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isTest || prefersReduced) {
      if (ref.current) {
        ref.current.textContent = formatNumber(target, decimalPlaces, useGrouping);
      }
      motionValue.jump(target);
      return;
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    if (isInView) {
      timer = setTimeout(() => {
        motionValue.set(target);
      }, delay * 1000);
    }
    return () => {
      if (timer !== null) clearTimeout(timer);
    };
  }, [motionValue, isInView, delay, value, direction, initialVal, decimalPlaces, useGrouping, isTest]);

  useEffect(
    () =>
      springValue.on('change', (latest) => {
        if (ref.current && !isTest) {
          ref.current.textContent = formatNumber(latest, decimalPlaces, useGrouping);
        }
      }),
    [springValue, decimalPlaces, useGrouping, isTest],
  );

  const displayedTarget = direction === 'down' ? initialVal : value;

  return (
    <span
      ref={ref}
      className={cn('inline-block tabular-nums', className)}
      {...props}
    >
      {formatNumber(isTest ? displayedTarget : initialVal, decimalPlaces, useGrouping)}
    </span>
  );
}
