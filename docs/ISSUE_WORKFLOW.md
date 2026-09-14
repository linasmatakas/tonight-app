# Issue Fixing Workflow

When tasked with diagnosing or fixing an issue, bug, or error, strictly adhere to the following 5-phase procedure:

## 1. Branch Creation
- Before making any code edits, ensure the workspace is clean (`git status`).
- Create and switch to an issue-specific branch off `main`:
  ```bash
  git checkout -b fix/<short-descriptive-slug> main
  ```

## 2. Implement & Verify Fix
- Implement minimal, surgical code edits to resolve the problem.
- Verify the fix by running full linting and build validation (`npm run lint` and `npm run build` or `compile_applet`).
- Ensure no secondary regressions, build errors, or console warnings are introduced.

## 3. Explain Findings
Provide a structured diagnostic breakdown before asking for merge approval:
- **Root Cause**: Detailed explanation of why the issue happened.
- **Conflict Analysis**: Assessment of whether previous edits or recent refactors clashed or contributed.
- **Resolution**: What was changed and why it resolves the issue cleanly.
- **Observations**: Any edge cases discovered, potential future risks, or relevant performance considerations.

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
- Upon explicit user approval, merge via squash (zero merge commits, staging all changes for a clean single commit on `main` following [COMMIT_CONVENTIONS.md](./COMMIT_CONVENTIONS.md)):
  ```bash
  git checkout main
  git merge --squash fix/<slug>
  npm run lint
  git commit -m "<type>(<scope>): <problems solved and additions>" -m "- Problems solved" -m "- What was added/created" -m "- What was replaced" -m "- What was removed"
  git branch -D fix/<slug>
  ```
- Return to `main` with a clean working tree.
