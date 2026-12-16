# LuxLab — Project Guide (`AGENTS.md`)

Adaptive Desktop + Mobile PWA («Инженерная студия светотехники»): 5 контентных банков (1 091 задание, 43 модуля), WebGL-сфера цветовой температуры Кельвинов, интерактивный фотометрический стенд, карточный инженерный симулятор *Reigns* и четырёхслойная система мотивации (комбо-множитель, ежедневные контракты, звания инженера и витрина оптических приборов).

## 1. Структура модулей

- `scripts/parse_content.py` + `scripts/test_parse_content.py` — Python-конвейер (`python-docx`) парсинга 5 `.docx` из `docs/raw/` в `content/md/*.md` и `content/json/{questions,courses}.json` (ровно `80 + 180 + 273 + 269 + 289 = 1091` вопрос).
- `content/json/` — статические банки: `courses.json`, `reigns_scenarios.json` (3 сценария по 9 карточек), `questions.json` (подгружается динамически через `import()` в отдельный чанк Vite).
- `public/` — PWA-ресурсы: `manifest.webmanifest`, `sw.js`, `icons/{icon.svg,icon-192.png,icon-512.png}`.
- `src/types/luxlab.ts` — единые TypeScript-контракты (`LuxQuestion`, `QuestionType`, `TrainingStage`, `Course`, `ReignsScenario`, `UserState`, `DailyQuest`, `InstrumentArtifact`, `EngineerRank`).
- `src/data/` — `contentLoader.ts` (lazy-загрузка `questions.json` с кэшированием промиса) и `glossary.ts` (23 светотехнических термина СИ).
- `src/lib/` — чистое ядро логики + unit-тесты в `src/lib/__tests__/`:
  - `answerChecker.ts` — проверка всех 7 `QuestionType`, парсинг научной записи (`,`/`.`, `×`/`*`, юникод-степени, `e`/`E`), нормализация единиц и допуск `±2%`, греческие/латинские алиасы для открытых `fill_blank`.
  - `lessonEngine.ts` — разбиение на микроуроки 5–8 вопросов, перемешивание `options` (для `matching` — отдельный shuffle `R::`), повтор ошибочного задания через 2–3 шага внутри сессии.
  - `motivation.ts` — комбо-множитель (`x1 / x1.5 / x2.0`), 5 инженерных званий по XP, 3 ежедневных контракта с автосбросом по дате (`getDailyProgressForToday`), 6 приборов-артефактов и синхронный подсчёт прогресса модулей/курсов по префиксам `answeredQuestionIds` (`01.`, `F-01.`, `M01-`, `III-01-`, `4-01-`).
  - `reignsEngine.ts` — дельты 4 шкал (`norms`, `budget`, `energy`, `comfort`) в `0..100`, win/lose (`<= 0` или `>= 100`), предпросмотр влияния (`small`/`large`), проверка разблокировки сценариев (включая досрочный допуск за `90` Люксов).
  - `storage.ts` — обратно-совместимая персистентность `localStorage` (`luxlab_state_v1`), начисление XP/Люксов с учётом комбо, страйк + «Заморозка» (`120` Люксов), клейм контрактов, досрочное открытие объектов *Reigns* (`90` Люксов), 12-недельная тепловая карта и 4 лиги.
- `src/components/`:
  - `ui/` — `drawer.tsx` (`vaul`, матовая панель `#14171B` до `md:max-w-2xl` на ПК), `progress.tsx` & `tabs.tsx` (`@radix-ui`), тактильный 3D `button.tsx` (`.btn-tactile-primary` / `.btn-tactile-secondary`), `badge.tsx`.
  - `layout/` — `DesktopSidebar.tsx` (верхний матовый бар ПК `DesktopHeader` `h-16` / `max-w-[1320px]` с `LUXLAB`, 3 вкладками с spring `layoutId` и пилюлями «Страйк / Люксы / Глоссарий»; экспортирует также алиас `DesktopSidebar`), `TopInstrumentBar.tsx` (`lg:hidden`) и `BottomNav.tsx` (`lg:hidden`, spring `layoutId`).
  - `courses/`:
    - `KelvinLightSphere.tsx` — чистый WebGL (GLSL ES 1.00, без Three.js): 3D Simplex + 4-октавный FBM, ray-sphere + subsurface scatter + Fresnel rim, анимированный dithering (`0.015`), строгая шкала `2700K #FFB347` ↔ `4000K #F5F7FA` ↔ `6500K #7DD3FC` на `#0E1012`, `dpr <= 1.5`, `IntersectionObserver`, `prefers-reduced-motion`, recovery `webglcontextlost`/`restored` и CSS radial-gradient fallback.
    - `OpticalBenchHero.tsx` — Brilliant Hero поверх `KelvinLightSphere` с тактильными 3D-кнопками, пресетами Кельвинов `2700K/4000K/6500K`, интерактивной мини-карточкой *Reigns* (`data-testid="hero-reigns-demo"`, меняющей температуру сферы в реальном времени) и компактным фотометрическим стендом $E_0 = I/r^2$.
    - `CourseMapScreen.tsx` — сворачиваемая полоса «Задания дня», 5 Кельвин-вкладок курсов с spring `layoutId` и игровой маршрут модулей Brilliant Learning Path (`data-testid="learning-path"`) с вертикальной траекторией, SVG-кольцами прогресса и выделенными чекпоинт-узлами *Reigns*.
    - `CourseSvgSchematics.tsx`, `DailyQuestsPanel.tsx`, `GlossaryDrawer.tsx`, `LessonRunner.tsx` (комбо + клавиши `1–4` / `Enter`), `QuestionRenderers.tsx` (тактильные 3D-карточки ответов), `FeedbackDrawer.tsx`.
  - `reigns/` — `ReignsArtwork.tsx` (`ReignsSceneBackdrop` для 3 сценариев, `ReignsCharacterPortrait` для 27 ролей, рубашка `ReignsCardBack`), `ReignsScreen.tsx` (3 постера выбора и полноширинная сцена с пергаментной колонкой `#E8CE97`/`#382815`), `ScaleMeters.tsx` (4 сосуда-шкалы), `SwipeCardDeck.tsx` (портретная стопка карт, клавиши `ArrowLeft`/`ArrowRight`).
  - `profile/` — `ProfileScreen.tsx` (досье инженера с редактируемым именем без вложенных карточек), `ArtifactsVault.tsx` (плоская витрина 6 приборов), `ActivityHeatmap.tsx`, `LeagueLeaderboard.tsx`.

## 2. Контракты данных

- **`LuxQuestion`:** `correctAnswer` хранится по значению (не по букве позиции). Для `matching` элементы `options` маркируются префиксами `L::` и `R::`, а `correctAnswer` — пары `"<L> => <R>"`.
- **`ReignsScenario`:** `unlockedByDefault || demoMode || unlockedScenarioIds.includes(id) || completedModules.includes("<courseId>:<moduleNumber>")`.
- **`localStorage`:** версионированный ключ `luxlab_state_v1` (`version: 1`) с безопасной миграцией старых сохранений v1.

## 3. Дизайн-инварианты (`system.md` v4)

- **Brilliant Tactile + Matte Graphite (`#0E1012`):** чистый матовый графит `#0E1012` (база), поверхности `#14171B` / `#1B1F26`, тонкие грани `rgba(255,255,255,0.09)`, сплошные 3D-бортики `border-b-[3px]` на тактильных кнопках и карточках. Типографика: **`Space Grotesk`** (display) + **`Golos Text`** (кириллический текст) + **`JetBrains Mono`** (`.tabular-nums`). Глобальный `<MotionConfig reducedMotion="user">` в `src/App.tsx`.
- **Палитра Кельвинов:** тёплый `2700K` `#FFB347` (hover `#FFC46B`, бортик `#A86A14`, текст поверх строго `#0E1012`), нейтральный `4000K` `#F5F7FA`, холодный `6500K` `#7DD3FC`, успех `#2FD08F`, ошибка `#E5534B`. В *Reigns* сохраняется пергаментная колонка `#E8CE97`/`#F2DFB4` с `#382815` и `#1C1917`.
- **Строгие анти-слоп запреты (покрыты автотестом `kelvinSphereAndBrilliant.test.tsx`):** 0 эмодзи, 0 запрещённых цветов, 0 `backdrop-blur`, 0 `blur-3xl/2xl/xl/lg`, 0 `bg-clip-text`/`text-transparent`, 0 мягких SaaS-теней и цветных glow-теней, 0 `animate-bounce`/`animate-pulse`/`hover:scale-105`, 0 «матрёшек» (карточек внутри карточек), 0 `Inter`/`Roboto`/`Arial`, единый `lucide-react` `strokeWidth={1.75}`.

## 4. Команды проверки

```powershell
python -m unittest scripts/test_parse_content.py
npm run typecheck
npm test
npm run build
```
