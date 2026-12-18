// Approved product and calculation limits.
// Sources: docs/PHASE0_DECISIONS.md (D-007 to D-009, OD-08, approved currency and area-unit
// behaviour) and docs/CALCULATION_RULES.md §2–§3.

/** OD-08: rooms per calculation. */
export const MIN_ROOMS = 1;
export const MAX_ROOMS = 20;

/** OD-08: occupants per room. */
export const MIN_OCCUPANTS_PER_ROOM = 1;
export const MAX_OCCUPANTS_PER_ROOM = 8;

/** OD-08: calculation, room and occupant names, in Unicode code points. */
export const MAX_NAME_CODE_POINTS = 60;

/** Rent and area input: at most 12 digits before the decimal separator. */
export const MAX_INTEGER_DIGITS = 12;

/** Area precision: thousandths of the selected area unit. */
export const AREA_FRACTION_DIGITS = 3;

/** D-008: individual feature weight, in basis points. */
export const MAX_FEATURE_WEIGHT_BPS = 5000;

/** D-009: combined weight of enabled features, in basis points. */
export const MAX_COMBINED_ENABLED_WEIGHT_BPS = 8000;

/** OD-03: room feature ratings. */
export const MIN_RATING = 0;
export const MAX_RATING = 5;

/** D-007: custom occupant shares total exactly 10,000 basis points. */
export const CUSTOM_SHARES_TOTAL_BPS = 10000;
