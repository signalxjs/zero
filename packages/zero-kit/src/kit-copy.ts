/**
 * A design system without the kit (#589, #591).
 *
 * A design system's modules call helpers from `@sigx/zero-kit/define`, and the
 * kit is a build tool: an app that installs the design system must not need it.
 * So the build puts what the design system uses next to its own code: the kit's
 * modules, as they are, into `<outDir>/zero-kit/`, and the imports in the
 * compiled files point there. Nothing is bundled. `/define` and everything it
 * reaches import nothing from outside (`ds-runtime-imports.test.ts` holds them
 * to it), and an app's bundler drops what it does not use.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { isBuiltin } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { StandardBuildLogger } from './build.js';
import { nearestPackageDir, zeroKitVersion } from './discover.js';
import { scanImports } from './import-scan.js';

const KIT = '@sigx/zero-kit';
const DEFINE = `${KIT}/define`;
const FOLDER = 'zero-kit';
/** First line of the generated barrel. What tells our folder from an author's own `zero-kit/`. */
const MARK = `// Copied from ${KIT}`;

const isDts = (file: string): boolean => /\.d\.m?ts$/.test(file);
const isCode = (file: string): boolean => /\.m?js$/.test(file);
const posix = (path: string): string => path.split(sep).join('/');
const packageOf = (id: string): string => id.split('/').slice(0, id.startsWith('@') ? 2 : 1).join('/');

interface PackageManifest {
    name?: string;
    private?: boolean;
    main?: unknown;
    types?: unknown;
    exports?: unknown;
    dependencies?: Record<string, string>;
    peerDependencies?: Record<string, string>;
    peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

/** The kit's package directory: this module is in its `dist`, or in `src` in this repo's tests. */
const kitRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

function checkedKit(dist: string): string {
    if (!existsSync(join(dist, 'define.js'))) {
        throw new Error(`[zero-kit] build ${KIT} first (${join(dist, 'define.js')} is missing)`);
    }
    return dist;
}

interface KitExport { from: string; type: boolean }

/** Export name → the kit module that has it, read off a barrel's declarations. */
function barrel(dist: string, file: 'define' | 'index'): Map<string, KitExport> {
    const exports = new Map<string, KitExport>();
    const source = readFileSync(join(dist, `${file}.d.ts`), 'utf8');
    for (const [, type, names, from] of source.matchAll(/^export (type )?\{([^}]*)\} from '([^']+)'/gm)) {
        for (const name of names!.split(',').map((part) => part.trim()).filter(Boolean)) {
            exports.set(name, { from: from!, type: type !== undefined });
        }
    }
    return exports;
}

/** Every compiled file below `outDir`, without the copied kit. */
function compiledFiles(outDir: string): string[] {
    if (!existsSync(outDir)) return [];
    return readdirSync(outDir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && (isCode(entry.name) || isDts(entry.name)))
        .map((entry) => join(entry.parentPath, entry.name))
        .filter((file) => {
            const parts = relative(outDir, file).split(sep);
            return parts[0] !== FOLDER && !parts.includes('node_modules');
        });
}

/** Every string in `exports`, `main` and `types`, whatever the conditions are called. */
function entryPatterns(value: unknown): string[] {
    if (typeof value === 'string') return [value];
    return value !== null && typeof value === 'object' ? Object.values(value).flatMap(entryPatterns) : [];
}

/**
 * The files an app can get to: the package's entry points and what they import.
 * A test that `tsc` compiled along may import anything. All files, when no
 * entry point leads into `outDir`.
 */
function reachable(files: readonly string[], packageDir: string, manifest: PackageManifest): Set<string> {
    const known = new Set(files);
    const patterns = [manifest.exports, manifest.main, manifest.types].flatMap(entryPatterns)
        .map((pattern) => resolve(packageDir, pattern));
    const queue = files.filter((file) => patterns.some((pattern) => {
        const [head, ...rest] = pattern.split('*');
        return rest.length === 0 ? file === pattern : file.startsWith(head!) && file.endsWith(rest.at(-1)!);
    }));
    if (queue.length === 0) return known;
    const seen = new Set(queue);
    while (queue.length > 0) {
        const file = queue.pop()!;
        for (const { id } of scanImports(readFileSync(file, 'utf8'))) {
            if (!id.startsWith('.')) continue;
            const target = resolve(dirname(file), isDts(file) ? id.replace(/\.(m?)js$/, '.d.$1ts') : id);
            if (!known.has(target) || seen.has(target)) continue;
            seen.add(target);
            queue.push(target);
        }
    }
    return seen;
}

export interface CopyKitOptions {
    /** The package's `dist`, with the compiled modules in it. */
    outDir: string;
    /**
     * Files the build generated itself. An ecosystem component one of them
     * re-exports has its own warning (`warnUninstallableApiImports`).
     */
    generated?: readonly string[];
    /** The design system's name, for messages. */
    name: string;
    /** Where the kit's compiled modules are. */
    kit?: string;
    logger: StandardBuildLogger;
}

/**
 * Copies what the compiled files in `outDir` use of the kit and points their
 * imports at the copy. Running it again gives the same result, also when the
 * compiler rewrote only some of the files. Throws when an app could not load
 * the package because its code imports a package the manifest does not mention,
 * or something of the kit that can't be copied; for a `private` package, which
 * no app installs, that is a warning.
 */
export function copyKit({ outDir, generated = [], name, kit = join(kitRoot, 'dist'), logger }: CopyKitOptions): void {
    const files = compiledFiles(outDir);
    if (files.length === 0) return;
    const packageDir = nearestPackageDir(outDir);
    const manifestFile = join(packageDir, 'package.json');
    const manifest = (existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {}) as PackageManifest;
    const required = new Set([
        ...Object.keys(manifest.dependencies ?? {}),
        ...Object.keys(manifest.peerDependencies ?? {}).filter((dep) => !manifest.peerDependenciesMeta?.[dep]?.optional),
    ]);

    const folder = join(outDir, FOLDER);
    const barrelFile = join(folder, 'index');
    const problems: string[] = [];

    if (required.has(KIT)) {
        logger.log(`[${name}] ${KIT} is a dependency an app installs, so its helpers are not copied`);
    } else {
        copyModules();
    }

    const reached = reachable(files, packageDir, manifest);
    const skipped = new Set(generated.map((file) => resolve(file)));
    for (const file of files) {
        if (!reached.has(file) || skipped.has(file)) continue;
        for (const { id } of scanImports(readFileSync(file, 'utf8'))) {
            if (/^[./#]/.test(id) || /^[a-z]+:/i.test(id) || isBuiltin(id)) continue;
            const pkg = packageOf(id);
            if (pkg === manifest.name || required.has(pkg)) continue;
            const found = `${where(file)} imports "${id}"`;
            if (pkg === KIT) {
                problems.push(`${found}. Only what ${DEFINE} exports can be copied`);
            } else if (manifest.peerDependencies?.[pkg] !== undefined) {
                // Declared: an entry point of its own for it is a common setup.
                // In a declaration it is no news either.
                if (!isDts(file)) logger.warn(`[${name}] ${found}, an optional peer: an app without it can't load what imports this file`);
            } else if (isDts(file)) {
                // Compiled code has no type imports left, so the package loads.
                logger.warn(`[${name}] ${found}, which package.json does not declare: the types are incomplete in an app without ${pkg}`);
            } else {
                problems.push(`${found}, which package.json does not list under dependencies or peerDependencies`);
            }
        }
    }
    if (problems.length === 0) return;
    const message = `[${name}] an app that installs this package could not use it:\n   - ${[...new Set(problems)].join('\n   - ')}`;
    if (!manifest.private) throw new Error(message);
    logger.warn(message);

    function where(file: string): string {
        return posix(relative(packageDir, file));
    }

    function copyModules(): void {
        /** The names used from the kit, by the extension of the files that use them. */
        const used = new Map<'.js' | '.d.ts', Set<string>>();
        const rewrites: { file: string; source: string; at: { start: number; end: number }[] }[] = [];
        let dist: string | undefined;
        let define = new Map<string, KitExport>();
        let index = new Map<string, KitExport>();

        for (const file of files) {
            const source = readFileSync(file, 'utf8');
            const dts = isDts(file);
            const at: { start: number; end: number }[] = [];
            for (const { id, names, start, end } of scanImports(source)) {
                const copied = id.startsWith('.') && resolve(dirname(file), id) === `${barrelFile}.js`;
                // Declarations take types from the kit's root as well.
                if (!copied && id !== DEFINE && !(dts && id === KIT)) continue;
                if (dist === undefined) {
                    dist = checkedKit(kit);
                    define = barrel(dist, 'define');
                    index = barrel(dist, 'index');
                }
                const extension = dts ? '.d.ts' : '.js';
                const taken = used.get(extension) ?? new Set<string>();
                used.set(extension, taken);
                const wanted = names === '*' ? [...define.keys()] : names;
                const missing = wanted.filter((n) => !define.has(n) && !(dts && index.has(n)));
                if (missing.length > 0) {
                    problems.push(`${where(file)} imports ${missing.join(', ')} from "${id}", which has no such export`);
                }
                for (const n of wanted) {
                    if (missing.includes(n) || (!dts && define.get(n)!.type)) continue;
                    taken.add(n);
                }
                if (!copied) at.push({ start, end });
            }
            if (at.length > 0) rewrites.push({ file, source, at });
        }

        const ours = [`${barrelFile}.js`, `${barrelFile}.d.ts`]
            .some((file) => existsSync(file) && readFileSync(file, 'utf8').startsWith(MARK));
        if (used.size === 0) {
            if (ours) rmSync(folder, { recursive: true, force: true });
            return;
        }
        if (existsSync(folder) && !ours) {
            throw new Error(`[${name}] the kit's helpers are copied to ${where(folder)}/, which has other files in it — rename that folder in the sources, or remove a leftover`);
        }
        rmSync(folder, { recursive: true, force: true });

        const lookup = (n: string): KitExport => define.get(n) ?? index.get(n)!;
        for (const [extension, names] of used) write(dist!, names, extension, lookup);
        // In the published package; in this repo it is at the root.
        const license = [kitRoot, join(kitRoot, '..', '..')].map((dir) => join(dir, 'LICENSE')).find((file) => existsSync(file));
        if (license) cpSync(license, join(folder, 'LICENSE'));

        // Only inside the quotes, so every line stays where the source map has it.
        for (const { file, source, at } of rewrites) {
            const target = posix(relative(dirname(file), `${barrelFile}.js`));
            const specifier = target.startsWith('.') ? target : `./${target}`;
            let out = '';
            let from = 0;
            for (const { start, end } of at) {
                out += source.slice(from, start) + specifier;
                from = end;
            }
            writeFileSync(file, out + source.slice(from));
        }
        logger.log(`[${name}] copied the ${KIT} helpers it uses to ${where(folder)}/`);
    }

    /** The barrel for `names` and the modules behind it, as code or as declarations. */
    function write(dist: string, names: ReadonlySet<string>, extension: '.js' | '.d.ts', lookup: (name: string) => KitExport): void {
        const queue: string[] = [];
        const lines = [...names].sort().map((n) => {
            const { from, type } = lookup(n);
            queue.push(from);
            return `export ${type ? 'type ' : ''}{ ${n} } from '${from}';`;
        });
        mkdirSync(folder, { recursive: true });
        writeFileSync(`${barrelFile}${extension}`, [
            `${MARK} ${zeroKitVersion() ?? ''} by the build: the helpers this package uses. Do not edit.`,
            '// MIT, see LICENSE.',
            ...lines,
            '',
        ].join('\n'));

        const copied = new Set<string>();
        while (queue.length > 0) {
            const module = posix(join(queue.pop()!)).replace(/\.js$/, extension);
            if (copied.has(module)) continue;
            copied.add(module);
            const source = readFileSync(join(dist, module), 'utf8');
            for (const { id } of scanImports(source)) {
                if (id.startsWith('.')) queue.push(posix(join(dirname(module), id)));
                else problems.push(`the kit's ${module} imports "${id}", so what this package takes from it can't be copied`);
            }
            mkdirSync(dirname(join(folder, module)), { recursive: true });
            // The source maps stay behind: they point at the kit's sources.
            writeFileSync(join(folder, module), source.replace(/^\/\/# sourceMappingURL=.*\n?/m, ''));
        }
    }
}
