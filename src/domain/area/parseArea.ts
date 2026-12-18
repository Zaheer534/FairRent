// Area parsing and validation (approved currency and area-unit behaviour,
// docs/PHASE0_DECISIONS.md; docs/CALCULATION_RULES.md §2 and §8). Area uses the same separator,
// grouping and digit rules as money, with at most three decimal places.

import { fail, issue, ok, type ValidationIssue, type ValidationResult } from '@/domain/errors';
import { AREA_FRACTION_DIGITS, MAX_INTEGER_DIGITS } from '@/domain/limits';
import {
  decimalDigitsToScaledInteger,
  parseDecimalInput,
} from '@/domain/numeric/parseDecimalInput';

/** Parses user-entered area text into positive integer milliunits of the selected unit. */
export function parseArea(text: string): ValidationResult<number> {
  const parsed = parseDecimalInput(text, AREA_FRACTION_DIGITS);
  if (!parsed.ok) {
    return parsed;
  }
  const areaMilliunits = decimalDigitsToScaledInteger(parsed.value, AREA_FRACTION_DIGITS);
  if (areaMilliunits === 0) {
    return fail([issue('out_of_range', [], { min: 1 })]);
  }
  return ok(areaMilliunits);
}

/**
 * Validates a stored or imported room area: a positive integer below 10^15 milliunits, that is,
 * at most 12 digits before the decimal separator.
 */
export function validateAreaMilliunits(areaMilliunits: number): ValidationIssue[] {
  if (!Number.isSafeInteger(areaMilliunits)) {
    return [issue('not_integer')];
  }
  const maxExclusive = 10 ** (MAX_INTEGER_DIGITS + AREA_FRACTION_DIGITS);
  if (areaMilliunits < 1 || areaMilliunits >= maxExclusive) {
    return [issue('out_of_range', [], { min: 1, maxExclusive })];
  }
  return [];
}
