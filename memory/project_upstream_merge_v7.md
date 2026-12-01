---
name: project_upstream_merge_v7
description: "Fork was merged with upstream tsoa 7.0.0-rc.0; what the fork still carries and how to run lerna on this machine"
metadata:
  type: project
---

On 2026-12-01 the fork was merged with upstream `lukeautry/tsoa` master (7.0.0-rc.0) on branch `chore/merge-upstream-master`. Upstream supports TypeScript 6 and rewrote the type resolver (`metadataGeneration/typeResolver/`), so the earlier Namecheap TS 6 patches in `typeResolver.ts` and `specGenerator2.ts` were dropped. The fork now carries only: the `@namecheap/*` package rename, the `securityGenerator` hook, `customDecoratorProcessors`, `AsExpression`/`BinaryExpression` in `initializer-value.ts`, and raw-JSON `compilerOptions` normalisation in `MetadataGenerator`. `AGENTS.md` lists them.

**Why:** The user asked to prefer upstream code wherever it covers a fork change, and to keep the fork diff small.

**How to apply:** On the next upstream merge, take the upstream tree, re-apply the rename with sed (all files except `yarn.lock`), then re-apply the changes listed in `AGENTS.md`. Do not resolve the rename conflicts by hand.

Local environment: `/Users/spd/src/nx.json` exists in the parent directory, and lerna 10 (nx-based) takes it as the workspace root and fails with `ProjectsWithNoNameError`. Run yarn/lerna commands with `NX_WORKSPACE_ROOT_PATH=/Users/spd/src/tsoa NX_DAEMON=false`. The clone was shallow; it was unshallowed with `git fetch --unshallow upstream`.
