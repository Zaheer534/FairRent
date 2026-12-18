// Calculation input model (docs/ARCHITECTURE.md §6; OD-03, OD-04, OD-07).
// Plain, serializable TypeScript: numbers, strings, booleans, null and ISO 8601 strings only.
// Allocation results are separate (allocationTypes.ts) and are never part of this model.

import type { AreaUnit } from '@/domain/area/areaUnits';

/**
 * The six system feature keys, approved as stable identifiers only (17 December 2026).
 * Feature labels, per-feature default weights and default enabled states are not approved and
 * are deliberately not defined in the domain.
 */
export const SYSTEM_FEATURE_KEYS = [
  'attached_bathroom',
  'balcony',
  'natural_light',
  'air_conditioning',
  'privacy',
  'wardrobe',
] as const;

export type FeatureKey = (typeof SYSTEM_FEATURE_KEYS)[number];

export type OccupantSplitMode = 'equal' | 'custom';

/** The only calculation algorithm version (docs/CALCULATION_RULES.md §11). */
export const CURRENT_ALGORITHM_VERSION = 1;
export type AlgorithmVersion = typeof CURRENT_ALGORITHM_VERSION;

/** One entry of a calculation's own stored copy of the feature list (OD-04). */
export interface CalculationFeature {
  readonly key: FeatureKey;
  readonly enabled: boolean;
  /** Integer basis points, 0–5000. */
  readonly premiumWeightBps: number;
}

/**
 * Integer ratings 0–5 by feature key. Every enabled feature has an explicit rating (OD-03); a
 * disabled feature's rating may be absent.
 */
export type FeatureRatings = Readonly<Partial<Record<FeatureKey, number>>>;

export interface Occupant {
  readonly id: string;
  /** NFC-normalized, trimmed and non-blank, or null when unnamed (OD-08). */
  readonly displayName: string | null;
  /** Integer basis points 1–10,000 in custom split mode; null when not set. */
  readonly customShareBps: number | null;
}

export interface Room {
  readonly id: string;
  /** NFC-normalized, trimmed and non-blank (OD-08). */
  readonly name: string;
  /** Positive integer thousandths of the calculation's area unit. */
  readonly areaMilliunits: number;
  readonly ratings: FeatureRatings;
  readonly occupantSplitMode: OccupantSplitMode;
  readonly occupants: readonly Occupant[];
}

export interface Calculation {
  readonly id: string;
  /** NFC-normalized, trimmed and non-blank (OD-08). */
  readonly name: string;
  /** Positive integer minor units of the calculation's currency. */
  readonly totalRentMinor: number;
  /** Stored ISO 4217 code; authoritative for a saved calculation even if metadata changes. */
  readonly currencyCode: string;
  /** Stored currency exponent (0–3); authoritative for a saved calculation. */
  readonly currencyExponent: number;
  readonly areaUnit: AreaUnit;
  readonly algorithmVersion: AlgorithmVersion;
  readonly features: readonly CalculationFeature[];
  readonly rooms: readonly Room[];
  /** ISO 8601 UTC timestamp. */
  readonly createdAt: string;
  /** ISO 8601 UTC timestamp. */
  readonly updatedAt: string;
}
