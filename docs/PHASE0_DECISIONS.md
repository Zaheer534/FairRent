# FairRent — Phase 0 Product Decision Record

**Status:** Living decision record  
**Project:** FairRent  
**Last updated:** 17 December 2026

## Confirmed decisions

| ID | Decision | Approved value / direction |
|---|---|---|
| D-001 | Platforms | iOS and Android |
| D-002 | Project path | `D:\zaheerData\FairRent` (corrected 17 December 2026 from the originally documented `D:\Projects\FairRent`) |
| D-003 | App architecture | React Native + Expo + TypeScript |
| D-004 | MVP storage | Local SQLite; offline-first; no account or backend |
| D-005 | Occupancy | Multiple occupants per room |
| D-006 | Occupant allocation | Equal or custom |
| D-007 | Custom occupant shares | Positive integer basis points totaling exactly 10,000 |
| D-008 | Individual feature weight maximum | 0.50 / 50.00% / 5000 bps |
| D-009 | Combined enabled feature weight maximum | **0.80 / 80.00% / 8000 bps** |
| D-010 | Default combined enabled feature weights | 0.68 / 68.00% / 6800 bps |
| D-011 | Maximum room feature multiplier | 1.80× |
| D-012 | Currency | Multiple currencies; no FX conversion |
| D-013 | MVP sharing | User-initiated text summary and versioned JSON through native share sheet |
| D-014 | Future collaboration | Deferred until after MVP validation |
| D-015 | Application state management | **Redux Toolkit** (with React Redux) for global and transient UI/workflow state; replaces the earlier Zustand proposal. SQLite remains the source of truth for persisted data. Approved 17 December 2026. |
| D-016 | Phase 1 development authorization | **Phase 1 development is explicitly authorized** (17 December 2026). This permits Phase 1 work only; it does not approve unresolved product or calculation decisions, which still require explicit decisions before the affected work is implemented. |
| D-017 | Application architecture and structure | **Approved 17 December 2026.** Approves the architecture direction and the matching documentation updates: the target repository structure, dependency boundaries, `App`-prefixed shared components, static design tokens with component-local styles and font scaling enabled, Expo Router with the native Stack header, and a separate `tests/` tree using Jest, `jest-expo`, and React Native Testing Library (`ARCHITECTURE.md` §5, ADR-007). Confirms the existing technology decisions: React Native + Expo, strict TypeScript, Expo Router, Redux Toolkit + React Redux, Expo SQLite as the persisted source of truth, Zod, React Hook Form, a pure TypeScript domain layer, offline-first MVP, and no backend, accounts, or cloud sync in the MVP. It does not resolve open decisions OD-01 to OD-09 and does not authorize Phase 2 or later work. |

## Calculation constraints

- Each feature weight is independently limited to 0–5000 basis points.
- Only enabled feature weights count toward the 8000-basis-point aggregate cap.
- Feature weights use 1-basis-point increments (0.01 percentage points).
- Room area is represented in thousandths of the selected area unit.
- Money is represented in integer currency minor units.
- Largest-remainder allocation uses exact integer arithmetic and deterministic stable-ID tie-breaking.
- Algorithm version 1 preserves the approved room scoring formula (`CALCULATION_RULES.md` §4: `RoomScoreUnits_i = A_i × (50000 + Σ enabled wBps_j × r_ij)`). Approval of the complete room scoring and occupant splitting model (`IMPLEMENTATION_PLAN.md` §2) is still pending.

## Still requiring explicit Phase 0 approval

This record does not claim that all product and technical specifications have been approved. The user should review and approve:
- The complete calculation model, including the feature list and per-feature default weights (the combined default of 6800 bps is approved, D-010).
- Currency and area input constraints. *(Approved 17 December 2026; see "Approved currency and area-unit behaviour" below.)*
- The database schema and local data lifecycle.
- The navigation and screen specifications.
- The architecture and dependency choices. *(Approved by D-017, 17 December 2026.)*
- The MVP scope and implementation roadmap.

## Open decisions (OD-01 to OD-09)

These decisions were identified during the Phase 1 documentation review. Each one must be decided by the user before the work that depends on them begins; those still marked **Open** are unresolved. The identifiers OD-01 to OD-09 are a separate series from the historical confirmed decisions D-001 to D-017.

| ID | Open decision | Blocks | Status |
|---|---|---|---|
| OD-01 | Rounding tie-break that stays stable when import or duplicate assigns new IDs | FR-104 | Open |
| OD-02 | Deterministic ID comparison used for tie-breaking | FR-104 | Open |
| OD-03 | Behaviour when an enabled feature has no rating for a room | FR-104; related FR-103 types and validation | **Resolved** 17 December 2026 (Option C; see below) |
| OD-04 | Source of the feature list used by a calculation, and handling of unknown feature keys | FR-104; related FR-103 types and validation | **Resolved** 17 December 2026 (Option A; see below) |
| OD-05 | Representation of calculation engine results (scores and shares beyond the safe integer range) | FR-104; related FR-103 types | **Resolved** 17 December 2026 (Option A; see below) |
| OD-06 | Room percentage display (exact or rounded basis, and precision) | FR-205 results display | Open |
| OD-07 | Location of Zod schemas | FR-103 | **Resolved** 17 December 2026 (Option B, boundary-owned schemas; see below) |
| OD-08 | Maximum rooms, occupants per room, and name lengths | FR-103; FR-304 import validation | **Resolved** 17 December 2026 (see below) |
| OD-09 | Location of currency formatting | FR-103 | **Resolved** 17 December 2026 (Option A, domain-owned formatting; see below) |

FR-104 must not start until OD-01 to OD-05 are resolved. OD-03, OD-04 and OD-05 are resolved; OD-01 and OD-02 remain open.

### Resolved open decisions

These decisions were approved by the user on 17 December 2026. They do not change calculation algorithm version 1 or its formula, and they preserve the existing calculation constraints above. They do not resolve any other open decision, and do not authorize Phase 2 or later work. FR-103's remaining dependency, the Phase 0 approval of currency and area-unit behaviour, was approved on 17 December 2026 (see "Approved currency and area-unit behaviour" below).

**OD-04 — Feature-list source (Option A)**
- Each calculation stores its own complete copy of the system-defined feature list.
- A new calculation copies the current system feature definitions, including default enabled flags and weights.
- Existing calculations use only their own stored feature list. Later changes to system defaults must not alter existing calculations.
- Unknown and duplicate feature keys are rejected, including during import.
- User-defined features remain out of MVP scope.

**OD-03 — Missing feature rating (Option C)**
- Every enabled feature must have an explicit rating for every room.
- Missing ratings for enabled features are validation errors.
- New rooms receive an explicit rating of 0 for every feature in the calculation.
- When a feature is enabled for an existing calculation, existing rooms receive an explicit rating of 0 for that feature.
- During import, a missing rating for a disabled feature is accepted and stored as 0.
- Unknown feature keys remain rejected.
- Disabled features do not contribute to calculations, regardless of stored rating.

**OD-05 — Calculation result shape (Option A)**
- Final allocated money amounts use JavaScript `number` values in integer minor units, bounded by the validated total rent.
- Room score units use `bigint`.
- Unrounded shares use exact fractions: `{ numerator: bigint; denominator: bigint }`.
- Do not convert intermediate BigInt values to Number during calculation.
- Convert BigInt values to decimal strings when serializing derived results for export.
- BigInt values must never enter Redux state or Redux actions.
- These are derived results, not persisted calculation inputs.

**OD-07 — Zod schema location (Option B, boundary-owned schemas)**
- Zod schemas live at the boundaries where data enters: form schemas in `src/features/<feature>/forms/`, import payload schemas in `src/sharing/`, and decoding of persisted rows in `src/db/`.
- `src/domain/` stays pure TypeScript and does not import Zod. ESLint enforces this.
- Business invariants are pure domain functions. Boundary schemas call them instead of re-implementing them.
- Data enters domain logic only after it has been converted into domain types. Domain types are plain TypeScript, not inferred from Zod schemas.
- FR-103 defines the pure domain validators; the Zod schemas are added with the Phase 2 form tasks and the Phase 3 persistence and import tasks.
- Zod is not yet a project dependency. It is installed, with approval, when the first boundary schema is implemented, and its compatibility with the Expo SDK and Hermes is checked then.
- If a schema is later needed by more than one boundary, its location is decided at that time.

**OD-08 — Room, occupant, and name limits**

These are product limits, not technical necessities.

Limits:
- At most 20 rooms per calculation.
- At most 8 occupants per room.
- Calculation name: required, 1–60 Unicode code points.
- Room name: required, 1–60 Unicode code points.
- Occupant name: optional, 0–60 Unicode code points. Empty occupant names are stored as `null`.

Name rules, applied in this order (the exact character sets are defined in "Approved FR-103 scope and name-validation rules" below):
1. Reject line breaks and control characters. Normalization and trimming must not silently remove invalid characters.
2. Normalize the remaining name to Unicode NFC.
3. Trim permitted leading and trailing whitespace.
4. Count Unicode code points, not UTF-16 code units, and enforce the applicable length limit.

Also:
- Preserve internal spaces.
- Allow duplicate room names and duplicate occupant names. IDs determine identity.
- Room names remain required. Do not generate default room names.
- Occupant names remain optional. Display labels such as "Person 1" may be generated for unnamed occupants.

Validation and persistence:
- Apply the limits consistently to new calculations, adding rooms, adding occupants, editing names, and importing calculations.
- Reject invalid imports. Never silently truncate names or discard excess rooms or occupants.
- Enforce these rules through pure domain validation and the appropriate boundary schemas (OD-07).
- Do not add SQLite maximum-length CHECK constraints. Keep the existing non-empty constraints.
- Older app versions may reject imports that exceed their supported limits.
- These limits are product validation rules and are not tied to `algorithmVersion`.
- An area maximum is outside OD-08; none is introduced.

Existing calculations when a future app version lowers a limit:
- Existing calculations remain viewable and exportable.
- Do not silently delete or truncate existing data.
- When editing an existing calculation, validate changed fields on save. An unrelated edit must not force users to fix an older field that exceeds a newly lowered limit. If a changed field exceeds the current limit, require correction before saving.
- Adding rooms is blocked when the calculation is already at or above the current room maximum.
- Adding occupants is blocked when the room is already at or above the current occupant maximum.
- Removing rooms and occupants is always allowed.
- Unrelated edits remain saveable.
- Editing an existing room or occupant does not require removing unrelated excess rooms or occupants.

**OD-09 — Currency formatting location (Option A, domain-owned formatting)**
- Currency formatting lives in `src/domain/money/`, alongside currency metadata and amount parsing.
- The formatter takes an integer amount in minor units, the currency metadata (ISO 4217 code and exponent), and an explicit locale. It does not read device state.
- Displayed amounts are labelled with the ISO 4217 currency code (for example, "PKR 60,000.00"), not a currency symbol.
- Amounts are formatted for the device locale. The locale is read outside `src/domain/` and passed in. MVP reads it from the JavaScript runtime's default `Intl` locale; adding a localization dependency requires separate approval. Device behaviour on Hermes must be verified.
- Minor units are converted to an exact decimal string with integer or string arithmetic, never by floating-point division by 10^exponent.
- The number of decimal places always comes from FairRent's currency exponent, not from the runtime's `Intl` currency data, which can differ (for example, Node's ICU data formats PKR with no decimal places).
- A tested fallback handles runtimes where `Intl` is unavailable or does not support the currency (CALCULATION_RULES §9).
- Features may call pure domain formatting functions. Shared `src/ui/` components cannot import `src/domain/`, so `AppMoneyText` receives an already formatted string and accessibility label.
- JSON export and import are unaffected: they carry integer minor units, not formatted text.

Not decided by OD-09:
- Which locale and format the readable text summary uses. This remains open.
- Display digits, the fallback formatter output, and currency input behaviour were decided by the currency and area-unit approval below.

### Approved currency and area-unit behaviour

Approved by the user on 17 December 2026: all recommendations Q1–Q17 in `PHASE0_CURRENCY_AREA_OPTIONS.md`, with ft² as the default area unit for the regions US, IN, PK and BD. This completes the Phase 0 item "Approve currency and area-unit behaviour". It does not change algorithm version 1, resolve OD-01, OD-02 or OD-06, or authorize Phase 2 or later work.

Currencies:
- Curated MVP list (ISO 4217 code, exponent): PKR 2, INR 2, USD 2, GBP 2, EUR 2, AED 2, SAR 2, CAD 2, AUD 2, BDT 2, KWD 3, BHD 3, OMR 3, JPY 0. Currency names come from FairRent's metadata.
- Each calculation has one currency chosen by the user. The Settings default only pre-fills new calculations.
- Until the user sets a default in Settings, the default currency comes from the region of the runtime's default locale when that region's currency is in the curated list; otherwise there is no preselection and the user must choose. A default set in Settings always wins. The last-used currency is not remembered as a default.
- Changing the currency after an amount is entered keeps the entered decimal value and relabels it (no conversion); minor units are recalculated for the new exponent. A value with too many decimal places for the new currency must be corrected. On a saved calculation, the currency is then a changed field and is validated on Save.
- A saved calculation's stored currency code and exponent stay authoritative for viewing, export and unrelated edits, even if a later app version changes that currency's metadata or removes it from the list. Current metadata applies to new calculations, currency changes and imports; imports with an unknown code or a mismatched exponent are rejected.

Monetary input:
- At most 12 digits before the decimal separator, for every currency. Every entered digit counts, including leading zeros: "000000000001" is accepted and "0000999999999999" is rejected. This is a product rule that keeps every amount within the safe-integer range; it is not a realistic rent cap. Stored and imported integers are checked separately by value (below 10^(12 + exponent) minor units).
- The decimal separator may be a point or a comma; at most one separator is allowed, and it is always the decimal separator. Grouping separators (comma or point used as a group, spaces, apostrophes, U+00A0, U+202F, U+066C) are rejected.
- Digits 0–9 are accepted, and Arabic-Indic (U+0660–U+0669), Extended Arabic-Indic (U+06F0–U+06F9), Devanagari (U+0966–U+096F) and Bengali (U+09E6–U+09EF) digits are converted to 0–9. The Arabic decimal separator U+066B is accepted as a decimal separator.
- Leading and trailing whitespace is trimmed; internal whitespace is rejected. Whitespace means this explicit set of 25 code points, the ones ECMAScript `String.prototype.trim()` removes: U+0009–U+000D, U+0020, U+00A0, U+1680, U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000 and U+FEFF. This set applies to amount and area input only; names follow the name-validation rules. Empty input, signs, exponent notation, currency symbols or codes, and letters are rejected. Leading zeros are accepted. A leading or trailing separator (".5", "5.") is accepted when the exponent is at least 1; any separator is rejected when the exponent is 0. More fraction digits than the exponent are rejected, never rounded. Zero is rejected for rent.
- The interpreted value is shown while the user types.
- Parsing is a pure domain function that returns integer minor units, using string arithmetic only.

Area units:
- Supported units: m² and ft².
- Until the user sets a default in Settings, the default area unit is ft² for the regions US, IN, PK and BD, and m² for every other region or when no region is available. A default set in Settings always wins.
- Area input uses the same separator, grouping and digit rules as money, with at most three decimal places and at most 12 digits before the decimal separator. Values must be positive. The 12-digit bound restates the existing safe-integer limit; it is not a realistic area maximum.
- Areas are stored and calculated in the unit the user entered; no conversion happens at storage or calculation boundaries. Changing a calculation's area unit relabels the existing values without converting them, after a confirmation when any room has an area. Relabelling leaves every allocation unchanged.
- Area display is domain-owned in `src/domain/area/`: device-locale grouping, digits 0–9, trailing fraction zeros removed (for example "120 ft²"), and the unit shown as "m²" or "ft²" with the accessibility label "square metres" or "square feet". When locale formatting is unavailable (no `Intl`, or the locale is rejected), the number is formatted with "," as the grouping separator, "." as the decimal separator and digits 0–9, for example "1,234,567.5 m²".

Monetary display (OD-09 follow-ups):
- Displayed amounts always use digits 0–9 (`numberingSystem: 'latn'`), with the device locale's grouping and decimal separator.
- The fallback formatter outputs the ISO code, a regular space, the integer part grouped in threes with ",", then "." and exactly `exponent` fraction digits (none when the exponent is 0), independent of locale. Examples: "JPY 1,235", "USD 1,234.50", "KWD 0.005".
- Zero is formatted normally (for example "USD 0.00"). Negative amounts never occur in the domain; the formatter rejects them with a domain error.
- Whether Hermes formats exact decimal-string input correctly must be verified; if it does not, the formatter formats the integer and fraction parts separately or uses the fallback.

Still open: the locale and format of the readable text summary, and the app's UI language.

### Approved FR-103 scope and name-validation rules

Approved by the user on 17 December 2026. These decisions define the scope of FR-103 and the exact character rules for OD-08 name validation. FR-103 implementation was separately authorized and has been completed and formally accepted. These decisions do not change algorithm version 1 or approve the default feature list, the database schema, or the screen specifications.

Five clarifications were approved after the FR-103 implementation audit (17 December 2026) and are recorded where the rules live:
- the 12-digit input limit counts every entered digit, including leading zeros ("Monetary input" above);
- amount and area input trim the explicit 25-code-point whitespace set ("Monetary input" above);
- area formatting falls back to "," grouping and "." decimals when locale formatting is unavailable ("Area units" above);
- version-1 feature lists contain exactly the six system keys ("Feature keys" below);
- stored names must already be canonical, while input validation normalizes them ("Additional rules" below).

Feature keys:
- The six system feature keys `attached_bathroom`, `balcony`, `natural_light`, `air_conditioning`, `privacy` and `wardrobe` are approved as stable identifiers only. Their labels, per-feature default weights and default enabled states remain unapproved (`IMPLEMENTATION_PLAN.md` §2, "Approve default feature list and weights"). The approved combined default of 6800 bps (D-010) is unchanged.
- FR-103 validates four separate rules: every key in a calculation's feature list is one of the six system keys; a calculation's feature list contains no duplicate keys; a calculation's feature list contains all six system keys (OD-04's complete copy), so a version-1 feature list contains exactly the six keys, in any order; and every room rating key exists in that calculation's stored feature list (OD-04). Checking rating keys against a calculation's own list does not replace the system-key check. The completeness rule applies to algorithm version 1; behaviour for future feature lists is not decided.

Scope:
- Region-derived default currency and area unit are excluded from FR-103. They are computed outside `src/domain/` (ARCHITECTURE §6). No plan task owns them yet, and the list of euro-area regions that map to EUR is not yet defined.
- FR-103 owns the reusable pure domain validators for feature weights and area values. FR-104 and FR-204 call them rather than re-implementing their rules.
- FR-103 creates 16 files: in `src/domain/`, `errors.ts`, `limits.ts`, `calculation/types.ts`, `calculation/allocationTypes.ts`, `numeric/parseDecimalInput.ts`, `money/currencies.ts`, `money/parseAmount.ts`, `money/formatMoney.ts`, `area/areaUnits.ts`, `area/parseArea.ts`, `area/formatArea.ts`, `names/validateName.ts`, `validation/features.ts`, `validation/occupants.ts` and `validation/calculation.ts`; and the test-data builder `tests/factories/calculation.ts`. Tests mirror these paths under `tests/domain/`. No separate `result.ts`.
- The occupant share in `OccupantAllocation` is an exact fraction `{ numerator: bigint; denominator: bigint }` (OD-05).
- The domain `Calculation` type includes its ID, name and ISO 8601 timestamps; it does not include `occupant_split_mode_default`, which is a UI default.
- The money formatter throws a domain error for a negative amount; parsers and validators return results with validation issues.
- Hermes device checks of `Intl` decimal-string formatting and `String.prototype.normalize('NFC')` are deferred to the first Phase 2 screen that uses them. Jest tests run on Node. No temporary test screen is created.

Name validation (calculation, room and occupant names), applied in this order:
1. Reject, with a validation error and without removing anything: control characters U+0000–U+001F and U+007F–U+009F (Unicode category Cc); U+2028 and U+2029 (categories Zl and Zp); unpaired UTF-16 surrogates; the embedding and override characters U+202A–U+202E; the isolate characters U+2066–U+2069; and the deprecated format characters U+206A–U+206F.
2. Normalize to Unicode NFC.
3. Trim leading and trailing characters from this explicit set of 18 code points: U+0020, U+00A0, U+1680, U+2000–U+200A, U+202F, U+205F, U+3000 (the Unicode 17.0 space separators) and U+FEFF. Do not rely on the engine's `String.prototype.trim()`. After step 1, this set equals what `trim()` removes in Node 24.
4. Treat the name as blank if it is empty or every code point is in the BLANK set: the Unicode 17.0 Default_Ignorable_Code_Point ranges `00AD, 034F, 061C, 115F..1160, 17B4..17B5, 180B..180F, 200B..200F, 202A..202E, 2060..206F, 3164, FE00..FE0F, FEFF, FFA0, FFF0..FFF8, 1BCA0..1BCA3, 1D173..1D17A, E0000..E0FFF`; the 17 space separators listed in step 3; and U+2800 BRAILLE PATTERN BLANK. A blank calculation or room name fails with the same `required` error code as an empty name. A blank occupant name is stored as `null`.
5. Count Unicode code points, including joiners and marks, and reject more than 60.

Additional rules:
- U+061C, U+200C, U+200D, U+200E and U+200F are explicitly allowed. Other format characters (category Cf) are not rejected, so Arabic, Persian, Urdu, Indic and emoji sequences are preserved. Most format characters are invisible and are in the BLANK set, so a name made only of them is blank.
- The character sets are fixed tables in `src/domain/names/validateName.ts`. The implementation does not use regular-expression Unicode property escapes or `String.prototype.isWellFormed`, so Node and Hermes behave the same.
- Updating the tables to a later Unicode version is a deliberate product-rule change. It is not tied to `algorithmVersion`.
- Input validation normalizes: it returns the canonical name (NFC-normalized and trimmed), or `null` for a blank occupant name. Stored names in domain data must already be canonical: a required name must be canonical and non-blank, and an occupant name must be canonical or `null`. Whole-calculation validation rejects a non-canonical stored name with the issue code `not_normalized` and never normalizes stored data silently.
- Accepted limitations: a name made only of combining marks counts as visible; private-use and unassigned characters count as visible; characters that a font renders as blank, or that the device cannot display, cannot be detected.

Required name-validation tests (in addition to the general FR-103 tests):
- Each of the 25 code points that `String.prototype.trim()` removes in Node 24, at the start and end of a name: U+0009–U+000D, U+2028 and U+2029 are rejected in step 1; the 18 code points of the step 3 set are trimmed.
- U+0085 is rejected in step 1, although `trim()` does not remove it.
- After step 1, the explicit step 3 set removes exactly what Node's `trim()` removes.
- Internal spaces are preserved.
- Each rejected character, and each explicitly allowed character inside an otherwise visible name.
- The first and last code point of every BLANK range, and the code point just outside each range.
- The BLANK table equals the pinned Unicode 17.0 list above.
- Names made only of U+180E, U+200B or U+2060 are blank; U+FEFF is trimmed at the ends and counts as blank inside a name.
- Approved examples: emoji ZWJ sequences, emoji tag sequences, Persian with ZWNJ, Arabic with RLM, and `e` + U+0301 (one code point after NFC) are valid. Names made only of whitespace, ZWNJ, ZWJ, RLM, U+FE0F, U+3164, U+200B with U+00A0, or U+2800 are blank. A lone combining mark and a private-use character are accepted. A lone surrogate, a line break, U+202E and an isolate pair are rejected.

## Phase gate

Phase 1 was explicitly authorized on 17 December 2026 (D-016). That authorization does not approve the items listed under "Still requiring explicit Phase 0 approval" or any other unresolved product or calculation decision; resolve the relevant decision before implementing work that depends on it. The architecture approval (D-017) does not resolve OD-01 to OD-09. Phase 2 and later phases still require their own explicit authorization.
