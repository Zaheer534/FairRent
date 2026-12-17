# FairRent — Product Requirements Document (PRD)

**Status:** Phase 0 draft for approval  
**Product:** FairRent  
**Platforms:** iOS and Android  
**Project path:** `D:\zaheerData\FairRent`\
**Product type:** Offline-first mobile utility  
**Version:** 1.0

## 1. Product overview

FairRent helps people sharing a rental property allocate the total rent across rooms and occupants in a transparent, explainable way. The allocation considers room area and user-rated room features such as attached bathrooms, balconies, sunlight, air conditioning, and privacy.

FairRent calculates the rent for each room first. It then divides that room's allocation among its occupants according to an equal or custom split. This distinction is central to the product: room value and occupant-level payment are separate decisions.

The first release is a native-feeling cross-platform mobile app built with React Native, Expo, and TypeScript. It works without an account or internet connection. Calculations are stored locally on the device. Users can export a human-readable summary or a versioned JSON file through the platform share sheet.

## 2. Problem statement

Flatmates often divide rent equally even when rooms differ substantially in size, privacy, facilities, or quality. Informal negotiations can be subjective and difficult to explain. FairRent provides a consistent calculation method, exposes the assumptions and weights, and gives housemates a breakdown they can discuss.

## 3. Product goals

1. Make a complete room-based rent allocation possible in a few minutes.
2. Make the calculation understandable rather than presenting an unexplained number.
3. Support multiple occupants per room and both equal and custom occupant splits.
4. Work offline and avoid mandatory registration.
5. Make it easy to save and export calculations.
6. Keep the calculation engine independent of the UI and storage implementation.
7. Establish a maintainable foundation for later collaboration and cloud backup.

## 4. Non-goals for MVP

- Web application or web dashboard.
- User accounts, authentication, cloud sync, or remote database.
- Real-time collaboration, voting, comments, or invitations.
- Automatic currency conversion or live exchange rates.
- Rental-market valuation or recommendations about what a room should cost.
- Lease management, payment collection, invoicing, or expense tracking.
- Geolocation, advertising SDKs, or analytics requiring personal data.
- Automatic floor-plan measurement or image recognition.

## 5. Target users and primary use cases

### Primary users
- People sharing an apartment or house.
- Flatmates negotiating a fair rent allocation.
- A tenant or property manager preparing a transparent proposal for housemates.

### Core use cases
- Create a calculation for a property.
- Enter the total rent and currency.
- Add rooms, areas, features, and occupants.
- Adjust the importance of features.
- Inspect room-level and occupant-level allocations.
- Save and revisit the calculation.
- Export a summary or JSON backup to share with others.

## 6. MVP scope and requirements

### P0 — required for first release

**Calculation setup**
- User can name a calculation. The name is required (1–60 characters).
- User can enter a positive total rent.
- User can choose a supported currency.
- User can choose an area unit for the calculation (square metres or square feet).
- A calculation must contain at least one room and at most 20 rooms.

**Rooms**
- User can add, edit, reorder, and remove rooms.
- Each room has a required name (1–60 characters) and a positive area. Room names are not generated automatically.
- Every enabled feature must have an explicit integer rating from 0 through 5 for every room; a rating of 0 means absent or not applicable. Disabled features do not contribute to the calculation.
- Feature ratings use a documented 0–5 scale.
- A room can contain one to eight occupants.

**Occupants**
- User can add, rename, and remove occupants.
- Occupant names are optional (at most 60 characters); labels such as “Person 1” are generated when omitted.
- Each room supports equal or custom occupant allocation.
- Custom shares must be positive integer basis-point values and total exactly 10,000 bps (100.00%).

**Names and limits**
- Calculation, room, and occupant names that contain line breaks or control characters are rejected, never silently cleaned. Valid names are then normalized to Unicode NFC and trimmed, and their length is counted in Unicode code points. Internal spaces are preserved.
- Duplicate room names and duplicate occupant names are allowed.
- The room, occupant, and name limits apply when creating and editing calculations and when importing them. Invalid imports are rejected, never truncated. See `PHASE0_DECISIONS.md` (OD-08) for the full rules.
- If a later app version lowers a limit, existing calculations remain viewable and exportable, and their data is never silently deleted or truncated. Unrelated edits remain saveable, and editing an existing room or occupant does not require removing unrelated excess rooms or occupants. Changed fields must still satisfy the applicable current validation rules. Removing rooms and occupants is always allowed; adding rooms or occupants is blocked when the calculation or room is at or above the corresponding current maximum.

**Feature weights**
- User can enable or disable supported features.
- User can adjust each feature's importance.
- Each individual feature weight is bounded from 0.00% to 50.00%.
- The combined weight of all enabled features must not exceed 80.00% (8000 basis points).
- The default enabled feature weights total 68.00%.
- The app explains that weights are preferences for allocating this particular rent, not market prices.

**Results**
- Show each room's score, share of total rent, and allocated amount.
- Show each occupant's amount.
- Explain the contribution of room area and enabled features.
- The sum of rounded room allocations must equal the total rent.
- The sum of rounded occupant allocations within each room must equal that room's allocation.

**History and persistence**
- Save calculations locally.
- List saved calculations, newest first.
- Open, edit, duplicate, and delete saved calculations.
- Persist data across app restarts.
- Handle database schema upgrades with migrations.

**Export**
- Share a readable plain-text summary.
- Export a versioned JSON file that can be imported by FairRent.
- Use the native iOS/Android share sheet.
- Validate imported files and show a useful error for unsupported or malformed files.
- Export must not upload data to a FairRent server.

**General**
- Support light appearance with a minimal white/neutral/green visual system.
- Respect platform safe areas, text scaling, and accessibility labels.
- Provide empty, loading, validation, and error states.
- Work offline after installation.

### P1 — desirable, may be deferred
- Calculation templates.
- Optional notes per room and calculation.
- User-defined feature labels.
- Export to PDF.
- Dark appearance.
- App-level biometric lock.

### Explicitly deferred to post-MVP (Phase 6)
- Accounts and cloud backup.
- Collaborative editing and voting.
- Invitation links and shared live calculations.
- Subscription/paywall and premium tiers.
- Web application.

## 7. Supported currencies

MVP ships with this curated currency list (ISO 4217 code and minor-unit exponent): PKR 2, INR 2, USD 2, GBP 2, EUR 2, AED 2, SAR 2, CAD 2, AUD 2, BDT 2, KWD 3, BHD 3, OMR 3, and JPY 0. The currency module should be data-driven so additional ISO 4217 currencies can be added without changing the calculation engine.

No exchange-rate conversion is performed. Each calculation has exactly one currency, chosen by the user; the default currency only pre-fills new calculations. Until the user sets a default in Settings, it comes from the device region when that region's currency is supported; otherwise the user chooses. Changing the currency of a calculation keeps the entered amount and relabels it. Store amounts as integer minor units using the currency's configured exponent (for example, two decimal places for PKR and USD, three for KWD, zero for JPY). Formatting must use locale-aware currency formatting where supported. Amounts are formatted for the device locale with digits 0–9 and labelled with the ISO 4217 currency code (for example, “PKR 60,000.00”) rather than a currency symbol (OD-09).

Amounts accept a point or a comma as the decimal separator, no thousands separators, and at most 12 digits before the decimal separator. The interpreted amount is shown while the user types.

Area units are square metres and square feet, one unit per calculation. Until the user sets a default in Settings, the default unit is square feet in the United States, India, Pakistan, and Bangladesh, and square metres elsewhere. Areas accept at most three decimal places. Changing a calculation's area unit relabels the entered values without converting them, which leaves every allocation unchanged.

The full rules are recorded in `PHASE0_DECISIONS.md` (“Approved currency and area-unit behaviour”).

## 8. Calculation policy summary

The engine calculates a score for each room from:
- Room area.
- Enabled feature ratings.
- Configured feature premium weights.

Approved constraints: each feature weight is at most 50.00%, and the sum of enabled feature weights is at most 80.00%. The initial defaults total 68.00%. Therefore, the maximum feature multiplier in the room score is 1.80×.

Room scores are converted into proportional room rent. Each room allocation is then split among its occupants equally or using custom percentages. See `CALCULATION_RULES.md` for normative formulas, constraints, rounding, and worked examples.

Default feature weights are provisional product defaults and must be reviewed through usability testing. Users can adjust them. FairRent does not claim that these defaults represent objective market value.

## 9. Success metrics

Initial product metrics should be privacy-conscious and may be measured through opt-in feedback rather than mandatory analytics:
- A new user can complete a calculation without assistance.
- A typical calculation can be completed in under five minutes.
- Users can explain why one room costs more than another.
- No calculation produces a total allocation different from the entered total after rounding.
- No data loss in normal app restarts or supported database migrations.
- Exported JSON can be imported without changing the calculation inputs or results.

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Users disagree with the scoring model | Make weights and ratings visible and adjustable; label defaults as suggestions |
| Users misunderstand area units | Select one unit per calculation and display it on every room form |
| Rounding causes totals not to match | Use integer minor units and largest-remainder allocation |
| Feature weights make results extreme | Bound weights, show preview, and document the formula |
| Imported file is malformed or unsafe | Validate schema, size, version, and all numeric bounds |
| Future formula changes alter old results | Persist calculation algorithm version and inputs |
| Local data is lost with device/app removal | Clearly explain local-only storage; offer JSON export |

## 11. MVP acceptance criteria

The MVP is ready for release when:
1. A user can create and save a calculation with multiple rooms.
2. Rooms can have multiple occupants.
3. Equal and custom occupant splits work and validate correctly.
4. Feature ratings and weights affect room scores according to the published formula.
5. Room and occupant allocations sum exactly to the original rent in minor units.
6. Results provide a comprehensible breakdown.
7. Saved calculations survive app restarts.
8. Users can edit, duplicate, delete, and export calculations.
9. Valid JSON exports can be imported; invalid files fail safely.
10. Core domain logic has automated unit tests.
11. iOS and Android release candidates pass the device QA checklist.
12. Privacy policy and store listing accurately describe local-only data handling.

## 12. Product decisions

| Decision | Agreed direction |
|---|---|
| Platforms | iOS and Android |
| Framework | React Native + Expo + TypeScript |
| Project path | `D:\zaheerData\FairRent` |
| Visual direction | Minimal, light, white/neutral with green accent |
| Occupancy | Multiple occupants per room |
| Occupant allocation | Equal or custom split |
| MVP storage | Local SQLite |
| Accounts/backend | None in MVP |
| MVP sharing | Export summary and versioned JSON file |
| Currency | Multiple currencies; no FX conversion |
| Collaboration | Future phase |
| Maximum individual feature weight | 50.00% |
| Maximum combined enabled feature weight | 80.00% (approved) |
| Default combined feature weight | 68.00% |
