# FairRent — Claude Code Project Instructions

## 1. Project identity

- Product: FairRent
- Platforms: iOS and Android
- Project path: `D:\zaheerData\FairRent`
- Stack: React Native, Expo, TypeScript
- Product direction: minimal, light, white/neutral surfaces with green accent
- MVP: offline-first, local SQLite, no account/backend
- MVP sharing: readable summary and versioned JSON export/import
- Room occupancy: multiple occupants per room; equal or custom occupant split

## 2. Read these documents first

Before implementing or changing product behaviour, consult:
- `docs/PRD.md`
- `docs/ARCHITECTURE.md`
- `docs/CALCULATION_RULES.md`
- `docs/DATABASE_SCHEMA.md`
- `docs/SCREEN_SPECIFICATIONS.md`
- `docs/IMPLEMENTATION_PLAN.md`

If documentation conflicts, do not guess. Identify the conflict and ask for a decision. The calculation rules are authoritative for allocation behaviour once approved.

## 3. Core engineering rules

- Use TypeScript strict mode.
- Keep domain logic pure and independent of React Native, Expo, Redux Toolkit, and SQLite.
- Never place rent formulas in screens, components, hooks, or route files.
- Use application use cases to coordinate workflows.
- Use repository interfaces; do not query SQLite directly from presentation code.
- SQLite is the source of truth for saved calculations.
- Redux Toolkit is for global and transient UI/workflow state, not a duplicate database. Do not copy persisted SQLite records into Redux beyond what the current screen or workflow needs.
- Keep Redux state serializable: store plain inputs (numbers, strings, booleans, IDs), not `BigInt` values, `Date` objects, class instances, or calculated allocation results. Derive results by calling domain/application code.
- Validate external and persisted boundaries with Zod where appropriate.
- Use integer minor units for money.
- Store room area as integer thousandths of the selected area unit.
- Store feature weights and custom occupant shares as integer basis points.
- Enforce an individual feature weight maximum of 5000 bps (50.00%) and a combined enabled-feature maximum of 8000 bps (80.00%). The approved default combined weight is 6800 bps (68.00%).
- Use BigInt for room score numerators and allocation quotient/remainder arithmetic; do not use floating-point epsilon comparisons.
- Use the currency-specific exponent; never assume every currency has two decimal places.
- Keep one area unit per calculation.
- Keep room allocation separate from occupant allocation.
- Use deterministic largest-remainder rounding so allocations reconcile exactly.
- Store and export the calculation algorithm version.
- Never silently recalculate old records under a new algorithm version.
- Use transactions for parent/child persistence and imports.
- Add database migrations; never delete user data to resolve a migration problem.

## 4. Product rules

- MVP has no login, remote API, cloud database, real-time collaboration, or web app.
- Do not add Supabase or another backend without explicit approval.
- No automatic currency conversion.
- Users can configure feature weights; defaults are suggestions, not objective market values.
- Multiple occupants can share a room.
- Occupant allocation is either equal or custom.
- Custom occupant shares are positive and total exactly 10,000 basis points.
- When editing a saved calculation, create an isolated draft. Never mutate the saved record until explicit Save succeeds.
- Export is user-initiated and local; do not upload calculation data.
- Imported JSON is untrusted input: enforce the 1 MB limit and validate schema/algorithm versions, types, ranges, feature-weight constraints, and invariants.
- Import must assign new local IDs, preserve the imported algorithm version, never overwrite existing records, and persist transactionally.
- Use `PRAGMA user_version` as the sole SQLite schema-version mechanism; feature seeding must be idempotent.
- Never execute imported content.

## 5. Code quality

- Prefer small, cohesive modules and explicit names.
- Avoid `any`; if unavoidable, explain and isolate it.
- Avoid premature abstractions and unnecessary dependencies.
- Do not create generic frameworks for one-off use cases.
- Avoid large refactors while implementing a feature.
- Preserve existing project conventions unless they conflict with approved architecture.
- Do not suppress TypeScript, lint, or test errors without explaining why.
- Do not add secrets, credentials, or private signing files to source control.

## 6. UI and accessibility

- Follow the minimal FairRent design system.
- Use shared design tokens; avoid scattered hard-coded colours and spacing.
- Keep visible labels on form fields.
- Support safe areas, keyboard insets, and font scaling.
- Add accessible labels/roles to icon-only controls.
- Do not communicate state using colour alone.
- Confirm destructive actions.
- Include loading, empty, validation, and failure states.
- Respect iOS and Android interaction conventions.

## 7. Testing requirements

- Add unit tests for every calculation rule and edge case.
- Test rounding and total reconciliation in integer minor units.
- Test equal and custom occupant allocation.
- Test validation failures.
- Add integration tests for SQLite transactions and migrations.
- Add tests for import/export round trips and malformed payloads.
- Add component tests for important forms and result displays.
- Run relevant tests, typecheck, and lint before reporting completion.

## 8. Claude Code task protocol

For every task:
1. Read the relevant documentation and inspect the existing code.
2. Restate the task and its acceptance criteria.
3. Identify assumptions and unresolved questions.
4. List the exact files expected to change.
5. Wait for approval if the task requests planning/review only or if scope is ambiguous.
6. Implement only the approved scope.
7. Explain important design choices.
8. Run appropriate verification commands.
9. Report:
   - Summary
   - Files created/modified
   - Tests and commands run
   - Results
   - Known limitations/risks
   - Suggested next task

Do not claim a test passed unless it was actually run and its result observed.

## 9. Git and environment safety

- Do not commit, push, create branches, or modify remote settings unless explicitly asked.
- Do not overwrite user changes.
- Inspect `git status` before making changes.
- Do not delete files or reset the working tree as a cleanup shortcut.
- Do not change signing credentials or store configuration without approval.
- Keep platform-specific configuration changes minimal and explain them.

## 10. Current implementation status

Phase 0 documentation is the current baseline. The 0.80 (80.00%) maximum combined enabled-feature-weight cap is an approved product decision. Phase 1 development is explicitly authorized (D-016, 17 December 2026). This authorization covers Phase 1 work only. It does not approve unresolved product or calculation decisions: if a Phase 1 task depends on an open decision, report it and wait for a decision instead of guessing. Do not start Phase 2 or later work without explicit authorization.
