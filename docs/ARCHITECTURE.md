# Architecture & Holistic Engineering Guidelines

This document outlines the core architectural standards and self-check questions for all feature additions, refactors, and bug fixes.

---

## 1. Holistic Principles

### Contract Integrity (TypeScript Enums & Discriminators)
- Centralize all domain identifiers, modal keys, workflow scopes, and filter parameters in TypeScript `enum`s or strongly-typed discriminated unions in `src/types.ts`.
- Eliminate ad-hoc raw string literals (`'city'`, `'home'`, `'auth'`) across component props, context handlers, and store dispatches.
- Ensure any dispatched discriminator is fully handled across registries (e.g., `MODAL_REGISTRY`), routing branches, and view containers.

### Modular Separation & Service Boundaries
- Avoid monolithic files and mixing different domains; decompose logic into focused, single-responsibility modules (e.g., domain-specific API services and centralized storage abstractions).

### Signal-over-Noise in Workflows
- Maintain **one clear, primary path** per user task.
- Eliminate duplicate external links (e.g., redundant map URLs), competing actions, or unnecessary status banners in micro-flows and autocomplete dropdowns.
- Retain specific user inputs (e.g., custom home spaces/nooks) instead of collapsing into generic defaults, paired with defensive length constraints.

### Temporal State & Interaction Accuracy
- Accurately represent entity lifecycles: past, expired, or read-only entities must render static indicators instead of active interaction buttons (e.g., no interactive `+1` on concluded plans).

---

## 2. Architecture Self-Check (Guiding Questions)

Before and during implementation, evaluate changes against these 4 guiding questions:

### 1. State & Contract Ownership
* *Is this state local, contextual, or persisted?*
* *Are domain `enum`s used consistently to prevent silent typing drift and contract mismatches across components?*

### 2. Side-Effect & Overlay Safety
* *Does any modal, drawer, or scroll-lock mechanism guarantee a reachable exit path and proper teardown on unmount?*
* *Are listeners and DOM side-effects cleaned up safely without leaving the window trapped or unscrollable?*

### 3. Workflow & Component Density
* *Is every interactive control providing unique value without duplicating another action in the same view?*
* *Are complex modal or feed views decomposed into focused, single-responsibility sub-components?*

### 4. Data Fidelity & Boundary Constraints
* *Are user inputs validated, defensively bounded with character limits, and preserved without premature fallbacks?*
* *Do API routes and client contexts handle empty, error, and loading states gracefully?*
