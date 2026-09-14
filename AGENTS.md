# Agent Instructions

## Core Engineering Invariants
All modifications, refactors, and implementations must satisfy these non-negotiable rules:
- **Production Readiness**: Deliver robust, production-ready code with complete error handling, safe lifecycles, defensive guards, and zero console spam.
- **Contract & Dependency Integrity**:
  - Eliminate loose or magic string literals; use strongly-typed TypeScript `enum`s or string literal unions in designated types modules.
  - Pinned dependencies only: `package.json` must strictly use exact versions (never dynamic ranges like `^`, `~`, or `*`).
- **Signal-over-Noise**: Maintain one clear, primary path per task; eliminate redundant status banners, duplicated triggers, and unnecessary UI noise.
- **Architectural Standards**: Strictly follow [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for domain-bounded modularity, layer purity, predictable result contracts (no control flow by exception), and pre-completion self-checks.
- **Issue Fixing Workflow**: Strictly adhere to the mandatory 5-phase procedure in [docs/ISSUE_WORKFLOW.md](./docs/ISSUE_WORKFLOW.md) for any bug fix, diagnosis, or refactor.


