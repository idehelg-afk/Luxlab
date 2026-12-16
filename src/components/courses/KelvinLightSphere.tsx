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

// 3D Simplex Noise (Ashima Arts / Gustavson) — GLSL ES 1.00 safe
vec4 permute(vec4 x) {
  return mod(((x * 34.0) + 1.0) * x, 289.0);
}

vec4 taylorInvSqrt(vec4 r) {
  return 1.79284291400159 - 0.85373472095314 * r;
}

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod(i, 289.0);
  vec4 p = permute(
    permute(
      permute(i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0)
    )
    + i.x + vec4(0.0, i1.x, i2.x, 1.0)
  );

  float n_ = 1.0 / 7.0;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

// 4-octave FBM with constant loop bounds for ES 1.00 compatibility
float fbm(vec3 p) {
  float value = 0.0;
  float amp = 0.5;
  float freq = 1.0;
  for (int i = 0; i < 4; i++) {
    value += amp * snoise(p * freq);
    p = vec3(
      p.x * 0.80 - p.z * 0.60,
      p.y + 0.17,
      p.x * 0.60 + p.z * 0.80
    );
    freq *= 2.04;
    amp *= 0.5;
  }
  return value;
}

// Animated film-grain dithering to eliminate dark-background banding (mediump-safe)
float ditherNoise(vec2 fragCoord, float t) {
  vec2 p = mod(fragCoord, 256.0) + vec2(fract(t * 7.13) * 19.0, fract(t * 5.31) * 23.0);
  float n = fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
  return (n - 0.5);
}

void main() {
  vec2 res = max(u_resolution, vec2(1.0));
  vec2 uv01 = gl_FragCoord.xy / res;
  float aspect = res.x / res.y;

  // Matte graphite canvas #0E1012
  vec3 bg = vec3(0.0549, 0.0627, 0.0706);

  // Strict Kelvin palette: 2700K (#FFB347), 4000K (#F5F7FA), 6500K (#7DD3FC)
  vec3 warm2700 = vec3(1.0000, 0.7020, 0.2784);
  vec3 neutral4000 = vec3(0.9608, 0.9686, 0.9804);
  vec3 cool6500 = vec3(0.4902, 0.8275, 0.9882);

  // Normalized Kelvin parameter k in [0.0 (2700K) .. 1.0 (6500K)]
  float k = clamp((u_kelvin - 2700.0) / 3800.0, 0.0, 1.0);
  float tWarm = smoothstep(0.0, 0.42, k);
  float tCool = smoothstep(0.36, 1.0, k);

  vec3 coreColor = mix(warm2700, neutral4000, tWarm * 0.72);
  coreColor = mix(coreColor, cool6500, tCool * 0.78);

  vec3 midColor = mix(warm2700, cool6500, smoothstep(0.12, 0.88, k));
  vec3 rimColor = mix(mix(neutral4000, cool6500, 0.68), cool6500, k);

  // Centered aspect-corrected coordinates
  vec2 p = (uv01 - 0.5) * 2.0;
  p.x *= aspect;

  // Adaptive sphere placement: open right stage on desktop, open top showcase on mobile
  float minExtent = min(aspect, 1.0);
  vec2 center = aspect > 1.1
    ? vec2(0.46 * aspect, 0.0)
    : vec2(0.0, 0.46);
  float radius = aspect > 1.1 ? 0.68 : minExtent * 0.52;

  // Gentle damped parallax offset from pointer/drift
  vec2 mouseOffset = u_mouse * (0.12 * minExtent);
  vec2 rel = p - (center + mouseOffset * 0.32);
  float dist = length(rel);

  // Soft edge-fading mask guaranteeing zero seam at canvas borders
  float borderFadeX = smoothstep(0.0, 0.08, uv01.x) * smoothstep(0.0, 0.08, 1.0 - uv01.x);
  float borderFadeY = smoothstep(0.0, 0.08, uv01.y) * smoothstep(0.0, 0.08, 1.0 - uv01.y);
  float borderMask = borderFadeX * borderFadeY;

  float t = mod(u_time, 600.0) * 0.18;

  // External optical SDF halo smoothly fading to 0.0 well inside canvas
  float sdf = max(dist - radius, 0.0);
  float outerHalo = exp(-sdf * 2.8) * smoothstep(radius * 2.25, radius * 0.68, dist);
  float nearHalo = exp(-sdf * 7.2) * smoothstep(radius * 1.55, radius * 0.72, dist);

  vec3 haloTint = mix(midColor, cool6500, 0.32 + 0.38 * k);
  vec3 col = bg;
  col += haloTint * outerHalo * 0.34 * u_intensity * borderMask;
  col += mix(coreColor, rimColor, 0.42) * nearHalo * 0.38 * u_intensity * borderMask;

  // Ray-sphere analytical intersection & frosted glass optical caustics
  float sphereMask = smoothstep(radius + 0.016, radius - 0.012, dist);
  if (sphereMask > 0.001) {
    vec2 normXY = rel / max(radius, 0.001);
    float r2 = dot(normXY, normXY);
    float z = sqrt(max(0.0, 1.0 - r2));
    vec3 N = normalize(vec3(normXY, z));
    vec3 V = vec3(0.0, 0.0, 1.0);

    // Movable internal photometric filament light vector
    vec3 L = normalize(vec3(-0.32 + u_mouse.x * 0.55, 0.34 + u_mouse.y * 0.45, 0.85));

    // Slow hypnotic 3D FBM caustics flowing inside the sphere
    vec3 samplePos = N * 1.75 + vec3(t * 0.48, -t * 0.34, t * 0.28);
    float flowA = fbm(samplePos);
    float flowB = fbm(samplePos * 1.48 + vec3(flowA * 0.88, t * 0.24, -flowA * 0.65));
    float caustic = smoothstep(-0.32, 0.66, flowB);

    // Subsurface volumetric thickness & scattering (NaN-safe pow bases)
    float thickness = pow(max(z, 0.0001), 0.82);
    float scatter = clamp(dot(N, L) * 0.5 + 0.5, 0.0, 1.0);
    float coreGlow = pow(max(thickness, 0.0001), 1.45) * (0.64 + 0.36 * caustic);

    // Fresnel rim light in 6500K spectrum (NaN-safe cubic)
    float f = clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0);
    float fresnel = f * f * f;

    // Specular soft frosted-glass sheen
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0001), 18.0) * 0.30;

    vec3 sphereCol = mix(bg * 1.35, midColor, 0.44 + 0.44 * scatter);
    sphereCol = mix(sphereCol, coreColor, coreGlow * 0.95);
    sphereCol += mix(warm2700, neutral4000, 0.45 + 0.45 * k) * caustic * thickness * 0.34;
    sphereCol += rimColor * fresnel * 1.05;
    sphereCol += neutral4000 * spec;

    // Subtle dark optical depth toward bottom-left rim
    float shade = 0.78 + 0.22 * scatter;
    sphereCol *= shade * u_intensity;

    col = mix(col, sphereCol, sphereMask * borderMask);
  }

  // Gentle soft tone compression strictly on added light so borders stay exact #0E1012
  vec3 addedLight = max(col - bg, vec3(0.0));
  col = bg + addedLight / (vec3(1.0) + addedLight * 0.28);

  // Film-grain dithering (intensity ~0.015) tapered cleanly to 0 at canvas borders
  float grain = ditherNoise(gl_FragCoord.xy, u_time) * 0.015 * borderMask;
  col = clamp(col + vec3(grain), 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

export interface KelvinLightSphereProps {
  kelvin?: number;
  intensity?: number;
  className?: string;
}

function clampKelvin(k: number): number {
  return Math.max(2700, Math.min(6500, k));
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

function buildFallbackGradient(kelvin: number, intensity: number): string {
  const k = (clampKelvin(kelvin) - 2700) / 3800;
  const warmAlpha = (0.34 - k * 0.24) * intensity;
  const coolAlpha = (0.12 + k * 0.26) * intensity;
  const coreHex = k < 0.35 ? '#FFB347' : k < 0.7 ? '#F5F7FA' : '#7DD3FC';

  return [
    `radial-gradient(circle at 72% 46%, ${coreHex}42 0%, rgba(255, 179, 71, ${warmAlpha.toFixed(3)}) 22%, rgba(125, 211, 252, ${coolAlpha.toFixed(3)}) 44%, rgba(14, 16, 18, 0) 70%)`,
    'radial-gradient(circle at 72% 46%, rgba(125, 211, 252, 0.14) 0%, rgba(14, 16, 18, 0) 56%)',
  ].join(', ');
}

export function KelvinLightSphere({
  kelvin = 3800,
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
    let elapsedSec = 12.0;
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
            alpha: false,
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

      setUseFallback(false);
      resizeCanvas();
      return true;
    };

    const drawFrame = () => {
      if (!gl || !program || gl.isContextLost()) return;
      gl.useProgram(program);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsedSec);
      gl.uniform2f(uMouse, mouseX, mouseY);
      gl.uniform1f(uKelvin, currentKelvin);
      gl.uniform1f(uIntensity, currentIntensity);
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
        targetMouseX = Math.sin(elapsedSec * 0.24) * 0.35;
        targetMouseY = Math.cos(elapsedSec * 0.19) * 0.25;
      }

      // Strong damping lerp = 0.03 for serene optical inertia
      mouseX += (targetMouseX - mouseX) * 0.03;
      mouseY += (targetMouseY - mouseY) * 0.03;
      currentKelvin += (targetKelvinRef.current - currentKelvin) * 0.06;
      currentIntensity += (targetIntensityRef.current - currentIntensity) * 0.06;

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
      canvas.removeEventListener('webglcontextlost', onContextLost, false);
      canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
      disposeGl();
    };
  }, []);

  // Re-render static single frame on kelvin/intensity changes when reduced-motion is active
  useEffect(() => {
    if (useFallback) return;
    repaintStaticRef.current?.();
  }, [kelvin, intensity, useFallback]);

  const roundedKelvin = Math.round(clampKelvin(kelvin));

  return (
    <div
      ref={containerRef}
      data-kelvin={roundedKelvin}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#0E1012]',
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
          className="absolute inset-0"
          style={{
            backgroundColor: '#0E1012',
            backgroundImage: buildFallbackGradient(kelvin, intensity),
            transition: 'background-image 300ms ease',
          }}
        />
      )}

      {/* Protective text-zone vignette — leaves right desktop stage & top mobile stage 100% unobstructed */}
      <div
        className="pointer-events-none absolute inset-0 hidden lg:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(14,16,18,0.82) 0%, rgba(14,16,18,0.44) 38%, rgba(14,16,18,0.0) 56%)',
        }}
      />
      <div
        className="pointer-events-none absolute inset-0 lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(14,16,18,0.0) 0%, rgba(14,16,18,0.0) 36%, rgba(14,16,18,0.62) 54%, rgba(14,16,18,0.88) 100%)',
        }}
      />
    </div>
  );
}
