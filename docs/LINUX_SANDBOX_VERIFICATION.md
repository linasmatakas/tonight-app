# Linux Sandbox Verification Runner

Use this workflow when executing lint, tests, or production builds inside a Linux container against a Windows-mounted workspace whose `node_modules` contains `win32-x64` binaries and `.exe` shims.

## Invariants
- **Never run package-manager installs inside the Windows-mounted workspace**: Installing from Linux overwrites Windows native binaries and `.bin/*.exe` shims.
- **Git object cache on mounted repos**: If `git commit`, `git checkout`, or `git diff` fails with `invalid object` or `unable to read tree`, warm the mounted dentry cache (`ls .git/objects/?? >/dev/null`) and use Git plumbing (`git write-tree` + `git commit-tree` + `git update-ref`) as a fallback.
- **Isolate Linux dependencies on container overlay**: Run verification inside a container-local directory (e.g., `/home/agent/runner`).
- **Require both `bun` and `node` in `PATH`**: Install `bun` and `node` in user-space (e.g., `~/.bun/bin` and `~/.local/bin`) if missing; Vitest requires `node` for Zod/ESM-CJS interop.

## Procedure
1. **Sync project files** into the runner directory without `node_modules`, `.git`, or build outputs (clearing stale non-`node_modules` entries first):
   ```bash
   mkdir -p /home/agent/runner
   find /home/agent/runner -mindepth 1 -maxdepth 1 ! -name node_modules -exec rm -rf {} +
   tar --exclude=node_modules --exclude=.git --exclude=dist --exclude=storybook-static -cf - . | tar -xf - -C /home/agent/runner
   ```
2. **Install & verify** inside `/home/agent/runner`:
   ```bash
   cd /home/agent/runner
   bun install --frozen-lockfile
   bun run lint:all && bun run test && bun run prod:build
   ```
3. **Never copy generated artifacts back**: Keep `/home/agent/runner/node_modules`, `dist/`, and `vitest-results.json` isolated from the mounted repo unless explicitly requested.

## Headless Runtime Verification
When verifying live app flows or APIs end-to-end:
- **Run from `/home/agent/runner`**: Start the server against the runner copy so runtime artifacts never dirty the mounted workspace.
- **Headless, no screenshots by default**: Assert behavior via HTTP/API responses, DOM/accessibility queries, network status codes, and `console.error`/`pageerror` listeners; capture screenshots only when visual layout review is explicitly requested.
- **Zero unexpected errors & clean teardown**: Treat unexpected `console.error`, uncaught page errors, or unexpected 4xx/5xx responses as failures, and stop background servers when done.
