# LuxLab — Project Guide (`AGENTS.md`)

Adaptive Desktop + Mobile PWA («Инженерная студия светотехники»): 5 контентных банков (1 091 задание, 43 модуля), единая светлая студийная палитра (`#F7F6F2` / `#FFFFFF` / `#111317`), гладкая WebGL-линза цветовой температуры Кельвинов, 5 финальных боссов карточного симулятора *Reigns* (по 1 на каждый курс, 45 уникальных ролей) и четырёхслойная система мотивации (комбо-множитель, ежедневные контракты, звания инженера и витрина оптических приборов). Подробное руководство для преподавателя и защиты проекта — в `docs/HOW_IT_WORKS.md`.

## 1. Структура модулей

- `.agents/mcp_config.json`, `components.json` (`@react-bits`, `@magicui`), `.agent/rules/luxlab-design-system.md` — настройки MCP, реестров компонентов и правила дизайн-системы.
- `docs/HOW_IT_WORKS.md` — подробное руководство по устройству приложения, всем 5 финальным боссам *Reigns* и сценарию быстрой проверки преподавателем.
- `scripts/parse_content.py` + `scripts/test_parse_content.py` — Python-конвейер (`python-docx`) парсинга 5 `.docx` из `docs/raw/` в `content/md/*.md` и `content/json/{questions,courses}.json` (ровно `80 + 180 + 273 + 269 + 289 = 1091` вопрос; `LINKED_SCENARIOS` привязывает финальных боссов к последним модулям 5 курсов).
- `content/json/` — статические банки: `courses.json`, `reigns_scenarios.json` (5 финальных боссов по 9 карточек = 45 карточек), `questions.json` (динамический чанк Vite).
- `public/` — PWA-ресурсы: `manifest.webmanifest`, `sw.js`, `icons/{icon.svg,icon-192.png,icon-512.png}`.
- `src/globals.css` (импортируется через `src/index.css`) — CSS-токены единой светлой студии (`#F7F6F2`/`#FFFFFF`/`#F0EEE9`/`#E4E2DC`/`#111317`, шрифты `Onest` + `JetBrains Mono` с `.tabular-nums`, строгая палитра Кельвинов; 0 тёмных блоков `#0F1115`/`#161920`).
- `src/hooks/useLenis.ts` — плавный инерционный скролл Lenis с автоотключением при `prefers-reduced-motion` и паузой в модальных/полноэкранных режимах.
- `supabase/schema.sql`, `.env.example`, `.github/workflows/deploy-pages.yml` — SQL-схема реальной таблицы участников `public.luxlab_players` (с RLS и индексом рейтинга) для Supabase PostgreSQL и проброс `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` в сборку GitHub Pages.
- `src/types/luxlab.ts`, `src/data/` (`contentLoader.ts`, `glossary.ts`), `src/lib/` (`answerChecker.ts`, `lessonEngine.ts`, `motivation.ts`, `playerDatabase.ts`, `reignsEngine.ts`, `storage.ts` + unit-тесты в `src/lib/__tests__/`).
- `src/components/`:
  - `auth/` — `RegistrationScreen.tsx` (экран регистрации нового участника только по имени, 2–32 символа, определение дубликатов с восстановлением существующего профиля, индикатор реальной базы Supabase / локального реестра).
  - `ui/` — `button.tsx`, `badge.tsx`, `progress.tsx`, `tabs.tsx`, `drawer.tsx` (`vaul`), `blur-fade.tsx`, `number-ticker.tsx`, `scroll-progress.tsx` (2px индикатор скролла в цвете текущей температуры Кельвина); также `SpotlightCard.tsx` и `CountUp.tsx`.
  - `layout/` — `DesktopSidebar.tsx` (`DesktopHeader` — светлая плавающая `backdrop-blur-md` панель `max-w-[1600px]` с `layoutId`; алиас `DesktopSidebar`), `TopInstrumentBar.tsx` (`lg:hidden`) и `BottomNav.tsx` (`lg:hidden`, `layoutId`, `pb-safe`).
  - `courses/`:
    - `KelvinLightSphere.tsx` — WebGL (GLSL ES 1.00, `alpha: true`): гладкая оптическая линза с мягкими каустиками, бликами и стеклянным контуром Френеля на `#F7F6F2`, параллакс по скроллу и курсору, `dpr <= 1.5`, `IntersectionObserver`, `prefers-reduced-motion`, recovery `webglcontextlost`/`restored`, CSS fallback.
    - `OpticalBenchHero.tsx` — чистый светлый Hero поверх `KelvinLightSphere` (заголовок, прогресс текущего модуля, CTA-кнопки и переключатель `2700K / 4000K / 6500K`, без удалённой тёмной Оптической лаборатории).
    - `CourseMapScreen.tsx` — Bento-панель статуса и «Заданий дня», асимметричная Bento-сетка 5 курсов (`SpotlightCard`, 2+3 на десктопе) и 2-колоночная карта модулей (`learning-path`, фильтр этапов, светлая карточка статуса и кульминационный узел `learning-path-final-boss` в конце каждого курса).
    - `CourseSvgSchematics.tsx`, `DailyQuestsPanel.tsx`, `GlossaryDrawer.tsx`, `LessonRunner.tsx` (`100dvh` фокус-режим, 2-колоночный split-screen на ПК, `JetBrains Mono` формулы, `1–4`/`Enter`), `QuestionRenderers.tsx`, `FeedbackDrawer.tsx`.
  - `reigns/` — `ReignsArtwork.tsx` (5 векторных сцен и 45 уникальных портретов), `ReignsScreen.tsx` (светлая студийная галерея 5 финальных боссов с плашкой «Демо-режим (для проверки преподавателем)» + 3-зонная сцена игры), `ScaleMeters.tsx`, `SwipeCardDeck.tsx`.
  - `profile/` — `ProfileScreen.tsx` (12-колоночная светлая Bento-сетка с `CountUp`, блоком «Повторение ошибок», проверкой уникальности имени и кнопкой смены пользователя), `ArtifactsVault.tsx`, `ActivityHeatmap.tsx`, `LeagueLeaderboard.tsx` (реальный рейтинг участников без ботов-заглушек).

## 2. Контракты данных

- **`LuxQuestion`:** `correctAnswer` хранится по значению (не по букве позиции). Для `matching` элементы `options` маркируются `L::` / `R::`, `correctAnswer` — пары `"<L> => <R>"`.
- **`ReignsScenario`:** `unlockedByDefault || demoMode || unlockedScenarioIds.includes(id)` либо прохождение всех модулей `1..requiredModuleCount` курса `unlockCourseId` (с обратной совместимостью по `unlockModuleNumber`, если `requiredModuleCount` не задан); прогресс допуска рассчитывается через `getScenarioUnlockProgress`.
- **`UserState` и `PlayerRecord`:** версионированный ключ `luxlab_state_v1` (`version: 1`, поля `playerId?`, `isRegistered?` с обратной совместимостью для ранее сохранённых профилей). Реальный реестр участников работает через Supabase PostgREST (`public.luxlab_players`, поддержка `sb_publishable_...` и legacy `anon` ключей, лёгкая проекция рейтинга без `state_snapshot`) с автоматическим офлайн-fallback на локальный мультипользовательский реестр `luxlab_players_v1` (0 ботов-заглушек).

## 3. Дизайн-инварианты (`.agent/rules/luxlab-design-system.md`)

- **Единая светлая студия:** `#F7F6F2` / `#FFFFFF` / `#F0EEE9` / `#E4E2DC` / `#111317` во всех разделах без исключения (0 вхождений `#0F1115`, `#161920`, `.lab-surface`). Типографика: **`Onest`** + **`JetBrains Mono`** (`.tabular-nums`). Глобальный `<MotionConfig reducedMotion="user">` в `src/App.tsx`.
- **Палитра Кельвинов:** `2700K` `#F59E0B`, `4000K` `#111317`, `6500K` `#0284C7`, успех `#16A34A`, ошибка `#DC2626`.
- **Анти-слоп запреты (`kelvinSphereAndBrilliant.test.tsx`):** 0 эмодзи, 0 фиолетовых/розовых/неоновых цветов (`purple/violet/indigo/fuchsia/pink/rose`), 0 `Inter`/`Roboto`/`Arial`, 0 `animate-bounce`/`animate-pulse`/`hover:scale-105`, 0 `#0F1115`/`#161920`/`lab-surface`, единый `lucide-react` `strokeWidth={1.75}`.

## 4. Команды проверки

```powershell
python -m unittest scripts/test_parse_content.py
npm run typecheck
npm test
npm run build
```
