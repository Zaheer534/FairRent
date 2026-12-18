import { getCurrency } from '@/domain/money/currencies';
import { parseAmount, validateRentMinor } from '@/domain/money/parseAmount';

const currency = (code: string) => {
  const found = getCurrency(code);
  if (found === undefined) throw new Error(`Unknown test currency ${code}`);
  return found;
};

describe('parseAmount', () => {
  it.each([
    ['1234.5', 'USD', 123450],
    ['1234,50', 'USD', 123450],
    ['60000', 'PKR', 6000000],
    ['1235', 'JPY', 1235],
    ['0.005', 'KWD', 5],
    ['1234.500', 'BHD', 1234500],
    ['999999999999.99', 'USD', 99999999999999],
    ['999999999999.999', 'KWD', 999999999999999],
    ['999999999999', 'JPY', 999999999999],
    ['\u0666\u0660\u0660\u0660\u0660', 'SAR', 6000000],
  ])('parses %j in %s as %i minor units', (text, code, expected) => {
    expect(parseAmount(text, currency(code))).toEqual({ ok: true, value: expected });
  });

  it.each(['0', '0.00', '.0', '000'])('rejects zero rent: %j', (text) => {
    expect(parseAmount(text, currency('USD'))).toEqual({
      ok: false,
      issues: [{ code: 'out_of_range', path: [], params: { min: 1 } }],
    });
  });

  it('rejects decimals for a currency with exponent 0', () => {
    expect(parseAmount('12.0', currency('JPY'))).toEqual({
      ok: false,
      issues: [{ code: 'fraction_not_allowed', path: [] }],
    });
  });

  it('rejects excess precision for the currency', () => {
    expect(parseAmount('1.234', currency('USD'))).toEqual({
      ok: false,
      issues: [{ code: 'too_many_fraction_digits', path: [], params: { max: 2 } }],
    });
  });

  it('rejects 13 digits before the separator', () => {
    expect(parseAmount('1000000000000', currency('KWD')).ok).toBe(false);
  });

  it('counts leading zeros towards the 12-digit limit', () => {
    expect(parseAmount('000000000001', currency('USD'))).toEqual({ ok: true, value: 100 });
    expect(parseAmount('0000999999999999', currency('USD'))).toEqual({
      ok: false,
      issues: [{ code: 'too_many_integer_digits', path: [], params: { max: 12 } }],
    });
  });

  it('passes through decimal input issues', () => {
    expect(parseAmount('60,000.00', currency('PKR'))).toEqual({
      ok: false,
      issues: [{ code: 'grouping_separator', path: [] }],
    });
  });
});

describe('validateRentMinor', () => {
  it.each([
    [1, 2],
    [10 ** 14 - 1, 2],
    [10 ** 12 - 1, 0],
    [10 ** 15 - 1, 3],
  ])('accepts %i minor units with exponent %i', (amount, exponent) => {
    expect(validateRentMinor(amount, exponent)).toEqual([]);
  });

  it.each([
    [0, 2, 10 ** 14],
    [-1, 2, 10 ** 14],
    [10 ** 14, 2, 10 ** 14],
    [10 ** 12, 0, 10 ** 12],
    [10 ** 15, 3, 10 ** 15],
  ])('rejects %i minor units with exponent %i', (amount, exponent, maxExclusive) => {
    expect(validateRentMinor(amount, exponent)).toEqual([
      { code: 'out_of_range', path: [], params: { min: 1, maxExclusive } },
    ]);
  });

  it.each([1.5, Number.NaN, Number.POSITIVE_INFINITY, 2 ** 53])(
    'rejects %p as not a safe integer',
    (amount) => {
      expect(validateRentMinor(amount, 2)).toEqual([{ code: 'not_integer', path: [] }]);
    },
  );
});
