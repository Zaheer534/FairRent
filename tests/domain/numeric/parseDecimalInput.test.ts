import {
  decimalDigitsToScaledInteger,
  parseDecimalInput,
} from '@/domain/numeric/parseDecimalInput';

const digits = (integerDigits: string, fractionDigits: string) => ({
  ok: true,
  value: { integerDigits, fractionDigits },
});
const failure = (code: string, params?: Record<string, number>) => ({
  ok: false,
  issues: [params === undefined ? { code, path: [] } : { code, path: [], params }],
});

describe('parseDecimalInput', () => {
  describe('valid input', () => {
    it.each([
      ['12.5', 2, digits('12', '5')],
      ['12,5', 2, digits('12', '5')],
      ['12\u066B5', 2, digits('12', '5')],
      ['0050', 2, digits('50', '')],
      ['.5', 2, digits('0', '5')],
      ['5.', 2, digits('5', '')],
      ['0', 2, digits('0', '')],
      ['0.00', 2, digits('0', '00')],
      ['1.234', 3, digits('1', '234')],
      ['1235', 0, digits('1235', '')],
    ])('parses %j with %i fraction digits', (text, max, expected) => {
      expect(parseDecimalInput(text, max)).toEqual(expected);
    });

    it.each([
      ['spaces', '  12.5  '],
      ['no-break spaces', '\u00A012.5\u00A0'],
      ['a tab and a line feed', '\t12.5\n'],
      ['U+3000 and U+FEFF', '\u300012.5\uFEFF'],
    ])('trims leading and trailing whitespace: %s', (_label, text) => {
      expect(parseDecimalInput(text, 2)).toEqual(digits('12', '5'));
    });

    describe('the explicit 25-character trim set', () => {
      // The 25 code points that ECMAScript String.prototype.trim() removes.
      const TRIM_SET = [
        0x0009, 0x000a, 0x000b, 0x000c, 0x000d, 0x0020, 0x00a0, 0x1680, 0x2000, 0x2001, 0x2002,
        0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f,
        0x205f, 0x3000, 0xfeff,
      ];
      const cases = TRIM_SET.map((codePoint) => [
        `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`,
        String.fromCharCode(codePoint),
      ]);

      it('matches what Node trim() removes', () => {
        const removed: number[] = [];
        for (let codePoint = 0; codePoint <= 0xffff; codePoint += 1) {
          if (`${String.fromCharCode(codePoint)}5`.trim() === '5') removed.push(codePoint);
        }
        expect(removed).toEqual(TRIM_SET);
      });

      it.each(cases)('trims %s at the start and end', (_label, space) => {
        expect(parseDecimalInput(`${space}12.5${space}`, 2)).toEqual(digits('12', '5'));
      });

      it.each(cases)('rejects %s between digits', (_label, space) => {
        expect(parseDecimalInput(`1${space}2`, 2)).toEqual(failure('grouping_separator'));
      });

      it.each([
        ['U+0085', '\u0085'],
        ['U+180E', '\u180E'],
        ['U+200B', '\u200B'],
      ])('does not trim %s, which is outside the set', (_label, character) => {
        expect(parseDecimalInput(`${character}12`, 2)).toEqual(failure('invalid_number'));
      });
    });
  });

  describe('digit scripts', () => {
    it.each([
      ['ASCII', 0x0030],
      ['Arabic-Indic', 0x0660],
      ['Extended Arabic-Indic', 0x06f0],
      ['Devanagari', 0x0966],
      ['Bengali', 0x09e6],
    ])('converts all ten %s digits to 0–9', (_label, zero) => {
      const text = Array.from({ length: 10 }, (_, index) => String.fromCharCode(zero + index)).join(
        '',
      );
      expect(parseDecimalInput(text, 0)).toEqual(digits('123456789', ''));
      expect(parseDecimalInput(`${text.slice(1, 3)}.${text.slice(5, 6)}`, 2)).toEqual(
        digits('12', '5'),
      );
    });

    it('accepts Arabic-Indic digits with the Arabic decimal separator', () => {
      expect(parseDecimalInput('\u0661\u0662\u066B\u0665', 2)).toEqual(digits('12', '5'));
    });
  });

  describe('rejected input', () => {
    it.each([
      ['empty', ''],
      ['only whitespace', '  \u00A0 '],
    ])('rejects %s input as required', (_label, text) => {
      expect(parseDecimalInput(text, 2)).toEqual(failure('required'));
    });

    it.each([
      ['an internal space', '1 000'],
      ['an internal no-break space', '1\u00A0000'],
      ['an internal narrow no-break space', '1\u202F000'],
      ['an apostrophe', "1'000"],
      ['a right single quotation mark', '1\u2019000'],
      ['the Arabic thousands separator', '1\u066C000'],
      ['two separators', '60,000.00'],
      ['two points', '1.2.3'],
      ['an internal tab', '1\t000'],
    ])('rejects %s as a grouping separator', (_label, text) => {
      expect(parseDecimalInput(text, 2)).toEqual(failure('grouping_separator'));
    });

    it.each([
      ['a plus sign', '+5'],
      ['a minus sign', '-5'],
      ['exponent notation', '1e3'],
      ['a currency symbol', '$5'],
      ['a currency code', 'USD5'],
      ['letters', 'abc'],
      ['a trailing letter', '5x'],
      ['a separator only', '.'],
      ['a comma only', ','],
      ['an emoji', '5\u{1F600}'],
      ['a fullwidth digit', '\uFF15'],
    ])('rejects %s as an invalid number', (_label, text) => {
      expect(parseDecimalInput(text, 2)).toEqual(failure('invalid_number'));
    });

    it.each(['5.', '.5', '5,0', '5\u066B0'])(
      'rejects any separator when no fraction digits are allowed: %j',
      (text) => {
        expect(parseDecimalInput(text, 0)).toEqual(failure('fraction_not_allowed'));
      },
    );

    it.each([
      ['1.234', 2],
      ['1.500', 2],
      ['1.2345', 3],
    ])('rejects %j with more than %i fraction digits, without rounding', (text, max) => {
      expect(parseDecimalInput(text, max)).toEqual(failure('too_many_fraction_digits', { max }));
    });
  });

  describe('at most 12 digits before the separator', () => {
    it('accepts 12 digits and rejects 13', () => {
      expect(parseDecimalInput('999999999999.99', 2)).toEqual(digits('999999999999', '99'));
      expect(parseDecimalInput('1000000000000', 2)).toEqual(
        failure('too_many_integer_digits', { max: 12 }),
      );
    });

    it.each([
      ['999999999999', digits('999999999999', '')],
      ['000000000001', digits('1', '')],
    ])('accepts %j (12 integer digits)', (text, expected) => {
      expect(parseDecimalInput(text, 0)).toEqual(expected);
    });

    it.each(['1000000000000', '0000999999999999', '0000000000001'])(
      'rejects %j (more than 12 integer digits, leading zeros included)',
      (text) => {
        expect(parseDecimalInput(text, 0)).toEqual(failure('too_many_integer_digits', { max: 12 }));
      },
    );
  });
});

describe('decimalDigitsToScaledInteger', () => {
  it.each([
    [{ integerDigits: '12', fractionDigits: '5' }, 2, 1250],
    [{ integerDigits: '0', fractionDigits: '005' }, 3, 5],
    [{ integerDigits: '1235', fractionDigits: '' }, 0, 1235],
    [{ integerDigits: '999999999999', fractionDigits: '999' }, 3, 999999999999999],
  ])('scales %j by 10^%i exactly', (value, scale, expected) => {
    expect(decimalDigitsToScaledInteger(value, scale)).toBe(expected);
  });
});
