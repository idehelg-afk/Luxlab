# LuxLab Design System (`system.md`)

## 1. Visual Direction: Photometric Instrument + Tactile Card Deck

LuxLab rejects generic ed-tech cartoons, neon AI gradients, and emoji clutter. Its visual language fuses **precision optical lab instrumentation** (spectrometers, luxmeters, integrating spheres, Kelvin calibration dials) with a **tactile engineering card deck** (matte dark cards, micro-detents, spring physics, stamp indicators).

### Hard Design Guardrails
- **No purple/magenta/cyan-neon "AI slop" gradients.** All color energy comes strictly from the physical blackbody Kelvin scale (`2700K` / `4000K` / `6500K`) and calibrated instrument status LEDs.
- **No emoji anywhere in UI chrome, labels, cards, badges, or leaderboards.** Use crisp geometric SVG icons (`lucide-react` at `1.75px` stroke or custom SVG instrument dials/reticles).
- **High-contrast text on accented surfaces:** whenever any Kelvin accent (`#F5A623`, `#E8ECEF`, `#7CC4FA`) is used as a button fill, active tab pill, or highlight surface, foreground text MUST be `#0E1013` (minimum WCAG AAA / >= 8:1 contrast across all three temperatures).
- **Tabular numerals (`font-variant-numeric: tabular-nums`)** on every metric, Kelvin readout, XP counter, Lux balance, streak count, meter value, timer, and slide reference.
- **Mobile-first instrument chassis:** single-column primary canvas (`max-w-md mx-auto`, 390–430px target width, safe-area padding for PWA standalone mode) centered cleanly on desktop with subtle outer calibration frame.

---

## 2. Color Tokens

### 2.1. Dark Instrument Chassis (Constant Across Temperatures)

| Token | Hex | Usage |
|---|---|---|
| `--surface-chassis` | `#0E1013` | App viewport background, dark text on accent fills |
| `--surface-panel` | `#15191F` | Top instrument bar, bottom nav bar, drawers, recessed trays |
| `--surface-card` | `#1E242D` | Interactive cards, question options, Reigns deck face |
| `--surface-card-elevated` | `#252C37` | Hovered/pressed cards, active drawers, selected inputs |
| `--border-hairline` | `#2B3340` | 1px calibration dividers, card edges, gauge tracks |
| `--border-reticle` | `#3A4556` | Focus rings, secondary ticks, active card rim |
| `--text-primary` | `#F1F4F8` | Primary headings, prompts, high-emphasis values |
| `--text-secondary` | `#A7B2C2` | Body copy, explanations, secondary labels |
| `--text-muted` | `#6D7889` | Slide citations, metadata, calibration tick labels |

### 2.2. Blackbody Kelvin Accent Scale (`data-kelvin="2700" | "4000" | "6500"`)

Users can switch the interface color temperature live in the top instrument bar and Profile settings. Changing `data-kelvin` on `document.documentElement` updates CSS custom properties smoothly (`150ms ease`).

| Temperature | Physical Reference | `--accent-primary` | `--accent-bright` | `--accent-soft` (bg tint) | `--accent-ink` (text on fill) |
|---|---|---|---|---|---|
| **`2700K`** (default) | Warm tungsten / amber lamp | `#F5A623` | `#FFC966` | `rgba(245, 166, 35, 0.14)` | `#0E1013` |
| **`4000K`** | Neutral laboratory white | `#E8ECEF` | `#D9E2EC` | `rgba(232, 236, 239, 0.14)` | `#0E1013` |
| **`6500K`** | Cool daylight / D65 spectrum | `#7CC4FA` | `#BAE3FF` | `rgba(124, 196, 250, 0.14)` | `#0E1013` |

### 2.3. Semantic Instrument Indicators

| Token | Hex | Soft Tint | Meaning |
|---|---|---|---|
| `--status-ok` | `#34D399` | `rgba(52, 211, 153, 0.14)` | Correct answer, norm satisfied, healthy meter (`25..75`) |
| `--status-warn` | `#F5A623` | `rgba(245, 166, 35, 0.14)` | Caution zone (`15..24` or `76..85`), streak freeze, retry queue |
| `--status-crit` | `#F87171` | `rgba(248, 113, 113, 0.14)` | Incorrect answer, critical meter (`<= 14` or `>= 86`), failure |

---

## 3. Typography

- **Display / Headings (`--font-display`):** `'Space Grotesk', system-ui, -apple-system, sans-serif` — geometric precision with subtle technical character.
- **UI Body (`--font-sans`):** `'Inter', system-ui, -apple-system, sans-serif` — crisp readability for Cyrillic scientific terminology and multi-line prompts.
- **Technical / Formulas / Readouts (`--font-mono`):** `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace` — used for formulas, units (`лм`, `лк`, `кд`, `Вт/ср`, `К`), question IDs (`01.07`, `M01-Ф01`), slide tags (`Сл. 28`), and Kelvin switches.

### Type Scale
- **Screen Title:** `20px / 1.25`, `font-semibold`, `-0.02em` tracking (`--font-display`).
- **Card / Question Prompt:** `16px / 1.45`, `font-medium` (`--font-sans`).
- **Formula / Equation Display:** `15px / 1.5`, `--font-mono`, `tabular-nums`, recessed `#15191F` pill with `1px solid #2B3340` border.
- **Option / Action Label:** `14px / 1.35`, `font-medium`.
- **Instrument Readout / Micro-label:** `11px / 1.2`, `--font-mono`, uppercase, `+0.06em` tracking, `tabular-nums`.

---

## 4. Layout, Grid & Calibration Details

- **Spacing Scale:** 4px base grid (`4, 8, 12, 16, 20, 24, 32`).
- **Corner Radii:** disciplined technical chamfer feel — cards `12px`, buttons/inputs `8px`, badges/chips `6px`, meter bars `4px`, pill toggles `999px`.
- **Calibration Ticks & Hairlines:**
  - Instrument gauges and progress tracks include subtle 1px vertical tick marks (`#2B3340`) at `25%`, `50%`, `75%` to evoke a real luxmeter scale.
  - Card headers include a mono metadata strip (`ID · STAGE · DIFFICULTY` or `ROLE · METRIC TAG`) separated by a 1px `#2B3340` rule.
- **Elevation & Depth:** avoid heavy blurred drop shadows; communicate hierarchy via crisp 1px borders (`#2B3340` -> `#3A4556`), subtle top specular inset (`inset 0 1px 0 rgba(255,255,255,0.04)`), and solid chassis/panel/card surface stepping.
- **Touch Targets:** minimum `44px` height for all primary buttons, option tiles, bottom nav tabs, and swipe fallback controls.

---

## 5. Core Components & Interaction Specs

### 5.1. Top Instrument Bar (`TopInstrumentBar`)
- Sticky `52px` bar on `#15191F` with `1px` bottom hairline `#2B3340`.
- Left: `LUXLAB` monochrome geometric wordmark + small Kelvin filament indicator dot (`--accent-primary`).
- Center/Right: compact segmented **Kelvin Switch** (`2700K` | `4000K` | `6500K`) in mono `11px`, plus compact readouts for Streak and Lux balance (`tabular-nums`).

### 5.2. Bottom Navigation (`BottomNav`)
- Fixed `60px` + `env(safe-area-inset-bottom)` bar on `#15191F` with `1px` top hairline `#2B3340`.
- 3 tabs: **Курсы** (`BookOpen` / `Layers`), **Тренажёр** (`SlidersHorizontal` / `Layers2`), **Профиль** (`Gauge` / `User`).
- Active tab uses `--accent-primary` top calibration indicator (`2px` bar) and crisp icon/label highlight; inactive uses `--text-muted`.

### 5.3. Lesson & Question Controls
- Progress bar (`shadcn Progress`) with `tabular-nums` counter (`3 / 7`) and retry badge when revisiting a missed item.
- `single_choice` / `multiple_choice` / `fill_blank` (with options): full-width `#1E242D` tiles with `1px` `#2B3340` border; selected state highlights rim in `--accent-primary` and fills indicator dot/check with `--accent-primary` + `#0E1013` glyph.
- `true_false`: 2 equal-width tactile instrument keys (`Верно` / `Неверно`).
- `matching`: 2-column tap-to-pair interface (`L` items on left, shuffled `R` items on right) with numbered pairing chips (`1`, `2`, `3`) instead of fragile drag-only gestures.
- `ordering`: vertical stack of items with `ArrowUp` / `ArrowDown` step buttons and mono rank numbers (`01`, `02`, ...).
- `calculation` / open `fill_blank`: monospace input field (`inputMode="text"`) supporting `,`/`.` decimals, scientific notation (`3,31e-19`, `3.31 × 10^-19`), and optional unit hints.
- **Feedback Drawer (`shadcn Drawer` / `vaul`):** NEVER reveals `correctAnswer`, `explanation`, or `sourceSlide` before submission. Slides up on submit with clear `#34D399` or `#F87171` header bar, canonical answer readout, explanation, mono slide citation (`Сл. 28, 51`), and full-width high-contrast `Далее` CTA (`--accent-primary` bg, `#0E1013` text).

### 5.4. Reigns Card Simulator (`ScaleMeters` + `SwipeCardDeck`)
- **4 Instrument Gauges** across the top (`Нормы`, `Бюджет`, `Энергия`, `Комфорт`), each `0..100` starting at `50`:
  - Vertical or compact horizontal bar with center `50` calibration notch and danger ticks at `15` and `85`.
  - **Live Impact Preview:** while dragging a card left or right past `20px` offset, affected gauges display a pulsing calibration pip above the gauge (small pip `5px` for `|delta| <= 12`, large pip `8px` for `|delta| > 12`) BEFORE the card is released.
- **Swipe Deck (`motion/react`):**
  - `useMotionValue(x)` drives card rotation (`-12deg .. +12deg`), directional stamp opacity (`LEFT` / `RIGHT` choice label at top of card), and spring return (`stiffness: 380, damping: 28`).
  - Commit threshold: `|x| > 95px` or horizontal velocity `> 450px/s`.
  - Accessible explicit Left / Right action buttons below the deck for desktop and tap-only users.
- **Post-Decision Micro-Feedback:** compact instrument strip below gauges showing the engineering consequence and formula link of the chosen swipe.

### 5.5. Profile, Heatmap & Leagues
- **12-Week Activity Heatmap:** `12 × 7` crisp `10px` square cells (`2px` radius) with 5 intensity steps mapped strictly to `--accent-primary` alpha levels (`0%`, `22%`, `45%`, `72%`, `100%`) over `#15191F`.
- **Leagues (`shadcn Tabs`):** 4 tiers with geometric rank emblems (no emojis):
  1. `Вольфрамовая` (0+ XP)
  2. `Люминесцентная` (300+ XP)
  3. `Светодиодная` (800+ XP)
  4. `Лазерная` (1500+ XP)
- **Settings Panel:** Kelvin temperature segmented control (`2700K` / `4000K` / `6500K`), Demo Mode toggle (unlocks all Reigns scenarios), Streak Freeze purchase (`120 Люксов`), and Reset Progress with confirmation.

---

## 6. Motion & Accessibility

- Use crisp mechanical springs (`stiffness: 380–450, damping: 28–34`) and short `120–180ms` CSS transitions; respect `prefers-reduced-motion: reduce`.
- Every interactive control has a visible `2px` focus ring (`--accent-primary`) for keyboard navigation.
- Never rely solely on color to signal state: pair color with explicit text labels (`ВЕРНО`, `ОШИБКА`, `КРИТ.`), icons, and numeric readouts.
