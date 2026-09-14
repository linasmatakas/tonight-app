# Architecture & Holistic Engineering Guidelines

This document outlines the core architectural standards, module boundaries, and self-check questions for all feature additions, refactors, and bug fixes.

---

## 1. Holistic Principles

### Domain-Bounded Separation & Service Boundaries
- Avoid monolithic catch-all files (e.g., generic `types.ts`, `helpers.ts`, `errorHandler.ts`); decompose logic into focused, single-responsibility domain modules (e.g., domain-specific types, API services, and storage abstractions).
- Keep generic infrastructure layers (networking, cache engines, UI primitives) strictly domain-agnostic. Business rules, field resolution, and domain heuristics must be colocated within their respective domain folders.

### Predictable Result Contracts (No Control Flow by Exception)
- Service boundaries, repository methods, and asynchronous data hooks should return explicit, strongly-typed Result structures (`{ ok: true, data } | { ok: false, error }`) rather than relying on uncontrolled exceptions.
- Consumers (UI components, orchestrators, view models) must not require defensive `try/catch` wrapping for anticipated operational outcomes.

### Interaction Density & Input Fidelity
- Retain granular, user-authored inputs with defensive length and format constraints instead of prematurely collapsing them into coarse generic buckets.
- Avoid competing secondary actions in compact micro-flows and contextual popovers.

### Temporal State & Entity Lifecycles
- Accurately represent entity lifecycles: past, expired, or read-only entities must render static indicators instead of active interaction triggers. Ensure temporal bounds and state transitions are strictly reflected in the UI.

---

## 2. Architecture Self-Check (Guiding Questions)

Before and during implementation, evaluate changes against these 5 guiding questions:

### 1. State & Contract Ownership
* *Is this state local, contextual, or persisted?*
* *Are domain `enum`s and discriminated unions used consistently to prevent silent typing drift and contract mismatches across components?*
* *Are types grouped by domain responsibility rather than dumped into a global catch-all file?*

### 2. Layer Purity & Domain Colocation
* *Is generic infrastructure (e.g., HTTP clients, storage wrappers) free of entity-specific keywords or domain logic?*
* *Are business rules, validations, and field-error mappings located in their respective domain modules?*

### 3. Asynchronous Error & Result Design
* *Does this API or data bridge return a predictable Result contract rather than forcing consumers into `try/catch` boilerplate?*

### 4. Side-Effect & Overlay Safety
* *Does any modal, drawer, or scroll-lock mechanism guarantee a reachable exit path and proper teardown on unmount?*
* *Are listeners and DOM side-effects cleaned up safely without leaving the window trapped or unscrollable?*

### 5. Workflow & Component Density
* *Is every interactive control providing unique value without duplicating another action in the same view?*
* *Are complex modal or feed views decomposed into focused, single-responsibility sub-components?*

