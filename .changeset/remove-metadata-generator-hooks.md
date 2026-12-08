---
'@namecheap/tsoa-cli': major
---

Merge upstream tsoa 7.0.0-rc.0 and remove the fork-only hooks of `MetadataGenerator`.

- `MetadataGenerator` no longer takes the eighth constructor argument (`MetadataGeneratorOptions` with `securityGenerator` and `customDecoratorProcessors`). Apply that logic to the result of `Generate()` instead.
- `MetadataGenerator` no longer accepts raw JSON `compilerOptions` such as `target: 'ES2020'`. Convert them with `ts.convertCompilerOptionsFromJson` first.
