# Commit Message Guidelines

All Git commit messages in this repository must follow the Conventional Commits specification with detailed, scannable body descriptions.

## 1. Structure

Every commit message consists of a **header**, an optional **blank line**, and a **bulleted description** highlighting the key aspects of the change:

```
<type>(<scope>): <concise title summarizing problems solved or capabilities added>

- Summary of problem solved or primary objective
- Additions / creations (new components, endpoints, utilities, or types, if applicable)
- Migrations / replacements (upgraded patterns or refactored interfaces, if applicable)
- Removals / deprecations (obsolete code or dead workarounds removed, if applicable)
```

---

## 2. Commit Title (Header)

- Format: `<type>(<scope>): <summary>`
  - `<type>`: `fix`, `feat`, `refactor`, `style`, `docs`, `perf`, `test`, `chore`
  - `<scope>`: Component, layer, or domain name (e.g. `ui`, `auth`, `api`, `storage`, `places`)
  - `<summary>`: Lowercase, imperative mood ("add", "fix", "standardize", NOT "added" or "fixing"). No trailing period.
- **Content Guidelines**:
  - State the core problem solved or primary feature delivered.
  - Highlight major components or capabilities introduced.
  - Example: `fix(ui): resolve cursor pointer affordances and extract selection primitives`

---

## 3. Commit Body (Description)

The commit body should provide clear, scannable bullet points detailing the change. Include relevant sections as applicable:

1. **Problem Solved / Objective**:
   - The core issue or requirement addressed (e.g., race conditions, layout clumping, missing validation).
2. **Additions** *(if applicable)*:
   - New modules, UI primitives, endpoints, schemas, or hooks created.
3. **Replacements & Migrations** *(if applicable)*:
   - Existing patterns or components upgraded or substituted.
4. **Removals & Deprecations** *(if applicable)*:
   - Redundant code, obsolete properties, or temporary workarounds eliminated.

For small, single-purpose commits (e.g., minor docs, chore dependency pins), 1–2 concise bullet points explaining the motivation and change are sufficient.

---

## 4. Reference Example

```
fix(ui): resolve cursor pointer affordances and extract selection primitives

- Resolved cursor pointer affordances on buttons, selects, and toggle switches
- Fixed SegmentedControl layout clumping when fullWidth is enabled
- Added IconButton primitive with built-in cursor, focus styling, and accessibility
- Added SelectableItem primitive supporting card, chip, and tile variants
- Replaced ad-hoc raw buttons in Modal, AddActivityModal, NotificationModal, ScopeFilterBar, TonightDashboardMap, VenuePickerWithMap, and SuggestionsPanel
- Replaced bespoke scope tab and sort buttons with SegmentedControl
- Removed duplicated inline selection state styles and manual cursor overrides across feature modals
```
