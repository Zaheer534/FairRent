import { DomainError } from '@/domain/errors';
import {
  formatMoney,
  formatMoneyFallback,
  minorUnitsToDecimalString,
} from '@/domain/money/formatMoney';

const USD = { code: 'USD', exponent: 2 };
const PKR = { code: 'PKR', exponent: 2 };
const JPY = { code: 'JPY', exponent: 0 };
const KWD = { code: 'KWD', exponent: 3 };

// Intl output contains invisible characters (U+00A0, U+202F, U+200F); compare without them.
const visible = (text: string) => text.replace(/[\u00A0\u202F]/g, ' ').replace(/\u200F/g, '');

function withoutIntl(run: () => void): void {
  const original = globalThis.Intl;
  Object.defineProperty(globalThis, 'Intl', {
    value: undefined,
    configurable: true,
    writable: true,
  });
  try {
    run();
  } finally {
    Object.defineProperty(globalThis, 'Intl', {
      value: original,
      configurable: true,
      writable: true,
    });
  }
}

describe('minorUnitsToDecimalString', () => {
  it.each([
    [0, 2, '0.00'],
    [5, 3, '0.005'],
    [123450, 2, '1234.50'],
    [1235, 0, '1235'],
    [0, 0, '0'],
    [99999999999999, 2, '999999999999.99'],
    [999999999999999, 3, '999999999999.999'],
  ])('converts %i with exponent %i to %j', (amount, exponent, expected) => {
    expect(minorUnitsToDecimalString(amount, exponent)).toBe(expected);
  });
});

describe('formatMoneyFallback', () => {
  it.each([
    [JPY, 0, 'JPY 0'],
    [JPY, 1235, 'JPY 1,235'],
    [USD, 0, 'USD 0.00'],
    [USD, 123450, 'USD 1,234.50'],
    [PKR, 6000000, 'PKR 60,000.00'],
    [KWD, 5, 'KWD 0.005'],
    [KWD, 1234500, 'KWD 1,234.500'],
    [USD, 99999999999999, 'USD 999,999,999,999.99'],
  ])('formats %j, %i as %j', (currency, amount, expected) => {
    expect(formatMoneyFallback(amount, currency)).toBe(expected);
  });
});

describe('formatMoney', () => {
  it('labels the amount with the ISO code and uses FairRent decimal places', () => {
    // Node's ICU data formats PKR with no decimal places by default; FairRent's exponent wins.
    expect(visible(formatMoney(6000000, PKR, 'en-US'))).toBe('PKR 60,000.00');
    expect(visible(formatMoney(1235, JPY, 'en-US'))).toBe('JPY 1,235');
    expect(visible(formatMoney(1234500, KWD, 'en-US'))).toBe('KWD 1,234.500');
    expect(visible(formatMoney(0, USD, 'en-US'))).toBe('USD 0.00');
  });

  it('formats the largest amount exactly', () => {
    expect(visible(formatMoney(99999999999999, USD, 'en-US'))).toBe('USD 999,999,999,999.99');
    expect(visible(formatMoney(999999999999999, KWD, 'en-US'))).toBe('KWD 999,999,999,999.999');
  });

  it('uses the locale grouping and decimal separator', () => {
    expect(visible(formatMoney(1234500, KWD, 'de-DE'))).toBe('1.234,500 KWD');
    expect(visible(formatMoney(6000000, PKR, 'fr-FR'))).toBe('60 000,00 PKR');
  });

  it('always uses digits 0–9', () => {
    const text = formatMoney(6000000, PKR, 'ar-SA');
    expect(text).toMatch(/60,000\.00/);
    expect(text).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/);
  });

  it('falls back when Intl rejects the locale or currency', () => {
    expect(formatMoney(123450, USD, 'not a locale!')).toBe('USD 1,234.50');
    expect(formatMoney(123450, { code: 'US', exponent: 2 }, 'en-US')).toBe('US 1,234.50');
  });

  it('falls back when Intl is unavailable', () => {
    withoutIntl(() => {
      expect(formatMoney(123450, USD, 'en-US')).toBe('USD 1,234.50');
    });
  });

  it.each([
    [-1, 'negative_amount'],
    [1.5, 'invalid_amount'],
    [Number.NaN, 'invalid_amount'],
  ])('throws a DomainError for %p', (amount, code) => {
    for (const format of [
      () => formatMoney(amount, USD, 'en-US'),
      () => formatMoneyFallback(amount, USD),
      () => minorUnitsToDecimalString(amount, 2),
    ]) {
      expect(format).toThrow(DomainError);
      try {
        format();
      } catch (error) {
        expect((error as DomainError).code).toBe(code);
      }
    }
  });
});
