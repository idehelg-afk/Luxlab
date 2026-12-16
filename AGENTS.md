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
  - `layout/` — `DesktopSidebar.tsx` (навигационная стойка ПК `lg:flex` со званием, глоссарием и кольцом дневной нормы), `TopInstrumentBar.tsx` (`lg:hidden`) и `BottomNav.tsx` (`lg:hidden`).
  - `courses/` — `OpticalBenchHero.tsx` (интерактивный SVG-стенд $E_0 = I/r^2$ + быстрый старт смены), `CourseSvgSchematics.tsx` (чертежи 5 курсов и 6 приборов), `DailyQuestsPanel.tsx`, `CourseMapScreen.tsx` (3-колоночная студия на `xl:`, картриджи курсов, Bento-модули и босс-кейсы), `GlossaryDrawer.tsx`, `LessonRunner.tsx` (комбо + клавиши `1–4` / `Enter`), `QuestionRenderers.tsx`, `FeedbackDrawer.tsx`.
  - `reigns/` — `ReignsScreen.tsx` (2-колоночный кокпит на `lg:+`), `ScaleMeters.tsx`, `SwipeCardDeck.tsx` (3D-стопка карт, световой блик при наклоне, клавиши `ArrowLeft`/`ArrowRight` с защитой от двойного свайпа).
  - `profile/` — `ProfileScreen.tsx` (Bento-досье инженера с редактируемым именем), `ArtifactsVault.tsx` (витрина 6 приборов), `ActivityHeatmap.tsx`, `LeagueLeaderboard.tsx`.

## 2. Контракты данных

- **`LuxQuestion`:** `correctAnswer` хранится по значению (не по букве позиции). Для `matching` элементы `options` маркируются префиксами `L::` и `R::`, а `correctAnswer` — пары `"<L> => <R>"`.
- **`ReignsScenario`:** `unlockedByDefault || demoMode || unlockedScenarioIds.includes(id) || completedModules.includes("<courseId>:<moduleNumber>")`.
- **`localStorage`:** версионированный ключ `luxlab_state_v1` (`version: 1`) с безопасной миграцией старых сохранений v1.

## 3. Дизайн-инварианты (`system.md` v2)

- Адаптивная инженерная студия `max-w-[1400px] mx-auto`: шасси `#0A0C0F` с чертёжной сеткой `.drafting-grid`, панели `#11161E`, тактильные карточки `#161C26` / `#1D2533` с верхним бликом `inset 0 1px 0 rgba(255,255,255,0.07)` и гранями `#252F3F` / `#3B4A62`.
- Единый сигнальный акцент — тёплый вольфрамовый янтарь `#F5A623` (`#FFB84D` hover, текст поверх него строго `#0A0C0F`), допуск `#2FD08F`, авария `#F25F5C` (без переключателя `data-kelvin`).
- Строгий запрет: 0 эмодзи и 0 фиолетовых/неоновых градиентов (`purple`, `violet`, `fuchsia`, `indigo`) во всём коде и текстах UI. Только векторная геометрия (`lucide-react` + технические SVG-чертежи) и `tabular-nums` на всех цифрах.

## 4. Команды проверки

```powershell
python -m unittest scripts/test_parse_content.py
npm run typecheck
npm test
npm run build
```
