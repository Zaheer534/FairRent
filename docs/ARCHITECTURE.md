# FairRent — Architecture Specification

**Status:** Architecture direction approved (D-017, 17 December 2026); open decisions are listed in `PHASE0_DECISIONS.md`\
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
| UI | React Native primitives + internal design system | Minimal cross-platform visual language; static design tokens (§5.5) |
| Tests | Jest (`jest-expo` preset) + React Native Testing Library | Domain, use-case, repository, and component tests in a separate `tests/` tree (§5.7) |
| Builds | EAS Build / Submit | iOS and Android build/release automation |
| Formatting/linting | ESLint + Prettier | Enforce consistent code quality |

Do not pin a particular Expo SDK version in this architecture document. At project bootstrap, select a currently supported Expo SDK and compatible package versions, then record the exact versions in `package.json` and the lockfile.

## 3. Architectural style

Use feature-oriented organization with four logical layers:

1. **Presentation:** route screens, feature UI, reusable components, forms.
2. **Application:** use cases, orchestration, application-facing interfaces.
3. **Domain:** entities, value objects, validation invariants, allocation policies, calculation algorithms.
4. **Infrastructure:** SQLite, repository implementations, file export/import, native share integration.

Section 5 maps these layers to folders.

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

## 5. Repository structure

Approved 17 December 2026 (D-017, ADR-007). This is the **target** structure, not an instruction to create folders. Create a folder only when the implementation task that needs it begins. Add files and subfolders only when a real implementation responsibility requires them; do not create empty scaffolding or extra abstraction layers in advance.

### 5.1 Target layout

```text
FairRent/
├── app/                          # Expo Router routes and layouts only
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
│   ├── domain/                   # Pure TypeScript business rules            (Phase 1)
│   ├── application/              # Use cases and repository/exporter interfaces
│   ├── features/                 # Feature screens, components, forms, hooks (Phase 2)
│   ├── ui/
│   │   ├── theme/                # Design tokens                            (Phase 1)
│   │   └── components/           # Shared App* components                   (Phase 1)
│   ├── hooks/                    # Generic shared React hooks
│   ├── utils/                    # Small generic helpers
│   ├── constants/                # App-wide constants and types
│   ├── store/                    # Redux Toolkit                            (Phase 2)
│   ├── db/                       # SQLite                                   (Phase 3)
│   └── sharing/                  # Export/import and share sheet            (Phase 3)
├── tests/
│   ├── domain/
│   ├── application/
│   ├── store/
│   ├── db/
│   ├── sharing/
│   ├── ui/
│   ├── features/
│   └── factories/                # Test data builders
├── __mocks__/                    # Mocks for native and npm modules only
├── assets/
├── docs/
├── CLAUDE.md
├── app.json
├── package.json
└── tsconfig.json
```

Since FR-101d, the app entry is `expo-router/entry` (`package.json` `main`); the Expo template's `index.ts` and `App.tsx` were removed. Typed routes are enabled (`experiments.typedRoutes`): the Expo dev server generates `expo-env.d.ts` and `.expo/types/` (both git-ignored), and `tsconfig.json` includes them.

### 5.2 Folder responsibilities

| Folder | Phase | Responsibility | Examples | Must not contain |
|---|---|---|---|---|
| `app/` | Phase 1 (Router setup); screens Phase 2 | Thin Expo Router routes and layouts | A route file that renders a feature screen; the root `_layout.tsx` with app-level providers; Stack/Tabs configuration | Business logic, SQL, allocation formulas, large feature implementations |
| `src/domain/` | Phase 1 (FR-103, FR-104) | Pure TypeScript business rules: types, money, area, features, calculation, domain errors | Amount and area parsing, money formatting (OD-09), area formatting, feature-weight validation, largest-remainder allocator, calculator | React, React Native, Expo, Redux, SQLite, UI code, I/O |
| `src/application/` | Created with the first use case (expected Phase 2–3) | Use cases and repository/exporter interfaces | `saveCalculation`, `listHistory`, `duplicateCalculation`; `CalculationRepository`, `SettingsRepository`, `CalculationExporter`, `CalculationImporter` interfaces | SQLite implementations, UI components, Redux reducers |
| `src/features/` | Phase 2 | Feature-specific screens, components, forms, and hooks | `features/calculation/` with `screens/`, `components/` (`RoomCard`, `OccupantRow`), `forms/`, `hooks/` | Shared primitives, allocation formulas, direct SQLite access |
| `src/ui/theme/` | Phase 1 (FR-102) | Design tokens: colours, spacing, radius, typography, elevation | Raw palette, semantic colour names, spacing scale, text variants | Component logic, feature-specific values |
| `src/ui/components/` | Phase 1 (FR-102) | Shared, presentational, accessible UI components (§5.4) | `AppText`, `AppScreen`, `AppButton`, `AppTextInput` | Imports of feature code, Redux state, SQLite repositories, or business calculation logic |
| `src/hooks/` | When first needed | Generic shared React hooks only | A keyboard-inset or previous-value hook | Feature-specific hooks (they belong in `src/features/<feature>/hooks/`) |
| `src/utils/` | When first needed | Small generic helpers without business-specific logic | Exhaustiveness check, generic array helpers | Money, rent, or other business logic (that belongs in `src/domain/`) |
| `src/constants/` | When first needed | App-wide constants and their types (`as const` objects with derived union types) | App metadata, UI limits | Calculation rules and constants (they stay in `src/domain/`), secrets |
| `src/store/` | Phase 2 (FR-200) | Redux Toolkit store, slices, selectors, and typed Redux hooks (§7) | `configureStore`, calculation-draft slice, `useAppSelector` | Copies of persisted SQLite records, `BigInt` values, calculated allocations, SQL |
| `src/db/` | Phase 3 (FR-301) | SQLite connection, migrations, and repository implementations | `PRAGMA user_version` migration runner, feature seeding, `SqliteCalculationRepository` | UI, Redux, allocation formulas |
| `src/sharing/` | Phase 3 (FR-303, FR-304) | Export/import and share-sheet functionality | JSON export envelope, readable text summary, bounded import reader | Direct persistence (import saves through use cases), UI components |
| `tests/` | Phase 1 onward (FR-101) | Separate automated test tree (§5.7) | `tests/domain/`, `tests/ui/`, `tests/factories/` | Production code |
| `__mocks__/` | When first needed | Mocks for native and npm modules only | A mock for a native Expo module | Production code or test data builders (those go in `tests/factories/`) |

Zod schemas are boundary-owned (OD-07, resolved 17 December 2026): form schemas live in `src/features/<feature>/forms/`, import payload schemas in `src/sharing/`, and decoding of persisted rows in `src/db/`. `src/domain/` does not import Zod; business invariants are pure domain functions that the schemas call. Where currency formatting lives is open decision OD-09 (see `PHASE0_DECISIONS.md`); this structure does not settle it.

### 5.3 Dependency boundaries

These boundaries refine the dependency rules in §3:

| Folder | May import | Must not import |
|---|---|---|
| `src/domain/` | Other `src/domain/` modules and standard JavaScript only | Everything else |
| `src/application/` | `src/domain/`, its own interfaces | `src/db/`, `src/sharing/`, `src/store/`, `src/features/`, `src/ui/`, `app/` |
| `src/db/`, `src/sharing/` | `src/application/` interfaces, `src/domain/`, platform libraries | `src/features/`, `src/ui/`, `src/store/`, `app/` |
| `src/store/` | `src/domain/` types and pure functions, `src/application/` use cases | `src/db/` and `src/sharing/` implementations directly, `src/features/`, `src/ui/`, `app/` |
| `src/features/` | `src/application/`, `src/store/`, `src/ui/`, `src/hooks/`, `src/utils/`, `src/constants/`, `src/domain/` types, pure validation functions, and pure formatting functions (OD-09) | `src/db/` and `src/sharing/` implementations directly, other features' internals; must not run allocation formulas itself |
| `src/ui/` | `src/ui/theme/`, `src/hooks/`, `src/utils/`, `src/constants/` | `src/features/`, `src/store/`, `src/db/`, `src/sharing/`, `src/application/`, business calculation logic |
| `src/hooks/`, `src/utils/`, `src/constants/` | Each other and generic libraries | `src/features/`, `src/store/`, `src/db/`, `src/sharing/`, `src/application/` |
| `app/` | `src/features/`, `src/ui/`, `src/store/` (root provider), `src/constants/` | `src/db/` and `src/sharing/` implementations directly |

### 5.4 Shared versus feature-specific components

- **Shared components** live in `src/ui/components/` and use the `App` prefix. They are presentational and accessible, receive data through props, and must not import feature-specific code, Redux state, SQLite repositories, or business calculation logic.
- **Initial shared components:** `AppText`, `AppScreen`, `AppButton`, and `AppTextInput` are the mandatory FR-102 components. `AppCard`, `AppEmptyState`, `AppErrorView`, and `AppLoader` are built when first needed. Later: `AppCurrencyInput` and `AppMoneyText`.
- Icon-only buttons, pickers, inline errors, and destructive-action confirmations are required, but their implementation and any component names are decided when the relevant feature is designed.
- **Feature-specific components** live in `src/features/<feature>/components/` and use descriptive names without the `App` prefix, for example `RoomCard`, `OccupantRow`, `FeatureRatingControl`, `WeightStepper`, and `CalculationBreakdown`. They may use feature hooks, Redux selectors, and use cases.
- Prefer small, composable props over long lists of boolean configuration flags.
- Move a component from a feature into `src/ui/components/` only when a second feature needs it and it can be made presentational.

#### `AppTextInput` (FR-102c decisions D1–D6, approved 17 December 2026)

- **D1 Theme tokens:** palette `neutral400` (`#858C88`) with the semantic token `inputBorder` for input outlines. The decorative `border` token is not used for controls. `inputBorder` must meet the 3:1 non-text contrast minimum (WCAG 2.2 SC 1.4.11) against `surface` and `background`; `accent` and `error` outlines must meet it against `surface`. Contrast is tested in `tests/ui/theme/colors.test.ts`.
- **D2 API:** a presentational, controlled component with explicit props: required `label`, `value` and `onChangeText`; optional `onBlur` (`BlurEvent`), `onFocus` (`FocusEvent`), `onSubmitEditing`, `hint`, `error`, `placeholder`, `keyboardType`, `inputMode`, `returnKeyType`, `editable` (default `true`), `testID`, and `ref` (React 19 ref prop, typed `TextInputInstance`). It does not accept `style`, `allowFontScaling`, `maxFontSizeMultiplier`, or a `TextInputProps` spread. `secureTextEntry`, `autoComplete`, `autoCapitalize`, `maxLength`, and `multiline` are added only when a feature needs them. When both `inputMode` and `keyboardType` are set, React Native uses `inputMode`. React Hook Form is wired up in feature code, not inside the component. The placeholder never replaces the visible label.
- **D3 States:**

  | State | Appearance |
  |---|---|
  | Default | 1-point `inputBorder` outline, `surface` background, `textPrimary` text |
  | Focused | 2-point `accent` outline (only while editable) |
  | Error | 2-point `error` outline and the visible error text; error takes priority over focus |
  | Disabled (`editable={false}`) | `disabledBackground` and `disabledText`; the outline stays `inputBorder`, or `error` when there is an error |

  Minimum height is 48 points, never a fixed height. When the outline grows to 2 points, the padding shrinks by the same amount so the text does not move. Input text uses the body font size and weight, without `lineHeight`. Placeholder uses `textSecondary`; cursor and selection use `accent`.
- **D4 Disabled:** `editable={false}` prevents editing and reports `accessibilityState.disabled`. The visible label, hint and error stay visible.
- **D5 Error announcements:** after render, the component announces an error that appears or whose message changes after mount, using `AccessibilityInfo.announceForAccessibilityWithOptions(…, { queue: true })` (queued on iOS; Android announces without options). An error present at mount is not announced. Re-renders with the same error and clearing the error do not announce. There is no Android live region. The component does not manage form-level focus; feature screens move focus to the first invalid field after submission.
- **D6 Screen readers:** the input's accessible name is the label, followed by the error when there is one (for example "Total rent. Error: Enter an amount."). The error is in the name because users can turn spoken hints off. `accessibilityHint` holds only the optional hint text. The visible label, hint and error texts are hidden from screen readers so they are not read twice; the input itself stays accessible.

#### `AppScreen` (FR-102d decisions, approved 17 December 2026)

- **Responsibility:** the layout wrapper for every screen. It handles safe areas, keyboard avoidance and the content area (`colors.background`, `spacing.lg` padding). It does not render headers, footers, or loading, error or empty states.
- **API:** `children` (required); `scrollable` (default `true`); `edges` (`readonly Edge[]` from `react-native-safe-area-context`, default all four); `keyboardVerticalOffset` (default `0`); `testID`. It does not accept `style`. When `testID` is set, the keyboard area and the content get `<testID>-keyboard` and `<testID>-content`.
- **Structure:** `SafeAreaView` (from `react-native-safe-area-context`) → `KeyboardAvoidingView` → `ScrollView` or `View`.
- **Safe areas:** Expo Router already wraps the app in `SafeAreaProvider`, so the app adds no provider of its own. Insets apply only where the screen actually meets a system area, so a screen below the native Stack header gets no extra top padding; screens pass a narrower `edges` list only when they need to.
- **Keyboard:** the built-in `KeyboardAvoidingView` with `behavior="padding"` on iOS and Android. It adds bottom padding equal to how much the keyboard overlaps the screen, which stays 0 if Android has already resized the window (`adjustResize`, edge-to-edge). iOS adjusts as the keyboard starts to move; Android adjusts after it has appeared, without animation. No keyboard library is used.
- **Scrolling:** by default the content is a `ScrollView` with `keyboardShouldPersistTaps="handled"`, so buttons and inputs respond to a tap while the keyboard is open. Its content can grow (`flexGrow: 1`) to fill the screen. `scrollable={false}` renders a plain `View` with the same layout.
- **Navigation stays outside:** `AppScreen` does not import Expo Router or React Navigation. A screen below the native header passes the header height as `keyboardVerticalOffset` (for example from `useHeaderHeight()`, which throws outside a screen with a header).
- **Device verification:** Jest checks the configuration and simulated keyboard events only. Real safe-area insets, the top inset below the header, and large font sizes must be checked on Android and iOS devices (FR-101e; IMPLEMENTATION_PLAN Phase 1). Keyboard clearance and the header offset are checked on devices with the first form screen in Phase 2, and again in Phase 4.

### 5.5 Styling conventions

- Use **static design tokens** in `src/ui/theme/` for colours, spacing, radius, typography, and elevation. Keep these tokens centralized; do not scatter literal colours, sizes, or font values in components.
- Define colours in two layers: a raw palette and semantic names (for example, primary text, surface, border, accent, error, success). Components use the semantic names only. This keeps the design system extensible: a future dark theme can map the same semantic names to different palette values.
- Write styles with **component-local `StyleSheet.create`**, built from the tokens.
- **Keep font scaling enabled.** Do not disable `allowFontScaling`; layouts must tolerate large text sizes.
- Do not introduce a complex theme-provider system for the light-only MVP.
- Do not communicate state using colour alone.

### 5.6 Navigation conventions

- Use Expo Router file-based routes in `app/`. Route files stay thin: they read route params, then render a feature screen from `src/features/`.
- Use the **native Expo Router Stack header** initially for titles, back navigation, and header actions. Do not build a custom shared header component unless the design later requires one.
- Do not recreate manually maintained route or navigation registries (lists of route strings, screen names, or navigator param lists kept in sync by hand). Use Expo Router's own route typing where available.
- App-level providers are composed in the root `app/_layout.tsx`: the Redux provider from Phase 2 (FR-200) and SQLite initialization from Phase 3 (FR-301).

### 5.7 Testing structure

- Keep automated tests in the separate `tests/` directory, mirroring `src/`. Do not co-locate test files inside `src/`.
- Use Jest with the `jest-expo` preset and React Native Testing Library. The test foundation is set up in FR-101, before FR-102 component tests and FR-104 domain tests.
- Organize tests as **Given / When / Then** where practical.
- Put reusable test-data builders in `tests/factories/`, and mocks for native and npm modules in the root `__mocks__/`.

| Test folder | Covers | Phase |
|---|---|---|
| `tests/domain/` | Every calculation rule, rounding, reconciliation, validation failures | Phase 1 |
| `tests/ui/` | Shared `App*` component tests | Phase 1 |
| `tests/store/` | Reducers and selectors | Phase 2 |
| `tests/features/` | Important forms, screens, and result displays | Phase 2 |
| `tests/application/` | Use cases with test repositories | Phase 2–3 |
| `tests/db/` | SQLite transactions, migrations, idempotent seeding | Phase 3 |
| `tests/sharing/` | Export/import round trips, malformed and oversized payloads | Phase 3 |

## 6. Domain model boundaries

Core concepts:
- `Calculation`: rent amount, currency, area unit, room collection, its own stored copy of the feature list with enabled flags and weights (OD-04), algorithm version, timestamps.
- `Room`: name, integer `areaMilliunits` (thousandths of the selected unit), feature ratings, occupants, occupant allocation policy.
- `Occupant`: optional display name and optional custom allocation share.
- `FeatureDefinition`: stable key, display label, description, integer `defaultWeightBps`, enabled-by-default setting. Each weight is 0–5000 bps; enabled weights total at most 8000 bps.
- `RoomAllocation`: room score units (`bigint`), unrounded share as an exact fraction `{ numerator: bigint; denominator: bigint }`, and rounded amount in integer minor units (`number`, bounded by the validated total rent) (OD-05).
- `OccupantAllocation`: occupant share and rounded amount in integer minor units (`number`) (OD-05).

Keep persisted entities separate from screen-specific view models. Do not put transient text-input strings into the durable domain model.

The OD-08 product limits (at most 20 rooms per calculation, at most 8 occupants per room, and the calculation, room, and occupant name rules in `PHASE0_DECISIONS.md`) are enforced by pure domain validation functions in `src/domain/`. Boundary Zod schemas for forms and import call these functions (OD-07); `src/domain/` does not import Zod. The limits are product validation rules, not part of the calculation algorithm, and are not tied to `algorithmVersion`.

Currency formatting is domain-owned (OD-09): pure functions in `src/domain/money/` take an integer minor-unit amount, the currency metadata, and an explicit locale, and label amounts with the ISO 4217 code. The device locale is read outside `src/domain/` and passed in. Shared `src/ui/` components cannot import `src/domain/`, so `AppMoneyText` receives an already formatted string from the screen.

Area formatting follows the same pattern in `src/domain/area/`. Amount and area parsing are pure domain functions that return integer minor units and milliunits. The input and display rules are recorded in `PHASE0_DECISIONS.md` ("Approved currency and area-unit behaviour", 17 December 2026). Region-derived defaults are computed outside `src/domain/` from the runtime's default locale and passed in.

### Exact calculation representation

- Feature weights are integer basis points; individual maximum is 5000 bps and the combined enabled maximum is 8000 bps.
- Room area is an integer count of thousandths of the selected area unit.
- Calculate room score numerators and all allocation quotients/remainders with `BigInt`.
- Do not convert intermediate BigInt values to Number during calculation (OD-05).
- Allocation results are derived, not persisted calculation inputs. BigInt values must never enter Redux state or Redux actions (OD-05).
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

Export should include calculation inputs and algorithm version. Derived results may be included for convenience, but must be reproducible from the inputs; when they are serialized, BigInt values are written as decimal strings (OD-05). On import, validate and recalculate; do not blindly trust supplied derived totals.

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

Post-MVP (Phase 6) work may add a remote repository implementation and sync orchestration. Keep local IDs, timestamps, schema versions, and repository boundaries suitable for later sync. Do not add user IDs, remote conflict logic, or Supabase dependencies to the MVP domain model unless a concrete requirement emerges.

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

### ADR-007: Feature-oriented structure and shared UI conventions
**Status:** Approved, 17 December 2026 (D-017).\
**Decision:** Adopt the repository structure, dependency boundaries, `App`-prefixed shared components, static design tokens with component-local styles, native Stack header, and separate `tests/` tree described in §5.\
**Reason:** A review of the open-source Expensify React Native app identified patterns that suit FairRent: semantic colour tokens, typography variants, thin screens, pure validation helpers, separating presentational and data-connected components, and a separate test tree. FairRent adopts those patterns, not Expensify's technology choices (such as Onyx, its custom navigation registries, or its server-sync queue). It also avoids Expensify patterns that conflict with FairRent's requirements, such as disabling font scaling or converting money through floating-point numbers.\
**Constraints:** The approved technology decisions in §2 are unchanged. This decision does not resolve open decisions OD-01 to OD-09 and does not authorize Phase 2 or later work.
