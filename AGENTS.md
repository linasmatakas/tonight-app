# Agent Instructions

## Architecture & Holistic Principles
All code modifications, refactors, and bug fixes must adhere to the holistic principles and self-check questions in [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md):
- **Contract Integrity**: Centralize domain types/enums; eliminate loose strings.
- **Signal-over-Noise**: Maintain one clear, primary path per task; avoid duplicate links or redundant status headers in micro-flows.
- **Architecture Self-Check**: Verify state ownership, overlay safety, workflow density, and data bounds.

## Issue Fixing Workflow
When diagnosing or fixing an issue, bug, or error, strictly adhere to the instructions in [docs/ISSUE_WORKFLOW.md](./docs/ISSUE_WORKFLOW.md):

1. **Branch Creation**: Ensure workspace is clean, then `git checkout -b fix/<short-descriptive-slug> main`.
2. **Implement & Verify**: Make surgical edits; verify via `tsc --noEmit` and build before proceeding.
3. **Structured Explanation**: Explain Root Cause, Conflict Analysis, Resolution, and Observations.
4. **Commit Changes**: Stage changes and commit with Conventional Commits following [docs/COMMIT_CONVENTIONS.md](./docs/COMMIT_CONVENTIONS.md), detailing problems solved, additions, replacements, and removals.
5. **Approval Gate & Merge**: **DO NOT** merge into `main` automatically. Ask the user for approval first. Once approved, `git checkout main`, `git merge --squash fix/<slug>`, run verification, commit using the full structured format from [docs/COMMIT_CONVENTIONS.md](./docs/COMMIT_CONVENTIONS.md), and `git branch -D fix/<slug>`.

