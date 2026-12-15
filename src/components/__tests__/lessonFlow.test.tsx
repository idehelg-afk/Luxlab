import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LessonRunner } from '@/components/courses/LessonRunner';
import type { LuxQuestion } from '@/types/luxlab';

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

describe('LessonRunner & FeedbackDrawer UI smoke tests', () => {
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

    // Strictly hidden before submitting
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

    // First left item ("Поток излучения") is pre-selected; pair it with "Вт"
    fireEvent.click(screen.getByRole('button', { name: /^Вт$/ }));
    // Second left item ("Облучённость") is auto-selected; pair it with "Вт/м²"
    fireEvent.click(screen.getByRole('button', { name: /^Вт\/м²$/ }));

    const submitBtn = screen.getByRole('button', { name: 'Проверить ответ' });
    expect(submitBtn).toBeEnabled();
    fireEvent.click(submitBtn);

    expect(onAnswered).toHaveBeenCalledWith(matchingQ, true);
    expect(screen.getByText('ВЕРНО')).toBeInTheDocument();
  });

  it('supports interactive ordering with ArrowUp/ArrowDown controls', () => {
    const onAnswered = vi.fn();
    // With rng=() => 0.99, shuffle keeps ['Проявление', 'Фиксирование', 'Сушка'],
    // and prepareQuestionForDisplay rotates it to ['Фиксирование', 'Сушка', 'Проявление']
    render(
      <LessonRunner
        title="Порядок"
        questions={[orderingQ]}
        rng={() => 0.99}
        onQuestionAnswered={onAnswered}
        onExit={() => {}}
      />,
    );

    // Move "Проявление" up twice to index 0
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
});
