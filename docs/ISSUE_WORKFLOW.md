# Code Modification Workflow

When tasked with creating or modifying code (features, bug fixes, or refactors), strictly adhere to the following 5-phase procedure:

## 1. Branch Creation
- Ensure the workspace is clean (`git status`) and create a task-specific branch off `main`:
  ```bash
  git checkout -b <type>/<short-descriptive-slug> main
  ```
  *(where `<type>` is `feat`, `fix`, or `refactor`)*

## 2. Implement & Verify
- Implement minimal, surgical code edits aligned with task requirements.
- Verify changes with full validation (`bun run lint:all`, `bun run test`, and `bun run prod:build`). Run `bun run prod:build-storybook` only when explicitly requested or when Storybook is in scope.
- Resolve test, lint, and boundary/contract/dead-code failures at their root cause—never by weakening assertions, adding ignore/suppression rules, or skipping checks (report suspected false positives for approval instead).
- Before committing, self-review your diff against all applicable loaded docs.

## 3. Explain Findings
- Before asking for merge approval, concisely summarize what changed, why, and any notable risks or verification findings.

## 4. Commit Changes
- Stage modified files and commit following [COMMIT_CONVENTIONS.md](./COMMIT_CONVENTIONS.md).

## 5. Approval Gate & Merge
- **DO NOT** merge into `main` automatically.
- Prompt the user explicitly for review and approval:
  > *"Would you like me to merge this branch into `main`?"*
- Upon explicit user approval, squash-merge cleanly into `main`:
  ```bash
  git checkout main
  git merge --squash <type>/<slug>
  bun run lint:all
  git commit -m "<type>(<scope>): <summary>"
  git branch -D <type>/<slug>
  ```
- Return to `main` with a clean working tree.
