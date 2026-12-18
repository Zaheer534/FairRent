// Area-unit metadata (approved currency and area-unit behaviour, docs/PHASE0_DECISIONS.md).
// One unit applies to every room in a calculation. Areas are never converted between units.

export const AREA_UNITS = {
  m2: { symbol: 'm²', accessibilityLabel: 'square metres' },
  ft2: { symbol: 'ft²', accessibilityLabel: 'square feet' },
} as const;

export type AreaUnit = keyof typeof AREA_UNITS;

export function isAreaUnit(value: string): value is AreaUnit {
  return Object.prototype.hasOwnProperty.call(AREA_UNITS, value);
}
