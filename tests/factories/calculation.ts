// Test-data builders for domain tests (docs/ARCHITECTURE.md §5.7).
// The weights below are arbitrary test values, not product defaults: per-feature default weights
// and enabled states are not approved (docs/PHASE0_DECISIONS.md).

import {
  CURRENT_ALGORITHM_VERSION,
  SYSTEM_FEATURE_KEYS,
  type Calculation,
  type CalculationFeature,
  type FeatureRatings,
  type Occupant,
  type Room,
} from '@/domain/calculation/types';

/** All six system features, enabled, 1000 bps each (6000 bps in total). */
export function buildFeatures(): CalculationFeature[] {
  return SYSTEM_FEATURE_KEYS.map((key) => ({ key, enabled: true, premiumWeightBps: 1000 }));
}

/** An explicit rating of 0 for every feature in the list. */
export function buildRatings(
  features: readonly CalculationFeature[] = buildFeatures(),
): FeatureRatings {
  return Object.fromEntries(features.map((feature) => [feature.key, 0]));
}

export function buildOccupant(overrides: Partial<Occupant> = {}): Occupant {
  return { id: 'occupant-1', displayName: 'Ali', customShareBps: null, ...overrides };
}

export function buildRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: 'room-1',
    name: 'Room A',
    areaMilliunits: 120000,
    ratings: buildRatings(),
    occupantSplitMode: 'equal',
    occupants: [buildOccupant()],
    ...overrides,
  };
}

export function buildCalculation(overrides: Partial<Calculation> = {}): Calculation {
  return {
    id: 'calculation-1',
    name: 'Flat rent',
    totalRentMinor: 6000000,
    currencyCode: 'PKR',
    currencyExponent: 2,
    areaUnit: 'ft2',
    algorithmVersion: CURRENT_ALGORITHM_VERSION,
    features: buildFeatures(),
    rooms: [buildRoom()],
    createdAt: '2026-12-17T00:00:00.000Z',
    updatedAt: '2026-12-17T00:00:00.000Z',
    ...overrides,
  };
}
