# Agent Instructions

## Core Engineering Invariants
All modifications, refactors, and implementations must satisfy these non-negotiable rules:
- **Production Readiness**: Deliver robust, production-ready code with complete error handling, safe lifecycles, defensive guards, and zero client console spam (server-side logging is permitted).
  - On-Demand Subsystems: Initialize background workers, push managers, and permission-bound listeners strictly on user action—never in root entry points (`main.tsx`, `App.tsx`).
- **Contract & Dependency Integrity**:
  - Pinned versions: Exact versions only in `package.json` (never `^`, `~`, or `*`).
  - No loose literals: Use strongly-typed TypeScript `enum`s or string unions in designated modules.
  - No `null`: Strictly use `undefined` and optional fields (`?`) for absence.
  - Leading spreads: Place JSX and object spreads (`{...rest}`, `{...controlProps}`, `{...form.getField('name')}`) first so explicit props below safely override spread defaults.
- **Signal-over-Noise**: Maintain one clear, primary path per task; eliminate redundant status banners, duplicated triggers, and unnecessary UI noise.
  - Targeted Element IDs: Apply HTML `id` attributes strictly when actively targeted or referenced by scripting, styling, or accessibility controls.
  - Execution Singularity: Never implement client polling, interval timers, or simulation loops for tasks handled by a backend service.
  - No Mock Fallbacks: Reflect platform permission states directly in UI; never simulate denied or unsupported browser capabilities with in-app toasts.
  - Dead Code Elimination: Immediately delete orphaned files, unmounted components, unused exports, and commented-out code when replacing functionality.

## Task & Instruction Routing
- **Every Code Modification**: Before creating or modifying code, you MUST follow the 5-phase procedure in [docs/ISSUE_WORKFLOW.md](./docs/ISSUE_WORKFLOW.md) (diagnose, plan non-breaking separation, implement, verify with lint/test/compile, clean check-in).
- **Architecture Trigger**: Read [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) whenever a task involves—or mid-flight evolves into—creating new services, cross-domain contracts, data persistence, or introducing new boundaries.
- **Instruction Trigger**: Read [docs/INSTRUCTION_AUTHORING.md](./docs/INSTRUCTION_AUTHORING.md) strictly when adding or modifying agent rules, keeping root instructions minimal and offloading specialized workflows to targeted task files.
- **Utils Trigger**: Read [docs/UTILS.md](./docs/UTILS.md) whenever creating, modifying, or refactoring utility functions.
- **Services Trigger**: Read [docs/SERVICES.md](./docs/SERVICES.md) whenever creating, modifying, or refactoring service modules or subsystem boundaries.
- **Forms Trigger**: Read [docs/FORMS.md](./docs/FORMS.md) whenever creating, modifying, or refactoring forms, validation schemas, or form UI controls.
- **Styling Trigger**: Read [docs/STYLING.md](./docs/STYLING.md) whenever creating or modifying theme tokens, CSS files, UI primitives, or component Tailwind styling.
- **Container Verification Trigger**: Read [docs/LINUX_SANDBOX_VERIFICATION.md](./docs/LINUX_SANDBOX_VERIFICATION.md) whenever running lint, tests, or builds inside a Linux container over a Windows-mounted workspace.
