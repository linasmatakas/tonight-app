# Architecture & Holistic Engineering Guidelines

This document outlines the core architectural standards, module boundaries, and self-check questions for all feature additions, refactors, and bug fixes.

---

## 1. Holistic Principles

### Modular Separation & Service Boundaries
- Avoid monolithic files and mixing different domains; decompose logic into focused, single-responsibility modules (e.g., domain-specific API services and centralized storage abstractions).

### Interaction Density & Input Fidelity
- Retain granular, user-authored inputs (e.g., custom home spaces or venue notes) with defensive length constraints instead of prematurely collapsing them into generic preset buckets.
- Avoid competing secondary actions in compact micro-flows (e.g., autocomplete popovers, inline filters).

### Temporal State & Entity Lifecycles
- Accurately represent entity lifecycles: past, expired, or read-only entities must render static indicators instead of active interaction buttons (e.g., no interactive `+1` on concluded plans).

---

## 2. Architecture Self-Check (Guiding Questions)

Before and during implementation, evaluate changes against these 4 guiding questions:

### 1. State & Contract Ownership
* *Is this state local, contextual, or persisted?*
* *Are domain `enum`s and discriminated unions used consistently to prevent silent typing drift and contract mismatches across components?*

### 2. Side-Effect & Overlay Safety
* *Does any modal, drawer, or scroll-lock mechanism guarantee a reachable exit path and proper teardown on unmount?*
* *Are listeners and DOM side-effects cleaned up safely without leaving the window trapped or unscrollable?*

### 3. Workflow & Component Density
* *Is every interactive control providing unique value without duplicating another action in the same view?*
* *Are complex modal or feed views decomposed into focused, single-responsibility sub-components?*

### 4. Data Fidelity & Boundary Constraints
* *Are user inputs validated, defensively bounded with character limits, and preserved without premature fallbacks?*
* *Do API routes and client contexts handle empty, error, and loading states gracefully?*

