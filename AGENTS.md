# LuxLab — Project Guide (`AGENTS.md`)

Adaptive Desktop + Mobile PWA («Инженерная студия светотехники»): 5 контентных банков (1 091 задание, 43 модуля), интерактивный фотометрический стенд, карточный инженерный симулятор *Reigns* и четырёхслойная система мотивации (комбо-множитель, ежедневные контракты, звания инженера и витрина оптических приборов).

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
  - `ui/` — `drawer.tsx` (`vaul`, адаптирован до `md:max-w-2xl` на ПК), `progress.tsx` & `tabs.tsx` (`@radix-ui`), `button.tsx`, `badge.tsx`.
  - `layout/` — `DesktopSidebar.tsx` (верхний эдиториал-бар ПК `DesktopHeader` `h-16` / `max-w-[1320px]` с `LUXLAB`, 3 вкладками и пилюлями «Страйк / Люксы / Глоссарий»; экспортирует также алиас `DesktopSidebar`), `TopInstrumentBar.tsx` (`lg:hidden`) и `BottomNav.tsx` (`lg:hidden`).
  - `courses/` — `OpticalBenchHero.tsx` (2-колонный Light-Art Editorial hero со световой SVG-инсталляцией $E_0 = I/r^2$ и быстрым стартом урока), `CourseSvgSchematics.tsx` (чертежи 5 курсов и 6 приборов), `DailyQuestsPanel.tsx` (3-колонная горизонтальная лента заданий дня), `CourseMapScreen.tsx` (чистый одноколоночный эдиториал-поток без 304px rail: раскрываемая полоса «Задания дня», 5 спектральных вкладок курсов и воздушная 2-колонная сетка модулей), `GlossaryDrawer.tsx`, `LessonRunner.tsx` (комбо + клавиши `1–4` / `Enter`), `QuestionRenderers.tsx`, `FeedbackDrawer.tsx`.
  - `reigns/` — `ReignsArtwork.tsx` (`ReignsSceneBackdrop` для 3 сценариев, `ReignsCharacterPortrait` с уникальными геометрическими портретами для всех 27 ролей, декоративная рубашка `ReignsCardBack`), `ReignsScreen.tsx` (3 иллюстрированных постера выбора и полноширинная сцена с центральной пергаментной колонкой `#E8CE97` / `#382815`), `ScaleMeters.tsx` (4 сосуда-шкалы с точками предпросмотра), `SwipeCardDeck.tsx` (портретная стопка карт поверх рубашки, всплывающая тёмная речевая полоса при наклоне/наведении, клавиши `ArrowLeft`/`ArrowRight` с защитой от двойного свайпа).
  - `profile/` — `ProfileScreen.tsx` (Bento-досье инженера с редактируемым именем), `ArtifactsVault.tsx` (витрина 6 приборов), `ActivityHeatmap.tsx`, `LeagueLeaderboard.tsx`.

## 2. Контракты данных

- **`LuxQuestion`:** `correctAnswer` хранится по значению (не по букве позиции). Для `matching` элементы `options` маркируются префиксами `L::` и `R::`, а `correctAnswer` — пары `"<L> => <R>"`.
- **`ReignsScenario`:** `unlockedByDefault || demoMode || unlockedScenarioIds.includes(id) || completedModules.includes("<courseId>:<moduleNumber>")`.
- **`localStorage`:** версионированный ключ `luxlab_state_v1` (`version: 1`) с безопасной миграцией старых сохранений v1.

## 3. Дизайн-инварианты (`system.md` v3)

- **Light-Art Editorial (`max-w-[1320px] mx-auto`):** чистый глубокий графит `#0B0D11` (`.editorial-canvas` с деликатным верхним ореолом циана `#22D3EE` и вольфрама `#F5A623`, без шумной `.drafting-grid`), панели `#121721`, карточки `#161D29` / `#1E2738` с hairline-гранями `rgba(255,255,255,0.10)`. Высококонтрастная типографика: белый `#F8FAFC` на заголовках и основном тексте, светло-серебристый `#C8D1DF` на описаниях.
- **Спектральная палитра света:** вольфрам `#F5A623` (`#FFB84D` hover, текст поверх строго `#0B0D11`), дневной циан `#22D3EE`, коралл `#FF5A4E`, изумруд `#2FD08F`, тёплое золото `#FBBF24` (без переключателя `data-kelvin`). В режиме *Reigns* — полноэкранный пейзаж сценария + центральная пергаментная колонка `#E8CE97`/`#F2DFB4` с кофейными планками `#382815` и чернилом `#1C1917`.
- **Строгий запрет:** 0 эмодзи и 0 фиолетовых цветов (`purple`, `violet`, `fuchsia`, `indigo`) во всём коде и текстах UI. Только векторная геометрия (`lucide-react` + авторские SVG-инсталляции/портреты) и `tabular-nums` на всех цифрах.

## 4. Команды проверки

```powershell
python -m unittest scripts/test_parse_content.py
npm run typecheck
npm test
npm run build
```
