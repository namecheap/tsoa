# @namecheap/tsoa-cli

## 7.0.0-rc.1

### Major Changes

- 309cc42: Merge upstream tsoa 7.0.0-rc.0 and remove the fork-only hooks of `MetadataGenerator`.

  - `MetadataGenerator` no longer takes the eighth constructor argument (`MetadataGeneratorOptions` with `securityGenerator` and `customDecoratorProcessors`). Apply that logic to the result of `Generate()` instead.
  - `MetadataGenerator` no longer accepts raw JSON `compilerOptions` such as `target: 'ES2020'`. Convert them with `ts.convertCompilerOptionsFromJson` first.

### Patch Changes

- Publish a branded primitive (`string & { _brand: 'Name' }`, `number & { _brand: 'Name' }`) as its primitive instead of an intersection that no value satisfies. This is the fix of 6.6.3, applied to the type resolver of 7.x.
  - @namecheap/tsoa-runtime@7.0.0-rc.1
