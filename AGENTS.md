# Namecheap TSOA Fork

## Overview

This is a Namecheap fork of [tsoa](https://github.com/lukeautry/tsoa) — a framework that generates OpenAPI specs and Express/Koa/Hapi route boilerplate from TypeScript controller classes and decorators. Packages are published under `@namecheap/` scope instead of the upstream `tsoa` scope.

## Monorepo Structure

```
packages/
  runtime/   @namecheap/tsoa-runtime  — decorators, interfaces, runtime validation helpers
  cli/       @namecheap/tsoa-cli      — metadata extraction, spec + route generation
  tsoa/      @namecheap/tsoa          — re-exports both; the package end-users install
tests/
  fixtures/  — controllers, services, models used by tests
  unit/      — unit tests (spec generation, metadata, templating)
  integration/ — full server integration tests (express, koa, hapi, inversify)
```

`tests` is a Yarn workspace sibling. Its `tsconfig.json` maps `@namecheap/tsoa-cli/*` and `@namecheap/tsoa-runtime/*` to the package source directories so tests run against unbuilt TypeScript.

## Architecture

### Two-Phase Code Generation

**Phase 1 — Metadata extraction** (`packages/cli/src/metadataGeneration/`):
`MetadataGenerator` creates a TypeScript `Program`, walks source files for classes decorated with `@Route`, and delegates to:
- `ControllerGenerator` → per-class metadata
- `MethodGenerator` → per-method metadata (params, responses, security, extensions)
- `ParameterGenerator` → per-parameter metadata
- `TypeResolver` → resolves TypeScript types to `Tsoa.Type` (handles generics, imports, aliases, enums, intersections)

The output is `Tsoa.Metadata` — a plain serializable object describing all controllers and a reference type map.

**Phase 2a — Spec generation** (`packages/cli/src/swagger/`):
`SpecGenerator2` / `SpecGenerator3` consume `Tsoa.Metadata` and emit a Swagger 2.0 or OpenAPI 3.0 JSON/YAML document.

**Phase 2b — Route generation** (`packages/cli/src/routeGeneration/`):
`RouteGenerator` consumes `Tsoa.Metadata` and renders one of three Handlebars templates (`express.hbs`, `koa.hbs`, `hapi.hbs`) to produce a routes file with runtime validation.

Both phases are triggered by `generateSpec` / `generateRoutes` / `generateSpecAndRoutes` in `packages/cli/src/module/`.

### Runtime Package

`packages/runtime/` contains only what ships to end-users at runtime:
- TypeScript decorators (`@Route`, `@Get`, `@Security`, `@Body`, etc.)
- Validation logic used in generated routes
- Type definitions (`Tsoa.*`, `Swagger.*`, `Config`)

It has no dependency on the CLI or TypeScript compiler API.

---

## Namecheap-Specific Source Code Changes

### Decorator Argument Resolution in `initializer-value.ts`

**File:** `packages/cli/src/metadataGeneration/initializer-value.ts`

Extended `getInitializerValue` to handle two more expression forms when reading decorator arguments at compile time:

- **`as const` / type assertions** — handles `AsExpression` (`x as const`), unwrapping it to evaluate the inner expression
- **Arithmetic expressions** — handles `BinaryExpression` for `*` and `/` operators (e.g. `15 * 60` evaluates to `900`)

Named imports (`import { cfg } from './x'; @Dec(cfg)`) are resolved by upstream code. `tests/unit/metadataGeneration/initializerValue.spec.ts` covers both forms.

### Branded Primitives in `typeResolver/brandedPrimitive.ts`

`string & { _brand: 'Name' }` and `number & { _brand: 'Name' }` resolve to the primitive instead of an intersection, so the spec publishes a string or a number and the route validation accepts one. The shape is exact: two members, one a string or a number, the other an object with the one property `_brand` typed as one string literal. Any other intersection is unchanged.

`unbrandPrimitive` lives in its own file and is called from the two places where `typeResolver/typeResolver.ts` builds an intersection. `tests/fixtures/controllers/brandedPrimitiveController.ts` and the `branded primitives` block of `tests/unit/swagger/schemaDetails3.spec.ts` cover it.

### Removed in 7.x

These fork-only features were removed. Do not bring them back on an upstream merge:

- The `securityGenerator` and `customDecoratorProcessors` options of `MetadataGenerator`. A caller applies the same logic to the metadata that `Generate()` returns.
- Conversion of raw JSON `compilerOptions` (`target: 'ES2020'`). `MetadataGenerator` takes parsed options, as upstream does. A caller that holds raw JSON converts it with `ts.convertCompilerOptionsFromJson` first.

---

## Upstream Sync

The fork was merged with upstream `7.0.0-rc.0` (2026-12-01). Upstream supports TypeScript 6 itself and replaced `typeResolver.ts` and the `transformer/` directory with `metadataGeneration/typeResolver/`, so the earlier Namecheap TypeScript 6 patches in the type resolver and `specGenerator2.ts` were dropped. The fork carries only the package rename, the `initializer-value.ts` change and the branded primitive change above. `tests/fixtures/controllers/constObjectEnumController.ts` keeps a regression test for const-object enums reached through `Omit`/`Pick`.

Releases use Changesets (see `.changeset/README.md` and `.github/workflows/release.yml`). The root `package.json` keeps upstream's `bump` and `deploy` scripts untouched, and adds `changeset` and `version-packages` after them. Do not release with `bump` or `deploy`: they push a version to `master` and publish from a local machine.

When merging upstream again: take the upstream tree, replace `@tsoa/runtime` and `@tsoa/cli` with `@namecheap/tsoa-runtime` and `@namecheap/tsoa-cli` in every file except `yarn.lock`, rename the `tsoa` package to `@namecheap/tsoa`, keep `repository` in the three package manifests pointing at `namecheap/tsoa` (npm trusted publishing rejects a package whose `repository.url` is not the publishing repo), and re-apply the `initializer-value.ts` change and the two `unbrandPrimitive` calls in `typeResolver/typeResolver.ts`.
