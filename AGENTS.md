# Agent Instructions

## Core Engineering Invariants
All modifications, refactors, and implementations must satisfy these non-negotiable rules:
- **Production Readiness**: Deliver robust, production-ready code with complete error handling, safe lifecycles, defensive guards, and zero console spam.
- **Contract Integrity (No Loose Strings)**: Eliminate loose or magic string literals in code logic, state branching, and component variant props. Centralize all domain models, status states, action types, event names, modal keys, scopes, and UI variants into strongly-typed TypeScript `enum`s or string literal unions in designated types modules (plain text content like `title`, `placeholder`, and `aria-label` remain standard strings).
- **Strict Dependency Pinning**: `package.json` must strictly use exact pinned versions. Never use dynamic ranges (`^`, `~`, `*`) for dependencies, devDependencies, or plugins.
- **Signal-over-Noise**: Maintain one clear, primary path per task; eliminate redundant status banners, duplicated triggers, and unnecessary UI noise.
- **Architecture Self-Check**: Before finishing, verify state ownership, overlay safety, workflow density, and data bounds per [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Issue Fixing Workflow
When diagnosing or fixing any issue, bug, or error, you MUST strictly adhere to the mandatory 5-phase procedure in [docs/ISSUE_WORKFLOW.md](./docs/ISSUE_WORKFLOW.md) (isolated branch creation, verification via lint + build, diagnostic breakdown, approval gate, and squashed conventional commit).


