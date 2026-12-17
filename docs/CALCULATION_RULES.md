# FairRent — Calculation Rules and Specification

**Status:** Phase 0 revised draft; the 0.80 aggregate feature-weight cap is an approved product decision  
**Algorithm version:** `1`

## 1. Principles

1. Room-level rent allocation and occupant-level splitting are separate stages.
2. The same valid inputs and algorithm version must produce the same result.
3. Monetary calculations and allocation remainders use exact integer arithmetic.
4. Feature weights and custom occupant shares use integer basis points.
5. Rounding must preserve the original total exactly.
6. The result is a transparent allocation agreed by users, not an objective market valuation.

## 2. Input definitions

### Calculation
- `totalRentMinor`: positive integer amount in the selected currency's minor unit.
- `currencyCode`: supported ISO 4217 code.
- `currencyExponent`: configured exponent for the currency; supported values are 0–3.
- `areaUnit`: `m2` or `ft2`; one unit applies to every room in the calculation.
- `algorithmVersion`: `1`.

### Room
- `areaMilliunits`: positive integer representing area in thousandths of the selected area unit. For example, `125.375 ft²` is stored as `125375`.
- `features`: map of feature key to integer rating from 0 through 5. Every enabled feature must have an explicit rating for every room (OD-03).
- `occupants`: one to eight occupants (the maximum is a product limit, OD-08).
- `occupantSplitMode`: `equal` or `custom`.

Area input may contain at most three decimal places in the selected unit. Reject additional precision rather than silently rounding it. All rooms in one calculation use the same area unit. Area input follows the same separator, grouping and digit rules as money (§9) and allows at most 12 digits before the decimal separator.

Areas are calculated in the unit the user entered; no unit conversion is applied. Because allocation depends only on each room's share of the total score, multiplying every room's area by the same factor leaves every allocation unchanged. Changing a calculation's area unit therefore relabels the values without converting them.

### Feature
- `enabled`: boolean.
- `premiumWeightBps`: integer from `0` through `5000` (0.00% through 50.00%).
- `rating`: integer from 0 through 5 for each room.

Each calculation stores its own complete copy of the system-defined feature list (OD-04). A new calculation copies the current system feature definitions, including default enabled flags and weights. Existing calculations use only their own stored feature list; later changes to system defaults must not alter them. User-defined features remain out of MVP scope.

New rooms receive an explicit rating of 0 for every feature in the calculation. When a feature is enabled for an existing calculation, existing rooms receive an explicit rating of 0 for that feature (OD-03).

Rating interpretation:
- 0 = absent / not applicable.
- 1 = very limited.
- 2 = below average.
- 3 = standard.
- 4 = good.
- 5 = excellent.

If a feature is not applicable to a room, rate it 0. Disabled features contribute zero, regardless of their stored rating or configured weight.

## 3. Approved feature-weight constraints and defaults

The following constraints are separate and both must be enforced:

| Rule | Limit |
|---|---:|
| Maximum individual feature weight | `5000` bps = 50.00% |
| Maximum combined weight of enabled features | `8000` bps = 80.00% |
| Default combined weight | `6800` bps = 68.00% |

The combined constraint is calculated as:

`Σ enabled premiumWeightBps <= 8000`

Disabled features do not count toward the combined enabled-weight total. The per-feature limit applies whether the feature is enabled or disabled. A user may reduce weights to zero. The UI must prevent saving or proceeding with an enabled-weight total above 80.00%, and must explain which constraint has been exceeded.

Initial defaults are product hypotheses, not claims about rental-market value. They remain adjustable:

| Feature key | Label | Default premium weight |
|---|---|---:|
| `attached_bathroom` | Attached bathroom | 0.20 (20.00%) |
| `balcony` | Balcony | 0.08 (8.00%) |
| `natural_light` | Natural sunlight | 0.08 (8.00%) |
| `air_conditioning` | Air conditioning | 0.12 (12.00%) |
| `privacy` | Privacy | 0.15 (15.00%) |
| `wardrobe` | Built-in wardrobe | 0.05 (5.00%) |
| **Total** | | **0.68 (68.00%)** |

Weights are stored as integer basis points. The UI displays percentages to two decimal places and allows changes in 0.01 percentage-point increments.

## 4. Room scoring

For room `i`, let:
- `A_i` = area in thousandths of the selected area unit (`areaMilliunits`).
- `w_j` = enabled feature weight in basis points.
- `r_ij` = room rating for feature `j`, from 0 to 5.

The conceptual feature premium remains:

`P_i = Σ (w_j × r_ij / 5)`

where `w_j` is expressed as a decimal weight (for example, 0.20).

The conceptual room score remains:

`S_i = A_i × (1 + P_i)`

For exact implementation, calculate an integer score numerator without floating-point arithmetic:

`RoomScoreUnits_i = A_i × (50000 + Σ(enabled wBps_j × r_ij))`

The common denominator `50000` is identical for every room and therefore cancels when calculating proportional allocations. `RoomScoreUnits` can be compared and allocated directly.

Because the combined enabled feature weight is capped at 8000 bps, the maximum feature premium is 0.80 and the maximum room multiplier is **1.80×**. If all enabled features have rating 0, the score is area-based.

## 5. Room-level allocation

Let `T` be total rent in integer minor units and `Q_i` be each room's `RoomScoreUnits`.

Exact unrounded allocation numerator:

`N_i = T × Q_i`

Common denominator:

`D = Σ Q_i`

For each room:
- `base_i = floor(N_i / D)`
- `remainder_i = N_i mod D`

Largest-remainder allocation:
1. Assign `base_i` to every room.
2. Calculate `R = T - Σ base_i`.
3. Sort rooms by descending integer `remainder_i`.
4. Add one minor unit to the first `R` rooms.
5. For equal remainders, use stable room ID ascending as the deterministic tie-breaker.

Use JavaScript `BigInt` for multiplication, division, and remainder comparisons. Do not convert allocation numerators or remainders to floating-point numbers. The result must satisfy:

`Σ RoomRentMinor_i = T`

The number of extra minor units `R` must be between zero and the number of rooms minus one.

## 6. Occupant-level allocation

Each room's rounded rent is split among its occupants. The sum of occupant amounts must equal that room's allocated amount exactly.

### Equal mode
Treat each occupant as having equal integer weight `1`. Use the same largest-remainder procedure, with stable occupant ID ascending as the tie-breaker.

### Custom mode
Each occupant has a positive integer basis-point share. Shares must total exactly `10000` bps (100.00%).

For occupant `j` in a room:

`N_j = RoomRentMinor × ShareBasisPoints_j`

`D = 10000`

Use integer quotient and remainder, then distribute remaining minor units by descending remainder. For equal remainders, use stable occupant ID ascending.

A custom split must not contain zero or negative shares. The UI must show the running total and remaining percentage. It must not silently normalise an invalid set of shares. A save or calculation is permitted only when the shares total exactly 10,000 bps.

## 7. Worked example

Assume:
- Total rent = PKR 60,000.00.
- Two rooms: Room A area 120 ft²; Room B area 100 ft².
- Only one enabled feature: attached bathroom, weight 0.20.
- Room A rating = 5; Room B rating = 0.

Scores conceptually:
- Room A: `120 × (1 + 0.20 × 5/5) = 144`.
- Room B: `100 × (1 + 0) = 100`.
- Total score = 244.

Unrounded room allocations:
- Room A: `60,000 × 144/244 = 35,409.836...` PKR.
- Room B: `60,000 × 100/244 = 24,590.163...` PKR.

After largest-remainder rounding to paisa:
- Room A: PKR 35,409.84.
- Room B: PKR 24,590.16.
- Total: PKR 60,000.00.

If Room A has two equal occupants, each pays PKR 17,704.92. If Room B has one occupant, that occupant pays PKR 24,590.16.

## 8. Validation and edge cases

Reject:
- Total rent less than or equal to zero, not representable as a safe supported integer minor-unit amount, or with more than 12 digits before the decimal separator.
- No rooms, or more than 20 rooms (OD-08).
- Room area less than or equal to zero.
- Area with more than three decimal places, or with more than 12 digits before the decimal separator.
- Mixed area units within one calculation.
- Missing or unsupported currency, or invalid currency exponent.
- Feature rating outside integer range 0–5.
- A missing rating for an enabled feature (OD-03).
- Unknown or duplicate feature keys (OD-04).
- Feature weight outside integer range 0–5000 bps.
- Combined enabled feature weight greater than 8000 bps.
- A room with no occupants, or more than 8 occupants (OD-08).
- Custom shares that are not positive integers or do not total 10,000 bps.
- A calculation whose total room score is zero.

The room and occupant maximums, and the calculation, room, and occupant name rules in `PHASE0_DECISIONS.md` (OD-08), are product validation limits. They are not part of the allocation formula and are not tied to `algorithmVersion`. A saved calculation that exceeds a limit lowered by a later app version remains viewable and exportable (OD-08).

Handle:
- One room: it receives the full rent.
- One occupant in a room: that occupant receives the full room allocation.
- Feature disabled: its contribution is zero.
- All feature ratings zero: allocation is based on area only.
- Very small allocations: largest-remainder allocation still assigns every minor unit.
- Tied remainders: deterministic stable-ID ordering.
- Room or occupant deletion: a saved calculation is not changed until the user explicitly saves the edited draft.

## 9. Currency and amount representation

- Store money as integer minor units.
- Each currency has a configured exponent from ISO currency metadata.
- Never assume every currency has two decimal places.
- Store currency code and exponent with each calculation.
- Do not convert between currencies.
- Parse user-entered decimal strings into minor units using currency-specific precision.
- Reject excess fractional digits rather than silently rounding input.
- Supported currencies are PKR, INR, USD, GBP, EUR, AED, SAR, CAD, AUD and BDT (exponent 2), KWD, BHD and OMR (exponent 3), and JPY (exponent 0).
- Amount input accepts a point or a comma as the single decimal separator, rejects grouping separators, converts Arabic-Indic, Extended Arabic-Indic, Devanagari and Bengali digits to 0–9, and allows at most 12 digits before the decimal separator. Parsing returns integer minor units using string arithmetic only. The complete input rules are in `PHASE0_DECISIONS.md` ("Approved currency and area-unit behaviour").
- A saved calculation's stored currency code and exponent stay authoritative for that calculation, even if a later app version changes the currency's metadata. Current metadata applies to new calculations, currency changes and imports.
- Format display values using `Intl.NumberFormat` or a verified compatible implementation, with a tested fallback for supported runtimes.
- Formatting is a pure domain function (OD-09). It converts minor units to an exact decimal string with integer or string arithmetic, never by floating-point division, and always uses the calculation's currency exponent for the number of decimal places rather than the runtime's `Intl` currency data. Amounts are labelled with the ISO 4217 currency code and formatted for the locale passed in, always with digits 0–9. The fallback formatter outputs the code, a space, the integer part grouped in threes with ",", then "." and exactly `exponent` fraction digits (for example "USD 1,234.50"). Zero is formatted normally; negative amounts are rejected.

## 10. Explanation shown to users

The results screen should make clear:
- The selected total rent and currency.
- The area contribution for each room.
- Enabled feature ratings and their premium contribution.
- The final room score and percentage of total rent.
- The maximum combined enabled feature weight (80.00%) and the calculation's actual enabled-weight total.
- How room allocation was divided among occupants.
- Whether the occupant split is equal or custom.

Avoid language such as “true value” or “objectively fair.” Use “calculated allocation” and explain that users can agree on different weights.

## 11. Algorithm versioning

Every saved calculation and export includes `algorithmVersion`.

If rules change:
- Add a new algorithm version.
- Preserve old inputs and version.
- Do not silently recalculate historical records under a new algorithm version.
- Provide an explicit “recalculate using current rules” action only if product later requires it.
- Maintain regression fixtures for all released algorithm versions.

Algorithm version 1 includes the approved 80.00% aggregate enabled-feature-weight cap, integer basis-point weights, area precision of 0.001 area units, and exact integer largest-remainder allocation.
