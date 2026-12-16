import fs from 'node:fs';
import path from 'node:path';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { COURSES } from '@/data/contentLoader';
import { GLOSSARY_TERMS } from '@/data/glossary';
import { createDefaultUserState } from '@/lib/storage';
import { CourseMapScreen } from '@/components/courses/CourseMapScreen';
import { MathText } from '@/components/courses/GlossaryDrawer';
import {
  KELVIN_FRAGMENT_SHADER,
  KELVIN_VERTEX_SHADER,
  KelvinLightSphere,
} from '@/components/courses/KelvinLightSphere';
import { OpticalBenchHero } from '@/components/courses/OpticalBenchHero';
import { ProfileScreen } from '@/components/profile/ProfileScreen';

function collectSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('LuxLab v6 — Optical Lens Sphere, Unified Light Studio UI & Guardrails', () => {
  it('exports valid GLSL ES 1.00 optical lens shaders with Fresnel, caustics, dithering and Kelvin/scroll uniforms', () => {
    expect(KELVIN_VERTEX_SHADER).toContain('a_position');
    expect(KELVIN_FRAGMENT_SHADER).toContain('GL_FRAGMENT_PRECISION_HIGH');
    expect(KELVIN_FRAGMENT_SHADER).toContain('u_kelvin');
    expect(KELVIN_FRAGMENT_SHADER).toContain('u_mouse');
    expect(KELVIN_FRAGMENT_SHADER).toContain('u_time');
    expect(KELVIN_FRAGMENT_SHADER).toContain('u_resolution');
    expect(KELVIN_FRAGMENT_SHADER).toContain('u_scroll');
    expect(KELVIN_FRAGMENT_SHADER.toLowerCase()).toContain('fresnel');
    expect(KELVIN_FRAGMENT_SHADER.toLowerCase()).toContain('caustic');
    expect(KELVIN_FRAGMENT_SHADER.toLowerCase()).toContain('dither');

    const forbiddenShaderRe = new RegExp(
      `\\b(${[
        'pur' + 'ple',
        'vio' + 'let',
        'ind' + 'igo',
        'fuch' + 'sia',
        'pi' + 'nk',
        'ro' + 'se',
      ].join('|')})\\b`,
      'i',
    );
    expect(KELVIN_VERTEX_SHADER).not.toMatch(forbiddenShaderRe);
    expect(KELVIN_FRAGMENT_SHADER).not.toMatch(forbiddenShaderRe);
  });

  it('renders KelvinLightSphere with graceful Light Studio CSS fallback in jsdom without console errors', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<KelvinLightSphere kelvin={2700} intensity={1.1} />);

    const root = container.firstElementChild as HTMLElement | null;
    expect(root).toHaveAttribute('data-kelvin', '2700');
    expect(screen.getByTestId('kelvin-sphere-fallback')).toBeInTheDocument();
    expect(errorSpy).not.toHaveBeenCalled();

    errorSpy.mockRestore();
  });

  it('subscribes to IntersectionObserver and renders exactly 1 static WebGL frame under prefers-reduced-motion', () => {
    const observeSpy = vi.fn();
    const disconnectSpy = vi.fn();
    const ioCallbacks: IntersectionObserverCallback[] = [];
    const OrigIO = globalThis.IntersectionObserver;

    class MockIO implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '0px';
      readonly thresholds = [0];
      constructor(cb: IntersectionObserverCallback) {
        ioCallbacks.push(cb);
      }
      observe = observeSpy;
      unobserve = vi.fn();
      disconnect = disconnectSpy;
      takeRecords = () => [];
    }
    globalThis.IntersectionObserver = MockIO as unknown as typeof IntersectionObserver;

    const drawArraysSpy = vi.fn();
    const mockGl = {
      VERTEX_SHADER: 35633,
      FRAGMENT_SHADER: 35632,
      COMPILE_STATUS: 35713,
      LINK_STATUS: 35714,
      ARRAY_BUFFER: 34962,
      STATIC_DRAW: 35044,
      FLOAT: 5126,
      TRIANGLES: 4,
      COLOR_BUFFER_BIT: 16384,
      isContextLost: vi.fn(() => false),
      clearColor: vi.fn(),
      clear: vi.fn(),
      createShader: vi.fn(() => ({})),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn(() => true),
      deleteShader: vi.fn(),
      createProgram: vi.fn(() => ({})),
      attachShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: vi.fn(() => true),
      deleteProgram: vi.fn(),
      createBuffer: vi.fn(() => ({})),
      bindBuffer: vi.fn(),
      bufferData: vi.fn(),
      deleteBuffer: vi.fn(),
      getAttribLocation: vi.fn(() => 0),
      enableVertexAttribArray: vi.fn(),
      vertexAttribPointer: vi.fn(),
      getUniformLocation: vi.fn(() => ({})),
      useProgram: vi.fn(),
      viewport: vi.fn(),
      uniform2f: vi.fn(),
      uniform1f: vi.fn(),
      drawArrays: drawArraysSpy,
    };
    const getContextSpy = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockReturnValue(mockGl as unknown as RenderingContext);

    const origMatchMedia = window.matchMedia;
    let reducedMotion = true;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(42);
    const cafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    try {
      const { unmount } = render(<KelvinLightSphere kelvin={4000} />);
      expect(screen.getByTestId('kelvin-sphere-canvas')).toBeInTheDocument();
      expect(observeSpy).toHaveBeenCalledTimes(1);
      expect(drawArraysSpy).toHaveBeenCalledTimes(1);
      expect(rafSpy).not.toHaveBeenCalled();
      unmount();
      expect(disconnectSpy).toHaveBeenCalledTimes(1);

      reducedMotion = false;
      drawArraysSpy.mockClear();
      rafSpy.mockClear();
      cafSpy.mockClear();

      const { unmount: unmountAnim } = render(<KelvinLightSphere kelvin={4000} />);
      expect(rafSpy).toHaveBeenCalledTimes(1);

      const latestCb = ioCallbacks[ioCallbacks.length - 1];
      latestCb?.(
        [{ isIntersecting: false } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
      expect(cafSpy).toHaveBeenCalledWith(42);

      unmountAnim();
    } finally {
      rafSpy.mockRestore();
      cafSpy.mockRestore();
      getContextSpy.mockRestore();
      window.matchMedia = origMatchMedia;
      globalThis.IntersectionObserver = OrigIO;
    }
  });

  it('renders clean Light Studio Hero without dark Optical Lab and updates KelvinLightSphere temperature', () => {
    const baseCourse = COURSES[0];
    const firstModule = baseCourse.modules[0];

    const { container } = render(
      <OpticalBenchHero
        recommendedCourse={baseCourse}
        recommendedModule={firstModule}
        moduleSolved={3}
        totalSolvedAllCourses={18}
        totalQuestionsAllCourses={1091}
        mistakeCount={0}
        busyPrimary={false}
        busySecondary={false}
        onContinueShift={() => {}}
        onStartMistakes={() => {}}
        onOpenFormulaTrainer={() => {}}
      />,
    );

    expect(screen.queryByTestId('hero-reigns-demo')).not.toBeInTheDocument();
    expect(screen.queryByTestId('bench-illuminance')).not.toBeInTheDocument();

    const sphereEl = () => container.querySelector('[data-kelvin]') as HTMLElement | null;
    expect(sphereEl()).toBeInTheDocument();
    expect(sphereEl()).toHaveAttribute('data-kelvin', '2700');

    fireEvent.click(screen.getByTestId('kelvin-preset-4000'));
    expect(sphereEl()).toHaveAttribute('data-kelvin', '4000');

    fireEvent.click(screen.getByTestId('kelvin-preset-6500'));
    expect(sphereEl()).toHaveAttribute('data-kelvin', '6500');

    // Continuous slider supports any intermediate Kelvin value across 1800K..7500K
    const slider = screen.getByTestId('kelvin-slider') as HTMLInputElement;
    expect(slider.min).toBe('1800');
    expect(slider.max).toBe('7500');
    fireEvent.change(slider, { target: { value: '3450' } });
    expect(sphereEl()).toHaveAttribute('data-kelvin', '3450');

    fireEvent.change(slider, { target: { value: '1950' } });
    expect(sphereEl()).toHaveAttribute('data-kelvin', '1950');
  });

  it('renders all Glossary formulas, symbols and units cleanly with semantic sub/sup and no raw ASCII markup', () => {
    expect(GLOSSARY_TERMS.length).toBeGreaterThanOrEqual(20);
    for (const item of GLOSSARY_TERMS) {
      const combined = [item.term, item.symbol ?? '', item.unit ?? '', item.formula ?? ''].join(' ');
      const { container, unmount } = render(<MathText text={combined} />);
      const renderedText = container.textContent ?? '';
      expect(renderedText).not.toMatch(/[_^]\{|\^½|->|<=/);
      if (item.formula && /[_^]\{/.test(item.formula)) {
        expect(container.querySelectorAll('sub, sup').length).toBeGreaterThan(0);
      }
      unmount();
    }
  });

  it('renders 5-course Bento grid, Learning Path modules and culminating Final Boss card in CourseMapScreen', () => {
    const userState = createDefaultUserState();

    render(
      <CourseMapScreen
        userState={userState}
        onStartLesson={() => {}}
        onOpenReignsScenario={() => {}}
        onClaimQuest={() => {}}
        onUnlockScenarioWithLux={() => ({ ok: true })}
      />,
    );

    const pathEl = screen.getByTestId('learning-path');
    expect(pathEl).toBeInTheDocument();
    expect(pathEl.querySelectorAll('[data-testid^="learning-path-node-"]').length).toBe(
      COURSES[0].modules.length,
    );
    expect(screen.getByTestId('learning-path-final-boss')).toBeInTheDocument();
  });

  it('wires mistake review action inside ProfileScreen Bento layout', () => {
    const userState = { ...createDefaultUserState(), mistakeIds: ['01.01', '01.02'] };
    const onStartMistakes = vi.fn();

    render(
      <ProfileScreen
        userState={userState}
        onChangeDisplayName={() => {}}
        onToggleDemoMode={() => {}}
        onBuyFreeze={() => ({ ok: true })}
        onResetProgress={() => {}}
        onStartMistakes={onStartMistakes}
      />,
    );

    const mistakeBtn = screen.getByRole('button', { name: /Отработать ошибки|Повторить ошибки/i });
    fireEvent.click(mistakeBtn);
    expect(onStartMistakes).toHaveBeenCalledTimes(1);
  });

  it('enforces strict v6 unified light studio design-system guardrails across all src/ files, globals.css and index.html', () => {
    const srcRoot = path.resolve(__dirname, '../..');
    const repoRoot = path.resolve(srcRoot, '..');
    const files = collectSourceFiles(srcRoot);
    expect(files.length).toBeGreaterThan(10);

    const forbiddenColorRe = new RegExp(
      `\\b(${[
        'pur' + 'ple',
        'vio' + 'let',
        'ind' + 'igo',
        'fuch' + 'sia',
        'pi' + 'nk',
        'ro' + 'se',
      ].join('|')})\\b`,
      'i',
    );
    const emojiRe = /\p{Emoji_Presentation}/u;
    const forbiddenCssRe = new RegExp(
      [
        'bg-clip-' + 'text',
        'text-' + 'transparent',
        'animate-' + 'bounce',
        'animate-' + 'pulse',
        'hover:scale-' + '105',
        'strokeWidth=\\{2\\.25\\}',
        '#0F11' + '15',
        '#1619' + '20',
        '#1C20' + '29',
        'lab-' + 'surface',
        'lab-' + 'card',
        'btn-tactile-' + 'dark',
      ].join('|'),
      'i',
    );

    const violations: string[] = [];

    for (const file of files) {
      if (file.endsWith('kelvinSphereAndBrilliant.test.tsx')) continue;
      const content = fs.readFileSync(file, 'utf8');
      const rel = path.relative(srcRoot, file);

      const colorMatch = content.match(forbiddenColorRe);
      if (colorMatch) {
        violations.push(`${rel}: forbidden color "${colorMatch[0]}"`);
      }

      const emojiMatch = content.match(emojiRe);
      if (emojiMatch) {
        violations.push(`${rel}: forbidden emoji "${emojiMatch[0]}"`);
      }

      const cssMatch = content.match(forbiddenCssRe);
      if (cssMatch) {
        violations.push(`${rel}: forbidden utility or dark lab token "${cssMatch[0]}"`);
      }
    }

    const forbiddenFontRe = new RegExp(`\\b(${['In' + 'ter', 'Rob' + 'oto', 'Ar' + 'ial'].join('|')})\\b`);
    const fontFiles = [
      path.join(repoRoot, 'index.html'),
      path.join(srcRoot, 'globals.css'),
      path.join(srcRoot, 'index.css'),
    ];
    for (const fontFile of fontFiles) {
      const content = fs.readFileSync(fontFile, 'utf8');
      const rel = path.relative(repoRoot, fontFile);
      const fontMatch = content.match(forbiddenFontRe);
      if (fontMatch) {
        violations.push(`${rel}: forbidden default font "${fontMatch[0]}"`);
      }
    }

    const indexHtml = fs.readFileSync(path.join(repoRoot, 'index.html'), 'utf8');
    expect(indexHtml).toContain('Onest');
    expect(indexHtml).toContain('JetBrains+Mono');

    const globalsCss = fs.readFileSync(path.join(srcRoot, 'globals.css'), 'utf8');
    expect(globalsCss).toContain('#F7F6F2');
    expect(globalsCss).not.toContain('#0F1115');
    expect(globalsCss).not.toContain('#161920');
    expect(globalsCss).not.toContain('lab-surface');
    expect(globalsCss).toContain('"Onest"');
    expect(globalsCss).toContain('"JetBrains Mono"');

    expect(violations).toEqual([]);
  });
});
