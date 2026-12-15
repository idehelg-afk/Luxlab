# LuxLab — Project Guide (`AGENTS.md`)

Mobile-First PWA для изучения светотехники: 5 контентных банков (1 091 задание, 43 модуля), карточный инженерный симулятор *Reigns* и система прогресса с калибровкой цветовой температуры интерфейса (`2700K / 4000K / 6500K`).

## 1. Структура модулей

- `scripts/parse_content.py` + `scripts/test_parse_content.py` — Python-конвейер (`python-docx`) парсинга 5 `.docx` из `docs/raw/` в `content/md/*.md` и `content/json/{questions,courses}.json` (ровно `80 + 180 + 273 + 269 + 289 = 1091` вопрос).
- `content/json/` — статические банки: `courses.json`, `reigns_scenarios.json` (3 сценария по 9 карточек), `questions.json` (подгружается динамически через `import()` в отдельный чанк Vite).
- `public/` — PWA-ресурсы: `manifest.webmanifest`, `sw.js`, `icons/{icon.svg,icon-192.png,icon-512.png}`.
- `src/types/luxlab.ts` — единые TypeScript-контракты (`LuxQuestion`, `QuestionType`, `TrainingStage`, `Course`, `ReignsScenario`, `UserState`, `KelvinMode`).
- `src/data/` — `contentLoader.ts` (lazy-загрузка `questions.json` с кэшированием промиса) и `glossary.ts` (23 светотехнических термина).
- `src/lib/` — чистое ядро логики + unit-тесты в `src/lib/__tests__/`:
  - `answerChecker.ts` — проверка всех 7 `QuestionType`, парсинг научной записи (`,`/`.`, `×`/`*`, юникод-степени, `e`/`E`), нормализация единиц и допуск `±2%`, греческие/латинские алиасы для открытых `fill_blank`.
  - `lessonEngine.ts` — разбиение на микроуроки 5–8 вопросов, перемешивание `options` (для `matching` — отдельный shuffle `R::`), повтор ошибочного задания через 2–3 шага внутри сессии.
  - `reignsEngine.ts` — дельты 4 шкал (`norms`, `budget`, `energy`, `comfort`) в `0..100`, win/lose (`<= 0` или `>= 100`), предпросмотр влияния (`small`/`large`), проверка разблокировки сценариев.
  - `storage.ts` — персистентность `localStorage` (`luxlab_state_v1`), XP/Люксы, страйк + «Заморозка» (`120` Люксов), 12-недельная тепловая карта, 4 лиги (`Вольфрамовая -> Люминесцентная -> Светодиодная -> Лазерная`), `demoMode`, `kelvinMode`.
- `src/components/`:
  - `ui/` — `drawer.tsx` (`vaul`), `progress.tsx` & `tabs.tsx` (`@radix-ui`), `button.tsx`, `badge.tsx`.
  - `layout/` — `TopInstrumentBar.tsx` (переключатель `2700K/4000K/6500K`, страйк, Люксы) и `BottomNav.tsx`.
  - `courses/` — `CourseMapScreen.tsx`, `GlossaryDrawer.tsx`, `LessonRunner.tsx`, `QuestionRenderers.tsx`, `FeedbackDrawer.tsx` (раскрывает ключ/пояснение/слайд строго после сабмита).
  - `reigns/` — `ReignsScreen.tsx`, `ScaleMeters.tsx`, `SwipeCardDeck.tsx` (`motion/react` spring drag + кнопки).
  - `profile/` — `ProfileScreen.tsx`, `ActivityHeatmap.tsx`, `LeagueLeaderboard.tsx`.

## 2. Контракты данных

- **`LuxQuestion`:** `correctAnswer` хранится по значению (не по букве позиции). Для `matching` элементы `options` маркируются префиксами `L::` и `R::`, а `correctAnswer` — пары `"<L> => <R>"`.
- **`ReignsScenario`:** `unlockedByDefault || demoMode || completedModules.includes("<courseId>:<moduleNumber>")`.
- **`localStorage`:** версионированный ключ `luxlab_state_v1` (`version: 1`).

## 3. Дизайн-инварианты (`system.md`)

- Тёмная приборная панель (`#0E1013` / `#15191F` / `#1E242D`, калибровочные риски `#2B3340`), mobile-first `max-w-md mx-auto`.
- Акценты задаются исключительно шкалой Кельвинов на `html[data-kelvin="2700" | "4000" | "6500"]` (`#F5A623` / `#E8ECEF` / `#7CC4FA`). Поверх любого акцентного фона текст строго `#0E1013`.
- Строгий запрет: никаких эмодзи и никаких фиолетовых/неоновых градиентов (`purple`, `violet`, `fuchsia`) в коде UI. Только `lucide-react` (`strokeWidth={1.75}`) и `tabular-nums` на метриках.

## 4. Команды проверки

```powershell
python -m unittest scripts/test_parse_content.py
npm run typecheck
npm test
npm run build
```
