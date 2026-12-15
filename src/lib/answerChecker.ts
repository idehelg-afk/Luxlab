import type { LuxQuestion, UserAnswerValue } from '@/types/luxlab';

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0',
  '¹': '1',
  '²': '2',
  '³': '3',
  '⁴': '4',
  '⁵': '5',
  '⁶': '6',
  '⁷': '7',
  '⁸': '8',
  '⁹': '9',
  '⁻': '-',
  '⁺': '+',
};

const GREEK_ALIASES: Record<string, string> = {
  ν: 'nu',
  v: 'nu',
  ню: 'nu',
  nu: 'nu',
  λ: 'lambda',
  lambda: 'lambda',
  лямбда: 'lambda',
  φ: 'phi',
  ф: 'phi',
  phi: 'phi',
  фи: 'phi',
  ω: 'omega',
  омега: 'omega',
  omega: 'omega',
  η: 'eta',
  eta: 'eta',
  эта: 'eta',
  β: 'beta',
  beta: 'beta',
  бета: 'beta',
  ρ: 'rho',
  rho: 'rho',
  ро: 'rho',
  τ: 'tau',
  tau: 'tau',
  тау: 'tau',
  α: 'alpha',
  alpha: 'alpha',
  альфа: 'alpha',
  γ: 'gamma',
  gamma: 'gamma',
  гамма: 'gamma',
  ε: 'epsilon',
  epsilon: 'epsilon',
  эпсилон: 'epsilon',
  σ: 'sigma',
  sigma: 'sigma',
  сигма: 'sigma',
  π: 'pi',
  pi: 'pi',
  пи: 'pi',
};

interface NormalizedUnit {
  canonical: string;
  scale: number;
}

const UNIT_TABLE: Record<string, NormalizedUnit> = {
  // Power / Flux
  вт: { canonical: 'w', scale: 1 },
  w: { canonical: 'w', scale: 1 },
  мвт: { canonical: 'w', scale: 1e-3 },
  mw: { canonical: 'w', scale: 1e-3 },
  мквт: { canonical: 'w', scale: 1e-6 },
  uw: { canonical: 'w', scale: 1e-6 },
  μw: { canonical: 'w', scale: 1e-6 },
  нвт: { canonical: 'w', scale: 1e-9 },
  nw: { canonical: 'w', scale: 1e-9 },
  квт: { canonical: 'w', scale: 1e3 },
  kw: { canonical: 'w', scale: 1e3 },
  // Radiant intensity
  'вт/ср': { canonical: 'w/sr', scale: 1 },
  'w/sr': { canonical: 'w/sr', scale: 1 },
  // Irradiance
  'вт/м2': { canonical: 'w/m2', scale: 1 },
  'w/m2': { canonical: 'w/m2', scale: 1 },
  // Energy
  дж: { canonical: 'j', scale: 1 },
  j: { canonical: 'j', scale: 1 },
  мдж: { canonical: 'j', scale: 1e-3 },
  mj: { canonical: 'j', scale: 1e-3 },
  кдж: { canonical: 'j', scale: 1e3 },
  kj: { canonical: 'j', scale: 1e3 },
  эв: { canonical: 'ev', scale: 1 },
  ev: { canonical: 'ev', scale: 1 },
  // Radiant exposure
  'дж/м2': { canonical: 'j/m2', scale: 1 },
  'j/m2': { canonical: 'j/m2', scale: 1 },
  // Photometric
  лм: { canonical: 'lm', scale: 1 },
  lm: { canonical: 'lm', scale: 1 },
  лк: { canonical: 'lx', scale: 1 },
  lx: { canonical: 'lx', scale: 1 },
  'лм/м2': { canonical: 'lx', scale: 1 },
  'lm/m2': { canonical: 'lx', scale: 1 },
  кд: { canonical: 'cd', scale: 1 },
  cd: { canonical: 'cd', scale: 1 },
  'кд/м2': { canonical: 'cd/m2', scale: 1 },
  'cd/m2': { canonical: 'cd/m2', scale: 1 },
  нит: { canonical: 'cd/m2', scale: 1 },
  nit: { canonical: 'cd/m2', scale: 1 },
  // Length / Wavelength
  м: { canonical: 'm', scale: 1 },
  m: { canonical: 'm', scale: 1 },
  см: { canonical: 'm', scale: 1e-2 },
  cm: { canonical: 'm', scale: 1e-2 },
  мм: { canonical: 'm', scale: 1e-3 },
  mm: { canonical: 'm', scale: 1e-3 },
  мкм: { canonical: 'm', scale: 1e-6 },
  um: { canonical: 'm', scale: 1e-6 },
  μm: { canonical: 'm', scale: 1e-6 },
  нм: { canonical: 'm', scale: 1e-9 },
  nm: { canonical: 'm', scale: 1e-9 },
  // Frequency / Speed
  гц: { canonical: 'hz', scale: 1 },
  hz: { canonical: 'hz', scale: 1 },
  кгц: { canonical: 'hz', scale: 1e3 },
  khz: { canonical: 'hz', scale: 1e3 },
  мгц: { canonical: 'hz', scale: 1e6 },
  mhz: { canonical: 'hz', scale: 1e6 },
  'м/с': { canonical: 'm/s', scale: 1 },
  'm/s': { canonical: 'm/s', scale: 1 },
  // Current & Responsivity
  а: { canonical: 'a', scale: 1 },
  a: { canonical: 'a', scale: 1 },
  ма: { canonical: 'a', scale: 1e-3 },
  ma: { canonical: 'a', scale: 1e-3 },
  мка: { canonical: 'a', scale: 1e-6 },
  ua: { canonical: 'a', scale: 1e-6 },
  μa: { canonical: 'a', scale: 1e-6 },
  на: { canonical: 'a', scale: 1e-9 },
  na: { canonical: 'a', scale: 1e-9 },
  'а/вт': { canonical: 'a/w', scale: 1 },
  'a/w': { canonical: 'a/w', scale: 1 },
  // Optical power
  дптр: { canonical: 'dpt', scale: 1 },
  dpt: { canonical: 'dpt', scale: 1 },
  dptr: { canonical: 'dpt', scale: 1 },
  // Temperature
  к: { canonical: 'k', scale: 1 },
  k: { canonical: 'k', scale: 1 },
  // Percent
  '%': { canonical: '%', scale: 1 },
  // Multiplier words (treated as dimensionless)
  раз: { canonical: '', scale: 1 },
  раза: { canonical: '', scale: 1 },
};

function convertUnicodeSuperscripts(raw: string): string {
  return raw.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (seq) => {
    const plain = seq
      .split('')
      .map((ch) => SUPERSCRIPT_MAP[ch] ?? ch)
      .join('');
    return `^${plain}`;
  });
}

function normalizeBasicText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, ' ');
}

function normalizeAliasToken(raw: string): string {
  const cleaned = normalizeBasicText(raw)
    .replace(/\s*-\s*/g, '-')
    .replace(/[.,;:!?]+$/g, '')
    .trim();
  if (GREEK_ALIASES[cleaned]) {
    return GREEK_ALIASES[cleaned];
  }
  return cleaned;
}

export function normalizeUnit(unitRaw: string): NormalizedUnit {
  const cleaned = convertUnicodeSuperscripts(unitRaw)
    .trim()
    .toLowerCase()
    .replace(/\^/g, '')
    .replace(/\s+/g, '')
    .replace(/[.,;:]+$/g, '');

  if (!cleaned) {
    return { canonical: '', scale: 1 };
  }
  if (UNIT_TABLE[cleaned]) {
    return UNIT_TABLE[cleaned];
  }
  return { canonical: cleaned, scale: 1 };
}

export interface ParsedMeasurement {
  value: number;
  unit: string;
}

/**
 * Parses a single numeric expression with optional scientific notation and unit.
 * Supports: "3,31 × 10⁻¹⁹ Дж", "3.31e-19 J", "2 * 10^-8 Вт", "+4 дптр", "В 16 раз".
 */
export function parseScientificInput(raw: string): ParsedMeasurement | null {
  const normalized = convertUnicodeSuperscripts(raw)
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ');

  if (!normalized) return null;

  // Match number with optional scientific notation:
  // (sign? digits (.digits)?) followed optionally by (e/E sign? digits) OR ([×*xх] 10 ^? sign? digits)
  const regex =
    /([+-]?\d+(?:\.\d+)?)(?:\s*(?:[eE]\s*([+-]?\d+)|[×*xх]\s*10\s*\^?\s*([+-]?\d+)))?/;

  const match = regex.exec(normalized);
  if (!match) return null;

  const mantissa = Number.parseFloat(match[1]);
  if (Number.isNaN(mantissa)) return null;

  const expStr = match[2] ?? match[3];
  const exponent = expStr !== undefined ? Number.parseInt(expStr, 10) : 0;
  if (Number.isNaN(exponent)) return null;

  const value = mantissa * 10 ** exponent;
  const trailing = normalized.slice(match.index + match[0].length).trim();

  // Extract first unit-like token (letters, %, /, superscript digits)
  const unitMatch = /^([a-zа-яёμ%]+(?:\/[a-zа-яёμ0-9^]+)?)/i.exec(trailing);
  const unit = unitMatch ? unitMatch[1] : '';

  return { value, unit };
}

function extractAllNumbers(raw: string): number[] {
  const normalized = convertUnicodeSuperscripts(raw)
    .replace(/[−–—]/g, '-')
    .replace(/(\d),(\d)/g, '$1.$2');
  const regex =
    /([+-]?\d+(?:\.\d+)?)(?:\s*(?:[eE]\s*([+-]?\d+)|[×*xх]\s*10\s*\^?\s*([+-]?\d+)))?/g;
  const values: number[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(normalized)) !== null) {
    const m = Number.parseFloat(match[1]);
    const expStr = match[2] ?? match[3];
    const exp = expStr !== undefined ? Number.parseInt(expStr, 10) : 0;
    if (!Number.isNaN(m) && !Number.isNaN(exp)) {
      values.push(m * 10 ** exp);
    }
  }
  return values;
}

function isWithinTolerance(actual: number, expected: number, relTolerance = 0.02): boolean {
  if (expected === 0) {
    return Math.abs(actual) <= 1e-9;
  }
  // Ensure same sign when expected is non-zero
  if (Math.sign(actual) !== Math.sign(expected)) {
    return false;
  }
  return Math.abs(actual - expected) / Math.abs(expected) <= relTolerance + 1e-12;
}

function compareMeasurements(user: ParsedMeasurement, expected: ParsedMeasurement): boolean {
  const expUnit = normalizeUnit(expected.unit);
  const usrUnit = normalizeUnit(user.unit);

  // If user omitted unit, compare numeric value directly against expected's display value
  if (!usrUnit.canonical) {
    return isWithinTolerance(user.value, expected.value);
  }

  // If expected has a unit and user supplied a unit, units must match in canonical dimension
  if (expUnit.canonical) {
    if (usrUnit.canonical !== expUnit.canonical) {
      return false;
    }
    return isWithinTolerance(user.value * usrUnit.scale, expected.value * expUnit.scale);
  }

  // Expected is dimensionless, user gave "%" vs ratio (e.g. expected 0.35, user "35%")
  if (usrUnit.canonical === '%' && Math.abs(expected.value) <= 1) {
    return isWithinTolerance(user.value / 100, expected.value);
  }

  return isWithinTolerance(user.value, expected.value);
}

function buildCalculationCandidates(canonicalRaw: string): string[] {
  const candidates: string[] = [];
  const parens: string[] = [];
  const withoutParens = canonicalRaw
    .replace(/\(([^)]+)\)/g, (_m, inner: string) => {
      parens.push(inner.replace(/^или\s+/i, '').trim());
      return '';
    })
    .trim();

  if (withoutParens) candidates.push(withoutParens);
  for (const p of parens) {
    if (p) candidates.push(p);
  }
  return candidates;
}

function checkCalculation(canonicalRaw: string, userRaw: string): boolean {
  const trimmedUser = userRaw.trim();
  if (!trimmedUser) return false;

  // Handle multi-value answers like "Дисперсия 100; СКО 10"
  if (canonicalRaw.includes(';')) {
    const expectedNums = extractAllNumbers(canonicalRaw);
    const userNums = extractAllNumbers(trimmedUser);
    if (expectedNums.length > 1) {
      if (userNums.length === expectedNums.length) {
        return expectedNums.every((exp, idx) => isWithinTolerance(userNums[idx], exp));
      }
      return false;
    }
    // Single number with text note like "β = −3; изображение перевёрнутое"
    if (expectedNums.length === 1 && userNums.length >= 1) {
      return isWithinTolerance(userNums[0], expectedNums[0]);
    }
  }

  const parsedUser = parseScientificInput(trimmedUser);
  if (!parsedUser) {
    return normalizeAliasToken(trimmedUser) === normalizeAliasToken(canonicalRaw);
  }

  const candidates = buildCalculationCandidates(canonicalRaw);
  for (const candidate of candidates) {
    const parsedExpected = parseScientificInput(candidate);
    if (parsedExpected && compareMeasurements(parsedUser, parsedExpected)) {
      return true;
    }
  }

  return false;
}

function buildOpenFillBlankCandidates(canonicalRaw: string): string[] {
  const set = new Set<string>();
  const add = (val: string): void => {
    const norm = normalizeAliasToken(val);
    if (norm) set.add(norm);
    // Also strip trailing Russian adjective case endings differences for single-word answers
    if (norm.endsWith('%')) {
      set.add(norm.slice(0, -1).trim());
    }
  };

  add(canonicalRaw);

  const withoutParens = canonicalRaw
    .replace(/\(([^)]+)\)/g, (_m, inner: string) => {
      const cleanedInner = inner.replace(/^или\s+/i, '').trim();
      add(cleanedInner);
      for (const part of cleanedInner.split(/[,;/]/)) {
        add(part);
      }
      return '';
    })
    .trim();

  add(withoutParens);

  // Also accept comma/dot decimal equivalence for numeric fill_blank (e.g. "63,2%" <-> "63.2%")
  const snapshot = Array.from(set);
  for (const item of snapshot) {
    if (/\d,\d/.test(item)) {
      set.add(item.replace(/(\d),(\d)/g, '$1.$2'));
    }
    if (/\d\.\d/.test(item)) {
      set.add(item.replace(/(\d)\.(\d)/g, '$1,$2'));
    }
  }

  return Array.from(set);
}

function checkOpenFillBlank(canonicalRaw: string, userRaw: string): boolean {
  const userNorm = normalizeAliasToken(userRaw);
  if (!userNorm) return false;

  const candidates = buildOpenFillBlankCandidates(canonicalRaw);
  if (candidates.includes(userNorm)) {
    return true;
  }

  // Handle decimal comma/dot normalization on user input
  const userDot = userNorm.replace(/(\d),(\d)/g, '$1.$2');
  if (candidates.includes(userDot)) {
    return true;
  }

  // Handle numeric match if canonical is numeric/percentage like "63% (или 63,2%)"
  const userNum = parseScientificInput(userRaw);
  if (userNum) {
    for (const candidate of buildCalculationCandidates(canonicalRaw)) {
      const expNum = parseScientificInput(candidate);
      if (expNum && compareMeasurements(userNum, expNum)) {
        return true;
      }
    }
  }

  // Handle simple Russian grammatical stem equivalence for single-word scientific terms (len >= 6)
  if (!userNorm.includes(' ') && userNorm.length >= 6) {
    const userStem = userNorm.slice(0, -2);
    for (const cand of candidates) {
      if (!cand.includes(' ') && cand.length >= 6 && cand.slice(0, -2) === userStem) {
        return true;
      }
    }
  }

  return false;
}

export function checkAnswer(question: LuxQuestion, userAnswer: UserAnswerValue): boolean {
  switch (question.type) {
    case 'single_choice':
    case 'true_false': {
      if (typeof userAnswer !== 'string') return false;
      const expected = Array.isArray(question.correctAnswer)
        ? question.correctAnswer[0] ?? ''
        : question.correctAnswer;
      return normalizeBasicText(userAnswer) === normalizeBasicText(expected);
    }

    case 'multiple_choice': {
      if (!Array.isArray(userAnswer)) return false;
      const expectedList = Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : [question.correctAnswer];
      const expectedSet = new Set(expectedList.map(normalizeBasicText));
      const userSet = new Set(userAnswer.map(normalizeBasicText));
      if (expectedSet.size !== userSet.size) return false;
      for (const item of expectedSet) {
        if (!userSet.has(item)) return false;
      }
      return true;
    }

    case 'ordering': {
      if (!Array.isArray(userAnswer)) return false;
      const expectedList = Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : [question.correctAnswer];
      if (userAnswer.length !== expectedList.length) return false;
      return expectedList.every(
        (item, index) => normalizeBasicText(userAnswer[index] ?? '') === normalizeBasicText(item),
      );
    }

    case 'matching': {
      const expectedPairs = Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : [question.correctAnswer];
      const expectedMap = new Map<string, string>();
      for (const pair of expectedPairs) {
        const [left, right] = pair.split('=>');
        if (left !== undefined && right !== undefined) {
          expectedMap.set(normalizeBasicText(left), normalizeBasicText(right));
        }
      }

      if (Array.isArray(userAnswer)) {
        if (userAnswer.length !== expectedMap.size) return false;
        const userMap = new Map<string, string>();
        for (const pair of userAnswer) {
          const [left, right] = pair.split('=>');
          if (left === undefined || right === undefined) return false;
          userMap.set(normalizeBasicText(left), normalizeBasicText(right));
        }
        if (userMap.size !== expectedMap.size) return false;
        for (const [k, v] of expectedMap) {
          if (userMap.get(k) !== v) return false;
        }
        return true;
      }

      if (typeof userAnswer === 'object' && userAnswer !== null) {
        const entries = Object.entries(userAnswer);
        if (entries.length !== expectedMap.size) return false;
        for (const [k, v] of entries) {
          if (expectedMap.get(normalizeBasicText(k)) !== normalizeBasicText(v)) {
            return false;
          }
        }
        return true;
      }

      return false;
    }

    case 'fill_blank': {
      if (typeof userAnswer !== 'string') return false;
      const expected = Array.isArray(question.correctAnswer)
        ? question.correctAnswer[0] ?? ''
        : question.correctAnswer;
      if (question.options && question.options.length > 0) {
        return normalizeBasicText(userAnswer) === normalizeBasicText(expected);
      }
      return checkOpenFillBlank(expected, userAnswer);
    }

    case 'calculation': {
      if (typeof userAnswer !== 'string') return false;
      const expected = Array.isArray(question.correctAnswer)
        ? question.correctAnswer[0] ?? ''
        : question.correctAnswer;
      return checkCalculation(expected, userAnswer);
    }
  }
}

export function formatCorrectAnswer(question: LuxQuestion): string {
  if (!Array.isArray(question.correctAnswer)) {
    return question.correctAnswer;
  }
  if (question.type === 'matching') {
    return question.correctAnswer.map((p) => p.replace(' => ', ' -> ')).join(' | ');
  }
  if (question.type === 'ordering') {
    return question.correctAnswer.map((item, idx) => `${idx + 1}. ${item}`).join(' -> ');
  }
  return question.correctAnswer.join('; ');
}
