# Agent Instructions

## Core Engineering Invariants
All modifications, refactors, and implementations must satisfy these non-negotiable rules:
- **Production Readiness**: Deliver robust, production-ready code with complete error handling, safe lifecycles, defensive guards, and zero console spam.
- **Contract & Dependency Integrity**:
  - Eliminate loose or magic string literals; use strongly-typed TypeScript `enum`s or string literal unions in designated types modules.
  - Pinned dependencies only: `package.json` must strictly use exact versions (never dynamic ranges like `^`, `~`, or `*`).
- **Signal-over-Noise**: Maintain one clear, primary path per task; eliminate redundant status banners, duplicated triggers, and unnecessary UI noise.

## Task & Instruction Routing
- **Every Code Modification**: Before creating or modifying code, you MUST follow the 5-phase procedure in [docs/ISSUE_WORKFLOW.md](./docs/ISSUE_WORKFLOW.md) (diagnose, plan non-breaking separation, implement, verify with lint/compile, clean check-in).
- **Architecture Trigger**: Read [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) whenever a task involves—or mid-flight evolves into—creating new services, cross-domain contracts, data persistence, or introducing new boundaries.
- **Instruction Trigger**: Read [docs/INSTRUCTION_AUTHORING.md](./docs/INSTRUCTION_AUTHORING.md) strictly when adding or modifying agent rules, keeping root instructions minimal and offloading specialized workflows to targeted task files.


