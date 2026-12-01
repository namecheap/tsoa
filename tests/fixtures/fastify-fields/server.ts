import { FormField, Post, Route } from '@namecheap/tsoa-runtime';

@Route('fields')
export class FastifyFieldsController {
  @Post()
  public submit(@FormField('a') value: string): string {
    return value;
  }
}
