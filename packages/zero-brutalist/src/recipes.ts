/**
 * zero-brutalist recipes — the brief, applied to zero's anatomy.
 *
 * Brutalism is mostly three moves repeated: a thick black border, a hard
 * offset shadow, and uppercase tracked-out mono labels. Pressing something
 * shoves it into its own shadow.
 */
import type { CssProps, PartStyles, RecipeInput } from '@sigx/zero-kit';
import { axisRoles, popupArrow, popupArrowHost, tableStackAt } from '@sigx/zero-kit/define';
import { roles, tokens } from './tokens.js';

/**
 * Every role a consumer can pass as `color`, derived from the declaration
 * rather than retyped — a role declared in `tokens.ts` but missing here would
 * silently render primary. Roles opting out of `-content` or `-soft` are
 * fills or hairlines, not action colours; this design system declares none.
 */
const ROLES = axisRoles(roles);

/** Uppercase, tracked out, mono, heavy — the brief's label treatment. */
const label: CssProps = {
    fontFamily: 'var(--font-mono)',
    fontWeight: 'var(--weight-semibold)',
    letterSpacing: 'var(--tracking-wide)',
    textTransform: 'uppercase',
};

const inked: CssProps = {
    border: 'var(--border) solid var(--color-base-content)',
    borderRadius: '0',
    background: 'var(--color-base-100)',
    color: 'var(--color-base-content)',
};

/**
 * "…and the reading direction is right-to-left" — appended to a selector, never
 * written alone.
 *
 * `:where()` is forgiving, so an engine without `:dir()` drops that one argument
 * and still matches the attribute forms. It also contributes no specificity, so
 * a rule using it ties with the one it corrects and wins on source order —
 * declare it after, not before.
 *
 * Only for what has no logical property: a `transform`, a keyframe, a glyph that
 * points. Anything with an `inset-inline-*` or `margin-inline-*` spelling should
 * use that instead and need no rule at all.
 */
const rtl = ':where(:dir(rtl), [dir="rtl"], [dir="rtl"] *)';

const focusRing: Record<string, CssProps> = {
    'focus-visible': {
        outline: 'var(--border) solid var(--color-primary)',
        outlineOffset: '3px',
    },
};

/** Hovering shoves the element part-way into its own shadow. */
const shift = (n: string): CssProps => ({
    boxShadow: 'var(--shadow-xs)',
    transform: `translate(${n}, ${n})`,
});

const motion = (props: string): string =>
    props.split(', ').map((p) => `${p} var(--duration-fast) var(--ease-standard)`).join(', ');

// ── Button ────────────────────────────────────────────────────────────────
/**
 * The swipe-to-dismiss offset (#293): `createSwipe` publishes the drag as
 * `--swipe-x` / `--swipe-y` on a toast root or a drawer sheet, and this is
 * the one place it is read — composed first into the part's `transform`, so
 * an enter/exit offset or a slide rides on top of it. Unset, it is nothing.
 */
const SWIPE = 'translate(var(--swipe-x, 0px), var(--swipe-y, 0px))';

/**
 * Enter/exit presence for a top-layer popup.
 *
 * Zero never unmounts a popup; it toggles `data-state` and calls the native
 * `showPopover()` / `showModal()`. Transitioning `display` and `overlay` with
 * `allow-discrete` is all the platform needs — the browser keeps the element
 * in the top layer for the length of the exit, so two declarations buy both
 * directions. `@starting-style` supplies the state the entry animates FROM.
 *
 * `overlay` is Chromium-only as of writing; elsewhere zero holds the native
 * close back until this exit has played (#17), so both directions animate.
 */
const popupPresence = (from: string): PartStyles => ({
    base: {
        opacity: '0',
        transform: from,
        transition: 'opacity var(--duration-fast) var(--ease-standard), '
            + 'transform var(--duration-fast) var(--ease-standard), '
            + 'display var(--duration-fast) allow-discrete, '
            + 'overlay var(--duration-fast) allow-discrete',
    },
    states: { open: { opacity: '1', transform: 'none' } },
    at: {
        'starting-style': { states: { open: { opacity: '0', transform: from } } },
        'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: 'none' } } },
    },
});

/**
 * Enter/exit for a disclosure panel, which is not in the top layer.
 *
 * Collapsible and Accordion are native `<details>`, so the panel lives inside
 * the browser's `::details-content`. `interpolate-size: allow-keywords`
 * unlocks `auto` as a transition endpoint — set on the element itself rather
 * than globally, so nothing outside this design system changes behaviour.
 *
 * No panel exit (#276): the other skins animate a close on the panel from
 * the runtime's `--*-panel-height`, in every engine; brutalist opts out and
 * keeps the one transition above. With no panel animation to wait for, zero
 * drops `open` on the next frame and this transition plays the close in
 * Chromium; elsewhere it cuts, which this skin is content to do.
 */
const disclosurePresence: PartStyles = {
    base: { interpolateSize: 'allow-keywords' },
    selectors: {
        '&::details-content': {
            blockSize: '0',
            overflow: 'hidden',
            transition: 'block-size var(--duration-normal) var(--ease-standard), '
                + 'content-visibility var(--duration-normal) allow-discrete',
        },
        '&[open]::details-content': { blockSize: 'auto' },
    },
    at: { 'reduced-motion': { selectors: { '&::details-content': { transition: 'none' } } } },
};

/**
 * Collapsible's non-native mode (#453): a `<div>` root, a `<button>` trigger
 * and a panel hidden with `hidden="until-found"`. Nothing lives on
 * `::details-content` there, so the panel does that wrapper's work itself:
 * collapsed while `hidden` (the UA's `content-visibility: hidden` keeps the
 * box — padding and border included — on the page), clipped so its content
 * never spills out of a box that is growing or shrinking, and shown
 * at once when open — a hard cut, like the native open and close here.
 * Inert in native mode: a native panel is never `hidden`, and its block size
 * never moves.
 *
 * The trigger sheds the paint a UA `<button>` has and a `<summary>` never
 * had — only where the recipe's own base leaves a property unset, since this
 * rule (`:where(button)`, the base's specificity) is emitted after it.
 * Web-only, like `hidden="until-found"` itself.
 */
const BUTTON_RESET: CssProps = {
    appearance: 'none',
    margin: '0',
    padding: '0',
    border: '0',
    background: 'none',
    color: 'inherit',
    fontFamily: 'inherit',
    fontSize: 'inherit',
    fontWeight: 'inherit',
    fontStyle: 'inherit',
    lineHeight: 'inherit',
    letterSpacing: 'inherit',
    textTransform: 'inherit',
    textAlign: 'start',
    inlineSize: '100%',
    boxSizing: 'border-box',
};
/** The reset minus what `base` states itself (a `borderRadius` is no border). */
const summaryLike = (base: CssProps = {}): CssProps => {
    const own = Object.keys(base).filter((key) => !key.endsWith('Radius'));
    return Object.fromEntries(Object.entries(BUTTON_RESET)
        .filter(([key]) => !own.some((k) => k === key || k.startsWith(key))));
};
const withNonNative = (recipe: RecipeInput): RecipeInput => {
    const web = recipe.targets?.web ?? {};
    const trigger = web.parts?.trigger ?? {};
    const panel = web.parts?.panel ?? {};
    return {
        ...recipe,
        targets: {
            ...recipe.targets,
            web: {
                ...web,
                parts: {
                    ...web.parts,
                    trigger: {
                        ...trigger,
                        selectors: { ...trigger.selectors, '&:where(button)': summaryLike(recipe.parts.trigger?.base) },
                    },
                    panel: {
                        ...panel,
                        base: { ...panel.base, overflow: 'clip' },
                        selectors: {
                            ...panel.selectors,
                            '&[data-state="closed"][hidden]': {
                                blockSize: '0',
                                paddingBlock: '0',
                                borderBlockWidth: '0',
                                animation: 'none',
                            },
                        },
                    },
                },
            },
        },
    };
};

/**
 * Merge presence into a part's own styles per KEY, not per block: a recipe
 * that already writes `states: { open: {} }` — the "deliberately unstyled"
 * idiom — would otherwise replace the open state presence needs and silently
 * lose the entry animation.
 */
const mergeKeyed = <T extends Record<string, CssProps>>(a: T | undefined, b: T | undefined): T =>
    Object.fromEntries(
        [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])]
            .map((key) => [key, { ...a?.[key], ...b?.[key] }]),
    ) as T;

const withPresence = (presence: PartStyles, styles: PartStyles): PartStyles => ({
    base: { ...presence.base, ...styles.base },
    states: mergeKeyed(presence.states, styles.states),
    selectors: mergeKeyed(presence.selectors, styles.selectors),
    at: Object.fromEntries(
        [...new Set([...Object.keys(presence.at ?? {}), ...Object.keys(styles.at ?? {})])].map(
            (key) => [key, withPresence(presence.at?.[key] ?? {}, styles.at?.[key] ?? {})],
        ),
    ),
});

export const button: RecipeInput = {
    component: 'button',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--btn-accent': 'The fill of the solid variant.',
            '--btn-on-accent': 'The ink on --btn-accent.',
            '--btn-soft': 'The soft fill (soft variant, unfilled hover).',
        },
    },
    tokens: {
        '--btn-accent': 'var(--color-primary)',
        '--btn-on-accent': 'var(--color-primary-content)',
        '--btn-soft': 'var(--color-primary-soft)',
    },
    parts: {
        // The loading spinner (#50): a real part zero renders before the
        // label while `loading`, drawn as a ring in `currentColor` with one
        // transparent quadrant — it takes whatever ink the variant chose.
        // A literal duration and an explicit reduced-motion `none`: the kit
        // collapses `--duration-*` under reduced motion, and an infinite
        // loop at ~0s strobes rather than stops.
        spinner: {
            base: {
                boxSizing: 'border-box',
                inlineSize: '1em',
                blockSize: '1em',
                flex: 'none',
                borderRadius: '0',
                border: 'calc(var(--border) * 2) solid currentColor',
                borderBlockStartColor: 'transparent',
                animation: 'zero-brutalist-btn-spin 0.9s linear infinite',
            },
            at: { 'reduced-motion': { base: { animation: 'none' } } },
        },
        root: {
            base: {
                appearance: 'none',
                // An asChild `<a>` gets no UA underline (see the README's
                // link-button note for the unlayered `a { color }` case).
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--space-sm)',
                ...inked,
                ...label,
                lineHeight: 'var(--leading-none)',
                boxShadow: 'var(--shadow-sm)',
                cursor: 'pointer',
                transition: motion('box-shadow, transform, background'),
            },
            states: {
                // Work in flight (`loading`, #50): still focusable, still legible —
                // the label is what the reader is waiting on — so no fade here.
                loading: { cursor: 'progress' },
                disabled: {
                    opacity: 'var(--disabled-opacity)',
                    cursor: 'not-allowed',
                    boxShadow: 'none',
                    transform: 'none',
                },
                hover: shift('1px'),
                ...focusRing,
            },
            // The stamp rides the runtime's press feedback, not `:active`:
            // same collapse of the hard shadow, but with keyboard parity and
            // drag-off semantics the pseudo-class can't guarantee. The :not
            // keeps specificity EQUAL to hover; pressed wins by source
            // order, exactly as :active did.
            selectors: { '&[data-pressed]:not([data-disabled])': { boxShadow: 'none', transform: 'translate(3px, 3px)' } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [
            c,
            {
                root: {
                    base: {
                        '--btn-accent': `var(--color-${c})`,
                        '--btn-on-accent': `var(--color-${c}-content)`,
                        '--btn-soft': `var(--color-${c}-soft)`,
                    },
                },
            },
        ])),
        variant: {
            solid: { root: { base: { background: 'var(--btn-accent)', color: 'var(--btn-on-accent)' } } },
            outline: { root: { base: { background: 'var(--color-base-100)', color: 'var(--color-base-content)' } } },
            soft: { root: { base: { background: 'var(--btn-soft)', color: 'var(--color-base-content)' } } },
            // Even "ghost" keeps the border. Brutalism has no invisible states.
            ghost: {
                root: {
                    base: { background: 'transparent', color: 'var(--color-base-content)', boxShadow: 'none' },
                    states: { hover: { background: 'var(--btn-soft)', transform: 'none' } },
                },
            },
        },
        size: {
            xs: { root: { base: { padding: 'var(--space-2xs) var(--space-sm)', fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { padding: 'var(--space-xs) var(--space-md)', fontSize: 'var(--text-xs)' } } },
            md: { root: { base: { padding: 'var(--space-sm) var(--space-lg)', fontSize: 'var(--text-sm)' } } },
            lg: { root: { base: { padding: 'var(--space-md) var(--space-xl)', fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { padding: 'var(--space-lg) var(--space-2xl)', fontSize: 'var(--text-lg)' } } },
        },
    },
    defaultVariants: { color: 'primary', variant: 'solid', size: 'md' },
    keyframes: { 'zero-brutalist-btn-spin': 'to { transform: rotate(360deg) }' },
};

// ── Tabs ──────────────────────────────────────────────────────────────────
export const tabs: RecipeInput = {
    component: 'tabs',
    // Accent defaults live in `tokens:` so the un-attributed render IS the
    // primary variant and `variants.color` only rebinds custom properties —
    // the toast shape.
    tokens: {
        '--tabs-accent': 'var(--color-primary)',
        '--tabs-on-accent': 'var(--color-primary-content)',
        // How far a tab paints outside its box: the focus ring's
        // border-weight outline + 3px offset, which also covers the 2px hard
        // shadow and the hover shove. The list's scroll box pads by it (#45).
        '--tabs-ring-room': 'calc(var(--border) + 3px)',
    },
    parts: {
        root: { base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' } },
        list: {
            // The row's own scroll box (#45), Pagination's and Stats' answer:
            // a row of labels wider than its column (a phone, a wide fallback
            // face) scrolls instead of pushing the page sideways. The padding
            // is room for what a tab paints outside itself, which the scroll
            // box would otherwise clip; the matching scroll padding keeps it
            // clear when focus scrolls a tab into view.
            base: {
                display: 'flex',
                gap: 'var(--space-sm)',
                overflowX: 'auto',
                padding: 'var(--tabs-ring-room)',
                scrollPaddingInline: 'var(--tabs-ring-room)',
            },
        },
        tab: {
            base: {
                appearance: 'none',
                ...inked,
                ...label,
                fontSize: 'var(--text-xs)',
                padding: 'var(--space-sm) var(--space-lg)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
                transition: motion('box-shadow, transform, background'),
            },
            states: {
                active: {
                    background: 'var(--tabs-accent)',
                    color: 'var(--tabs-on-accent)',
                    boxShadow: 'var(--shadow-sm)',
                },
                inactive: {},
                hover: shift('1px'),
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed', boxShadow: 'none' },
                ...focusRing,
            },
        },
        // Brutalism switches, it does not glide: the active tab's own flat
        // accent fill is the mark, so a `Tabs.Indicator` renders nothing
        // here (#283).
        indicator: { base: { display: 'none' } },
        // The tab's optional text wrapper (#530), which the indicator
        // measures for its content geometry: an icon beside the text sits on
        // its centre line, and the ink stays the tab's.
        'tab-label': { base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)' } },
        panel: {
            base: { ...inked, padding: 'var(--space-lg)', boxShadow: 'var(--shadow-md)', lineHeight: 'var(--leading-normal)' },
            states: { active: {}, inactive: {} },
        },
    },
    variants: {
        size: {
            xs: { tab: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-2xs) var(--space-sm)' } } },
            sm: { tab: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-md)' } } },
            // `md` is the un-attributed render: the base already IS the
            // middle step, so restating it here would be a second copy free
            // to drift. An empty entry emits no rule and keeps the base.
            md: {},
            lg: { tab: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-md) var(--space-xl)' } } },
            xl: { tab: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-lg) var(--space-2xl)' } } },
        },
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--tabs-accent': `var(--color-${c})`,
            '--tabs-on-accent': `var(--color-${c}-content)`,
        } } }])),
    },
};

// ── Disclosure ────────────────────────────────────────────────────────────
// The open header is a flat role fill — brutalism's word for "this one is
// active". The pair rides two custom properties declared in each recipe's
// `tokens:` (the toast shape), so `variants.color` only rebinds them and the
// `-content` ink keeps the pair's contrast guarantee under every role.
const disclosureTrigger: PartStyles = {
    base: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 'var(--space-md)',
        ...label,
        fontSize: 'var(--text-sm)',
        cursor: 'pointer',
        transition: motion('background'),
    },
    states: {
        open: { background: 'var(--disclosure-accent)', color: 'var(--disclosure-on-accent)' },
        closed: {},
        hover: { background: 'var(--color-base-200)' },
        disabled: { opacity: 'var(--disabled-opacity)' },
        ...focusRing,
    },
};

/**
 * The disclosure mark (#437): `collapsible.indicator` and
 * `accordion.indicator`, the optional part an app places inside the
 * trigger. A solid wedge in the trigger's ink — it inverts with the open
 * slab's fill — that flips outright rather than turning: brutalism cuts,
 * it does not ease. Symmetric, so nothing mirrors under RTL; the trigger's
 * `space-between` puts it at the trailing edge.
 */
const DISCLOSURE_WEDGE = 'polygon(0% 20%, 100% 20%, 50% 85%)';
const disclosureIndicator: PartStyles = {
    base: {
        flex: 'none',
        width: '0.75em',
        height: '0.75em',
        background: 'currentColor',
        clipPath: DISCLOSURE_WEDGE,
    },
    states: { open: { rotate: '180deg' }, closed: {} },
    at: {
        // Forced colours revalue the fill the clip cuts, and print drops
        // backgrounds: keep the wedge the trigger's ink.
        'forced-colors': { base: { forcedColorAdjust: 'none' } },
        print: { base: { printColorAdjust: 'exact' } },
    },
};

/** The accent default: the fixed `accent` role, exactly as before #321. */
const disclosureTokens = {
    '--disclosure-accent': 'var(--color-accent)',
    '--disclosure-on-accent': 'var(--color-accent-content)',
};

const disclosureColors = (): Record<string, Record<string, PartStyles>> =>
    Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
        '--disclosure-accent': `var(--color-${c})`,
        '--disclosure-on-accent': `var(--color-${c}-content)`,
    } } }]));

/**
 * The disclosure size ramp — the slab's single padding value stepped with the
 * label's type; the panel follows. `md` is the un-attributed render.
 */
const disclosureSizes: Record<string, Record<string, PartStyles>> = {
    xs: {
        trigger: { base: { padding: 'var(--space-xs)', fontSize: 'var(--text-xs)' } },
        panel: { base: { padding: 'var(--space-xs)' } },
    },
    sm: {
        trigger: { base: { padding: 'var(--space-sm)', fontSize: 'var(--text-xs)' } },
        panel: { base: { padding: 'var(--space-sm)' } },
    },
    md: {},
    lg: {
        trigger: { base: { padding: 'var(--space-lg)', fontSize: 'var(--text-md)' } },
        panel: { base: { padding: 'var(--space-lg)' } },
    },
    xl: {
        trigger: { base: { padding: 'var(--space-xl)', fontSize: 'var(--text-lg)' } },
        panel: { base: { padding: 'var(--space-xl)' } },
    },
};

export const collapsible: RecipeInput = withNonNative({
    component: 'collapsible',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--disclosure-accent': 'The accent of the open trigger.',
            '--disclosure-on-accent': 'The ink on --disclosure-accent.',
        },
    },
    tokens: disclosureTokens,
    parts: {
        root: withPresence(disclosurePresence, { base: { ...inked, boxShadow: 'var(--shadow-sm)' }, states: { open: {}, closed: {} } }),
        trigger: disclosureTrigger,
        indicator: disclosureIndicator,
        panel: {
            base: {
                padding: 'var(--space-md)',
                borderTop: 'var(--border) solid var(--color-base-content)',
                lineHeight: 'var(--leading-normal)',
            },
            states: { open: {}, closed: {} },
        },
    },
    variants: { color: disclosureColors(), size: disclosureSizes },
});

export const accordion: RecipeInput = {
    component: 'accordion',
    tokens: disclosureTokens,
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' },
            // `orientation="horizontal"` (#276): the slabs sit in a row.
            selectors: { '&[data-orientation="horizontal"]': { flexDirection: 'row', alignItems: 'start' } },
        },
        item: withPresence(disclosurePresence, {
            base: { ...inked, boxShadow: 'var(--shadow-sm)' },
            states: { open: {}, closed: {} },
            selectors: { '[data-scope="accordion"][data-part="root"][data-orientation="horizontal"] > &': { flex: '1 1 0', minInlineSize: '0' } },
        }),
        trigger: disclosureTrigger,
        indicator: disclosureIndicator,
        panel: {
            base: {
                padding: 'var(--space-md)',
                borderTop: 'var(--border) solid var(--color-base-content)',
                lineHeight: 'var(--leading-normal)',
            },
            states: { open: {}, closed: {} },
        },
    },
    variants: { color: disclosureColors(), size: disclosureSizes },
};

// ── Overlays ──────────────────────────────────────────────────────────────
const overlayTrigger: PartStyles = {
    base: {
        appearance: 'none',
        ...inked,
        ...label,
        fontSize: 'var(--text-xs)',
        padding: 'var(--space-sm) var(--space-lg)',
        boxShadow: 'var(--shadow-xs)',
        cursor: 'pointer',
    },
    states: { open: {}, closed: {}, hover: shift('1px'), disabled: { opacity: 'var(--disabled-opacity)' }, ...focusRing },
};

/**
 * The axes for the four slab overlay triggers (#321). Dialog, popover,
 * tooltip and menu carry their axis props on the TRIGGER — the anatomy's
 * carrier part. Their popups, top-layer siblings, mirror every axis
 * attribute the trigger renders (#514, `mirrorsAxes`), but this skin keeps
 * the axes on the slab: a colour or a size is the opener's, and the surface
 * stays the one black-bordered sheet whichever button opened it. Colour is the solid button's move: a flat role fill under the
 * black border, with the `-content` ink whose contrast the token pair
 * guarantees (brutalist light's `accent`/`warning` are far too pale to be
 * inks, so an ink treatment is not available here anyway). The hover shove
 * and pressed stamp touch only shadow/transform, so they ride along
 * untouched. Size is the tab ramp — the slab shares its resting metrics.
 */
const overlayTriggerColors = (): Record<string, Record<string, PartStyles>> =>
    Object.fromEntries(ROLES.map((c) => [c, { trigger: { base: {
        background: `var(--color-${c})`,
        color: `var(--color-${c}-content)`,
    } } }]));

const overlayTriggerSizes: Record<string, Record<string, PartStyles>> = {
    xs: { trigger: { base: { padding: 'var(--space-2xs) var(--space-sm)', fontSize: 'var(--text-xs)' } } },
    sm: { trigger: { base: { padding: 'var(--space-xs) var(--space-md)', fontSize: 'var(--text-xs)' } } },
    // `md` is the un-attributed render — `overlayTrigger` already IS the
    // middle step.
    md: {},
    lg: { trigger: { base: { padding: 'var(--space-md) var(--space-xl)', fontSize: 'var(--text-sm)' } } },
    xl: { trigger: { base: { padding: 'var(--space-lg) var(--space-2xl)', fontSize: 'var(--text-md)' } } },
};

export const dialog: RecipeInput = {
    component: 'dialog',
    parts: {
        trigger: overlayTrigger,
        popup: withPresence(popupPresence('translate(8px, 8px)'), {
            // Mobile-first: a full-bleed slab, then a shadowed card from `sm`.
            base: {
                // A <dialog> keeps the UA's `content-box`, and zero ships no
                // reset — so a width or max-width meant to leave a gutter
                // grew by the padding, and at phone width the popup ran past
                // both edges (#101). Its box is the border box.
                boxSizing: 'border-box',
                width: '100%',
                height: '100dvh',
                maxWidth: 'none',
                maxHeight: 'none',
                margin: '0',
                padding: 'var(--space-xl)',
                ...inked,
                border: 'none',
                boxShadow: 'none',
            },
            states: { open: {}, closed: {} },
            at: {
                sm: {
                    base: {
                        width: 'calc(100% - var(--space-2xl))',
                        maxWidth: '34rem',
                        // `auto` stretches an inset-positioned modal to fill; `fit-content`
                        // is the UA's own dialog default and hugs the content (#114).
                        height: 'fit-content',
                        maxHeight: 'calc(100% - var(--space-2xl))',
                        margin: 'auto',
                        border: 'var(--border) solid var(--color-base-content)',
                        boxShadow: 'var(--shadow-xl)',
                    },
                },
            },
        }),
        backdrop: {
            base: { background: 'oklch(0% 0 0 / 0.55)' },
            states: { open: {}, closed: {} },
        },
        title: {
            base: {
                margin: '0 0 var(--space-md)',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-2xl)',
                fontWeight: 'var(--weight-bold)',
                letterSpacing: 'var(--tracking-tight)',
                lineHeight: 'var(--leading-none)',
                textTransform: 'uppercase',
            },
        },
        description: {
            base: { margin: '0 0 var(--space-lg)', fontSize: 'var(--text-sm)', lineHeight: 'var(--leading-normal)' },
        },
        // Actions are ruled off from the body by a full-weight line — the
        // system's way of separating two things is a border, not whitespace.
        // The gap clears the actions' own 2px offset shadow, so two adjacent
        // slabs read as two, never as one malformed control.
        footer: {
            base: {
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 'var(--space-md)',
                marginBlockStart: 'var(--space-xl)',
                paddingBlockStart: 'var(--space-lg)',
                borderBlockStart: 'var(--border) solid var(--color-base-content)',
            },
        },
        close: {
            base: {
                appearance: 'none',
                ...inked,
                ...label,
                fontSize: 'var(--text-xs)',
                padding: 'var(--space-sm) var(--space-lg)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
            },
            states: { hover: shift('1px'), disabled: {}, ...focusRing },
        },
        // The alertdialog's least-destructive action — the same inked slab.
        cancel: {
            base: {
                appearance: 'none',
                ...inked,
                ...label,
                fontSize: 'var(--text-xs)',
                padding: 'var(--space-sm) var(--space-lg)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
            },
            states: { hover: shift('1px'), disabled: {}, ...focusRing },
        },
    },
    // Trigger-carried axes — see `overlayTriggerColors` for why they stay on
    // the trigger although the popup mirrors them (#514).
    variants: { color: overlayTriggerColors(), size: overlayTriggerSizes },
};

const slab: CssProps = { ...inked, boxShadow: 'var(--shadow-md)', padding: 'var(--space-md)' };

/**
 * A listbox slab sized by the geometry the anchored-position strategy
 * publishes (#278): never narrower than the field that opened it
 * (`--anchor-width`, 12rem otherwise), never taller than the room on the
 * side it opened to (`--available-height`) — a long list scrolls inside a
 * 24rem slab instead of running off the page. Border-box, so both bounds
 * measure the box the strategy positions. The slab slides rather than
 * scales, so it needs no `--transform-origin`.
 */
const anchoredListbox: CssProps = {
    boxSizing: 'border-box',
    minWidth: 'var(--anchor-width, 12rem)',
    maxHeight: 'min(24rem, var(--available-height, 24rem))',
    overflowY: 'auto',
};

/**
 * The arrow a slab points with (#279): a big, blunt wedge cut from the same
 * inked stock — the slab's full-weight border on its two outer edges, the
 * slab's fill between them. No shadow of its own; the slab's offset shadow
 * is the one block of ink the system allows per object.
 */
const slabArrow = (scope: string, paint: CssProps = inked): PartStyles =>
    popupArrow(scope, { size: '0.875rem', paint: { background: paint.background, border: paint.border } });

export const popover: RecipeInput = {
    component: 'popover',
    parts: {
        trigger: overlayTrigger,
        popup: withPresence(popupPresence('translate(4px, 4px)'), {
            base: { ...slab, maxWidth: '20rem' },
            states: { open: {}, closed: {} },
            selectors: popupArrowHost('popover'),
        }),
        title: { base: { margin: '0 0 var(--space-sm)', ...label, fontSize: 'var(--text-sm)' } },
        // Body copy under a mono label: plain, no tint — contrast is not a
        // thing this system spends.
        description: { base: { margin: '0 0 var(--space-sm)', fontSize: 'var(--text-sm)', lineHeight: 'var(--leading-normal)' } },
        arrow: slabArrow('popover'),
        close: {
            base: { appearance: 'none', border: 'none', background: 'transparent', ...label, fontSize: 'var(--text-xs)', cursor: 'pointer' },
            states: { disabled: {}, ...focusRing },
        },
    },
    // Trigger-carried axes — same wiring as dialog, same reason.
    variants: { color: overlayTriggerColors(), size: overlayTriggerSizes },
};

export const tooltip: RecipeInput = {
    component: 'tooltip',
    parts: {
        // The bare reset this used to be contradicted the file's own rule —
        // "Even 'ghost' keeps the border. Brutalism has no invisible states."
        // So it takes `overlayTrigger` like dialog, popover and menu, with
        // `cursor: help` as the one deviation. Nothing to strip: the helper
        // carries no press rule, and tooltip declares no `pressed` flag.
        trigger: {
            ...overlayTrigger,
            base: { ...overlayTrigger.base, cursor: 'help' },
        },
        popup: withPresence(popupPresence('translate(3px, 3px)'), {
            base: {
                background: 'var(--color-neutral)',
                color: 'var(--color-neutral-content)',
                border: 'var(--border) solid var(--color-base-content)',
                padding: 'var(--space-2xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
            },
            states: { open: {}, closed: {} },
            selectors: popupArrowHost('tooltip'),
        }),
        arrow: slabArrow('tooltip', {
            background: 'var(--color-neutral)',
            border: 'var(--border) solid var(--color-base-content)',
        }),
    },
    // Trigger-carried axes — same wiring as dialog, same reason. The bubble
    // stays the fixed neutral slab whatever the trigger's colour.
    variants: { color: overlayTriggerColors(), size: overlayTriggerSizes },
};

/**
 * Hover card — a stamped link opening a slab. The trigger is running text
 * with the breadcrumb link's double-weight underline; under the pointer and
 * while the card is up it is stamped in the accent pair (ink by default,
 * the colour axis rebinds the pair) — brutalism has no subtle hover. The
 * card is the popover's slab, arrow and all.
 */
export const hoverCard: RecipeInput = {
    component: 'hover-card',
    tokens: {
        '--hc-accent': 'var(--color-base-content)',
        '--hc-accent-content': 'var(--color-base-100)',
    },
    parts: {
        trigger: {
            base: {
                color: 'var(--color-base-content)',
                textDecoration: 'underline',
                textDecorationThickness: 'calc(var(--border) * 2)',
                textUnderlineOffset: '0.2em',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'var(--hc-accent)', color: 'var(--hc-accent-content)' },
                open: { background: 'var(--hc-accent)', color: 'var(--hc-accent-content)' },
                closed: {},
                'focus-visible': {
                    outline: 'calc(var(--border) * 2) solid var(--color-base-content)',
                    outlineOffset: '2px',
                },
            },
        },
        popup: withPresence(popupPresence('translate(4px, 4px)'), {
            base: { ...slab, maxWidth: '20rem', fontSize: 'var(--text-sm)', lineHeight: 'var(--leading-normal)' },
            states: { open: {}, closed: {} },
            selectors: popupArrowHost('hover-card'),
        }),
        arrow: slabArrow('hover-card'),
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { trigger: { base: {
            '--hc-accent': `var(--color-${c})`,
            '--hc-accent-content': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { trigger: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { trigger: { base: { fontSize: 'var(--text-sm)' } } },
            md: {},
            lg: { trigger: { base: { fontSize: 'var(--text-md)' } } },
            xl: { trigger: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

export const menu: RecipeInput = {
    component: 'menu',
    parts: {
        trigger: overlayTrigger,
        popup: withPresence(popupPresence('translate(4px, 4px)'), {
            base: { ...slab, padding: 'var(--space-xs)', minWidth: '12rem' },
            states: { open: {}, closed: {} },
            selectors: popupArrowHost('menu'),
        }),
        arrow: slabArrow('menu'),
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
            },
            states: {
                highlighted: { background: 'var(--color-primary)', color: 'var(--color-primary-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        // The stateful rows are the item, unchanged; the mark column in front
        // carries the state as a hard block glyph.
        'checkbox-item': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
            },
            states: {
                highlighted: { background: 'var(--color-primary)', color: 'var(--color-primary-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
                ...focusRing,
            },
        },
        'radio-item': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
            },
            states: {
                highlighted: { background: 'var(--color-primary)', color: 'var(--color-primary-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
                ...focusRing,
            },
        },
        // A reserved mark column; checked drops in a solid block — brutalism
        // marks with a filled square, not a calligraphic tick. `currentColor`
        // so the highlight inversion takes the mark with it.
        'item-indicator': {
            base: {
                width: '0.6em',
                height: '0.6em',
                flexShrink: '0',
                background: 'transparent',
            },
            states: {
                checked: { background: 'currentColor' },
                unchecked: {},
            },
        },
        // The item look plus a hard chevron; `open` inverts like highlight.
        'sub-trigger': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
            },
            states: {
                // `open` before `highlighted` — the pointer state must win both
                // background and color when the submenu is open (#116).
                open: { background: 'var(--color-base-200)' },
                closed: {},
                highlighted: { background: 'var(--color-primary)', color: 'var(--color-primary-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                // A submenu opens toward the reading end, so the chevron that
                // announces it has to point that way. `\203A` points right in
                // every writing direction; `\2039` is its mirror, and the swap
                // agrees with the side `Menu.tsx` itself resolves from `:dir()`.
                '&::after': { content: '"\\203A"', marginInlineStart: 'auto' },
                [`&${rtl}::after`]: { content: '"\\2039"' },
            },
        },
        'sub-popup': withPresence(popupPresence('translate(4px, 4px)'), {
            base: { ...slab, padding: 'var(--space-xs)', minWidth: '12rem' },
            states: { open: {}, closed: {} },
        }),
        group: { base: { padding: 'var(--space-2xs) 0' } },
        'group-label': {
            base: { padding: 'var(--space-2xs) var(--space-sm)', ...label, fontSize: 'var(--text-xs)', opacity: '0.7' },
        },
        // The shortcut, stamped in the row's own label face and faded like
        // the group label — it inherits the highlighted row's inverted ink.
        shortcut: {
            base: { marginInlineStart: 'auto', paddingInlineStart: 'var(--space-md)', ...label, fontSize: 'var(--text-xs)', opacity: '0.7' },
        },
        separator: {
            base: { height: 'var(--border)', margin: 'var(--space-2xs) 0', background: 'var(--color-base-content)' },
        },
    },
    // Trigger-carried axes — same wiring as dialog, same reason: the popup
    // and its items see them (#514), and stay the same sheet by choice.
    variants: { color: overlayTriggerColors(), size: overlayTriggerSizes },
};

// The menubar: one inked slab, the triggers stamped along it.
export const menubar: RecipeInput = {
    component: 'menubar',
    parts: {
        root: {
            base: {
                ...inked,
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                padding: 'var(--space-xs)',
                width: 'max-content',
                maxWidth: '100%',
                flexWrap: 'wrap',
                boxShadow: 'var(--shadow-xs)',
            },
            // The triggers fade themselves.
            states: { disabled: {} },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column', alignItems: 'stretch' },
            },
        },
    },
    variants: {
        // The role is the slab's border and shadow — the ink never moves.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            borderColor: `var(--color-${c})`,
            boxShadow: `2px 2px 0 0 var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { gap: '0', padding: '0' } } },
            sm: { root: { base: { padding: 'var(--space-2xs)' } } },
            md: {},
            lg: { root: { base: { gap: 'var(--space-sm)', padding: 'var(--space-sm)' } } },
            xl: { root: { base: { gap: 'var(--space-md)', padding: 'var(--space-sm)' } } },
        },
    },
};

export const select: RecipeInput = {
    component: 'select',
    // Accent defaults live in `tokens:` so the un-attributed render IS the
    // primary variant and `variants.color` only rebinds custom properties —
    // the toast shape.
    tokens: {
        '--select-accent': 'var(--color-primary)',
        '--select-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: { base: { display: 'inline-flex', position: 'relative' } },
        trigger: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                minWidth: '12rem',
                padding: 'var(--space-sm) var(--space-md)',
                ...inked,
                ...label,
                fontSize: 'var(--text-xs)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
            },
            states: {
                open: { boxShadow: 'none', transform: 'translate(2px, 2px)' },
                closed: {},
                // Readonly lies flat, like disabled but unfaded: a raised offset
                // shadow reads as pressable, and a readonly control is not.
                readonly: { boxShadow: 'none', cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                invalid: { borderColor: 'var(--color-error)' },
                ...focusRing,
            },
        },
        value: { base: { flex: '1', textAlign: 'start' } },
        indicator: {
            base: { transition: motion('transform') },
            states: {
                open: { transform: 'rotate(180deg)' },
                closed: {},
                // Room for the clear-trigger laid over the slab (#280) — the
                // `clearable` flag the runtime stamps while it renders (#387).
                clearable: { marginInlineStart: 'calc(var(--space-2xl) + var(--space-sm))' },
            },
        },
        // Clears the selection (#280): a bare glyph on the slab's inline end,
        // before the arrow — full ink, a base-200 block on hover, the
        // primary ring on focus.
        'clear-trigger': {
            base: {
                appearance: 'none',
                position: 'absolute',
                insetBlock: '0',
                // Centred in the field at WCAG 2.5.8's 24px target, shrinking
                // only with a field too short to hold it.
                marginBlock: 'auto',
                blockSize: 'min(1.5rem, 100%)',
                minInlineSize: '1.5rem',
                insetInlineEnd: 'calc(var(--space-md) + 1em + var(--space-xs))',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 var(--space-xs)',
                border: 'none',
                borderRadius: '0',
                background: 'transparent',
                color: 'var(--color-base-content)',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translate(4px, 4px)'), { base: { ...slab, padding: 'var(--space-xs)', ...anchoredListbox }, states: { open: {}, closed: {} } }),
        // The optgroup equivalent (#325) — the menu's group grammar.
        group: { base: { padding: 'var(--space-2xs) 0' } },
        'group-label': {
            base: { padding: 'var(--space-2xs) var(--space-sm)', ...label, fontSize: 'var(--text-xs)', opacity: '0.7' },
        },
        // A windowed group's heading (#127): the same overline as the label,
        // as a row of the flat window instead of inside a `group`.
        'group-heading': {
            base: { padding: 'var(--space-2xs) var(--space-sm)', ...label, fontSize: 'var(--text-xs)', opacity: '0.7' },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
            },
            states: {
                highlighted: { background: 'var(--select-accent)', color: 'var(--select-on-accent)' },
                // Deliberate two-accent design: selected stays the fixed `accent`
                // role — semantic contrast against highlighted, not the component
                // accent, so it does not follow `color`.
                selected: { background: 'var(--color-accent)', color: 'var(--color-accent-content)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
        },
        'item-indicator': { base: { fontWeight: 'var(--weight-bold)' } },
        // The menu's rule between runs of options (#280).
        separator: {
            base: { height: 'var(--border)', margin: 'var(--space-2xs) 0', background: 'var(--color-base-content)' },
        },
        'hidden-input': { base: { position: 'absolute', width: '1px', height: '1px', opacity: '0', pointerEvents: 'none' } },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--select-accent': `var(--color-${c})`,
            '--select-on-accent': `var(--color-${c}-content)`,
        } } }])),
        // The button ramp's shape, anchored so md IS the resting look:
        // vertical and horizontal padding one space step apart.
        size: {
            xs: { trigger: { base: { padding: 'var(--space-2xs) var(--space-xs)', fontSize: 'var(--text-xs)' } } },
            sm: { trigger: { base: { padding: 'var(--space-xs) var(--space-sm)', fontSize: 'var(--text-xs)' } } },
            md: { trigger: { base: { padding: 'var(--space-sm) var(--space-md)', fontSize: 'var(--text-xs)' } } },
            lg: { trigger: { base: { padding: 'var(--space-md) var(--space-lg)', fontSize: 'var(--text-sm)' } } },
            xl: { trigger: { base: { padding: 'var(--space-lg) var(--space-xl)', fontSize: 'var(--text-md)' } } },
        },
    },
};

// ── Selection controls ────────────────────────────────────────────────────
export const switchRecipe: RecipeInput = {
    component: 'switch',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--switch-width': 'The track width.',
            '--switch-height': 'The track height.',
            '--switch-accent': 'The checked track fill.',
            '--switch-on-accent': 'The ink on --switch-accent.',
        },
    },
    // The accent default lives in `tokens:` so the un-attributed render IS the
    // primary variant and `variants.color` only rebinds a custom property —
    // the toast shape.
    tokens: {
        '--switch-width': 'calc(var(--size-selector) * 14)',
        '--switch-height': 'calc(var(--size-selector) * 7)',
        '--switch-accent': 'var(--color-primary)',
        /**
         * The slab's ink once the track is inked — the accent's own paper, the
         * same `--radio-on-accent` pairing the radio dot uses.
         *
         * Page ink on the accent is not a pairing the palette guarantees, and
         * on the dark theme it does not hold: white on
         * `oklch(0.72 0.2 28)` measures 2.86:1 (#228). A role and its
         * `-content` are contrast-checked by construction — 5.08:1 light,
         * 7.34:1 dark.
         */
        '--switch-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-sm)', cursor: 'pointer' },
            states: { checked: {}, unchecked: {}, readonly: { cursor: 'default' }, disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' } },
        },
        control: {
            base: {
                display: 'inline-block',
                position: 'relative',
                width: 'var(--switch-width)',
                height: 'var(--switch-height)',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                transition: motion('background'),
            },
            states: {
                checked: { background: 'var(--switch-accent)' },
                unchecked: {},
                // The system's error idiom: the frame turns error. Reads over
                // the inked track and the accent one alike, because neither
                // paints the border.
                invalid: { borderColor: 'var(--color-error)' },
                // Readonly lies flat, like disabled but unfaded: a raised offset
                // shadow reads as pressable, and a readonly control is not.
                readonly: { boxShadow: 'none' },
                ...focusRing,
            },
        },
        thumb: {
            base: {
                position: 'absolute',
                top: '0',
                // Logical, so the resting slab parks at the INLINE start —
                // the right-hand edge under `dir="rtl"` (#229).
                insetInlineStart: '0',
                width: 'calc(var(--size-selector) * 7)',
                height: '100%',
                background: 'var(--color-base-content)',
                // The travel's sign, flipped in the `selectors` block below.
                // `transform` has no logical form, so the direction has to be
                // carried by a value the RTL rule can rebind — the same shape
                // `--slider-fill-dir` uses on the slider.
                '--switch-thumb-dir': '1',
                transition: motion('transform, background'),
            },
            states: {
                checked: {
                    transform: 'translateX(calc(var(--switch-thumb-dir) * (var(--switch-width) - 100%)))',
                    background: 'var(--switch-on-accent)',
                },
                unchecked: {},
            },
            selectors: {
                // `:where()` is forgiving, so an engine without `:dir()` drops
                // that one argument and still matches the attribute forms.
                [`&${rtl}`]: { '--switch-thumb-dir': '-1' },
            },
            at: {
                // The slab is background paint, which forced colours revalue
                // to Canvas: the framed track survived and the slab inside it
                // vanished, so on and off read identically (#189). Opt it out
                // of forcing and paint it in system colours — CanvasText at
                // rest, Highlight once checked.
                'forced-colors': {
                    base: { forcedColorAdjust: 'none', background: 'CanvasText' },
                    states: { checked: { background: 'Highlight' } },
                    // A disabled switch draws in GrayText, the forced palette's
                    // own disabled ink, not full-strength ink faded by an
                    // author opacity the user's theme cannot style. Keyed off
                    // the control's flag, which outranks `checked`.
                    selectors: { '[data-scope="switch"][data-part="control"][data-disabled] &': { background: 'GrayText' } },
                },
            },
        },
        label: { base: { ...label, fontSize: 'var(--text-xs)' }, states: { checked: {}, unchecked: {} } },
        'hidden-input': { base: { position: 'absolute', width: '1px', height: '1px', opacity: '0' } },
    },
    variants: {
        size: {
            xs: { root: { base: { '--switch-width': 'calc(var(--size-selector) * 10)', '--switch-height': 'calc(var(--size-selector) * 5)' } } },
            sm: { root: { base: { '--switch-width': 'calc(var(--size-selector) * 12)', '--switch-height': 'calc(var(--size-selector) * 6)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step.
            md: {},
            lg: { root: { base: { '--switch-width': 'calc(var(--size-selector) * 16)', '--switch-height': 'calc(var(--size-selector) * 8)' } } },
            xl: { root: { base: { '--switch-width': 'calc(var(--size-selector) * 18)', '--switch-height': 'calc(var(--size-selector) * 9)' } } },
        },
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--switch-accent': `var(--color-${c})`,
            '--switch-on-accent': `var(--color-${c}-content)`,
        } } }])),
    },
    skipStates: { root: ['focus-visible'] },
};

/**
 * The shared square control chrome, parameterized on the owning component's
 * size token so `variants.size` can rebind each independently.
 */
const tickBox = (size: string): CssProps => ({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: size,
    height: size,
    ...inked,
    boxShadow: 'var(--shadow-xs)',
    transition: motion('background'),
});

/**
 * The tick is one square slab painted in `currentColor` and carved by
 * `clip-path`.
 *
 * BORROWED, not invented: this is daisyUI 5.7.8's `.checkbox:before`
 * construction — a six-point polygon carving an L out of a `currentColor` slab,
 * `rotate: 45deg` to turn the L into a check, the middle points collapsed for
 * `unchecked`, and the same `translate: 0 -35%` daisy uses to slide the
 * indeterminate bar up (see `BAR` below). Retuned, not restyled: the arms are
 * 30% of the slab where daisy's are 20%, and `--ease-emphasized: steps(3, end)`
 * draws the tick in three hard frames instead of sliding it. Those two are the
 * whole of what makes it brutalist; a mark with a construction of its own — two
 * axis-aligned slabs at a hard 90°, no rotation, which suits `steps()` better
 * than a rotated carve — is still owed. Noted in the README so the lineage does
 * not have to be re-derived.
 *
 * `unchecked` collapses the L's stem down onto its foot, so checking DRAWS the
 * tick rather than fading one in. All three paths keep the same six points,
 * which is what makes them interpolable: the mark morphs, it never cross-fades.
 */
const TICK = 'polygon(10% 100%, 10% 70%, 45% 70%, 45% 0%, 75% 0%, 75% 100%)';
const TICK_COLLAPSED = 'polygon(10% 100%, 10% 70%, 45% 70%, 45% 70%, 75% 70%, 75% 100%)';
/**
 * Indeterminate is the collapsed foot widened to the full slab and shoved up
 * to the middle — a fat unrotated bar, and the same six points again. The shove
 * is `translate: 0 -35%` in the state below, daisy's own number: the foot sits
 * at 70% of the slab, so lifting it by 35% of the slab's height lands its
 * centre on the middle.
 */
const BAR = 'polygon(0% 100%, 0% 70%, 50% 70%, 50% 70%, 100% 70%, 100% 100%)';

/**
 * Geometry painted with `background`/`clip-path` is at the mercy of
 * forced-colors, which overrides both — and it does not print. Both media get
 * the same treatment daisy gives them: drop the geometry, restore a glyph,
 * and let the system's own ink carry it.
 *
 * Both are named built-in conditions, so both sort into the preference tier and
 * land after the flat state rules they override.
 *
 * The one thing they do NOT share is the ink. Forced colours name `CanvasText`
 * rather than inherit the indicator's `--checkbox-on-accent`: an author colour
 * there is only as good as the UA's revaluation of it, and the mode whose whole
 * job is predictable ink is the last place to leave it implied. It has to be
 * restated per state as well as on `base`, because `indeterminate`'s flat rule
 * declares its own `color` and outranks a `base` override on specificity, not
 * order.
 *
 * Print names `--print-ink` for the same reason forced colours names
 * `CanvasText`: neither medium may be left to inherit. It used to inherit
 * `--checkbox-on-accent`, which is white in the light theme, so the checked
 * tick printed white on paper the fill did not print — 1.00:1, measured. The
 * obvious swap to `--color-base-content` only moved the failure to the dark
 * theme, where it and `CanvasText` both resolve white; `--print-ink` is the
 * theme-independent paper ink that answers both (#233).
 *
 * Only for marks a glyph can actually carry: rating-group's meter handles the
 * two media itself, because its `half` glyph does not exist in system fonts.
 */
const glyphFallback = (styles: PartStyles): Record<string, PartStyles> => ({
    'forced-colors': {
        ...styles,
        base: { ...styles.base, color: 'CanvasText' },
        states: {
            ...styles.states,
            indeterminate: { ...styles.states?.indeterminate, color: 'CanvasText' },
        },
    },
    print: {
        ...styles,
        base: { ...styles.base, color: 'var(--print-ink)' },
        states: {
            ...styles.states,
            indeterminate: { ...styles.states?.indeterminate, color: 'var(--print-ink)' },
        },
    },
});

export const checkbox: RecipeInput = {
    component: 'checkbox',
    // Accent defaults live in `tokens:` so the un-attributed render IS the
    // primary variant and `variants.color` only rebinds custom properties —
    // the toast shape.
    tokens: {
        '--checkbox-size': 'calc(var(--size-selector) * 6)',
        // The slab the tick is carved from. 0.6 of the box leaves the rotated
        // check clear of the 3px frame at every step of the size ramp, and
        // deriving it from `--checkbox-size` means the ramp needs no extra
        // entry — daisy reaches the same proportion by padding the control.
        '--checkbox-tick': 'calc(var(--checkbox-size) * 0.6)',
        '--checkbox-accent': 'var(--color-primary)',
        '--checkbox-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-sm)', cursor: 'pointer' },
            states: { checked: {}, unchecked: {}, indeterminate: {}, readonly: { cursor: 'default' }, disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' } },
        },
        control: {
            base: tickBox('var(--checkbox-size)'),
            states: {
                checked: { background: 'var(--checkbox-accent)' },
                unchecked: {},
                // Deliberate two-accent design: indeterminate stays the fixed
                // `accent` role — semantic contrast against checked, not the
                // component accent, so it does not follow `color`.
                indeterminate: { background: 'var(--color-accent)' },
                // The system's error idiom, unchanged: the frame turns error.
                // On a 3px border that is the loudest thing on the control,
                // and it survives the checked fill and the indeterminate one
                // because the frame is not what either of them paints.
                invalid: { borderColor: 'var(--color-error)' },
                // Readonly lies flat, like disabled but unfaded: a raised offset
                // shadow reads as pressable, and a readonly control is not.
                readonly: { boxShadow: 'none' },
                ...focusRing,
            },
        },
        indicator: {
            base: {
                // `color` drives the slab (`background: currentColor`) AND the
                // forced-colors glyph, so one declaration paints the mark
                // whichever route it takes.
                color: 'var(--checkbox-on-accent)',
                width: 'var(--checkbox-tick)',
                height: 'var(--checkbox-tick)',
                flexShrink: '0',
                background: 'currentColor',
                clipPath: TICK_COLLAPSED,
                rotate: '45deg',
                translate: '0',
                opacity: '0',
                // The carve is the animation, so it gets the long duration and
                // the three-frame easing; opacity and the rotate/translate
                // swap ride along at the short one.
                transition: 'clip-path var(--duration-slow) var(--ease-emphasized), '
                    + motion('opacity, rotate, translate'),
            },
            states: {
                checked: { clipPath: TICK, opacity: '1' },
                unchecked: {},
                // Deliberate two-accent design: the indeterminate mark stays
                // the fixed `accent-content`, pairing the fixed `accent` fill
                // above. The bar is unrotated and centred by its own shove.
                indeterminate: {
                    color: 'var(--color-accent-content)',
                    clipPath: BAR,
                    rotate: '0deg',
                    translate: '0 -35%',
                    opacity: '1',
                },
            },
            at: glyphFallback({
                // Geometry off — and per state, because the flat state rules
                // outrank a `base` override on specificity, not order.
                base: {
                    width: 'auto',
                    height: 'auto',
                    background: 'none',
                    fontWeight: 'var(--weight-bold)',
                    fontSize: 'calc(var(--checkbox-size) * 0.8)',
                    lineHeight: 'var(--leading-none)',
                    rotate: '0deg',
                    translate: '0',
                },
                states: {
                    checked: { clipPath: 'none', opacity: '1' },
                    unchecked: {},
                    indeterminate: { clipPath: 'none', translate: '0', opacity: '1' },
                },
                selectors: {
                    '&[data-state="checked"]::after': { content: '"✓"' },
                    '&[data-state="indeterminate"]::after': { content: '"−"' },
                },
            }),
        },
        label: { base: { ...label, fontSize: 'var(--text-xs)' }, states: { checked: {}, unchecked: {}, indeterminate: {} } },
        'hidden-input': { base: { position: 'absolute', width: '1px', height: '1px', opacity: '0' } },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--checkbox-accent': `var(--color-${c})`,
            '--checkbox-on-accent': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 4)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 5)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            md: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 6)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            lg: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 7)' } }, label: { base: { fontSize: 'var(--text-sm)' } } },
            xl: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 8)' } }, label: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
    skipStates: { root: ['focus-visible'] },
};

/**
 * ── SPLICE 2 — insert RATING_FILL_LEVELS immediately before the recipe, then
 *    replace the whole `export const ratingGroup` block ────────────────────
 */

export const radioGroup: RecipeInput = {
    component: 'radio-group',
    // Accent defaults live in `tokens:` so the un-attributed render IS the
    // primary variant and `variants.color` only rebinds custom properties —
    // the toast shape.
    tokens: {
        '--radio-size': 'calc(var(--size-selector) * 6)',
        '--radio-accent': 'var(--color-primary)',
        '--radio-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' },
            // `invalid` paints on each `item-control`, which carries the flag
            // itself (#267) — the root only groups the items.
            states: { invalid: {}, required: {} },
        },
        label: { base: { ...label, fontSize: 'var(--text-sm)' } },
        item: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-sm)', cursor: 'pointer' },
            states: { readonly: { cursor: 'default' }, disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' } },
        },
        // Square, like everything else. A brutalist radio is not a circle.
        'item-control': {
            base: tickBox('var(--radio-size)'),
            states: {
                checked: { background: 'var(--radio-accent)' },
                unchecked: {},
                // The system's error idiom: the frame turns error, over the
                // checked fill as over the empty box.
                invalid: { borderColor: 'var(--color-error)' },
                // Readonly lies flat, like disabled but unfaded: a raised offset
                // shadow reads as pressable, and a readonly control is not.
                readonly: { boxShadow: 'none' },
                ...focusRing,
            },
        },
        'item-indicator': {
            base: {
                // /2.4 keeps the resting dot at the original selector * 2.5
                // while letting it follow the box through the size ramp.
                width: 'calc(var(--radio-size) / 2.4)',
                height: 'calc(var(--radio-size) / 2.4)',
                background: 'var(--radio-on-accent)',
                transform: 'scale(0)',
                transition: motion('transform'),
            },
            states: { checked: { transform: 'scale(1)' }, unchecked: {} },
        },
        'item-label': { base: { ...label, fontSize: 'var(--text-xs)' } },
        'hidden-input': { base: { position: 'absolute', width: '1px', height: '1px', opacity: '0' } },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--radio-accent': `var(--color-${c})`,
            '--radio-on-accent': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 4)' } }, 'item-label': { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 5)' } }, 'item-label': { base: { fontSize: 'var(--text-xs)' } } },
            md: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 6)' } }, 'item-label': { base: { fontSize: 'var(--text-xs)' } } },
            lg: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 7)' } }, 'item-label': { base: { fontSize: 'var(--text-sm)' } } },
            xl: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 8)' } }, 'item-label': { base: { fontSize: 'var(--text-md)' } } },
        },
    },
    skipStates: { item: ['focus-visible', 'checked', 'unchecked'], 'item-label': ['checked', 'unchecked'] },
};

/**
 * CheckboxGroup (#282) — a stack of tick boxes under a shouted legend. The
 * boxes keep the checkbox recipe; colour STAMPS the legend as a flat role
 * chip, Field's move (light's pale roles cannot be written with on paper).
 */
export const checkboxGroup: RecipeInput = {
    component: 'checkbox-group',
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' },
            // `invalid` and `readonly` paint on each box — the root only
            // lays the boxes out.
            states: { invalid: {}, required: {}, readonly: {} },
            selectors: {
                '&[data-orientation="horizontal"]': { flexDirection: 'row', flexWrap: 'wrap', columnGap: 'var(--space-lg)' },
            },
        },
        label: {
            base: { ...label, fontSize: 'var(--text-sm)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
            selectors: { '&[data-required]::after': { content: '" *"', color: 'var(--color-error)' } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { label: {
            base: {
                alignSelf: 'flex-start',
                padding: '0 var(--space-xs)',
                background: `var(--color-${c})`,
                color: `var(--color-${c}-content)`,
            },
            selectors: { '&[data-required]::after': { color: 'inherit' } },
        } }])),
        size: {
            // `text-xs` is this vocabulary's floor — the small steps tighten
            // the stack instead of shrinking type it does not have.
            xs: { root: { base: { gap: 'var(--space-2xs)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { gap: 'var(--space-xs)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { label: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { gap: 'var(--space-md)' } }, label: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
    skipStates: { label: ['invalid'] },
};

// ── Field, slider, progress ───────────────────────────────────────────────
export const field: RecipeInput = {
    component: 'field',
    parts: {
        root: { base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' } },
        label: {
            base: { ...label, fontSize: 'var(--text-xs)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
            selectors: { '&[data-required]::after': { content: '" *"', color: 'var(--color-error)' } },
        },
        description: { base: { margin: '0', fontSize: 'var(--text-xs)', opacity: '0.75' } },
        error: { base: { margin: '0', ...label, fontSize: 'var(--text-xs)', color: 'var(--color-error)' } },
    },
    variants: {
        // Colour STAMPS the label — a flat role chip hugging its own text,
        // brutalism's way of accenting a word. An ink treatment is not
        // available here: light's `accent`/`warning` are far too pale to
        // write with on paper, while the `-content` pair is guaranteed.
        // On a chip the required `*` joins the chip's own ink — its error
        // red would vanish into an `error` fill and has no floor on the
        // others; description and error text are untouched by the role.
        color: Object.fromEntries(ROLES.map((c) => [c, { label: {
            base: {
                alignSelf: 'flex-start',
                padding: '0 var(--space-xs)',
                background: `var(--color-${c})`,
                color: `var(--color-${c}-content)`,
            },
            selectors: { '&[data-required]::after': { color: 'inherit' } },
        } }])),
        size: {
            // `text-xs` is already this vocabulary's floor — the small steps
            // tighten the stack (and, at `xs`, the label's wide tracking)
            // instead of shrinking type it does not have.
            xs: {
                root: { base: { gap: 'var(--space-2xs)' } },
                label: { base: { letterSpacing: 'var(--tracking-normal)' } },
            },
            sm: { root: { base: { gap: 'var(--space-2xs)' } } },
            // `md` is the un-attributed render.
            md: {},
            lg: {
                label: { base: { fontSize: 'var(--text-sm)' } },
                description: { base: { fontSize: 'var(--text-sm)' } },
                error: { base: { fontSize: 'var(--text-sm)' } },
            },
            xl: {
                label: { base: { fontSize: 'var(--text-md)' } },
                description: { base: { fontSize: 'var(--text-md)' } },
                error: { base: { fontSize: 'var(--text-md)' } },
            },
        },
    },
    skipStates: { label: ['invalid', 'required'], error: ['invalid'] },
};

/**
 * Fieldset (#285) — the one skin that keeps the frame, because an inked box
 * IS brutalism's grouping: the UA's grooved border becomes the skin's
 * border ink, and the legend is stamped onto it as a content-on-paper chip
 * (the inverse pair is guaranteed legible; a role ink on paper is not).
 * Colour re-stamps the chip in the role; invalid stamps it — and inks the
 * frame — in error, whatever the colour. `min-inline-size: 0` undoes the
 * UA's `min-content`.
 */
export const fieldset: RecipeInput = {
    component: 'fieldset',
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-sm)',
                minInlineSize: '0',
                margin: '0',
                padding: 'var(--space-md)',
                border: 'var(--border) solid var(--color-base-content)',
                borderRadius: '0',
            },
            states: { invalid: { borderColor: 'var(--color-error)' } },
        },
        legend: {
            base: {
                ...label,
                fontSize: 'var(--text-xs)',
                padding: '0 var(--space-xs)',
                background: 'var(--color-base-content)',
                color: 'var(--color-base-100)',
            },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { background: 'var(--color-error)', color: 'var(--color-error-content)' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { legend: { base: {
            background: `var(--color-${c})`,
            color: `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { padding: 'var(--space-sm)', gap: 'var(--space-xs)' } } },
            sm: { root: { base: { padding: 'var(--space-sm)', gap: 'var(--space-xs)' } } },
            // `md` is the un-attributed render.
            md: {},
            lg: { legend: { base: { fontSize: 'var(--text-sm)' } } },
            xl: { root: { base: { padding: 'var(--space-lg)' } }, legend: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
};

export const slider: RecipeInput = {
    component: 'slider',
    // The accent default lives in `tokens:` so the un-attributed render IS the
    // primary variant and `variants.color` only rebinds a custom property —
    // the toast shape. The track metric rides the ramp with it, and is
    // progress's `--progress-track-size` step for step: the two sit one above
    // the other on a form and have to read as the same instrument. It is the
    // CHANNEL, not the box — progress's track is content-box (zero ships no
    // global `box-sizing` reset), so its ink sits outside its height, and the
    // pseudo-element below adds the same two borders back.
    tokens: {
        '--slider-accent': 'var(--color-primary)',
        // The tick ink on the filled span (#490).
        '--slider-on-accent': 'var(--color-primary-content)',
        '--slider-track-size': 'calc(var(--size-field) * 5)',
        // The handle is the channel's inked box plus one space step, which
        // the centring splits into half a step of overhang on each edge —
        // derived, so the ramp moves one lever and the proportion holds at
        // every step and under the dark theme's thinner border.
        '--slider-thumb-size': 'calc(var(--slider-track-size) + var(--border) * 2 + var(--space-sm))',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        label: { base: { ...label, fontSize: 'var(--text-xs)' } },
        /**
         * A custom skin (`appearance: none`), because the native range widget
         * is the one control this skin cannot reach: a pill track and a round
         * accent-coloured disc, no border, no shadow, sitting directly above a
         * progress bar that is square, 3px-inked and offset-shadowed (#221).
         * Rebuilt from the vendor pseudo-elements, it is the same two slabs
         * every other brutalist part is made of — `inked` channel, `inked`
         * handle, both carrying the hard offset shadow.
         *
         * Vendor thumb pseudos cannot share a selector list — one unrecognized
         * selector invalidates the whole rule — so each engine gets its own
         * copy of the same two rules, reading the shared custom properties. A
         * state therefore sets a property, never a pseudo rule.
         *
         * The kit compiles this part's `focus-visible` state to the runtime's
         * `[data-focus-visible]` flag, not the pseudo-class, which matters
         * here: Blink treats a range input as ALWAYS `:focus-visible`, even
         * under the mouse, so a pseudo-class ring would stick after every
         * drag. The base kills the native outline; the flag draws the ring.
         */
        control: {
            base: {
                appearance: 'none',
                width: '100%',
                height: 'var(--slider-thumb-size)',
                margin: '0',
                background: 'transparent',
                cursor: 'pointer',
                outline: 'none',
                // Kept for the forced-colors fallback below, where native
                // rendering takes over and still honours the accent.
                accentColor: 'var(--slider-accent)',
                '--slider-thumb-ink': 'var(--color-base-100)',
                '--slider-thumb-shadow': 'var(--shadow-xs)',
                '--slider-thumb-shift': 'translate(0, 0)',
                // The channel's shadow is a lever of its own, for the same
                // reason the thumb's is: in this design system the hard offset
                // shadow IS the affordance, so a disabled control has to be
                // able to put the whole instrument flat, not just its handle.
                '--slider-track-shadow': 'var(--shadow-xs)',
                /**
                 * The fill has to grow from the inline start, and a gradient
                 * has no logical direction. Both engines flip a native range
                 * under `direction: rtl` — the thumb travels right-to-left —
                 * so a hard-coded `to right` would fill away from the thumb
                 * (the bug #229 reports for the rating meter and the switch
                 * thumb). The direction is a property the RTL selector below
                 * rebinds.
                 */
                '--slider-fill-dir': 'to right',
                // The unfilled span is progress's paper, not a grey: the two
                // tracks are the same box.
                '--slider-track':
                    'linear-gradient(var(--slider-fill-dir), var(--slider-accent) var(--slider-percent, 50%), var(--color-base-100) 0)',
            },
            states: {
                // Both shadows go, not just the handle's: a raised offset
                // shadow reads as pressable here, so a disabled slider lies
                // flat on the page — the same collapse button makes.
                // Readonly lies flat, like disabled but unfaded: a raised offset
                // shadow reads as pressable, and a readonly control is not.
                readonly: {
                    cursor: 'default',
                    '--slider-track-shadow': 'none',
                    '--slider-thumb-shadow': 'none',
                },
                disabled: {
                    cursor: 'not-allowed',
                    '--slider-track-shadow': 'none',
                    '--slider-thumb-shadow': 'none',
                },
                ...focusRing,
                // `invalid` is semantic: the accent indirection swaps the fill
                // (and the forced-colors fallback) to error under every colour
                // variant, on purpose.
                invalid: { '--slider-accent': 'var(--color-error)' },
                // The stamp, at thumb scale — the handle drops its shadow and
                // shoves itself into where the shadow was, exactly as button
                // does, by the shadow's own 2px offset.
                pressed: { '--slider-thumb-shadow': 'none', '--slider-thumb-shift': 'translate(2px, 2px)' },
            },
            selectors: {
                // `:where()` is forgiving, so an engine without `:dir()` drops
                // that one argument and still matches the attribute forms.
                [`&${rtl}`]: { '--slider-fill-dir': 'to left' },
                '&::-webkit-slider-runnable-track': {
                    boxSizing: 'border-box',
                    height: 'calc(var(--slider-track-size) + var(--border) * 2)',
                    ...inked,
                    background: 'var(--slider-track)',
                    boxShadow: 'var(--slider-track-shadow)',
                },
                '&::-webkit-slider-thumb': {
                    appearance: 'none',
                    boxSizing: 'border-box',
                    width: 'var(--slider-thumb-size)',
                    height: 'var(--slider-thumb-size)',
                    // Blink lays the thumb out against the track's CONTENT
                    // box — the channel — so the overhang is halved against
                    // that, not against the inked box. Gecko centres its own.
                    marginTop: 'calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2)',
                    ...inked,
                    background: 'var(--slider-thumb-ink)',
                    boxShadow: 'var(--slider-thumb-shadow)',
                    transform: 'var(--slider-thumb-shift)',
                    transition: motion('box-shadow, transform'),
                },
                '&::-moz-range-track': {
                    boxSizing: 'border-box',
                    height: 'calc(var(--slider-track-size) + var(--border) * 2)',
                    ...inked,
                    background: 'var(--slider-track)',
                    boxShadow: 'var(--slider-track-shadow)',
                },
                '&::-moz-range-thumb': {
                    boxSizing: 'border-box',
                    width: 'var(--slider-thumb-size)',
                    height: 'var(--slider-thumb-size)',
                    ...inked,
                    background: 'var(--slider-thumb-ink)',
                    boxShadow: 'var(--slider-thumb-shadow)',
                    transform: 'var(--slider-thumb-shift)',
                    transition: motion('box-shadow, transform'),
                },
            },
            at: {
                // Native rendering knows forced colors better than a custom
                // skin does; the retained accentColor keeps the fallback
                // branded.
                'forced-colors': { base: { appearance: 'auto' } },
            },
        },
        // The composed range projection (#325): the same two inked slabs as
        // the rebuilt control — channel and handle — as real parts.
        track: {
            base: {
                boxSizing: 'border-box',
                height: 'calc(var(--slider-track-size) + var(--border) * 2)',
                marginBlock: 'calc((var(--slider-thumb-size) - var(--slider-track-size)) / 2)',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
            },
            states: {
                // The whole instrument lies flat when disabled — same as the
                // native control's collapse — and when readonly, unfaded.
                readonly: { cursor: 'default', boxShadow: 'none' },
                disabled: { cursor: 'not-allowed', boxShadow: 'none' },
            },
        },
        range: {
            base: {
                height: '100%',
                background: 'var(--slider-accent)',
            },
            states: { disabled: {} },
        },
        thumb: {
            base: {
                boxSizing: 'border-box',
                width: 'var(--slider-thumb-size)',
                height: 'var(--slider-thumb-size)',
                insetBlockStart: '50%',
                translate: '0 -50%',
                marginInlineStart: 'calc(var(--slider-thumb-size) / -2)',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
                outline: 'none',
                // Over the ticks, which sit over the filled span.
                zIndex: '1',
                touchAction: 'none',
            },
            states: {
                // The stamp — the handle drops its shadow and shoves itself
                // into where the shadow was, exactly as button does.
                pressed: { boxShadow: 'none' },
                readonly: { cursor: 'default', boxShadow: 'none' },
                disabled: { cursor: 'not-allowed', boxShadow: 'none' },
                ...focusRing,
            },
        },
        // The thumb's value (#490) as the tooltip's neutral slab, stamped
        // over the handle while it is dragged or keyboard-focused — cut in,
        // never faded: brutalism has no half-visible states. Where it sits
        // is web geometry (targets.web below).
        'thumb-value': {
            base: {
                position: 'absolute',
                background: 'var(--color-neutral)',
                color: 'var(--color-neutral-content)',
                border: 'var(--border) solid var(--color-base-content)',
                padding: 'var(--space-2xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: '1',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                visibility: 'hidden',
            },
            states: {
                pressed: { visibility: 'visible' },
                'focus-visible': { visibility: 'visible' },
            },
        },
        // A tick through the channel; on the filled span it takes the
        // accent's own ink, above the span that would otherwise cover it
        // (#490).
        mark: {
            base: {
                zIndex: '1',
                paddingBlockStart: 'calc(var(--slider-track-size) + var(--border) * 2 + var(--space-2xs))',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: '1',
                whiteSpace: 'nowrap',
            },
            states: {
                active: { '--slider-stop-ink': 'var(--slider-on-accent)' },
                inactive: { '--slider-stop-ink': 'var(--color-base-content)' },
                disabled: {},
            },
            selectors: {
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    insetBlockStart: '0',
                    insetInlineStart: '-1px',
                    width: '2px',
                    height: 'calc(var(--slider-track-size) + var(--border) * 2)',
                    background: 'var(--slider-stop-ink)',
                },
            },
        },
        'value-text': { base: { ...label, fontSize: 'var(--text-xs)' } },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--slider-accent': `var(--color-${c})`,
            '--slider-on-accent': `var(--color-${c}-content)`,
        } } }])),
        // Now that the widget is rebuilt, the ramp sizes what a slider is made
        // of rather than its box: it moves the channel — progress's own steps,
        // exactly — and the thumb follows from it, so the two bars step
        // together and the handle keeps its proportion.
        size: {
            xs: { root: { base: { '--slider-track-size': 'calc(var(--size-field) * 2)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { '--slider-track-size': 'calc(var(--size-field) * 3)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step, so it only restates the label.
            md: { label: { base: { fontSize: 'var(--text-xs)' } } },
            lg: { root: { base: { '--slider-track-size': 'calc(var(--size-field) * 7)' } }, label: { base: { fontSize: 'var(--text-sm)' } } },
            xl: { root: { base: { '--slider-track-size': 'calc(var(--size-field) * 9)' } }, label: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
    skipStates: { root: ['invalid', 'focus-visible'] },
    targets: {
        web: {
            parts: {
                // A vertical native range is spelled through writing mode by the
                // runtime (#170): the long axis is the box's HEIGHT, the channel's
                // WIDTH, and the fill grows from the foot.
                control: {
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            width: 'var(--slider-thumb-size)',
                            height: 'var(--slider-length)',
                            '--slider-fill-dir': 'to top',
                        },
                        '&[data-orientation="vertical"]::-webkit-slider-runnable-track': {
                            width: 'calc(var(--slider-track-size) + var(--border) * 2)',
                            height: 'auto',
                        },
                        // Blink lays the thumb against the channel's block axis — in
                        // vertical-lr that is its left edge.
                        '&[data-orientation="vertical"]::-webkit-slider-thumb': {
                            marginTop: '0',
                            marginBlockStart: 'calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2)',
                        },
                        '&[data-orientation="vertical"]::-moz-range-track': {
                            width: 'calc(var(--slider-track-size) + var(--border) * 2)',
                            height: '100%',
                        },
                    },
                },
                // Vertical (#170): the runtime positions the moving parts by
                // physical `bottom` percents; these turn the channel upright and
                // re-centre the handle on the other axis. Web-only — the lynx runtime
                // ships no vertical slider.
                root: {
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            width: 'auto',
                            alignItems: 'center',
                            '--slider-length': 'calc(var(--size-field) * 40)',
                        },
                    },
                },
                track: {
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            width: 'calc(var(--slider-track-size) + var(--border) * 2)',
                            height: 'var(--slider-length)',
                            marginBlock: '0',
                            marginInline: 'calc((var(--slider-thumb-size) - var(--slider-track-size)) / 2)',
                        },
                    },
                },
                range: {
                    selectors: {
                        '&[data-orientation="vertical"]': { insetInlineStart: '0', width: '100%' },
                    },
                },
                thumb: {
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            insetBlockStart: 'auto',
                            insetInlineStart: '50%',
                            translate: 'none',
                            marginInlineStart: 'calc(var(--slider-thumb-size) / -2)',
                            marginBlockEnd: 'calc(var(--slider-thumb-size) / -2)',
                        },
                    },
                },
                // The value bubble (#490): over the thumb, centred on it — `left:
                // 50%` with its `-50%` pull-back is symmetric centring, not a side —
                // and, upright, beside it on the inline-start side, away from the
                // mark labels. Web-only: lynx renders no value bubble yet.
                'thumb-value': {
                    selectors: {
                        '&[data-orientation="horizontal"]': { bottom: 'calc(100% + var(--space-xs))', left: '50%', translate: '-50% 0' },
                        '&[data-orientation="vertical"]': { bottom: '50%', insetInlineEnd: 'calc(100% + var(--space-xs))', translate: '0 50%' },
                    },
                },
                // The label sits beside the channel, centred on its tick.
                mark: {
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            insetInlineStart: '0',
                            paddingBlockStart: '0',
                            paddingInlineStart: 'calc(var(--slider-track-size) + var(--border) * 2 + var(--space-2xs))',
                            translate: '0 50%',
                        },
                        '&[data-orientation="vertical"]::before': {
                            insetBlockStart: '50%',
                            insetInlineStart: '0',
                            width: 'calc(var(--slider-track-size) + var(--border) * 2)',
                            height: '2px',
                            translate: '0 -50%',
                        },
                    },
                },
            },
        },
    },
};

export const progress: RecipeInput = {
    component: 'progress',
    // Accent defaults live in `tokens:` so the un-attributed render IS the
    // primary variant and `variants.color` only rebinds custom properties —
    // the toast shape.
    tokens: {
        '--progress-accent': 'var(--color-primary)',
        '--progress-track-size': 'calc(var(--size-field) * 5)',
    },
    keyframes: {
        // `transform` has no logical form, so the direction is carried by a value
        // the RTL rule can rebind — the same shape `--switch-thumb-dir` and
        // `--slider-fill-dir` already use here. Without it the determinate
        // `width`, an ordinary flow child, mirrors while the indeterminate sweep
        // of the same element does not.
        'brutalist-indeterminate':
            'from { transform: translateX(calc(var(--progress-sweep-dir) * -100%)); } '
            + 'to { transform: translateX(calc(var(--progress-sweep-dir) * 250%)); }',
    },
    parts: {
        root: { base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' } },
        label: { base: { ...label, fontSize: 'var(--text-xs)' } },
        track: {
            base: {
                position: 'relative',
                height: 'var(--progress-track-size)',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                overflow: 'hidden',
            },
        },
        range: {
            base: {
                height: '100%',
                background: 'var(--progress-accent)',
                transition: motion('width'),
                '--progress-sweep-dir': '1',
            },
            selectors: { [`&${rtl}`]: { '--progress-sweep-dir': '-1' } },
            states: {
                // `complete` is a semantic state, not an accent: it stays
                // success regardless of the colour variant, on purpose.
                complete: { background: 'var(--color-success)' },
                loading: {},
                // Literal duration on purpose: a loop must stop under reduced
                // motion, not accelerate — see `at` below.
                indeterminate: { width: '40%', animation: 'brutalist-indeterminate 1s var(--ease-standard) infinite' },
            },
            at: { 'reduced-motion': { states: { indeterminate: { animation: 'none', width: '100%' } } } },
        },
        'value-text': { base: { ...label, fontSize: 'var(--text-xs)' } },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--progress-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--progress-track-size': 'calc(var(--size-field) * 2)' } } },
            sm: { root: { base: { '--progress-track-size': 'calc(var(--size-field) * 3)' } } },
            md: { root: { base: { '--progress-track-size': 'calc(var(--size-field) * 5)' } } },
            lg: { root: { base: { '--progress-track-size': 'calc(var(--size-field) * 7)' } } },
            xl: { root: { base: { '--progress-track-size': 'calc(var(--size-field) * 9)' } } },
        },
    },
    skipStates: { root: ['loading', 'complete', 'indeterminate'] },
};

export const avatar: RecipeInput = {
    component: 'avatar',
    tokens: {
        '--avatar-size': 'calc(var(--size-selector) * 10)',
        '--avatar-text': 'var(--text-sm)',
        '--avatar-accent': 'var(--color-base-200)',
        '--avatar-on-accent': 'var(--color-base-content)',
    },
    parts: {
        root: {
            base: {
                ...inked,
                position: 'relative',
                display: 'inline-grid',
                width: 'var(--avatar-size)',
                height: 'var(--avatar-size)',
                overflow: 'hidden',
                verticalAlign: 'middle',
                boxShadow: 'var(--shadow-sm)',
            },
            states: { loading: {}, loaded: {}, error: {} },
        },
        image: {
            base: {
                gridArea: '1 / 1',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'grayscale(100%) contrast(1.1)',
            },
            states: { loading: {}, loaded: {}, error: {} },
        },
        fallback: {
            base: {
                ...label,
                gridArea: '1 / 1',
                placeItems: 'center',
                width: '100%',
                height: '100%',
                background: 'var(--avatar-accent)',
                color: 'var(--avatar-on-accent)',
                fontSize: 'var(--avatar-text)',
                userSelect: 'none',
            },
            // `display` must not defeat the `hidden` zero sets once the image
            // has loaded.
            selectors: { '&:not([hidden])': { display: 'grid' } },
            states: { loading: {}, loaded: {}, error: {} },
        },
    },
    variants: {
        // The shape axis (zero#129) — one declaration on the root, whose
        // `overflow: hidden` clips the image and the fallback alike. Every radius token here is 0, so `rounded` is a fixed
        // corner in proportion to the avatar — otherwise it would be `square`.
        shape: {
            circle: { root: { base: { borderRadius: '9999px' } } },
            square: { root: { base: { borderRadius: '0' } } },
            rounded: { root: { base: { borderRadius: 'calc(var(--avatar-size) / 8)' } } },
        },
        // A flat fill in the role itself — brutalism has no tints, so the
        // fallback takes the full colour and its own content ink.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--avatar-accent': `var(--color-${c})`,
            '--avatar-on-accent': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 6)', '--avatar-text': 'var(--text-xs)' } } },
            sm: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 8)', '--avatar-text': 'var(--text-xs)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step.
            md: {},
            lg: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 12)', '--avatar-text': 'var(--text-md)' } } },
            xl: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 16)', '--avatar-text': 'var(--text-lg)' } } },
        },
    },
};

/**
 * Avatar group (#297) — slabs dealt onto the table: the faces overlap by a
 * quarter and the ink border every avatar already wears is the only cut
 * between them, no ring. The "+N" chip is one more slab, inked and
 * shadowed, the count in the brief's mono label. The group's `size`
 * borrows the avatar's own size step (`composes`), so a group sizes its
 * faces without a prop on each, and an avatar's own `size` still wins.
 * Colour fills the chip flat in the role, the avatar's own treatment.
 */
const avatarGroupSteps: Record<string, [string, string]> = {
    xs: ['calc(var(--size-selector) * 6)', 'var(--text-xs)'],
    sm: ['calc(var(--size-selector) * 8)', 'var(--text-xs)'],
    lg: ['calc(var(--size-selector) * 12)', 'var(--text-md)'],
    xl: ['calc(var(--size-selector) * 16)', 'var(--text-lg)'],
};

export const avatarGroup: RecipeInput = {
    component: 'avatar-group',
    tokens: {
        '--avatar-group-size': 'calc(var(--size-selector) * 10)',
        '--avatar-group-text': 'var(--text-sm)',
        '--avatar-group-accent': 'var(--color-base-100)',
        '--avatar-group-on-accent': 'var(--color-base-content)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                verticalAlign: 'middle',
                isolation: 'isolate',
            },
        },
        overflow: {
            base: {
                // Positioned like the avatars, or it would paint under the
                // face it overlaps.
                position: 'relative',
                ...inked,
                ...label,
                display: 'inline-grid',
                placeItems: 'center',
                // Content-box, like the avatar it sits beside: the ink border
                // goes OUTSIDE the size, so chip and face stand equally tall.
                boxSizing: 'content-box',
                minWidth: 'var(--avatar-group-size)',
                height: 'var(--avatar-group-size)',
                marginInlineStart: 'calc(var(--avatar-group-size) * -0.25)',
                boxShadow: 'var(--shadow-sm)',
                background: 'var(--avatar-group-accent)',
                color: 'var(--avatar-group-on-accent)',
                fontSize: 'var(--avatar-group-text)',
                whiteSpace: 'nowrap',
                userSelect: 'none',
            },
        },
    },
    composes: {
        avatar: {
            parts: {
                root: {
                    selectors: {
                        '&:not(:first-child)': { marginInlineStart: 'calc(var(--avatar-group-size) * -0.25)' },
                    },
                },
            },
        },
    },
    compoundVariants: Object.keys(avatarGroupSteps).map((size) => ({
        match: { size },
        parts: {},
        composes: { avatar: { axes: { size } } },
    })),
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--avatar-group-accent': `var(--color-${c})`,
            '--avatar-group-on-accent': `var(--color-${c}-content)`,
        } } }])),
        size: {
            ...Object.fromEntries(Object.entries(avatarGroupSteps).map(([size, [box, text]]) => [size, { root: { base: {
                '--avatar-group-size': box, '--avatar-group-text': text,
            } } }])),
            // `md` is the un-attributed render — the defaults in `tokens:`.
            md: {},
        },
    },
};

/**
 * A toast whose indicator is rendered (#292): the grid grows a leading column
 * for the mark, and the text, action and close step one column along.
 */
const TOAST_MARKED = '[data-scope="toast"][data-part="root"]:has(> [data-scope="toast"][data-part="indicator"]) > &';
/** The indicator's marks, cut from its fill — not mirrored in RTL (a tick is not a direction). */
const TOAST_CHECK = 'polygon(15.1% 41.3%, 1% 55%, 37.6% 92.8%, 99% 19.8%, 83.9% 7.2%, 36.6% 63.5%)';
const TOAST_CROSS = 'polygon(20% 8%, 50% 38%, 80% 8%, 92% 20%, 62% 50%, 92% 80%, 80% 92%, 50% 62%, 20% 92%, 8% 80%, 38% 50%, 8% 20%)';

/**
 * Toast presence is runtime-managed — plain two-state transitions, no
 * `@starting-style`/`allow-discrete`. Brutalism doesn't glide anyway: the
 * card snaps in with the steps easing and drops into its shadow on exit.
 */
export const toast: RecipeInput = {
    component: 'toast',
    tokens: {
        '--toast-accent': 'var(--color-primary)',
        '--toast-from': '8px',
        '--toast-mark': '1rem',
    },
    parts: {
        viewport: {
            base: {
                position: 'fixed',
                inset: 'auto',
                margin: '0',
                padding: 'var(--space-lg)',
                border: 'none',
                background: 'transparent',
                overflow: 'visible',
                width: 'min(24rem, 100vw)',
                listStyle: 'none',
                flexDirection: 'column',
                gap: 'var(--space-sm)',
                pointerEvents: 'none',
            },
            selectors: {
                '&:popover-open': { display: 'flex' },
                // Logical, because `ToastPlacement` is: `top-start` means the
                // top of the reading side, which is the left edge only in a
                // left-to-right document. The centred pair stays physical —
                // `left: 50%` with a half-width pull-back is symmetric, and a
                // logical inset there would decentre it instead of mirroring it.
                '&[data-placement="top-start"]': { top: '0', insetInlineStart: '0' },
                '&[data-placement="top"]': { top: '0', left: '50%', transform: 'translateX(-50%)' },
                '&[data-placement="top-end"]': { top: '0', insetInlineEnd: '0' },
                '&[data-placement="bottom-start"]': { bottom: '0', insetInlineStart: '0', flexDirection: 'column-reverse' },
                '&[data-placement="bottom"]': { bottom: '0', left: '50%', transform: 'translateX(-50%)', flexDirection: 'column-reverse' },
                '&[data-placement="bottom-end"]': { bottom: '0', insetInlineEnd: '0', flexDirection: 'column-reverse' },
            },
        },
        root: {
            base: {
                ...inked,
                pointerEvents: 'auto',
                display: 'grid',
                gridTemplateColumns: '1fr auto auto',
                alignItems: 'center',
                columnGap: 'var(--space-md)',
                padding: 'var(--space-md) var(--space-lg)',
                borderInlineStart: 'calc(var(--border) * 2) solid var(--toast-accent)',
                boxShadow: 'var(--shadow-md)',
                fontSize: 'var(--text-sm)',
                opacity: '0',
                transform: `${SWIPE} translateY(var(--toast-from))`,
                // The swipe is the runtime's: no pan or pinch starts on a toast.
                touchAction: 'none',
                transition: 'opacity var(--duration-fast) var(--ease-standard), '
                    + 'transform var(--duration-fast) var(--ease-standard)',
            },
            selectors: {
                // Mid-swipe the toast tracks the pointer, not a transition.
                '&[data-swiping]': { transition: 'none', userSelect: 'none' },
                '&[data-placement^="top"]': { '--toast-from': '-8px' },
                '&:has(> [data-scope="toast"][data-part="indicator"])': { gridTemplateColumns: 'auto 1fr auto auto' },
            },
            states: {
                open: { opacity: '1', transform: SWIPE },
                closed: {},
            },
            at: {
                'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: SWIPE } } },
            },
        },
        // The promise status as a stamped block: the spinner's square frame
        // ticking round in steps while loading, then a tick or a cross.
        indicator: {
            base: {
                gridColumn: '1',
                gridRow: '1 / span 2',
                inlineSize: 'var(--toast-mark)',
                blockSize: 'var(--toast-mark)',
                boxSizing: 'border-box',
            },
            states: {
                loading: {
                    borderRadius: '0',
                    // One rule's weight, not the spinner's two: at 1rem a
                    // doubled 3px frame leaves no hole to read as a frame.
                    border: 'var(--border) solid var(--color-base-content)',
                    borderBlockStartColor: 'var(--toast-accent)',
                    animation: 'zero-brutalist-toast-spin 0.8s steps(8, end) infinite',
                },
                complete: { background: 'var(--color-success)', clipPath: TOAST_CHECK },
                error: { background: 'var(--color-error)', clipPath: TOAST_CROSS },
            },
            at: {
                'reduced-motion': { states: { loading: { animation: 'none' } } },
                'forced-colors': {
                    states: {
                        complete: { background: 'CanvasText', forcedColorAdjust: 'none' },
                        error: { background: 'CanvasText', forcedColorAdjust: 'none' },
                    },
                },
            },
        },
        title: {
            base: { gridColumn: '1', ...label, fontSize: 'var(--text-sm)' },
            selectors: { [TOAST_MARKED]: { gridColumn: '2' } },
        },
        description: {
            base: {
                gridColumn: '1',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklab, var(--color-base-content) 75%, transparent)',
            },
            selectors: { [TOAST_MARKED]: { gridColumn: '2' } },
        },
        action: {
            base: {
                gridColumn: '2',
                gridRow: '1',
                appearance: 'none',
                ...inked,
                ...label,
                fontSize: 'var(--text-xs)',
                padding: 'var(--space-2xs) var(--space-sm)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
            },
            states: {
                hover: shift('1px'),
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { boxShadow: 'none', transform: 'translate(3px, 3px)' },
                [TOAST_MARKED]: { gridColumn: '3' },
            },
        },
        close: {
            base: {
                gridColumn: '3',
                gridRow: '1',
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                ...label,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
            },
            states: {
                hover: { color: 'var(--toast-accent)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
            selectors: { [TOAST_MARKED]: { gridColumn: '4' } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((role) => [
            role,
            { root: { base: { '--toast-accent': `var(--color-${role})` } } },
        ])),
        // Size moves the slab's box — padding and type — never the accent
        // bar. The title's fixed mono size is restated where it steps.
        size: {
            xs: {
                root: { base: { padding: 'var(--space-xs) var(--space-md)', fontSize: 'var(--text-xs)' } },
                title: { base: { fontSize: 'var(--text-xs)' } },
            },
            sm: { root: { base: { padding: 'var(--space-sm) var(--space-md)' } } },
            // `md` is the un-attributed render — the base already IS the
            // middle step.
            md: {},
            lg: {
                root: { base: { padding: 'var(--space-lg) var(--space-xl)', fontSize: 'var(--text-md)' } },
                title: { base: { fontSize: 'var(--text-md)' } },
                description: { base: { fontSize: 'var(--text-sm)' } },
            },
            xl: {
                root: { base: { padding: 'var(--space-xl) var(--space-2xl)', fontSize: 'var(--text-lg)' } },
                title: { base: { fontSize: 'var(--text-lg)' } },
                description: { base: { fontSize: 'var(--text-md)' } },
            },
        },
    },
    keyframes: { 'zero-brutalist-toast-spin': 'to { transform: rotate(360deg); }' },
    // The viewport's `open` (the stack expanded) is a fact this skin has no
    // use for: its toasts are always a plain column, so both states look the
    // same by design (#292).
    skipStates: { viewport: ['open', 'closed'] },
};

export const combobox: RecipeInput = {
    component: 'combobox',
    // Accent defaults live in `tokens:` so the un-attributed render IS the
    // primary variant and `variants.color` only rebinds custom properties —
    // the toast shape.
    tokens: {
        '--combobox-accent': 'var(--color-primary)',
        '--combobox-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: { base: { display: 'inline-flex', position: 'relative' } },
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                minWidth: '12rem',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
            },
            states: {
                open: { boxShadow: 'none', transform: 'translate(2px, 2px)' },
                closed: {},
                invalid: { borderColor: 'var(--color-error)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
        },
        input: {
            base: {
                flex: '1',
                minWidth: '0',
                appearance: 'none',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'inherit',
                ...label,
                fontSize: 'var(--text-xs)',
                padding: 'var(--space-sm) var(--space-md)',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                readonly: {},
                open: {},
                closed: {},
                invalid: {},
                required: {},
            },
            selectors: {
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 55%, transparent)', textTransform: 'uppercase' },
            },
        },
        // A chosen value under `multiple` (#39): a chip in the control, before
        // the input. Symmetric metrics only — the physical-direction lint and
        // the lynx emitter both refuse a one-sided inset.
        // A stamped label: inked box, mono caps, no radius.
        tag: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-2xs)',
                margin: 'var(--space-2xs)',
                padding: 'var(--space-2xs) var(--space-xs)',
                ...inked,
                ...label,
                fontSize: 'var(--text-xs)',
            },
            // Arrowed onto from the input (#411).
            states: { disabled: {}, ...focusRing },
        },
        'tag-label': { base: { whiteSpace: 'nowrap' } },
        'tag-remove': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                padding: '0 var(--space-2xs)',
                cursor: 'pointer',
                transition: motion('background, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': {
                    background: 'var(--color-base-200)',
                    transform: 'translate(1px, 1px)',
                },
            },
        },
        trigger: {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                padding: '0 var(--space-md)',
                cursor: 'pointer',
                transition: motion('transform'),
            },
            states: {
                open: { transform: 'rotate(180deg)' },
                closed: {},
                disabled: { cursor: 'not-allowed' },
            },
        },
        // Clears the value and the text (#280): the arrow's bare glyph, one
        // step before it — a base-200 block on hover.
        'clear-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                padding: '0 var(--space-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: { hover: { background: 'var(--color-base-200)' } },
        },
        popup: withPresence(popupPresence('translate(4px, 4px)'), { base: { ...slab, padding: 'var(--space-xs)', ...anchoredListbox }, states: { open: {}, closed: {} } }),
        // The optgroup equivalent (#325) — the menu's group grammar.
        group: { base: { padding: 'var(--space-2xs) 0' } },
        'group-label': {
            base: { padding: 'var(--space-2xs) var(--space-sm)', ...label, fontSize: 'var(--text-xs)', opacity: '0.7' },
        },
        // A windowed group's heading (#127): the same overline as the label,
        // as a row of the flat window instead of inside a `group`.
        'group-heading': {
            base: { padding: 'var(--space-2xs) var(--space-sm)', ...label, fontSize: 'var(--text-xs)', opacity: '0.7' },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
            },
            states: {
                highlighted: { background: 'var(--combobox-accent)', color: 'var(--combobox-on-accent)' },
                // Deliberate two-accent design: selected stays the fixed `accent`
                // role — semantic contrast against highlighted, not the component
                // accent, so it does not follow `color`.
                selected: { background: 'var(--color-accent)', color: 'var(--color-accent-content)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
            },
        },
        'item-indicator': { base: { fontSize: 'var(--text-xs)' } },
        empty: {
            base: {
                padding: 'var(--space-md)',
                ...label,
                fontSize: 'var(--text-xs)',
                textAlign: 'center',
                opacity: '0.7',
            },
        },
        // The list still arriving (#280): the empty row's stencil.
        loading: {
            base: {
                padding: 'var(--space-md)',
                ...label,
                fontSize: 'var(--text-xs)',
                textAlign: 'center',
                opacity: '0.7',
            },
        },
        // The menu's rule between runs of options (#280).
        separator: {
            base: { height: 'var(--border)', margin: 'var(--space-2xs) 0', background: 'var(--color-base-content)' },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--combobox-accent': `var(--color-${c})`,
            '--combobox-on-accent': `var(--color-${c}-content)`,
        } } }])),
        // The button ramp's shape, anchored so md IS the resting look:
        // vertical and horizontal padding one space step apart.
        size: {
            xs: { input: { base: { padding: 'var(--space-2xs) var(--space-xs)', fontSize: 'var(--text-xs)' } } },
            sm: { input: { base: { padding: 'var(--space-xs) var(--space-sm)', fontSize: 'var(--text-xs)' } } },
            md: { input: { base: { padding: 'var(--space-sm) var(--space-md)', fontSize: 'var(--text-xs)' } } },
            lg: { input: { base: { padding: 'var(--space-md) var(--space-lg)', fontSize: 'var(--text-sm)' } } },
            xl: { input: { base: { padding: 'var(--space-lg) var(--space-xl)', fontSize: 'var(--text-md)' } } },
        },
    },
    // The visible ring lives on `control`; input and trigger delegate.
    skipStates: {
        input: ['focus-visible'],
        trigger: ['focus-visible'],
    },
};

// ── Toggle ────────────────────────────────────────────────────────────────
/**
 * A two-state slab. Off is the outlined button look; on is inverted and
 * collapsed into its own shadow — a plate stamped down and left there. The
 * accent machinery mirrors button: `color` sets the pair once, `on` reads it.
 */
export const toggle: RecipeInput = {
    component: 'toggle',
    tokens: {
        '--toggle-accent': 'var(--color-primary)',
        '--toggle-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--space-sm)',
                ...inked,
                ...label,
                lineHeight: 'var(--leading-none)',
                boxShadow: 'var(--shadow-sm)',
                cursor: 'pointer',
                transition: motion('box-shadow, transform, background, color'),
            },
            states: {
                disabled: {
                    opacity: 'var(--disabled-opacity)',
                    cursor: 'not-allowed',
                    boxShadow: 'none',
                    transform: 'none',
                },
                hover: shift('1px'),
                // On = stamped down: inverted fill, shadow gone, sitting where
                // the shadow was.
                on: {
                    background: 'var(--toggle-accent)',
                    color: 'var(--toggle-on-accent)',
                    boxShadow: 'none',
                    transform: 'translate(2px, 2px)',
                },
                off: {},
                ...focusRing,
            },
            selectors: {
                // Hovering an on toggle must not lift it back out of its
                // shadow — restate the stamped look at higher specificity.
                '&[data-state="on"]:hover': {
                    background: 'var(--toggle-accent)',
                    boxShadow: 'none',
                    transform: 'translate(2px, 2px)',
                },
                // The button stamp: full shove while the press is held.
                '&[data-pressed]:not([data-disabled])': { boxShadow: 'none', transform: 'translate(3px, 3px)' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [
            c,
            {
                root: {
                    base: {
                        '--toggle-accent': `var(--color-${c})`,
                        '--toggle-on-accent': `var(--color-${c}-content)`,
                    },
                },
            },
        ])),
        size: {
            xs: { root: { base: { padding: 'var(--space-2xs) var(--space-sm)', fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { padding: 'var(--space-xs) var(--space-md)', fontSize: 'var(--text-xs)' } } },
            md: { root: { base: { padding: 'var(--space-sm) var(--space-lg)', fontSize: 'var(--text-sm)' } } },
            lg: { root: { base: { padding: 'var(--space-md) var(--space-xl)', fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { padding: 'var(--space-lg) var(--space-2xl)', fontSize: 'var(--text-lg)' } } },
        },
    },
    defaultVariants: { color: 'primary', size: 'md' },
};

// ── Toggle group ──────────────────────────────────────────────────────────
/**
 * One framed slab, items joined by hard interior rules; the on item inverts.
 * The frame clips (`overflow: hidden`), so the press stamp stays inside it
 * and the focus ring is inset rather than offset out into the clip.
 */
export const toggleGroup: RecipeInput = {
    component: 'toggle-group',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--toggle-group-accent': 'The fill of an on item.',
            '--toggle-group-on-accent': 'The ink on --toggle-group-accent.',
        },
    },
    tokens: {
        '--toggle-group-accent': 'var(--color-primary)',
        '--toggle-group-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                ...inked,
                boxShadow: 'var(--shadow-sm)',
                overflow: 'hidden',
            },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column' },
            },
        },
        item: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--space-sm)',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                padding: 'var(--space-sm) var(--space-lg)',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background, color, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                on: {
                    background: 'var(--toggle-group-accent)',
                    color: 'var(--toggle-group-on-accent)',
                },
                off: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                // The frame clips its children, so an offset ring would be
                // swallowed — inset it. currentColor keeps it visible on both
                // the base and the inverted on fill.
                'focus-visible': {
                    outline: 'var(--border) solid currentColor',
                    outlineOffset: 'calc(-2 * var(--border))',
                },
            },
            selectors: {
                // Equal footing with hover is not enough — the on fill must
                // win the hover wash outright.
                '&[data-state="on"]:hover': { background: 'var(--toggle-group-accent)' },
                '&[data-orientation="horizontal"] + &': {
                    borderInlineStart: 'var(--border) solid var(--color-base-content)',
                },
                '&[data-orientation="vertical"] + &': {
                    borderBlockStart: 'var(--border) solid var(--color-base-content)',
                },
                // A shallower stamp than the free-standing button: the item
                // has no shadow to collapse into, and the frame clips it.
                '&[data-pressed]:not([data-disabled])': { transform: 'translate(1px, 1px)' },
            },
        },
        // The item's optional check (#437): the toast's carved tick at
        // label scale in the item's ink — inverted with the on fill —
        // present only while on.
        'item-indicator': {
            base: {
                display: 'none',
                flexShrink: '0',
                width: '0.9em',
                height: '0.9em',
                background: 'currentColor',
                clipPath: TOAST_CHECK,
            },
            states: { on: { display: 'inline-block' }, off: {} },
            at: {
                'forced-colors': { base: { forcedColorAdjust: 'none' } },
                print: { base: { printColorAdjust: 'exact' } },
            },
        },
    },
    variants: {
        // The group is a frame around its items, so the ramp lands on the
        // items and the frame follows their box.
        size: {
            xs: { item: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-2xs) var(--space-sm)' } } },
            sm: { item: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-md)' } } },
            // `md` is the un-attributed render: the base already IS the
            // middle step, so restating it here would be a second copy free
            // to drift. An empty entry emits no rule and keeps the base.
            md: {},
            lg: { item: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-md) var(--space-xl)' } } },
            xl: { item: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-lg) var(--space-2xl)' } } },
        },
        color: Object.fromEntries(ROLES.map((c) => [
            c,
            {
                item: {
                    base: {
                        '--toggle-group-accent': `var(--color-${c})`,
                        '--toggle-group-on-accent': `var(--color-${c}-content)`,
                    },
                },
            },
        ])),
    },
    defaultVariants: { color: 'primary' },
};

// ── Chip ──────────────────────────────────────────────────────────────────
/**
 * Chip (#544) — combobox's stamped tag, made free-standing: an inked box,
 * mono caps, no radius, sitting on a hard `xs` shadow. A selectable chip
 * that is on takes toggle's grammar — inverted fill, shadow gone, stamped
 * down into where the shadow was. `root` is the box and `action` fills it,
 * so the hover block and the press stamp land on the action alone; a
 * trailing `remove` is its own cell behind a hard interior rule, with a
 * wash of its own.
 *
 * The accent reads the group's first: a `color` on `chip-group` publishes
 * `--chip-group-*`, which every chip inside falls back to — a group
 * recolours its chips without either scope reaching into the other, and a
 * chip's own `color` still wins.
 */
export const chip: RecipeInput = {
    component: 'chip',
    hooks: {
        properties: {
            '--chip-accent': 'The fill of an on chip.',
            '--chip-on-accent': 'The ink on --chip-accent.',
        },
    },
    tokens: {
        '--chip-accent': 'var(--chip-group-accent, var(--color-primary))',
        '--chip-on-accent': 'var(--chip-group-on-accent, var(--color-primary-content))',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                verticalAlign: 'middle',
                maxWidth: '100%',
                ...inked,
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
                boxShadow: 'var(--shadow-xs)',
                transition: motion('box-shadow, transform, background, color'),
            },
            states: {
                // On = stamped down: inverted fill, shadow gone, sitting
                // where the shadow was (toggle's rule).
                on: {
                    background: 'var(--chip-accent)',
                    color: 'var(--chip-on-accent)',
                    boxShadow: 'none',
                    transform: 'translate(2px, 2px)',
                },
                off: {},
                selected: {},
                disabled: { opacity: 'var(--disabled-opacity)', boxShadow: 'none' },
            },
            // Forced colours revalue every author fill, so a selected chip
            // would read exactly like an unselected one: the system's
            // selection pair says it instead (Material's rule).
            at: {
                'forced-colors': {
                    states: { on: { background: 'Highlight', color: 'HighlightText', borderColor: 'Highlight' } },
                },
            },
        },
        action: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                minWidth: '0',
                margin: '0',
                padding: 'var(--space-xs) var(--space-sm)',
                background: 'transparent',
                color: 'inherit',
                border: 'none',
                borderRadius: 'inherit',
                font: 'inherit',
                letterSpacing: 'inherit',
                textTransform: 'inherit',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: motion('background, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                on: {},
                off: {},
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                // The on fill lives on the root; hover must not paint the
                // base-200 block over it.
                '&[data-state="on"]:hover': { background: 'transparent' },
                '&[data-disabled]:hover': { background: 'transparent' },
                // A shallow stamp: the chip is already a small plate.
                '&[data-pressed]:not([data-disabled])': { transform: 'translate(1px, 1px)' },
            },
        },
        icon: {
            base: {
                display: 'inline-flex',
                flexShrink: '0',
                fontSize: '1.1em',
                lineHeight: 'var(--leading-none)',
            },
        },
        label: {
            base: {
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
            },
        },
        // combobox's tag-remove, as a cell of its own: a hard interior rule
        // in the chip's current ink, then the bare glyph.
        remove: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: '0',
                margin: '0',
                padding: '0 var(--space-xs)',
                border: 'none',
                borderInlineStart: 'var(--border) solid currentColor',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                // On an on chip the base-200 block would sit under the
                // on-accent ink; wash the accent instead.
                '[data-scope="chip"][data-part="root"][data-state="on"] > &:hover': {
                    background: 'color-mix(in oklab, var(--chip-on-accent) 15%, var(--chip-accent))',
                },
                '&[data-disabled]:hover': { background: 'transparent' },
                '&[data-pressed]:not([data-disabled])': { transform: 'translate(1px, 1px)' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [
            c,
            {
                root: {
                    base: {
                        '--chip-accent': `var(--color-${c})`,
                        '--chip-on-accent': `var(--color-${c}-content)`,
                    },
                },
            },
        ])),
        size: {
            xs: { action: { base: { padding: 'var(--space-2xs) var(--space-xs)' } } },
            sm: { action: { base: { padding: 'var(--space-2xs) var(--space-sm)' } } },
            // The base IS the middle step (toggle-group's rule).
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)' } }, action: { base: { padding: 'var(--space-sm) var(--space-md)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)' } }, action: { base: { padding: 'var(--space-md) var(--space-lg)' } } },
        },
    },
};

// ── Chip group ────────────────────────────────────────────────────────────
/**
 * ChipGroup (#544) — a wrapping row of chips. The chips keep the chip
 * recipe; the group owns the flow and publishes its `color` as
 * `--chip-group-*` for the chips inside to read (see `chip`).
 */
export const chipGroup: RecipeInput = {
    component: 'chip-group',
    hooks: {
        properties: {
            '--chip-group-accent': 'The on fill the chips inside fall back to.',
            '--chip-group-on-accent': 'The ink on --chip-group-accent.',
        },
    },
    tokens: {
        '--chip-group-accent': 'var(--color-primary)',
        '--chip-group-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 'var(--space-sm)',
            },
            // Each chip carries the flag itself; the root only lays them out.
            states: { disabled: {}, invalid: {}, required: {} },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column', alignItems: 'flex-start' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [
            c,
            {
                root: {
                    base: {
                        '--chip-group-accent': `var(--color-${c})`,
                        '--chip-group-on-accent': `var(--color-${c}-content)`,
                    },
                },
            },
        ])),
        size: {
            xs: { root: { base: { gap: 'var(--space-xs)' } } },
            sm: { root: { base: { gap: 'var(--space-xs)' } } },
            md: {},
            lg: { root: { base: { gap: 'var(--space-md)' } } },
            xl: { root: { base: { gap: 'var(--space-lg)' } } },
        },
    },
};

// ── Number input ──────────────────────────────────────────────────────────
/**
 * A framed counting slab: the `control` is one inked box holding the two
 * stepper plates and the readout between them. The ring and the invalid
 * frame draw on the box (the combobox split — input delegates focus), and
 * a stepper press is the stamp, kept shallow because the frame clips it.
 */
export const numberInput: RecipeInput = {
    component: 'number-input',
    tokens: { '--number-input-accent': 'var(--color-primary)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...label, fontSize: 'var(--text-xs)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--color-error)' },
                required: {},
            },
            selectors: { '&[data-required]::after': { content: '" *"', color: 'var(--color-error)' } },
        },
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                // The frame clips its children, so the stepper stamp stays
                // inside the slab instead of poking through the border.
                overflow: 'hidden',
            },
            states: {
                invalid: { borderColor: 'var(--color-error)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                'focus-visible': { ...focusRing['focus-visible'], outline: 'var(--border) solid var(--number-input-accent)' },
            },
        },
        input: {
            base: {
                width: '5rem',
                minWidth: '0',
                appearance: 'none',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'inherit',
                ...label,
                fontSize: 'var(--text-xs)',
                textAlign: 'center',
                padding: 'var(--space-sm) var(--space-xs)',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                readonly: {},
                invalid: {},
                required: {},
            },
            selectors: {
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 55%, transparent)', textTransform: 'uppercase' },
            },
        },
        // The stepper plates: hard interior rules against the readout, a
        // hover wash, and the press stamp — shallow, since the frame clips.
        'decrement-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                ...label,
                fontSize: 'var(--text-xs)',
                padding: '0 var(--space-md)',
                cursor: 'pointer',
                userSelect: 'none',
                borderInlineEnd: 'var(--border) solid var(--color-base-content)',
                transition: motion('background, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-200)', transform: 'translate(1px, 1px)' },
            },
        },
        'increment-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                ...label,
                fontSize: 'var(--text-xs)',
                padding: '0 var(--space-md)',
                cursor: 'pointer',
                userSelect: 'none',
                borderInlineStart: 'var(--border) solid var(--color-base-content)',
                transition: motion('background, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-200)', transform: 'translate(1px, 1px)' },
            },
        },
    },
    // The visible ring lives on `control`; the input delegates.
    skipStates: { input: ['focus-visible'] },
    variants: {
        // The field's own ring carries the role — the chrome is neutral, so
        // the focus state is the only place a number input can show colour.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--number-input-accent': `var(--color-${c})`,
        } } }])),
        // The readout carries the ramp; the steppers follow it so the frame
        // stays proportional.
        size: {
            xs: { input: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-2xs) var(--space-2xs)' } } },
            sm: { input: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-2xs)' } } },
            // `md` is the un-attributed render: the base already IS the
            // middle step, so restating it here would be a second copy free
            // to drift. An empty entry emits no rule and keeps the base.
            md: {},
            lg: { input: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-md) var(--space-sm)' } } },
            xl: { input: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-lg) var(--space-md)' } } },
        },
    },
};

/**
 * A brutalist rating is not a row of stars — it is a row of cells that fill.
 * Each item is a framed square; the fill is a hard-edged slab clipped to 0%,
 * 50% or 100% of the cell, so `half` is unmistakably half and no glyph has to
 * carry the state. The clip snaps in `steps()`, like everything else here.
 *
 * `empty`'s 100% inset means nothing paints, so the resting row is five empty
 * frames — which is also why the fill needs no separate "off" colour.
 */
const RATING_FILL_LEVELS: Record<string, CssProps> = {
    '&::before': {
        content: '""',
        position: 'absolute',
        // Held off the frame by one hairline of paper: the default fill IS
        // `--color-base-content`, the same ink the frame is drawn in, so a
        // flush slab would swallow its own cell and a full row would read as
        // one long bar instead of five marks.
        inset: 'var(--space-2xs)',
        background: 'var(--rating-fill)',
        // HOW MUCH is hidden is the state's business; WHICH EDGE it is hidden
        // from is the direction's. Splitting them that way means each state
        // states one number and the RTL rule states one side, rather than
        // three states each needing an RTL twin (#229).
        '--rating-hidden': '100%',
        clipPath: 'inset(0 var(--rating-hidden) 0 0)',
        transition: 'clip-path var(--duration-normal) var(--ease-emphasized)',
    },
    '&[data-state="half"]::before': { '--rating-hidden': '50%' },
    '&[data-state="full"]::before': { '--rating-hidden': '0%' },
    // Same forgiving selector as the slider's fill direction. It carries no
    // extra specificity (`:where()` is zero), so it wins on order alone — and
    // it only has to outrank the base rule, since the state rules above set
    // the amount and never the side.
    [`&${rtl}::before`]: {
        clipPath: 'inset(0 0 0 var(--rating-hidden))',
    },
};

export const ratingGroup: RecipeInput = {
    component: 'rating-group',
    tokens: {
        // A cell side, not a font size — the ramp below moves it in
        // `--size-selector` steps, which is daisy's own rating ramp.
        '--rating-size': 'calc(var(--size-selector) * 6)',
        '--rating-fill': 'var(--color-base-content)',
    },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...label, fontSize: 'var(--text-xs)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--color-error)' },
                required: {},
            },
            selectors: { '&[data-required]::after': { content: '" *"', color: 'var(--color-error)' } },
        },
        control: {
            // One step wider than the old glyph row: the cells are solid ink
            // when full, so the gap is the only thing keeping five of them
            // from reading as one bar.
            base: { display: 'inline-flex', gap: 'var(--space-xs)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                ...focusRing,
            },
        },
        item: {
            base: {
                display: 'inline-block',
                position: 'relative',
                width: 'var(--rating-size)',
                height: 'var(--rating-size)',
                ...inked,
                // The component's default symbol is a text star. The cell
                // replaces it outright — in every medium, see `at` below — so
                // it is collapsed rather than styled.
                fontSize: '0',
                cursor: 'pointer',
                userSelect: 'none',
                transition: motion('background'),
            },
            states: {
                // The fill lives in `selectors` below — one slab, three clip
                // levels — so the states themselves carry only the chrome.
                full: {},
                half: {},
                empty: {},
                // Hover preview: a hard wash inside the frame, behind the
                // slab. Brutalism does not swell — no scaling.
                highlighted: { background: 'var(--color-base-200)' },
                disabled: { cursor: 'not-allowed' },
                readonly: { cursor: 'default' },
                // The group ring lives on control; the value-following tab
                // stop still gets its own tight frame.
                'focus-visible': { outline: 'var(--border) solid var(--color-primary)', outlineOffset: '1px' },
            },
            selectors: RATING_FILL_LEVELS,
            at: {
                /**
                 * The checkbox hands its mark to a glyph under forced colours;
                 * the meter cannot. There is no half-star glyph to hand it to:
                 * U+2BEA (⯪) is tofu in most system fonts, so zero's default
                 * `half` is a full `★` (#222) — the one state the fallback
                 * exists to keep legible would be the one it loses.
                 *
                 * So the geometry stays and is repainted in SYSTEM ink
                 * instead: forced colours reverts author colours but honours
                 * `Canvas`/`CanvasText` (verified in Chromium), which is the
                 * whole point of the media query.
                 */
                'forced-colors': {
                    base: { borderColor: 'CanvasText', background: 'Canvas' },
                    selectors: { '&::before': { background: 'CanvasText' } },
                },
                // Same reasoning on paper, different mechanism: printing drops
                // backgrounds by default, and `print-color-adjust: exact` is
                // only a request — a reader who disables background graphics
                // refuses it, and the meter printed blank (#25). So on paper
                // the slab is BORDER ink, which no print setting drops: half
                // the slab's side as a solid border on every edge paints the
                // whole slab, and the clip above still cuts it to the
                // fraction. Frame and slab both take `--print-ink` — the page
                // ink is white under a dark theme, on white paper (#233) —
                // and the cell's own paper-coloured fill steps aside, so a
                // reader who DOES print backgrounds under a dark theme gets
                // no dark cell for the black slab to vanish into.
                print: {
                    base: { borderColor: 'var(--print-ink)', background: 'transparent' },
                    selectors: {
                        '&::before': {
                            background: 'none',
                            border: 'calc(var(--rating-size) / 2 - var(--space-2xs)) solid var(--print-ink)',
                        },
                    },
                },
            },
        },
        'hidden-input': { base: { position: 'absolute', width: '1px', height: '1px', opacity: '0' } },
    },
    variants: {
        // The slab sits on the page, not on a role fill, so the raw role is
        // not always safe: `--color-accent` measures 2.20:1 on light base-200.
        // Mixing 70/30 toward the PAGE INK deepens it on paper and lightens it
        // on ink — `--color-base-content` flips with the scheme, a role's own
        // `-content` does not — so one declaration clears 3:1 in both
        // (worst 3.78:1, light `accent` on a hovered cell). Mixing toward the
        // role's content pair, which is what the other design systems do,
        // measures 2.42:1 here: brutalist `primary-content` is white, so on
        // paper it washes the fill out instead of deepening it.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--rating-fill': `color-mix(in oklab, var(--color-${c}) 70%, var(--color-base-content))`,
        } } }])),
        size: {
            xs: { root: { base: { '--rating-size': 'calc(var(--size-selector) * 4)' } } },
            sm: { root: { base: { '--rating-size': 'calc(var(--size-selector) * 5)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step.
            md: {},
            lg: { root: { base: { '--rating-size': 'calc(var(--size-selector) * 7)' } } },
            xl: { root: { base: { '--rating-size': 'calc(var(--size-selector) * 8)' } } },
        },
    },
};

// ── Tree view ─────────────────────────────────────────────────────────────
/**
 * The menu row grammar walking a hierarchy: an inked frame around the tree,
 * hard-washed rows inside it, and the selected row stamped in full ink —
 * the page inverts under it. Depth is the DOM nesting: `branch-content`
 * indents once behind a hard left rule, so every level draws its own rule.
 */
const treeRow: PartStyles = {
    base: {
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-sm)',
        padding: 'var(--space-xs) var(--space-sm)',
        ...label,
        fontSize: 'var(--tree-text)',
        cursor: 'pointer',
        transition: motion('background, color, transform'),
    },
    states: {
        hover: { background: 'var(--color-base-200)' },
        // Selected = stamped: full ink slab, page colour for the glyphs.
        selected: { background: 'var(--tree-accent)', color: 'var(--tree-on-accent)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        // The hover wash must not fade a selected row back toward the page.
        '&[data-selected]:hover': { background: 'var(--color-base-content)' },
        // A shallow stamp — rows carry no shadow to collapse into.
        '&[data-pressed]:not([data-disabled])': { transform: 'translate(1px, 1px)' },
    },
};

/**
 * `glyphFallback`'s move for the node check box, whose tick is its `::after`:
 * the carve drops and the same pseudo carries the glyph, in the medium's own
 * ink (#233).
 */
const nodeTickFallback = (ink: string): PartStyles => ({
    selectors: {
        '&::after': { clipPath: 'none', background: 'none', rotate: '0deg', translate: '0', inset: '0', display: 'grid', placeItems: 'center', color: ink, fontWeight: 'var(--weight-bold)', fontSize: '0.9em', lineHeight: 'var(--leading-none)' },
        '&[data-state="checked"]::after': { content: '"✓"', clipPath: 'none', rotate: '0deg' },
        '&[data-state="indeterminate"]::after': { content: '"−"', clipPath: 'none', rotate: '0deg', translate: '0' },
    },
});

export const treeView: RecipeInput = {
    component: 'tree-view',
    tokens: {
        '--tree-accent': 'var(--color-base-content)',
        '--tree-text': 'var(--text-xs)',
        '--tree-on-accent': 'var(--color-base-100)',
        // The node check box: the checkbox's accent slab and its ink.
        '--tree-check': 'var(--color-primary)',
        '--tree-on-check': 'var(--color-primary-content)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        label: { base: { ...label, fontSize: 'var(--text-sm)' } },
        tree: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                ...inked,
                boxShadow: 'var(--shadow-sm)',
                padding: 'var(--space-xs)',
            },
        },
        item: treeRow,
        branch: {
            base: { display: 'flex', flexDirection: 'column', outline: 'none' },
            states: { open: {}, closed: {}, selected: {}, disabled: {} },
        },
        'branch-trigger': {
            base: { ...treeRow.base, userSelect: 'none' },
            states: { open: {}, closed: {}, ...treeRow.states },
            selectors: treeRow.selectors,
        },
        // A hard quarter-turn, on the same tokenized motion as everything
        // else — the durations collapse under reduced motion.
        'branch-indicator': {
            base: { display: 'inline-block', transition: motion('transform') },
            // Loading: the arrow is left stuck at 45° — blunt, static (no
            // loop), same ink.
            states: { open: { transform: 'rotate(90deg)' }, closed: {}, loading: { transform: 'rotate(45deg)' } },
            // The glyph is element text the runtime renders (`TreeView.tsx`), not
            // `content:`, so the `:dir(rtl)` swap the submenu chevron uses is not
            // available here — a mirror is its equivalent. `scale` composes
            // OUTSIDE `transform` (and outside the individual `rotate`), so the
            // closed glyph flips to point at the reading end while the open one,
            // already rotated to point down, is unaffected by a horizontal flip.
            selectors: { [`&${rtl}`]: { scale: '-1 1' } },
        },
        // The checkbox's inked box at row scale — full frame, paper fill, the
        // accent slab on check — with the same carved tick on its `::after`
        // (the part is one span), drawn in the same three hard frames. The
        // frame is the whole unchecked mark, and it is page ink, so it
        // survives a stamped (selected) row by its own paper fill. Unlike
        // checkbox's, indeterminate follows the tree's accent: a branch's
        // "some" is the same fact as its "all", only partial.
        'node-checkbox': {
            base: {
                ...tickBox('1.25em'),
                display: 'inline-block',
                position: 'relative',
                flexShrink: '0',
                boxSizing: 'border-box',
                cursor: 'pointer',
            },
            states: {
                checked: { background: 'var(--tree-check)' },
                indeterminate: { background: 'var(--tree-check)' },
                unchecked: {},
                disabled: { cursor: 'not-allowed' },
            },
            selectors: {
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: '20%',
                    background: 'var(--tree-on-check)',
                    clipPath: TICK_COLLAPSED,
                    rotate: '45deg',
                    opacity: '0',
                    transition: 'clip-path var(--duration-slow) var(--ease-emphasized), '
                        + motion('opacity, rotate, translate'),
                },
                '&[data-state="checked"]::after': { clipPath: TICK, opacity: '1' },
                '&[data-state="indeterminate"]::after': { clipPath: BAR, rotate: '0deg', translate: '0 -35%', opacity: '1' },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' }, selectors: { '&::after': { transition: 'none' } } },
                'forced-colors': nodeTickFallback('CanvasText'),
                print: nodeTickFallback('var(--print-ink)'),
            },
        },
        'branch-content': {
            base: {
                display: 'flex',
                flexDirection: 'column',
                marginInlineStart: 'var(--space-sm)',
                paddingInlineStart: 'var(--space-sm)',
                borderInlineStart: 'var(--border) solid var(--color-base-content)',
            },
            states: { open: {}, closed: {} },
        },
    },
    // Open-and-loading content lays out exactly as open content does — the
    // indicator and the treeitem's aria-busy carry the state.
    sameAs: { 'branch-content': { loading: 'open' } },
    variants: {
        // A tree colours two things: the selected row and the node check
        // box. Everything else is structure, and tinting it would fight the
        // content.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--tree-accent': `var(--color-${c})`,
            '--tree-on-accent': `var(--color-${c}-content)`,
            '--tree-check': `var(--color-${c})`,
            '--tree-on-check': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { '--tree-text': 'var(--text-xs)' } } },
            sm: { root: { base: { '--tree-text': 'var(--text-xs)' } } },
            // `md` is the un-attributed render: `--tree-text`'s default in
            // `tokens:` already IS the middle step.
            md: {},
            lg: { root: { base: { '--tree-text': 'var(--text-md)' } } },
            xl: { root: { base: { '--tree-text': 'var(--text-lg)' } } },
        },
    },
};

// ── Text fields ───────────────────────────────────────────────────────────
/**
 * The affordances inside a text field (#281). The slab clips its content
 * (`overflow: hidden`), so the focus ring draws inside the cell rather than
 * outside it; the size step follows the input's.
 */
const fieldButton: NonNullable<PartStyles['base']> = {
    appearance: 'none',
    border: 'none',
    borderInlineStart: 'var(--border) solid var(--color-base-content)',
    borderRadius: '0',
    background: 'var(--color-base-100)',
    color: 'var(--color-base-content)',
    flex: 'none',
    order: '1',
    padding: '0 var(--space-sm)',
    ...label,
    fontSize: 'var(--text-xs)',
    lineHeight: 'var(--leading-none)',
    cursor: 'pointer',
};
const insetRing: Record<string, CssProps> = {
    'focus-visible': { outline: 'var(--border) solid var(--color-primary)', outlineOffset: '-4px' },
};
const affixSize = (fontSize: string) => ({
    adornment: { base: { fontSize } },
    affix: { base: { fontSize } },
    'clear-trigger': { base: { fontSize } },
    'visibility-trigger': { base: { fontSize } },
});

/**
 * A stamped cell of the slab: mono caps in full ink, cut off from the
 * text by an inked rule on its inner edge. `order` and logical
 * borders, so the cell and its rule flip with the reading direction.
 *
 * The same slot holds an icon (`adornment`) or prefix/suffix text
 * (`affix`, #467): this skin sets both alike, the text kept on one line.
 */
const inputEdge: PartStyles = {
    base: {
        display: 'inline-flex',
        alignItems: 'center',
        flex: 'none',
        ...label,
        fontSize: 'var(--text-xs)',
        lineHeight: 'var(--leading-none)',
        color: 'var(--color-base-content)',
        background: 'var(--color-base-200)',
        padding: '0 var(--space-sm)',
    },
    states: { disabled: {} },
    selectors: {
        '&[data-placement="start"]': { order: '-1', borderInlineEnd: 'var(--border) solid var(--color-base-content)' },
        '&[data-placement="end"]': { order: '1', borderInlineStart: 'var(--border) solid var(--color-base-content)' },
    },
};

/**
 * A slab you type into. Same inked frame and hard shadow as the number
 * input's, and the same mono uppercase label above it — but the typed value
 * itself stays in the reading face. Uppercasing what the user wrote would be
 * the design system editing their data, which is a different thing from
 * styling it; the placeholder, being ours, is fair game.
 */
export const input: RecipeInput = {
    component: 'input',
    tokens: { '--input-accent': 'var(--color-primary)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...label, fontSize: 'var(--text-xs)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--color-error)' },
                required: {},
            },
            selectors: { '&[data-required]::after': { content: '" *"', color: 'var(--color-error)' } },
        },
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                overflow: 'hidden',
            },
            states: {
                invalid: { borderColor: 'var(--color-error)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                'focus-visible': { ...focusRing['focus-visible'], outline: 'var(--border) solid var(--input-accent)' },
            },
        },
        input: {
            base: {
                width: '100%',
                minWidth: '0',
                appearance: 'none',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'inherit',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                padding: 'var(--space-sm) var(--space-md)',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                readonly: {},
                invalid: {},
                required: {},
            },
            selectors: {
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 55%, transparent)', textTransform: 'uppercase' },
                // zero draws its own ClearTrigger and clears on Escape, and Firefox
                // draws no native clear: hide the engine's cancel button everywhere (#446).
                '&::-webkit-search-cancel-button': { appearance: 'none', display: 'none' },
                '&::-webkit-search-decoration': { appearance: 'none' },
            },
        },
        adornment: inputEdge,
        affix: { ...inputEdge, base: { ...inputEdge.base, whiteSpace: 'nowrap' } },
        // The field buttons are cells too: full height, ruled off, square.
        'clear-trigger': {
            base: fieldButton,
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { cursor: 'not-allowed' },
                ...insetRing,
            },
        },
        // Shown inverts the cell — ink ground, paper glyph. A mode, stamped.
        'visibility-trigger': {
            base: fieldButton,
            states: {
                on: { background: 'var(--color-base-content)', color: 'var(--color-base-100)' },
                off: {},
                hover: { background: 'var(--color-base-200)' },
                disabled: { cursor: 'not-allowed' },
                ...insetRing,
            },
            selectors: {
                '&[data-state="on"]:hover': { background: 'var(--color-base-content)' },
            },
        },
        // The optional outline (#468) exists to be notched for a floated
        // label. This skin's label sits above the field and never floats,
        // so the control keeps its own plain border and the outline stays
        // undisplayed: placing one changes nothing.
        outline: { base: { display: 'none' } },
        notch: { base: { display: 'none' } },
    },
    // The visible ring lives on `control`; the input delegates.
    skipStates: { input: ['focus-visible'] },
    variants: {
        // The field's own ring carries the role — the frame is always the
        // ink, so focus is the only place a text field shows colour.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--input-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { input: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-2xs) var(--space-xs)' } }, ...affixSize('var(--text-xs)') },
            sm: { input: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-sm)' } }, ...affixSize('var(--text-xs)') },
            // `md` is the un-attributed render: the base already IS the
            // middle step.
            md: {},
            lg: { input: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-md) var(--space-lg)' } }, ...affixSize('var(--text-sm)') },
            xl: { input: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-lg) var(--space-xl)' } }, ...affixSize('var(--text-md)') },
        },
    },
};

/** The same slab, taller, drawn on the element — see the textarea anatomy. */
export const textarea: RecipeInput = {
    component: 'textarea',
    tokens: { '--textarea-accent': 'var(--color-primary)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...label, fontSize: 'var(--text-xs)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--color-error)' },
                required: {},
            },
            selectors: { '&[data-required]::after': { content: '" *"', color: 'var(--color-error)' } },
        },
        textarea: {
            base: {
                display: 'block',
                width: '100%',
                // border-box, or `width: 100%` plus the padding and border is
                // wider than the column it fills — 26–34px at phone width (#45).
                boxSizing: 'border-box',
                minWidth: '0',
                appearance: 'none',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-normal)',
                padding: 'var(--space-sm) var(--space-md)',
                resize: 'vertical',
            },
            states: {
                invalid: { borderColor: 'var(--color-error)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                readonly: {},
                required: {},
                'focus-visible': { ...focusRing['focus-visible'], outline: 'var(--border) solid var(--textarea-accent)' },
            },
            selectors: {
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 55%, transparent)', textTransform: 'uppercase' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--textarea-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { textarea: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-2xs) var(--space-xs)' } } },
            sm: { textarea: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-sm)' } } },
            md: {},
            lg: { textarea: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-md) var(--space-lg)' } } },
            xl: { textarea: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-lg) var(--space-xl)' } } },
        },
    },
};

// ── Content tier (#311) ───────────────────────────────────────────────────
/** A card is a slab: the ink frame, the hard shadow, square corners. */
export const card: RecipeInput = {
    component: 'card',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--card-pad': 'The card padding.',
            '--card-accent': 'The accent colour.',
        },
    },
    tokens: { '--card-pad': 'var(--space-lg)', '--card-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                ...inked,
                boxShadow: 'var(--shadow-md)',
                borderBlockStartWidth: 'calc(var(--border) * 2)',
                borderBlockStartColor: 'var(--card-accent)',
            },
        },
        /**
         * Media (#302) — flush to the ink border, square, and cut off from
         * what follows by a heavy ink rule: the image is a slab, not a
         * soft band.
         */
        media: {
            base: {
                display: 'block',
                margin: '0',
                inlineSize: '100%',
                objectFit: 'cover',
                background: 'var(--color-base-200)',
            },
            selectors: {
                // The media's own image, when the band wraps one (a div or a
                // figure): block-level, the band's full width, cropped rather
                // than stretched when the band is given a height.
                '& > :is(img, picture, video, svg, canvas)': {
                    display: 'block',
                    inlineSize: '100%',
                    blockSize: '100%',
                    objectFit: 'cover',
                },
                '&:not(:last-child)': { borderBlockEnd: 'calc(var(--border) * 2) solid var(--color-base-content)' },
            },
        },
        header: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2xs)',
                padding: 'var(--card-pad) var(--card-pad) 0',
                borderBlockEnd: 'var(--border) solid var(--color-base-content)',
                paddingBlockEnd: 'var(--space-sm)',
            },
        },
        title: {
            base: { margin: '0', ...label, fontSize: 'var(--text-md)', lineHeight: 'var(--leading-tight)' },
        },
        description: {
            base: {
                margin: '0',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
            },
        },
        body: {
            base: {
                padding: 'var(--card-pad)',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-normal)',
            },
        },
        footer: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                padding: '0 var(--card-pad) var(--card-pad)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--card-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--card-pad': 'var(--space-sm)' } } },
            sm: { root: { base: { '--card-pad': 'var(--space-md)' } } },
            md: {},
            lg: { root: { base: { '--card-pad': 'var(--space-xl)' } } },
            xl: { root: { base: { '--card-pad': 'var(--space-2xl)' } } },
        },
    },
};

/** An alert is a stamped notice: the role as a solid block on the reading edge. */
export const alert: RecipeInput = {
    component: 'alert',
    tokens: { '--alert-accent': 'var(--color-primary)' },
    parts: {
        root: {
            base: {
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto',
                alignItems: 'start',
                gap: 'var(--space-xs) var(--space-md)',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                borderInlineStartWidth: 'calc(var(--border) * 4)',
                borderInlineStartColor: 'var(--alert-accent)',
                padding: 'var(--space-md) var(--space-lg)',
            },
            states: { open: {}, closed: {} },
        },
        icon: {
            base: {
                gridRow: '1 / span 2',
                display: 'inline-flex',
                alignItems: 'center',
                color: 'var(--alert-accent)',
                fontSize: 'var(--text-md)',
                lineHeight: 'var(--leading-none)',
            },
        },
        title: {
            base: { ...label, fontSize: 'var(--text-xs)', lineHeight: 'var(--leading-tight)' },
        },
        description: {
            base: {
                gridColumn: '2',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-normal)',
            },
        },
        close: {
            base: {
                gridRow: '1',
                gridColumn: '3',
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                ...label,
                fontSize: 'var(--text-xs)',
                padding: 'var(--space-2xs)',
                cursor: 'pointer',
                transition: motion('background, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': {
                    background: 'var(--color-base-200)',
                    transform: 'translate(1px, 1px)',
                },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--alert-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { padding: 'var(--space-2xs) var(--space-sm)' } } },
            sm: { root: { base: { padding: 'var(--space-xs) var(--space-md)' } } },
            md: {},
            lg: { root: { base: { padding: 'var(--space-lg) var(--space-xl)' } } },
            xl: { root: { base: { padding: 'var(--space-xl) var(--space-2xl)' } } },
        },
    },
};

/**
 * EmptyState (zero#131) — an inked slab like everything else, with the
 * hard shadow, and the tone on the icon and a heavy inline-start rule as
 * Alert carries it. Nothing centred: brutalism ranges left.
 */
export const emptyState: RecipeInput = {
    component: 'empty-state',
    hooks: { properties: { '--empty-accent': 'The icon ink and the rule.' } },
    tokens: { '--empty-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 'var(--space-xs)',
                ...inked,
                boxShadow: 'var(--shadow-xs)',
                borderInlineStartWidth: 'calc(var(--border) * 4)',
                borderInlineStartColor: 'var(--empty-accent)',
                padding: 'var(--space-xl) var(--space-lg)',
            },
        },
        icon: {
            base: {
                display: 'inline-flex',
                color: 'var(--empty-accent)',
                fontSize: 'var(--text-2xl)',
                lineHeight: 'var(--leading-none)',
                marginBlockEnd: 'var(--space-xs)',
            },
        },
        title: {
            base: { ...label, margin: '0', fontSize: 'var(--text-sm)', lineHeight: 'var(--leading-tight)' },
        },
        description: {
            base: {
                maxInlineSize: '40ch',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-normal)',
            },
        },
        actions: {
            base: {
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--space-sm)',
                marginBlockStart: 'var(--space-sm)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--empty-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { padding: 'var(--space-md) var(--space-sm)', gap: 'var(--space-2xs)' } }, icon: { base: { fontSize: 'var(--text-lg)' } }, title: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { padding: 'var(--space-lg) var(--space-md)' } }, icon: { base: { fontSize: 'var(--text-xl)' } }, title: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { padding: 'var(--space-2xl) var(--space-xl)', gap: 'var(--space-sm)' } }, icon: { base: { fontSize: 'var(--text-3xl)' } }, title: { base: { fontSize: 'var(--text-md)' } }, description: { base: { fontSize: 'var(--text-sm)' } } },
            xl: { root: { base: { padding: 'calc(var(--space-2xl) * 1.5) var(--space-2xl)', gap: 'var(--space-md)' } }, icon: { base: { fontSize: 'var(--text-3xl)' } }, title: { base: { fontSize: 'var(--text-lg)' } }, description: { base: { fontSize: 'var(--text-sm)' } } },
        },
    },
};

/** A badge is a stamp: square corners, full ink frame, mono uppercase. */
export const badge: RecipeInput = {
    component: 'badge',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--badge-dot': 'The status dot\'s fill (zero#130); the pill\'s ink at rest.',
            '--badge-dot-ring': 'The ring around a coloured status dot.',
            '--badge-fill': 'The badge fill.',
            '--badge-ink': 'The badge ink.',
        },
    },
    tokens: {
        '--badge-fill': 'var(--color-base-200)',
        '--badge-ink': 'var(--color-base-content)',
        '--badge-dot': 'currentColor',
        '--badge-dot-ring': 'currentColor',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375em',
                background: 'var(--badge-fill)',
                color: 'var(--badge-ink)',
                border: 'var(--border) solid var(--color-base-content)',
                borderRadius: '0',
                padding: '0 var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-normal)',
                whiteSpace: 'nowrap',
                textDecoration: 'none',
            },
        },
        // The status dot (zero#130). On an uncoloured pill it is the pill's
        // INK — a dot in `currentColor` is legible on whatever fill the pill
        // has. Coloured — by its own `data-color`, or by the pill's, since the
        // nearest carrier wins (#94) — it is the role's fill inside a ring in
        // the role's `-content` ink, the timeline marker's answer: a dot that
        // follows a solid pill of the same role still has an edge. `running` is a
        // static halo the pulse breathes; under reduced motion the halo
        // stays and the breathing stops, so the state never vanishes.
        dot: {
            base: {
                display: 'inline-block',
                flex: 'none',
                inlineSize: '0.5em',
                blockSize: '0.5em',
                boxSizing: 'border-box',
                borderRadius: '50%',
                background: 'var(--badge-dot)',
                border: '0.1em solid var(--badge-dot-ring)',
            },
            states: {
                running: {
                    boxShadow: '0 0 0 0.2em color-mix(in oklch, var(--badge-dot) 35%, transparent)',
                    animation: 'zero-brutalist-badge-pulse 1.6s ease-out infinite',
                },
            },
            at: {
                'reduced-motion': { states: { running: { animation: 'none' } } },
                // Forced colours strip the fill and keep the border, so the
                // border draws the whole dot there.
                'forced-colors': { base: { borderWidth: '0.25em' } },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, {
            root: { base: {
                '--badge-fill': `var(--color-${c})`,
                '--badge-ink': `var(--color-${c}-content)`,
            } },
            // The dot's colour (zero#130): keyed under `variants.color` so the
            // compiler anchors it on the pill's `data-color` AND on the dot's
            // own re-carried one — the nearest carrier wins (#94).
            dot: { base: {
                '--badge-dot': `var(--color-${c})`,
                '--badge-dot-ring': `var(--color-${c}-content)`,
            } },
        }])),
        size: {
            xs: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-xs)' } } },
            sm: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-sm)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)', padding: '0 var(--space-md)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-2xs) var(--space-lg)' } } },
        },
    },    keyframes: {
        'zero-brutalist-badge-pulse': 'from { box-shadow: 0 0 0 0 color-mix(in oklch, var(--badge-dot) 45%, transparent); } to { box-shadow: 0 0 0 0.5em transparent; }',
    },
};

/** A rule, at slab weight — this identity has no hairlines. */
export const divider: RecipeInput = {
    component: 'divider',
    tokens: { '--divider-ink': 'var(--color-base-content)', '--divider-thickness': 'calc(var(--border) * 2)' },
    parts: {
        root: {
            // The rule is two flex segments (#298), drawn as borders: with no
            // label they meet and read as one line, and a label sits between
            // them. Borders rather than a background, so forced colours keep
            // the line instead of revaluing it to Canvas.
            base: {
                display: 'flex',
                alignItems: 'center',
                border: 'none',
                alignSelf: 'stretch',
            },
            selectors: {
                '&::before': { content: '""', flex: '1 1 0', minInlineSize: '0' },
                '&::after': { content: '""', flex: '1 1 0', minInlineSize: '0' },
                '&[data-orientation="horizontal"]': { inlineSize: '100%' },
                '&[data-orientation="horizontal"]::before': { borderBlockStart: 'var(--divider-thickness) solid var(--divider-ink)' },
                '&[data-orientation="horizontal"]::after': { borderBlockStart: 'var(--divider-thickness) solid var(--divider-ink)' },
                '&[data-orientation="vertical"]': { flexDirection: 'column', minBlockSize: '1em' },
                '&[data-orientation="vertical"]::before': { borderInlineStart: 'var(--divider-thickness) solid var(--divider-ink)' },
                '&[data-orientation="vertical"]::after': { borderInlineStart: 'var(--divider-thickness) solid var(--divider-ink)' },
                // A placed label sits flush at its edge: the segment on
                // that side goes, and the other one takes the whole run.
                '&:has(> [data-scope="divider"][data-part="label"][data-placement="start"])::before': { display: 'none' },
                '&:has(> [data-scope="divider"][data-part="label"][data-placement="end"])::after': { display: 'none' },
            },
        },
        label: {
            base: {
                // Stencilled, like every other label here: mono caps.
                ...label,
                flex: 'none',
                paddingInline: 'var(--space-sm)',
                fontSize: 'var(--text-xs)',
                whiteSpace: 'nowrap',
                color: 'var(--color-base-content)',
            },
            selectors: {
                '[data-scope="divider"][data-part="root"][data-orientation="vertical"] > &': {
                    paddingInline: '0',
                    paddingBlock: 'var(--space-xs)',
                },
                // Flush means flush: no inset on the side the rule gave up.
                '&[data-placement="start"]': { paddingInlineStart: '0' },
                '&[data-placement="end"]': { paddingInlineEnd: '0' },
                '[data-scope="divider"][data-part="root"][data-orientation="vertical"] > &[data-placement="start"]': { paddingBlockStart: '0' },
                '[data-scope="divider"][data-part="root"][data-orientation="vertical"] > &[data-placement="end"]': { paddingBlockEnd: '0' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--divider-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--divider-thickness': 'var(--border)' } } },
            sm: { root: { base: { '--divider-thickness': 'calc(var(--border) * 2)' } } },
            md: {},
            lg: { root: { base: { '--divider-thickness': 'calc(var(--border) * 3)' } } },
            xl: { root: { base: { '--divider-thickness': 'calc(var(--border) * 4)' } } },
        },
    },
};

// ── Loading (#314) ────────────────────────────────────────────────────────
/**
 * Skeleton — see zero-basic's for the shared reasoning: children stay in the
 * DOM, `loading` blanks them with `color: transparent`, the loop STOPS under
 * reduced motion rather than speeding up, and the static fallback is a flat
 * fill that still reads as "not content yet".
 */
export const skeleton: RecipeInput = {
    component: 'skeleton',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--skeleton-fill': 'The placeholder fill.',
        },
    },
    tokens: { '--skeleton-fill': 'var(--color-base-200)' },
    parts: {
        root: {
            base: { borderRadius: 'var(--radius-box)' },
            states: {
                loading: {
                    color: 'transparent',
                    background: 'var(--skeleton-fill)',
                    animation: 'zero-brutalist-skeleton 1.6s ease-in-out infinite',
                    userSelect: 'none',
                    pointerEvents: 'none',
                    border: 'var(--border) solid var(--color-base-content)',
                    borderRadius: '0',
                },
                loaded: {},
            },
            at: { 'reduced-motion': { states: { loading: { animation: 'none' } } } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--skeleton-fill': `color-mix(in oklab, var(--color-${c}) 20%, var(--color-base-300))`,
        } } }])),
        size: {
            xs: { root: { base: { borderRadius: '0' } } },
            sm: { root: { base: { borderRadius: '0' } } },
            md: {},
            lg: { root: { base: { borderRadius: '0' } } },
            xl: { root: { base: { borderRadius: '0' } } },
        },
    },
    keyframes: { 'zero-brutalist-skeleton': 'from, to { opacity: 1; } 50% { opacity: 0.6; }' },
};

/**
 * Spinner — a ring with one segment in the ink, turning. Borders rather than a
 * gradient so it survives `forced-colors`, which drops a `background-image`
 * and keeps a border. Under reduced motion it STOPS; the inked segment is what
 * carries the meaning standing still, where a uniform ring would read as an
 * empty circle.
 */
export const spinner: RecipeInput = {
    component: 'spinner',
    tokens: {
        '--spinner-size': 'calc(var(--size-field) * 6)',
        '--spinner-ink': 'var(--color-primary)',
        '--spinner-track': 'var(--color-base-content)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-block',
                inlineSize: 'var(--spinner-size)',
                blockSize: 'var(--spinner-size)',
                boxSizing: 'border-box',
                // Square, and it turns in STEPS — this identity has no circles
                // and no easing, so the spinner ticks like a mechanism rather
                // than gliding.
                borderRadius: '0',
                border: 'calc(var(--border) * 2) solid var(--spinner-track)',
                borderBlockStartColor: 'var(--spinner-ink)',
                animation: 'zero-brutalist-spin 0.8s steps(8, end) infinite',
            },
            at: { 'reduced-motion': { base: { animation: 'none' } } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--spinner-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 4)' } } },
            sm: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 5)' } } },
            md: {},
            lg: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 8)' } } },
            xl: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 10)' } } },
        },
    },
    keyframes: { 'zero-brutalist-spin': 'to { transform: rotate(360deg); }' },
};

// ── The content-tier sweep (#334) ─────────────────────────────────────────
/**
 * Kbd — the keycap as a stamped block: the full 2px frame and a hard offset
 * shadow, so the key looks like the movable type this identity is set in.
 */
export const kbd: RecipeInput = {
    component: 'kbd',
    tokens: { '--kbd-fill': 'var(--color-base-100)', '--kbd-ink': 'var(--color-base-content)' },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: '1.75em',
                padding: '0 var(--space-sm)',
                background: 'var(--kbd-fill)',
                color: 'var(--kbd-ink)',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                borderRadius: '0',
                boxShadow: 'var(--shadow-xs)',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-bold)',
                lineHeight: 'var(--leading-normal)',
                whiteSpace: 'nowrap',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--kbd-fill': `var(--color-${c})`,
            '--kbd-ink': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-xs)', minInlineSize: '1.5em' } } },
            sm: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-xs)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)', padding: '0 var(--space-md)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-2xs) var(--space-lg)' } } },
        },
    },
};

/**
 * Status — a square, because nothing in this identity is round. The frame is
 * always `base-content` (the `inked` grammar) and colour fills the inside,
 * which keeps the mark ≥3:1 on paper whatever role it wears — and keeps a
 * visible box under `forced-colors`, where the fill drops and the frame
 * stays.
 */
export const status: RecipeInput = {
    component: 'status',
    tokens: {
        '--status-fill': 'var(--color-base-content)',
        '--status-size': 'calc(var(--size-selector) * 2.5)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-block',
                inlineSize: 'var(--status-size)',
                blockSize: 'var(--status-size)',
                boxSizing: 'border-box',
                verticalAlign: 'middle',
                background: 'var(--status-fill)',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                borderRadius: '0',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--status-fill': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--status-size': 'calc(var(--size-selector) * 1.5)' } } },
            sm: { root: { base: { '--status-size': 'calc(var(--size-selector) * 2)' } } },
            md: {},
            lg: { root: { base: { '--status-size': 'calc(var(--size-selector) * 3)' } } },
            xl: { root: { base: { '--status-size': 'calc(var(--size-selector) * 3.5)' } } },
        },
    },
};

/**
 * Indicator — pure position; the item's content brings its own paint.
 * Colour accents bare-text items, size moves their type scale.
 */
export const indicator: RecipeInput = {
    component: 'indicator',
    parts: {
        root: {
            base: {
                position: 'relative',
                display: 'inline-flex',
                verticalAlign: 'middle',
                maxWidth: 'max-content',
            },
        },
        item: {
            base: {
                position: 'absolute',
                zIndex: '1',
                whiteSpace: 'nowrap',
            },
            selectors: {
                // Logical insets place the slot; `translate` centres the item
                // on it. A transform has no logical spelling, so the inline
                // half is flipped by hand under RTL below — the exact blind
                // spot the physical-direction lint cannot see (e2e/rtl.spec).
                '&[data-placement="top-start"]': { insetBlockStart: '0', insetInlineStart: '0', translate: '-50% -50%' },
                '&[data-placement="top"]': { insetBlockStart: '0', insetInlineStart: '50%', translate: '-50% -50%' },
                '&[data-placement="top-end"]': { insetBlockStart: '0', insetInlineEnd: '0', translate: '50% -50%' },
                '&[data-placement="start"]': { insetBlockStart: '50%', insetInlineStart: '0', translate: '-50% -50%' },
                '&[data-placement="end"]': { insetBlockStart: '50%', insetInlineEnd: '0', translate: '50% -50%' },
                '&[data-placement="bottom-start"]': { insetBlockEnd: '0', insetInlineStart: '0', translate: '-50% 50%' },
                '&[data-placement="bottom"]': { insetBlockEnd: '0', insetInlineStart: '50%', translate: '-50% 50%' },
                '&[data-placement="bottom-end"]': { insetBlockEnd: '0', insetInlineEnd: '0', translate: '50% 50%' },
                [`&[data-placement="top-start"]${rtl}`]: { translate: '50% -50%' },
                [`&[data-placement="top"]${rtl}`]: { translate: '50% -50%' },
                [`&[data-placement="top-end"]${rtl}`]: { translate: '-50% -50%' },
                [`&[data-placement="start"]${rtl}`]: { translate: '50% -50%' },
                [`&[data-placement="end"]${rtl}`]: { translate: '-50% -50%' },
                [`&[data-placement="bottom-start"]${rtl}`]: { translate: '50% 50%' },
                [`&[data-placement="bottom"]${rtl}`]: { translate: '50% 50%' },
                [`&[data-placement="bottom-end"]${rtl}`]: { translate: '-50% 50%' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { item: { base: {
            color: `var(--color-${c})`,
        } } }])),
        size: {
            xs: { item: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { item: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { item: { base: { fontSize: 'var(--text-md)' } } },
            xl: { item: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

/** Stats — a slab: the full frame, slab joins, the value at shout scale. */
export const stats: RecipeInput = {
    component: 'stats',
    tokens: { '--stats-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            // The row's own scroll box (#43): a value never wraps or shrinks
            // (`nowrap` below), so a row too wide for its container scrolls
            // inside the root — daisyUI's own `.stats` behaviour, and Table's
            // and Pagination's answer — instead of pushing the page sideways.
            // Items keep their flex automatic minimum — their min-content
            // width — so the overflow lands here rather than in the next
            // item. No ring room: a stat is not focusable, and anything a
            // consumer puts in one sits inside the item's own padding.
            base: {
                display: 'flex',
                overflowX: 'auto',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-sm)',
            },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column' },
            },
        },
        item: {
            base: {
                display: 'grid',
                gridTemplateColumns: '1fr auto',
                columnGap: 'var(--space-md)',
                alignContent: 'center',
                flex: '1 1 0%',
                padding: 'var(--space-lg) var(--space-xl)',
            },
            selectors: {
                '&[data-orientation="horizontal"] + &': {
                    borderInlineStart: 'calc(var(--border) * 2) solid var(--color-base-content)',
                },
                '&[data-orientation="vertical"] + &': {
                    borderBlockStart: 'calc(var(--border) * 2) solid var(--color-base-content)',
                },
            },
        },
        title: {
            base: {
                gridColumn: '1',
                ...label,
                fontSize: 'var(--text-xs)',
            },
        },
        value: {
            base: {
                gridColumn: '1',
                // A figure is read whole: `$12 930` never breaks at its space.
                whiteSpace: 'nowrap',
                fontSize: 'var(--text-3xl)',
                fontWeight: 'var(--weight-bold)',
                fontVariantNumeric: 'tabular-nums',
                color: 'var(--stats-accent)',
            },
        },
        desc: {
            base: {
                gridColumn: '1',
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklch, var(--color-base-content) 70%, transparent)',
            },
        },
        figure: {
            base: {
                gridColumn: '2',
                gridRow: '1 / span 3',
                alignSelf: 'center',
            },
        },
    },
    variants: {
        // Keyed on the ITEM, not the root (#161): the item re-carries
        // `color`, so a stat's own value outranks the row's, and the value
        // inside it inherits whichever won. A root colour still reaches
        // every item through the carrier's donut.
        //
        // The value is TEXT on the page, so the raw role is not always a
        // readable ink: the yellow `accent`/`warning` measure 1.71:1 on light
        // paper (found by the text matrix once the item re-carried the axis,
        // #161). The rating's answer: 70/30 toward the PAGE ink, which flips
        // with the scheme, deepens a role on paper and lightens it on ink.
        color: Object.fromEntries(ROLES.map((c) => [c, { item: { base: {
            '--stats-accent': `color-mix(in oklab, var(--color-${c}) 70%, var(--color-base-content))`,
        } } }])),
        size: {
            xs: { value: { base: { fontSize: 'var(--text-lg)' } } },
            sm: { value: { base: { fontSize: 'var(--text-xl)' } } },
            md: {},
            lg: { value: { base: { fontSize: 'var(--text-3xl)' } } },
            xl: { value: { base: { fontSize: 'var(--text-3xl)' } } },
        },
    },
};

/**
 * A timeline none of whose content sits on the start side: the root carries
 * no start-placed content among its own items. Child combinators all the way
 * down, so a timeline nested inside another's content answers only for
 * itself.
 */
const TIMELINE_NO_START = '[data-scope="timeline"][data-part="root"]'
    + ':not(:has(> [data-scope="timeline"][data-part="item"] > [data-scope="timeline"][data-part="content"][data-placement="start"])) > &';

/** Timeline — square markers on a slab axis; the content is a stamped box. */
export const timeline: RecipeInput = {
    component: 'timeline',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--timeline-accent': 'The marker and connector accent.',
            '--timeline-marker-size': 'The marker diameter.',
        },
    },
    tokens: { '--timeline-accent': 'var(--color-base-content)', '--timeline-marker-size': 'calc(var(--size-selector) * 3)' },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                listStyle: 'none',
                margin: '0',
                padding: '0',
            },
            selectors: {
                // A horizontal timeline is a row of steps whose width follows
                // the step count, not the container: at phone width it scrolls
                // inside its own box, the answer Table and Pagination give
                // (#45), rather than widening the page.
                '&[data-orientation="horizontal"]': { flexDirection: 'row', overflowX: 'auto' },
            },
        },
        /**
         * One item is a 3×2 grid around the axis. Vertical: columns are
         * [start-content | axis | end-content], the connector drops below the
         * marker. Horizontal: transposed. Grid tracks follow the inline
         * direction, so the whole layout mirrors under RTL with no
         * corrections.
         */
        item: {
            base: {
                display: 'grid',
                position: 'relative',
            },
            selectors: {
                '&[data-orientation="vertical"]': {
                    gridTemplateColumns: '1fr auto 1fr',
                    gridTemplateRows: 'auto 1fr',
                },
                '&[data-orientation="horizontal"]': {
                    gridTemplateRows: '1fr auto 1fr',
                    gridTemplateColumns: 'auto 1fr',
                    flex: '1 1 0%',
                },
                // No content on the start side anywhere in this timeline →
                // the start track collapses instead of holding half the item
                // empty (#57). Automatic, so there is no prop to forget.
                [`${TIMELINE_NO_START}[data-orientation="vertical"]`]: { gridTemplateColumns: '0 auto 1fr' },
                [`${TIMELINE_NO_START}[data-orientation="horizontal"]`]: { gridTemplateRows: '0 auto 1fr' },
            },
        },
        marker: {
            base: {
                inlineSize: 'var(--timeline-marker-size)',
                blockSize: 'var(--timeline-marker-size)',
                boxSizing: 'border-box',
                borderRadius: '0',
                background: 'var(--timeline-accent)',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0',
            },
            selectors: {
                // The axis cell, both orientations. `place-self` centres the
                // dot on the line in the cross axis.
                '[data-scope="timeline"][data-part="item"][data-orientation="vertical"] > &': {
                    gridColumn: '2',
                    gridRow: '1',
                    placeSelf: 'center',
                },
                '[data-scope="timeline"][data-part="item"][data-orientation="horizontal"] > &': {
                    gridRow: '2',
                    gridColumn: '1',
                    placeSelf: 'center',
                },
            },
        },
        connector: {
            base: {
                background: 'var(--color-base-content)',
            },
            selectors: {
                '&[data-orientation="vertical"]': {
                    gridColumn: '2',
                    gridRow: '2',
                    justifySelf: 'center',
                    inlineSize: 'var(--border)',
                    minBlockSize: 'var(--space-lg)',
                    blockSize: '100%',
                },
                '&[data-orientation="horizontal"]': {
                    gridRow: '2',
                    gridColumn: '2',
                    alignSelf: 'center',
                    blockSize: 'var(--border)',
                    minInlineSize: 'var(--space-lg)',
                    inlineSize: '100%',
                },
            },
        },
        content: {
            base: {
                margin: 'var(--space-2xs) var(--space-md)',
                padding: 'var(--space-xs) var(--space-md)',
                fontSize: 'var(--text-sm)',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
            },
            selectors: {
                // side × axis, composed on the one element that carries both.
                '&[data-orientation="vertical"][data-placement="start"]': {
                    gridColumn: '1',
                    gridRow: '1',
                    justifySelf: 'end',
                    textAlign: 'end',
                },
                '&[data-orientation="vertical"][data-placement="end"]': {
                    gridColumn: '3',
                    gridRow: '1',
                    justifySelf: 'start',
                },
                '&[data-orientation="horizontal"][data-placement="start"]': {
                    gridRow: '1',
                    gridColumn: '1',
                    alignSelf: 'end',
                },
                '&[data-orientation="horizontal"][data-placement="end"]': {
                    gridRow: '3',
                    gridColumn: '1',
                    alignSelf: 'start',
                },
            },
        },
        // Title and description (#302): the event as a mono uppercase label,
        // the detail in plain mono under it — full ink both, the hierarchy
        // is type, never a fade.
        title: { base: { display: 'block', margin: '0', ...label, lineHeight: 'var(--leading-tight)' } },
        description: { base: { display: 'block', margin: '0', marginBlockStart: 'var(--space-2xs)', fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)' } },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { marker: { base: {
            '--timeline-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 2)' } }, content: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 2.5)' } }, content: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 3.5)' } }, content: { base: { fontSize: 'var(--text-md)' } } },
            xl: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 4)' } }, content: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
};

/** Chat — stamped speech blocks: full frame, no rounding anywhere. */
export const chat: RecipeInput = {
    component: 'chat',
    tokens: { '--chat-fill': 'var(--color-base-100)', '--chat-ink': 'var(--color-base-content)' },
    parts: {
        /**
         * The row is a two-column grid: the avatar column hugs one side, the
         * text column takes the rest. Which side is which is the row's
         * `data-placement` — logical, so the whole transcript mirrors under
         * RTL with no per-part rules. Header, bubble and footer each force
         * their own row by claiming the same column, so absent parts simply
         * yield their row.
         */
        root: {
            base: {
                display: 'grid',
                columnGap: 'var(--space-sm)',
                rowGap: 'var(--space-2xs)',
                paddingBlock: 'var(--space-2xs)',
            },
            selectors: {
                '&[data-placement="start"]': {
                    gridTemplateColumns: 'auto minmax(0, 1fr)',
                    justifyItems: 'start',
                },
                '&[data-placement="end"]': {
                    gridTemplateColumns: 'minmax(0, 1fr) auto',
                    justifyItems: 'end',
                },
            },
        },
        avatar: {
            base: {
                gridRow: '1 / span 3',
                alignSelf: 'end',
                display: 'flex',
                alignItems: 'center',
            },
            selectors: {
                '[data-scope="chat"][data-part="root"][data-placement="start"] > &': { gridColumn: '1' },
                '[data-scope="chat"][data-part="root"][data-placement="end"] > &': { gridColumn: '2' },
            },
        },
        header: {
            base: {
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklch, var(--color-base-content) 70%, transparent)',
            },
            selectors: {
                '[data-scope="chat"][data-part="root"][data-placement="start"] > &': { gridColumn: '2' },
                '[data-scope="chat"][data-part="root"][data-placement="end"] > &': { gridColumn: '1' },
            },
        },
        bubble: {
            base: {
                maxInlineSize: '90%',
                padding: 'var(--space-xs) var(--space-md)',
                fontSize: 'var(--text-sm)',
                background: 'var(--chat-fill)',
                color: 'var(--chat-ink)',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                borderRadius: '0',
            },
            selectors: {
                '[data-scope="chat"][data-part="root"][data-placement="start"] > &': {
                    gridColumn: '2',
                },
                '[data-scope="chat"][data-part="root"][data-placement="end"] > &': {
                    gridColumn: '1',
                },
            },
        },
        footer: {
            base: {
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklch, var(--color-base-content) 70%, transparent)',
            },
            selectors: {
                '[data-scope="chat"][data-part="root"][data-placement="start"] > &': { gridColumn: '2' },
                '[data-scope="chat"][data-part="root"][data-placement="end"] > &': { gridColumn: '1' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { bubble: { base: {
            '--chat-fill': `var(--color-${c})`,
            '--chat-ink': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { bubble: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-2xs) var(--space-sm)' } } },
            sm: { bubble: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-md)' } } },
            md: {},
            lg: { bubble: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-md) var(--space-lg)' } } },
            xl: { bubble: { base: { fontSize: 'var(--text-lg)', padding: 'var(--space-md) var(--space-xl)' } } },
        },
    },
};

/**
 * ChatLog — an inked slab that scrolls, rows stacked at its foot. The jump
 * trigger is a stamped button in the role's pair: the heavy border, the
 * hard offset shadow, the shove into it on hover and the full sink on
 * press — floated over the rows by `position: sticky` at the slab's foot.
 * Its negative block margin gives back the line it would take, so
 * appearing moves no row.
 */
export const chatLog: RecipeInput = {
    component: 'chat-log',
    tokens: {
        '--chat-log-fill': 'var(--color-primary)',
        '--chat-log-on-fill': 'var(--color-primary-content)',
        '--chat-log-jump-size': 'calc(var(--size-field) * 9)',
    },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                overflowY: 'auto',
                overscrollBehaviorY: 'contain',
                ...inked,
                padding: 'var(--space-sm) var(--space-md)',
            },
            // Drawn inside the box (negative offset): an outward ring would
            // be clipped by whatever scrolls around the transcript.
            states: { 'focus-visible': { outline: 'var(--border) solid var(--color-primary)', outlineOffset: 'calc(var(--border) * -3)' } },
        },
        content: {
            base: {
                // `auto` gathers a short transcript at the foot; a long one
                // overflows and the margin resolves to nothing.
                marginBlockStart: 'auto',
                flex: 'none',
                display: 'grid',
                rowGap: 'var(--space-sm)',
            },
        },
        'jump-trigger': {
            base: {
                position: 'sticky',
                insetBlockEnd: 'var(--space-md)',
                alignSelf: 'center',
                flex: 'none',
                marginBlockStart: 'calc(var(--chat-log-jump-size) * -1)',
                blockSize: 'var(--chat-log-jump-size)',
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                paddingInline: 'var(--space-md)',
                ...inked,
                background: 'var(--chat-log-fill)',
                color: 'var(--chat-log-on-fill)',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
                boxShadow: 'var(--shadow-sm)',
                cursor: 'pointer',
                transition: motion('box-shadow, transform'),
            },
            states: {
                open: {},
                closed: {},
                hover: shift('1px'),
                ...focusRing,
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { boxShadow: 'none', transform: 'translate(3px, 3px)' } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { 'jump-trigger': { base: {
            '--chat-log-fill': `var(--color-${c})`,
            '--chat-log-on-fill': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { content: { base: { rowGap: 'var(--space-2xs)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 7)' } } },
            sm: { content: { base: { rowGap: 'var(--space-xs)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 8)' } } },
            md: {},
            lg: { content: { base: { rowGap: 'var(--space-md)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 11)', fontSize: 'var(--text-sm)' } } },
            xl: { content: { base: { rowGap: 'var(--space-lg)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 12)', fontSize: 'var(--text-sm)' } } },
        },
    },
};

/** Radial — the gauge: thick arc, slab channel. */
export const radialProgress: RecipeInput = {
    component: 'radial-progress',
    tokens: {
        '--radial-size': 'calc(var(--size-selector) * 16)',
        '--radial-thickness': 'calc(var(--size-selector) * 1.5)',
        '--radial-ink': 'var(--color-base-content)',
        '--radial-track': 'var(--color-base-200)',
    },
    parts: {
        root: {
            base: {
                position: 'relative',
                display: 'inline-grid',
                placeItems: 'center',
                inlineSize: 'var(--radial-size)',
                blockSize: 'var(--radial-size)',
                borderRadius: '50%',
            },
            states: {
                loading: {},
                // Complete is semantic, not an accent: it goes success
                // whatever the colour variant — linear progress's rule.
                complete: { '--radial-ink': 'var(--color-success)' },
                indeterminate: {},
            },
            selectors: {
                // The channel: a full annulus in the track colour.
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    inset: '0',
                    borderRadius: '50%',
                    background: 'var(--radial-track)',
                    mask: 'radial-gradient(closest-side, transparent calc(100% - var(--radial-thickness)), #000 calc(100% - var(--radial-thickness) + 0.5px))',
                },
                /**
                 * The arc: a background-COLOUR ink under annulus ∩ sweep
                 * masks, not a conic-gradient image — the contrast audit's
                 * indicator matrix reads colour layers and deliberately not
                 * box-painting gradients, so this is what keeps the ring
                 * measurable. The sweep angle is the runtime's
                 * `--progress-percent`; the fallback is indeterminate's
                 * resting arc.
                 */
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: '0',
                    borderRadius: '50%',
                    background: 'var(--radial-ink)',
                    mask: 'radial-gradient(closest-side, transparent calc(100% - var(--radial-thickness)), #000 calc(100% - var(--radial-thickness) + 0.5px)), conic-gradient(#000 var(--progress-percent, 30%), transparent 0)',
                    maskComposite: 'intersect',
                },
                '&[data-state="indeterminate"]::after': {
                    // A loop: literal duration, so reduced motion STOPS it
                    // rather than collapsing it to a strobe.
                    animation: 'zero-brutalist-radial-spin 1.2s linear infinite',
                },
            },
            at: {
                'reduced-motion': {
                    selectors: {
                        // The resting 30% arc still reads as "in progress".
                        '&[data-state="indeterminate"]::after': { animation: 'none' },
                    },
                },
                // Backgrounds (and masks) drop under forced colors and in
                // print; a plain ring keeps the shape of the thing.
                'forced-colors': {
                    base: { border: 'calc(var(--border) * 2) solid CanvasText' },
                },
                print: {
                    base: { border: 'calc(var(--border) * 2) solid var(--radial-ink)' },
                },
            },
        },
        label: {
            base: {
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklch, var(--color-base-content) 70%, transparent)',
            },
        },
        'value-text': {
            base: {
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-bold)',
                fontVariantNumeric: 'tabular-nums',
                color: 'var(--color-base-content)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--radial-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 10)', '--radial-thickness': 'calc(var(--size-selector) * 1.5)' } } },
            sm: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 13)', '--radial-thickness': 'calc(var(--size-selector) * 2)' } } },
            md: {},
            lg: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 20)', '--radial-thickness': 'calc(var(--size-selector) * 2.5)' } } },
            xl: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 24)', '--radial-thickness': 'calc(var(--size-selector) * 3)' } } },
        },
    },
    keyframes: { 'zero-brutalist-radial-spin': 'to { transform: rotate(360deg); }' },
};

/**
 * Join — inner corners squared, seams folded to one slab stroke; the joined
 * controls keep their own chrome. Colour/size wire as on indicator: the
 * wrapper has no paint of its own.
 */
export const join: RecipeInput = {
    component: 'join',
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
            },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column' },
            },
        },
        /**
         * The collapse itself: inner corners squared, one shared seam. All
         * logical (border-*-radius longhands, margin-inline/block), so the
         * group mirrors under RTL untouched. `:focus-within` and
         * `:focus-visible` raise the segment so a ring is not clipped by the
         * seam overlap.
         */
        item: {
            base: {
                position: 'relative',
            },
            selectors: {
                // Each corner rule lands on the item AND its direct child:
                // asChild puts the item attributes on the control itself, but
                // in wrapper mode the control is the child, and a wrapper
                // cannot collapse a radius it does not carry.
                '&[data-orientation="horizontal"]:not(:first-child), &[data-orientation="horizontal"]:not(:first-child) > *': {
                    borderStartStartRadius: '0',
                    borderEndStartRadius: '0',
                },
                '&[data-orientation="horizontal"]:not(:first-child)': {
                    marginInlineStart: 'calc(calc(var(--border) * 2) * -1)',
                },
                '&[data-orientation="horizontal"]:not(:last-child), &[data-orientation="horizontal"]:not(:last-child) > *': {
                    borderStartEndRadius: '0',
                    borderEndEndRadius: '0',
                },
                '&[data-orientation="vertical"]:not(:first-child), &[data-orientation="vertical"]:not(:first-child) > *': {
                    borderStartStartRadius: '0',
                    borderStartEndRadius: '0',
                },
                '&[data-orientation="vertical"]:not(:first-child)': {
                    marginBlockStart: 'calc(calc(var(--border) * 2) * -1)',
                },
                '&[data-orientation="vertical"]:not(:last-child), &[data-orientation="vertical"]:not(:last-child) > *': {
                    borderEndStartRadius: '0',
                    borderEndEndRadius: '0',
                },
                '&:focus-within': { zIndex: '1' },
                '&:focus-visible': { zIndex: '1' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { item: { base: {
            color: `var(--color-${c})`,
        } } }])),
        size: {
            xs: { item: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { item: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { item: { base: { fontSize: 'var(--text-md)' } } },
            xl: { item: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

/**
 * Navbar — a slab of paper with the double-weight rule under it, the way
 * every brutalist masthead is a heavy line over the content. Colour refills
 * the bar with the role pair; the rule stays ink because the rule is the
 * brand.
 */
export const navbar: RecipeInput = {
    component: 'navbar',
    parts: {
        root: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                paddingBlock: 'var(--space-sm)',
                paddingInline: 'var(--space-lg)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                borderBlockEnd: 'calc(var(--border) * 2) solid var(--color-base-content)',
                fontWeight: 'var(--weight-bold)',
                textTransform: 'uppercase',
                letterSpacing: 'var(--tracking-wide)',
            },
        },
        start: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                flex: '1 1 0%',
                justifyContent: 'flex-start',
            },
        },
        center: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                justifyContent: 'center',
            },
        },
        end: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                flex: '1 1 0%',
                justifyContent: 'flex-end',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            background: `var(--color-${c})`,
            color: `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { paddingBlock: 'var(--space-2xs)', fontSize: 'var(--text-sm)' } } },
            sm: { root: { base: { paddingBlock: 'var(--space-xs)', fontSize: 'var(--text-sm)' } } },
            md: {},
            lg: { root: { base: { paddingBlock: 'var(--space-md)' } } },
            xl: { root: { base: { paddingBlock: 'var(--space-lg)', fontSize: 'var(--text-lg)' } } },
        },
    },
};

/**
 * NavList (zero#132) — a column of hard rows: monospace labels, the current
 * page inverted to the accent as a solid block, and the hover a base-200
 * strip. Headings are the label face in uppercase.
 */
export const navList: RecipeInput = {
    component: 'nav-list',
    hooks: {
        properties: {
            '--nav-accent': 'The current row\'s fill.',
            '--nav-on-accent': 'The ink on --nav-accent.',
            '--nav-ink': 'The resting link ink.',
        },
    },
    tokens: {
        '--nav-accent': 'var(--color-base-content)',
        '--nav-on-accent': 'var(--color-base-100)',
        '--nav-ink': 'var(--color-base-content)',
    },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-lg)',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                color: 'var(--color-base-content)',
            },
        },
        group: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
        },
        heading: {
            base: { ...label, padding: '0 var(--space-md)', fontSize: 'var(--text-xs)' },
        },
        list: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2xs)',
                listStyle: 'none',
                margin: '0',
                padding: '0',
            },
        },
        item: { base: { display: 'block' } },
        link: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                textDecoration: 'none',
                // Without an href the link is a <button> (#451): drop its chrome.
                appearance: 'none',
                background: 'none',
                border: '0',
                font: 'inherit',
                textAlign: 'start',
                inlineSize: '100%',
                boxSizing: 'border-box',
                cursor: 'pointer',
                color: 'var(--nav-ink)',
                padding: 'var(--space-xs) var(--space-md)',
                borderRadius: '0',
                lineHeight: 'var(--leading-tight)',
                transition: motion('background, color, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                active: { background: 'var(--nav-accent)', color: 'var(--nav-on-accent)', fontWeight: 'var(--weight-bold)' },
                inactive: {},
                ...focusRing,
            },
        },
        icon: {
            base: {
                display: 'inline-flex',
                inlineSize: '1.25em',
                justifyContent: 'center',
                flex: 'none',
                lineHeight: 'var(--leading-none)',
            },
        },
        meta: {
            base: {
                marginInlineStart: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                fontVariantNumeric: 'tabular-nums',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--nav-accent': `var(--color-${c})`,
            '--nav-on-accent': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { link: { base: { padding: 'var(--space-2xs) var(--space-sm)' } } },
            sm: { link: { base: { padding: 'var(--space-2xs) var(--space-md)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)' } }, link: { base: { padding: 'var(--space-sm) var(--space-lg)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)' } }, link: { base: { padding: 'var(--space-md) var(--space-lg)' } } },
        },
    },
};

/**
 * Breadcrumbs — uppercase mono-weight wayfinding: every crumb underlined
 * the honest way (it IS a link), the current page a solid ink block with
 * no underline. Colour refills the current-page block with the role pair.
 */
export const breadcrumbs: RecipeInput = {
    component: 'breadcrumbs',
    tokens: {
        '--bc-accent': 'var(--color-base-content)',
        '--bc-accent-content': 'var(--color-base-100)',
    },
    parts: {
        root: {
            base: {
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
                fontWeight: 'var(--weight-bold)',
                textTransform: 'uppercase',
                letterSpacing: 'var(--tracking-wide)',
            },
        },
        list: {
            base: {
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                listStyle: 'none',
                margin: '0',
                padding: '0',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
            },
            // `closed` is presence: the runtime hides the part (#295).
            states: { open: {}, closed: {} },
        },
        link: {
            base: {
                color: 'var(--color-base-content)',
                textDecoration: 'underline',
                textDecorationThickness: 'calc(var(--border) * 2)',
                textUnderlineOffset: '0.2em',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                active: {
                    background: 'var(--bc-accent)',
                    color: 'var(--bc-accent-content)',
                    textDecoration: 'none',
                    padding: '0 var(--space-2xs)',
                },
                inactive: {},
                'focus-visible': {
                    outline: 'calc(var(--border) * 2) solid var(--color-base-content)',
                    outlineOffset: '2px',
                },
            },
        },
        separator: {
            base: {
                color: 'var(--color-base-content)',
                userSelect: 'none',
            },
        },
        ellipsis: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
            },
            // `closed` is presence: the runtime hides the part (#295).
            states: { open: {}, closed: {} },
        },
        'ellipsis-trigger': {
            base: {
                appearance: 'none',
                background: 'transparent',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                borderRadius: '0',
                padding: '0 var(--space-2xs)',
                margin: '0',
                font: 'inherit',
                lineHeight: 'inherit',
                letterSpacing: 'inherit',
                color: 'var(--color-base-content)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                pressed: {
                    background: 'var(--color-base-content)',
                    color: 'var(--color-base-100)',
                },
                'focus-visible': {
                    outline: 'calc(var(--border) * 2) solid var(--color-base-content)',
                    outlineOffset: '2px',
                },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--bc-accent': `var(--color-${c})`,
            '--bc-accent-content': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

/**
 * The four pagination triggers — prev/next and, with `withEdges`, the
 * first/last jumps (#294) — are one cell: the same box, the same
 * glyph-sized type, and the same flip under the rtl guard, since every
 * glyph (`‹ › « »`) is physical ink pointing at a reading edge.
 */
const pageTrigger: PartStyles = {
    base: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        minInlineSize: 'var(--pg-size)',
        blockSize: 'var(--pg-size)',
        background: 'var(--color-base-100)',
        color: 'var(--color-base-content)',
        border: 'calc(var(--border) * 2) solid var(--color-base-content)',
        borderRadius: '0',
        boxShadow: 'var(--shadow-sm)',
        fontSize: 'calc(var(--pg-font) * 1.2)',
        lineHeight: 'var(--leading-none)',
        appearance: 'none',
        // Link mode renders an <a> (#294): no UA underline.
        textDecoration: 'none',
        cursor: 'pointer',
    },
    states: {
        hover: { background: 'var(--color-base-200)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        '&[data-pressed]:not([data-disabled])': { boxShadow: 'none', transform: 'translate(3px, 3px)' },
        [`&${rtl}`]: { scale: '-1 1' },
    },
};

/**
 * Pagination — stamped tiles: double-weight ink borders, the hard shadow,
 * the current page refilled with the accent pair (ink by default). Pressed
 * collapses the shadow and sinks the tile, the house gesture. Glyphs flip
 * under the rtl guard.
 */
export const pagination: RecipeInput = {
    component: 'pagination',
    tokens: {
        '--pg-accent': 'var(--color-base-content)',
        '--pg-accent-content': 'var(--color-base-100)',
        '--pg-size': 'calc(var(--size-field) * 10)',
        '--pg-font': 'var(--text-sm)',
        // How far the focus ring reaches outside a control: the root's
        // scroll box pads by it so the ring is never clipped (#44).
        '--pg-ring-room': 'calc(var(--border) + 3px)',
    },
    parts: {
        root: {
            // The row's own scroll box (#44): the window is constant-width by
            // design, so a narrow container scrolls it rather than clipping
            // it — Table's answer. The padding is room for the focus ring's
            // border-weight outline + 3px offset (which also covers the 3px
            // hard shadow and the pressed sink), which the scroll box would
            // otherwise clip at the row's edges; the matching scroll padding
            // keeps it clear when focus scrolls a page into view.
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                overflowX: 'auto',
                padding: 'var(--pg-ring-room)',
                scrollPaddingInline: 'var(--pg-ring-room)',
            },
        },
        item: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: 'var(--pg-size)',
                blockSize: 'var(--pg-size)',
                paddingInline: 'var(--space-2xs)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                borderRadius: '0',
                boxShadow: 'var(--shadow-sm)',
                fontSize: 'var(--pg-font)',
                fontWeight: 'var(--weight-bold)',
                fontVariantNumeric: 'tabular-nums',
                appearance: 'none',
                textDecoration: 'none',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                active: {
                    background: 'var(--pg-accent)',
                    color: 'var(--pg-accent-content)',
                },
                inactive: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { boxShadow: 'none', transform: 'translate(3px, 3px)' },
            },
        },
        ellipsis: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: 'var(--pg-size)',
                blockSize: 'var(--pg-size)',
                color: 'var(--color-base-content)',
                fontSize: 'var(--pg-font)',
                fontWeight: 'var(--weight-bold)',
                userSelect: 'none',
            },
        },
        'first-trigger': pageTrigger,
        'prev-trigger': pageTrigger,
        'next-trigger': pageTrigger,
        'last-trigger': pageTrigger,
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--pg-accent': `var(--color-${c})`,
            '--pg-accent-content': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { '--pg-size': 'calc(var(--size-field) * 7)', '--pg-font': 'var(--text-xs)' } } },
            sm: { root: { base: { '--pg-size': 'calc(var(--size-field) * 9)' } } },
            md: {},
            lg: { root: { base: { '--pg-size': 'calc(var(--size-field) * 12)' } } },
            xl: { root: { base: { '--pg-size': 'calc(var(--size-field) * 14)', '--pg-font': 'var(--text-lg)' } } },
        },
    },
};

/** A Steps root holding wizard parts (#296) — the panel or the triggers. */
const STEPS_WIZARD = '&:has(> [data-scope="steps"]:is([data-part="content"], [data-part="prev-trigger"], [data-part="next-trigger"]))';

/** Steps' Back/Next (#296): the overlay slab — shoved on hover, stamped on press. */
const stepsTrigger: PartStyles = {
    base: { ...overlayTrigger.base, flex: '0 0 auto', alignSelf: 'flex-start' },
    states: {
        hover: shift('1px'),
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        '&[data-pressed]:not([data-disabled])': { transform: 'translate(2px, 2px)', boxShadow: 'none' },
    },
};

/**
 * Steps — stamped squares on a hard rule: double-weight ink borders, the
 * current square refilled with the accent pair (ink by default), the
 * walked rule thickening to ink. Pressed collapses into the page, the
 * house gesture.
 */
export const steps: RecipeInput = {
    component: 'steps',
    tokens: {
        '--steps-accent': 'var(--color-base-content)',
        '--steps-accent-content': 'var(--color-base-100)',
        '--steps-ind': 'calc(var(--size-selector) * 7)',
        '--steps-font': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: {
                display: 'flex',
                alignItems: 'stretch',
            },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column' },
                // A wizard (#296): the rail keeps its own line and the panel
                // and triggers wrap below it. Only then — a bare rail never
                // wraps, so its steps stay one row at any width.
                [STEPS_WIZARD]: { flexWrap: 'wrap', rowGap: 'var(--space-md)' },
            },
        },
        /**
         * The item is the clickable column (horizontal) or row (vertical);
         * the separator bridges from ITS indicator toward the next item's,
         * absolutely positioned past the button box — which is why it is
         * pointer-events none: the bridge must not grow the hit area.
         */
        item: {
            base: {
                appearance: 'none',
                position: 'relative',
                display: 'flex',
                flex: '1 1 0%',
                background: 'transparent',
                border: 'none',
                padding: 'var(--space-xs)',
                gap: 'var(--space-2xs)',
                fontFamily: 'inherit',
                fontSize: 'var(--steps-font)',
                cursor: 'pointer',
                textAlign: 'center',
            },
            selectors: {
                '&[data-orientation="horizontal"]': { flexDirection: 'column', alignItems: 'center' },
                '&[data-orientation="vertical"]': {
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    textAlign: 'start',
                    columnGap: 'var(--space-sm)',
                    paddingBlockEnd: 'var(--space-lg)',
                },
                '&[data-pressed]:not([data-disabled])': { transform: 'translate(2px, 2px)' },
            },
            states: {
                active: { color: 'var(--color-base-content)', fontWeight: 'var(--weight-semibold)' },
                complete: { color: 'var(--color-base-content)' },
                inactive: { color: 'color-mix(in oklch, var(--color-base-content) 65%, transparent)' },
                // A step with errors shouts in the error ink whatever its
                // phase: after the phases, so it wins at equal weight.
                invalid: { color: 'var(--color-error)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        indicator: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                inlineSize: 'var(--steps-ind)',
                blockSize: 'var(--steps-ind)',
                borderRadius: '0',
                fontSize: 'calc(var(--steps-ind) * 0.45)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                position: 'relative',
                zIndex: '1',
                flexShrink: '0',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
            },
            states: {
                active: { background: 'var(--steps-accent)', color: 'var(--steps-accent-content)' },
                complete: { background: 'var(--color-base-200)', color: 'var(--color-base-content)', textDecoration: 'line-through' },
                inactive: { background: 'var(--color-base-100)', color: 'var(--color-base-content)' },
                // The slab keeps its black border; the fill turns error.
                invalid: { background: 'var(--color-error)', color: 'var(--color-error-content)', textDecoration: 'none' },
            },
        },
        /**
         * The bridge: from this item's indicator centre one full item-slot
         * toward the next (equal flex slots make the far end the next
         * indicator's centre). Logical insets only, so RTL mirrors free;
         * behind the indicator's opaque disc (z-index 0 vs 1).
         */
        separator: {
            base: {
                position: 'absolute',
                pointerEvents: 'none',
                zIndex: '0',
            },
            selectors: {
                '&[data-orientation="horizontal"]': {
                    insetBlockStart: 'calc(var(--space-xs) + var(--steps-ind) / 2)',
                    insetInlineStart: '50%',
                    inlineSize: '100%',
                    blockSize: 'var(--border)',
                },
                '&[data-orientation="vertical"]': {
                    insetInlineStart: 'calc(var(--space-xs) + (var(--steps-ind) - var(--border)) / 2)',
                    insetBlockStart: 'calc(var(--space-xs) + var(--steps-ind))',
                    insetBlockEnd: 'calc(var(--space-xs) * -1)',
                    inlineSize: 'var(--border)',
                },
            },
            states: {
                complete: { background: 'var(--color-base-content)' },
                inactive: { background: 'var(--color-base-300)' },
                invalid: { background: 'var(--color-error)' },
            },
        },
        title: {
            base: {
                fontWeight: 'var(--weight-bold)',
            },
        },
        description: {
            base: {
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklch, var(--color-base-content) 70%, transparent)',
                fontWeight: 'var(--weight-normal)',
            },
        },
        /**
         * The active step's panel: a full-width slab under the rail (the
         * wizard wrap above), ruled off by the house's black line. Inactive
         * panels are `hidden`, so they need no rule.
         */
        content: {
            base: {
                flex: '1 0 100%',
                fontSize: 'var(--text-md)',
                color: 'var(--color-base-content)',
                paddingBlockStart: 'var(--space-md)',
                borderBlockStart: 'var(--border) solid var(--color-base-content)',
            },
            states: { active: {}, inactive: {} },
        },
        // Back/Next are the overlay slab; Next takes the far end of their line.
        'prev-trigger': stepsTrigger,
        'next-trigger': {
            ...stepsTrigger,
            base: { ...stepsTrigger.base, marginInlineStart: 'auto' },
        },
    },
    variants: {
        // Keyed on the ITEM, not the root (#112): the item re-carries
        // `color`, so a step's own value outranks the rail's, and the
        // disc, bridge and title inside it inherit whichever won. A root
        // colour still reaches every item through the carrier's donut.
        color: Object.fromEntries(ROLES.map((c) => [c, { item: { base: {
            '--steps-accent': `var(--color-${c})`,
            '--steps-accent-content': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 5)', '--steps-font': 'var(--text-xs)' } } },
            sm: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 6)' } } },
            md: {},
            lg: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 8)' } } },
            xl: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 9)', '--steps-font': 'var(--text-md)' } } },
        },
    },
};

/**
 * Drawer — a slab hinged on the page edge: full-weight rule on the inner
 * edge only (the outer edge IS the viewport), no radius anywhere, faded in
 * because nothing in this house glides (#83 keeps it a fade). Base render is
 * the inline mode; `data-l-dock="sheet"` is the top-layer edge sheet — the
 * regime rather than `:modal`, so the sheet keeps its box through the exit.
 */
export const drawer: RecipeInput = {
    component: 'drawer',
    parts: {
        trigger: overlayTrigger,
        panel: withPresence(popupPresence('none'), {
            base: {
                padding: 'var(--space-xl)',
                ...inked,
                border: 'var(--border) solid var(--color-base-content)',
                // The width is capped by `--l-measure` (Drawer.Panel's
                // `measure`, via the layout step table); this is the default
                // an unset `measure` leaves. A cap, not a width, because the
                // table spells `full` as `none` — valid only for a max. In
                // flow and as a sheet alike, the panel fills what it is given
                // up to the measure, as its border box, so `full` never
                // overflows by its own padding.
                boxSizing: 'border-box',
                '--l-measure': 'min(20rem, 85vw)',
                inlineSize: '100%',
                maxInlineSize: 'var(--l-measure)',
            },
            states: { open: {}, closed: {} },
            selectors: {
                /**
                 * Swipe to dismiss (#293): the sheet wears the drag offset
                 * (`SWIPE`) in every state — so a swiped sheet leaves from
                 * where it was let go — at a weight above the presence's own
                 * open `transform`. Mid-swipe no transition runs. A touch pan
                 * across the dismiss axis stays the page's; along it is the
                 * gesture's, so content taller than a block-edge sheet
                 * scrolls in a box of its own inside the panel.
                 */
                '&[data-l-dock="sheet"][data-state]': { transform: SWIPE },
                '&[data-l-dock="sheet"][data-state="open"][data-swiping]': { transition: 'none', userSelect: 'none' },
                '&[data-l-dock="sheet"]:where([data-placement="start"], [data-placement="end"])': { touchAction: 'pan-y' },
                '&[data-l-dock="sheet"]:where([data-placement="top"], [data-placement="bottom"])': { touchAction: 'pan-x' },
                '&[data-l-dock="sheet"]': {
                    position: 'fixed',
                    insetBlockStart: '0',
                    insetBlockEnd: '0',
                    blockSize: '100dvh',
                    maxBlockSize: '100dvh',
                    margin: '0',
                    borderRadius: '0',
                    border: 'none',
                },
                '&[data-placement="start"][data-l-dock="sheet"]': {
                    insetInlineStart: '0',
                    insetInlineEnd: 'auto',
                    borderInlineEnd: 'calc(var(--border) * 2) solid var(--color-base-content)',
                },
                '&[data-placement="end"][data-l-dock="sheet"]': {
                    insetInlineStart: 'auto',
                    insetInlineEnd: '0',
                    borderInlineStart: 'calc(var(--border) * 2) solid var(--color-base-content)',
                },
                /**
                 * The block edges (#291): a sheet across the viewport's width,
                 * pinned with `inset-block-*` — nothing here mirrors in RTL. Its
                 * height is this recipe's: content-sized up to most of the
                 * viewport, so the scrim stays in reach. Full width by default —
                 * `measure` still caps the INLINE size (centred by the auto
                 * margins), which the `:where()` keeps below the layout step
                 * table's specificity whatever order the files load in.
                 */
                '&:where([data-placement="top"], [data-placement="bottom"])': { '--l-measure': 'none' },
                '&[data-placement="top"][data-l-dock="sheet"]': {
                    insetBlockStart: '0',
                    insetBlockEnd: 'auto',
                    insetInlineStart: '0',
                    insetInlineEnd: '0',
                    marginInline: 'auto',
                    blockSize: 'auto',
                    maxBlockSize: '85dvh',
                    borderBlockEnd: 'calc(var(--border) * 2) solid var(--color-base-content)',
                },
                '&[data-placement="bottom"][data-l-dock="sheet"]': {
                    insetBlockStart: 'auto',
                    insetBlockEnd: '0',
                    insetInlineStart: '0',
                    insetInlineEnd: '0',
                    marginInline: 'auto',
                    blockSize: 'auto',
                    maxBlockSize: '85dvh',
                    borderBlockStart: 'calc(var(--border) * 2) solid var(--color-base-content)',
                },
            },
        }),
        backdrop: {
            base: { background: 'oklch(0% 0 0 / 0.55)' },
            states: { open: {}, closed: {} },
        },
        title: {
            base: {
                margin: '0 0 var(--space-md)',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-2xl)',
                fontWeight: 'var(--weight-bold)',
                letterSpacing: 'var(--tracking-tight)',
                lineHeight: 'var(--leading-none)',
                textTransform: 'uppercase',
            },
        },
        close: {
            base: {
                appearance: 'none',
                ...inked,
                ...label,
                fontSize: 'var(--text-xs)',
                padding: 'var(--space-sm) var(--space-lg)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
            },
            states: { hover: shift('1px'), disabled: {}, ...focusRing },
        },
    },
    // Trigger-carried axes — see `overlayTriggerColors`.
    variants: { color: overlayTriggerColors(), size: overlayTriggerSizes },
};

/**
 * Table — a brutalist grid: the thick border and hard shadow on the scroll
 * box, mono uppercase headers over a heavy head rule, and a selected row
 * that INVERTS into the accent (fill + its `-content` ink) rather than
 * tinting. Zebra and hover shade with base-200; both yield to selection.
 */
export const table: RecipeInput = {
    component: 'table',
    // A sortable header cell carries the sort state for `aria-sort`'s sake;
    // its trigger and indicator paint it.
    skipStates: { 'header-cell': ['ascending', 'descending', 'none'] },
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--table-cell-align': 'Cell text alignment; zero writes it inline from the column spec.',
            '--table-accent': 'The accent colour.',
            '--table-accent-ink': 'The ink on --table-accent.',
            '--table-pad-block': 'Cell block padding.',
            '--table-pad-inline': 'Cell inline padding.',
            '--table-font': 'The table font size.',
        },
    },
    tokens: {
        // The column spec's alignment (#55): a cell that names an aligned
        // column overrides it inline; everything else reads `start`.
        '--table-cell-align': 'start',
        '--table-accent': 'var(--color-base-content)',
        '--table-accent-ink': 'var(--color-base-100)',
        '--table-pad-block': 'var(--space-sm)',
        '--table-pad-inline': 'var(--space-md)',
        '--table-font': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: {
                overflowX: 'auto',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-sm)',
            },
            // The scroll box is a keyboard stop (#270): the primary ring,
            // drawn inside the slab, just clear of its double border
            // (offset -3 borders) — the root is as wide as its column, so
            // an outward ring would be clipped by whatever scrolls around it.
            states: { 'focus-visible': { outline: 'var(--border) solid var(--color-primary)', outlineOffset: 'calc(var(--border) * -3)' } },
        // Stacked (Table.Root stack, #55): zero lays each row out as a block
        // below the table's breakpoint; the card it becomes is drawn here.
            // Every card is its own slab, so the slab around them goes.
            at: tableStackAt(tokens, 'root', { border: '0', background: 'transparent', boxShadow: 'none' }),
        },
        table: {
            base: {
                borderCollapse: 'collapse',
                inlineSize: '100%',
                fontSize: 'var(--table-font)',
                color: 'var(--color-base-content)',
            },
        },
        caption: {
            base: {
                captionSide: 'top',
                textAlign: 'start',
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
                ...label,
                fontSize: 'var(--text-xs)',
            },
            at: tableStackAt(tokens, 'caption', { paddingInline: '0' }),
        },
        head: {
            base: { borderBlockEnd: 'calc(var(--border) * 2) solid var(--color-base-content)' },
        },
        body: { at: tableStackAt(tokens, 'body', { rowGap: 'var(--space-lg)' }) },
        foot: {
            base: {
                borderBlockStart: 'calc(var(--border) * 2) solid var(--color-base-content)',
                fontSize: 'var(--text-xs)',
            },
            at: tableStackAt(tokens, 'foot', { rowGap: 'var(--space-lg)', marginBlockStart: 'var(--space-lg)', borderBlockStart: '0' }),
        },
        row: {
            base: { borderBlockEnd: 'var(--border) solid var(--color-base-content)' },
            states: {
                selected: {
                    background: 'var(--table-accent)',
                    color: 'var(--table-accent-ink)',
                },
            },
            at: tableStackAt(tokens, 'row', {
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-sm)',
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
            }),
        },
        'header-cell': {
            base: {
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
                textAlign: 'var(--table-cell-align)',
                ...label,
                fontSize: 'var(--text-xs)',
            },
            at: tableStackAt(tokens, 'header-cell', { paddingInline: '0' }),
        },
        // Sorting (#286): the mono label made a button. Sorting inverts it —
        // the sorted column's label is a slab of accent with its ink — and the
        // mark flips with no easing, the way everything here moves.
        'sort-trigger': {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                margin: '0',
                border: '0',
                font: 'inherit',
                letterSpacing: 'inherit',
                textTransform: 'inherit',
                textAlign: 'inherit',
                cursor: 'pointer',
                gap: 'var(--space-2xs)',
                padding: '0 var(--space-2xs)',
                borderRadius: '0',
                background: 'transparent',
                color: 'inherit',
            },
            states: {
                ascending: { background: 'var(--table-accent)', color: 'var(--table-accent-ink)' },
                descending: { background: 'var(--table-accent)', color: 'var(--table-accent-ink)' },
                none: {},
                hover: { textDecorationLine: 'underline', textDecorationThickness: 'var(--border)' },
                disabled: { cursor: 'not-allowed', opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
        },
        // zero's ▲, flipped for descending; an unsorted column's is gone until
        // the trigger is hovered or keyboard-focused.
        'sort-indicator': {
            base: { display: 'inline-block', lineHeight: '1' },
            states: {
                ascending: {},
                descending: { transform: 'scaleY(-1)' },
                none: { opacity: '0' },
            },
            selectors: { '[data-scope="table"][data-part="sort-trigger"]:is(:hover, [data-focus-visible]) > &[data-state="none"]': { opacity: '1' } },
        },
        cell: {
            base: {
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
                textAlign: 'var(--table-cell-align)',
                fontVariantNumeric: 'tabular-nums',
            },
            at: tableStackAt(tokens, 'cell', { paddingInline: '0', paddingBlock: 'var(--space-xs)' }),
        },
        // A stacked cell's column label: the header's mono uppercase label.
        'cell-label': {
            base: {
                ...label,
                fontSize: 'var(--text-xs)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--table-accent': `var(--color-${c})`,
            '--table-accent-ink': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { '--table-pad-block': 'calc(var(--space-xs) / 2)', '--table-pad-inline': 'var(--space-xs)', '--table-font': 'var(--text-xs)' } } },
            sm: { root: { base: { '--table-pad-block': 'var(--space-xs)', '--table-pad-inline': 'var(--space-sm)', '--table-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--table-pad-block': 'var(--space-md)', '--table-pad-inline': 'var(--space-lg)', '--table-font': 'var(--text-md)' } } },
            xl: { root: { base: { '--table-pad-block': 'var(--space-lg)', '--table-pad-inline': 'var(--space-xl)', '--table-font': 'var(--text-md)' } } },
        },
    },
    modifiers: {
        zebra: {
            row: {
                selectors: {
                    '[data-scope="table"][data-part="body"] > &:nth-child(even):not([data-selected])': {
                        background: 'var(--color-base-200)',
                    },
                },
            },
        },
        hover: {
            row: {
                selectors: {
                    '[data-scope="table"][data-part="body"] > &:hover:not([data-selected])': {
                        background: 'var(--color-base-200)',
                    },
                },
            },
        },
    },
};

/**
 * FileUpload — brutalism does not whisper about drops: the dropzone is a
 * thick dashed slab that slams to the accent (fill + `-content` ink) while
 * a drag hovers, the trigger is an inked slab that shoves into its own
 * shadow, and the items are bordered rows with mono metadata.
 */
export const fileUpload: RecipeInput = {
    component: 'file-upload',
    tokens: {
        '--fu-accent': 'var(--color-base-content)',
        '--fu-accent-ink': 'var(--color-base-100)',
        '--fu-pad': 'var(--space-lg)',
        '--fu-font': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: { display: 'grid', gap: 'var(--space-sm)', justifyItems: 'start' },
        },
        label: {
            base: { ...label, fontSize: 'var(--text-xs)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        trigger: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                padding: 'var(--space-sm) var(--space-lg)',
                ...label,
                fontSize: 'var(--fu-font)',
                lineHeight: 'var(--leading-none)',
                color: 'var(--color-base-content)',
                background: 'var(--color-base-100)',
                border: 'var(--border) solid var(--color-base-content)',
                boxShadow: 'var(--shadow-sm)',
                cursor: 'pointer',
            },
            states: {
                hover: shift('1px'),
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed', boxShadow: 'none' },
                invalid: { borderColor: 'var(--color-error)', color: 'var(--color-error)' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { ...shift('2px'), transition: 'none' },
            },
        },
        dropzone: {
            base: {
                justifySelf: 'stretch',
                padding: 'var(--fu-pad)',
                textAlign: 'center',
                ...label,
                fontSize: 'var(--fu-font)',
                color: 'var(--color-base-content)',
                border: 'calc(var(--border) * 2) dashed var(--color-base-content)',
                background: 'var(--color-base-100)',
                cursor: 'pointer',
            },
            states: {
                highlighted: {
                    borderStyle: 'solid',
                    background: 'var(--fu-accent)',
                    color: 'var(--fu-accent-ink)',
                },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
        },
        'item-group': {
            base: {
                justifySelf: 'stretch',
                listStyle: 'none',
                margin: '0',
                padding: '0',
                display: 'grid',
                gap: 'var(--space-xs)',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-md)',
                border: 'var(--border) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
            },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                // A rejected file the app renders through Item: the frame
                // turns error and dashes — a changed stroke, not only a hue.
                invalid: { borderColor: 'var(--color-error)', borderStyle: 'dashed' },
            },
        },
        'item-name': {
            base: {
                flex: '1 1 auto',
                minWidth: '0',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontSize: 'var(--fu-font)',
            },
        },
        'item-size': {
            base: {
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                fontVariantNumeric: 'tabular-nums',
                color: 'color-mix(in oklch, var(--color-base-content) 70%, transparent)',
            },
        },
        'item-remove': {
            base: {
                appearance: 'none',
                border: 'var(--border) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                padding: 'var(--space-2xs) var(--space-xs)',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        // The remove button's framed label, at text size.
        'clear-trigger': {
            base: {
                appearance: 'none',
                border: 'var(--border) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                padding: 'var(--space-2xs) var(--space-sm)',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--fu-accent': `var(--color-${c})`,
            '--fu-accent-ink': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { '--fu-pad': 'var(--space-sm)', '--fu-font': 'var(--text-xs)' } } },
            sm: { root: { base: { '--fu-pad': 'var(--space-md)', '--fu-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--fu-pad': 'var(--space-xl)', '--fu-font': 'var(--text-md)' } } },
            xl: { root: { base: { '--fu-pad': 'calc(var(--space-xl) * 1.25)', '--fu-font': 'var(--text-md)' } } },
        },
    },
};

/**
 * Carousel — the viewport is a bordered slab, the nav triggers are inked
 * squares that shove into their own shadow, and the dots are square:
 * hollow resting, slammed to the accent when active. Nothing rounds.
 */
export const carousel: RecipeInput = {
    component: 'carousel',
    tokens: {
        '--carousel-accent': 'var(--color-base-content)',
        '--carousel-dot': '0.625rem',
        '--carousel-nav': '2rem',
    },
    parts: {
        root: {
            base: { position: 'relative', display: 'grid', gap: 'var(--space-sm)' },
        },
        viewport: {
            base: {
                display: 'flex',
                overflowX: 'auto',
                scrollSnapType: 'x mandatory',
                overscrollBehaviorX: 'contain',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
                background: 'var(--color-base-100)',
            },
            selectors: {
                // The viewport is a tab stop (scrollable-region-focusable) and
                // owes the keyboard user a ring. Real :focus-visible — no
                // runtime flag exists on this part.
                '&:focus-visible': { outline: 'var(--border) solid var(--color-primary)', outlineOffset: '3px' },
            },
        },
        item: {
            base: {
                flex: '0 0 100%',
                minWidth: '0',
                scrollSnapAlign: 'center',
            },
            states: { active: {}, inactive: {} },
        },
        'prev-trigger': {
            base: {
                appearance: 'none',
                position: 'absolute',
                insetBlockStart: 'calc(50% - var(--carousel-nav) / 2)',
                insetInlineStart: 'var(--space-sm)',
                inlineSize: 'var(--carousel-nav)',
                blockSize: 'var(--carousel-nav)',
                display: 'grid',
                placeItems: 'center',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
                color: 'var(--color-base-content)',
                background: 'var(--color-base-100)',
                border: 'var(--border) solid var(--color-base-content)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
                zIndex: '1',
            },
            states: {
                hover: shift('1px'),
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed', boxShadow: 'none' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { ...shift('2px'), transition: 'none' },
            },
        },
        'next-trigger': {
            base: {
                appearance: 'none',
                position: 'absolute',
                insetBlockStart: 'calc(50% - var(--carousel-nav) / 2)',
                insetInlineEnd: 'var(--space-sm)',
                inlineSize: 'var(--carousel-nav)',
                blockSize: 'var(--carousel-nav)',
                display: 'grid',
                placeItems: 'center',
                ...label,
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
                color: 'var(--color-base-content)',
                background: 'var(--color-base-100)',
                border: 'var(--border) solid var(--color-base-content)',
                boxShadow: 'var(--shadow-xs)',
                cursor: 'pointer',
                zIndex: '1',
            },
            states: {
                hover: shift('1px'),
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed', boxShadow: 'none' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { ...shift('2px'), transition: 'none' },
            },
        },
        'indicator-group': {
            base: { display: 'flex', gap: 'var(--space-xs)', justifyContent: 'center' },
        },
        indicator: {
            base: {
                appearance: 'none',
                // The BUTTON keeps a >=24px hit area (WCAG 2.5.8 target
                // size — the axe gate's floor); the visible dot is the
                // ::before, sized by the ramp.
                inlineSize: 'max(var(--carousel-dot), 1.5rem)',
                blockSize: 'max(var(--carousel-dot), 1.5rem)',
                padding: '0',
                display: 'grid',
                placeItems: 'center',
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
            },
            states: {
                active: {},
                inactive: {},
                ...focusRing,
            },
            selectors: {
                '&::before': {
                    content: '""',
                    inlineSize: 'var(--carousel-dot)',
                    blockSize: 'var(--carousel-dot)',
                    boxSizing: 'border-box',
                    border: 'var(--border) solid var(--color-base-content)',
                    borderRadius: '0',
                    background: 'transparent',
                },
                '&[data-state="active"]::before': {
                    background: 'var(--carousel-accent)',
                    borderColor: 'var(--carousel-accent)',
                },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--carousel-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--carousel-dot': '0.375rem', '--carousel-nav': '1.5rem' } } },
            sm: { root: { base: { '--carousel-dot': '0.5rem', '--carousel-nav': '1.75rem' } } },
            md: {},
            lg: { root: { base: { '--carousel-dot': '0.75rem', '--carousel-nav': '2.5rem' } } },
            xl: { root: { base: { '--carousel-dot': '0.875rem', '--carousel-nav': '3rem' } } },
        },
    },
};

/**
 * Swap — no tween at all: `--ease-standard` is `steps(2, end)`, so even
 * the declared transition lands as a hard cut. That IS the brief; the
 * reduced-motion block just makes the cut explicit.
 */
export const swap: RecipeInput = {
    component: 'swap',
    tokens: {
        '--swap-ink': 'var(--color-base-content)',
        '--swap-size': 'var(--text-xl)',
    },
    parts: {
        root: {
            base: {
                position: 'relative',
                display: 'inline-grid',
                placeItems: 'center',
                fontSize: 'var(--swap-size)',
                lineHeight: 'var(--leading-none)',
                color: 'var(--swap-ink)',
                userSelect: 'none',
            },
            states: {
                on: {},
                off: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                // Only the interactive form renders a <button>; the display
                // form is a span and must not grow button chrome.
                '&:is(button)': {
                    appearance: 'none',
                    border: 'none',
                    background: 'transparent',
                    padding: 'var(--space-2xs)',
                    borderRadius: 'var(--radius-selector)',
                    cursor: 'pointer',
                    font: 'inherit',
                    fontSize: 'var(--swap-size)',
                    color: 'var(--swap-ink)',
                },
            },
        },
        on: {
            base: {
                gridArea: '1 / 1',
                transition: 'opacity var(--duration-fast) var(--ease-standard)',
            },
            states: {
                on: {},
                off: { opacity: '0' },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
        off: {
            base: {
                gridArea: '1 / 1',
                transition: 'opacity var(--duration-fast) var(--ease-standard)',
            },
            states: {
                off: {},
                on: { opacity: '0' },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--swap-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--swap-size': 'var(--text-sm)' } } },
            sm: { root: { base: { '--swap-size': 'var(--text-md)' } } },
            md: {},
            lg: { root: { base: { '--swap-size': 'var(--text-2xl)' } } },
            xl: { root: { base: { '--swap-size': 'var(--text-3xl)' } } },
        },
    },
};

/**
 * Countdown — display-only digits. The runtime replaces the `digits`
 * element per tick (keyed), so the enter animation below plays once per
 * change — and even that entry lands as a hard two-step cut; a loop never exists, and reduced motion
 * collapses the entry to a cut. The app owns time.
 */
export const countdown: RecipeInput = {
    component: 'countdown',
    tokens: {
        '--countdown-ink': 'var(--color-base-content)',
        '--countdown-font': 'var(--text-2xl)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'baseline',
                gap: '0.1em',
                fontSize: 'var(--countdown-font)',
                fontWeight: 'var(--weight-semibold)',
                fontVariantNumeric: 'tabular-nums',
                fontFamily: 'var(--font-mono)',
                color: 'var(--countdown-ink)',
            },
        },
        value: {
            base: {
                display: 'inline-block',
                overflow: 'hidden',
            },
        },
        digits: {
            base: {
                display: 'inline-block',
                animation: 'zero-brutalist-countdown-in 0.2s steps(2, end)',
            },
            at: {
                'reduced-motion': { base: { animation: 'none' } },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--countdown-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--countdown-font': 'var(--text-md)' } } },
            sm: { root: { base: { '--countdown-font': 'var(--text-xl)' } } },
            md: {},
            lg: { root: { base: { '--countdown-font': 'var(--text-3xl)' } } },
            xl: { root: { base: { '--countdown-font': 'var(--text-3xl)' } } },
        },
    },
    // One line inside a sentence (#57): the surrounding text's size, weight
    // and face instead of the display step. What stays is what makes
    // it a countdown — tabular digits, its ink, the per-tick entry.
    modifiers: {
        inline: { root: { base: { fontSize: 'inherit', fontWeight: 'inherit', fontFamily: 'inherit' } } },
    },
    keyframes: { 'zero-brutalist-countdown-in': 'from { transform: translateY(0.5em); opacity: 0; }' },
};

/**
 * Diff — a thick black divider and a SQUARE grip slab; pressed inverts
 * to the accent. Nothing rounds, nothing fades.
 */
export const diff: RecipeInput = {
    component: 'diff',
    tokens: {
        '--diff-accent': 'var(--color-base-content)',
        '--diff-grip': '1.5rem',
        '--diff-hit': '2rem',
    },
    parts: {
        root: {
            base: {
                display: 'grid',
                overflow: 'hidden',
                background: 'var(--color-base-100)',
                border: 'calc(var(--border) * 2) solid var(--color-base-content)',
            },
            // The root holds the images, which are content: disabled is the
            // handle's to show (#272).
            states: { disabled: {} },
        },
        before: {
            base: { gridArea: '1 / 1', minWidth: '0' },
        },
        after: {
            base: {
                gridArea: '1 / 1',
                position: 'absolute',
                insetBlock: '0',
                insetInlineStart: '0',
                // The reveal: a LOGICAL clip. inline-size mirrors under RTL
                // where a physical clip-path inset would not.
                inlineSize: 'var(--diff-percent)',
                overflow: 'hidden',
            },
        },
        handle: {
            base: {
                insetBlock: '0',
                inlineSize: 'var(--diff-hit)',
                // Center the hit box on the position — the slider-thumb
                // move: a logical negative margin, never a transform.
                marginInlineStart: 'calc(var(--diff-hit) / -2)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'ew-resize',
                touchAction: 'none',
                zIndex: '1',
            },
            states: {
                ...focusRing,
                // A frozen divider (#272) lies faded under a refusing cursor;
                // the images are content and stay at full strength.
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                pressed: { '--diff-accent': 'var(--color-primary)' },
            },
            selectors: {
                // The divider line, full height, centered in the hit box.
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    insetBlock: '0',
                    insetInlineStart: 'calc(50% - var(--border))',
                    inlineSize: 'calc(var(--border) * 2)',
                    background: 'var(--diff-accent)',
                },
                // The grip — the paint the indicator matrix grades.
                '&::after': {
                    content: '""',
                    inlineSize: 'var(--diff-grip)',
                    blockSize: 'var(--diff-grip)',
                    boxSizing: 'border-box',
                    background: 'var(--color-base-100)',
                    border: 'calc(var(--border) * 2) solid var(--diff-accent)',
                    borderRadius: '0',
                    zIndex: '1',
                },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--diff-accent': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--diff-grip': '1rem', '--diff-hit': '1.5rem' } } },
            sm: { root: { base: { '--diff-grip': '1.25rem', '--diff-hit': '1.75rem' } } },
            md: {},
            lg: { root: { base: { '--diff-grip': '2rem', '--diff-hit': '2.5rem' } } },
            xl: { root: { base: { '--diff-grip': '2.25rem', '--diff-hit': '2.75rem' } } },
        },
    },
};

export const recipes: RecipeInput[] = [
    button, tabs, collapsible, accordion, dialog, popover, tooltip, hoverCard, menu, menubar, select,
    switchRecipe, checkbox, checkboxGroup, radioGroup, field, fieldset, slider, progress, avatar, avatarGroup, toast, combobox,
    toggle, toggleGroup, chip, chipGroup, numberInput, ratingGroup, treeView, input, textarea,
    card, alert, emptyState, badge, divider, skeleton, spinner,
    kbd, status, indicator, stats, timeline, chat, chatLog, radialProgress, join,
    navbar, navList, breadcrumbs, pagination, steps, drawer,
    table,
    fileUpload,
    carousel,
    swap,
    countdown,
    diff,
];
