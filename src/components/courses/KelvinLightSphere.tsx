import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export const KELVIN_VERTEX_SHADER = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

export const KELVIN_FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_kelvin;
uniform float u_intensity;
uniform float u_scroll;

// Smooth analytical harmonic optical caustics (silky glass refraction, zero crater noise)
float opticalCaustic(vec3 n, float t) {
  vec3 q = n * 2.35;
  float w1 = sin(q.x * 1.45 + q.y * 0.95 + t * 0.65) * cos(q.z * 1.35 - q.y * 1.15 - t * 0.48);
  float w2 = sin(q.y * 1.85 - q.x * 1.25 - t * 0.52 + w1 * 0.65);
  float w3 = cos(q.x * 0.90 + q.z * 1.65 + t * 0.36 + w2 * 0.45);
  float band = 0.5 + 0.5 * (w1 * 0.42 + w2 * 0.36 + w3 * 0.22);
  return smoothstep(0.24, 0.88, band);
}

// Animated micro-dithering to keep 8-bit optical gradients completely smooth
float ditherNoise(vec2 fragCoord, float t) {
  vec2 p = mod(fragCoord, 256.0) + vec2(fract(t * 7.13) * 17.0, fract(t * 5.31) * 21.0);
  float n = fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  return n - 0.5;
}

void main() {
  vec2 res = max(u_resolution, vec2(1.0));
  vec2 uv01 = gl_FragCoord.xy / res;
  float aspect = res.x / res.y;

  // Continuous Kelvin spectrum: 1800K (#EA580C candle) -> 2700K (#F59E0B) -> 4000K (#F5F7FA / #334155 rim) -> 6500K-7500K (#0284C7 / #7DD3FC)
  vec3 emberCore = vec3(1.0000, 0.8902, 0.7216);
  vec3 emberMid  = vec3(0.9176, 0.3451, 0.0471);
  vec3 emberDeep = vec3(0.5882, 0.1843, 0.0235);

  vec3 warmCore = vec3(1.0000, 0.9529, 0.8392);
  vec3 warmMid  = vec3(0.9608, 0.6196, 0.0431);
  vec3 warmDeep = vec3(0.7059, 0.3255, 0.0353);

  vec3 neutCore = vec3(0.9961, 0.9961, 1.0000);
  vec3 neutMid  = vec3(0.8784, 0.9020, 0.9333);
  vec3 neutDeep = vec3(0.2000, 0.2549, 0.3333);

  vec3 coolCore = vec3(0.9294, 0.9765, 1.0000);
  vec3 coolMid  = vec3(0.0078, 0.5176, 0.7804);
  vec3 coolRim  = vec3(0.4902, 0.8275, 0.9882);
  vec3 coolDeep = vec3(0.0235, 0.3490, 0.5412);

  // Smooth continuous Kelvin interpolation across [1800K .. 7500K]
  float kClamped = clamp(u_kelvin, 1800.0, 7500.0);
  float tEmberToWarm = smoothstep(1800.0, 2700.0, kClamped);
  float tWarmToNeut  = smoothstep(2700.0, 4100.0, kClamped);
  float tNeutToCool  = smoothstep(4100.0, 6800.0, kClamped);

  vec3 coreColor = mix(mix(mix(emberCore, warmCore, tEmberToWarm), neutCore, tWarmToNeut), coolCore, tNeutToCool);
  vec3 bodyColor = mix(mix(mix(emberMid, warmMid, tEmberToWarm), neutMid, tWarmToNeut), coolMid, tNeutToCool);
  vec3 deepColor = mix(mix(mix(emberDeep, warmDeep, tEmberToWarm), neutDeep, tWarmToNeut), coolDeep, tNeutToCool);
  vec3 rimGlow   = mix(mix(mix(emberMid, warmMid, tEmberToWarm), vec3(0.9608, 0.9686, 0.9804), tWarmToNeut), coolRim, tNeutToCool);
  vec3 haloColor = mix(mix(mix(emberMid, warmMid, tEmberToWarm), vec3(0.3882, 0.4549, 0.5451), tWarmToNeut), coolRim, tNeutToCool);

  // Centered aspect-corrected coordinates with gentle pointer & scroll parallax
  vec2 p = (uv01 - 0.5) * 2.0;
  p.x *= aspect;

  float minExtent = min(aspect, 1.0);
  float scrollShift = clamp(u_scroll, -1.0, 1.0) * 0.075 * minExtent;
  vec2 mouseShift = u_mouse * (0.055 * minExtent);
  vec2 center = vec2(mouseShift.x, mouseShift.y + scrollShift);
  float radius = minExtent * 0.66;

  vec2 rel = p - center;
  float dist = length(rel);

  // Smooth edge-fade mask guarantees zero rectangular seam on Light Studio #F7F6F2
  float edgeX = smoothstep(0.0, 0.12, uv01.x) * smoothstep(0.0, 0.12, 1.0 - uv01.x);
  float edgeY = smoothstep(0.0, 0.12, uv01.y) * smoothstep(0.0, 0.12, 1.0 - uv01.y);
  float borderMask = edgeX * edgeY;

  float t = mod(u_time, 600.0) * 0.55;

  // Soft external optical halo & grounded contact shadow
  float sdf = max(dist - radius, 0.0);
  float outerHalo = exp(-sdf * 4.4) * smoothstep(radius * 1.72, radius * 0.78, dist);
  float innerHalo = exp(-sdf * 11.0) * smoothstep(radius * 1.28, radius * 0.85, dist);

  // Subtle floor shadow cast beneath the optical sphere for studio depth
  vec2 shadowRel = (p - (center + vec2(0.02, -radius * 0.98))) / vec2(radius * 0.86, radius * 0.22);
  float shadowMask = exp(-dot(shadowRel, shadowRel) * 2.1) * smoothstep(0.0, 0.18, radius * 1.15 - abs(p.x - center.x));

  vec3 col = haloColor;
  float alpha = (outerHalo * 0.22 + innerHalo * 0.18) * u_intensity * borderMask;

  // Blend subtle warm-graphite studio shadow beneath the sphere
  vec3 shadowCol = vec3(0.0667, 0.0745, 0.0902);
  float shadowAlpha = shadowMask * 0.12 * borderMask;
  float outAlpha = alpha + shadowAlpha * (1.0 - alpha);
  col = outAlpha > 0.0001 ? (col * alpha + shadowCol * shadowAlpha * (1.0 - alpha)) / outAlpha : col;
  alpha = outAlpha;

  // Analytical ray-sphere optical glass lens intersection
  float aa = max(2.2 / min(res.x, res.y), 0.008);
  float sphereMask = smoothstep(radius + aa, radius - aa, dist);

  if (sphereMask > 0.001) {
    vec2 normXY = rel / max(radius, 0.001);
    float r2 = dot(normXY, normXY);
    float z = sqrt(max(0.0, 1.0 - r2));
    vec3 N = normalize(vec3(normXY, z));
    vec3 V = vec3(0.0, 0.0, 1.0);

    // Primary upper-left studio softbox key light + lower-right refractive caustic focus
    vec3 L1 = normalize(vec3(-0.42 + u_mouse.x * 0.34, 0.50 + u_mouse.y * 0.30, 0.76));
    vec3 L2 = normalize(vec3(0.46 - u_mouse.x * 0.22, -0.48 - u_mouse.y * 0.18, 0.72));

    // Smooth internal optical refraction caustics
    vec3 refrDir = normalize(vec3(normXY * 0.68, z));
    float causticA = opticalCaustic(refrDir, t);
    float causticB = opticalCaustic(vec3(-refrDir.y, refrDir.x, refrDir.z) * 1.15, t * 0.82 + 1.4);
    float caustic = clamp(causticA * 0.62 + causticB * 0.38, 0.0, 1.0);

    // Volumetric lens thickness & subsurface core glow
    float thickness = pow(max(z, 0.0001), 0.72);
    float keyDiffuse = clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0);
    float causticPool = pow(max(dot(N, L2), 0.0001), 2.4) * (0.55 + 0.45 * caustic);

    // Fresnel refractive glass rim (cubic + sharp grazing edge)
    float f = clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0);
    float fresnel = f * f * f;
    float edgeBevel = smoothstep(0.56, 0.93, f);
    float crispRim = pow(max(f, 0.0001), 4.6);

    // Dual studio specular highlights: sharp softbox catchlight + silky secondary counter-glint
    vec3 H1 = normalize(L1 + V);
    float specSharp = pow(max(dot(N, H1), 0.0001), 64.0) * 0.92;
    float specSoft  = pow(max(dot(N, H1), 0.0001), 11.0) * 0.26;
    vec3 H2 = normalize(L2 + V);
    float specCounter = pow(max(dot(N, H2), 0.0001), 28.0) * 0.22;

    // Compose glass sphere interior: luminous core -> optical body -> sculptural rim depth
    vec3 glassCol = mix(deepColor, bodyColor, 0.34 + 0.66 * keyDiffuse);
    glassCol = mix(glassCol, coreColor, thickness * (0.56 + 0.26 * caustic));

    // Internal focused caustic bloom at opposite side of lens
    glassCol += mix(coreColor, rimGlow, 0.42) * causticPool * 0.52;

    // Subtle dark-graphite optical edge bevel so 4000K neutral crystal stays sculptural on #F7F6F2
    glassCol = mix(glassCol, deepColor * 0.88, edgeBevel * 0.48);

    // Crisp luminous Fresnel glass rim + specular catchlights
    glassCol += rimGlow * fresnel * 0.52;
    glassCol += vec3(1.0) * (specSharp + specSoft + specCounter + crispRim * 0.38);

    // Gentle optical highlight compression preserving purity of core
    glassCol = clamp(glassCol * (0.94 + 0.08 * u_intensity), 0.0, 1.0);

    // Translucent crystal interior (slightly more opaque at rim, airy near center)
    float sphereAlpha = mix(0.88, 0.99, fresnel) * borderMask;

    col = mix(col, glassCol, sphereMask);
    alpha = mix(alpha, sphereAlpha, sphereMask);
  }

  // Micro-dither applied strictly where visible
  float grain = ditherNoise(gl_FragCoord.xy, u_time) * 0.012 * alpha;
  col = clamp(col + vec3(grain), 0.0, 1.0);
  alpha = clamp(alpha, 0.0, 1.0);

  // Premultiplied alpha output for clean compositing onto Light Studio #F7F6F2
  gl_FragColor = vec4(col * alpha, alpha);
}
`;

export interface KelvinLightSphereProps {
  kelvin?: number;
  intensity?: number;
  className?: string;
}

function clampKelvin(k: number): number {
  return Math.max(1800, Math.min(7500, k));
}

function clampIntensity(v: number): number {
  return Math.max(0.6, Math.min(1.3, v));
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function buildLightStudioFallbackStyle(kelvin: number, intensity: number) {
  const clamped = clampKelvin(kelvin);
  const isEmber = clamped < 2350;
  const isWarm = clamped >= 2350 && clamped < 3500;
  const isCool = clamped > 4600;

  const core = isEmber ? '#FFEDD5' : isWarm ? '#FFF7E6' : isCool ? '#E0F2FE' : '#FFFFFF';
  const body = isEmber ? '#EA580C' : isWarm ? '#F59E0B' : isCool ? '#0284C7' : '#CBD5E1';
  const rim = isEmber ? '#9A3412' : isWarm ? '#B45309' : isCool ? '#0369A1' : '#334155';
  const halo = isEmber
    ? `rgba(234, 88, 12, ${(0.24 * intensity).toFixed(3)})`
    : isWarm
      ? `rgba(245, 158, 11, ${(0.24 * intensity).toFixed(3)})`
      : isCool
        ? `rgba(2, 132, 199, ${(0.20 * intensity).toFixed(3)})`
        : `rgba(51, 65, 85, ${(0.12 * intensity).toFixed(3)})`;

  return {
    halo,
    sphereBackground: [
      'radial-gradient(circle at 34% 28%, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.28) 22%, rgba(255,255,255,0) 44%)',
      `radial-gradient(circle at 66% 72%, ${core}CC 0%, rgba(255,255,255,0) 46%)`,
      `radial-gradient(circle at 46% 42%, ${core} 0%, ${body} 62%, ${rim} 100%)`,
    ].join(', '),
    rimBorder: isEmber
      ? 'rgba(154, 52, 18, 0.30)'
      : isWarm
        ? 'rgba(180, 83, 9, 0.28)'
        : isCool
          ? 'rgba(3, 105, 161, 0.28)'
          : 'rgba(51, 65, 85, 0.30)',
  };
}

export function KelvinLightSphere({
  kelvin = 2700,
  intensity = 1.0,
  className,
}: KelvinLightSphereProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetKelvinRef = useRef<number>(clampKelvin(kelvin));
  const targetIntensityRef = useRef<number>(clampIntensity(intensity));
  const repaintStaticRef = useRef<(() => void) | null>(null);
  const [useFallback, setUseFallback] = useState(false);

  targetKelvinRef.current = clampKelvin(kelvin);
  targetIntensityRef.current = clampIntensity(intensity);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const hasFinePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: fine)').matches;

    let rafId = 0;
    let isVisible = true;
    let isDisposed = false;
    let currentKelvin = targetKelvinRef.current;
    let currentIntensity = targetIntensityRef.current;
    let mouseX = 0;
    let mouseY = 0;
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentScroll = 0;
    let targetScroll = 0;
    let elapsedSec = 6.0;
    let lastTs = 0;

    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let vertShader: WebGLShader | null = null;
    let fragShader: WebGLShader | null = null;
    let buffer: WebGLBuffer | null = null;
    let uResolution: WebGLUniformLocation | null = null;
    let uTime: WebGLUniformLocation | null = null;
    let uMouse: WebGLUniformLocation | null = null;
    let uKelvin: WebGLUniformLocation | null = null;
    let uIntensity: WebGLUniformLocation | null = null;
    let uScroll: WebGLUniformLocation | null = null;

    const disposeGl = () => {
      if (!gl) return;
      if (buffer) {
        gl.deleteBuffer(buffer);
        buffer = null;
      }
      if (program) {
        gl.deleteProgram(program);
        program = null;
      }
      if (vertShader) {
        gl.deleteShader(vertShader);
        vertShader = null;
      }
      if (fragShader) {
        gl.deleteShader(fragShader);
        fragShader = null;
      }
    };

    const resizeCanvas = () => {
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      if (gl) {
        gl.viewport(0, 0, width, height);
      }
    };

    const initGl = (): boolean => {
      disposeGl();
      let ctx: WebGLRenderingContext | null = null;
      try {
        ctx =
          (canvas.getContext('webgl', {
            alpha: true,
            premultipliedAlpha: true,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: 'low-power',
            preserveDrawingBuffer: false,
          }) as WebGLRenderingContext | null) ??
          (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
      } catch {
        ctx = null;
      }

      if (!ctx) {
        setUseFallback(true);
        return false;
      }

      gl = ctx;
      vertShader = compileShader(gl, gl.VERTEX_SHADER, KELVIN_VERTEX_SHADER);
      fragShader = compileShader(gl, gl.FRAGMENT_SHADER, KELVIN_FRAGMENT_SHADER);
      if (!vertShader || !fragShader) {
        disposeGl();
        setUseFallback(true);
        return false;
      }

      program = gl.createProgram();
      if (!program) {
        disposeGl();
        setUseFallback(true);
        return false;
      }

      gl.attachShader(program, vertShader);
      gl.attachShader(program, fragShader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        disposeGl();
        setUseFallback(true);
        return false;
      }

      buffer = gl.createBuffer();
      if (!buffer) {
        disposeGl();
        setUseFallback(true);
        return false;
      }

      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW,
      );

      const posLoc = gl.getAttribLocation(program, 'a_position');
      if (posLoc < 0) {
        disposeGl();
        setUseFallback(true);
        return false;
      }

      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      uResolution = gl.getUniformLocation(program, 'u_resolution');
      uTime = gl.getUniformLocation(program, 'u_time');
      uMouse = gl.getUniformLocation(program, 'u_mouse');
      uKelvin = gl.getUniformLocation(program, 'u_kelvin');
      uIntensity = gl.getUniformLocation(program, 'u_intensity');
      uScroll = gl.getUniformLocation(program, 'u_scroll');

      if (typeof gl.clearColor === 'function') {
        gl.clearColor(0, 0, 0, 0);
      }

      setUseFallback(false);
      resizeCanvas();
      return true;
    };

    const drawFrame = () => {
      if (!gl || !program || gl.isContextLost()) return;
      if (typeof gl.clear === 'function' && gl.COLOR_BUFFER_BIT) {
        gl.clear(gl.COLOR_BUFFER_BIT);
      }
      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsedSec);
      gl.uniform2f(uMouse, mouseX, mouseY);
      gl.uniform1f(uKelvin, currentKelvin);
      gl.uniform1f(uIntensity, currentIntensity);
      if (uScroll) {
        gl.uniform1f(uScroll, currentScroll);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTs = 0;
    };

    const tick = (ts: number) => {
      if (isDisposed || !isVisible || !gl || !program) {
        rafId = 0;
        return;
      }
      if (lastTs > 0) {
        const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
        elapsedSec = (elapsedSec + dt) % 600.0;
      }
      lastTs = ts;

      if (!hasFinePointer) {
        targetMouseX = Math.sin(elapsedSec * 0.28) * 0.28;
        targetMouseY = Math.cos(elapsedSec * 0.22) * 0.22;
      }

      mouseX += (targetMouseX - mouseX) * 0.045;
      mouseY += (targetMouseY - mouseY) * 0.045;
      currentScroll += (targetScroll - currentScroll) * 0.08;
      currentKelvin += (targetKelvinRef.current - currentKelvin) * 0.07;
      currentIntensity += (targetIntensityRef.current - currentIntensity) * 0.07;

      drawFrame();
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (isDisposed || !gl || !program || prefersReducedMotion || !isVisible) return;
      if (!rafId) {
        lastTs = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (!hasFinePointer || !container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = 1 - ((e.clientY - rect.top) / rect.height) * 2;
      targetMouseX = Math.max(-1, Math.min(1, nx));
      targetMouseY = Math.max(-1, Math.min(1, ny));
    };

    const onScroll = () => {
      if (typeof window === 'undefined') return;
      const vh = Math.max(window.innerHeight || 800, 600);
      targetScroll = Math.max(-1, Math.min(1, window.scrollY / vh));
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stopLoop();
      setUseFallback(true);
    };

    const onContextRestored = () => {
      if (isDisposed) return;
      if (initGl()) {
        drawFrame();
        startLoop();
      }
    };

    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isVisible = entry.isIntersecting;
          if (isVisible) {
            if (prefersReducedMotion) {
              drawFrame();
            } else {
              startLoop();
            }
          } else {
            stopLoop();
          }
        },
        { threshold: 0.01 },
      );
      io.observe(container);
    }

    const ro = new ResizeObserver(() => {
      resizeCanvas();
      if (prefersReducedMotion) {
        drawFrame();
      }
    });
    ro.observe(container);

    if (hasFinePointer && !prefersReducedMotion) {
      window.addEventListener('mousemove', onMouseMove, { passive: true });
    }
    if (!prefersReducedMotion) {
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    const ready = initGl();
    if (ready) {
      repaintStaticRef.current = () => {
        if (!prefersReducedMotion) return;
        const nextK = targetKelvinRef.current;
        const nextI = targetIntensityRef.current;
        if (nextK === currentKelvin && nextI === currentIntensity) return;
        currentKelvin = nextK;
        currentIntensity = nextI;
        drawFrame();
      };
      drawFrame();
      if (!prefersReducedMotion) {
        startLoop();
      }
    }

    return () => {
      isDisposed = true;
      repaintStaticRef.current = null;
      stopLoop();
      if (io) io.disconnect();
      ro.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('scroll', onScroll);
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
      disposeGl();
    };
  }, []);

  useEffect(() => {
    if (useFallback) return;
    repaintStaticRef.current?.();
  }, [kelvin, intensity, useFallback]);

  const roundedKelvin = Math.round(clampKelvin(kelvin));
  const fallbackStyle = buildLightStudioFallbackStyle(kelvin, intensity);

  return (
    <div
      ref={containerRef}
      data-kelvin={roundedKelvin}
      aria-hidden="true"
      className={cn(
        'pointer-events-none relative h-full w-full overflow-hidden',
        className,
      )}
    >
      <canvas
        ref={canvasRef}
        data-testid="kelvin-sphere-canvas"
        className={cn('block h-full w-full', useFallback && 'hidden')}
      />

      {useFallback && (
        <div
          data-testid="kelvin-sphere-fallback"
          className="absolute inset-0 flex items-center justify-center"
        >
          <div
            className="relative flex aspect-square w-[66%] max-w-[340px] items-center justify-center rounded-full transition-all duration-300"
            style={{
              background: fallbackStyle.sphereBackground,
              border: `1px solid ${fallbackStyle.rimBorder}`,
              boxShadow: `0 28px 64px -20px ${fallbackStyle.halo}, inset 0 -10px 24px rgba(17,19,23,0.14)`,
            }}
          >
            <span
              className="pointer-events-none absolute top-[14%] left-[18%] h-[22%] w-[34%] -rotate-18 rounded-full bg-white/75"
              style={{ filter: 'blur(4px)' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
