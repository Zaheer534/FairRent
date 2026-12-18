import {
  SYSTEM_FEATURE_KEYS,
  type CalculationFeature,
  type FeatureRatings,
} from '@/domain/calculation/types';
import {
  enabledWeightTotalBps,
  isSystemFeatureKey,
  validateCombinedEnabledWeight,
  validateFeatureList,
  validateFeatureWeightBps,
  validateRating,
  validateRoomRatings,
} from '@/domain/validation/features';
import { buildFeatures, buildRatings } from '../../factories/calculation';

// Untrusted data can carry keys outside the FeatureKey union; the validators must reject them.
const untrustedFeature = (key: string, premiumWeightBps = 0, enabled = true) =>
  ({ key, enabled, premiumWeightBps }) as unknown as CalculationFeature;

const feature = (
  key: CalculationFeature['key'],
  premiumWeightBps: number,
  enabled = true,
): CalculationFeature => ({ key, enabled, premiumWeightBps });

describe('isSystemFeatureKey', () => {
  it.each([
    'attached_bathroom',
    'balcony',
    'natural_light',
    'air_conditioning',
    'privacy',
    'wardrobe',
  ])('accepts %j', (key) => {
    expect(isSystemFeatureKey(key)).toBe(true);
  });

  it.each(['pool', 'Balcony', '', 'toString'])('rejects %j', (key) => {
    expect(isSystemFeatureKey(key)).toBe(false);
  });
});

describe('validateFeatureWeightBps', () => {
  it.each([0, 1, 5000])('accepts %i bps', (weight) => {
    expect(validateFeatureWeightBps(weight)).toEqual([]);
  });

  it.each([-1, 5001])('rejects %i bps as out of range', (weight) => {
    expect(validateFeatureWeightBps(weight)).toEqual([
      { code: 'out_of_range', path: [], params: { min: 0, max: 5000 } },
    ]);
  });

  it.each([1.5, Number.NaN])('rejects %p as not an integer', (weight) => {
    expect(validateFeatureWeightBps(weight)).toEqual([{ code: 'not_integer', path: [] }]);
  });
});

describe('combined enabled weight', () => {
  it('sums only enabled features', () => {
    expect(enabledWeightTotalBps([feature('balcony', 3000), feature('privacy', 5000, false)])).toBe(
      3000,
    );
  });

  it('accepts exactly 8000 bps and rejects 8001 bps', () => {
    const atLimit = [feature('balcony', 5000), feature('privacy', 3000)];
    const overLimit = [feature('balcony', 5000), feature('privacy', 3001)];
    expect(validateCombinedEnabledWeight(atLimit)).toEqual([]);
    expect(validateCombinedEnabledWeight(overLimit)).toEqual([
      { code: 'combined_weight_exceeded', path: [], params: { totalBps: 8001, max: 8000 } },
    ]);
  });

  it('ignores disabled features', () => {
    expect(
      validateCombinedEnabledWeight([
        feature('balcony', 5000),
        feature('privacy', 3000),
        feature('wardrobe', 5000, false),
      ]),
    ).toEqual([]);
  });
});

describe('validateFeatureList', () => {
  // The six system features with every weight set to 0, then selected entries overridden.
  const allSix = (overrides: Partial<Record<string, CalculationFeature>> = {}) =>
    SYSTEM_FEATURE_KEYS.map((key) => overrides[key] ?? feature(key, 0));
  const missing = (key: string) => ({ code: 'missing_feature_key', path: [], params: { key } });

  it('accepts exactly the six system features with valid weights', () => {
    expect(validateFeatureList(buildFeatures())).toEqual([]);
    expect(validateFeatureList(allSix())).toEqual([]);
  });

  it('does not require a particular order', () => {
    expect(validateFeatureList([...buildFeatures()].reverse())).toEqual([]);
  });

  it('rejects a list missing one system key', () => {
    const withoutWardrobe = allSix().filter((item) => item.key !== 'wardrobe');
    expect(validateFeatureList(withoutWardrobe)).toEqual([missing('wardrobe')]);
  });

  it('rejects a list missing several system keys', () => {
    expect(validateFeatureList([feature('balcony', 100)])).toEqual([
      missing('attached_bathroom'),
      missing('natural_light'),
      missing('air_conditioning'),
      missing('privacy'),
      missing('wardrobe'),
    ]);
  });

  it('rejects an empty list', () => {
    expect(validateFeatureList([])).toEqual(SYSTEM_FEATURE_KEYS.map(missing));
  });

  it('rejects a key that is not a system feature key', () => {
    expect(validateFeatureList([...allSix(), untrustedFeature('pool')])).toEqual([
      { code: 'unknown_feature_key', path: [6, 'key'], params: { key: 'pool' } },
    ]);
  });

  it('rejects an unknown key that replaces a system key', () => {
    const replaced = allSix().map((item) =>
      item.key === 'privacy' ? untrustedFeature('pool') : item,
    );
    expect(validateFeatureList(replaced)).toEqual([
      { code: 'unknown_feature_key', path: [4, 'key'], params: { key: 'pool' } },
      missing('privacy'),
    ]);
  });

  it('rejects a duplicate key at its second occurrence', () => {
    expect(validateFeatureList([...allSix(), feature('balcony', 200)])).toEqual([
      { code: 'duplicate_feature_key', path: [6, 'key'], params: { key: 'balcony' } },
    ]);
  });

  it('applies the individual weight limit to disabled features too', () => {
    expect(validateFeatureList(allSix({ balcony: feature('balcony', 5001, false) }))).toEqual([
      { code: 'out_of_range', path: [1, 'premiumWeightBps'], params: { min: 0, max: 5000 } },
    ]);
  });

  it('reports the combined weight limit', () => {
    const list = allSix({ balcony: feature('balcony', 5000), privacy: feature('privacy', 5000) });
    expect(validateFeatureList(list)).toEqual([
      { code: 'combined_weight_exceeded', path: [], params: { totalBps: 10000, max: 8000 } },
    ]);
  });
});

describe('validateRating', () => {
  it.each([0, 3, 5])('accepts %i', (rating) => {
    expect(validateRating(rating)).toEqual([]);
  });

  it.each([-1, 6])('rejects %i as out of range', (rating) => {
    expect(validateRating(rating)).toEqual([
      { code: 'out_of_range', path: [], params: { min: 0, max: 5 } },
    ]);
  });

  it('rejects a fractional rating', () => {
    expect(validateRating(2.5)).toEqual([{ code: 'not_integer', path: [] }]);
  });
});

describe('validateRoomRatings', () => {
  const features = [feature('balcony', 1000), feature('privacy', 1000, false)];

  it('accepts explicit ratings for every feature', () => {
    expect(validateRoomRatings({ balcony: 5, privacy: 0 }, features)).toEqual([]);
    expect(validateRoomRatings(buildRatings(), buildFeatures())).toEqual([]);
  });

  it('accepts a missing rating for a disabled feature', () => {
    expect(validateRoomRatings({ balcony: 3 }, features)).toEqual([]);
  });

  it('rejects a missing rating for an enabled feature', () => {
    expect(validateRoomRatings({ privacy: 0 }, features)).toEqual([
      { code: 'missing_rating', path: ['balcony'], params: { key: 'balcony' } },
    ]);
  });

  it('rejects a rating key that is not in the calculation feature list', () => {
    expect(validateRoomRatings({ balcony: 1, wardrobe: 2 }, features)).toEqual([
      { code: 'unknown_rating_key', path: ['wardrobe'], params: { key: 'wardrobe' } },
    ]);
    const untrustedRatings = { balcony: 1, pool: 2 } as unknown as FeatureRatings;
    expect(validateRoomRatings(untrustedRatings, features)).toEqual([
      { code: 'unknown_rating_key', path: ['pool'], params: { key: 'pool' } },
    ]);
  });

  it('validates the rating of a disabled feature', () => {
    expect(validateRoomRatings({ balcony: 1, privacy: 7 }, features)).toEqual([
      { code: 'out_of_range', path: ['privacy'], params: { min: 0, max: 5 } },
    ]);
  });
});
