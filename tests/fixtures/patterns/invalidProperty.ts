import { Body, Post, Route } from '@namecheap/tsoa-runtime';

interface InvalidPatternBody {
  /** @pattern `^a\` b$` Invalid value */
  value: string;
}

@Route('InvalidPatterns')
export class InvalidPropertyPatternController {
  @Post()
  public create(@Body() body: InvalidPatternBody): void {}
}
