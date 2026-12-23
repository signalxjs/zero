#!/usr/bin/env node

/**
 * SignalX Zero - Pre-publish pack smoke test
 *
 * Catches packaging bugs that lint/typecheck/test miss:
 *   - missing files in `files` array
 *   - broken `exports` map (@sigx/zero alone ships a subpath per component)
 *   - unresolved `workspace:^` / `catalog:` ranges
 *   - dist/ produced by stale builds
 *   - non-JS artifacts dropped from the package (manifest.json, the CSS a
 *     design system IS)
 *   - an import of a package the manifest does not declare (#589)
 *
 * What it does:
 *   1. Build every publishable package.
 *   2. `pnpm pack` each into a temp dir.
 *   3. Spin up a minimal scratch project with `file:` deps on the tarballs.
 *   4. Typecheck a small TSX program that imports the main entries and
 *      several subpath entries, proving the published shape works.
 *   5. Resolve the non-JS artifacts from the installed packages, since a
 *      typecheck alone would never notice them missing.
 *   6. Install each package alone, with only what its manifest requires, and
 *      import every JavaScript entry point in plain Node. The scratch app has
 *      every package side by side, so it cannot see a missing declaration.
 *
 * Usage:
 *   node scripts/verify-pack.js
 *
 * No flags. Exits non-zero on any failure.
 */

import { execSync, spawnSync } from 'child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, readdirSync } from 'fs';
import { gunzipSync } from 'zlib';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { tmpdir } from 'os';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

// Every publishable package, in dependency order (mirrors scripts/publish.js).
const PACKAGES = [
    'packages/zero',
    'packages/zero-kit',
    'packages/zero-basic',
    'packages/zero-daisyui',
    'packages/create-zero-ds',
];

const sandbox = join(tmpdir(), `sigx-zero-verify-pack-${Date.now()}`);
const tarballDir = join(sandbox, 'tarballs');
const appDir = join(sandbox, 'app');

function run(cmd, opts = {}) {
    console.log(`$ ${cmd}${opts.cwd ? `  (in ${opts.cwd})` : ''}`);
    execSync(cmd, { stdio: 'inherit', ...opts });
}

function step(label) {
    console.log(`\n▶  ${label}`);
}

function readJson(path) {
    return JSON.parse(readFileSync(path, 'utf-8'));
}

// Extract a single file's text from a gzipped npm tarball using only Node
// built-ins (no `tar`/`yaml` dep, cross-platform). npm/pnpm tarballs store
// entries under `package/`; ustar headers are 512-byte blocks with the name in
// bytes 0..100 and the octal size in bytes 124..136. Entry names here are short
// (`package/package.json`), so no GNU/PAX long-name handling is needed.
function readFileFromTarball(tarballPath, wantName) {
    const buf = gunzipSync(readFileSync(tarballPath));
    for (let offset = 0; offset + 512 <= buf.length; ) {
        const name = buf.subarray(offset, offset + 100).toString('utf-8').replace(/\0.*$/s, '');
        if (name === '') break; // end-of-archive zero blocks
        // Octal size field (bytes 124..136). Fail fast on a malformed header
        // rather than defaulting to 0 and silently desynchronizing the scan.
        const rawSize = buf.subarray(offset + 124, offset + 136).toString('utf-8').replace(/\0.*$/s, '').trim();
        const size = parseInt(rawSize, 8);
        if (!Number.isSafeInteger(size) || size < 0) {
            throw new Error(
                `Malformed tar header for "${name}" in ${tarballPath}: unparseable size field ${JSON.stringify(rawSize)}`
            );
        }
        offset += 512;
        if (offset + size > buf.length) {
            throw new Error(
                `Malformed tar entry "${name}" in ${tarballPath}: payload (${size} bytes) runs past end of archive`
            );
        }
        if (name === wantName) {
            return buf.subarray(offset, offset + size).toString('utf-8');
        }
        offset += Math.ceil(size / 512) * 512;
    }
    throw new Error(`${wantName} not found in ${tarballPath}`);
}

function packPackage(pkgPath) {
    const pkgFullPath = join(rootDir, pkgPath);
    const pkgJson = readJson(join(pkgFullPath, 'package.json'));
    run('pnpm pack --pack-destination ' + JSON.stringify(tarballDir), { cwd: pkgFullPath });
    const tarballs = readdirSync(tarballDir).filter((f) => f.endsWith('.tgz'));
    // The exact file name `pnpm pack` writes — a prefix match would let
    // `sigx-zero` pick up `sigx-zero-kit-*.tgz` (#195).
    const safeName = pkgJson.name.replace('@', '').replace('/', '-');
    const wantName = `${safeName}-${pkgJson.version}.tgz`;
    const match = tarballs.find((f) => f === wantName);
    if (!match) {
        throw new Error(`Could not find tarball for ${pkgJson.name} in ${tarballDir}`);
    }
    const tarball = join(tarballDir, match);
    // Read the PUBLISHED manifest from inside the tarball, not the source
    // package.json: `pnpm pack` rewrites workspace `catalog:` specifiers to
    // their concrete ranges (e.g. `^0.12.0`), and that resolved form is what a
    // consumer actually installs. Reading source would leak the literal
    // `catalog:` protocol, which npm cannot resolve (EUNSUPPORTEDPROTOCOL).
    const publishedManifest = JSON.parse(readFileFromTarball(tarball, 'package/package.json'));
    return { name: pkgJson.name, version: pkgJson.version, tarball, publishedManifest };
}

/**
 * The pack smoke test is only meaningful if it covers exactly what
 * `scripts/publish.js` ships. That script self-executes on import, so read its
 * PACKAGES array from source rather than importing it.
 *
 * Both lists being stale copies of the repo-template's is what made this
 * check fail on every run, so the agreement is asserted rather than asked for
 * in a comment.
 */
function assertPublishListMatches() {
    const source = readFileSync(join(rootDir, 'scripts/publish.js'), 'utf-8');
    // Tolerant of formatting — a reformat of publish.js (quote style, spacing,
    // trailing comma) must not red CI when the package list itself is
    // unchanged.
    const block = /const\s+PACKAGES\s*=\s*\[([\s\S]*?)\]/.exec(source);
    if (!block) {
        throw new Error('Could not find the PACKAGES array in scripts/publish.js');
    }
    const published = [...block[1].matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
    const same =
        published.length === PACKAGES.length &&
        published.every((p, i) => p === PACKAGES[i]);
    if (!same) {
        throw new Error(
            'PACKAGES in scripts/verify-pack.js and scripts/publish.js disagree — ' +
                'the pack smoke test would not cover what gets published.\n' +
                `   verify-pack: ${JSON.stringify(PACKAGES)}\n` +
                `   publish:     ${JSON.stringify(published)}`
        );
    }
    console.log(`   ✓ package list matches scripts/publish.js (${PACKAGES.length} packages)`);
}

const byName = (packed, name) => packed.find((p) => p.name === name);
const fileSpec = (p) => `file:${p.tarball.replace(/\\/g, '/')}`;

/** Names a consumer gets without asking: dependencies and required peers. */
function requiredNames(manifest) {
    const optional = manifest.peerDependenciesMeta ?? {};
    return [
        ...Object.keys(manifest.dependencies ?? {}),
        ...Object.keys(manifest.peerDependencies ?? {}).filter((name) => !optional[name]?.optional),
    ];
}

/** `pkg` and the packed packages it requires, transitively. */
function requiredPackages(packed, pkg, seen = new Set()) {
    if (seen.has(pkg)) return seen;
    seen.add(pkg);
    for (const name of requiredNames(pkg.publishedManifest)) {
        const dep = byName(packed, name);
        if (dep) requiredPackages(packed, dep, seen);
    }
    return seen;
}

/** The specifiers of a package's JavaScript entry points, e.g. `@sigx/zero/tabs`. */
function jsEntryPoints({ name, publishedManifest }) {
    return Object.entries(publishedManifest.exports ?? {})
        .filter(([key, value]) => !key.includes('*') && /\.m?js$/.test(value?.import ?? value?.default ?? value))
        .map(([key]) => name + key.slice(1));
}

/**
 * Each package on its own (#589): the scratch app above installs every
 * package next to the others, which hides an import of one that the
 * importing package never declared. npm adds the core peers by itself.
 */
function checkPackagesAlone(packed, subjects = packed) {
    const errors = [];
    for (const pkg of subjects) {
        const dir = join(sandbox, 'alone', pkg.name.replace(/[@/]/g, '_'));
        mkdirSync(dir, { recursive: true });
        const needed = [...requiredPackages(packed, pkg)];
        writeFileSync(join(dir, 'package.json'), JSON.stringify({
            name: 'alone', version: '0.0.0', private: true, type: 'module',
            dependencies: Object.fromEntries(needed.map((p) => [p.name, fileSpec(p)])),
        }, null, 2));
        run('npm install --no-audit --no-fund --loglevel=error --prefer-offline', { cwd: dir });

        const specifiers = jsEntryPoints(pkg);
        for (const specifier of specifiers) {
            const result = spawnSync(
                process.execPath,
                ['--input-type=module', '--eval', `await import(${JSON.stringify(specifier)}); process.exit(0);`],
                { cwd: dir, encoding: 'utf-8' }
            );
            if (result.status === 0) continue;
            const reason = result.stderr.split('\n').find((line) => /Error/.test(line)) ?? result.stderr;
            errors.push(`plain Node can't import ${specifier}: ${reason.trim()}`);
        }
        if (specifiers.length && pkg.publishedManifest.peerDependencies?.['@sigx/zero-kit']) errors.push(...checkViteBuild(pkg, dir, specifiers));
        console.log(`   ${pkg.name}: ${specifiers.length} entry points, with ${needed.slice(1).map((p) => p.name).join(', ') || 'no other package of this repo'}`);

        // A skin's declarations must hold without the kit, its optional peer,
        // also in an app that checks its libraries. Only errors about the
        // skin count: sigx's own declarations are not this package's matter.
        if (pkg.publishedManifest.peerDependencies?.['@sigx/zero-kit']) errors.push(...checkSkinTypes(pkg, dir));
    }
    if (errors.length) throw new Error(`a package needs something it does not declare\n   - ${errors.join('\n   - ')}`);
}

/** One app that imports all of the skin's entry points, bundled with this repo's Vite. */
function checkViteBuild(pkg, dir, specifiers) {
    writeFileSync(join(dir, 'main.js'), `${specifiers.map((s, i) => `import * as m${i} from ${JSON.stringify(s)};`).join('\n')}\nconsole.log(${specifiers.map((_, i) => `m${i}`).join(', ')});\n`);
    writeFileSync(join(dir, 'index.html'), '<script type="module" src="/main.js"></script>\n');
    const vite = join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js');
    const result = spawnSync(process.execPath, [vite, 'build', '--logLevel', 'error'], { cwd: dir, encoding: 'utf-8' });
    console.log(`   ${pkg.name}: an app with it ${result.status === 0 ? 'builds' : 'does NOT build'} with Vite`);
    return result.status === 0 ? [] : [`${pkg.name} in a Vite build: ${(result.stderr || result.stdout).trim().split('\n').slice(0, 4).join(' ')}`];
}

function checkSkinTypes(pkg, dir) {
    if (existsSync(join(dir, 'node_modules', '@sigx', 'zero-kit'))) {
        return [`${pkg.name}: @sigx/zero-kit got installed with it, so its types were not checked without the kit`];
    }
    writeFileSync(join(dir, 'main.ts'), [
        `import { designSystem, installThemes, recipes, tokens } from '${pkg.name}';`,
        `import design from '${pkg.name}/design-system';`,
        'installThemes();',
        '// `any` would accept both: an unresolved type is one.',
        '// @ts-expect-error — the name is a string',
        'export const name: number = design.name;',
        '// @ts-expect-error — a recipe names its component with a string',
        'export const component: number = recipes[0]!.component;',
        'export { designSystem, tokens };',
        '',
    ].join('\n'));
    const tsc = join(appDir, 'node_modules', 'typescript', 'bin', 'tsc');
    const result = spawnSync(process.execPath, [
        tsc, '--noEmit', '--strict', '--target', 'ES2022', '--module', 'ESNext', '--moduleResolution', 'Bundler',
        '--lib', 'ES2022,DOM,DOM.Iterable', '--skipLibCheck', 'false', '--types', '', '--pretty', 'false', 'main.ts',
    ], { cwd: dir, encoding: 'utf-8' });
    const own = result.stdout.split('\n').filter((line) => line.startsWith('main.ts') || line.includes(`node_modules/${pkg.name}/`));
    console.log(`   ${pkg.name}: types ${own.length ? 'FAIL' : 'hold'} without @sigx/zero-kit`);
    return own.map((line) => `${pkg.name} types without @sigx/zero-kit: ${line}`);
}

function main() {
    step(`Sandbox: ${sandbox}`);
    mkdirSync(tarballDir, { recursive: true });
    mkdirSync(appDir, { recursive: true });

    step('Check the package list against scripts/publish.js');
    assertPublishListMatches();

    step('Build all packages');
    run('pnpm run build', { cwd: rootDir });

    step('Pack each publishable package');
    const packed = PACKAGES.map(packPackage);
    for (const p of packed) {
        console.log(`   📦 ${p.name}@${p.version}  →  ${p.tarball}`);
    }

    step('Create scratch app');
    const rootPkg = readJson(join(rootDir, 'package.json'));
    const zero = packed.find((p) => p.name === '@sigx/zero');
    if (!zero) {
        throw new Error("Expected '@sigx/zero' among the packed packages, but it was not found");
    }
    // sigx and the @sigx/* core peers must resolve — the scratch app plays the
    // consumer, so it installs them itself. Take the ranges from the PUBLISHED
    // manifest (catalog: already rewritten to a concrete range) so npm sees a
    // consistent graph; reading the source package.json would leak the literal
    // `catalog:` protocol, which npm can't resolve (EUNSUPPORTEDPROTOCOL).
    const peers = zero.publishedManifest.peerDependencies;
    const deps = {
        ...Object.fromEntries(
            packed.map((p) => [p.name, `file:${p.tarball.replace(/\\/g, '/')}`])
        ),
        sigx: peers.sigx,
        '@sigx/reactivity': peers['@sigx/reactivity'],
        '@sigx/runtime-core': peers['@sigx/runtime-core'],
        '@sigx/runtime-dom': peers['@sigx/runtime-dom'],
    };
    const appPkg = {
        name: 'sigx-zero-pack-smoke',
        version: '0.0.0',
        private: true,
        type: 'module',
        scripts: { build: 'tsc -p .' },
        dependencies: deps,
        devDependencies: {
            typescript: rootPkg.devDependencies.typescript,
        },
    };
    writeFileSync(join(appDir, 'package.json'), JSON.stringify(appPkg, null, 2));

    writeFileSync(
        join(appDir, 'tsconfig.json'),
        JSON.stringify(
            {
                compilerOptions: {
                    target: 'ES2022',
                    module: 'ESNext',
                    moduleResolution: 'Bundler',
                    jsx: 'react-jsx',
                    jsxImportSource: 'sigx',
                    resolveJsonModule: true,
                    strict: true,
                    esModuleInterop: true,
                    skipLibCheck: true,
                    // The stylesheet exports must resolve to a declaration
                    // for an app that checks side-effect imports (#66).
                    noUncheckedSideEffectImports: true,
                    noEmit: true,
                },
                include: ['src'],
            },
            null,
            2
        )
    );

    mkdirSync(join(appDir, 'src'), { recursive: true });

    // Exercise the public surface: the barrel, a compound component tree (so
    // the JSX types resolve through the published .d.ts), the two-way `model`
    // binding, and a design system's runtime module.
    writeFileSync(
        join(appDir, 'src', 'main.tsx'),
        [
            "import { Dialog, Tabs, ThemeProvider } from '@sigx/zero';",
            "import { installThemes } from '@sigx/zero-basic';",
            "import { component, signal } from 'sigx';",
            '',
            'installThemes();',
            '',
            'const App = component(() => {',
            "    const state = signal({ open: false, tab: 'a' });",
            '    return () => (',
            '        <ThemeProvider>',
            '            <Tabs.Root model={() => state.tab}>',
            '                <Tabs.List>',
            '                    <Tabs.Tab value="a">First</Tabs.Tab>',
            '                </Tabs.List>',
            '                <Tabs.Panel value="a">',
            '                    <Dialog.Root model={() => state.open}>',
            '                        <Dialog.Trigger>Open</Dialog.Trigger>',
            '                        <Dialog.Popup>',
            '                            <Dialog.Title>Packed</Dialog.Title>',
            '                            <Dialog.Close>Close</Dialog.Close>',
            '                        </Dialog.Popup>',
            '                    </Dialog.Root>',
            '                </Tabs.Panel>',
            '            </Tabs.Root>',
            '        </ThemeProvider>',
            '    );',
            '});',
            '',
            'export type _R = typeof App;',
            '',
        ].join('\n')
    );

    // Subpath exports (the tree-shaking targets) must resolve from the
    // published shape — zero ships one per component, so a broken `exports` map is
    // the most likely packaging bug here.
    writeFileSync(
        join(appDir, 'src', 'subpath-check.ts'),
        [
            "import { Dialog } from '@sigx/zero/dialog';",
            "import { Button } from '@sigx/zero/button';",
            "import { Select } from '@sigx/zero/select';",
            "import { anatomies } from '@sigx/zero/anatomy';",
            "import { themeController } from '@sigx/zero/theme';",
            "import { RECOMMENDED_ROLE_LIST } from '@sigx/zero/contract';",
            "import { createControllableState } from '@sigx/zero/behaviors';",
            "import { virtualListbox } from '@sigx/zero/virtual-listbox';",
            '',
            'export type _C = [',
            '    typeof Dialog, typeof Button, typeof Select, typeof anatomies,',
            '    typeof themeController, typeof RECOMMENDED_ROLE_LIST,',
            '    typeof createControllableState, typeof virtualListbox,',
            '];',
            '',
        ].join('\n')
    );

    // The generated /register subpath must resolve from the published shape,
    // and its augmentation must bind against node_modules' @sigx/zero — the
    // production direction of the augmentation-binding question
    // (docs/architecture.md, "The register artifact"; the in-repo type tests cover the
    // src-paths direction). One @ts-expect-error proves the narrowing is
    // actually in force, not silently absent.
    writeFileSync(
        join(appDir, 'src', 'register-check.ts'),
        [
            "import '@sigx/zero-basic/register';",
            "import type { ColorValueFor, VariantValueFor } from '@sigx/zero';",
            "// The portable subpaths a non-DOM runtime consumes must resolve",
            "// from the published shape.",
            "import { partClass, CLASS_GRAMMAR_VERSION } from '@sigx/zero/contract/core';",
            "import { createListController } from '@sigx/zero/behaviors/core';",
            "import { registerThemes } from '@sigx/zero/theme/registry';",
            '',
            "const wired: ColorValueFor<'button'> = 'primary';",
            "const fill: VariantValueFor<'button'> = 'ghost';",
            '// @ts-expect-error — a typo must be rejected under the register module',
            "const typo: ColorValueFor<'button'> = 'primry';",
            'export { wired, fill, typo, partClass, CLASS_GRAMMAR_VERSION, createListController, registerThemes };',
            '',
        ].join('\n')
    );

    // daisyUI's generated `./components` module (#332) is the one PUBLISHED
    // package that ships one (heroui's and carbon's are private, and
    // examples/typed-app only covers those) — so its export and emitted
    // d.ts are proven here, from the tarball (#195): daisy-native props
    // compile, and one @ts-expect-error proves the surface is narrowed.
    writeFileSync(
        join(appDir, 'src', 'daisyui-components-check.tsx'),
        [
            "import { component } from 'sigx';",
            "import { Button } from '@sigx/zero-daisyui/components';",
            '',
            'export const DaisyApp = component(() => () => (',
            '    <>',
            '        <Button wide loading variant="dash" color="primary" size="lg">Save</Button>',
            '        <Button.Root variant="link" circle>×</Button.Root>',
            '        <Button',
            "            /* @ts-expect-error — `danger` is not a daisyUI button colour */",
            '            color="danger"',
            '        >',
            '            Nope',
            '        </Button>',
            '    </>',
            '));',
            '',
        ].join('\n')
    );

    // The extensionless stylesheet exports carry a `types` condition, so
    // they typecheck as side-effect imports without an app-side shim; and
    // the fragment contract version is reachable without the kit barrel —
    // from zero (a fragment entry's runtime source) and from /define (#66).
    writeFileSync(
        join(appDir, 'src', 'css-check.ts'),
        [
            "import '@sigx/zero/css';",
            "import '@sigx/zero-basic/css';",
            "import '@sigx/zero-basic/css/tokens';",
            "import '@sigx/zero-basic/css/button';",
            "import '@sigx/zero-daisyui/css';",
            "import { FRAGMENT_VERSION } from '@sigx/zero/contract';",
            "import { FRAGMENT_VERSION as KIT_FRAGMENT_VERSION } from '@sigx/zero-kit/define';",
            "import type { ManifestFragment } from '@sigx/zero-kit/define';",
            "export const fragment: ManifestFragment = { version: FRAGMENT_VERSION, package: '@acme/x', components: [] };",
            'export const same: boolean = FRAGMENT_VERSION === KIT_FRAGMENT_VERSION;',
            '',
        ].join('\n')
    );

    // The authoring kit is Node-only and never enters an app bundle, so a
    // consumer uses it type-only from a DS package's build script. Prove the
    // published types resolve that way.
    writeFileSync(
        join(appDir, 'src', 'kit-check.ts'),
        [
            "import type { RecipeInput, TokensInput } from '@sigx/zero-kit';",
            "import { compileDesignSystem, validateDesignSystem } from '@sigx/zero-kit';",
            'export type _K = [',
            '    RecipeInput, TokensInput,',
            '    typeof compileDesignSystem, typeof validateDesignSystem,',
            '];',
            '',
        ].join('\n')
    );

    step('Install scratch app (npm — to avoid pnpm workspace hoisting interference)');
    run('npm install --no-audit --no-fund --loglevel=error', { cwd: appDir });

    step('Typecheck scratch app against the packed tarballs');
    run('npm run build', { cwd: appDir });

    // A typecheck can't see a missing .json or .css — but for these packages
    // those files ARE the product: manifest.json is the machine-readable
    // contract tooling and AI generate against, and a design system is its
    // compiled CSS. Resolve them the way a consumer would.
    step('Resolve non-JS published artifacts');
    const artifacts = [
        '@sigx/zero/manifest.json',
        '@sigx/zero/css',
        '@sigx/zero-basic/css',
        '@sigx/zero-basic/lynx/index.css',
        '@sigx/zero-basic/lynx/tokens.css',
        '@sigx/zero-basic/lynx/manifest.json',
        '@sigx/zero-basic/audit.json',
        '@sigx/zero-daisyui/css',
        '@sigx/zero-daisyui/audit.json',
        '@sigx/zero-daisyui/lynx/index.css',
        '@sigx/zero-daisyui/lynx/tokens.css',
        '@sigx/zero-daisyui/lynx/manifest.json',
    ];
    writeFileSync(
        join(appDir, 'resolve-check.mjs'),
        [
            "import { createRequire } from 'node:module';",
            "import { readFileSync } from 'node:fs';",
            "// The grammar version from the INSTALLED contract — the check",
            "// compares the skins' envelopes against the published source of",
            "// truth, so a version bump cannot drift past it.",
            "import { CLASS_GRAMMAR_VERSION } from '@sigx/zero/contract/core';",
            '',
            'const require = createRequire(import.meta.url);',
            `const artifacts = ${JSON.stringify(artifacts)};`,
            '',
            'for (const spec of artifacts) {',
            '    const path = require.resolve(spec);',
            '    const body = readFileSync(path, "utf8");',
            '    if (body.trim() === "") throw new Error(`${spec} resolved to an empty file`);',
            '    if (spec.endsWith(".json")) JSON.parse(body);',
            '    console.log(`   ✓ ${spec}`);',
            '}',
            '',
            '// The manifest is the anatomy contract — an empty or truncated one',
            '// would still parse, so assert it actually carries components.',
            'const manifest = require("@sigx/zero/manifest.json");',
            'if (!Array.isArray(manifest.components) || manifest.components.length === 0) {',
            '    throw new Error("manifest.json contains no components");',
            '}',
            'console.log(`   ✓ manifest.json declares ${manifest.components.length} components`);',
            '',
            '// The lynx copies carry the delivery envelope — a wrong grammar',
            '// version here is a stylesheet the runtime must refuse.',
            'for (const skin of ["@sigx/zero-basic", "@sigx/zero-daisyui"]) {',
            '    const lynx = require(`${skin}/lynx/manifest.json`);',
            '    if (lynx.target !== "lynx" || lynx.classGrammarVersion !== CLASS_GRAMMAR_VERSION) {',
            '        throw new Error(`${skin} lynx manifest envelope is wrong: ${lynx.target}/${lynx.classGrammarVersion}`);',
            '    }',
            '    console.log(`   ✓ ${skin}/lynx manifest envelope ok`);',
            '}',
            '',
        ].join('\n')
    );
    run('node resolve-check.mjs', { cwd: appDir });

    // daisyUI's `./components` exports only an `import` condition, so it is
    // loaded as ESM rather than through require.resolve (#195): the module
    // and the @sigx/zero subpaths it imports must evaluate from the tarballs.
    writeFileSync(
        join(appDir, 'components-check.mjs'),
        [
            "const mod = await import('@sigx/zero-daisyui/components');",
            'for (const name of ["Button", "Countdown", "Tabs"]) {',
            '    if (mod[name] == null) throw new Error(`@sigx/zero-daisyui/components does not export ${name}`);',
            '}',
            'if (mod.Button.Root == null) throw new Error("@sigx/zero-daisyui/components Button lost its compound statics");',
            'console.log(`   ✓ @sigx/zero-daisyui/components (${Object.keys(mod).length} exports)`);',
            '',
        ].join('\n')
    );
    run('node components-check.mjs', { cwd: appDir });

    // A skin carries its own copy of the kit's helpers (#589), so extending
    // one runs two copies: the skin's made the layout tier, the installed
    // kit's has to recognize it and generate it again from the new tokens.
    step('Extend each packed skin with the packed @sigx/zero-kit');
    writeFileSync(
        join(appDir, 'extend-check.mjs'),
        [
            "import { compileDesignSystem } from '@sigx/zero-kit';",
            "import { extendDesignSystem, layoutCss, layoutRecipes } from '@sigx/zero-kit/define';",
            "import { createRequire } from 'node:module';",
            '',
            'const manifest = createRequire(import.meta.url)("@sigx/zero/manifest.json");',
            'const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);',
            'for (const skin of ["@sigx/zero-basic", "@sigx/zero-daisyui"]) {',
            '    const { designSystem: base } = await import(`${skin}/design-system`);',
            '    // The layout CSS follows the breakpoints …',
            '    const derived = extendDesignSystem(base, {',
            '        name: "derived",',
            '        tokens: { breakpoints: { md: "1234px" } },',
            '        recipes: { button: { parts: { root: { base: { outline: "3px solid red" } } } } },',
            '    });',
            '    if (layoutCss(derived.tokens) === layoutCss(base.tokens)) throw new Error("the new breakpoint changes no layout CSS: this check proves nothing");',
            '    if (!derived.css.includes(layoutCss(derived.tokens))) throw new Error(`${skin}: extendDesignSystem kept the base\'s layout CSS`);',
            '    const { indexCss } = compileDesignSystem(derived, manifest);',
            '    if (!indexCss.includes("1234px") || !indexCss.includes("3px solid red")) throw new Error(`${skin}: the compiled CSS lacks the extension`);',
            '    // … and the layout recipes the roles.',
            '    const { tokens, recipes } = extendDesignSystem(base, { name: "derived", tokens: { roles: { "pack-check": {} } } });',
            '    const fresh = layoutRecipes(tokens);',
            '    if (same(fresh, layoutRecipes(base.tokens))) throw new Error("the new role changes no layout recipe: this check proves nothing");',
            '    for (const recipe of fresh) {',
            '        if (!same(recipe, recipes.find((r) => r.component === recipe.component))) {',
            '            throw new Error(`${skin}: extendDesignSystem kept the base\'s "${recipe.component}" layout recipe`);',
            '        }',
            '    }',
            '    console.log(`   ✓ ${skin}: layout CSS and ${fresh.length} layout recipes generated again, one recipe patched, compiled`);',
            '}',
            '',
        ].join('\n')
    );
    run('node extend-check.mjs', { cwd: appDir });

    step('Install each package alone and import its entry points in plain Node');
    checkPackagesAlone(packed);

    // The scaffold is only proven by what it writes AGAINST THE PUBLISHED
    // SHAPE: templates must travel in `files`, the bin must link, and the
    // generated package must compile and build against the packed kit types
    // (module resolution walks up to the scratch app's node_modules, so the
    // generated packages need no install of their own). Two briefs on
    // purpose — the recommended shape, and riso (roles: {}, sizes: [], a fused
    // variant), the shape the fit helper exists for. Glass also takes the lynx
    // target, so the extra exports and dist/lynx are exercised too.
    // The real JS entry points, not `.bin` shims: on Windows `.bin` holds
    // `.cmd` files, which `node` cannot execute.
    step('Scaffold two design systems from the packed @sigx/create-zero-ds and build them');
    const createBin = join('node_modules', '@sigx', 'create-zero-ds', 'bin', 'create-zero-ds.mjs');
    const tscBin = join('node_modules', 'typescript', 'bin', 'tsc');
    const scaffolds = [
        { name: 'zero-riso-smoke', brief: 'riso', targets: 'web' },
        { name: 'zero-glass-smoke', brief: 'glass', targets: 'web,lynx' },
    ];
    for (const { name, brief, targets } of scaffolds) {
        run(`node ${JSON.stringify(createBin)} ${name} --brief ${brief} --targets ${targets}`, { cwd: appDir });
        // The published default must stay the registry shape — `--workspace`
        // (#449) is opt-in, and a leak of it would not install outside the repo.
        const scaffoldedPkg = JSON.parse(readFileSync(join(appDir, name, 'package.json'), 'utf-8'));
        if (JSON.stringify(scaffoldedPkg).includes('workspace:')) {
            throw new Error(`${name}: the default scaffold wrote a workspace: range into package.json`);
        }
        if (scaffoldedPkg.private !== undefined) {
            throw new Error(`${name}: the default scaffold set "private" in package.json`);
        }
        run(`node ${JSON.stringify(tscBin)} -p ${name}/tsconfig.json`, { cwd: appDir });
        run(`node ${name}/build.mjs`, { cwd: appDir });
        const css = join(appDir, name, 'dist', 'css', 'index.css');
        if (readFileSync(css, 'utf-8').trim() === '') throw new Error(`${name}: dist/css/index.css is empty`);
        // The `types` target the scaffolded package.json points its
        // stylesheet exports at — written by the kit, not the template.
        if (!existsSync(join(appDir, name, 'dist', 'css', 'index.d.ts'))) {
            throw new Error(`${name}: dist/css/index.d.ts (the ./css exports' types) was not written`);
        }
        if (targets.includes('lynx')) {
            const lynx = join(appDir, name, 'dist', 'lynx', 'index.css');
            if (readFileSync(lynx, 'utf-8').trim() === '') throw new Error(`${name}: dist/lynx/index.css is empty`);
        }
        console.log(`   ✓ ${name} (--brief ${brief} --targets ${targets}) scaffolded, compiled and built`);
    }

    // The author's next steps are publishing it and an app installing it
    // (#591). `npm pack` runs the scaffold's `prepack`, so what `validate`
    // left in dist — the kit's imports — must not get into the tarball.
    step('Pack the scaffolded design systems, install each alone and import its entry points');
    checkPackagesAlone(packed, scaffolds.map(({ name }) => {
        run(`node ${JSON.stringify(tscBin)} -p ${name}/tsconfig.json`, { cwd: appDir });
        run(`npm pack --loglevel=error --pack-destination ${JSON.stringify(tarballDir)}`, { cwd: join(appDir, name) });
        const { version } = readJson(join(appDir, name, 'package.json'));
        const tarball = join(tarballDir, `${name}-${version}.tgz`);
        return { name, version, tarball, publishedManifest: JSON.parse(readFileFromTarball(tarball, 'package/package.json')) };
    }));

    step('✅ Pack smoke test passed');
}

try {
    main();
} catch (err) {
    console.error('\n❌ Pack smoke test failed:', err.message);
    console.error(`   Sandbox preserved for inspection: ${sandbox}`);
    process.exitCode = 1;
    process.exit(1);
}

try {
    rmSync(sandbox, { recursive: true, force: true });
} catch {
    // ignore
}
