import type { Occupant, OccupantSplitMode } from '@/domain/calculation/types';
import {
  canAddOccupant,
  isOccupantSplitMode,
  validateCustomShareBps,
  validateOccupants,
  validateStoredOccupantName,
} from '@/domain/validation/occupants';
import { buildOccupant } from '../../factories/calculation';

const occupants = (count: number, overrides: Partial<Occupant> = {}): Occupant[] =>
  Array.from({ length: count }, (_, index) =>
    buildOccupant({ id: `occupant-${index + 1}`, ...overrides }),
  );

const withShares = (shares: (number | null)[]): Occupant[] =>
  shares.map((customShareBps, index) =>
    buildOccupant({ id: `occupant-${index + 1}`, customShareBps }),
  );

describe('isOccupantSplitMode', () => {
  it('accepts equal and custom only', () => {
    expect(isOccupantSplitMode('equal')).toBe(true);
    expect(isOccupantSplitMode('custom')).toBe(true);
    expect(isOccupantSplitMode('weighted')).toBe(false);
  });
});

describe('canAddOccupant', () => {
  it('allows adding below 8 occupants and blocks at or above 8', () => {
    expect(canAddOccupant(0)).toBe(true);
    expect(canAddOccupant(7)).toBe(true);
    expect(canAddOccupant(8)).toBe(false);
    expect(canAddOccupant(9)).toBe(false);
  });
});

describe('validateCustomShareBps', () => {
  it.each([1, 5000, 10000])('accepts %i bps', (share) => {
    expect(validateCustomShareBps(share)).toEqual([]);
  });

  it('requires a share', () => {
    expect(validateCustomShareBps(null)).toEqual([{ code: 'required', path: [] }]);
  });

  it.each([0, -1, 10001])('rejects %i bps as out of range', (share) => {
    expect(validateCustomShareBps(share)).toEqual([
      { code: 'out_of_range', path: [], params: { min: 1, max: 10000 } },
    ]);
  });

  it('rejects a fractional share', () => {
    expect(validateCustomShareBps(2500.5)).toEqual([{ code: 'not_integer', path: [] }]);
  });
});

describe('validateStoredOccupantName', () => {
  it.each([null, 'Ali', 'Jos\u00e9'])('accepts %p', (name) => {
    expect(validateStoredOccupantName(name)).toEqual([]);
  });

  it.each([' Ali', '', '\u200B', 'Jose\u0301'])(
    'rejects %j because it is not stored in normalized form',
    (name) => {
      expect(validateStoredOccupantName(name)).toEqual([{ code: 'not_normalized', path: [] }]);
    },
  );

  it('rejects an invalid character', () => {
    expect(validateStoredOccupantName('A\nB')[0].code).toBe('invalid_character');
  });
});

describe('validateOccupants', () => {
  describe('occupant count', () => {
    it('accepts 1 to 8 occupants', () => {
      expect(validateOccupants(occupants(1), 'equal')).toEqual([]);
      expect(validateOccupants(occupants(8), 'equal')).toEqual([]);
    });

    it('rejects a room with no occupants', () => {
      expect(validateOccupants([], 'equal')).toEqual([
        { code: 'too_few_occupants', path: [], params: { min: 1 } },
      ]);
    });

    it('rejects more than 8 occupants', () => {
      expect(validateOccupants(occupants(9), 'equal')).toEqual([
        { code: 'too_many_occupants', path: [], params: { max: 8 } },
      ]);
    });
  });

  describe('equal split', () => {
    it('does not use custom shares', () => {
      expect(validateOccupants(withShares([null, null]), 'equal')).toEqual([]);
      expect(validateOccupants(withShares([1, 2]), 'equal')).toEqual([]);
    });
  });

  describe('custom split', () => {
    it.each([[[10000]], [[5000, 5000]], [[3333, 3333, 3334]]])(
      'accepts shares %j totalling 10,000 bps',
      (shares) => {
        expect(validateOccupants(withShares(shares), 'custom')).toEqual([]);
      },
    );

    it.each([
      [[5000, 4999], 9999],
      [[6000, 5000], 11000],
    ])('rejects shares %j totalling %i bps', (shares, totalBps) => {
      expect(validateOccupants(withShares(shares), 'custom')).toEqual([
        { code: 'shares_total_invalid', path: [], params: { totalBps, required: 10000 } },
      ]);
    });

    it('rejects a missing or non-positive share without also reporting the total', () => {
      expect(validateOccupants(withShares([5000, null]), 'custom')).toEqual([
        { code: 'required', path: [1, 'customShareBps'] },
      ]);
      expect(validateOccupants(withShares([0, 10000]), 'custom')).toEqual([
        { code: 'out_of_range', path: [0, 'customShareBps'], params: { min: 1, max: 10000 } },
      ]);
    });
  });

  it('rejects an unknown split mode from untrusted data', () => {
    expect(validateOccupants(occupants(1), 'weighted' as unknown as OccupantSplitMode)).toEqual([
      { code: 'invalid_split_mode', path: [], params: { splitMode: 'weighted' } },
    ]);
  });

  it('validates each stored occupant name', () => {
    const list = [buildOccupant({ id: 'a', displayName: ' Ali' }), buildOccupant({ id: 'b' })];
    expect(validateOccupants(list, 'equal')).toEqual([
      { code: 'not_normalized', path: [0, 'displayName'] },
    ]);
  });
});
