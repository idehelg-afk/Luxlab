import { useEffect, useRef } from 'react';
import Lenis from 'lenis';

export interface UseLenisOptions {
  paused?: boolean;
  resetKey?: string;
}

/**
 * Inertial smooth scroll via Lenis for content screens.
 * Automatically disabled under prefers-reduced-motion and in test environments,
 * and paused only while modal drawers or fullscreen lesson focus views are active.
 */
export function useLenis({ paused = false, resetKey }: UseLenisOptions = {}) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || import.meta.env.MODE === 'test') {
      return;
    }

    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      return;
    }

    const instance = new Lenis({
      duration: 1.05,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.2,
    });
    lenisRef.current = instance;

    let rafId = 0;
    const raf = (time: number) => {
      instance.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      instance.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = lenisRef.current;
    if (!instance) return;
    if (paused) {
      instance.stop();
    } else {
      instance.start();
      instance.resize();
    }
  }, [paused]);

  useEffect(() => {
    const instance = lenisRef.current;
    if (!instance || paused) return;
    instance.scrollTo(0, { immediate: true });
    instance.resize();
  }, [resetKey, paused]);

  return lenisRef;
}
