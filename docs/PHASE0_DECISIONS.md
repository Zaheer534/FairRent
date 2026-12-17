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
- The architecture and dependency choices.
- The MVP scope and implementation roadmap.

## Phase gate

Phase 1 was explicitly authorized on 17 December 2026 (D-016). That authorization does not approve the items listed under "Still requiring explicit Phase 0 approval" or any other unresolved product or calculation decision; resolve the relevant decision before implementing work that depends on it. Phase 2 and later phases still require their own explicit authorization.
