import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { COURSES } from '@/data/contentLoader';
import { LessonRunner } from '@/components/courses/LessonRunner';
import { OpticalBenchHero } from '@/components/courses/OpticalBenchHero';
import { SwipeCardDeck } from '@/components/reigns/SwipeCardDeck';
import type { LuxQuestion, ReignsCard } from '@/types/luxlab';

const singleChoiceQ: LuxQuestion = {
  id: '01.01',
  courseId: 'base',
  moduleNumber: 1,
  moduleTitle: 'Волновые и квантовые свойства излучения',
  stage: 'theory',
  difficulty: 1,
  type: 'single_choice',
  prompt: 'Какой источник относится к вторичным естественным источникам света?',
  options: ['Солнце', 'Луна', 'Звезда'],
  correctAnswer: 'Луна',
  explanation: 'Луна отражает солнечное излучение, а не испускает собственное видимое.',
  sourceSlide: 'Сл. 1–2',
};

const singleChoiceQ2: LuxQuestion = {
  ...singleChoiceQ,
  id: '01.02',
  prompt: 'В чём измеряется световой поток в системе СИ?',
  options: ['Кандела', 'Люмен', 'Люкс'],
  correctAnswer: 'Люмен',
};

const singleChoiceQ3: LuxQuestion = {
  ...singleChoiceQ,
  id: '01.03',
  prompt: 'В чём измеряется освещённость в системе СИ?',
  options: ['Люкс', 'Ватт', 'Стерадиан'],
  correctAnswer: 'Люкс',
};

const matchingQ: LuxQuestion = {
  id: '02.02',
  courseId: 'base',
  moduleNumber: 2,
  moduleTitle: 'Системы величин и единиц',
  stage: 'theory',
  difficulty: 1,
  type: 'matching',
  prompt: 'Сопоставьте энергетические величины и единицы.',
  options: ['L::Поток излучения', 'L::Облучённость', 'R::Вт', 'R::Вт/м²'],
  correctAnswer: ['Поток излучения => Вт', 'Облучённость => Вт/м²'],
  explanation: 'Облучённость учитывает площадь, поток — мощность.',
  sourceSlide: 'Сл. 1–2, 14–15',
};

const orderingQ: LuxQuestion = {
  id: '06.03',
  courseId: 'base',
  moduleNumber: 6,
  moduleTitle: 'Фотохимия',
  stage: 'theory',
  difficulty: 1,
  type: 'ordering',
  prompt: 'Расположите этапы обработки негатива.',
  options: ['Проявление', 'Фиксирование', 'Сушка'],
  correctAnswer: ['Проявление', 'Фиксирование', 'Сушка'],
  explanation: 'Сначала проявление, затем фиксирование и сушка.',
  sourceSlide: 'Сл. 19',
};

const calculationQ: LuxQuestion = {
  id: '01.07',
  courseId: 'base',
  moduleNumber: 1,
  moduleTitle: 'Волновые свойства',
  stage: 'trap',
  difficulty: 3,
  type: 'calculation',
  prompt: 'Определите энергию фотона при λ = 600 нм.',
  correctAnswer: '3,31 × 10⁻¹⁹ Дж',
  explanation: 'E = hc/λ = 3,31 × 10⁻¹⁹ Дж.',
  sourceSlide: 'Сл. 51',
};

describe('LessonRunner, OpticalBenchHero & SwipeCardDeck UI smoke tests', () => {
  it('hides answer, explanation and sourceSlide before submit, then reveals them in FeedbackDrawer after submit', () => {
    const onAnswered = vi.fn();
    render(
      <LessonRunner
        title="Модуль 1"
        questions={[singleChoiceQ]}
        rng={() => 0.99}
        onQuestionAnswered={onAnswered}
        onExit={() => {}}
      />,
    );

    expect(screen.queryByTestId('feedback-drawer')).not.toBeInTheDocument();
    expect(screen.queryByText(singleChoiceQ.explanation)).not.toBeInTheDocument();
    expect(screen.queryByText(singleChoiceQ.sourceSlide)).not.toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: 'Проверить ответ' });
    expect(submitBtn).toBeDisabled();

    fireEvent.click(screen.getByRole('radio', { name: /Луна/ }));
    expect(submitBtn).toBeEnabled();
    fireEvent.click(submitBtn);

    expect(onAnswered).toHaveBeenCalledWith(singleChoiceQ, true);
    expect(screen.getByTestId('feedback-drawer')).toBeInTheDocument();
    expect(screen.getByText('ВЕРНО')).toBeInTheDocument();
    expect(screen.getByTestId('feedback-correct-answer')).toHaveTextContent('Луна');
    expect(screen.getByTestId('feedback-explanation')).toHaveTextContent(singleChoiceQ.explanation);
    expect(screen.getByText('Сл. 1–2')).toBeInTheDocument();
  });

  it('supports interactive matching tap-to-pair flow', () => {
    const onAnswered = vi.fn();
    render(
      <LessonRunner
        title="Сопоставление"
        questions={[matchingQ]}
        rng={() => 0.99}
        onQuestionAnswered={onAnswered}
        onExit={() => {}}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /^Вт$/ }));
    fireEvent.click(screen.getByRole('button', { name: /^Вт\/м²$/ }));

    const submitBtn = screen.getByRole('button', { name: 'Проверить ответ' });
    expect(submitBtn).toBeEnabled();
    fireEvent.click(submitBtn);

    expect(onAnswered).toHaveBeenCalledWith(matchingQ, true);
    expect(screen.getByText('ВЕРНО')).toBeInTheDocument();
  });

  it('supports interactive ordering with ArrowUp/ArrowDown controls', () => {
    const onAnswered = vi.fn();
    render(
      <LessonRunner
        title="Порядок"
        questions={[orderingQ]}
        rng={() => 0.99}
        onQuestionAnswered={onAnswered}
        onExit={() => {}}
      />,
    );

    const upBtn = () => screen.getByRole('button', { name: 'Поднять «Проявление» выше' });
    fireEvent.click(upBtn());
    fireEvent.click(upBtn());

    fireEvent.click(screen.getByRole('button', { name: 'Проверить ответ' }));
    expect(onAnswered).toHaveBeenCalledWith(orderingQ, true);
    expect(screen.getByText('ВЕРНО')).toBeInTheDocument();
  });

  it('supports calculation input with both comma and dot decimal notation', () => {
    const onAnsweredComma = vi.fn();
    const { unmount } = render(
      <LessonRunner
        title="Расчёт (запятая)"
        questions={[calculationQ]}
        onQuestionAnswered={onAnsweredComma}
        onExit={() => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText('Ответ'), {
      target: { value: '3,31e-19 Дж' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Проверить ответ' }));
    expect(onAnsweredComma).toHaveBeenCalledWith(calculationQ, true);
    expect(screen.getByText('ВЕРНО')).toBeInTheDocument();
    unmount();

    const onAnsweredDot = vi.fn();
    render(
      <LessonRunner
        title="Расчёт (точка)"
        questions={[calculationQ]}
        onQuestionAnswered={onAnsweredDot}
        onExit={() => {}}
      />,
    );

    fireEvent.change(screen.getByLabelText('Ответ'), {
      target: { value: '3.31 × 10^-19 J' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Проверить ответ' }));
    expect(onAnsweredDot).toHaveBeenCalledWith(calculationQ, true);
    expect(screen.getByText('ВЕРНО')).toBeInTheDocument();
  });

  it('activates x1.5 combo multiplier badge after 3 consecutive correct answers', () => {
    const onComboAnswer = vi.fn();
    render(
      <LessonRunner
        title="Комбо-серия"
        questions={[singleChoiceQ, singleChoiceQ2, singleChoiceQ3]}
        rng={() => 0.99}
        onComboAnswer={onComboAnswer}
        onExit={() => {}}
      />,
    );

    expect(screen.getByTestId('lesson-combo-counter')).toHaveTextContent('Серия: 0');
    expect(screen.queryByTestId('lesson-combo-multiplier')).not.toBeInTheDocument();

    // Answer 1
    fireEvent.click(screen.getByRole('radio', { name: /Луна/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Проверить ответ' }));
    fireEvent.click(screen.getByRole('button', { name: /Далее/ }));

    // Answer 2
    fireEvent.click(screen.getByRole('radio', { name: /Люмен/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Проверить ответ' }));
    fireEvent.click(screen.getByRole('button', { name: /Далее/ }));

    // Answer 3 -> triggers x1.5 combo badge
    fireEvent.click(screen.getByRole('radio', { name: /Люкс/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Проверить ответ' }));

    expect(onComboAnswer).toHaveBeenLastCalledWith(singleChoiceQ3, true, 3);
    expect(screen.getByTestId('lesson-combo-counter')).toHaveTextContent('Серия: 3');
    expect(screen.getByTestId('lesson-combo-multiplier')).toHaveTextContent('КОМБО x1.5');
  });

  it('renders OpticalBenchHero and recalculates illuminance live when beam angle and distance change', () => {
    const baseCourse = COURSES[0];
    const firstModule = baseCourse.modules[0];

    render(
      <OpticalBenchHero
        recommendedCourse={baseCourse}
        recommendedModule={firstModule}
        moduleSolved={3}
        totalSolvedAllCourses={18}
        totalQuestionsAllCourses={1091}
        mistakeCount={0}
        busyPrimary={false}
        busySecondary={false}
        onContinueShift={() => {}}
        onStartMistakes={() => {}}
        onOpenFormulaTrainer={() => {}}
      />,
    );

    // Default: 60 deg, r = 2.0 m -> E0 = 356 lx
    expect(screen.getByTestId('bench-illuminance')).toHaveTextContent('356 лк');

    // Narrow beam 24 deg at r = 2.0 m -> higher illuminance (2185 lx)
    fireEvent.click(screen.getByTestId('beam-angle-24'));
    expect(screen.getByTestId('bench-illuminance')).toHaveTextContent('2185 лк');

    // Wide beam 100 deg at r = 2.0 m -> lower illuminance (134 lx)
    fireEvent.click(screen.getByTestId('beam-angle-100'));
    expect(screen.getByTestId('bench-illuminance')).toHaveTextContent('134 лк');

    // Increase distance to 4.0 m -> inverse-square drop by 4x (535 / 16 ≈ 33 lx)
    fireEvent.click(screen.getByTestId('beam-dist-4'));
    expect(screen.getByTestId('bench-illuminance')).toHaveTextContent('33 лк');
  });

  it('guards SwipeCardDeck against duplicate keyboard swipe commits on the same card', () => {
    const sampleCard: ReignsCard = {
      id: 'sc01-c01',
      role: 'Директор школы',
      tag: 'CCT',
      prompt: 'Выбираем панели 4000K или 6500K?',
      formulaHint: 'СанПиН: Kп <= 10%',
      left: {
        label: 'Взять 4000K',
        effects: { norms: 10, budget: -10, energy: 0, comfort: 10 },
        feedback: 'Норма',
      },
      right: {
        label: 'Взять 6500K',
        effects: { norms: -10, budget: 10, energy: 0, comfort: -10 },
        feedback: 'Штраф',
      },
    };

    const onChoose = vi.fn();
    render(
      <SwipeCardDeck
        card={sampleCard}
        cardNumber={1}
        totalCards={9}
        onChoose={onChoose}
        onPreviewDirection={() => {}}
      />,
    );

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onChoose).toHaveBeenCalledTimes(1);
    expect(onChoose).toHaveBeenCalledWith('left');
  });
});
