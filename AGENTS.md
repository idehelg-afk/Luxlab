# LuxLab — Project Guide (`AGENTS.md`)

Adaptive Desktop + Mobile PWA («Инженерная студия светотехники»): 5 контентных банков (1 091 задание, 43 модуля), гладкая WebGL-линза цветовой температуры Кельвинов, интерактивная тёмная Оптическая лаборатория с фотометрическим стендом, полноэкранный карточный симулятор *Reigns* и четырёхслойная система мотивации (комбо-множитель, ежедневные контракты, звания инженера и витрина оптических приборов).

## 1. Структура модулей

- `.agents/mcp_config.json`, `components.json` (`@react-bits`, `@magicui`), `.agent/rules/luxlab-design-system.md` — настройки MCP, реестров компонентов и правила дизайн-системы v5.
- `scripts/parse_content.py` + `scripts/test_parse_content.py` — Python-конвейер (`python-docx`) парсинга 5 `.docx` из `docs/raw/` в `content/md/*.md` и `content/json/{questions,courses}.json` (ровно `80 + 180 + 273 + 269 + 289 = 1091` вопрос).
- `content/json/` — статические банки: `courses.json`, `reigns_scenarios.json` (3 сценария по 9 карточек), `questions.json` (динамический чанк Vite).
- `public/` — PWA-ресурсы: `manifest.webmanifest`, `sw.js`, `icons/{icon.svg,icon-192.png,icon-512.png}`.
- `src/globals.css` (импортируется через `src/index.css`) — CSS-токены v5 (Светлая студия `#F7F6F2`/`#FFFFFF`/`#111317` + Тёмная оптическая лаборатория `#0F1115`, шрифты `Onest` + `JetBrains Mono` с `.tabular-nums`, строгая палитра Кельвинов).
- `src/hooks/useLenis.ts` — плавный инерционный скролл Lenis с автоотключением при `prefers-reduced-motion` и паузой в модальных/полноэкранных режимах.
- `src/types/luxlab.ts`, `src/data/` (`contentLoader.ts`, `glossary.ts`), `src/lib/` (`answerChecker.ts`, `lessonEngine.ts`, `motivation.ts`, `reignsEngine.ts`, `storage.ts` + unit-тесты в `src/lib/__tests__/`).
- `src/components/`:
  - `ui/` — `button.tsx`, `badge.tsx`, `progress.tsx`, `tabs.tsx`, `drawer.tsx` (`vaul`), `blur-fade.tsx`, `number-ticker.tsx`, `scroll-progress.tsx` (2px индикатор скролла в цвете текущей температуры Кельвина); также `SpotlightCard.tsx` и `CountUp.tsx`.
  - `layout/` — `DesktopSidebar.tsx` (`DesktopHeader` — плавающая `backdrop-blur-md` панель `max-w-[1600px]` с `layoutId` и адаптацией светлый/тёмный; алиас `DesktopSidebar`), `TopInstrumentBar.tsx` (`lg:hidden`) и `BottomNav.tsx` (`lg:hidden`, `layoutId`, `pb-safe`).
  - `courses/`:
    - `KelvinLightSphere.tsx` — WebGL (GLSL ES 1.00, `alpha: true`): гладкая оптическая линза с мягкими каустиками, бликами и стеклянным контуром Френеля на `#F7F6F2` (без кратерного FBM), параллакс по скроллу и курсору, `dpr <= 1.5`, `IntersectionObserver`, `prefers-reduced-motion`, recovery `webglcontextlost`/`restored`, CSS fallback.
    - `OpticalBenchHero.tsx` — Светлый Hero `min-h-[84dvh]` поверх `KelvinLightSphere` + полноширинная тёмная секция «Оптическая лаборатория» (`#0F1115`, `rounded-[28px]`, `scale: 0.96 -> 1`) со стопкой *Reigns* (`hero-reigns-demo`) и фотометрическим стендом $E_0 = I/r^2$ (`NumberTicker`).
    - `CourseMapScreen.tsx` — Bento-панель статуса и «Заданий дня», асимметричная Bento-сетка 5 курсов (`SpotlightCard`, 2+3 на десктопе) и 2-колоночная карта модулей (`learning-path`, фильтр этапов, чекпоинты *Reigns*).
    - `CourseSvgSchematics.tsx`, `DailyQuestsPanel.tsx`, `GlossaryDrawer.tsx` (широкий светлый справочник с поиском, `layoutId`-фильтрами, сеткой карточек на ПК и аккордеоном на мобилке), `LessonRunner.tsx` (`100dvh` фокус-режим, 2-колоночный split-screen на ПК, `JetBrains Mono` формулы, `1–4`/`Enter`), `QuestionRenderers.tsx`, `FeedbackDrawer.tsx`.
  - `reigns/` — `ReignsArtwork.tsx`, `ReignsScreen.tsx` (полноэкранная тёмная лаборатория `#0F1115`: 3 постера выбора + 3-зонная сцена на ПК со шкалами, 3D-стопкой карт и панелью живой оптической реакции), `ScaleMeters.tsx`, `SwipeCardDeck.tsx`.
  - `profile/` — `ProfileScreen.tsx` (12-колоночная светлая Bento-сетка с `CountUp` и блоком «Повторение ошибок»), `ArtifactsVault.tsx`, `ActivityHeatmap.tsx`, `LeagueLeaderboard.tsx` (контролируемый переключатель лиг с `layoutId`).

## 2. Контракты данных

- **`LuxQuestion`:** `correctAnswer` хранится по значению (не по букве позиции). Для `matching` элементы `options` маркируются `L::` / `R::`, `correctAnswer` — пары `"<L> => <R>"`.
- **`ReignsScenario`:** `unlockedByDefault || demoMode || unlockedScenarioIds.includes(id) || completedModules.includes("<courseId>:<moduleNumber>")`.
- **`localStorage`:** версионированный ключ `luxlab_state_v1` (`version: 1`) с обратной совместимостью.

## 3. Дизайн-инварианты (`.agent/rules/luxlab-design-system.md`)

- **Светлая студия + Тёмная оптическая лаборатория:** `#F7F6F2` / `#FFFFFF` / `#111317` для основного интерфейса; `#0F1115` / `#161920` / `#F3F5F8` для Оптической лаборатории и *Reigns*. Типографика: **`Onest`** + **`JetBrains Mono`** (`.tabular-nums`). Глобальный `<MotionConfig reducedMotion="user">` в `src/App.tsx`.
- **Палитра Кельвинов:** `2700K` `#F59E0B`, `4000K` `#111317`/`#F3F5F8`, `6500K` `#0284C7`/`#7DD3FC`, успех `#16A34A`/`#4ADE80`, ошибка `#DC2626`/`#F87171`.
- **Анти-слоп запреты (`kelvinSphereAndBrilliant.test.tsx`):** 0 эмодзи, 0 фиолетовых/розовых/неоновых цветов (`purple/violet/indigo/fuchsia/pink/rose`), 0 `Inter`/`Roboto`/`Arial`, 0 `animate-bounce`/`animate-pulse`/`hover:scale-105`, единый `lucide-react` `strokeWidth={1.75}`.

## 4. Команды проверки

```powershell
python -m unittest scripts/test_parse_content.py
npm run typecheck
npm test
npm run build
```
