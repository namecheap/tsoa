import { Get, QueryParam, Route } from '@namecheap/tsoa-runtime';

@Route('InvalidPatterns')
export class InvalidParameterPatternController {
  /** @pattern value `^a\` b$` Invalid value */
  @Get()
  public get(@QueryParam() value: string): void {}
}
