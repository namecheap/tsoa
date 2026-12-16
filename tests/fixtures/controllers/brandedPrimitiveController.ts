import { Body, Controller, Post, Route } from '@namecheap/tsoa-runtime';

/** The id of an order. */
export type OrderId = string & { readonly _brand: 'OrderId' };
export type OrderLine = number & { readonly _brand: 'OrderLine' };

export type TwoPropertyBrand = string & { readonly _brand: 'TwoPropertyBrand'; readonly unit: string };
export type LooseBrand = string & { readonly _brand: string };
export type OtherNameBrand = string & { readonly __tag: 'OtherNameBrand' };
export type BrandedObject = { value: string } & { readonly _brand: 'BrandedObject' };

export interface BrandedPrimitiveOrder {
  id: OrderId;
  line: OrderLine;
  inline: string & { readonly _brand: 'Inline' };
  twoProperties?: TwoPropertyBrand;
  loose?: LooseBrand;
  otherName?: OtherNameBrand;
  object?: BrandedObject;
}

/**
 * A branded primitive is a string or a number for the reader of the spec and for the validation of the routes.
 * Any other intersection stays an intersection.
 */
@Route('BrandedPrimitive')
export class BrandedPrimitiveController extends Controller {
  @Post()
  public async save(@Body() order: BrandedPrimitiveOrder): Promise<BrandedPrimitiveOrder> {
    return order;
  }
}
