# Commit Message Guidelines

All Git commits must follow Conventional Commits with a concise header and scannable bulleted body.

## Format
```
<type>(<scope>): <lowercase imperative summary without trailing period>

- <concise bullet describing problem solved, additions, replacements, or removals>
```

- **`<type>`**: `fix`, `feat`, `refactor`, `style`, `docs`, `perf`, `test`, `chore`.
- **`<scope>`**: Component, layer, or domain (e.g., `ui`, `auth`, `api`, `shell`, `config`).
- **Body**: Include 1–2 bullets for small single-purpose commits; for larger commits, list relevant bullets covering problems solved, additions, replacements/migrations, and removals.

## Example
```
fix(ui): resolve cursor pointer affordances and extract selection primitives

- Added IconButton and SelectableItem primitives with consistent focus and cursor affordances
- Replaced ad-hoc raw buttons and scope tabs across feature modals with shared primitives
- Removed duplicated inline selection styles and manual cursor overrides
```
