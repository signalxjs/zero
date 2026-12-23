/**
 * Grid — two-dimensional layout whose spacing comes from the design system.
 *
 * ```tsx
 * <Grid cols={{ base: 1, md: 2, lg: 4 }} gap="lg">
 *     <Card.Root>…</Card.Root>
 *     <Grid.Cell span="full"><Card.Root>…</Card.Root></Grid.Cell>
 * </Grid>
 *
 * <Grid cols="auto" track="md" gap="md">…</Grid>
 * ```
 *
 * `cols="auto"` reflows by available width with no breakpoint named at all,
 * which is usually what a collection of cards wants; `track` sets how narrow
 * a column may get first. See `anatomy.ts`.
 */
import { component, compound } from 'sigx';
import type { Define } from 'sigx';
import { renderAsChild } from '../../contract/as-child.js';
import { layoutAttrs } from '../../contract/layout-attrs.js';
import type { LayoutProp, LayoutValue, Responsive } from '../../contract/layout-attrs.js';
import { htmlAttrs } from '../../contract/props.js';
import type { PartProps, WithAsChild, WithClass, WithHtmlAttrs } from '../../contract/props.js';
import { gridAnatomy } from './anatomy.js';

const SCOPE = gridAnatomy.scope;

/**
 * Where an item sits in its own column. Not Stack's whole vocabulary (#598):
 * a Grid resolves `justify` to `justify-items`, which has no `space-*` value,
 * and its columns are `1fr`, so there is no room between them to share out.
 * `between`, `around` and `evenly` did nothing; now they are a type error.
 */
export type GridJustify = Exclude<LayoutValue<'justify'>, 'between' | 'around' | 'evenly'>;

export type GridRootProps =
    & WithClass
    & WithHtmlAttrs
    & Define.Prop<'cols', LayoutProp<'cols'>, false>
    & Define.Prop<'track', LayoutProp<'track'>, false>
    & Define.Prop<'gap', LayoutProp<'gap'>, false>
    & Define.Prop<'gapX', LayoutProp<'gap-x'>, false>
    & Define.Prop<'gapY', LayoutProp<'gap-y'>, false>
    & Define.Prop<'pad', LayoutProp<'pad'>, false>
    & Define.Prop<'padX', LayoutProp<'pad-x'>, false>
    & Define.Prop<'padY', LayoutProp<'pad-y'>, false>
    & Define.Prop<'align', LayoutProp<'align'>, false>
    & Define.Prop<'justify', Responsive<GridJustify>, false>
    & WithAsChild
    & Define.Slot<'default', PartProps>;

const GridRoot = component<GridRootProps>(({ props, slots }) => {
    return () => {
        const bag: PartProps = {
            ...htmlAttrs(props),
            'data-scope': SCOPE,
            'data-part': 'root',
            ...layoutAttrs({
                'cols': props.cols,
                'track': props.track,
                'gap': props.gap,
                'gap-x': props.gapX,
                'gap-y': props.gapY,
                'pad': props.pad,
                'pad-x': props.padX,
                'pad-y': props.padY,
                'align': props.align,
                'justify': props.justify,
            }, gridAnatomy.parts.root.layout),
        };
        if (props.asChild) return renderAsChild(slots.default, bag);
        return (
            <div class={props.class} {...bag}>
                {slots.default?.(bag)}
            </div>
        );
    };
}, { name: 'Grid.Root' });

export type GridCellProps =
    & WithClass
    & WithHtmlAttrs
    & WithAsChild
    /** How many columns to span, or `full` for the whole row. */
    & Define.Prop<'span', LayoutProp<'span'>, false>
    & Define.Slot<'default', PartProps>;

const GridCell = component<GridCellProps>(({ props, slots }) => {
    return () => {
        const bag: PartProps = {
            ...htmlAttrs(props),
            'data-scope': SCOPE,
            'data-part': 'cell',
            ...layoutAttrs({ span: props.span }, gridAnatomy.parts.cell.layout),
        };
        if (props.asChild) return renderAsChild(slots.default, bag);
        return (
            <div class={props.class} {...bag}>
                {slots.default?.(bag)}
            </div>
        );
    };
}, { name: 'Grid.Cell' });

export const Grid = compound(GridRoot, {
    Root: GridRoot,
    Cell: GridCell,
});
