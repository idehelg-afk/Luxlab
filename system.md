# LuxLab Design System v4 (`system.md`)

## 1. Visual Direction: Brilliant.org Tactile + Cinematic WebGL Kelvin Sphere

LuxLab v4 pairs **Brilliant.org tactile physicality** (solid 3D button lips, vertical learning path with SVG progress medallions, spring `motion/react` transitions) and a **pure WebGL Kelvin light sphere** (`KelvinLightSphere.tsx`) on matte graphite `#0E1012` with the **illustrated Reigns card simulator** across Desktop (`1440×900`) and Mobile (`390×844`).

### Hard Anti-Slop Design Guardrails (Enforced by Automated Tests)
- **Strict Kelvin color discipline:** zero banned hues (`#FFB347` 2700K, `#F5F7FA` 4000K, `#7DD3FC` 6500K, restrained `#2FD08F` success, `#E5534B` error).
- **Zero glassmorphism & zero SaaS shadows:** 0 `backdrop-blur`, 0 blurred color blobs (`blur-3xl/2xl/xl/lg`), 0 soft blurred drop-shadows (`shadow-md/lg/xl/2xl`, colored glow shadows). Depth comes exclusively from matte surface contrast (`#0E1012` → `#14171B` → `#1B1F26`), crisp `1px` hairlines (`rgba(255,255,255,0.09)`), and solid tactile 3D lips (`border-b-[3px]`).
- **Zero gradient text (`bg-clip-text`, `text-transparent`):** headings are solid high-contrast `#F5F7FA`.
- **Zero card-in-card nesting:** maximum 1 container level; internal sections use `border-t`/`divide-y` hairlines only.
- **Editorial typography:** `Space Grotesk` (display) + `Golos Text` (Cyrillic-first body) + `JetBrains Mono` (`tabular-nums` on every numeric readout). Zero default `Inter`/`Roboto`/`Arial`.
- **Zero emoji, single icon family:** `lucide-react` with uniform `strokeWidth={1.75}`, plus real photometric SVG diagrams and WebGL `KelvinLightSphere`.
- **Restrained motion:** global `<MotionConfig reducedMotion="user">`, 0 `animate-bounce`, 0 `animate-pulse`, 0 `hover:scale-105`.

---

## 2. Color Tokens (`src/index.css`)

### 2.1. Matte Graphite Surfaces & Typography

| Token | Value | Usage |
|---|---|---|
| `--surface-chassis` | `#0E1012` | Seamless matte graphite canvas & WebGL background |
| `--surface-panel` | `#14171B` | Cards (`.brilliant-card`), drawers, top bars |
| `--surface-card-elevated` | `#1B1F26` | Interactive option tiles, secondary 3D buttons, active tabs |
| `--border-hairline` | `rgba(255, 255, 255, 0.09)` | Crisp 1px card edges and internal hairline dividers |
| `--border-reticle` | `rgba(255, 255, 255, 0.16)` | Interactive hover borders and drawer rims |
| `--text-primary` | `#F5F7FA` | Primary headings, prompts, key metrics |
| `--text-secondary` | `#B8C1CC` | Descriptions, explanations, secondary labels |
| `--text-muted` | `#8490A0` | Subtle metadata and axis captions |

### 2.2. Kelvin Scale Accents & Reigns Palette

| Token | Hex | Meaning |
|---|---|---|
| `--kelvin-warm` / `--accent-primary` | `#FFB347` | 2700K warm core, primary CTA (hover `#FFC46B`, 3D lip `#A86A14`, ink `#0E1012`) |
| `--kelvin-neutral` | `#F5F7FA` | 4000K neutral white sphere core & display ink |
| `--kelvin-cool` / `--accent-cyan` | `#7DD3FC` | 6500K Fresnel rim, photometry readouts, lesson progress |
| `--status-ok` | `#2FD08F` | Verified answers, mastered modules, unlocked artifacts |
| `--status-crit` | `#E5534B` | Errors, streak flame, mistake indicators |
| `--reigns-parchment` | `#E8CE97` / `#F2DFB4` | High-contrast central Reigns play column |
| `--reigns-wood` | `#382815` / `#24190C` | Reigns header/footer bars and tactile choice buttons |
| `--reigns-ink` | `#1C1917` | High-contrast ink on parchment |

---

## 3. Core Components

### 3.1. Pure WebGL `KelvinLightSphere` (`src/components/courses/KelvinLightSphere.tsx`)
- Pure `<canvas>` + GLSL ES 1.00 shaders (`KELVIN_VERTEX_SHADER`, `KELVIN_FRAGMENT_SHADER`), zero 3D libraries.
- Ray-sphere analytical intersection + subsurface scatter + 4-octave 3D Simplex FBM internal caustics + 6500K Fresnel rim + film-grain dithering (`0.015`) + smooth border fade to `#0E1012` (zero canvas seams).
- Performance & accessibility: `dpr <= 1.5`, `ResizeObserver`, `IntersectionObserver` pause off-screen, `prefers-reduced-motion` single static frame, cursor parallax with `lerp = 0.03` on fine pointers (autonomous drift on touch), `webglcontextlost`/`restored` recovery, and graceful CSS `radial-gradient` fallback (`data-testid="kelvin-sphere-fallback"`).

### 3.2. Brilliant Hero & Live Sandbox (`OpticalBenchHero.tsx`)
- Open `#0E1012` hero backed by `KelvinLightSphere` + protective text-zone vignette.
- Left column: left-aligned `Space Grotesk` display heading, module progress, tactile 3D CTAs (`.btn-tactile-primary` / `.btn-tactile-secondary`), and `2700K / 4000K / 6500K` preset chips.
- Right column: single matte `.brilliant-card` with hairline-separated top **interactive *Reigns* Kelvin dilemma** (`data-testid="hero-reigns-demo"`, `drag="x"` + `2700K`/`6500K` buttons live-driving sphere temperature) and bottom **compact photometric bench $E_0 = I/r^2$**.

### 3.3. Brilliant Learning Path (`CourseMapScreen.tsx`)
- Collapsible «Задания дня» bar (`aria-expanded="false"` by default) revealing hairline-divided `DailyQuestsPanel`.
- 5 Kelvin-tinted course tabs (`role="tablist"` / `role="tab"`) with spring `layoutId="active-course-tab"`.
- Vertical **Learning Path (`data-testid="learning-path"`)**: continuous luminous track, SVG progress ring medallions, flat single-level module cards with tactile 3D buttons, and dedicated **Reigns checkpoint nodes** directly on the path (preserving `90 лк` early unlock).

### 3.4. Navigation, Lessons, Profile & Reigns
- `DesktopHeader`, `TopInstrumentBar`, `BottomNav`: solid matte `#0E1012` with spring `layoutId` active indicators.
- `LessonRunner` & `QuestionRenderers`: tactile 3D option tiles (`border-b-[3px]`, physical press), spring combo badge, keyboard shortcuts (`1–4`, `Enter`), hairline-structured `FeedbackDrawer`.
- `ProfileScreen`, `ArtifactsVault`, `ActivityHeatmap`, `LeagueLeaderboard`: matte `#0E1012`/`#14171B` with flat top-level cards (zero nested boxes).
- `ReignsScreen`, `ScaleMeters`, `SwipeCardDeck`, `ReignsArtwork`: preserves the colorful illustrated backdrops, 27 character portraits, and parchment play column while removing blur and soft-shadow utilities.
