import assert from 'node:assert/strict';
import { test } from 'node:test';
import ts from 'typescript';

test('losowanie pytań i dopasowanie wypowiedzi działają bez API przeglądarki', () => {
  // Kompilator sprawdza również zależności importowane przez oba moduły.
  const options: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2020,
    module: ts.ModuleKind.NodeNext,
    lib: ['lib.es2020.d.ts'],
    types: [],
    strict: true,
    noEmit: true,
  };
  const host = ts.createCompilerHost(options);
  const program = ts.createProgram(['src/questions.ts', 'src/matching.ts'], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, host));
});
