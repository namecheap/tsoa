import type { Tsoa } from '@namecheap/tsoa-runtime';

const PRIMITIVES: ReadonlyArray<Tsoa.Type['dataType']> = ['string', 'double', 'float', 'integer', 'long'];

/**
 * Namecheap fork: a branded primitive is `string & { _brand: 'Name' }` or `number & { _brand: 'Name' }`: exactly two
 * members, one of them a string or a number, the other an object with the one property `_brand` typed as one string
 * literal. The brand exists only for the compiler, so the schema of the type is the primitive. Any other intersection
 * is returned as it is.
 */
export function unbrandPrimitive(intersection: Tsoa.IntersectionType): Tsoa.Type {
  const { types } = intersection;
  if (types.length !== 2) {
    return intersection;
  }

  const primitive = types.find(type => PRIMITIVES.includes(type.dataType));
  const hasBrand = types.some(type => {
    if (type.dataType !== 'nestedObjectLiteral' || type.additionalProperties || type.properties.length !== 1) {
      return false;
    }
    const [property] = type.properties;
    return property.name === '_brand' && property.type.dataType === 'enum' && property.type.enums.length === 1 && typeof property.type.enums[0] === 'string';
  });

  return primitive && hasBrand ? primitive : intersection;
}
