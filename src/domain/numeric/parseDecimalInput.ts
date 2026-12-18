// Shared decimal input rules for rent and area (approved currency and area-unit behaviour,
// docs/PHASE0_DECISIONS.md). String processing only: no floating-point arithmetic.

import { fail, issue, ok, type ValidationResult } from '@/domain/errors';
import { MAX_INTEGER_DIGITS } from '@/domain/limits';

export interface DecimalDigits {
  /** ASCII digits before the separator, without leading zeros ("0" when the value is below 1). */
  readonly integerDigits: string;
  /** ASCII digits after the separator, exactly as entered (possibly empty). */
  readonly fractionDigits: string;
}

// Trimmed at either end: the 25 code points that ECMAScript String.prototype.trim() removes,
// listed explicitly so every JavaScript engine behaves the same.
const TRIMMABLE_WHITESPACE = new Set<number>([
  0x0009, 0x000a, 0x000b, 0x000c, 0x000d, 0x0020, 0x00a0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003,
  0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009, 0x200a, 0x2028, 0x2029, 0x202f, 0x205f, 0x3000,
  0xfeff,
]);

// Grouping separators other than "." and "," (which count as decimal separators):
// apostrophes and the Arabic thousands separator U+066C. Internal whitespace is rejected the same way.
const GROUPING_CHARACTERS = new Set<number>([0x0027, 0x2019, 0x066c]);

// Point, comma, and the Arabic decimal separator U+066B.
const DECIMAL_SEPARATORS = new Set<number>([0x002e, 0x002c, 0x066b]);

// Zero digit of each accepted digit script: ASCII, Arabic-Indic, Extended Arabic-Indic,
// Devanagari and Bengali. Each script's digits are ten consecutive code points.
const DIGIT_ZEROS = [0x0030, 0x0660, 0x06f0, 0x0966, 0x09e6] as const;

function toAsciiDigit(codeUnit: number): string | null {
  for (const zero of DIGIT_ZEROS) {
    if (codeUnit >= zero && codeUnit <= zero + 9) {
      return String.fromCharCode(0x30 + codeUnit - zero);
    }
  }
  return null;
}

function trimWhitespace(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && TRIMMABLE_WHITESPACE.has(text.charCodeAt(start))) start += 1;
  while (end > start && TRIMMABLE_WHITESPACE.has(text.charCodeAt(end - 1))) end -= 1;
  return text.slice(start, end);
}

/**
 * Parses user-entered decimal text into ASCII digit strings.
 *
 * - Leading and trailing whitespace is trimmed; empty input is `required`.
 * - Digits 0–9 and Arabic-Indic, Extended Arabic-Indic, Devanagari and Bengali digits are accepted.
 * - At most one separator ("." or "," or U+066B), always the decimal separator. A second
 *   separator, an apostrophe, U+066C or internal whitespace is a `grouping_separator`.
 * - Any separator is rejected when `maxFractionDigits` is 0.
 * - More fraction digits than `maxFractionDigits` are rejected, never rounded.
 * - At most 12 digits before the separator, counting every entered digit including leading zeros.
 *   Leading zeros are accepted and do not change the value.
 */
export function parseDecimalInput(
  text: string,
  maxFractionDigits: number,
): ValidationResult<DecimalDigits> {
  const trimmed = trimWhitespace(text);
  if (trimmed.length === 0) {
    return fail([issue('required')]);
  }

  let integerDigits = '';
  let fractionDigits = '';
  let separatorCount = 0;

  for (let index = 0; index < trimmed.length; index += 1) {
    const codeUnit = trimmed.charCodeAt(index);
    const digit = toAsciiDigit(codeUnit);
    if (digit !== null) {
      if (separatorCount === 0) integerDigits += digit;
      else fractionDigits += digit;
    } else if (DECIMAL_SEPARATORS.has(codeUnit)) {
      separatorCount += 1;
    } else if (GROUPING_CHARACTERS.has(codeUnit) || TRIMMABLE_WHITESPACE.has(codeUnit)) {
      return fail([issue('grouping_separator')]);
    } else {
      return fail([issue('invalid_number')]);
    }
  }

  if (separatorCount > 1) {
    return fail([issue('grouping_separator')]);
  }
  if (integerDigits.length === 0 && fractionDigits.length === 0) {
    return fail([issue('invalid_number')]);
  }
  if (separatorCount === 1 && maxFractionDigits === 0) {
    return fail([issue('fraction_not_allowed')]);
  }
  if (fractionDigits.length > maxFractionDigits) {
    return fail([issue('too_many_fraction_digits', [], { max: maxFractionDigits })]);
  }

  // The input limit counts every entered digit, including leading zeros. Stored and imported
  // integers are checked separately by value (validateRentMinor, validateAreaMilliunits).
  if (integerDigits.length > MAX_INTEGER_DIGITS) {
    return fail([issue('too_many_integer_digits', [], { max: MAX_INTEGER_DIGITS })]);
  }

  return ok({ integerDigits: integerDigits.replace(/^0+/, '') || '0', fractionDigits });
}

/**
 * Converts parsed digits into an integer count of 10^-scale units, using string arithmetic.
 * The result has at most 12 + scale digits, so it is exact for scale ≤ 3.
 */
export function decimalDigitsToScaledInteger(digits: DecimalDigits, scale: number): number {
  return Number(digits.integerDigits + digits.fractionDigits.padEnd(scale, '0'));
}
