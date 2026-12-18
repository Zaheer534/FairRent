import { AREA_UNITS, isAreaUnit } from '@/domain/area/areaUnits';

describe('AREA_UNITS', () => {
  it('supports square metres and square feet only', () => {
    expect(AREA_UNITS).toEqual({
      m2: { symbol: 'm²', accessibilityLabel: 'square metres' },
      ft2: { symbol: 'ft²', accessibilityLabel: 'square feet' },
    });
  });
});

describe('isAreaUnit', () => {
  it.each(['m2', 'ft2'])('accepts %j', (value) => {
    expect(isAreaUnit(value)).toBe(true);
  });

  it.each(['sqft', 'M2', '', 'toString', '__proto__'])('rejects %j', (value) => {
    expect(isAreaUnit(value)).toBe(false);
  });
});
