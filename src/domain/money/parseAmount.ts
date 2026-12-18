// Rent amount parsing and validation (approved currency and area-unit behaviour,
// docs/PHASE0_DECISIONS.md; docs/CALCULATION_RULES.md §8–§9).

import { fail, issue, ok, type ValidationIssue, type ValidationResult } from '@/domain/errors';
import { MAX_INTEGER_DIGITS } from '@/domain/limits';
import {
  decimalDigitsToScaledInteger,
  parseDecimalInput,
} from '@/domain/numeric/parseDecimalInput';

/**
 * Parses user-entered rent text into integer minor units of the given currency.
 * Rent is the only monetary input, so zero is rejected (`out_of_range`).
 */
export function parseAmount(
  text: string,
  currency: { readonly exponent: number },
): ValidationResult<number> {
  const parsed = parseDecimalInput(text, currency.exponent);
  if (!parsed.ok) {
    return parsed;
  }
  const amountMinor = decimalDigitsToScaledInteger(parsed.value, currency.exponent);
  if (amountMinor === 0) {
    return fail([issue('out_of_range', [], { min: 1 })]);
  }
  return ok(amountMinor);
}

/**
 * Validates a stored or imported total rent: a positive integer below 10^(12 + exponent) minor
 * units, that is, at most 12 digits before the decimal separator.
 */
export function validateRentMinor(totalRentMinor: number, exponent: number): ValidationIssue[] {
  if (!Number.isSafeInteger(totalRentMinor)) {
    return [issue('not_integer')];
  }
  const maxExclusive = 10 ** (MAX_INTEGER_DIGITS + exponent);
  if (totalRentMinor < 1 || totalRentMinor >= maxExclusive) {
    return [issue('out_of_range', [], { min: 1, maxExclusive })];
  }
  return [];
}
