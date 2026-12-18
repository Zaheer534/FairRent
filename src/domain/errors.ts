// Domain validation issues and errors (docs/IMPLEMENTATION_PLAN.md FR-103).
// Parsers return a ValidationResult; object validators return a list of issues (empty when
// valid). Only programming errors, such as formatting a negative amount, throw a DomainError.

export type ValidationIssueCode =
  // Names (OD-08)
  | 'required'
  | 'invalid_character'
  | 'too_long'
  | 'not_normalized'
  // Decimal input (approved currency and area-unit behaviour)
  | 'invalid_number'
  | 'grouping_separator'
  | 'fraction_not_allowed'
  | 'too_many_fraction_digits'
  | 'too_many_integer_digits'
  // Numeric values
  | 'not_integer'
  | 'out_of_range'
  // Currency and area unit
  | 'unsupported_currency'
  | 'currency_exponent_mismatch'
  | 'unsupported_area_unit'
  // Features and ratings (OD-03, OD-04)
  | 'unknown_feature_key'
  | 'duplicate_feature_key'
  | 'missing_feature_key'
  | 'unknown_rating_key'
  | 'missing_rating'
  | 'combined_weight_exceeded'
  // Rooms and occupants (OD-08)
  | 'too_few_rooms'
  | 'too_many_rooms'
  | 'too_few_occupants'
  | 'too_many_occupants'
  | 'invalid_split_mode'
  | 'shares_total_invalid'
  // Calculation
  | 'unsupported_algorithm_version';

export type IssuePath = readonly (string | number)[];

export interface ValidationIssue {
  readonly code: ValidationIssueCode;
  /** Location of the problem, relative to the value that was validated. Empty for the value itself. */
  readonly path: IssuePath;
  readonly params?: Readonly<Record<string, string | number>>;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly issues: readonly ValidationIssue[] };

export function ok<T>(value: T): ValidationResult<T> {
  return { ok: true, value };
}

export function fail<T = never>(issues: readonly ValidationIssue[]): ValidationResult<T> {
  return { ok: false, issues };
}

export function issue(
  code: ValidationIssueCode,
  path: IssuePath = [],
  params?: Readonly<Record<string, string | number>>,
): ValidationIssue {
  return params === undefined ? { code, path } : { code, path, params };
}

/** Prefixes each issue's path, so a nested validator's issues point into the parent value. */
export function prefixIssues(
  prefix: IssuePath,
  issues: readonly ValidationIssue[],
): ValidationIssue[] {
  return issues.map((item) => ({ ...item, path: [...prefix, ...item.path] }));
}

export type DomainErrorCode = 'negative_amount' | 'invalid_amount';

/** Thrown only for programming errors: input the domain never produces from validated data. */
export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
  }
}
