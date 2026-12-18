// Curated MVP currencies (approved currency and area-unit behaviour, docs/PHASE0_DECISIONS.md).
// The exponent is the number of minor-unit decimal places from ISO 4217. FairRent's exponent is
// authoritative; the runtime's Intl currency data is never used for decimal places (OD-09).

import { issue, type ValidationIssue } from '@/domain/errors';

export interface Currency {
  readonly code: string;
  readonly exponent: number;
  readonly name: string;
}

export const CURRENCIES = [
  { code: 'PKR', exponent: 2, name: 'Pakistani rupee' },
  { code: 'INR', exponent: 2, name: 'Indian rupee' },
  { code: 'USD', exponent: 2, name: 'US dollar' },
  { code: 'GBP', exponent: 2, name: 'Pound sterling' },
  { code: 'EUR', exponent: 2, name: 'Euro' },
  { code: 'AED', exponent: 2, name: 'UAE dirham' },
  { code: 'SAR', exponent: 2, name: 'Saudi riyal' },
  { code: 'CAD', exponent: 2, name: 'Canadian dollar' },
  { code: 'AUD', exponent: 2, name: 'Australian dollar' },
  { code: 'BDT', exponent: 2, name: 'Bangladeshi taka' },
  { code: 'KWD', exponent: 3, name: 'Kuwaiti dinar' },
  { code: 'BHD', exponent: 3, name: 'Bahraini dinar' },
  { code: 'OMR', exponent: 3, name: 'Omani rial' },
  { code: 'JPY', exponent: 0, name: 'Japanese yen' },
] as const satisfies readonly Currency[];

export type CurrencyCode = (typeof CURRENCIES)[number]['code'];

export function getCurrency(code: string): Currency | undefined {
  return CURRENCIES.find((currency) => currency.code === code);
}

export function isSupportedCurrencyCode(code: string): code is CurrencyCode {
  return getCurrency(code) !== undefined;
}

/**
 * Checks a currency code and exponent against the current curated metadata. Applies to new
 * calculations, currency changes and imports. A saved calculation's stored code and exponent
 * stay authoritative for viewing, export and unrelated edits, so callers do not apply this check
 * to an unchanged stored currency.
 */
export function validateCurrency(code: string, exponent: number): ValidationIssue[] {
  const currency = getCurrency(code);
  if (currency === undefined) {
    return [issue('unsupported_currency', ['currencyCode'], { code })];
  }
  if (exponent !== currency.exponent) {
    return [
      issue('currency_exponent_mismatch', ['currencyExponent'], {
        expected: currency.exponent,
        received: exponent,
      }),
    ];
  }
  return [];
}
