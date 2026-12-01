import { Get, Route, Security } from '@namecheap/tsoa-runtime';

@Route('ProtoObject')
export class ProtoObjectController {
  @Security({ __proto__: [] })
  @Get()
  public get(): string {
    return 'anonymous';
  }
}
