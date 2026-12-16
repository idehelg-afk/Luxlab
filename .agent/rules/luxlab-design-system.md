# LuxLab Design System Rules (`v5` — Light Studio + Dark Optical Lab)

## 1. Visual Split & Surfaces
- **Light Studio Base** (App Shell, Home Hero, Courses Bento, Course Module Map, Lesson Trainer, Profile & Leagues, Glossary):
  - Canvas background: `#F7F6F2` (warm alabaster, `--surface-canvas`)
  - Elevated surface / cards: `#FFFFFF` (`--surface-card`), subtle secondary surface `#EFECE4` (`--surface-subtle`)
  - Hairline borders: `1px solid rgba(17, 19, 23, 0.08)` (`--border-hairline`), interactive hover `rgba(17, 19, 23, 0.16)`
  - Soft studio shadow: `0 1px 2px rgba(17, 19, 23, 0.04), 0 10px 28px -14px rgba(17, 19, 23, 0.10)`
  - Typography colors: primary `#111317`, secondary `#5A6270`, muted `#8B93A1`
- **Dark Optical Laboratory** (Home Optical Laboratory section, Fullscreen *Reigns* Simulator, dark optical/KSS diagrams):
  - Canvas background: `#0F1115` (`--lab-canvas`)
  - Surfaces / cards: `#161920` (`--lab-card`), elevated `#1D222B` (`--lab-card-elevated`)
  - Borders: `1px solid rgba(255, 255, 255, 0.09)` (`--lab-border`)
  - Text: primary `#F3F5F8`, secondary `#A9B2C0`, muted `#788294`

## 2. Strict Kelvin Accent Palette
Forbidden: purple, violet, indigo, fuchsia, pink, rose, acid neon gradients, and Unicode emojis in UI chrome (use `lucide-react` with `strokeWidth={1.75}`).
- **2700K (Warm Amber):** `#F59E0B` (hover `#D97706` on light / `#FBBF24` on dark) — primary CTAs, streak, Lux currency.
- **4000K (Studio Neutral):** `#111317` (light surface) / `#F3F5F8` (dark surface).
- **6500K (Daylight Science):** `#0284C7` (light surface) / `#7DD3FC` (dark surface) — formulas, KSS, photometric telemetry.
- **Semantic Statuses:**
  - Correct / Safe: `#16A34A` (light) / `#4ADE80` (dark)
  - Error / Risk: `#DC2626` (light) / `#F87171` (dark)

## 3. Typography & Numeric Discipline
- **UI & Display:** `"Onest"`, system sans fallback (full Cyrillic coverage). Hero display headlines use `clamp(2.5rem, 5vw, 4.75rem)`, `tracking-[-0.035em]`, `leading-[1.02]`.
- **Technical / Formulas / Telemetry:** `"JetBrains Mono"` with `.tabular-nums` (`font-variant-numeric: tabular-nums`) on every counter, Kelvin readout, illuminance value, XP, Lux, and timer.
- Never load `Inter`, `Roboto`, or `Arial` as design fonts.

## 4. Fluid Full-Screen Layout Rules (Desktop + Mobile PWA)
- **Desktop (`1280px–1920px+`):** Fluid container `w-full max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-12`. Never squeeze screens into a narrow centered `max-w-4xl` column; fill desktop width purposefully with 2-column split-screens, 3-zone simulator layouts, and asymmetric Bento grids.
- **Interactive Full-Viewport Screens:** Lesson Trainer (`min-h-[100dvh]`) and *Reigns* Simulator (`min-h-[calc(100dvh-64px)]` desktop / `100dvh` mobile) occupy full viewport height cleanly.
- **Mobile (`390×844` PWA):** Zero horizontal overflow (`overflow-x: clip`), `env(safe-area-inset-bottom)` support, compact top instrument header, fixed bottom thumb-zone tab bar with `layoutId` pill.

## 5. Motion & Accessibility
- Global `<MotionConfig reducedMotion="user">`.
- `Lenis` inertial smooth scroll on content views only; auto-disabled on `prefers-reduced-motion: reduce` and paused when drawers/modals, Lesson Trainer, or *Reigns* are active.
- WebGL `KelvinLightSphere` renders a smooth optical glass lens (no cratered moon noise) with `alpha: true`, Fresnel rim, smooth caustics, `IntersectionObserver` pause, `dpr <= 1.5`, single static frame under reduced motion, and CSS fallback.
