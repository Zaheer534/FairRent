import { formatArea } from '@/domain/area/formatArea';
import { DomainError } from '@/domain/errors';

const visible = (text: string) => text.replace(/[\u00A0\u202F]/g, ' ');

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

describe('formatArea', () => {
  it('shows the unit symbol and an accessibility label', () => {
    expect(formatArea(120000, 'ft2', 'en-US')).toEqual({
      text: '120 ft²',
      accessibilityLabel: '120 square feet',
    });
    expect(formatArea(11148, 'm2', 'en-US')).toEqual({
      text: '11.148 m²',
      accessibilityLabel: '11.148 square metres',
    });
  });

  it('removes trailing fraction zeros', () => {
    expect(formatArea(120500, 'm2', 'en-US').text).toBe('120.5 m²');
    expect(formatArea(120050, 'm2', 'en-US').text).toBe('120.05 m²');
    expect(formatArea(1, 'm2', 'en-US').text).toBe('0.001 m²');
    expect(formatArea(0, 'm2', 'en-US').text).toBe('0 m²');
  });

  it('uses the locale grouping and decimal separator with digits 0–9', () => {
    expect(formatArea(1234567000, 'm2', 'en-US').text).toBe('1,234,567 m²');
    expect(visible(formatArea(1234567500, 'm2', 'de-DE').text)).toBe('1.234.567,5 m²');
    expect(formatArea(1234500, 'ft2', 'ar-SA').text).not.toMatch(/[\u0660-\u0669\u06F0-\u06F9]/);
  });

  it('formats the largest area exactly', () => {
    expect(formatArea(999999999999999, 'ft2', 'en-US').text).toBe('999,999,999,999.999 ft²');
  });

  it('falls back to "," grouping and "." decimals when Intl rejects the locale', () => {
    expect(formatArea(1234567500, 'm2', 'not a locale!').text).toBe('1,234,567.5 m²');
  });

  it('falls back when Intl is unavailable', () => {
    withoutIntl(() => {
      expect(formatArea(1234567500, 'ft2', 'en-US')).toEqual({
        text: '1,234,567.5 ft²',
        accessibilityLabel: '1,234,567.5 square feet',
      });
    });
  });

  it.each([-1, 1.5])('throws a DomainError for %p', (area) => {
    expect(() => formatArea(area, 'm2', 'en-US')).toThrow(DomainError);
  });
});
