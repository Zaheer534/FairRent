// Area display (approved currency and area-unit behaviour, docs/PHASE0_DECISIONS.md):
// device-locale grouping, digits 0–9, trailing fraction zeros removed, and the unit shown as
// "m²" or "ft²" with the accessibility label "square metres" or "square feet".

import { AREA_UNITS, type AreaUnit } from '@/domain/area/areaUnits';
import { DomainError } from '@/domain/errors';
import { AREA_FRACTION_DIGITS } from '@/domain/limits';

export interface FormattedArea {
  /** For example "120 ft²". */
  readonly text: string;
  /** For example "120 square feet". */
  readonly accessibilityLabel: string;
}

/** Exact decimal string without trailing fraction zeros, for example 120500 → "120.5". */
function milliunitsToDecimalString(areaMilliunits: number): string {
  const digits = String(areaMilliunits).padStart(AREA_FRACTION_DIGITS + 1, '0');
  const integerPart = digits.slice(0, digits.length - AREA_FRACTION_DIGITS);
  const fractionPart = digits.slice(digits.length - AREA_FRACTION_DIGITS).replace(/0+$/, '');
  return fractionPart.length === 0 ? integerPart : `${integerPart}.${fractionPart}`;
}

/** Locale-independent number used when Intl is unavailable or rejects the locale. */
function formatNumberFallback(decimal: string): string {
  const [integerPart, fractionPart] = decimal.split('.');
  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fractionPart === undefined ? grouped : `${grouped}.${fractionPart}`;
}

function formatNumber(decimal: string, locale: string): string {
  if (typeof Intl === 'undefined' || typeof Intl.NumberFormat !== 'function') {
    return formatNumberFallback(decimal);
  }
  try {
    const formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: AREA_FRACTION_DIGITS,
      numberingSystem: 'latn',
    });
    return formatter.format(decimal as Intl.StringNumericLiteral);
  } catch {
    return formatNumberFallback(decimal);
  }
}

/**
 * Formats an area for display in the given locale. Throws a DomainError for a negative or
 * non-integer value.
 */
export function formatArea(areaMilliunits: number, unit: AreaUnit, locale: string): FormattedArea {
  if (!Number.isSafeInteger(areaMilliunits)) {
    throw new DomainError('invalid_amount', 'Area must be a safe integer in milliunits.');
  }
  if (areaMilliunits < 0) {
    throw new DomainError('negative_amount', 'Negative areas cannot be formatted.');
  }
  const number = formatNumber(milliunitsToDecimalString(areaMilliunits), locale);
  const metadata = AREA_UNITS[unit];
  return {
    text: `${number} ${metadata.symbol}`,
    accessibilityLabel: `${number} ${metadata.accessibilityLabel}`,
  };
}
