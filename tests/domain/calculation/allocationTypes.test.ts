import type { OccupantAllocation, RoomAllocation } from '@/domain/calculation/allocationTypes';

describe('allocation types', () => {
  it('represent scores and shares with bigint and amounts with integer minor units', () => {
    const room: RoomAllocation = {
      roomId: 'room-1',
      scoreUnits: 7200000n,
      share: { numerator: 7200000n, denominator: 12200000n },
      amountMinor: 3540984,
    };
    const occupant: OccupantAllocation = {
      roomId: 'room-1',
      occupantId: 'occupant-1',
      share: { numerator: 1n, denominator: 2n },
      amountMinor: 1770492,
    };
    expect(typeof room.scoreUnits).toBe('bigint');
    expect(typeof occupant.amountMinor).toBe('number');
  });

  it('rejects other representations (checked by the type-checker)', () => {
    const share = { numerator: 1n, denominator: 2n };
    const bigintAmount: OccupantAllocation = {
      roomId: 'r',
      occupantId: 'o',
      share,
      // @ts-expect-error amounts are numbers, never bigint (OD-05)
      amountMinor: 1n,
    };
    const numberShare: OccupantAllocation = {
      roomId: 'r',
      occupantId: 'o',
      // @ts-expect-error shares are exact fractions, never floating-point numbers (OD-05)
      share: 0.5,
      amountMinor: 1,
    };
    // @ts-expect-error score units are bigint (OD-05)
    const numberScore: RoomAllocation = { roomId: 'r', scoreUnits: 1, share, amountMinor: 1 };
    expect([bigintAmount, numberShare, numberScore]).toHaveLength(3);
  });
});
