// Currency formatting (OD-09; docs/CALCULATION_RULES.md §9; approved monetary display rules).
// Pure: the locale is passed in. Minor units become an exact decimal string with string
// arithmetic; the number of decimal places always comes from FairRent's exponent.

import { DomainError } from '@/domain/errors';

export interface MoneyCurrency {
  readonly code: string;
  readonly exponent: number;
}

function assertNonNegativeAmount(amountMinor: number): void {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new DomainError('invalid_amount', 'Amount must be a safe integer in minor units.');
  }
  if (amountMinor < 0) {
    throw new DomainError('negative_amount', 'Negative amounts cannot be formatted.');
  }
}

/** Groups an ASCII digit string in threes with ",". */
function groupThousands(integerDigits: string): string {
  return integerDigits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Converts a non-negative integer amount of minor units into an exact ASCII decimal string with
 * exactly `exponent` fraction digits, for example 123450 with exponent 2 → "1234.50".
 * Throws a DomainError for a negative or non-integer amount.
 */
export function minorUnitsToDecimalString(amountMinor: number, exponent: number): string {
  assertNonNegativeAmount(amountMinor);
  if (exponent === 0) {
    return String(amountMinor);
  }
  const digits = String(amountMinor).padStart(exponent + 1, '0');
  const integerPart = digits.slice(0, digits.length - exponent);
  const fractionPart = digits.slice(digits.length - exponent);
  return `${integerPart}.${fractionPart}`;
}

/**
 * Locale-independent fallback: the ISO code, a space, the integer part grouped in threes with ",",
 * then "." and exactly `exponent` fraction digits (none when the exponent is 0).
 * Examples: "JPY 1,235", "USD 1,234.50", "KWD 0.005".
 */
export function formatMoneyFallback(amountMinor: number, currency: MoneyCurrency): string {
  const decimal = minorUnitsToDecimalString(amountMinor, currency.exponent);
  const [integerPart, fractionPart] = decimal.split('.');
  const grouped = groupThousands(integerPart);
  return fractionPart === undefined
    ? `${currency.code} ${grouped}`
    : `${currency.code} ${grouped}.${fractionPart}`;
}

/**
 * Formats an amount for display in the given locale, labelled with the ISO 4217 code and always
 * using digits 0–9. Uses `Intl.NumberFormat` with the exact decimal string as input, and falls back
 * to `formatMoneyFallback` when `Intl` is unavailable or rejects the locale or currency.
 * Throws a DomainError for a negative or non-integer amount.
 */
export function formatMoney(amountMinor: number, currency: MoneyCurrency, locale: string): string {
  const decimal = minorUnitsToDecimalString(amountMinor, currency.exponent);
  if (typeof Intl === 'undefined' || typeof Intl.NumberFormat !== 'function') {
    return formatMoneyFallback(amountMinor, currency);
  }
  try {
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currency.code,
      currencyDisplay: 'code',
      minimumFractionDigits: currency.exponent,
      maximumFractionDigits: currency.exponent,
      numberingSystem: 'latn',
    });
    // An exact decimal string avoids floating-point conversion where the engine supports
    // string input. Inputs have at most 15 significant digits, so an engine that converts the
    // string to a number still formats the same digits.
    return formatter.format(decimal as Intl.StringNumericLiteral);
  } catch {
    return formatMoneyFallback(amountMinor, currency);
  }
}
