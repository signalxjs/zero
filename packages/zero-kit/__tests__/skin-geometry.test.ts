/**
 * Two geometry mistakes every other check let through, because both compile to
 * valid CSS: they are read off the compiled recipes of all six skins here.
 */
import { describe, expect, it } from 'vitest';
import type { DesignSystemInput, RecipeInput } from '@sigx/zero-kit';
import { designSystem as basicDS } from '@sigx/zero-basic';
import { designSystem as daisyDS } from '@sigx/zero-daisyui';
import { designSystem as materialDS } from '@sigx/zero-material';
import { designSystem as brutalistDS } from '@sigx/zero-brutalist';
import { designSystem as herouiDS } from '@sigx/zero-heroui';
import { designSystem as carbonDS } from '@sigx/zero-carbon';

const SKINS = Object.entries({
    basic: basicDS, daisyui: daisyDS, material: materialDS, brutalist: brutalistDS, heroui: herouiDS, carbon: carbonDS,
}) as unknown as Array<[string, DesignSystemInput]>;

const recipeOf = (ds: DesignSystemInput, scope: string): RecipeInput => ds.recipes.find((r) => r.component === scope)!;

/** The px of a length, or of a multiple of a `--size-*` unit. */
function px(value: string, ds: DesignSystemInput): number {
    const size = (ds.tokens.system as { size?: Record<string, string> }).size ?? {};
    const factors = value.replace(/^calc\((.*)\)$/, '$1').split('*').map((part) => {
        const unit = /^var\(--size-([\w-]+)\)$/.exec(part.trim());
        const n = /^([\d.]+)(px|rem)?$/.exec((unit ? size[unit[1]!]! : part).trim());
        if (!n) throw new Error(`cannot read the length "${value}"`);
        return Number(n[1]) * (n[2] === 'rem' ? 16 : 1);
    });
    return factors.reduce((a, b) => a * b, 1);
}

/** Parts that sit in a flex row and shrink to it, so the inset never overflows (measured). */
const SHRINKS = new Set(['input.input']);

describe.each(SKINS)('%s', (_name, ds) => {
    it('a spinner is large enough to see, and grows with its size (#599)', () => {
        const recipe = recipeOf(ds, 'spinner');
        const standard = recipe.tokens!['--spinner-size']!;
        const sizes = Object.values(recipe.variants!.size!).map((parts) =>
            px((parts.root?.base?.['--spinner-size'] as string | undefined) ?? standard, ds));
        // `--size-field` is the 4px UNIT control sizes multiply, not a height.
        for (const size of sizes) expect(size).toBeGreaterThanOrEqual(12);
        expect(sizes).toEqual([...sizes].sort((a, b) => a - b));
        expect(new Set(sizes).size).toBe(sizes.length);
    });

    it('a full-width part with a padding or border is border-box (#600)', () => {
        // Without an app-wide reset, `inline-size: 100%` plus a padding is
        // wider than what the part sits in. A button is border-box anyway.
        const wide: string[] = [];
        for (const recipe of ds.recipes) {
            for (const [part, spec] of Object.entries(recipe.parts ?? {})) {
                const base = (spec.base ?? {}) as Record<string, unknown>;
                if (base.inlineSize !== '100%' && base.width !== '100%') continue;
                const inset = ['padding', 'paddingInline', 'border', 'borderInline']
                    .some((prop) => base[prop] !== undefined && !/^(0|none)$/.test(String(base[prop])));
                const name = `${recipe.component}.${part}`;
                if (inset && base.boxSizing !== 'border-box' && !SHRINKS.has(name)) wide.push(name);
            }
        }
        expect(wide).toEqual([]);
    });
});
