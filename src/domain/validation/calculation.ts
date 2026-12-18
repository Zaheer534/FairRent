// Whole-calculation validation against the current rules (docs/CALCULATION_RULES.md §8; OD-03,
// OD-04, OD-08). Applies to new calculations and imports. Lowered-limit and changed-field rules
// for saved calculations (OD-08) are applied by the caller using the fine-grained validators.

import { isAreaUnit } from '@/domain/area/areaUnits';
import { validateAreaMilliunits } from '@/domain/area/parseArea';
import { CURRENT_ALGORITHM_VERSION, type Calculation, type Room } from '@/domain/calculation/types';
import { issue, prefixIssues, type ValidationIssue } from '@/domain/errors';
import { MAX_ROOMS, MIN_ROOMS } from '@/domain/limits';
import { validateCurrency } from '@/domain/money/currencies';
import { validateRentMinor } from '@/domain/money/parseAmount';
import { validateRequiredName } from '@/domain/names/validateName';
import { validateFeatureList, validateRoomRatings } from '@/domain/validation/features';
import { validateOccupants } from '@/domain/validation/occupants';

/** OD-08: adding a room is blocked when the calculation is at or above the current maximum. */
export function canAddRoom(roomCount: number): boolean {
  return roomCount < MAX_ROOMS;
}

/** A stored required name must already be validated: normalized, trimmed and non-blank. */
export function validateStoredRequiredName(name: string): ValidationIssue[] {
  const result = validateRequiredName(name);
  if (!result.ok) {
    return [...result.issues];
  }
  return result.value === name ? [] : [issue('not_normalized')];
}

/** One room, validated against its calculation's stored feature list. */
export function validateRoom(room: Room, features: Calculation['features']): ValidationIssue[] {
  return [
    ...prefixIssues(['name'], validateStoredRequiredName(room.name)),
    ...prefixIssues(['areaMilliunits'], validateAreaMilliunits(room.areaMilliunits)),
    ...prefixIssues(['ratings'], validateRoomRatings(room.ratings, features)),
    ...prefixIssues(['occupants'], validateOccupants(room.occupants, room.occupantSplitMode)),
  ];
}

/** Validates a complete calculation. Returns an empty list when it is valid. */
export function validateCalculation(calculation: Calculation): ValidationIssue[] {
  const currencyIssues = validateCurrency(calculation.currencyCode, calculation.currencyExponent);
  const issues: ValidationIssue[] = [
    ...prefixIssues(['name'], validateStoredRequiredName(calculation.name)),
    ...currencyIssues,
  ];

  // The rent bound depends on the exponent, so check it only once the currency is valid.
  if (currencyIssues.length === 0) {
    issues.push(
      ...prefixIssues(
        ['totalRentMinor'],
        validateRentMinor(calculation.totalRentMinor, calculation.currencyExponent),
      ),
    );
  }

  if (!isAreaUnit(calculation.areaUnit)) {
    issues.push(
      issue('unsupported_area_unit', ['areaUnit'], { areaUnit: String(calculation.areaUnit) }),
    );
  }
  if (calculation.algorithmVersion !== CURRENT_ALGORITHM_VERSION) {
    issues.push(
      issue('unsupported_algorithm_version', ['algorithmVersion'], {
        algorithmVersion: String(calculation.algorithmVersion),
      }),
    );
  }

  issues.push(...prefixIssues(['features'], validateFeatureList(calculation.features)));

  const roomCount = calculation.rooms.length;
  if (roomCount < MIN_ROOMS) {
    issues.push(issue('too_few_rooms', ['rooms'], { min: MIN_ROOMS }));
  } else if (roomCount > MAX_ROOMS) {
    issues.push(issue('too_many_rooms', ['rooms'], { max: MAX_ROOMS }));
  }
  calculation.rooms.forEach((room, index) => {
    issues.push(...prefixIssues(['rooms', index], validateRoom(room, calculation.features)));
  });

  return issues;
}
