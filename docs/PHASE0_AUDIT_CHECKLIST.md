# FairRent — Phase 0 Cross-Document Audit Checklist

**Purpose:** Verify consistency before Phase 0 sign-off and before any Phase 1 implementation.

## Approved feature-weight policy

- [x] Individual feature weight maximum is 0.50 (5000 bps).
- [x] Combined enabled feature weight maximum is 0.80 (8000 bps).
- [x] Default combined feature weight is 0.68 (6800 bps).
- [x] Maximum feature multiplier is 1.80×.
- [x] Calculation rules, PRD, screen specifications, database schema, implementation plan, and `CLAUDE.md` use the same constraints.

## Calculation and data representation

- [x] Room and occupant allocation are separate stages.
- [x] Money is stored as integer minor units.
- [x] Feature weights and custom occupant shares use integer basis points.
- [x] Room area uses integer thousandths of the selected area unit.
- [x] Largest-remainder allocation uses exact integer quotient/remainder arithmetic.
- [x] Stable IDs define deterministic tie-breaking.
- [x] Custom occupant shares must total exactly 10,000 bps.

## Database and persistence

- [x] `occupant_split_mode_default` appears in both the table definition and SQL DDL.
- [x] Aggregate enabled-weight validation is specified at the application/domain transaction boundary.
- [x] `PRAGMA user_version` is the sole schema-version mechanism.
- [x] System feature seeding is idempotent and does not overwrite saved calculation-specific weights.
- [x] Parent/child writes and imports are transactional.
- [x] Saved-record editing uses an isolated draft until explicit Save.

## Import/export

- [x] Import size limit is 1 MB.
- [x] Schema and algorithm versions are validated.
- [x] Imported records receive new local IDs.
- [x] Existing records are never silently overwritten.
- [x] Imported algorithm version is preserved.
- [x] Inputs are validated and calculations are reproduced from inputs.

## Remaining review

The checklist records that the documents now state consistent rules; it does not mean the user has approved every product decision or that implementation tests have been run. User review and explicit Phase 0 sign-off are still required. No app code has been generated.
