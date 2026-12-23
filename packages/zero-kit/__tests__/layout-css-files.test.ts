/**
 * The documented per-component imports are enough for the layout tier (#597).
 *
 * `./css/tokens` + `./css/stack` gave a `<Row gap="md">` with no gap: the
 * rules that say what `md` is were in `index.css` alone. These read the FILES
 * an app imports, not the compiled strings, because the files were the bug.
 */
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compileDesignSystem, documentCss, writeArtifacts } from '@sigx/zero-kit';
import type { DesignSystemInput, ManifestComponent } from '@sigx/zero-kit';
import { anatomies } from '@sigx/zero/anatomy';
import { designSystem as basicDS } from '@sigx/zero-basic';
import { designSystem as daisyDS } from '@sigx/zero-daisyui';
import { designSystem as materialDS } from '@sigx/zero-material';
import { designSystem as brutalistDS } from '@sigx/zero-brutalist';
import { designSystem as herouiDS } from '@sigx/zero-heroui';
import { designSystem as carbonDS } from '@sigx/zero-carbon';

const manifest = { components: Object.values(anatomies).map((a) => a.toJSON()) as ManifestComponent[] };
const SKINS = Object.entries({
    basic: basicDS, daisyui: daisyDS, material: materialDS, brutalist: brutalistDS, heroui: herouiDS, carbon: carbonDS,
}) as Array<[string, DesignSystemInput]>;

const dirs: string[] = [];
async function filesOf(ds: DesignSystemInput) {
    const dir = await mkdtemp(join(tmpdir(), 'zero-layout-css-'));
    dirs.push(dir);
    await writeArtifacts(compileDesignSystem(ds, manifest), dir);
    const read = (file: string) => readFile(join(dir, 'css', file), 'utf8');
    return { tokens: await read('tokens.css'), index: await read('index.css') };
}
afterAll(() => Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true }))));

const layoutSelectors = (css: string): string[] => css.match(/\[data-scope\]\[data-part\]\[data-l-[^\]]+\]/g) ?? [];

describe.each(SKINS)('%s', (_name, ds) => {
    let css: Awaited<ReturnType<typeof filesOf>>;
    beforeAll(async () => { css = await filesOf(ds); });

    it('tokens.css says what every layout value is, per breakpoint too', () => {
        expect(css.tokens).toMatch(/\[data-l-gap="md"\] \{\s*--l-gap: var\(--space-md\);/);
        expect(css.tokens).toContain('[data-l-cols="2"]');
        const breakpoint = Object.keys(ds.tokens.breakpoints ?? {})[0]!;
        expect(css.tokens).toContain(`[data-l-${breakpoint}-gap="md"]`);
        expect(layoutSelectors(css.tokens)).toEqual(layoutSelectors(css.index));
    });

    it('in the recipes layer, after the layer order', () => {
        const order = css.tokens.indexOf('@layer zero.fallback, zero.tokens, zero.recipes, zero.structure;');
        const layer = css.tokens.indexOf('@layer zero.recipes {');
        expect(order).toBeGreaterThanOrEqual(0);
        expect(layer).toBeGreaterThan(order);
        expect(css.tokens.indexOf('[data-l-gap="md"]')).toBeGreaterThan(layer);
    });

    it('index.css holds the rules once', () => {
        const selectors = layoutSelectors(css.index);
        expect(new Set(selectors).size).toBe(selectors.length);
    });
});

it('leaves the rest of a design system\'s `css` out of tokens.css', async () => {
    // Importing the tokens must not restyle the page.
    const base = basicDS as DesignSystemInput;
    const { tokens, index } = await filesOf({ ...base, css: [...(base.css ?? []), documentCss(base.tokens)] });
    expect(index).toMatch(/body\s*\{/);
    expect(tokens).not.toMatch(/body\s*\{/);
    expect(tokens).toContain('[data-l-gap="md"]');
});

it('changes nothing for a design system without the layout tier', async () => {
    const base = basicDS as DesignSystemInput;
    const compiled = compileDesignSystem({ ...base, css: [] }, manifest);
    expect(compiled.layoutTableCss).toBeUndefined();
    expect((await filesOf({ ...base, css: [] })).tokens).toBe(compiled.tokensCss);
});
