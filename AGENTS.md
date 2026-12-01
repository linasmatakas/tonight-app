# Agent Instructions

## Core Engineering Invariants
All modifications, refactors, and implementations must satisfy these non-negotiable rules:
- **Zero Client Console Spam**: Never leave `console.*` calls in client code (server-side logging is permitted).
- **Pinned Dependencies**: Exact versions only in `package.json` (never `^`, `~`, or `*`).
- **No Loose Literals**: Use strongly-typed TypeScript `enum`s or string unions in designated modules.
- **No `null` in App Code**: Use `undefined` and optional fields (`?`) for absence; normalize external `null` (APIs, JSON, DOM) to `undefined` at boundaries (allow `null` only where framework APIs require it, e.g., React refs or render returns).
- **Leading Spreads**: Place JSX and object spreads (`{...rest}`, `{...props}`) first so explicit props below safely override defaults.
- **No Commented-Out Code**: Delete commented-out code immediately when replacing functionality.

## Mandatory Instruction Routing
Before editing or executing in any matching scope, you **MUST** read and follow the corresponding doc:
- **Any code modification**: [docs/ISSUE_WORKFLOW.md](./docs/ISSUE_WORKFLOW.md) (5-phase branch, implement/verify, explain, commit, and approval-gated merge workflow).
- **Adding or editing `AGENTS.md` or `docs/**`**: [docs/INSTRUCTION_AUTHORING.md](./docs/INSTRUCTION_AUTHORING.md) — audit every change against all 5 rules before saving.
- **New boundaries, cross-domain contracts, persistence, or structural refactors**: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).
- **Utilities (`src/utils/**`, `src/domains/*/utils/**`)**: [docs/UTILS.md](./docs/UTILS.md).
- **Services, workers, browser/platform APIs, or subsystem boundaries (`src/services/**`, `src/domains/*/services/**`)**: [docs/SERVICES.md](./docs/SERVICES.md).
- **Forms, Zod form schemas, or `src/ui/forms/**`**: [docs/FORMS.md](./docs/FORMS.md).
- **Theme tokens, CSS, `#shared/ui` primitives, or component styling/markup**: [docs/STYLING.md](./docs/STYLING.md).
- **Deferred bugs / issue tracking**: Log open bugs in [docs/ISSUES_LOG_ACTIVE.md](./docs/ISSUES_LOG_ACTIVE.md); move fixed entries to [docs/ISSUES_LOG_RESOLVED.md](./docs/ISSUES_LOG_RESOLVED.md).
- **Running lint, tests, builds, or live runtime verification in a Linux container over a Windows-mounted workspace**: [docs/LINUX_SANDBOX_VERIFICATION.md](./docs/LINUX_SANDBOX_VERIFICATION.md).
