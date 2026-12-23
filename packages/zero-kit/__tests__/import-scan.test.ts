import { describe, expect, it } from 'vitest';
import { scanImports } from '../src/import-scan.js';

const scan = (source: string) => scanImports(source).map(({ id, names }) => [id, names]);

describe('scanImports', () => {
    it.each([
        ["import { a, b as c } from 'x';", ['a', 'b']],
        ['import{a}from"x"', ['a']],
        ["import type { A, B } from 'x';", ['A', 'B']],
        ["import { type A, b } from 'x';", ['A', 'b']],
        ["import {\n    a,\n    b,\n} from 'x';", ['a', 'b']],
        ["export { a as default } from 'x';", ['a']],
        ["export type { A } from 'x';", ['A']],
        ["export * from 'x';", '*'],
        ["import * as x from 'x';", '*'],
        ["import x from 'x';", '*'],
        ["import x, { a } from 'x';", '*'],
        ["import 'x';", []],
        ["const x = await import('x');", '*'],
        ["export declare const a: import('x').Recipe<'b'>[];", ['Recipe']],
        ["declare const a: typeof import(\"x\");", '*'],
        ["import /* why */ { a } from /* here */ 'x';", ['a']],
        [`import { a } from /* ${'long '.repeat(100)} */ 'x';`, ['a']],
        [`import { ${'a, '.repeat(500)}b } from 'x';`, [...Array.from({ length: 500 }, () => 'a'), 'b']],
        ["import { exported, important } from 'x';", ['exported', 'important']],
    ])('reads %s', (source, names) => {
        expect(scan(source)).toEqual([['x', names]]);
    });

    it.each([
        ["// import { a } from 'x';"],
        ["/* import 'x' */"],
        ["const a = \"import { a } from 'x'\";"],
        ["const a = `import { a } from 'x'`;"],
        ["const a = `${b ? `from 'x'` : \"import 'x'\"} from 'x'`;"],
        ["const a = Array.from('x');"],
        ["const from = 1; f(from, 'x');"],
        ["a.import('x');"],
        ["const a = { from: 'x' };"],
        ["const quote = /[\"'/]/; const b = 'import'; f('x');"],
    ])('finds no import in %s', (source) => {
        expect(scan(source)).toEqual([]);
    });

    it.each([
        ["const a = /[\"']/g.test(b) / 2;"],
        ["const a = b / c; const d = '/';"],
        ["const a = 'it\\'s'; // don't"],
        ["const a = `a ${{ b: `}` }.b} '`;"],
        ["const a = `\\` ${'}'}`;"],
        ["if (a) /'/.test(b);"],
        ["const a = [1][0] / 2 / '3';"],
        ["const a = `1` / 2; const b = '/';"],
    ])('is not thrown off by %s', (source) => {
        expect(scan(`${source}\nimport { a } from 'x';`)).toEqual([['x', ['a']]]);
    });

    it('says where the specifier stands', () => {
        const source = "import { a } from 'x';\nexport { b } from \"yy\";\n";
        expect(scanImports(source).map(({ start, end }) => source.slice(start, end))).toEqual(['x', 'yy']);
    });
});
