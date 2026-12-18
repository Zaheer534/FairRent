import type { AreaUnit } from '@/domain/area/areaUnits';
import type { AlgorithmVersion, Calculation, Room } from '@/domain/calculation/types';
import {
  canAddRoom,
  validateCalculation,
  validateRoom,
  validateStoredRequiredName,
} from '@/domain/validation/calculation';
import {
  buildCalculation,
  buildFeatures,
  buildOccupant,
  buildRatings,
  buildRoom,
} from '../../factories/calculation';

const rooms = (count: number): Room[] =>
  Array.from({ length: count }, (_, index) => buildRoom({ id: `room-${index + 1}` }));

describe('canAddRoom', () => {
  it('allows adding below 20 rooms and blocks at or above 20', () => {
    expect(canAddRoom(19)).toBe(true);
    expect(canAddRoom(20)).toBe(false);
    expect(canAddRoom(21)).toBe(false);
  });
});

describe('validateStoredRequiredName', () => {
  it('accepts a normalized, trimmed, non-blank name', () => {
    expect(validateStoredRequiredName('Room A')).toEqual([]);
  });

  it('rejects a blank or unnormalized stored name', () => {
    expect(validateStoredRequiredName('')).toEqual([{ code: 'required', path: [] }]);
    expect(validateStoredRequiredName(' Room')).toEqual([{ code: 'not_normalized', path: [] }]);
  });
});

describe('validateCalculation', () => {
  it('accepts a valid calculation', () => {
    expect(validateCalculation(buildCalculation())).toEqual([]);
  });

  it('accepts a calculation with 20 rooms', () => {
    expect(validateCalculation(buildCalculation({ rooms: rooms(20) }))).toEqual([]);
  });

  it('rejects a calculation with no rooms or more than 20 rooms', () => {
    expect(validateCalculation(buildCalculation({ rooms: [] }))).toEqual([
      { code: 'too_few_rooms', path: ['rooms'], params: { min: 1 } },
    ]);
    expect(validateCalculation(buildCalculation({ rooms: rooms(21) }))).toEqual([
      { code: 'too_many_rooms', path: ['rooms'], params: { max: 20 } },
    ]);
  });

  it('rejects a blank calculation name', () => {
    expect(validateCalculation(buildCalculation({ name: '\u200B' }))).toEqual([
      { code: 'required', path: ['name'] },
    ]);
  });

  it('rejects an unsupported currency without checking the rent bound', () => {
    expect(
      validateCalculation(buildCalculation({ currencyCode: 'XYZ', totalRentMinor: 0 })),
    ).toEqual([{ code: 'unsupported_currency', path: ['currencyCode'], params: { code: 'XYZ' } }]);
  });

  it('rejects a currency exponent that does not match current metadata', () => {
    expect(validateCalculation(buildCalculation({ currencyExponent: 3 }))).toEqual([
      {
        code: 'currency_exponent_mismatch',
        path: ['currencyExponent'],
        params: { expected: 2, received: 3 },
      },
    ]);
  });

  it('rejects zero rent and rent above the 12-digit bound for the currency', () => {
    expect(validateCalculation(buildCalculation({ totalRentMinor: 0 }))).toEqual([
      {
        code: 'out_of_range',
        path: ['totalRentMinor'],
        params: { min: 1, maxExclusive: 10 ** 14 },
      },
    ]);
    const jpy = { currencyCode: 'JPY', currencyExponent: 0, totalRentMinor: 10 ** 12 };
    expect(validateCalculation(buildCalculation(jpy))).toEqual([
      {
        code: 'out_of_range',
        path: ['totalRentMinor'],
        params: { min: 1, maxExclusive: 10 ** 12 },
      },
    ]);
  });

  it('rejects an unsupported area unit or algorithm version from untrusted data', () => {
    const calculation = buildCalculation({
      areaUnit: 'yd2' as unknown as AreaUnit,
      algorithmVersion: 2 as unknown as AlgorithmVersion,
    });
    expect(validateCalculation(calculation)).toEqual([
      { code: 'unsupported_area_unit', path: ['areaUnit'], params: { areaUnit: 'yd2' } },
      {
        code: 'unsupported_algorithm_version',
        path: ['algorithmVersion'],
        params: { algorithmVersion: '2' },
      },
    ]);
  });

  it('rejects a calculation whose feature list is missing system keys', () => {
    const features = buildFeatures().filter(
      (feature) => feature.key !== 'wardrobe' && feature.key !== 'privacy',
    );
    const calculation = buildCalculation({
      features,
      rooms: [buildRoom({ ratings: buildRatings(features) })],
    });
    expect(validateCalculation(calculation)).toEqual([
      { code: 'missing_feature_key', path: ['features'], params: { key: 'privacy' } },
      { code: 'missing_feature_key', path: ['features'], params: { key: 'wardrobe' } },
    ]);
  });

  it('prefixes feature-list issues with their location', () => {
    const features = buildFeatures().map((feature) => ({ ...feature, premiumWeightBps: 2000 }));
    expect(validateCalculation(buildCalculation({ features }))).toEqual([
      {
        code: 'combined_weight_exceeded',
        path: ['features'],
        params: { totalBps: 12000, max: 8000 },
      },
    ]);
  });

  it('prefixes room issues with the room index', () => {
    const { balcony: _omitted, ...ratingsWithoutBalcony } = buildRoom().ratings;
    const room = buildRoom({
      name: '',
      areaMilliunits: 0,
      ratings: ratingsWithoutBalcony,
      occupantSplitMode: 'custom',
      occupants: [buildOccupant({ customShareBps: 9000 })],
    });
    expect(validateCalculation(buildCalculation({ rooms: [buildRoom(), room] }))).toEqual([
      { code: 'required', path: ['rooms', 1, 'name'] },
      {
        code: 'out_of_range',
        path: ['rooms', 1, 'areaMilliunits'],
        params: { min: 1, maxExclusive: 10 ** 15 },
      },
      {
        code: 'missing_rating',
        path: ['rooms', 1, 'ratings', 'balcony'],
        params: { key: 'balcony' },
      },
      {
        code: 'shares_total_invalid',
        path: ['rooms', 1, 'occupants'],
        params: { totalBps: 9000, required: 10000 },
      },
    ]);
  });

  it('does not modify the calculation', () => {
    const calculation: Calculation = buildCalculation();
    const snapshot = JSON.stringify(calculation);
    validateCalculation(calculation);
    expect(JSON.stringify(calculation)).toBe(snapshot);
  });
});

describe('validateRoom', () => {
  it('validates a room against the given feature list', () => {
    expect(validateRoom(buildRoom(), buildFeatures())).toEqual([]);
    expect(validateRoom(buildRoom(), [])).toHaveLength(6); // every rating key is unknown
  });
});
