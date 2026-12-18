import {
  CURRENCIES,
  getCurrency,
  isSupportedCurrencyCode,
  validateCurrency,
} from '@/domain/money/currencies';

describe('CURRENCIES', () => {
  it('contains exactly the 14 approved currencies and exponents', () => {
    expect(CURRENCIES.map(({ code, exponent }) => [code, exponent])).toEqual([
      ['PKR', 2],
      ['INR', 2],
      ['USD', 2],
      ['GBP', 2],
      ['EUR', 2],
      ['AED', 2],
      ['SAR', 2],
      ['CAD', 2],
      ['AUD', 2],
      ['BDT', 2],
      ['KWD', 3],
      ['BHD', 3],
      ['OMR', 3],
      ['JPY', 0],
    ]);
  });

  it('gives every currency a name', () => {
    for (const currency of CURRENCIES) {
      expect(currency.name.length).toBeGreaterThan(0);
    }
  });
});

describe('getCurrency and isSupportedCurrencyCode', () => {
  it('finds a curated currency', () => {
    expect(getCurrency('KWD')).toEqual({ code: 'KWD', exponent: 3, name: 'Kuwaiti dinar' });
    expect(isSupportedCurrencyCode('JPY')).toBe(true);
  });

  it.each(['XYZ', 'usd', '', 'IQD'])('does not support %j', (code) => {
    expect(getCurrency(code)).toBeUndefined();
    expect(isSupportedCurrencyCode(code)).toBe(false);
  });
});

describe('validateCurrency', () => {
  it('accepts a curated code with its current exponent', () => {
    expect(validateCurrency('PKR', 2)).toEqual([]);
    expect(validateCurrency('JPY', 0)).toEqual([]);
  });

  it('rejects a code outside the curated list', () => {
    expect(validateCurrency('XYZ', 2)).toEqual([
      { code: 'unsupported_currency', path: ['currencyCode'], params: { code: 'XYZ' } },
    ]);
  });

  it('rejects an exponent that does not match the current metadata', () => {
    expect(validateCurrency('PKR', 0)).toEqual([
      {
        code: 'currency_exponent_mismatch',
        path: ['currencyExponent'],
        params: { expected: 2, received: 0 },
      },
    ]);
  });
});
