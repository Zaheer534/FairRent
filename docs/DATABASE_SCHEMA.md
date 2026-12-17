# FairRent — Database Schema

**Database:** SQLite via Expo SQLite  
**Status:** Phase 0 revised proposal  
**Initial schema version:** `1` (`PRAGMA user_version = 1`)

## 1. Design principles

- Local database is the source of truth for saved calculations.
- Store money as integer minor units.
- Store room area as integer thousandths of the selected area unit (`area_milliunits`).
- Store feature weights and custom occupant shares as integer basis points.
- Keep calculation, room, feature, and occupant records relational.
- Use stable text IDs (UUIDs).
- Enable foreign keys on every database connection.
- Use transactions for multi-table writes and imports.
- Persist algorithm version and all inputs needed to reproduce a result.
- Store timestamps as ISO 8601 UTC strings.
- Occupant names are optional display labels; do not collect unnecessary personal information.

## 2. Tables

### `calculations`

| Column | Type | Constraints / meaning |
|---|---|---|
| `id` | TEXT | Primary key |
| `name` | TEXT | Required, non-empty; 1–60 Unicode code points after NFC normalization and trimming (OD-08) |
| `total_rent_minor` | INTEGER | Required, > 0 |
| `currency_code` | TEXT | Required ISO 4217 code |
| `currency_exponent` | INTEGER | Required, 0–3; validated against current currency metadata when a calculation is created, its currency changes, or it is imported. A saved calculation's stored code and exponent stay authoritative if later metadata changes |
| `area_unit` | TEXT | `m2` or `ft2` |
| `occupant_split_mode_default` | TEXT | `equal` or `custom`; UI default only, each room may override |
| `algorithm_version` | INTEGER | Required, >= 1 |
| `created_at` | TEXT | ISO 8601 UTC |
| `updated_at` | TEXT | ISO 8601 UTC |

### `rooms`

| Column | Type | Constraints / meaning |
|---|---|---|
| `id` | TEXT | Primary key |
| `calculation_id` | TEXT | FK to calculations, cascade delete |
| `name` | TEXT | Required, non-empty; 1–60 Unicode code points after NFC normalization and trimming (OD-08) |
| `area_milliunits` | INTEGER | Required, > 0; thousandths of the calculation's area unit |
| `sort_order` | INTEGER | Required, >= 0 |
| `split_mode` | TEXT | `equal` or `custom` |
| `created_at` | TEXT | ISO 8601 UTC |
| `updated_at` | TEXT | ISO 8601 UTC |

### `feature_definitions`

| Column | Type | Constraints / meaning |
|---|---|---|
| `key` | TEXT | Primary key, stable identifier |
| `label` | TEXT | Display label |
| `description` | TEXT | Explanation |
| `default_weight_bps` | INTEGER | 0 through 5000 |
| `default_enabled` | INTEGER | 0 or 1 |
| `is_system` | INTEGER | 0 or 1 |
| `sort_order` | INTEGER | Display order |

Seed the MVP feature list from `CALCULATION_RULES.md`. Feature definitions are app-managed metadata. User-defined features are outside MVP scope.

Each calculation stores its own complete copy of the system-defined feature list in `calculation_features` (OD-04). A new calculation copies the current system feature definitions, including default enabled flags and weights. Existing calculations use only their own stored feature list; later changes to system defaults must not alter them.

### `calculation_features`

| Column | Type | Constraints / meaning |
|---|---|---|
| `calculation_id` | TEXT | FK to calculations, cascade delete |
| `feature_key` | TEXT | FK to feature_definitions |
| `enabled` | INTEGER | 0 or 1 |
| `premium_weight_bps` | INTEGER | 0 through 5000 |
| `PRIMARY KEY` | — | (`calculation_id`, `feature_key`) |

The aggregate constraint `SUM(premium_weight_bps WHERE enabled = 1) <= 8000` is validated by the domain/application layer before every calculation and transactional write. SQLite row-level CHECK constraints cannot enforce this aggregate across rows.

### `room_feature_ratings`

| Column | Type | Constraints / meaning |
|---|---|---|
| `room_id` | TEXT | FK to rooms, cascade delete |
| `feature_key` | TEXT | FK to feature_definitions |
| `rating` | INTEGER | 0 through 5 |
| `PRIMARY KEY` | — | (`room_id`, `feature_key`) |

Every enabled feature must have an explicit rating for every room; a missing rating for an enabled feature is a validation error (OD-03). New rooms receive an explicit rating of 0 for every feature in the calculation. When a feature is enabled for an existing calculation, existing rooms receive an explicit rating of 0 for that feature.

### `occupants`

| Column | Type | Constraints / meaning |
|---|---|---|
| `id` | TEXT | Primary key |
| `room_id` | TEXT | FK to rooms, cascade delete |
| `display_name` | TEXT | Nullable; 0–60 Unicode code points after NFC normalization and trimming, and an empty name is stored as `null` (OD-08); UI can display generated label |
| `custom_share_bps` | INTEGER | Nullable for equal mode; 1 through 10000 in custom mode |
| `sort_order` | INTEGER | Required, >= 0 |
| `created_at` | TEXT | ISO 8601 UTC |
| `updated_at` | TEXT | ISO 8601 UTC |

In custom mode, every occupant must have a positive `custom_share_bps` and the sum for the room must equal 10,000. In equal mode, `custom_share_bps` is null. Validate this in the domain/application layer and within the transaction before commit.

The OD-08 product limits — at most 20 rooms per calculation, at most 8 occupants per room, and the calculation, room, and occupant name rules — are validated in the domain/application layer before every transactional write. Schema version 1 deliberately adds no maximum-length or maximum-count CHECK constraints for them; the existing non-empty CHECK constraints remain.

### `app_settings`

| Column | Type | Constraints / meaning |
|---|---|---|
| `key` | TEXT | Primary key |
| `value_json` | TEXT | JSON-encoded validated setting |
| `updated_at` | TEXT | ISO 8601 UTC |

Use for default currency, default area unit, and simple UI preferences. Do not store secrets. When no default is stored, the app derives one from the device region at runtime and does not persist it (see `PHASE0_DECISIONS.md`, "Approved currency and area-unit behaviour").

## 3. SQL sketch — initial schema version 1

```sql
PRAGMA foreign_keys = ON;

CREATE TABLE calculations (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  total_rent_minor INTEGER NOT NULL CHECK (total_rent_minor BETWEEN 1 AND 9007199254740991),
  currency_code TEXT NOT NULL,
  currency_exponent INTEGER NOT NULL CHECK (currency_exponent BETWEEN 0 AND 3),
  area_unit TEXT NOT NULL CHECK (area_unit IN ('m2', 'ft2')),
  occupant_split_mode_default TEXT NOT NULL DEFAULT 'equal'
    CHECK (occupant_split_mode_default IN ('equal', 'custom')),
  algorithm_version INTEGER NOT NULL CHECK (algorithm_version >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE rooms (
  id TEXT PRIMARY KEY NOT NULL,
  calculation_id TEXT NOT NULL REFERENCES calculations(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (length(trim(name)) > 0),
  area_milliunits INTEGER NOT NULL CHECK (area_milliunits BETWEEN 1 AND 9007199254740991),
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  split_mode TEXT NOT NULL CHECK (split_mode IN ('equal', 'custom')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE feature_definitions (
  key TEXT PRIMARY KEY NOT NULL,
  label TEXT NOT NULL,
  description TEXT NOT NULL,
  default_weight_bps INTEGER NOT NULL CHECK (default_weight_bps BETWEEN 0 AND 5000),
  default_enabled INTEGER NOT NULL CHECK (default_enabled IN (0, 1)),
  is_system INTEGER NOT NULL DEFAULT 1 CHECK (is_system IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE calculation_features (
  calculation_id TEXT NOT NULL REFERENCES calculations(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL REFERENCES feature_definitions(key) ON DELETE RESTRICT,
  enabled INTEGER NOT NULL CHECK (enabled IN (0, 1)),
  premium_weight_bps INTEGER NOT NULL CHECK (premium_weight_bps BETWEEN 0 AND 5000),
  PRIMARY KEY (calculation_id, feature_key)
);

CREATE TABLE room_feature_ratings (
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL REFERENCES feature_definitions(key) ON DELETE RESTRICT,
  rating INTEGER NOT NULL CHECK (rating BETWEEN 0 AND 5),
  PRIMARY KEY (room_id, feature_key)
);

CREATE TABLE occupants (
  id TEXT PRIMARY KEY NOT NULL,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  display_name TEXT,
  custom_share_bps INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (custom_share_bps IS NULL OR custom_share_bps BETWEEN 1 AND 10000)
);

CREATE TABLE app_settings (
  key TEXT PRIMARY KEY NOT NULL,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_rooms_calculation_id ON rooms(calculation_id);
CREATE INDEX idx_occupants_room_id ON occupants(room_id);
CREATE INDEX idx_calculation_features_feature_key ON calculation_features(feature_key);
CREATE INDEX idx_room_feature_ratings_feature_key ON room_feature_ratings(feature_key);
```

The SQL sketch is a specification, not an instruction to execute SQL during Phase 0. Schema version 1 must be created by the first migration when implementation begins.

## 4. Persistence transaction boundaries

- Create calculation + rooms + feature configuration + ratings + occupants in one transaction.
- Update a calculation and its children in one transaction.
- Delete a calculation using foreign-key cascade in a transaction.
- Import a file as one transaction; roll back fully on validation or persistence failure.
- Validate enabled feature weight sum and custom occupant share totals before commit.
- Never partially save a calculation.

## 5. Derived results

MVP derives allocations from stored inputs and the recorded algorithm version. Persisting derived results is not required. If later persisted for performance or audit, treat them as a cache and verify/recompute from source inputs.

## 6. Migration and feature-seeding policy

- `PRAGMA user_version` is the single authoritative SQLite schema-version mechanism; do not introduce a separate migrations table for MVP.
- On database initialization, read `PRAGMA user_version`.
- Apply migrations in ascending order. Each migration updates `PRAGMA user_version` only after its schema changes succeed.
- Run each migration transactionally where supported. If migration fails, roll back and surface a recoverable error; never delete user data to force an upgrade.
- Schema version 1 creates the tables and indexes in Section 3.
- Seed the six system feature definitions using stable feature keys from `CALCULATION_RULES.md`.
- Seeding must be idempotent: use insert-if-absent semantics for system feature keys. Do not overwrite user calculation feature weights or historical calculation inputs when app defaults change.
- A future change to a feature label/description may update system metadata through a deliberate migration. A change to a default weight affects only new calculations unless a user explicitly applies defaults to an existing draft.
- Never delete a feature definition that is referenced by saved calculations; use `ON DELETE RESTRICT`.

## 7. Saved-record edit lifecycle

- Opening a saved calculation for editing creates an in-memory working draft with a distinct draft identity.
- Changes to the draft do not mutate SQLite or the saved record.
- Discarding the draft leaves the saved record unchanged.
- Selecting Save validates the complete draft and writes all changes in one transaction.
- The original saved record remains intact if validation or persistence fails.
- Duplicate creates a new calculation ID and new child IDs; it does not modify the source record.
- Exception for the OD-08 limits: if a later app version lowers a limit, existing saved calculations remain viewable and exportable, and their data is never silently deleted or truncated. On Save, the OD-08 limits are checked only for changed fields; an unrelated edit does not require fixing an older field that exceeds a newly lowered limit. A changed field that exceeds the current limit must be corrected before saving.
- Adding a room is blocked while the calculation is at or above the current room maximum, and adding an occupant is blocked while the room is at or above the current occupant maximum. Removing rooms and occupants is always allowed. Editing an existing room or occupant does not require removing unrelated excess rooms or occupants.

## 8. JSON import rules

- Accept only the documented FairRent JSON format and explicitly supported schema versions.
- Initial maximum file size: 1 MB.
- Validate the envelope, schema version, algorithm version, types, numeric ranges, feature keys, weight limits, room/occupant invariants, and custom share totals before persistence.
- Reject unknown and duplicate feature keys (OD-04). Reject a missing rating for an enabled feature; accept a missing rating for a disabled feature and store it as 0 (OD-03).
- Reject a currency code outside the curated list, an exponent that does not match current currency metadata, and a total rent or room area with more than 12 digits before the decimal point (`total_rent_minor` of 10^(12 + exponent) or more; `area_milliunits` of 10^15 or more).
- Reject a calculation that breaks the OD-08 limits: more than 20 rooms, more than 8 occupants in a room, or an invalid calculation, room, or occupant name. Never silently truncate names or discard excess rooms or occupants. Older app versions may reject imports that exceed their supported limits.
- Reject unsupported future schema versions. Support older versions only when an explicit migration decoder exists.
- Preserve the imported `algorithmVersion`; do not silently upgrade historical calculation inputs to a newer algorithm.
- Generate new local IDs for the imported calculation and all child records.
- Never overwrite an existing local calculation. Import always creates a separate copy and may append an “Imported” label for clarity.
- Ignore or recompute imported derived results; validate and calculate from the imported inputs.
- Persist the import in one transaction. On any failure, leave the database unchanged.
- Treat all imported strings as untrusted plain text; never execute content.

