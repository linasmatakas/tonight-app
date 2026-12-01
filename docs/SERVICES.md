# Service Invariants

All modules in `src/services` and `src/domains/*/services` must adhere to these rules:

- **Headless Execution**: Zero coupling to the view layer—never import UI frameworks, components, hooks, state, or stores. Services must be capable of running in headless environments (Node.js, Web Workers, automated tests).
- **Module-Level Lifecycles**: Prefer standard ES module exports or typed namespace objects over class-based singleton boilerplate. Reserve classes for cases requiring dynamic multi-instance instantiation or driver polymorphism.
- **Subsystem & I/O Boundary**: Encapsulate external boundaries, protocol mechanics, and asynchronous browser APIs. The UI layer consumes services to interact with subsystems rather than directly orchestrating raw protocol or device mechanics.
- **On-Demand Subsystems**: Initialize background workers, push managers, and permission-bound listeners strictly on user action—never in root entry points.
- **Execution Singularity**: Never implement client polling, interval timers, or simulation loops for tasks handled by a backend service.
- **No Mock Fallbacks**: Reflect platform permission states directly; never simulate denied or unsupported browser capabilities with in-app toasts.
- **Single-Source Transport Success**: In network and API contracts, operational success is exclusively represented by the transport Result (`ApiResult.ok`). Avoid redundant `success: boolean` fields inside response payloads. Clean response contracts contain only domain entities or empty acknowledgment records.
