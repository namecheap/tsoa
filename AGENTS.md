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

### 1. Pluggable Security Hook

**Files:** `packages/cli/src/metadataGeneration/metadataGenerator.ts`, `controllerGenerator.ts`, `methodGenerator.ts`, `securityGenerator.ts`

Added `MetadataGeneratorOptions` with an optional `securityGenerator` callback:

```ts
type SecurityGenerator = (node: ClassDeclaration | MethodDeclaration, typeChecker: TypeChecker, inheritedSecurities?: Tsoa.Security[]) => Tsoa.Security[]
```

When provided, both `ControllerGenerator.getSecurity()` and `MethodGenerator.getSecurity()` short-circuit to call it instead of reading `@Security` / `@NoSecurity` decorators. Lets callers implement custom security extraction logic entirely from outside tsoa.

---

### 2. Custom Decorator Extension System (NodeDecoratorProcessor)

**Files:** `packages/cli/src/metadataGeneration/methodGenerator.ts`, `packages/cli/src/metadataGeneration/types/nodeDecoratorProcessor.ts`

Added `customDecoratorProcessors: Record<string, NodeDecoratorProcessor>` to `MetadataGeneratorOptions`. After building method metadata, `MethodGenerator` loops over registered processors, finds matching decorators on the AST node, and calls:

```ts
interface DecoratorProcessorContext { methodObject: Tsoa.Method; decoratorArguments: any[] }
type NodeDecoratorProcessor = (context: DecoratorProcessorContext) => void
```

The processor mutates `methodObject` in-place (e.g. pushing to `extensions` for OpenAPI `x-*` fields). Errors include the AST node in `GenerateMetadataError` for better diagnostics. Decorator arguments are resolved via `getInitializerValue` in `initializer-value.ts`.

---

### 3. Decorator Argument Resolution in `initializer-value.ts`

**File:** `packages/cli/src/metadataGeneration/initializer-value.ts`

Extended `getInitializerValue` to handle more expression forms when reading decorator arguments at compile time:

- **Named import aliases** (`import { cfg } from './x'; @Dec(cfg)`) — follows the import alias chain via `getAliasedSymbol`
- **`as const` / type assertions** — handles `AsExpression` (`x as const`), unwrapping it to evaluate the inner expression
- **Arithmetic expressions** — handles `BinaryExpression` for `*` and `/` operators (e.g. `15 * 60` evaluates to `900`)
- **`ImportSpecifier`** — refactored into a shared `getImportSpecifierValue` helper to avoid duplication

---

### 4. TypeScript v6 Compatibility

**Files:** `packages/cli/src/metadataGeneration/typeResolver.ts`, `packages/cli/src/swagger/specGenerator2.ts`, `packages/cli/src/metadataGeneration/metadataGenerator.ts`

#### `typeResolver.ts`

- **`getTypeOfSymbol` instead of `getTypeOfSymbolAtLocation`** — TS v6 removed `getTypeOfSymbolAtLocation`; replaced with `getTypeOfSymbol` when resolving object property types.
- **Optional property `undefined` stripping** — TS v6's `getTypeOfSymbol` includes `undefined` in the returned union for optional properties. The code now strips it before calling `typeToTypeNode`, so optional enum properties don't fall through the union path.
- **Synthetic union member matching** — When a union `TypeNode` has `pos === -1` (synthetic, produced by `typeToTypeNode`), member order may differ from the semantic union's `.types`. Members are now matched by `TypeFlags` (Undefined / Null / other) instead of position. The semantic union is flattened (`Alias | null` is `'a' | 'b' | null`), so the single non-nullish member gets `getNonNullableType(referencer)` (all of the alias's values), and when there are several non-nullish members none of them gets a referencer (as upstream). Picking one constituent made an alias first reached through `Omit`/`Pick` publish with one enum value, cached for the whole spec.
- **`SymbolFlags.TypeParameter` fix** — `symbol.getFlags()` returns `SymbolFlags`, not `TypeFlags`; corrected the flag constant used for generic `keyof T` detection.
- **`isMappedTypeNode` guard** — When resolving indexed access types, skip following `symbol.valueDeclaration.type` if the declaration is a mapped type node; TS v6 can produce mapped type declarations where the `.type` doesn't resolve correctly.
- **Built-in declaration filter** — The filter that drops declarations inside `node_modules/typescript` (to exclude lib types) now only applies when it leaves at least one declaration. TS v6 ships built-ins like `Error` with all declarations inside its own lib files, so the old filter would drop everything.
- **`this.referencer` fallback for synthetic type aliases** — When resolving a type alias on a synthetic `TypeNode` (`pos === -1`), the referencer is now `this.referencer` instead of `undefined`, preserving context through the synthetic node boundary.

- **Branded primitives** — `string & { _brand: 'Name' }` and `number & { _brand: 'Name' }` resolve to the primitive instead of an intersection, so the spec publishes a string or a number and the route validation accepts one. The shape is exact: two members, one a string or a number, the other an object with the one property `_brand` typed as one string literal. Any other intersection is unchanged.

#### `specGenerator2.ts`

- **`T | undefined` collapsing** — When a union reduces to a single non-undefined type (i.e. `T | undefined`), the underlying type is returned directly instead of generating a Swagger union. Optionality is expressed via the `required` array, not the type.

#### `metadataGenerator.ts`

- **Raw `compilerOptions` normalisation** — Added `resolveCompilerOptions()` which runs options through `convertCompilerOptionsFromJson` before every `createProgram` call. Callers (e.g. host apps) often pass string values (`target: 'ES2020'`) from JSON config; TypeScript's `createProgram` requires numeric enum values.
