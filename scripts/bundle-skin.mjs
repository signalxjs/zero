#!/usr/bin/env node

/**
 * The JavaScript step of every design system package's build, run in the
 * package's directory: after `tsc --emitDeclarationOnly`, before `build.mjs`.
 *
 * A skin's modules call helpers from `@sigx/zero-kit/define`, and the kit is
 * a build tool: an app that installs a skin must not need it (#589). So this
 * step puts what the skin uses into its own `dist`:
 *
 *   - code: `src/*.ts` → `dist/*.js`, one file per module, with the kit's
 *     helpers tree-shaken into `dist/zero-kit.js`;
 *   - types: the kit's declarations the skin's `.d.ts` files refer to, into
 *     `dist/zero-kit/`.
 *
 * Every other import stays an import, and has to be declared in the package's
 * manifest. The step fails when the kit code it bundles reaches anything
 * beyond `/define`'s own modules.
 */

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const packageDir = process.cwd();
const srcDir = join(packageDir, 'src');
const distDir = join(packageDir, 'dist');
const kitDist = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'zero-kit', 'dist');
const label = `[bundle-skin] ${basename(packageDir)}`;

/** The skin's modules, by name: `index`, `tokens`, … */
const modules = readdirSync(srcDir)
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.d.ts'))
    .map((file) => file.slice(0, -'.ts'.length));

const isBare = (id) => /^[^./\0]/.test(id) && !/^[a-z]:[\\/]/i.test(id);
const isInside = (dir, file) => !relative(dir, file).startsWith('..') && resolve(file).startsWith(dir + sep);

async function bundleCode() {
    const result = await build({
        configFile: false,
        root: packageDir,
        logLevel: 'warn',
        build: {
            outDir: distDir,
            // The declarations tsc wrote are already there.
            emptyOutDir: false,
            target: 'es2022',
            minify: false,
            sourcemap: true,
            lib: {
                entry: Object.fromEntries(modules.map((name) => [name, join(srcDir, `${name}.ts`)])),
                formats: ['es'],
            },
            rolldownOptions: {
                external: (id) => isBare(id) && id !== '@sigx/zero-kit/define',
                output: {
                    entryFileNames: '[name].js',
                    chunkFileNames: '[name].js',
                    codeSplitting: { groups: [{ name: 'zero-kit', test: (id) => isInside(kitDist, id) }] },
                },
            },
        },
    });

    const manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf-8'));
    const declared = Object.keys({ ...manifest.dependencies, ...manifest.peerDependencies })
        .filter((name) => !manifest.peerDependenciesMeta?.[name]?.optional);
    const chunks = [result].flat().flatMap((r) => r.output).filter((o) => o.type === 'chunk');
    const own = new Set(chunks.map((chunk) => chunk.fileName));
    for (const chunk of chunks) {
        for (const id of chunk.moduleIds) {
            if (isInside(srcDir, id) || isInside(kitDist, id) || id.startsWith('\0')) continue;
            throw new Error(`${label}: ${chunk.fileName} would contain ${id}, which is neither the skin's own code nor zero-kit's`);
        }
        for (const id of [...chunk.imports, ...chunk.dynamicImports].filter((id) => !own.has(id))) {
            if (declared.some((name) => id === name || id.startsWith(`${name}/`))) continue;
            throw new Error(`${label}: ${chunk.fileName} imports "${id}", which package.json does not declare as a dependency or a required peer`);
        }
    }
}

/** `from '…'` and `import('…')`, with the specifier as the second group. */
const SPECIFIER = /(\bfrom\s+|\bimport\()(["'])([^"']+)\2/g;
const KIT = /^@sigx\/zero-kit(\/define)?$/;

function bundleTypes() {
    const typesDir = join(distDir, 'zero-kit');
    rmSync(typesDir, { recursive: true, force: true });

    // Type name → the kit module that declares it, read off the `/define` barrel.
    const owner = new Map();
    for (const [, names, from] of readFileSync(join(kitDist, 'define.d.ts'), 'utf-8').matchAll(/export (?:type )?\{([^}]*)\} from '([^']+)'/g)) {
        for (const name of names.split(',').map((n) => n.trim()).filter(Boolean)) owner.set(name, from);
    }

    const used = new Set();
    for (const name of modules) {
        const file = join(distDir, `${name}.d.ts`);
        const source = readFileSync(file, 'utf-8');
        for (const [, names] of source.matchAll(/import type \{([^}]*)\} from ["']@sigx\/zero-kit(?:\/define)?["']/g)) {
            for (const type of names.split(',').map((n) => n.trim().split(/\s+as\s+/)[0]).filter(Boolean)) used.add(type);
        }
        for (const [, type] of source.matchAll(/import\(["']@sigx\/zero-kit(?:\/define)?["']\)\.(\w+)/g)) used.add(type);
        const rewritten = source.replace(SPECIFIER, (match, keyword, quote, id) =>
            KIT.test(id) ? `${keyword}${quote}./zero-kit/index.js${quote}` : match);
        if (rewritten !== source) writeFileSync(file, rewritten);
    }
    if (used.size === 0) return;

    const queue = [];
    const lines = [...used].sort().map((name) => {
        const from = owner.get(name);
        if (!from) throw new Error(`${label}: the .d.ts files use the type ${name}, which @sigx/zero-kit/define does not export`);
        queue.push(from);
        return `export type { ${name} } from '${from}';`;
    });
    mkdirSync(typesDir, { recursive: true });
    writeFileSync(
        join(typesDir, 'index.d.ts'),
        `// The types of @sigx/zero-kit this package's declarations use. Copied by\n// scripts/bundle-skin.mjs; do not edit.\n${lines.join('\n')}\n`,
    );

    const copied = new Set();
    while (queue.length > 0) {
        const from = queue.pop();
        const name = relative(kitDist, resolve(kitDist, from)).replace(/\.js$/, '.d.ts');
        if (copied.has(name)) continue;
        copied.add(name);
        const source = readFileSync(join(kitDist, name), 'utf-8');
        for (const [, , , id] of source.matchAll(SPECIFIER)) {
            if (isBare(id)) throw new Error(`${label}: the types reach "${id}" through zero-kit's ${name}, which an app does not have`);
            queue.push(`./${relative(kitDist, resolve(kitDist, dirname(name), id)).split(sep).join('/')}`);
        }
        const target = join(typesDir, name);
        mkdirSync(dirname(target), { recursive: true });
        // The declaration maps stay behind: they point at the kit's sources.
        writeFileSync(target, source.replace(/^\/\/# sourceMappingURL=.*\n?/m, ''));
    }
}

if (!existsSync(join(kitDist, 'define.js'))) {
    throw new Error(`${label}: build @sigx/zero-kit first (${join(kitDist, 'define.js')} is missing)`);
}
await bundleCode();
bundleTypes();
