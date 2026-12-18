# FairRent — Implementation Backlog and Roadmap

**Status:** Phase 0 planning baseline  
**Project path:** `D:\zaheerData\FairRent`\
**Estimate basis:** One developer, approximately 2–3 focused hours per day

## 1. Delivery approach

Build in vertical slices. Each slice should have a working user-visible outcome, tests, and a reviewable diff. Do not ask an agent to generate the whole app in one task. Complete and approve each phase gate before moving forward.

## 2. Phase 0 — Product and technical specification

**Estimate:** 2–3 working days  
**Status:** Documentation prepared; requires product approval.

Tasks:
- [ ] Approve PRD and MVP boundaries.
- [x] Approve the maximum combined enabled feature weight: 0.80 (80%).
- [ ] Approve the complete room scoring and occupant splitting model. (The room scoring formula is approved; see the calculation constraints in `PHASE0_DECISIONS.md`. Approval of the complete model in `CALCULATION_RULES.md` §4–§8, including occupant splitting, is still pending.)
- [ ] Approve default feature list and weights (current defaults total 0.68 / 68.00%). (The six feature keys were approved as stable identifiers on 17 December 2026; labels, per-feature default weights and default enabled states remain unapproved; the combined default of 6800 bps (D-010) is approved.)
- [x] Approve currency and area-unit behaviour (17 December 2026; see `PHASE0_DECISIONS.md` and `PHASE0_CURRENCY_AREA_OPTIONS.md`).
- [x] Approve architecture and dependency rules (D-017, 17 December 2026).
- [ ] Approve database schema.
- [ ] Approve screen specifications and user flow.
- [ ] Review CLAUDE.md development constraints.
- [ ] Record open questions and decisions.

Exit criteria:
- No unresolved blocking product decisions.
- Individual feature weight maximum is 0.50; enabled aggregate maximum is 0.80.
- Calculation examples independently checked against exact integer allocation rules.
- Schema DDL, migration policy, draft/save lifecycle, and import rules are consistent across documents.
- Phase 1 backlog ready.

## 3. Phase 1 — Foundation and domain engine

**Estimate:** 5–7 working days

### FR-101 Project bootstrap
- [x] Create Expo TypeScript app at `D:\zaheerData\FairRent` (Expo SDK 58, `blank-typescript` template).
- [x] Select supported Expo SDK and compatible package versions (exact versions recorded in `package.json` and the lockfile).
- [x] Enable strict TypeScript (`strict: true`, provided by the template).
- [x] Add `CLAUDE.md` and documentation directory.
- [x] **FR-101a** Configure ESLint and Prettier (commit `d42ab52`). Where practical, add import-restriction rules for the boundaries in ARCHITECTURE §5.3 (for example, no React, React Native, Expo, Redux, or SQLite imports in `src/domain/`). Where practical, test each restriction against both relative imports and imports through the configured path aliases.
- [x] **FR-101b** Configure path aliases (keep to a small number). (Commit `2bb145f`.)
- [x] **FR-101c** Set up the test foundation: Jest with the `jest-expo` preset, React Native Testing Library, the separate `tests/` directory, and the root `__mocks__/` directory for native/npm module mocks (ARCHITECTURE §5.7). This must be in place before FR-102 component tests and FR-104 domain tests. (Commit `76361b3`. The `__mocks__/` directory is created when first needed, by decision.)
- [x] **FR-101d** Configure Expo Router with thin route files and the native Stack header (ARCHITECTURE §5.6). This task defines how the template entry (`index.ts`/`App.tsx`) changes. (Commit `6e0d71c`.)
- [ ] **FR-101e** Confirm app launches on iOS and on an Android emulator/device. On Windows, where the iOS simulator is unavailable, verify iOS initially on a physical iPhone with Expo Go; iOS release builds are validated later through EAS (Phase 5). (Android verified on the emulator with Expo Go 58.0.7, 17 December 2026, commit 7250836: the app launches, the native header shows "FairRent", and the placeholder renders inside AppScreen. iOS not yet verified.)

### FR-102 Design system foundation
- [ ] Add static design tokens in `src/ui/theme/` for colour (raw palette and semantic names), typography, spacing, radius, and elevation (ARCHITECTURE §5.5).
- [ ] Implement the four mandatory shared components in `src/ui/components/`: `AppText`, `AppScreen`, `AppButton`, and `AppTextInput`, using component-local `StyleSheet.create` and the tokens.
- [ ] Confirm safe-area and font-scaling behaviour (font scaling stays enabled). (Safe-area, system-bar appearance and the largest font size verified on the Android emulator, 17 December 2026, commit 7250836. iOS not yet verified.)
- [ ] Add accessibility conventions.
- [ ] Add component tests in `tests/ui/` for each shared component built.

`AppCard`, `AppEmptyState`, `AppErrorView`, and `AppLoader` are not mandatory FR-102 deliverables. Build each when it is first needed, with its component tests.

### FR-103 Domain types and validation
**Depends on:** the Phase 0 approval of currency and area-unit behaviour (§2), approved 17 December 2026. Types affected by OD-03 to OD-05 must follow those decisions, validation follows OD-07, room, occupant, and name limits follow OD-08, and currency formatting follows OD-09 (all resolved 17 December 2026; see `PHASE0_DECISIONS.md`). Resolve each decision before implementing the items that depend on it (see `PHASE0_DECISIONS.md`).

**Approved scope (17 December 2026):** see "Approved FR-103 scope and name-validation rules" in `PHASE0_DECISIONS.md` for the 16-file plan, the feature-key checks, the exact name-validation character rules, and the items excluded from FR-103 (region-derived defaults, feature labels and weights). FR-103 owns the reusable feature-weight and area validators; FR-104 and FR-204 call them rather than re-implementing their rules. FR-103 implementation has been explicitly authorized, completed, and formally accepted.

- [x] Define Calculation, Room, Occupant, Feature, and Allocation types.
- [x] Define the domain invariant checks as pure validator functions that boundary Zod schemas can call (OD-07). The Zod schemas themselves are boundary-owned and are added with the Phase 2 form tasks (FR-202 onward) and the Phase 3 persistence and import tasks (FR-301, FR-304).
- [x] Define domain errors and invariants.
- [x] Add currency metadata and amount parsing/formatting utilities (formatting in `src/domain/money/`, OD-09).
- [x] Add area-unit metadata and area parsing/formatting utilities (formatting in `src/domain/area/`).

### FR-104 Calculation engine
**Blocked:** do not start FR-104 until open decisions OD-01 to OD-05 are resolved (see `PHASE0_DECISIONS.md`). OD-03, OD-04 and OD-05 are resolved; OD-01 and OD-02 remain open.

- [ ] Implement feature premium calculation.
- [ ] Implement room score calculation.
- [ ] Implement room allocation.
- [ ] Implement equal occupant split.
- [ ] Implement custom occupant split in basis points.
- [ ] Implement exact integer/BigInt largest-remainder rounding with deterministic stable-ID tie-breaks (tie-break rule subject to OD-01 and OD-02).
- [ ] Enforce individual feature weight <= 5000 bps and enabled aggregate <= 8000 bps.
- [ ] Store area as integer thousandths of the selected area unit.
- [ ] Add algorithm version 1.
- [ ] Add unit tests for normal, boundary, invalid, and rounding cases.

**Phase 1 exit:** Domain tests pass; calculation engine has no UI or database imports.

## 4. Phase 2 — Calculator workflow and UI

**Estimate:** 8–12 working days

### FR-200 Application state foundation (Redux Toolkit)
- [ ] Install `@reduxjs/toolkit` and `react-redux` at versions compatible with the project's Expo SDK and React version; record exact versions in `package.json` and the lockfile.
- [ ] Configure a single store with `configureStore` in `src/store/`, keeping the default serializability and immutability checks enabled.
- [ ] Export typed `RootState`, `AppDispatch`, `useAppDispatch`, and `useAppSelector`.
- [ ] Provide the store at the app root (root layout).
- [ ] Add the first feature slice only when a workflow needs it (expected: the calculation-draft slice for FR-202); do not create empty slices.
- [ ] Keep Redux state serializable and workflow-scoped; do not mirror persisted SQLite records or store calculated allocations.
- [ ] Add unit tests for reducers and selectors.
- [ ] Confirm domain modules have no Redux imports.

### FR-201 Navigation and home
- [ ] Implement tab navigation.
- [ ] Implement home screen and empty state.
- [ ] Add new calculation entry point.

### FR-202 Rent setup
- [ ] Calculation name.
- [ ] Total rent amount.
- [ ] Currency picker.
- [ ] Area unit selection.
- [ ] Validation and draft persistence across wizard steps (held in the Redux calculation-draft slice; not written to SQLite until explicit Save).

### FR-203 Room management
- [ ] Add/edit/remove/reorder rooms.
- [ ] Room name and area.
- [ ] Feature rating controls.
- [ ] Add/edit/remove occupants.
- [ ] Equal/custom occupant split editor.
- [ ] Validate custom shares to exactly 10,000 basis points.

### FR-204 Feature configuration
- [ ] Display feature definitions and defaults.
- [ ] Enable/disable feature.
- [ ] Adjust premium weight.
- [ ] Enforce each feature weight <= 5000 bps and total enabled weight <= 8000 bps (80.00%).
- [ ] Restore defaults.

### FR-205 Results
- [ ] Room allocation cards.
- [ ] Occupant allocation rows.
- [ ] Percentage and score breakdown (room percentage display subject to OD-06).
- [ ] Explain calculation and rounding.
- [ ] Edit and save actions.

**Phase 2 exit:** User can complete the full calculation workflow in memory on both platforms.

## 5. Phase 3 — Persistence, history, and export/import

**Estimate:** 4–6 working days

### FR-301 SQLite
- [ ] Add database initialization.
- [ ] Use `PRAGMA user_version` as the single schema-version mechanism and add a migration runner.
- [ ] Create tables and indexes, including `occupant_split_mode_default`.
- [ ] Seed system feature definitions idempotently without overwriting saved calculation settings.
- [ ] Implement repository interfaces and SQLite implementations.
- [ ] Add transactional create/update/delete.
- [ ] Add repository integration tests.

### FR-302 History
- [ ] Save calculation.
- [ ] List history newest first.
- [ ] Open calculation details.
- [ ] Edit through an isolated draft; persist only after explicit Save.
- [ ] Duplicate with new calculation and child IDs; delete with confirmation.
- [ ] Verify persistence after app restart.

### FR-303 Export
- [ ] Define versioned JSON export schema.
- [ ] Generate human-readable text summary.
- [ ] Generate JSON file.
- [ ] Invoke native share sheet.
- [ ] Handle cancellation and failures.

### FR-304 Import
- [ ] Select JSON document.
- [ ] Enforce maximum file size.
- [ ] Validate envelope, 1 MB size limit, schema/algorithm versions, all numeric bounds, enabled weight sum <= 8000 bps, custom shares = 10000 bps, and the OD-08 room, occupant, and name limits (reject; never truncate).
- [ ] Recalculate from inputs while preserving the imported algorithm version.
- [ ] Assign new local IDs; never overwrite; persist imported copy transactionally.
- [ ] Add malformed/unsupported-file tests.

**Phase 3 exit:** Saved data survives restarts; export/import round-trip tests pass.

## 6. Phase 4 — QA and hardening

**Estimate:** 4–6 working days

- [ ] Domain unit test coverage for all calculation rules.
- [ ] Integration tests for repository transactions and migrations.
- [ ] Component tests for forms and validation.
- [ ] Navigation workflow tests.
- [ ] Verify all totals reconcile in minor units.
- [ ] Test small/large screens and font scaling.
- [ ] Test keyboard and safe-area behaviour.
- [ ] Test export/import on iOS and Android.
- [ ] Test app restart and interrupted operations.
- [ ] Review privacy, permissions, and dependency footprint.
- [ ] Resolve release-blocking bugs.

**Phase 4 exit:** No known release-blocking defects; QA checklist signed off.

## 7. Phase 5 — Store release

**Estimate:** 3–5 working days, excluding review delays

- [ ] Create app icon and splash assets.
- [ ] Configure bundle identifier and Android application ID.
- [ ] Configure EAS profiles.
- [ ] Produce internal/test builds.
- [ ] TestFlight distribution and feedback.
- [ ] Google Play internal testing.
- [ ] Prepare store screenshots and descriptions.
- [ ] Publish privacy policy.
- [ ] Complete store privacy/data-safety declarations accurately.
- [ ] Submit production releases.
- [ ] Monitor crashes and user feedback.

## 8. Phase 6 — Post-MVP

Potential scope, subject to user validation:
- Supabase authentication and cloud backup.
- Shared calculations and flatmate invitations.
- Voting on feature weights.
- Conflict handling and sync.
- PDF export.
- Templates and optional premium features.

Do not begin Phase 6 before validating demand for collaboration and understanding the privacy implications.

## 9. Task execution protocol for Claude Code

For each task:
1. Read `CLAUDE.md` and relevant docs.
2. Inspect the current repository before proposing changes.
3. State the intended files and implementation plan.
4. Implement only the approved task.
5. Add/update tests.
6. Run targeted tests, typecheck, and lint as applicable.
7. Report files changed, decisions, commands run, test results, and remaining risks.
8. Do not commit or push unless explicitly instructed.

## 10. Estimate summary

| Phase | Estimate |
|---|---:|
| Phase 0 | 2–3 days |
| Phase 1 | 5–7 days |
| Phase 2 | 8–12 days |
| Phase 3 | 4–6 days |
| Phase 4 | 4–6 days |
| Phase 5 | 3–5 days |
| **MVP total** | **26–39 working days** |

Estimates assume focused part-time work and do not include unpredictable App Store / Google Play review delays.
