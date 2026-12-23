/**
 * What a build copies of the kit, so that an app can install a design system
 * without it (#591). `scripts/verify-pack.js` proves the whole on packed
 * packages; this holds the cases a package of this repo does not have.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { copyKit } from '../src/kit-copy.js';

const tempDirs: string[] = [];
afterAll(() => {
    for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true });
});

/** The kit, compiled from its sources as they are now: tests run without a build. */
let kit: string;
beforeAll(() => {
    kit = mkdtempSync(join(tmpdir(), 'zero-kit-compiled-'));
    tempDirs.push(kit);
    const root = resolve(import.meta.dirname, '..');
    const tsc = resolve(root, 'node_modules', 'typescript', 'bin', 'tsc');
    execFileSync(process.execPath, [tsc, '-p', join(root, 'tsconfig.build.json'), '--outDir', kit], { stdio: 'inherit' });
}, 60_000);

const ENTRY = { exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js' } } };
const TOKENS = "import { layoutScopes } from '@sigx/zero-kit/define';\nexport const scopes = layoutScopes;\n";

/** A package with these files in `dist`. */
function pkg(manifest: object, files: Record<string, string>) {
    const dir = mkdtempSync(join(tmpdir(), 'zero-kit-copy-'));
    tempDirs.push(dir);
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'zero-acme', type: 'module', ...ENTRY, ...manifest }));
    const outDir = join(dir, 'dist');
    const write = (name: string, source: string): void => {
        mkdirSync(dirname(join(outDir, name)), { recursive: true });
        writeFileSync(join(outDir, name), source);
    };
    for (const [name, source] of Object.entries(files)) write(name, source);
    const logs: string[] = [];
    const warnings: string[] = [];
    return {
        outDir, write, logs, warnings,
        read: (name: string) => readFileSync(join(outDir, name), 'utf8'),
        has: (name: string) => existsSync(join(outDir, name)),
        tree: () => Object.fromEntries((readdirSync(outDir, { recursive: true, withFileTypes: true }))
            .filter((entry) => entry.isFile())
            .map((entry) => join(entry.parentPath, entry.name))
            .sort()
            .map((file) => [file.slice(outDir.length + 1), readFileSync(file, 'utf8')])),
        copy: (generated: string[] = []) => copyKit({
            outDir, generated: generated.map((name) => join(outDir, name)), name: 'acme', kit,
            logger: { log: (m) => logs.push(m), warn: (m) => warnings.push(m), error: (m) => warnings.push(m) },
        }),
        /** Runs the entry in plain Node: nothing up the tree has the kit. */
        run: (expression: string) => execFileSync(process.execPath, ['--input-type=module', '--eval',
            `const m = await import(${JSON.stringify(pathToFileURL(join(outDir, 'index.js')).href)}); console.log(JSON.stringify(${expression}));`,
        ], { encoding: 'utf8' }).trim(),
    };
}

describe('copyKit', () => {
    it('copies the modules behind the helpers in use, and nothing else', () => {
        const p = pkg({}, { 'index.js': TOKENS });
        p.copy();
        expect(p.read('index.js')).toBe(TOKENS.replace('@sigx/zero-kit/define', './zero-kit/index.js'));
        expect(JSON.parse(p.run('Object.keys(m.scopes).length'))).toBeGreaterThan(0);
        expect(p.has('zero-kit/layout-recipes.js')).toBe(true);
        expect(p.has('zero-kit/palette.js')).toBe(false);
        expect(p.has('zero-kit/index.d.ts')).toBe(false);
        expect(p.read('zero-kit/LICENSE')).toMatch(/^MIT License/);
        expect(p.read('zero-kit/layout-recipes.js')).not.toMatch(/sourceMappingURL/);
    });

    it('rewrites every form of import, in code and declarations, line by line', () => {
        const code = [
            "import { layoutCss as css } from \"@sigx/zero-kit/define\"; import '@sigx/zero-kit/define';",
            "export { defineTokens } from '@sigx/zero-kit/define';",
            "// import { gone } from '@sigx/zero-kit/define';",
            "export const text = \"from '@sigx/zero-kit/define'\";",
            "export const lazy = () => import('@sigx/zero-kit/define');",
            'export { css };',
            '//# sourceMappingURL=index.js.map',
        ];
        const types = [
            "import type { RecipeInput } from '@sigx/zero-kit';",
            "export { defineTokens } from '@sigx/zero-kit/define';",
            "export declare const recipes: (RecipeInput | import(\"@sigx/zero-kit\").TokensInput)[];",
        ];
        const p = pkg({}, { 'index.js': code.join('\n'), 'index.d.ts': types.join('\n'), 'nested/deep.js': TOKENS });
        p.copy();
        const target = './zero-kit/index.js';
        expect(p.read('index.js').split('\n')).toEqual([
            `import { layoutCss as css } from "${target}"; import '${target}';`,
            `export { defineTokens } from '${target}';`,
            code[2], code[3],
            `export const lazy = () => import('${target}');`,
            code[5], code[6],
        ]);
        expect(p.read('index.d.ts').split('\n')).toEqual([
            `import type { RecipeInput } from '${target}';`,
            `export { defineTokens } from '${target}';`,
            `export declare const recipes: (RecipeInput | import("${target}").TokensInput)[];`,
        ]);
        expect(p.read('nested/deep.js')).toContain("from '../zero-kit/index.js'");
        const barrel = p.read('zero-kit/index.d.ts');
        expect(barrel).toMatch(/^export type \{ RecipeInput \} from/m);
        expect(barrel).toMatch(/^export type \{ TokensInput \} from/m);
        expect(barrel).toMatch(/^export \{ defineTokens \} from/m);
        // `import()` can take anything, so everything is there.
        expect(JSON.parse(p.run('typeof (await m.lazy()).contrastRatio'))).toBe('function');
    });

    it('gives the same result again, also when the compiler wrote only some files', () => {
        const other = "export { popupArrow } from '@sigx/zero-kit/define';\n";
        const p = pkg({}, { 'index.js': `${TOKENS}export * from './other.js';\n`, 'other.js': other });
        p.copy();
        const first = p.tree();
        p.copy();
        expect(p.tree()).toEqual(first);
        p.write('other.js', other);
        p.copy();
        expect(p.tree()).toEqual(first);
    });

    it('leaves no copied module behind that nothing uses any more', () => {
        const p = pkg({}, { 'index.js': "export { derivePalette, layoutScopes } from '@sigx/zero-kit/define';\n" });
        p.copy();
        expect(p.has('zero-kit/palette.js')).toBe(true);
        p.write('index.js', TOKENS);
        p.copy();
        expect(p.has('zero-kit/palette.js')).toBe(false);
        p.write('index.js', 'export {};\n');
        p.copy();
        expect(p.has('zero-kit')).toBe(false);
    });

    it.each([
        ['a dependency', { dependencies: { '@sigx/zero-kit': '^0.18.0' } }],
        ['a required peer', { peerDependencies: { '@sigx/zero-kit': '^0.18.0' } }],
    ])('leaves the output alone when the kit is %s, and says so', (_, manifest) => {
        const p = pkg(manifest, { 'index.js': TOKENS });
        const before = p.tree();
        p.copy();
        expect(p.tree()).toEqual(before);
        expect(p.logs.join()).toMatch(/dependency an app installs/);
    });

    it('copies when the kit is an optional peer', () => {
        const p = pkg({
            peerDependencies: { '@sigx/zero-kit': '^0.18.0' },
            peerDependenciesMeta: { '@sigx/zero-kit': { optional: true } },
        }, { 'index.js': TOKENS });
        p.copy();
        expect(p.has('zero-kit/index.js')).toBe(true);
    });

    it('never touches a zero-kit folder that is the author\'s own', () => {
        const p = pkg({}, { 'index.js': TOKENS, 'zero-kit/mine.js': 'export {};\n' });
        expect(() => p.copy()).toThrow(/dist\/zero-kit\/, which has other files/);
        expect(p.read('zero-kit/mine.js')).toBe('export {};\n');
        expect(p.read('index.js')).toBe(TOKENS);
    });

    describe('imports the manifest does not declare', () => {
        it('fails and names the file and the import', () => {
            const p = pkg({ devDependencies: { culori: '1' } }, {
                'index.js': "import './deep/a.js';\n", 'deep/a.js': "import { rgb } from 'culori/fn';\n",
            });
            expect(() => p.copy()).toThrow(/dist\/deep\/a\.js imports "culori\/fn"/);
        });

        it('fails on what only the kit itself can give', () => {
            const p = pkg({}, { 'index.js': "import { validateDesignSystem } from '@sigx/zero-kit';\n" });
            expect(() => p.copy()).toThrow(/dist\/index\.js imports "@sigx\/zero-kit".*Only what @sigx\/zero-kit\/define exports/);
        });

        it('fails on a name /define does not have', () => {
            const p = pkg({}, { 'index.js': "import { nope } from '@sigx/zero-kit/define';\n" });
            expect(() => p.copy()).toThrow(/imports nope from "@sigx\/zero-kit\/define", which has no such export/);
        });

        it('accepts dependencies, required peers, Node\'s modules, itself and its own aliases', () => {
            const p = pkg({ dependencies: { a: '1' }, peerDependencies: { '@b/c': '1' } }, {
                'index.js': "import 'a/x'; import '@b/c'; import 'node:fs'; import 'path'; import 'zero-acme/css'; import '#y';\n",
            });
            expect(() => p.copy()).not.toThrow();
        });

        it('only warns about an optional peer, in the code that needs it', () => {
            const p = pkg({
                exports: { '.': './dist/index.js', './charts': { types: './dist/charts.d.ts', import: './dist/charts.js' } },
                peerDependencies: { a: '1' }, peerDependenciesMeta: { a: { optional: true } },
            }, { 'index.js': 'export {};\n', 'charts.js': "import 'a';\n", 'charts.d.ts': "export type { A } from 'a';\n" });
            p.copy();
            expect(p.warnings).toEqual([expect.stringMatching(/dist\/charts\.js imports "a", an optional peer/)]);
        });

        it('only warns about an import that is only in a declaration file', () => {
            const p = pkg({}, { 'index.js': 'export {};\n', 'index.d.ts': "export type { Rgb } from 'culori';\n" });
            p.copy();
            expect(p.warnings).toEqual([expect.stringMatching(/dist\/index\.d\.ts imports "culori".*types are incomplete/)]);
        });

        it.each([
            ['a name', "export type { Nope } from '@sigx/zero-kit';\n", /imports Nope from "@sigx\/zero-kit"/],
            ['a module', "export type { X } from '@sigx/zero-kit/build';\n", /imports "@sigx\/zero-kit\/build"/],
        ])('fails on %s of the kit that is missing from the copy, also in a declaration file', (_, source, message) => {
            const p = pkg({}, { 'index.js': 'export {};\n', 'index.d.ts': source });
            expect(() => p.copy()).toThrow(message);
        });

        it('looks only at what an app can reach', () => {
            const p = pkg({ exports: { './*': './dist/*.js' }, main: undefined }, { 'index.js': 'export {};\n', 'a.test.mjs': "import 'vitest';\n" });
            expect(() => p.copy()).not.toThrow();
        });

        it('leaves the files the build generated to their own warning', () => {
            const p = pkg({ exports: './dist/components.js' }, { 'components.js': "export { X } from '@acme/x';\n" });
            expect(() => p.copy(['components.js'])).not.toThrow();
        });

        it('only warns in a private package', () => {
            const p = pkg({ private: true }, { 'index.js': "import 'a';\n" });
            p.copy();
            expect(p.warnings.join()).toMatch(/imports "a"/);
        });
    });
});
