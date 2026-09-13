# Commit Message Guidelines

All Git commit messages in this repository must follow the Conventional Commits specification with detailed, scannable body descriptions.

## 1. Structure

Every commit message consists of a **header**, an optional **blank line**, and a **structured bulleted body**:

```
<type>(<scope>): <concise title summarizing problems solved and additions>

- Problem solved / core fix
- What was added / created (new components, helpers, primitives, types)
- What was replaced or migrated
- What was removed or deprecated
```

---

## 2. Commit Title (Header)

- Format: `<type>(<scope>): <summary>`
  - `<type>`: `fix`, `feat`, `refactor`, `style`, `docs`, `perf`, `test`, `chore`
  - `<scope>`: Component or domain name (e.g. `ui`, `feed`, `auth`, `map`, `notifications`)
  - `<summary>`: Lowercase, imperative mood ("add", "fix", "standardize", NOT "added" or "fixing"). No period at the end.
- **Content Requirements**:
  - State **what problems were solved**.
  - Highlight **major capabilities or components introduced**.
  - Example: `fix(ui): resolve cursor pointer affordances and extract selection primitives`

---

## 3. Commit Body (Description)

The body must explicitly detail the four key facets of the change:

1. **Problems Solved / Fixes**:
   - Specific root causes addressed (e.g., layout collisions, missing cursor affordance, race conditions).
2. **Additions / Creations**:
   - New components, UI primitives, endpoints, schemas, or hooks created (e.g., `IconButton`, `SelectableItem`).
3. **Replacements / Migrations**:
   - What existing elements or patterns were upgraded or replaced (e.g., replaced ad-hoc `<button>` elements with `<SelectableItem>`, replaced custom tabs with `<SegmentedControl>`).
4. **Removals / Deprecations**:
   - Duplicated styles, obsolete props, temporary workarounds, or legacy markup removed.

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
