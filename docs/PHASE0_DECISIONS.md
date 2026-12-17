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

These decisions were identified during the Phase 1 documentation review. They are unresolved and must be decided by the user before the work that depends on them begins. The identifiers OD-01 to OD-09 are a separate series from the historical confirmed decisions D-001 to D-017.

| ID | Open decision | Blocks |
|---|---|---|
| OD-01 | Rounding tie-break that stays stable when import or duplicate assigns new IDs | FR-104 |
| OD-02 | Deterministic ID comparison used for tie-breaking | FR-104 |
| OD-03 | Behaviour when an enabled feature has no rating for a room | FR-104; related FR-103 types and validation |
| OD-04 | Source of the feature list used by a calculation, and handling of unknown feature keys | FR-104; related FR-103 types and validation |
| OD-05 | Representation of calculation engine results (scores and shares beyond the safe integer range) | FR-104; related FR-103 types |
| OD-06 | Room percentage display (exact or rounded basis, and precision) | FR-205 results display |
| OD-07 | Location of Zod schemas | FR-103 |
| OD-08 | Maximum rooms, occupants per room, and name lengths | FR-103; FR-304 import validation |
| OD-09 | Location of currency formatting | FR-103 |

FR-104 must not start until OD-01 to OD-05 are resolved.

## Phase gate

Phase 1 was explicitly authorized on 17 December 2026 (D-016). That authorization does not approve the items listed under "Still requiring explicit Phase 0 approval" or any other unresolved product or calculation decision; resolve the relevant decision before implementing work that depends on it. The architecture approval (D-017) does not resolve OD-01 to OD-09. Phase 2 and later phases still require their own explicit authorization.
