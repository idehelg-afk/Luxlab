# LuxLab Design System v3 (`system.md`)

## 1. Visual Direction: Light-Art Editorial + Colorful Engineering Reigns

LuxLab v3 pairs **Awakening Bangkok Light-Art Editorial** for learning, lessons, and profile screens with a **vibrant illustrated Reigns card deck** for engineering scenario gameplay across Desktop, Tablet, and Mobile viewports.

### Hard Design Guardrails
- **Zero `purple`/`violet`/`fuchsia`/`indigo` colors or AI-slop gradients.** Spectral lighting accents are strictly tungsten amber, daylight cyan, neon coral, emerald, and warm gold.
- **Zero emoji anywhere in UI chrome, labels, cards, badges, or leaderboards.** Only crisp geometric SVG (`lucide-react`, interactive photometric light-art, and flat-vector Reigns illustrations).
- **High-contrast legibility:** `#F8FAFC` pure white on headings/values, `#C8D1DF` bright silver on descriptions, `#0B0D11` dark ink on amber fills (`#F5A623` / `#FFB84D`).
- **One Screen = One Primary Action:** retired the heavy 248px sidebar and 304px right telemetry rail in favor of a clean 64px top editorial header and focused content flow.
- **Tabular numerals (`font-variant-numeric: tabular-nums`)** on every metric, lux/candela readout, XP counter, streak count, combo badge, gauge value, and slide citation.

---

## 2. Color Tokens (`src/index.css`)

### 2.1. Editorial Dark Surfaces & Typography

| Token | Value | Usage |
|---|---|---|
| `--surface-chassis` | `#0B0D11` | Clean deep graphite canvas (`.editorial-canvas`) |
| `--surface-panel` | `#121721` | Top bars, recessed containers, drawers, controls |
| `--surface-card` | `#161D29` | Editorial cards (`.editorial-card`), module tiles, question panels |
| `--surface-card-elevated` | `#1E2738` | Hovered/selected cards and interactive controls |
| `--border-hairline` | `rgba(255, 255, 255, 0.10)` | Crisp hairline dividers and card borders |
| `--border-reticle` | `rgba(255, 255, 255, 0.22)` | Active hover rims and drawer edges |
| `--text-primary` | `#F8FAFC` | Primary headings, prompts, key metrics |
| `--text-secondary` | `#C8D1DF` | Descriptions, explanations, secondary labels |
| `--text-muted` | `#93A1B8` | Subtle metadata and hints |

### 2.2. Spectral Light Accents & Reigns Palette

| Token | Hex | Meaning |
|---|---|---|
| `--accent-primary` | `#F5A623` | Tungsten 2700K primary CTA, Lux currency, active highlights (hover `#FFB84D`, ink `#0B0D11`) |
| `--accent-cyan` | `#22D3EE` | Daylight 6500K optical tunnel, photometry, active lesson progress |
| `--accent-coral` | `#FF5A4E` | Critical alerts, errors, streak flame, mistake badges |
| `--accent-emerald` | `#2FD08F` | Verified answers, mastered modules, unlocked artifacts |
| `--accent-gold` | `#FBBF24` | Warm spectral highlight for course 5 & badges |
| `--reigns-parchment` | `#E8CE97` / `#F2DFB4` | High-contrast central Reigns play column |
| `--reigns-wood` | `#382815` / `#24190C` | Top & bottom Reigns column bars and choice buttons |
| `--reigns-ink` | `#1C1917` | Crisp dark typography on parchment |

---

## 3. Responsive Architecture (`360px -> 1440px`)

- **Desktop (`lg: >= 1024px`):**
  - `DesktopHeader` (`DesktopSidebar.tsx`, sticky `h-16`, `max-w-[1320px]`): `LUXLAB` mark left, 3 centered pill tabs (`Обучение`, `Симулятор`, `Профиль`), compact `Страйк`, `Люксы`, and `Глоссарий` pills right.
  - Main workspace (`max-w-[1320px]`, or `max-w-[1440px]` for full-bleed *Reigns* stage): generous whitespace, 2-column hero, single collapsible daily quests strip, horizontal spectral course tabs, and 2-column module grid.
- **Mobile (`< 1024px`):** `TopInstrumentBar` (`h-14`) + single-column editorial flow + `BottomNav` (`pb-safe`). In active *Reigns* play, the portrait card (`h-[236px]`) and compact bars fit within a `390×844` viewport without vertical scroll fighting horizontal swipe (`drag="x"`).

---

## 4. Core Components & Interaction Specs

### 4.1. Light-Art Optical Bench Hero (`OpticalBenchHero`)
- Left half: amber kicker, bold display title (`36–44px`), clean progress bar, 1 primary CTA («Начать урок» / «Продолжить урок») and 1 secondary CTA («Разбор ошибок» / «Симулятор Reigns» / «Тренажёр формул»).
- Right half: luminous SVG light-art installation (`Φ = 1200 лм`) with concentric cyan depth portals and dynamic volumetric beam cone responding to pointer tilt, beam angle (`24° / 60° / 100°`), and distance (`1.5–4.0 м`), computing $I = \Phi/\Omega$, $E_0 = I/r^2$, and $D = 2r\tan(\alpha/2)$.

### 4.2. Spectral Course Tabs & Modules (`CourseMapScreen`, `DailyQuestsPanel`)
- Collapsible top bar «Задания дня (X/3)» revealing `DailyQuestsPanel` in a 3-column horizontal strip, paired with a quick «Ошибки (N)» trigger.
- 5 courses as scrollable spectral tabs (`role="tablist"` / `role="tab"`), each tinted with its own light color.
- Airy 2-column module cards with one progress bar, compact stage pills, primary launch CTA, and a concise linked *Reigns* row (preserving `90 лк` early unlock).

### 4.3. Colorful Reigns Simulator (`ReignsScreen`, `ReignsArtwork`, `SwipeCardDeck`, `ScaleMeters`)
- Selection screen: 3 wide illustrated scenario posters with `ReignsSceneBackdrop` panoramas, lead character portrait medallions, rewards, and «Играть» / «За 90 лк» controls.
- Active gameplay: full-bleed atmospheric `ReignsSceneBackdrop` with a centered `#E8CE97` parchment column framed by `#382815` wood bars:
  - Top bar: 4 iconic `ScaleMeters` vessels with glowing preview impact pips (`data-testid="preview-pip-*"`).
  - Center: dilemma prompt, draggable `SwipeCardDeck` with unique flat-vector `ReignsCharacterPortrait` across all 27 roles over ornate `ReignsCardBack`, and a dark speech overlay banner sliding onto the tilted card face on drag/hover.
  - Footer: character role/tag, collapsible `Формула` hint toggle, compact `data-testid="reigns-feedback"` log, and turn counter (`X / 9`). Supports `[←]` / `[→]` arrow keys with `committedCardIdRef` guard.

### 4.4. Focused Lesson & Editorial Profile (`LessonRunner`, `ProfileScreen`, `ArtifactsVault`)
- `LessonRunner`: centered `max-w-3xl` stage with high-contrast prompts, live combo multiplier (`x1.5` / `x2.0`), `[1–4]` & `[Enter]` shortcuts, and post-submit `FeedbackDrawer`.
- `ProfileScreen`: 2-column editorial dossier with prominent rank display, editable engineer name, luminous 6-instrument `ArtifactsVault`, 12-week spectral `ActivityHeatmap`, and 4-tier `LeagueLeaderboard`.
