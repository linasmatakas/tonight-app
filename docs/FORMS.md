# Form & Control Invariants

All forms, validation schemas, and `src/ui/forms` controls must adhere to these rules:

- **Schema-Driven Single Source**: Define all validation rules, `required` states, and `maxLength` constraints in Zod schemas consumed by `useAppForm`. Never duplicate schema constraints manually in JSX props unless overriding dynamically.
- **Render Isolation**: Bind controls via `{...form.getField('fieldName')}`. Never subscribe a parent form container to all values; use `form.useFieldValue('fieldName')` strictly when parent layout branches on a field, and pass `form.getFieldStore('fieldName')` (consumed via `useFormFieldValue`) to isolated child subcomponents.
- **Cascading Resets**: Use `onCustomChange` in `form.getField` paired with `form.resetDependentFields` to clear dependent values, touched states, and errors when a parent field changes.
- **Control Contract**: Every form control primitive in `src/ui/forms` must partition props and ARIA semantics via `useFormFieldProps` and delegate layout, labels, hints, character counts, and errors to `FormFieldWrapper`.
- **Non-Redundant Field Copy**: Never repeat label rules, optionality, or validation-enforced constraints in placeholders or helper hints.
