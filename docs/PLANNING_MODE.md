# Planning Mode Guidelines

Procedures for interactive planning, option proposal, and decision gathering before implementation.

## Interactive Option Presentation
When presenting architectural directions, feature designs, categories, or scope choices:
- **Interactive Checkbox Syntax**: Always use standard markdown task checkboxes (`- [ ]`) because Markdown renderers only render `- [ ]` as interactive clickable boxes (plain `( )` renders as inert text).
- **Multi-Select Categories**: Explicitly label as `(Select all that apply)`:
  ```markdown
  ### Feature Set (Select all that apply)
  - [ ] Option A: Description of choice
  - [ ] Option B: Description of choice
  - [ ] Option C: Description of choice
  ```
- **Single-Select Categories (Mutually Exclusive)**: Explicitly label as `(Choose one)` using standard `- [ ]` checkboxes:
  ```markdown
  ### Architectural Approach (Choose one)
  - [ ] Approach 1: Lightweight client-side state
  - [ ] Approach 2: Server-backed persistent caching
  ```
- **Grouping**: Group choices logically under clear, bold category headers with short trade-off notes.

## Workflow Execution
1. **Diagnose & Frame**: Clearly define the objective and any constraints.
2. **Present Choices**: Lay out options using labeled `- [ ]` checkboxes without preemptively writing code.
3. **User Selection Gate**: Await user checkbox selection and accompanying comments before executing.
4. **Transition to Execution**: Once decisions are confirmed, transition to the modification workflow in `docs/ISSUE_WORKFLOW.md`.
