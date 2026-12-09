import { getInitializerValue } from '@namecheap/tsoa-cli/metadataGeneration/initializer-value';
import { expect } from 'chai';
import 'mocha';
import { createProgram, isVariableStatement, type Expression } from 'typescript';

// [namecheap] Expression forms the fork resolves on top of upstream.
describe('getInitializerValue', () => {
  const fixture = './fixtures/initializerValue/values.ts';
  const program = createProgram([fixture], {});
  const typeChecker = program.getTypeChecker();
  const initializers = new Map<string, Expression | undefined>();

  for (const statement of program.getSourceFile(fixture)!.statements) {
    if (isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        initializers.set(declaration.name.getText(), declaration.initializer);
      }
    }
  }

  const valueOf = (name: string) => getInitializerValue(initializers.get(name), typeChecker);

  it('should evaluate multiplication and division of numbers', () => {
    expect(valueOf('product')).to.equal(900);
    expect(valueOf('quotient')).to.equal(15);
  });

  it('should return undefined for division by zero and for other operators', () => {
    expect(valueOf('divisionByZero')).to.equal(undefined);
    expect(valueOf('sum')).to.equal(undefined);
  });

  it('should unwrap type assertions', () => {
    expect(valueOf('asConstObject')).to.deep.equal({ limit: 100, slidingWindowSec: 900 });
    expect(valueOf('asConstArray')).to.deep.equal(['a', 'b']);
  });
});
