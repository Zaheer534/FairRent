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
- Algorithm version 1 preserves the approved room scoring formula.

## Still requiring explicit Phase 0 approval

This record does not claim that all product and technical specifications have been approved. The user should review and approve:
- The complete calculation model, including the feature list and default weights.
- Currency and area input constraints.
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
| OD-08 | Maximum rooms, occupants per room, and name lengths | FR-103; FR-304 import validation | Open |
| OD-09 | Location of currency formatting | FR-103 | Open |

FR-104 must not start until OD-01 to OD-05 are resolved. OD-03, OD-04 and OD-05 are resolved; OD-01 and OD-02 remain open.

### Resolved open decisions

These decisions were approved by the user on 17 December 2026. They do not change calculation algorithm version 1 or its formula, and they preserve the existing calculation constraints above. They do not resolve any other open decision, do not authorize Phase 2 or later work, and do not unblock FR-103, which still depends on OD-08 and OD-09.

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

## Phase gate

Phase 1 was explicitly authorized on 17 December 2026 (D-016). That authorization does not approve the items listed under "Still requiring explicit Phase 0 approval" or any other unresolved product or calculation decision; resolve the relevant decision before implementing work that depends on it. The architecture approval (D-017) does not resolve OD-01 to OD-09. Phase 2 and later phases still require their own explicit authorization.
