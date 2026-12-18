import {
  CURRENT_ALGORITHM_VERSION,
  SYSTEM_FEATURE_KEYS,
  type Calculation,
} from '@/domain/calculation/types';
import { buildCalculation } from '../../factories/calculation';

describe('calculation types', () => {
  it('defines the six approved system feature keys', () => {
    expect(SYSTEM_FEATURE_KEYS).toEqual([
      'attached_bathroom',
      'balcony',
      'natural_light',
      'air_conditioning',
      'privacy',
      'wardrobe',
    ]);
  });

  it('uses algorithm version 1', () => {
    expect(CURRENT_ALGORITHM_VERSION).toBe(1);
  });

  it('is plain serializable data (no BigInt, Date or class instances)', () => {
    const calculation: Calculation = buildCalculation();
    expect(JSON.parse(JSON.stringify(calculation))).toEqual(calculation);
  });

  it('keeps allocation results out of the input model (checked by the type-checker)', () => {
    const calculation = buildCalculation();
    // @ts-expect-error money amounts are numbers in minor units, never bigint
    const invalidRent: Calculation = { ...calculation, totalRentMinor: 1n };
    // @ts-expect-error a calculation has no allocation results
    const withResults: Calculation = { ...calculation, allocations: [] };
    // @ts-expect-error the occupant split default is a UI setting, not part of the domain model
    const withSplitDefault: Calculation = { ...calculation, occupantSplitModeDefault: 'equal' };
    const unknownKey: Calculation['features'][number] = {
      // @ts-expect-error feature keys are limited to the six system keys
      key: 'pool',
      enabled: true,
      premiumWeightBps: 0,
    };
    expect([invalidRent, withResults, withSplitDefault, unknownKey]).toHaveLength(4);
  });
});
