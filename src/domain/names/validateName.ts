// Calculation, room and occupant name validation (OD-08 and "Approved FR-103 scope and
// name-validation rules", docs/PHASE0_DECISIONS.md, 17 December 2026).
//
// The character sets are fixed tables pinned to Unicode 17.0. This module deliberately uses no
// regular-expression Unicode property escapes, no String.prototype.isWellFormed and no
// String.prototype.trim, so Node and Hermes behave the same. Updating the tables is a deliberate
// product-rule change and is not tied to algorithmVersion.

import { fail, issue, ok, type ValidationResult } from '@/domain/errors';
import { MAX_NAME_CODE_POINTS } from '@/domain/limits';

type CodePointRange = readonly [first: number, last: number];

// Step 1: rejected, never removed.
const REJECTED_RANGES: readonly CodePointRange[] = [
  [0x0000, 0x001f], // Cc: C0 controls, including tab, LF, VT, FF and CR
  [0x007f, 0x009f], // Cc: DEL and C1 controls, including NEL
  [0x2028, 0x2028], // Zl: line separator
  [0x2029, 0x2029], // Zp: paragraph separator
  [0x202a, 0x202e], // Bidirectional embeddings and overrides: LRE, RLE, PDF, LRO, RLO
  [0x2066, 0x2069], // Bidirectional isolates: LRI, RLI, FSI, PDI
  [0x206a, 0x206f], // Deprecated format characters
];

// Step 3: trimmed from both ends. The 17 Unicode 17.0 space separators (Zs) and U+FEFF.
const TRIMMED_CODE_POINTS: ReadonlySet<number> = new Set([
  0x0020, 0x00a0, 0x1680, 0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008,
  0x2009, 0x200a, 0x202f, 0x205f, 0x3000, 0xfeff,
]);

// Step 4: a name made only of these code points is blank.
const BLANK_RANGES: readonly CodePointRange[] = [
  // Unicode 17.0 Default_Ignorable_Code_Point
  [0x00ad, 0x00ad],
  [0x034f, 0x034f],
  [0x061c, 0x061c],
  [0x115f, 0x1160],
  [0x17b4, 0x17b5],
  [0x180b, 0x180f],
  [0x200b, 0x200f],
  [0x202a, 0x202e],
  [0x2060, 0x206f],
  [0x3164, 0x3164],
  [0xfe00, 0xfe0f],
  [0xfeff, 0xfeff],
  [0xffa0, 0xffa0],
  [0xfff0, 0xfff8],
  [0x1bca0, 0x1bca3],
  [0x1d173, 0x1d17a],
  [0xe0000, 0xe0fff],
  // Unicode 17.0 space separators (Zs)
  [0x0020, 0x0020],
  [0x00a0, 0x00a0],
  [0x1680, 0x1680],
  [0x2000, 0x200a],
  [0x202f, 0x202f],
  [0x205f, 0x205f],
  [0x3000, 0x3000],
  // BRAILLE PATTERN BLANK
  [0x2800, 0x2800],
];

/** The fixed tables, exported for tests. */
export const NAME_CHARACTER_TABLES = {
  rejectedRanges: REJECTED_RANGES,
  trimmedCodePoints: TRIMMED_CODE_POINTS,
  blankRanges: BLANK_RANGES,
} as const;

function inRanges(codePoint: number, ranges: readonly CodePointRange[]): boolean {
  return ranges.some(([first, last]) => codePoint >= first && codePoint <= last);
}

function toHex(codePoint: number): string {
  return `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`;
}

/**
 * Step 1: returns the first unpaired surrogate or rejected code point, or null.
 * Surrogate pairs are decoded explicitly from UTF-16 code units.
 */
function findRejectedCharacter(text: string): number | null {
  let index = 0;
  while (index < text.length) {
    const unit = text.charCodeAt(index);
    let codePoint = unit;
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = index + 1 < text.length ? text.charCodeAt(index + 1) : -1;
      if (next < 0xdc00 || next > 0xdfff) {
        return unit; // high surrogate without a following low surrogate
      }
      codePoint = 0x10000 + ((unit - 0xd800) << 10) + (next - 0xdc00);
      index += 2;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) {
      return unit; // low surrogate without a preceding high surrogate
    } else {
      index += 1;
    }
    if (inRanges(codePoint, REJECTED_RANGES)) {
      return codePoint;
    }
  }
  return null;
}

/** Step 3. Every trimmed code point is in the Basic Multilingual Plane, one UTF-16 code unit. */
function trimPermittedWhitespace(text: string): string {
  let start = 0;
  let end = text.length;
  while (start < end && TRIMMED_CODE_POINTS.has(text.charCodeAt(start))) start += 1;
  while (end > start && TRIMMED_CODE_POINTS.has(text.charCodeAt(end - 1))) end -= 1;
  return text.slice(start, end);
}

/** Code points of a well-formed string (step 1 guarantees there are no unpaired surrogates). */
function codePointsOf(text: string): number[] {
  const codePoints: number[] = [];
  for (const character of text) {
    codePoints.push(character.codePointAt(0) as number);
  }
  return codePoints;
}

type NameCheck =
  | { readonly kind: 'invalid'; readonly result: ValidationResult<never> }
  | { readonly kind: 'blank' }
  | { readonly kind: 'valid'; readonly name: string };

function checkName(input: string): NameCheck {
  const rejected = findRejectedCharacter(input);
  if (rejected !== null) {
    return {
      kind: 'invalid',
      result: fail([issue('invalid_character', [], { codePoint: toHex(rejected) })]),
    };
  }
  const name = trimPermittedWhitespace(input.normalize('NFC'));
  const codePoints = codePointsOf(name);
  if (codePoints.every((codePoint) => inRanges(codePoint, BLANK_RANGES))) {
    return { kind: 'blank' };
  }
  if (codePoints.length > MAX_NAME_CODE_POINTS) {
    return {
      kind: 'invalid',
      result: fail([issue('too_long', [], { max: MAX_NAME_CODE_POINTS })]),
    };
  }
  return { kind: 'valid', name };
}

/**
 * Validates a required name (calculation or room). Returns the NFC-normalized, trimmed name.
 * A blank name fails with `required`.
 */
export function validateRequiredName(input: string): ValidationResult<string> {
  const check = checkName(input);
  if (check.kind === 'invalid') return check.result;
  if (check.kind === 'blank') return fail([issue('required')]);
  return ok(check.name);
}

export const validateCalculationName = validateRequiredName;
export const validateRoomName = validateRequiredName;

/**
 * Validates an optional occupant name. Returns the NFC-normalized, trimmed name, or null when the
 * name is blank.
 */
export function validateOccupantName(input: string | null): ValidationResult<string | null> {
  if (input === null) return ok(null);
  const check = checkName(input);
  if (check.kind === 'invalid') return check.result;
  if (check.kind === 'blank') return ok(null);
  return ok(check.name);
}
