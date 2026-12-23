/** `settleHiddenSelect` is public (#595): a control that posts through its own hidden `<select>` needs it. */
import { describe, expect, it } from 'vitest';
import { settleHiddenSelect } from '@sigx/zero/behaviors';
import * as root from '@sigx/zero';

const select = (...values: string[]) => ({ options: values.map((value) => ({ value, selected: true })) });
const selected = (node: ReturnType<typeof select>) => node.options.filter((o) => o.selected).map((o) => o.value);

describe('settleHiddenSelect', () => {
    it('selects the chosen option and clears the rest', () => {
        const node = select('', 'a', 'b');
        settleHiddenSelect(node, ['b'], false);
        expect(selected(node)).toEqual(['b']);
    });

    it('selects the placeholder while nothing is chosen, in single mode only', () => {
        const single = select('', 'a');
        settleHiddenSelect(single, [], false);
        expect(selected(single)).toEqual(['']);
        const multiple = select('a', 'b');
        settleHiddenSelect(multiple, [], true);
        expect(selected(multiple)).toEqual([]);
    });

    it('is on the package root', () => {
        expect(root.settleHiddenSelect).toBe(settleHiddenSelect);
    });
});
