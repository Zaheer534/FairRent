# FairRent — Architecture Specification

**Status:** Phase 0 draft for approval  
**Target:** iOS and Android  
**Project path:** `D:\zaheerData\FairRent`

## 1. Architecture objectives

- One maintainable mobile codebase for iOS and Android.
- Business rules testable without React Native or Expo.
- Local-first operation with durable structured persistence.
- Explicit boundaries between UI, workflows, domain rules, and device services.
- Safe import/export with versioned contracts.
- Ability to add a remote repository later without rewriting features.

## 2. Technology decisions

| Concern | Decision | Notes |
|---|---|---|
| Framework | React Native with Expo | Use Expo managed workflow unless a documented native requirement arises |
| Language | TypeScript, strict mode | Avoid `any`; validate external data at runtime |
| Navigation | Expo Router | Route files remain thin and delegate to feature screens |
| State | Redux Toolkit (with React Redux bindings) | Global and transient UI/workflow state only; SQLite remains source of truth for saved records |
| Database | Expo SQLite | Structured local data and migrations |
| Validation | Zod | Forms, persistence boundaries, and import payloads |
| Forms | React Hook Form | Form state and field validation |
| UI | React Native primitives + internal design system | Minimal cross-platform visual language |
| Tests | Jest + React Native Testing Library | Domain, use-case, repository, and component tests |
| Builds | EAS Build / Submit | iOS and Android build/release automation |
| Formatting/linting | ESLint + Prettier | Enforce consistent code quality |

Do not pin a particular Expo SDK version in this architecture document. At project bootstrap, select a currently supported Expo SDK and compatible package versions, then record the exact versions in `package.json` and the lockfile.

## 3. Architectural style

Use feature-oriented organization with four logical layers:

1. **Presentation:** route screens, feature UI, reusable components, forms.
2. **Application:** use cases, orchestration, application-facing interfaces.
3. **Domain:** entities, value objects, validation invariants, allocation policies, calculation algorithms.
4. **Infrastructure:** SQLite, repository implementations, file export/import, native share integration.

### Dependency rules

- Domain imports no React, React Native, Expo, Redux Toolkit/React Redux, SQLite, or UI modules.
- Application may depend on domain and its own interfaces.
- Infrastructure implements application interfaces and may depend on platform libraries.
- Presentation calls application use cases or feature hooks; it must not execute allocation formulas.
- Route files in `app/` should be composition/navigation entry points, not business-logic containers.
- No direct SQLite queries from screens or UI components.
- No circular dependencies between features.
- Avoid premature abstraction: introduce interfaces at meaningful boundaries, not for every helper.

## 4. Runtime flow

### Create or update calculation
1. User edits a screen form.
2. Zod schemas validate form values.
3. Feature/application use case constructs or updates domain input.
4. Domain calculator validates invariants and calculates room and occupant allocations.
5. Application use case requests persistence through `CalculationRepository`.
6. SQLite repository commits the calculation and related records transactionally.
7. UI refreshes from the use-case result or repository query.

### Load history
1. Screen requests history through a use case.
2. Use case calls repository interface.
3. SQLite implementation returns domain-compatible models.
4. Presentation maps data to view models.

### Export
1. User selects Export.
2. Export use case loads the persisted calculation and recalculates using its stored algorithm version.
3. Export serializer creates a versioned JSON payload and/or readable summary.
4. Infrastructure writes a temporary file where required and invokes the native share sheet.
5. The app does not transmit the data to a FairRent backend.

### Import
1. User selects a JSON file using a supported document picker.
2. Infrastructure reads a bounded file payload.
3. Zod validates envelope, version, types, bounds, and invariants.
4. Migration/decoder converts supported older versions to the current domain model.
5. Import use case assigns safe local identity and persists transactionally.
6. UI shows success or a clear actionable validation error.

## 5. Proposed repository structure

```text
FairRent/
├── app/                          # Thin Expo Router routes
│   ├── _layout.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx             # Home
│   │   ├── history.tsx
│   │   └── settings.tsx
│   ├── calculation/
│   │   ├── new.tsx
│   │   ├── rent.tsx
│   │   ├── rooms.tsx
│   │   ├── room-edit.tsx
│   │   ├── weights.tsx
│   │   └── results.tsx
│   ├── details/
│   │   └── [id].tsx
│   └── import.tsx
├── src/
│   ├── domain/                   # Pure TypeScript rules, types, calculator
│   ├── db/                       # SQLite connection, migrations, queries
│   ├── sharing/                  # Text summary and JSON import/export
│   ├── store/                    # Redux Toolkit store, slices, typed hooks (draft/workflow state)
│   └── ui/                       # Tokens, shared components, screen components
├── docs/
├── assets/
├── tests/
├── CLAUDE.md
├── app.json
├── package.json
└── tsconfig.json
```

This is the intended lean MVP structure. Add files and subfolders only when a real implementation responsibility requires them; do not create empty scaffolding or extra abstraction layers in advance.

## 6. Domain model boundaries

Core concepts:
- `Calculation`: rent amount, currency, area unit, room collection, feature-weight configuration, algorithm version, timestamps.
- `Room`: name, integer `areaMilliunits` (thousandths of the selected unit), feature ratings, occupants, occupant allocation policy.
- `Occupant`: optional display name and optional custom allocation share.
- `FeatureDefinition`: stable key, display label, description, integer `defaultWeightBps`, enabled-by-default setting. Each weight is 0–5000 bps; enabled weights total at most 8000 bps.
- `RoomAllocation`: room score, unrounded share, rounded amount in minor units.
- `OccupantAllocation`: occupant share and rounded amount in minor units.

Keep persisted entities separate from screen-specific view models. Do not put transient text-input strings into the durable domain model.

### Exact calculation representation

- Feature weights are integer basis points; individual maximum is 5000 bps and the combined enabled maximum is 8000 bps.
- Room area is an integer count of thousandths of the selected area unit.
- Calculate room score numerators and all allocation quotients/remainders with `BigInt`.
- Do not use floating-point epsilon comparisons for largest-remainder ordering.
- Use stable room/occupant IDs as deterministic tie-breakers.

## 7. State management

Use Redux Toolkit for global application state and transient cross-screen workflow state, such as:
- Current unsaved calculation draft. When editing a saved calculation, clone it into a separate draft; never write changes to SQLite until explicit Save.
- Current wizard step.
- Temporary UI preferences.
- Pending import/export status.

### Store setup and boundaries

- Configure a single store with `configureStore` and provide it at the app root (the root layout once Expo Router is configured).
- Split state into small, feature-focused slices created with `createSlice` (for example, a calculation-draft slice and an import/export-status slice). Add a slice only when a real workflow needs it; do not create empty slices in advance.
- Export typed `RootState`/`AppDispatch` and typed `useAppDispatch`/`useAppSelector` hooks; do not use untyped `useSelector`/`useDispatch` in features.
- Reducers update state only. They must not run allocation formulas, query SQLite, or perform file/share operations.
- Workflows that load or save data (save, load history, duplicate, delete, export, import) call application use cases. Thunks may coordinate those use cases and record status in Redux, but persistence stays behind repository interfaces.
- Keep the default serializability and immutability checks enabled. Store plain serializable inputs: money as integer minor units, area as integer milliunits, weights and shares as integer basis points, timestamps as ISO strings. Do not store `BigInt` values, `Date` objects, class instances, or functions.
- Do not store calculated allocations in Redux. Derive them by calling the domain calculator (through a use case or memoised selector) from the current draft inputs.
- Do not add Redux Persist or any other Redux-level persistence. Durable data is written to SQLite through use cases.

### Relationship to SQLite

SQLite is the source of truth for saved calculations, history, and settings that must survive restarts. Redux must not duplicate persisted SQLite records unnecessarily:
- Do not mirror the whole calculations table or history list into Redux as a second database.
- Load saved records through use cases when a screen needs them, and keep only what the current screen or workflow requires (for example, the active draft or an ID).
- After a successful save, delete, or import, refresh from SQLite instead of patching a long-lived cached copy in Redux.
- An editing draft is a deliberate, isolated copy. Discarding it leaves the saved SQLite record unchanged.

## 8. Persistence and repository contracts

Define application-facing interfaces, for example:
- `CalculationRepository`
- `SettingsRepository`
- `CalculationExporter`
- `CalculationImporter`

The SQLite implementation must:
- Enable foreign-key enforcement.
- Use transactions for parent/child writes.
- Include schema migrations.
- Store monetary amounts as integer minor units.
- Store feature ratings as integers 0–5, weights as integer basis points (0–5000 per feature; enabled aggregate <= 8000), and area as integer thousandths of the selected unit.
- Use stable IDs (UUIDs or equivalent).
- Handle delete cascades intentionally.
- Never silently discard records on migration failure.

## 9. Import/export contract

Use a versioned envelope:
- `format`: stable identifier such as `fairrent-calculation`.
- `schemaVersion`: integer.
- `exportedAt`: ISO 8601 timestamp.
- `calculation`: validated calculation input and relevant metadata.
- `integrity`: optional checksum in a future version; not required for MVP.

Export should include calculation inputs and algorithm version. Derived results may be included for convenience, but must be reproducible from the inputs. On import, validate and recalculate; do not blindly trust supplied derived totals.

Set a maximum import size of 1 MB. Reject unsupported schema versions and algorithm versions unless an explicit decoder exists. Generate new local IDs for all imported records, never overwrite existing calculations, preserve the imported algorithm version, and persist the import transactionally. Imported text must be rendered as text, never as HTML or code.

## 10. Error handling and observability

- Use typed domain/application errors for invalid inputs, unsupported import versions, persistence failures, and export failures.
- Present actionable, non-technical messages to users.
- Keep technical diagnostics free of rent details and occupant names where possible.
- Do not add a third-party analytics or crash-reporting SDK without a separate privacy review and explicit product decision.
- Never log full imported payloads or personal calculation contents in production.

## 11. Accessibility and platform behaviour

- Support Dynamic Type / Android font scaling.
- Provide accessible labels and roles for icon-only controls.
- Maintain sufficient contrast and minimum practical touch targets.
- Respect safe areas and keyboard insets.
- Use platform-native share and document-picker behaviour.
- Test both iOS and Android; do not assume a simulator result proves real-device behaviour.
- Development currently happens on Windows, where the iOS simulator is unavailable. Use a physical iPhone running Expo Go, at a version that supports the project's Expo SDK, as the initial iOS verification route. Expo Go checks JavaScript and Expo-module behaviour only; it does not validate iOS release builds, which still require the EAS/macOS build workflow.

## 12. Future backend seam

Phase 2 may add a remote repository implementation and sync orchestration. Keep local IDs, timestamps, schema versions, and repository boundaries suitable for later sync. Do not add user IDs, remote conflict logic, or Supabase dependencies to the MVP domain model unless a concrete requirement emerges.

## 13. Architecture decision records

### ADR-001: React Native + Expo
**Decision:** Use React Native with Expo and TypeScript.  
**Reason:** Shared codebase for iOS and Android with managed build tooling.  
**Revisit if:** A critical native requirement cannot be met with Expo modules or a small config plugin.

### ADR-002: Local SQLite for MVP
**Decision:** Store saved calculations in Expo SQLite.  
**Reason:** Structured relational data, transactional writes, and migrations.  
**Revisit if:** Product requirements shift to cloud-first collaboration.

### ADR-003: Domain-first calculation engine
**Decision:** Keep all allocation logic in a pure TypeScript domain module.  
**Reason:** Deterministic tests, transparent rules, and reuse across UI and future services.

### ADR-004: Export instead of live sharing
**Decision:** MVP shares text summaries and versioned JSON files through the native share sheet.  
**Reason:** Delivers user-to-user portability without accounts, servers, or link hosting.

### ADR-005: Separate room and occupant allocation
**Decision:** Calculate room-level rent first, then divide each room's amount among its occupants.  
**Reason:** Avoids conflating room value with the number of people sharing it.

### ADR-006: Redux Toolkit for application state
**Status:** Approved, 17 December 2026; replaces the earlier Zustand proposal.\
**Decision:** Use Redux Toolkit, with the React Redux bindings, for global and transient UI/workflow state.\
**Reason:** A standard, well-documented pattern for global state, typed hooks, and predictable state changes.\
**Constraints:** SQLite remains the source of truth for persisted calculations and history. Redux holds only serializable, workflow-scoped state and must not duplicate persisted records unnecessarily. Domain code must not import Redux.
