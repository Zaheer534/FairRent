// Allocation result types (OD-05; docs/ARCHITECTURE.md §6). Types only: the allocation
// mathematics belongs to FR-104. These are derived results, never persisted inputs, and contain
// BigInt values, so they must never enter Redux state or actions.

/** An exact, unreduced fraction. */
export interface ExactFraction {
  readonly numerator: bigint;
  readonly denominator: bigint;
}

export interface RoomAllocation {
  readonly roomId: string;
  /** RoomScoreUnits (docs/CALCULATION_RULES.md §4). */
  readonly scoreUnits: bigint;
  /** Unrounded share of the total rent. */
  readonly share: ExactFraction;
  /** Rounded amount in integer minor units, bounded by the validated total rent. */
  readonly amountMinor: number;
}

export interface OccupantAllocation {
  readonly roomId: string;
  readonly occupantId: string;
  /** Unrounded share of the room's rounded amount (D1: an exact fraction). */
  readonly share: ExactFraction;
  /** Rounded amount in integer minor units, bounded by the room's rounded amount. */
  readonly amountMinor: number;
}
