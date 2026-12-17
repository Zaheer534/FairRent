# FairRent — Screen Specifications

**Visual direction:** Minimal, light, white/neutral surfaces with green accent  
**Platforms:** iOS and Android  
**Navigation:** Expo Router

## 1. Design principles

- Calm, practical, trustworthy utility rather than a finance dashboard.
- Use white or near-white backgrounds, neutral text, subtle borders, and one restrained green accent.
- Use clear typography and generous spacing.
- Avoid excessive gradients, glass effects, decorative charts, and dense tables.
- Make monetary values visually prominent and label currency explicitly.
- Use the same design tokens on both platforms while respecting platform navigation and modal conventions.
- Every form must have visible labels; placeholders are not labels.
- Support screen readers, font scaling, and keyboard-safe layouts.

## 2. Navigation map

```text
App
├── Home
│   └── New calculation
│       ├── Rent details
│       ├── Rooms
│       │   └── Room details
│       ├── Feature weights
│       └── Results
│           └── Save
├── History
│   └── Calculation details
│       ├── Edit
│       ├── Duplicate
│       ├── Export summary
│       └── Export JSON
├── Import
└── Settings
    ├── Default currency
    ├── Default area unit
    └── About / Privacy
```

## 3. Screen requirements

### 3.1 Home
**Purpose:** Start a calculation and return to recent work.

Elements:
- FairRent title and concise explanatory subtitle.
- Primary “New calculation” action.
- Recent calculations list with name, date, currency, and total rent.
- Empty state with a clear first-use action.
- Secondary link to History.

Actions:
- Start new calculation.
- Open recent calculation.
- Navigate to history/settings.

States:
- First launch with no history.
- Existing history.
- Database load failure with retry.

### 3.2 Rent details
**Purpose:** Capture calculation-level inputs.

Fields:
- Calculation name.
- Total rent amount. Shows the interpreted amount while the user types (for example "= KWD 1.234").
- Currency picker: the 14 supported currencies, labelled by ISO code and name. Pre-filled from the Settings default; until one is set, from the device region when its currency is supported, otherwise empty so the user must choose.
- Area unit picker: square feet or square metres. Pre-filled from the Settings default; until one is set, square feet for the regions US, IN, PK and BD, otherwise square metres.

Validation:
- Name required: 1–60 characters after trimming, following the name rules in §6.
- Total rent positive and valid for currency precision, following the amount input rules in §6.
- Currency supported.
- Area unit selected.

Changes:
- Changing the currency keeps the entered amount and relabels it. If the amount has too many decimal places for the new currency, show an inline error until it is corrected.
- Changing the area unit when any room has an area asks for confirmation and explains that the values are relabelled, not converted.

Actions:
- Continue to room setup.
- Cancel/discard draft with confirmation if data has been entered.

### 3.3 Rooms
**Purpose:** Create and manage the rooms in the property.

Elements:
- List of room cards with name, area, area unit, and occupant count.
- Add room action. At 20 rooms the action is unavailable, and the screen shows the reason (a calculation can have at most 20 rooms).
- Edit, reorder, and remove controls.
- Progress indicator if part of a multi-step wizard.

Validation:
- At least one room and at most 20 rooms before proceeding.
- Every room has a positive area and at least one occupant before calculation.

Removal:
- Confirm destructive removal if room contains occupants or ratings.

### 3.4 Room details
**Purpose:** Capture room area, features, and occupants.

Fields:
- Room name: required, 1–60 characters, following the name rules in §6. Room names are not generated automatically.
- Room area: positive, at most three decimal places, following the amount input rules in §6; the calculation's area unit is shown with the field.
- Feature rating controls (0–5) with labels and short explanations.
- Occupant list.
- Add/remove occupant. At 8 occupants the add action is unavailable, and the screen shows the reason (a room can have at most 8 occupants).
- Occupant names optional: 0–60 characters, following the name rules in §6. Unnamed occupants are shown with generated labels such as “Person 1”.

Occupant allocation:
- Equal split toggle/choice.
- Custom split editor showing each occupant percentage and live total.
- Custom percentages must be positive and sum to exactly 100.00% (10,000 bps).
- Show the running total and remaining percentage.
- Do not silently normalise an invalid total.

### 3.5 Feature weights
**Purpose:** Set the importance of each enabled feature.

Elements:
- Feature name and explanation.
- Enabled switch.
- Weight control with numeric percentage.
- Total enabled weight indicator, shown as a percentage with an 80.00% maximum.
- Short explanation of how weights affect room scores.
- Restore defaults action.

Rules:
- Each individual weight is 0.00%–50.00%, adjustable in 0.01 percentage-point increments.
- The sum of enabled feature weights cannot exceed 80.00% (8000 bps).
- Show the current enabled total, remaining capacity, and immediate validation feedback.
- The default enabled weights total 68.00%.
- The screen should not imply these weights are objective market valuations.

### 3.6 Results
**Purpose:** Explain the allocation and support save/export.

Summary:
- Total rent and currency.
- Number of rooms and occupants.
- Room allocation list sorted by user room order, not by price unless user chooses.

Per-room card:
- Room name.
- Area and feature premium summary.
- Score and percentage of total rent.
- Allocated rent amount.
- Occupant breakdown with each person's amount and split mode.

Actions:
- Save calculation.
- Edit inputs.
- Export readable summary.
- Export JSON file.

Explanation:
- Show the formula in plain language or an expandable “How this was calculated” section.
- Show that room allocation is calculated first and then divided among occupants.
- Explain rounding so totals reconcile.

### 3.7 History
**Purpose:** Browse locally saved calculations.

Elements:
- Newest-first list.
- Calculation name, date, total, currency, room count.
- Empty state with New calculation action.
- Optional search can be deferred.

Actions:
- Open details.
- Duplicate.
- Delete with confirmation.
- Export.

### 3.8 Calculation details
**Purpose:** Reopen a saved calculation and inspect its result.

Elements:
- Same result breakdown as Results.
- Saved date and algorithm version (can be in details/about section).
- Edit, duplicate, export, delete actions.

Editing:
- Open a separate working draft; never mutate the saved record while the user edits.
- Discarding the draft leaves the saved record unchanged.
- Only an explicit Save action validates and writes the draft transactionally.
- Preserve the original record if validation or persistence fails.

### 3.9 Import
**Purpose:** Import a FairRent JSON export.

Elements:
- Select file action.
- Explain accepted FairRent JSON format.
- Show imported calculation preview before saving.
- Show validation errors in plain language.

Rules:
- Accept only documented FairRent JSON and explicitly supported schema versions; initial maximum file size is 1 MB.
- Validate algorithm version, feature weights, room/occupant data, and custom shares before saving.
- Reject files that exceed the room, occupant, or name limits (§6); never truncate names or drop rooms or occupants.
- Generate new local IDs for the imported calculation and its children.
- Never overwrite an existing calculation; import always creates a separate copy.
- Preserve the imported algorithm version.

### 3.10 Settings
**Purpose:** Configure app defaults and show product information.

MVP settings:
- Default currency for new calculations. Until the user chooses one, the region-derived default (or none) applies and is not stored.
- Default area unit. Until the user chooses one, the region-derived default applies and is not stored.
- About FairRent.
- Privacy statement: calculations stay on this device unless the user explicitly exports them.
- App version.

## 4. Shared components

Naming, placement, and import rules follow `ARCHITECTURE.md` §5.4.

### 4.1 Shared UI components (`src/ui/components/`, `App` prefix)

- `AppText`: text with typography variants; font scaling stays enabled.
- `AppScreen`: safe-area, keyboard-inset, and screen layout wrapper.
- `AppButton`: primary and secondary variants, with loading and disabled states and protection against duplicate taps.
- `AppTextInput`: text field with a visible label, optional hint, and inline field error.
- `AppCard` (when first needed): surface container for card layouts such as room and result cards.
- `AppEmptyState` (when first needed): empty state with an optional primary action.
- `AppErrorView` (when first needed): error state with an actionable message and optional retry.
- `AppLoader` (when first needed): loading indicator for database and file operations.
- `AppCurrencyInput` (later): currency-aware amount field.
- `AppMoneyText` (later): currency-aware amount display. It receives an already formatted string (ISO 4217 code, device locale) and an accessibility label from the screen; formatting itself is domain-owned (OD-09).

`AppText`, `AppScreen`, `AppButton`, and `AppTextInput` are the mandatory FR-102 components.

Screen titles and back/action controls use the native Expo Router Stack header initially; there is no shared header component for now.

Icon-only buttons, select fields (currency and area-unit pickers), inline error messages, and destructive-action confirmations remain required (§3, §6, and `ARCHITECTURE.md` §11). Their implementation, including any component names, is decided when the relevant feature is designed. No confirmation mechanism has been chosen yet.

### 4.2 Feature-specific components (`src/features/<feature>/components/`, no prefix)

- `RoomCard`, `OccupantRow`, `FeatureRatingControl`.
- `WeightStepper`: accessible weight control with a numeric value (a stepper; an accessible slider remains acceptable).
- `CalculationBreakdown`.

Components should be accessible and reusable, but avoid a generic component framework larger than the product requires.

## 5. Visual tokens

Initial direction (exact values to be tuned during implementation):
- Background: warm off-white / very light neutral.
- Surface: white.
- Primary text: deep charcoal.
- Secondary text: muted neutral.
- Accent: restrained emerald/green.
- Border: light neutral.
- Error: accessible red.
- Success: accessible green.

Use spacing, typography, radii, and elevation tokens rather than scattered literal values. Avoid relying on colour alone to communicate status.

## 6. Interaction and validation requirements

- Disable progression when required inputs are invalid; show the reason.
- When an add action is unavailable because a limit has been reached (20 rooms per calculation, 8 occupants per room), show the reason.
- If a later app version lowers a limit, an existing calculation at or above the new maximum stays viewable and exportable, and its data is never silently deleted or truncated. Add actions are unavailable (with the reason shown), removing rooms and occupants stays available, and unrelated edits can still be saved without removing excess rooms or occupants. Changed fields must still satisfy the applicable current validation rules (OD-08).
- Name rules for calculation, room, and occupant names (OD-08), in this order: reject line breaks and control characters with an inline error, never silently removing them; normalize the name to Unicode NFC; trim permitted leading and trailing whitespace; then count Unicode code points, at most 60. Internal spaces are preserved; duplicate room and occupant names are allowed.
- Amount input rules for rent and room area: a point or a comma is accepted as the single decimal separator; thousands separators are rejected with the message "Enter the amount without thousands separators"; Arabic-Indic, Extended Arabic-Indic, Devanagari and Bengali digits are accepted and shown as 0–9; at most 12 digits before the decimal separator; excess decimal places are rejected with a message naming the allowed number, never rounded. Full rules: `PHASE0_DECISIONS.md`, "Approved currency and area-unit behaviour".
- Displayed amounts and areas always use digits 0–9. Amounts carry the ISO currency code; areas carry "m²" or "ft²" with the accessibility label "square metres" or "square feet".
- Preserve entered draft values when moving between steps.
- Keyboard must not cover active fields or primary actions.
- Confirm destructive actions.
- Show loading state for database and file operations.
- Prevent duplicate taps during save/export.
- Provide success/error feedback after the operation completes.
- Support back navigation without unexpectedly discarding the draft.

## 7. Platform QA notes

Test on:
- Small and large iPhone screens.
- Current supported iOS versions selected at release planning.
- Small and large Android phones.
- Android gesture and three-button navigation.
- Different font scaling settings.
- Light mode.
- Keyboard open on amount, room area, and custom percentage fields.
- Native share sheet and document import on both platforms.
