import * as limits from '@/domain/limits';

describe('limits', () => {
  it('match the approved product and calculation limits', () => {
    expect({ ...limits }).toEqual({
      MIN_ROOMS: 1,
      MAX_ROOMS: 20,
      MIN_OCCUPANTS_PER_ROOM: 1,
      MAX_OCCUPANTS_PER_ROOM: 8,
      MAX_NAME_CODE_POINTS: 60,
      MAX_INTEGER_DIGITS: 12,
      AREA_FRACTION_DIGITS: 3,
      MAX_FEATURE_WEIGHT_BPS: 5000,
      MAX_COMBINED_ENABLED_WEIGHT_BPS: 8000,
      MIN_RATING: 0,
      MAX_RATING: 5,
      CUSTOM_SHARES_TOTAL_BPS: 10000,
    });
  });
});
