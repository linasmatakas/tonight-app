# Instruction Authoring Guidelines

Rules for adding, modifying, or organizing agent instructions:

- **Zero Duplication**: Ensure each directive is unique; never repeat rules within or across files.
- **Conflict-Free**: Verify compatibility with all existing rules to prevent contradictions.
- **Maximum Conciseness**: Express rules in minimal, unambiguous phrasing without fluff.
- **Broad Applicability**: Formulate directives as general principles; avoid referencing specific files, symbols, or project entities unless strictly necessary.
- **Scope & Location Triage**:
  - Keep `AGENTS.md` lean: reserve it strictly for universal, project-wide invariants.
  - For specialized domains, workflows, or task-specific procedures, create a separate modular doc (e.g., in `docs/`) with clear activation criteria.
  - Read specialized instruction files on-demand only when matching specific task criteria, avoiding context bloat.
