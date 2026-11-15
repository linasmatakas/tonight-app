# Code Modification Workflow

When tasked with creating or modifying code (features, bug fixes, or refactors), strictly adhere to the following 5-phase procedure:

## 1. Branch Creation
- Before making any code edits, ensure the workspace is clean (`git status`).
- Create and switch to a task-specific branch off `main`:
  ```bash
  git checkout -b <type>/<short-descriptive-slug> main
  ```
  *(where `<type>` is `feat`, `fix`, or `refactor`)*

## 2. Implement & Verify
- Implement minimal, surgical code edits aligned with task requirements.
- Verify changes by running full validation (`npm run lint`, `npm test`, and `npm run build` or `compile_applet`). Run `npm run build-storybook` only when explicitly requested or when Storybook is explicitly in scope.
- Resolve test, lint, and boundary/contract/dead-code failures at their root cause—never by weakening assertions, adding ignore/suppression rules, or skipping checks (report suspected false positives for approval instead).
- Ensure no secondary regressions, build errors, or console warnings are introduced.

## 3. Explain Findings
Provide a structured technical breakdown before asking for merge approval:
- **Root Cause / Context**: Detailed explanation of the underlying problem or architectural context.
- **Conflict Analysis**: Assessment of whether existing patterns or recent edits clash.
- **Resolution**: What was changed, created, or decoupled, and why it satisfies the requirements.
- **Verification Findings**: If `npm test`, lint, or build checks caught any issues during verification, explicitly state what was caught and how it was fixed (or note any suspected false positive).
- **Observations**: Any edge cases discovered, potential risks, or performance considerations.

## 4. Commit Changes
- Stage the modified files and commit using Conventional Commits, adhering to [COMMIT_CONVENTIONS.md](./COMMIT_CONVENTIONS.md):
  ```bash
  git add <modified-files>
  git commit -m "<type>(<scope>): <problems solved and additions>" -m "- Problems solved" -m "- What was added/created" -m "- What was replaced" -m "- What was removed"
  ```

## 5. Approval Gate & Merge
- **DO NOT** merge into `main` automatically.
- Prompt the user explicitly for review and approval:
  > *"Would you like me to merge this branch into `main`?"*
- Upon explicit user approval, merge cleanly into `main`:
  ```bash
  git checkout main
  git merge --squash <type>/<slug>
  npm run lint
  git commit -m "<type>(<scope>): <summary>"
  git branch -D <type>/<slug>
  ```
- Return to `main` with a clean working tree.
