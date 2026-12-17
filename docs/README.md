# FairRent Phase 0 Documentation

This archive contains the FairRent Phase 0 planning documents only. It contains no application source code.

## Files and placement

Copy the contents of the `FairRent_Phase0` folder into the project path `D:\Projects\FairRent`:

- `CLAUDE.md` -> project root.
- All files inside `docs\` -> `D:\Projects\FairRent\docs\`.

The archive's folder layout already matches this placement.

## Documents

- `CLAUDE.md` — Claude Code project guardrails.
- `docs/PRD.md` — product requirements and MVP scope.
- `docs/ARCHITECTURE.md` — technology and architecture boundaries.
- `docs/CALCULATION_RULES.md` — normative calculation and rounding rules.
- `docs/DATABASE_SCHEMA.md` — SQLite schema, migrations, and import rules.
- `docs/SCREEN_SPECIFICATIONS.md` — screen and interaction requirements.
- `docs/IMPLEMENTATION_PLAN.md` — phase backlog and acceptance gates.
- `docs/PHASE0_DECISIONS.md` — confirmed product decisions and open approvals.
- `docs/PHASE0_AUDIT_CHECKLIST.md` — cross-document consistency checklist.

## Important status

The maximum combined enabled feature weight of 0.80 (80.00%) is approved. The individual feature maximum is 0.50 (50.00%), and the current default enabled weights total 0.68 (68.00%).

This approval does not authorize app-code generation. Resolve remaining Phase 0 approvals and explicitly approve Phase 1 before implementation begins.

iOS release builds from a Windows development machine will require the agreed EAS/macOS build workflow; validate the selected build setup during the release-planning phase.
