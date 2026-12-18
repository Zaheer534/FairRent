// Feature-list, weight and rating validation (D-008, D-009, OD-03, OD-04 and the FR-103 feature
// key rules, docs/PHASE0_DECISIONS.md). FR-104 and FR-204 reuse these validators.

import {
  SYSTEM_FEATURE_KEYS,
  type CalculationFeature,
  type FeatureKey,
  type FeatureRatings,
} from '@/domain/calculation/types';
import { issue, prefixIssues, type ValidationIssue } from '@/domain/errors';
import {
  MAX_COMBINED_ENABLED_WEIGHT_BPS,
  MAX_FEATURE_WEIGHT_BPS,
  MAX_RATING,
  MIN_RATING,
} from '@/domain/limits';

export function isSystemFeatureKey(key: string): key is FeatureKey {
  return (SYSTEM_FEATURE_KEYS as readonly string[]).includes(key);
}

/** An individual feature weight: an integer from 0 to 5000 bps, whether enabled or not. */
export function validateFeatureWeightBps(weightBps: number): ValidationIssue[] {
  if (!Number.isInteger(weightBps)) {
    return [issue('not_integer')];
  }
  if (weightBps < 0 || weightBps > MAX_FEATURE_WEIGHT_BPS) {
    return [issue('out_of_range', [], { min: 0, max: MAX_FEATURE_WEIGHT_BPS })];
  }
  return [];
}

/** Sum of the weights of enabled features, in basis points. Disabled features do not count. */
export function enabledWeightTotalBps(features: readonly CalculationFeature[]): number {
  return features.reduce(
    (total, feature) => (feature.enabled ? total + feature.premiumWeightBps : total),
    0,
  );
}

/** The combined weight of enabled features must not exceed 8000 bps. */
export function validateCombinedEnabledWeight(
  features: readonly CalculationFeature[],
): ValidationIssue[] {
  const totalBps = enabledWeightTotalBps(features);
  if (totalBps > MAX_COMBINED_ENABLED_WEIGHT_BPS) {
    return [
      issue('combined_weight_exceeded', [], { totalBps, max: MAX_COMBINED_ENABLED_WEIGHT_BPS }),
    ];
  }
  return [];
}

/**
 * A calculation's stored feature list (OD-04): a complete copy of the system feature list. For
 * algorithm version 1 it contains exactly the six system feature keys, each once, in any order.
 * Every weight is valid, and the enabled weights total at most 8000 bps.
 */
export function validateFeatureList(features: readonly CalculationFeature[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const seen = new Set<string>();
  features.forEach((feature, index) => {
    if (!isSystemFeatureKey(feature.key)) {
      issues.push(issue('unknown_feature_key', [index, 'key'], { key: feature.key }));
    } else if (seen.has(feature.key)) {
      issues.push(issue('duplicate_feature_key', [index, 'key'], { key: feature.key }));
    }
    seen.add(feature.key);
    issues.push(
      ...prefixIssues(
        [index, 'premiumWeightBps'],
        validateFeatureWeightBps(feature.premiumWeightBps),
      ),
    );
  });
  for (const key of SYSTEM_FEATURE_KEYS) {
    if (!seen.has(key)) {
      issues.push(issue('missing_feature_key', [], { key }));
    }
  }
  issues.push(...validateCombinedEnabledWeight(features));
  return issues;
}

/** A room feature rating: an integer from 0 to 5. */
export function validateRating(rating: number): ValidationIssue[] {
  if (!Number.isInteger(rating)) {
    return [issue('not_integer')];
  }
  if (rating < MIN_RATING || rating > MAX_RATING) {
    return [issue('out_of_range', [], { min: MIN_RATING, max: MAX_RATING })];
  }
  return [];
}

/**
 * A room's ratings against its calculation's own stored feature list: every rating key exists in
 * that list (OD-04), every rating is valid, and every enabled feature has an explicit rating
 * (OD-03). A disabled feature's rating may be absent.
 */
export function validateRoomRatings(
  ratings: FeatureRatings,
  features: readonly CalculationFeature[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const featureKeys = new Set<string>(features.map((feature) => feature.key));
  const entries = Object.entries(ratings) as [string, number | undefined][];

  for (const [key, rating] of entries) {
    if (!featureKeys.has(key)) {
      issues.push(issue('unknown_rating_key', [key], { key }));
    } else if (rating !== undefined) {
      issues.push(...prefixIssues([key], validateRating(rating)));
    }
  }

  for (const feature of features) {
    if (feature.enabled && ratings[feature.key] === undefined) {
      issues.push(issue('missing_rating', [feature.key], { key: feature.key }));
    }
  }
  return issues;
}
