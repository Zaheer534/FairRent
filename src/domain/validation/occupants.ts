// Occupant validation (D-005 to D-007, OD-08; docs/CALCULATION_RULES.md §6 and §8).

import type { Occupant, OccupantSplitMode } from '@/domain/calculation/types';
import { issue, prefixIssues, type ValidationIssue } from '@/domain/errors';
import {
  CUSTOM_SHARES_TOTAL_BPS,
  MAX_OCCUPANTS_PER_ROOM,
  MIN_OCCUPANTS_PER_ROOM,
} from '@/domain/limits';
import { validateOccupantName } from '@/domain/names/validateName';

export function isOccupantSplitMode(value: string): value is OccupantSplitMode {
  return value === 'equal' || value === 'custom';
}

/** OD-08: adding an occupant is blocked when the room is at or above the current maximum. */
export function canAddOccupant(occupantCount: number): boolean {
  return occupantCount < MAX_OCCUPANTS_PER_ROOM;
}

/** A custom occupant share: an integer from 1 to 10,000 bps. */
export function validateCustomShareBps(shareBps: number | null): ValidationIssue[] {
  if (shareBps === null) {
    return [issue('required')];
  }
  if (!Number.isInteger(shareBps)) {
    return [issue('not_integer')];
  }
  if (shareBps < 1 || shareBps > CUSTOM_SHARES_TOTAL_BPS) {
    return [issue('out_of_range', [], { min: 1, max: CUSTOM_SHARES_TOTAL_BPS })];
  }
  return [];
}

/** A stored occupant name must be null or already validated: normalized, trimmed, non-blank. */
export function validateStoredOccupantName(displayName: string | null): ValidationIssue[] {
  const result = validateOccupantName(displayName);
  if (!result.ok) {
    return [...result.issues];
  }
  return result.value === displayName ? [] : [issue('not_normalized')];
}

/**
 * A room's occupants: 1–8 occupants, valid stored names, and in custom mode positive integer
 * shares totalling exactly 10,000 bps. In equal mode, custom shares are not used.
 */
export function validateOccupants(
  occupants: readonly Occupant[],
  splitMode: OccupantSplitMode,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (occupants.length < MIN_OCCUPANTS_PER_ROOM) {
    issues.push(issue('too_few_occupants', [], { min: MIN_OCCUPANTS_PER_ROOM }));
  } else if (occupants.length > MAX_OCCUPANTS_PER_ROOM) {
    issues.push(issue('too_many_occupants', [], { max: MAX_OCCUPANTS_PER_ROOM }));
  }

  if (!isOccupantSplitMode(splitMode)) {
    issues.push(issue('invalid_split_mode', [], { splitMode: String(splitMode) }));
  }

  occupants.forEach((occupant, index) => {
    issues.push(
      ...prefixIssues([index, 'displayName'], validateStoredOccupantName(occupant.displayName)),
    );
  });

  if (splitMode === 'custom' && occupants.length > 0) {
    const shareIssues = occupants.flatMap((occupant, index) =>
      prefixIssues([index, 'customShareBps'], validateCustomShareBps(occupant.customShareBps)),
    );
    issues.push(...shareIssues);
    if (shareIssues.length === 0) {
      const totalBps = occupants.reduce(
        (total, occupant) => total + (occupant.customShareBps as number),
        0,
      );
      if (totalBps !== CUSTOM_SHARES_TOTAL_BPS) {
        issues.push(
          issue('shares_total_invalid', [], { totalBps, required: CUSTOM_SHARES_TOTAL_BPS }),
        );
      }
    }
  }
  return issues;
}
