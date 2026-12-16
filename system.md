# LuxLab Design System v2 (`system.md`)

## 1. Visual Direction: Tactile Photometric Studio + Engineering Card Deck

LuxLab v2 blends **Teenage Engineering × Braun × Brilliant.org**: precision optical bench hardware, crisp blueprint schematics, and a physical card deck across Wide Desktop, Laptop, Tablet, and Mobile viewports.

### Hard Design Guardrails
- **Zero purple/violet/fuchsia/indigo or neon "AI slop" gradients.** No blurred magenta/cyan blobs anywhere.
- **Zero emoji anywhere in UI chrome, labels, cards, badges, or leaderboards.** Only crisp geometric SVG (`lucide-react` at `1.75px` stroke and custom optical SVG schematics) plus `+` drafting registration marks.
- **Unified Industrial Palette (No Kelvin Button Recoloring):** the old `2700K / 4000K / 6500K` button-tinting toggle (`data-kelvin`) is retired in favor of a calibrated warm-tungsten amber primary signal and a live interactive **Photometric Optical Bench** on the home screen.
- **High-contrast ink on accent fills:** whenever `--accent-primary` (`#F5A623`) or `--accent-bright` (`#FFB84D`) is used as a fill, foreground text MUST be `#0A0C0F`.
- **Tabular numerals (`font-variant-numeric: tabular-nums`)** on every metric, lux/candela readout, XP counter, streak count, combo badge, gauge value, and slide citation.

---

## 2. Color Tokens

### 2.1. Anodized Studio Chassis & Tactile Surfaces

| Token | Hex | Usage |
|---|---|---|
| `--surface-chassis` | `#0A0C0F` | App viewport background (`.drafting-grid`), dark ink on amber fills |
| `--surface-panel` | `#11161E` | Recessed instrument trays, mobile bars, sidebar telemetry pods, drawers |
| `--surface-card` | `#161C26` | Tactile cards (`.tactile-card`), question tiles, Reigns card faces |
| `--surface-card-elevated` | `#1D2533` | Hovered/selected cards, active course cartridges |
| `--border-hairline` | `#252F3F` | 1px structural dividers, drafting grid lines, gauge tracks |
| `--border-reticle` | `#3B4A62` | Hover card rims, optical reticles, active drawer frame |
| `--text-primary` | `#F3F5F8` | Optical white headings, prompts, primary values |
| `--text-secondary` | `#9AA6B8` | Technical descriptions, explanations, secondary labels |
| `--text-muted` | `#647287` | Slide citations, calibration tick labels, keyboard hints |

### 2.2. Signal Accent & Semantic Instrument LEDs

| Token | Hex | Soft Tint | Meaning |
|---|---|---|---|
| `--accent-primary` | `#F5A623` | `rgba(245, 166, 35, 0.14)` | Primary CTA fill, active optical beam, Lux currency, combo multiplier |
| `--accent-bright` | `#FFB84D` | — | Hover state for primary amber controls |
| `--accent-ink` | `#0A0C0F` | — | High-contrast text/icon color over amber fills |
| `--status-ok` | `#2FD08F` | `rgba(47, 208, 143, 0.14)` | Verified answer, unlocked instrument clearance, healthy gauge (`25..75`) |
| `--status-warn` | `#F5A623` | `rgba(245, 166, 35, 0.14)` | Caution zone (`15..24` or `76..85`), mistake queue, retry step |
| `--status-crit` | `#F25F5C` | `rgba(242, 95, 92, 0.14)` | Incorrect answer, critical gauge (`<= 14` or `>= 86`), project failure |

---

## 3. Responsive Studio Architecture (`360px -> 1400px`)

- **Wide Desktop (`xl: >= 1280px`, `max-w-[1400px] mx-auto`):** 3-zone engineering studio:
  1. `DesktopSidebar` (`248px`, sticky `h-dvh`): LuxLab optical emblem, Engineer Rank progress (`01..05`), spring-animated section selector (`layoutId="desktop-nav-active"`), Glossary trigger (`23` SI terms), and shift telemetry ring (`5` daily tasks, Streak, Lux).
  2. Central Workspace (`minmax(0, 1fr)`): `OpticalBenchHero`, 5-column Course Cartridges with custom SVG schematics, and 2-column Bento grid of modules with embedded *Reigns* Boss-Cases.
  3. Right Sticky Telemetry Rail (`304px`): `DailyQuestsPanel` (3 daily contracts), Mistake Queue card, and Next Instrument Artifact preview.
- **Laptop (`lg: 1024px–1279px`):** 2-column layout (`DesktopSidebar 232px + Central Workspace 1fr`); `DailyQuestsPanel` collapses cleanly into a 3-card inline strip above the course cartridges.
- **Tablet (`md: 768px–1023px`):** `TopInstrumentBar` + 2-column grids for hero, modules, scenarios, and profile Bento cards + `BottomNav`.
- **Mobile (`< 768px`):** Compact `TopInstrumentBar` + single-column flow + `BottomNav` (`pb-safe`).
- **Drawers (`FeedbackDrawer`, `GlossaryDrawer`):** `max-w-md md:max-w-2xl` so technical explanations and formulas read comfortably on desktop monitors.

---

## 4. Typography & Tactile Surface Mechanics

- **Display (`--font-display`):** `'Space Grotesk', system-ui, sans-serif` — geometric engineering headings.
- **Body (`--font-sans`):** `'Inter', system-ui, sans-serif` — high-legibility Cyrillic scientific copy.
- **Technical / Readouts (`--font-mono`):** `'JetBrains Mono', ui-monospace, monospace` — formulas, units (`лм`, `лк`, `кд`, `Вт/ср`, `К`), IDs (`01.07`, `F-03.12`, `III-01-001`), slide tags (`Сл. 28`), and hotkey hints.
- **Specular Mechanical Edge:** `.tactile-card` uses `border: 1px solid #252F3F` and `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.07)` on a `.drafting-grid` (`32px × 32px` hairline grid).

---

## 5. Core Components & Interaction Specs

### 5.1. Interactive Photometric Optical Bench (`OpticalBenchHero`)
- Left half: current shift status, active recommended module with synchronous progress (`решено X из Y`), 1-click **«Продолжить смену»** CTA, and quick Mistake Review / Formula Trainer trigger.
- Right half: interactive SVG photometric bench (`Φ = 1200 лм`) reacting to pointer tilt (`-8°..+8°`) with live controls for **Beam Angle (`24° / 60° / 100°`)** and **Mounting Distance `r` (`1.5–4.0 м`)**, computing solid angle $\Omega = 2\pi(1-\cos(\alpha/2))$, luminous intensity $I = \Phi/\Omega$ (`кд`), nadir illuminance $E_0 = I/r^2$ (`лк`), and spot diameter $D = 2r\tan(\alpha/2)$ (`м`).

### 5.2. Lesson Runner, Combo Engine & Keyboard Shortcuts (`LessonRunner`)
- Centered `max-w-3xl` stage with live **Combo Streak** readout (`Серия: N`) and spring-animated multiplier badge (`КОМБО x1.5` at `3+`, `КОМБО x2.0` at `5+`).
- Safe desktop hotkeys: `[1–4]` selects options on `single_choice`, `true_false`, and `multiple_choice`; `[Enter]` submits or advances `FeedbackDrawer` (ignoring `e.repeat`, focused text inputs, and foreign dialogs).
- `FeedbackDrawer` strictly mounts only after answer submission.

### 5.3. Reigns Engineering Cockpit & 3D Card Stack (`ReignsScreen`, `SwipeCardDeck`)
- Scenario selection in a responsive `md:grid-cols-2 xl:grid-cols-3` grid with early Lux clearance (`90 лк`) or module unlock.
- Active gameplay on `lg:+` forms a **2-column cockpit**: 3-card physical stack (`SwipeCardDeck`) with corner `+` crosshairs and dynamic tilt sheen on the left (`lg:col-span-7`), paired with tall `ScaleMeters` gauges and onboard engineering decision log on the right (`lg:col-span-5`).
- Supports `[←]` / `[→]` desktop arrow keys with `committedCardIdRef` guard against double-swiping during exit animations.

### 5.4. Engineer Dossier & Instrument Artifacts Vault (`ProfileScreen`, `ArtifactsVault`)
- 5 Engineer Ranks by XP (`Стажёр фотометрии` -> `Главный метролог света`) with editable engineer name.
- 6 collectible optical instruments (`Люксметр Ю-116`, `Интегрирующая сфера Ульбрихта`, `Гониофотометр КСС`, `Колориметр МКО 1931`, `Эталонный монохроматор`, `Лазерный интерферометр`) with custom geometric SVG blueprints (`CourseSvgSchematics.tsx`).
- 12-week activity heatmap and 4-tier League Leaderboard side-by-side on desktop.
