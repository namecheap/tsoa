---
'@namecheap/tsoa-cli': patch
---

Publish a branded primitive (`string & { _brand: 'Name' }`, `number & { _brand: 'Name' }`) as its primitive instead of an intersection that no value satisfies. This is the fix of 6.6.3, applied to the type resolver of 7.x.
