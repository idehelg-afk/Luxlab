import { describe, expect, it } from 'vitest';
import { checkAnswer, formatCorrectAnswer, parseScientificInput } from '@/lib/answerChecker';
import type { LuxQuestion } from '@/types/luxlab';

const baseMeta = {
  courseId: 'base' as const,
  moduleNumber: 1,
  moduleTitle: 'Тестовый модуль',
  stage: 'theory' as const,
  difficulty: 1 as const,
  explanation: 'Пояснение',
  sourceSlide: 'Сл. 1',
};

describe('answerChecker', () => {
  it('checks single_choice and true_false by value', () => {
    const sc: LuxQuestion = {
      ...baseMeta,
      id: '01.01',
      type: 'single_choice',
      prompt: 'Вторичный источник?',
      options: ['Солнце', 'Луна'],
      correctAnswer: 'Луна',
    };
    expect(checkAnswer(sc, 'Луна')).toBe(true);
    expect(checkAnswer(sc, ' луна ')).toBe(true);
    expect(checkAnswer(sc, 'Солнце')).toBe(false);

    const tf: LuxQuestion = {
      ...baseMeta,
      id: '01.03',
      type: 'true_false',
      prompt: 'c ≈ 3e8 м/с?',
      options: ['Верно', 'Неверно'],
      correctAnswer: 'Верно',
    };
    expect(checkAnswer(tf, 'Верно')).toBe(true);
    expect(checkAnswer(tf, 'Неверно')).toBe(false);
  });

  it('checks multiple_choice as order-independent set', () => {
    const mc: LuxQuestion = {
      ...baseMeta,
      id: '01.02',
      type: 'multiple_choice',
      prompt: 'Волновые явления?',
      options: ['Интерференция', 'дифракция', 'фотоэффект'],
      correctAnswer: ['Интерференция', 'дифракция'],
    };
    expect(checkAnswer(mc, ['дифракция', 'Интерференция'])).toBe(true);
    expect(checkAnswer(mc, ['Интерференция'])).toBe(false);
    expect(checkAnswer(mc, ['Интерференция', 'дифракция', 'фотоэффект'])).toBe(false);
  });

  it('checks matching pairs via record or string array', () => {
    const m: LuxQuestion = {
      ...baseMeta,
      id: '02.02',
      type: 'matching',
      prompt: 'Сопоставьте величины и единицы.',
      options: ['L::Поток излучения', 'L::Облучённость', 'R::Вт', 'R::Вт/м²'],
      correctAnswer: ['Поток излучения => Вт', 'Облучённость => Вт/м²'],
    };
    expect(
      checkAnswer(m, {
        'Поток излучения': 'Вт',
        'Облучённость': 'Вт/м²',
      }),
    ).toBe(true);
    expect(
      checkAnswer(m, {
        'Поток излучения': 'Вт/м²',
        'Облучённость': 'Вт',
      }),
    ).toBe(false);
    expect(checkAnswer(m, ['Облучённость => Вт/м²', 'Поток излучения => Вт'])).toBe(true);
  });

  it('checks ordering strictly by sequence', () => {
    const ord: LuxQuestion = {
      ...baseMeta,
      id: '06.03',
      type: 'ordering',
      prompt: 'Этапы обработки негатива.',
      options: ['Фиксирование', 'Проявление', 'Сушка'],
      correctAnswer: ['Проявление', 'Фиксирование', 'Сушка'],
    };
    expect(checkAnswer(ord, ['Проявление', 'Фиксирование', 'Сушка'])).toBe(true);
    expect(checkAnswer(ord, ['Фиксирование', 'Проявление', 'Сушка'])).toBe(false);
  });

  it('checks fill_blank with options and open text with Greek/Latin aliases and core extraction', () => {
    const withOpts: LuxQuestion = {
      ...baseMeta,
      id: 'F-01.08',
      type: 'fill_blank',
      prompt: 'E = h□',
      options: ['ν', 'ν²', '1/ν'],
      correctAnswer: 'ν',
    };
    expect(checkAnswer(withOpts, 'ν')).toBe(true);
    expect(checkAnswer(withOpts, 'ν²')).toBe(false);

    const openGreek: LuxQuestion = {
      ...baseMeta,
      id: '01.06',
      type: 'fill_blank',
      prompt: 'E = h × □',
      correctAnswer: 'ν (частота)',
    };
    expect(checkAnswer(openGreek, 'ν')).toBe(true);
    expect(checkAnswer(openGreek, 'v')).toBe(true);
    expect(checkAnswer(openGreek, 'ню')).toBe(true);
    expect(checkAnswer(openGreek, 'частота')).toBe(true);
    expect(checkAnswer(openGreek, 'ν (частота)')).toBe(true);
    expect(checkAnswer(openGreek, 'λ')).toBe(false);

    const openLaw: LuxQuestion = {
      ...baseMeta,
      id: '03.06',
      type: 'fill_blank',
      prompt: 'Закон ослабления □',
      correctAnswer: 'Бугера — Ламберта — Бера (Бугера)',
    };
    expect(checkAnswer(openLaw, 'Бугера')).toBe(true);
    expect(checkAnswer(openLaw, 'Бугера-Ламберта-Бера')).toBe(true);

    const openPercent: LuxQuestion = {
      ...baseMeta,
      id: '07.04',
      type: 'fill_blank',
      prompt: 'Достигает □',
      correctAnswer: '63% (или 63,2%)',
    };
    expect(checkAnswer(openPercent, '63%')).toBe(true);
    expect(checkAnswer(openPercent, '63.2%')).toBe(true);
    expect(checkAnswer(openPercent, '63,2')).toBe(true);
  });

  it('parses scientific notation with comma, dot, ×, *, unicode exponents, and units', () => {
    expect(parseScientificInput('3,31 × 10⁻¹⁹ Дж')?.value).toBeCloseTo(3.31e-19, 25);
    expect(parseScientificInput('3.31e-19 J')?.value).toBeCloseTo(3.31e-19, 25);
    expect(parseScientificInput('3,31 * 10^-19')?.value).toBeCloseTo(3.31e-19, 25);
    expect(parseScientificInput('2 × 10⁻⁸ Вт')?.value).toBeCloseTo(2e-8, 12);
  });

  it('checks calculation with ±2% tolerance, unit normalization, and parenthetical equivalents', () => {
    const photon: LuxQuestion = {
      ...baseMeta,
      id: '01.07',
      type: 'calculation',
      prompt: 'Энергия фотона при λ = 600 нм',
      correctAnswer: '3,31 × 10⁻¹⁹ Дж',
    };
    expect(checkAnswer(photon, '3,31e-19')).toBe(true);
    expect(checkAnswer(photon, '3.31 × 10^-19 Дж')).toBe(true);
    expect(checkAnswer(photon, '3.30e-19 J')).toBe(true); // within 2%
    expect(checkAnswer(photon, '3.50e-19 Дж')).toBe(false); // > 2%
    expect(checkAnswer(photon, '3.31e-19 Вт')).toBe(false); // wrong unit

    const wattsNano: LuxQuestion = {
      ...baseMeta,
      id: '10.07',
      type: 'calculation',
      prompt: 'Пороговый поток',
      correctAnswer: '2 × 10⁻⁸ Вт (20 нВт)',
    };
    expect(checkAnswer(wattsNano, '20 нВт')).toBe(true);
    expect(checkAnswer(wattsNano, '20 nW')).toBe(true);
    expect(checkAnswer(wattsNano, '2e-8 Вт')).toBe(true);
    expect(checkAnswer(wattsNano, '2e-8')).toBe(true);
    expect(checkAnswer(wattsNano, '200 нВт')).toBe(false);

    const ratio: LuxQuestion = {
      ...baseMeta,
      id: '03.07',
      type: 'calculation',
      prompt: 'Коэффициент поглощения',
      correctAnswer: '0,35 (35%)',
    };
    expect(checkAnswer(ratio, '0.35')).toBe(true);
    expect(checkAnswer(ratio, '0,35')).toBe(true);
    expect(checkAnswer(ratio, '35%')).toBe(true);
    expect(checkAnswer(ratio, '0.5')).toBe(false);

    const diopter: LuxQuestion = {
      ...baseMeta,
      id: '08.07',
      type: 'calculation',
      prompt: 'Оптическая сила',
      correctAnswer: '+4 дптр',
    };
    expect(checkAnswer(diopter, '4')).toBe(true);
    expect(checkAnswer(diopter, '+4 дптр')).toBe(true);
    expect(checkAnswer(diopter, '-4 дптр')).toBe(false);

    const times: LuxQuestion = {
      ...baseMeta,
      id: '03.08',
      type: 'calculation',
      prompt: 'Во сколько раз',
      correctAnswer: 'В 16 раз',
    };
    expect(checkAnswer(times, '16')).toBe(true);
    expect(checkAnswer(times, 'в 16 раз')).toBe(true);
    expect(checkAnswer(times, '8')).toBe(false);

    const multiVal: LuxQuestion = {
      ...baseMeta,
      id: '09.08',
      type: 'calculation',
      prompt: 'Дисперсия и СКО',
      correctAnswer: 'Дисперсия 100; СКО 10',
    };
    expect(checkAnswer(multiVal, '100; 10')).toBe(true);
    expect(checkAnswer(multiVal, 'Дисперсия 100, СКО 10')).toBe(true);
    expect(checkAnswer(multiVal, '100; 20')).toBe(false);
  });

  it('formats correct answers cleanly for display', () => {
    const m: LuxQuestion = {
      ...baseMeta,
      id: '02.02',
      type: 'matching',
      prompt: 'p',
      correctAnswer: ['A => 1', 'B => 2'],
    };
    expect(formatCorrectAnswer(m)).toContain('A -> 1');
  });
});
