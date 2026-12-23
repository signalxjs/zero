/**
 * zero-carbon recipes — Carbon's language over zero's anatomy (issue #183).
 *
 * Full coverage: every component in the manifest. The api surface this
 * package exists to exercise — the fused `kind` axis, the values remap, the
 * renamed boolean modifiers — stays Button-only, per the repo's deferral:
 * Button is the component that motivated the whole vendor-named-API design.
 *
 * No `variants.color` anywhere — there are no roles to key it on, the same
 * shape `zero-heroui` proved. Colour reaches the CSS through declared custom
 * tokens; the seven `kind` members each rebind the fill/ink/line channel.
 */
import type { CssProps, PartStyles, RecipeInput } from '@sigx/zero-kit';
import { popupArrow, popupArrowHost, tableStackAt } from '@sigx/zero-kit/define';
import { tokens } from './tokens.js';

const motion = (props: string): string =>
    props.split(', ').map((p) => `${p} var(--duration-normal) var(--ease-standard)`).join(', ');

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

/** Carbon's focus treatment: a 2px outline hugging the edge, inset. */
const focusRing: Record<string, CssProps> = {
    'focus-visible': {
        outline: '2px solid var(--carbon-focus)',
        outlineOffset: '-2px',
    },
};

/**
 * Layer-aware hover/pressed washes: an ink-mix over whatever layer the part
 * sits on, so the same value reads correctly on base-100 pages and base-200
 * floating surfaces — and moves the right way in both schemes (darker on
 * white, lighter on g100), which a brightness filter cannot do.
 */
const layerHover = 'color-mix(in oklab, var(--color-base-content) 8%, transparent)';
const layerActive = 'color-mix(in oklab, var(--color-base-content) 15%, transparent)';

/**
 * Pressed ink for interactive-blue text on a pressed layer fill: the blue
 * mixed 20% toward base-content. Scheme-aware — it darkens on white and
 * lightens on g100 — keeping the label above 3:1 on the pressed layer in
 * both, where the resting blue alone drops to 2.95:1 on g100's base-300.
 * The same rebind Button's `ghost` kind uses for `--btn-ink-active`.
 */
const pressedInteractiveInk = 'color-mix(in oklab, var(--carbon-interactive) 80%, var(--color-base-content))';

/**
 * The swipe-to-dismiss offset (#293): `createSwipe` publishes the drag as
 * `--swipe-x` / `--swipe-y` on a toast root or a drawer sheet, and this is
 * the one place it is read — composed first into the part's `transform`, so
 * an enter/exit offset or a slide rides on top of it. Unset, it is nothing.
 */
const SWIPE = 'translate(var(--swipe-x, 0px), var(--swipe-y, 0px))';

/**
 * Enter/exit presence for a top-layer popup — dialog, popover, tooltip, menu.
 *
 * The platform mechanism every design system in this repo uses: transition
 * `display`/`overlay` with `allow-discrete` so the browser keeps the element
 * (and its top-layer slot) around for the exit, and `@starting-style`
 * supplies the state the entry animates FROM. Carbon's productive motion —
 * fast-02 with the standard curve, no theatrics.
 */
const popupPresence = (from: string): PartStyles => ({
    base: {
        opacity: '0',
        transform: from,
        transition: 'opacity var(--duration-normal) var(--ease-standard), '
            + 'transform var(--duration-normal) var(--ease-standard), '
            + 'display var(--duration-normal) allow-discrete, '
            + 'overlay var(--duration-normal) allow-discrete',
    },
    states: { open: { opacity: '1', transform: 'none' }, closed: {} },
    at: {
        'starting-style': { states: { open: { opacity: '0', transform: from } } },
        'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: 'none' } } },
    },
});

/**
 * Enter/exit for a disclosure panel — Collapsible and Accordion are native
 * `<details>`, so the height animation lives on the browser's own
 * `::details-content` wrapper. `interpolate-size: allow-keywords` unlocks
 * `auto` as a transition endpoint, set on the element itself so nothing
 * outside this design system changes behaviour.
 */
const disclosurePresence: PartStyles = {
    base: { interpolateSize: 'allow-keywords' },
    selectors: {
        '&::details-content': {
            blockSize: '0',
            overflow: 'hidden',
        },
        // Open only: a close removes `open`, which hides the content before
        // any transition could run — the panel animates that half (#276).
        '&[open]::details-content': {
            blockSize: 'auto',
            transition: 'block-size var(--duration-normal) var(--ease-standard), '
                    + 'content-visibility var(--duration-normal) allow-discrete',
        },
    },
    at: {
        'reduced-motion': { selectors: { '&[open]::details-content': { transition: 'none' } } },
    },
};

/**
 * The panel's close (#276). Removing `open` hides a `<details>` at once, so
 * the close cannot live on `::details-content` the way the open does: zero
 * flips the panel to `closed` first and holds the element open until the
 * panel's own animation has played. The runtime publishes the panel's
 * measured height as `--<scope>-panel-height`, which is the one value this
 * needs — `auto` is not an endpoint any engine but Chromium can animate.
 * `border-box` so the measured height (content + padding) is the whole box.
 * Web-only: the property is written by the DOM runtime (`RUNTIME_PROPERTIES`).
 */
const disclosureExit = (scope: 'collapsible' | 'accordion'): RecipeInput['targets'] => ({
    web: {
        parts: {
            panel: {
                states: {
                    closed: {
                        boxSizing: 'border-box',
                        animation: `${scope}-panel-exit var(--duration-normal) var(--ease-standard)`,
                    },
                },
                at: { 'reduced-motion': { states: { closed: { animation: 'none' } } } },
            },
        },
        keyframes: {
            [`${scope}-panel-exit`]:
                `from { block-size: var(--${scope}-panel-height); } to { block-size: 0; padding-block: 0; }`,
        },
    },
});

/**
 * Collapsible's non-native mode (#453): a `<div>` root, a `<button>` trigger
 * and a panel hidden with `hidden="until-found"`. Nothing lives on
 * `::details-content` there, so the panel does that wrapper's work itself:
 * collapsed while `hidden` (the UA's `content-visibility: hidden` keeps the
 * box — padding and border included — on the page), clipped so its content
 * never spills out of a box that is growing or shrinking, and grown
 * from collapsed to `auto` on the open state (`interpolate-size` is the
 * root's, and inherits); the close is `disclosureExit`'s, as in native mode.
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
    const reduced = panel.at?.['reduced-motion'] ?? {};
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
                        // The open half: from the collapsed box to `auto`.
                        states: {
                            ...panel.states,
                            open: {
                                ...panel.states?.open,
                                transition: 'block-size var(--duration-normal) var(--ease-standard), padding-block var(--duration-normal) var(--ease-standard)',
                            },
                        },
                        at: {
                            ...panel.at,
                            'reduced-motion': {
                                ...reduced,
                                states: { ...reduced.states, open: { transition: 'none' } },
                            },
                        },
                    },
                },
            },
        },
    };
};

/**
 * Merge presence into a part's own styles per KEY, not per block — a recipe
 * that already writes `states: { open: {} }` (the "deliberately unstyled"
 * idiom every popup here uses) would otherwise replace the open state
 * presence needs and silently lose the entry animation.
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

/**
 * Carbon's ghost treatment for the overlay triggers — transparent fill,
 * interactive ink, hover/pressed feedback climbing the layer ramp
 * (base-200/base-300): the same $background-hover language Button's `ghost`
 * kind speaks.
 */
const ghostTrigger: PartStyles = {
    base: {
        appearance: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'flex-start',
        padding: '0 var(--space-md)',
        minHeight: '3rem',
        border: 'none',
        borderRadius: 'var(--radius-field)',
        background: 'transparent',
        color: 'var(--carbon-interactive)',
        fontFamily: 'var(--font-sans)',
        fontSize: 'var(--text-sm)',
        fontWeight: 'var(--weight-normal)',
        letterSpacing: 'var(--tracking-wide)',
        lineHeight: 'var(--leading-tight)',
        cursor: 'pointer',
        transition: motion('background, color'),
    },
    states: {
        hover: { background: 'var(--color-base-200)' },
        open: { background: 'var(--color-base-200)' },
        closed: {},
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        '&[data-pressed]:not([data-disabled])': {
            background: 'var(--color-base-300)',
            color: pressedInteractiveInk,
        },
    },
};

/**
 * Carbon's ghost icon button — the modal/popover close. Square, of course.
 * Hover/pressed are the ink washes: this button sits on layered surfaces
 * (the base-200 modal, the base-100 popover), so a fixed layer step would
 * vanish on one of them.
 */
const ghostIconButton = (size: string, position: CssProps = {}): PartStyles => ({
    base: {
        appearance: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        padding: '0',
        border: 'none',
        borderRadius: 'var(--radius-field)',
        background: 'transparent',
        color: 'var(--color-base-content)',
        cursor: 'pointer',
        transition: motion('background'),
        ...position,
    },
    states: {
        hover: { background: layerHover },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        '&[data-pressed]:not([data-disabled])': { background: layerActive },
    },
});

/**
 * Carbon's accordion heading, shared by Collapsible and Accordion: 14px
 * label, layer-fill hover, and Carbon's signature end-of-row chevron —
 * heading text leads, the glyph sits flush-right, pointing down when closed
 * and flipping 180° to point up when open.
 */
const disclosureTrigger: PartStyles = {
    base: {
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-md)',
        minHeight: '2.5rem',
        padding: '0 var(--space-md)',
        fontSize: 'var(--text-sm)',
        fontWeight: 'var(--weight-normal)',
        letterSpacing: 'var(--tracking-wide)',
        borderRadius: 'var(--radius-field)',
        cursor: 'pointer',
        listStyle: 'none',
        transition: motion('background'),
    },
    states: {
        hover: { background: 'var(--color-base-200)' },
        open: {},
        closed: {},
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        // `display: flex` already suppresses the list-item marker; legacy
        // WebKit draws its own and needs telling separately.
        '&::-webkit-details-marker': { display: 'none' },
        // The `›` glyph rotated 90° points down; open adds another 180° so
        // it sweeps through the flip rather than snapping.
        '&::after': {
            content: '"\\203A"',
            flex: 'none',
            marginInlineStart: 'auto',
            rotate: '90deg',
            transition: motion('rotate'),
        },
        '&[data-state="open"]::after': { rotate: '270deg' },
        // An `indicator` part (#437) draws the chevron instead: the row's own
        // glyph steps aside, so a trigger reads the same with or without one.
        '&:has(> :is([data-scope="collapsible"], [data-scope="accordion"])[data-part="indicator"])::after': { display: 'none' },
        '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
    },
};

/**
 * Carbon's `chevron--down` (16) as a part (#437): `collapsible.indicator`
 * and `accordion.indicator`, the optional mark an app places inside the
 * heading. A chevron cut from a `currentColor` block, flush to the row's
 * end, pointing down closed and swept 180° to point up open — the heading's
 * own `::after`, drawn instead of glyphed so it keeps Carbon's 16px icon box.
 * Symmetric, so nothing mirrors under RTL.
 */
const DISCLOSURE_CHEVRON = 'polygon(6% 32%, 17% 21%, 50% 54%, 83% 21%, 94% 32%, 50% 76%)';
const disclosureIndicator: PartStyles = {
    base: {
        flex: 'none',
        width: '1rem',
        height: '1rem',
        marginInlineStart: 'auto',
        background: 'currentColor',
        clipPath: DISCLOSURE_CHEVRON,
        transition: motion('rotate'),
    },
    states: { open: { rotate: '180deg' }, closed: {} },
    at: {
        // Forced colours revalue the fill the clip cuts, and print drops
        // backgrounds: keep the chevron the heading's ink.
        'forced-colors': { base: { forcedColorAdjust: 'none' } },
        print: { base: { printColorAdjust: 'exact' } },
    },
};

const disclosurePanel: PartStyles = {
    base: {
        padding: 'var(--space-sm) var(--space-md) var(--space-lg)',
        fontSize: 'var(--text-sm)',
        letterSpacing: 'var(--tracking-wide)',
        lineHeight: 'var(--leading-normal)',
    },
    states: { open: {}, closed: {} },
};

/**
 * The disclosure size ramp (#321) — the accordion heading continues Carbon's
 * control heights exactly as tabs does (#258): 32 → 40 → 48 → 64 → 80, with
 * the heading's resting 40px as the un-attributed `md`. Heights, not type:
 * Carbon's size axis moves the control's box.
 */
const disclosureSizes: Record<string, Record<string, PartStyles>> = {
    sm: { trigger: { base: { minHeight: '2rem', padding: '0 var(--space-sm)' } } },
    md: {},
    lg: { trigger: { base: { minHeight: '3rem' } } },
    xl: { trigger: { base: { minHeight: '4rem' } } },
    '2xl': { trigger: { base: { minHeight: '5rem' } } },
};

/**
 * The menu surface: square, one step up the layer ramp (Carbon's $layer-01 —
 * flyouts never sit on the page background), a faint shadow as the secondary
 * depth cue — no hairline.
 */
const menuSurface: CssProps = {
    padding: 'var(--space-xs) 0',
    minWidth: '12rem',
    border: 'none',
    borderRadius: 'var(--radius-box)',
    background: 'var(--color-base-200)',
    color: 'var(--color-base-content)',
    boxShadow: 'var(--shadow-md)',
    fontFamily: 'var(--font-sans)',
};

/** A menu option row — full-bleed against the popup's zero inline padding. */
const menuItem: CssProps = {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-sm)',
    minHeight: '2.5rem',
    padding: '0 var(--space-md)',
    fontSize: 'var(--text-sm)',
    letterSpacing: 'var(--tracking-wide)',
    borderRadius: 'var(--radius-selector)',
    cursor: 'pointer',
    outline: 'none',
    transition: motion('background'),
};

// ── Shared field language ─────────────────────────────────────────────────
/**
 * Carbon's field-01: a text-entry surface is a layer fill with a single
 * assertive bottom stroke ($border-strong — deliberately darker than the
 * hairline, it IS the field's chrome) — no side chrome, square corners.
 */
const field01: CssProps = {
    background: 'var(--color-base-200)',
    border: 'none',
    borderBlockEnd: 'var(--border) solid var(--carbon-border-strong)',
    borderRadius: 'var(--radius-field)',
};

/**
 * Every field-01 surface hovers the same way: a background rebind to
 * $field-hover — a token, not a filter, so the direction is right in both
 * schemes (darker on white, lighter on g100) and the text is untouched.
 */
const fieldHover: Record<string, CssProps> = {
    hover: { background: 'var(--carbon-field-hover)' },
};

/** Carbon's label-01: small, wide-tracked, secondary-ink form labels. */
const fieldLabel: CssProps = {
    fontSize: 'var(--text-xs)',
    letterSpacing: 'var(--tracking-wide)',
    lineHeight: 'var(--leading-tight)',
    color: 'color-mix(in oklab, var(--color-base-content) 78%, transparent)',
};

/**
 * The slider thumb's focus treatment: the 2px ring plus a base-100 gap so it
 * stays discernible on the base-content thumb in both schemes, as inset
 * shadows because a native thumb pseudo has no outline box to inset. The
 * idle value keeps the same two-layer shape so the ring fades rather than
 * snapping in.
 */
const thumbRing = 'inset 0 0 0 2px var(--carbon-focus), inset 0 0 0 4px var(--color-base-100)';
const thumbRingIdle = 'inset 0 0 0 2px transparent, inset 0 0 0 4px transparent';

// ── Tabs ──────────────────────────────────────────────────────────────────
/**
 * A list that holds a `Tabs.Indicator` (#283): the line tab's 2px underline
 * slides between tabs, so the active tab hands its own to it — otherwise it
 * would snap into place under the moving one.
 */
const TABS_WITH_INDICATOR = '[data-scope="tabs"][data-part="list"]:has([data-scope="tabs"][data-part="indicator"])';

export const tabs: RecipeInput = {
    component: 'tabs',
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' },
        },
        list: {
            base: {
                display: 'flex',
                // The row's own scroll box (#45), Pagination's and Stats'
                // answer: a row of labels wider than its column scrolls
                // instead of pushing the page sideways. No ring room — the
                // tab's focus ring is drawn inset. The rule under the row is
                // an inset shadow rather than a border: a scroll box clips at
                // its padding box, so a tab pulled down over a border would
                // lose the bottom of its underline. Painted inside, the tab's
                // 2px underline covers it exactly as it covered the border.
                overflowX: 'auto',
                boxShadow: 'inset 0 calc(-1 * var(--border)) 0 var(--carbon-line)',
                // The indicator's containing block: `--tabs-indicator-*` are
                // offsets from this padding box, in its scrolled content.
                position: 'relative',
            },
            at: {
                // Forced colours drop every box-shadow, which would take the
                // rule with it. There it is a real border again, recoloured to
                // the system's; the tab no longer overlaps it, so the scroll
                // box clips nothing.
                'forced-colors': { base: { borderBlockEnd: 'var(--border) solid CanvasText' } },
            },
        },
        tab: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                background: 'transparent',
                border: 'none',
                // Carbon's line tab: the 2px underline is always drawn, only
                // its colour changes — selection never shifts the label.
                borderBlockEnd: '2px solid transparent',
                minHeight: '2.5rem',
                padding: '0 var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-tight)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
                cursor: 'pointer',
                transition: motion('background, border-color, color'),
            },
            states: {
                hover: { background: 'var(--color-base-200)', color: 'var(--color-base-content)' },
                active: {
                    color: 'var(--color-base-content)',
                    fontWeight: 'var(--weight-semibold)',
                    borderBlockEndColor: 'var(--carbon-interactive)',
                },
                inactive: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
                [`${TABS_WITH_INDICATOR} &[data-state="active"]`]: { borderBlockEndColor: 'transparent' },
            },
        },
        // The line tab's underline, sliding to the active tab's box. A
        // border rather than a fill, so forced colours keep it.
        indicator: {
            base: {
                position: 'absolute',
                boxSizing: 'border-box',
                pointerEvents: 'none',
                insetInlineStart: 'var(--tabs-indicator-inset-inline-start)',
                insetBlockStart: 'calc(var(--tabs-indicator-inset-block-start) + var(--tabs-indicator-block-size) - 2px)',
                inlineSize: 'var(--tabs-indicator-inline-size)',
                blockSize: '2px',
                borderBlockEnd: '2px solid var(--carbon-interactive)',
                transition: motion('inset-inline-start, inset-block-start, inline-size, block-size'),
            },
            selectors: {
                // A vertical list: the bar runs down the tab's inline-end
                // edge instead.
                '&[data-orientation="vertical"]': {
                    insetInlineStart: 'calc(var(--tabs-indicator-inset-inline-start) + var(--tabs-indicator-inline-size) - 2px)',
                    insetBlockStart: 'var(--tabs-indicator-inset-block-start)',
                    inlineSize: '2px',
                    blockSize: 'var(--tabs-indicator-block-size)',
                    borderBlockEnd: 'none',
                    borderInlineEnd: '2px solid var(--carbon-interactive)',
                },
            },
            at: { 'reduced-motion': { base: { transition: 'none' } } },
        },
        // The tab's optional text wrapper (#530), which the indicator
        // measures for its content geometry: an icon beside the text sits on
        // its centre line, and the ink stays the tab's.
        'tab-label': { base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)' } },
        panel: {
            base: { fontSize: 'var(--text-sm)', color: 'var(--color-base-content)' },
            states: { active: {}, inactive: {} },
        },
    },
    variants: {
        size: {
            sm: { tab: { base: { minHeight: '2rem', padding: '0 var(--space-sm)' } } },
            // `md` is the un-attributed render: the base already IS the
            // middle step, so restating it here would be a second copy free
            // to drift. An empty entry emits no rule and keeps the base.
            md: {},
            lg: { tab: { base: { minHeight: '3rem' } } },
            // Carbon's control ramp past `lg` is the button's own — 48 → 64 →
            // 80 px. Every height-bearing scope in this package continues on
            // it, so the declared five steps are five steps everywhere (#258).
            xl: { tab: { base: { minHeight: '4rem' } } },
            '2xl': { tab: { base: { minHeight: '5rem' } } },
        },
    },
};

// ── Collapsible ───────────────────────────────────────────────────────────
export const collapsible: RecipeInput = withNonNative({
    component: 'collapsible',
    targets: disclosureExit('collapsible'),
    parts: {
        root: withPresence(disclosurePresence, {
            // A standalone accordion row: hairlines above and below, the
            // layer underneath showing through — Carbon depth is lines, not
            // shadows.
            base: {
                borderBlockStart: 'var(--border) solid var(--carbon-line)',
                borderBlockEnd: 'var(--border) solid var(--carbon-line)',
                borderRadius: 'var(--radius-box)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
            },
            states: { open: {}, closed: {} },
        }),
        trigger: disclosureTrigger,
        indicator: disclosureIndicator,
        panel: disclosurePanel,
    },
    variants: { size: disclosureSizes },
});

// ── Switch ────────────────────────────────────────────────────────────────
export const switchRecipe: RecipeInput = {
    component: 'switch',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--switch-width': 'The track width.',
            '--switch-height': 'The track height; the thumb is sized from it.',
        },
    },
    /** Carbon's Toggle: 48 × 24 at the default size, a 3px thumb inset. */
    tokens: {
        '--switch-width': 'calc(var(--size-selector) * 12)',
        '--switch-height': 'calc(var(--size-selector) * 6)',
        '--switch-pad': 'calc(var(--size-selector) * 0.75)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
            },
            states: {
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {},
                unchecked: {},
            },
        },
        control: {
            // The one place Carbon rounds a corner: the toggle is a pill.
            // The off track is the assertive mid-gray ($toggle-off), so the
            // base-100 thumb stays clearly visible on it in both schemes.
            base: {
                display: 'inline-block',
                position: 'relative',
                width: 'var(--switch-width)',
                height: 'var(--switch-height)',
                borderRadius: '9999px',
                background: 'var(--carbon-border-strong)',
                transition: motion('background'),
            },
            states: {
                checked: { background: 'var(--carbon-toggle-on)' },
                unchecked: {},
                disabled: {},
                // Carbon marks an invalid control the way it marks a focused
                // one — an inset 2px rule — in danger rather than focus blue.
                // Same declaration its fields already use.
                invalid: { outline: '2px solid var(--carbon-danger)', outlineOffset: '-2px' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { filter: 'brightness(0.8)' },
            },
            at: {
                // The track is background paint only, and forced colours
                // revalue every author background to Canvas — so the toggle
                // had no edge at all there (#189). A CanvasText rule is the
                // one edge the mode keeps; border-box holds the outer size,
                // and the thumb's inset below gives back the pixel.
                'forced-colors': { base: { border: '1px solid CanvasText', boxSizing: 'border-box' } },
            },
        },
        thumb: {
            base: {
                position: 'absolute',
                top: 'var(--switch-pad)',
                insetInlineStart: 'var(--switch-pad)',
                width: 'calc(var(--switch-height) - var(--switch-pad) * 2)',
                height: 'calc(var(--switch-height) - var(--switch-pad) * 2)',
                borderRadius: '9999px',
                background: 'var(--color-base-100)',
                transition: motion('transform'),
                // The anchor is logical, so the travel has to be too — and
                // `transform` has no logical form, so the direction is carried by
                // a value the RTL rule below can rebind. Half of this is worse
                // than neither: a logical anchor with a physical travel starts the
                // thumb at the reading end and then moves it further that way,
                // off the track.
                '--switch-thumb-dir': '1',
            },
            states: {
                checked: { transform: 'translateX(calc(var(--switch-thumb-dir) * (var(--switch-width) - var(--switch-height))))' },
                unchecked: {},
            },
            selectors: { [`&${rtl}`]: { '--switch-thumb-dir': '-1' } },
            at: {
                // A base-100 thumb on a forced Canvas track is Canvas on
                // Canvas (#189). Opt the thumb out of forcing and paint it in
                // system colours: CanvasText at rest, Highlight once checked,
                // so on and off differ by more than position. The inset is
                // measured from the padding box, so it drops by the track's
                // forced 1px border to stay centred.
                'forced-colors': {
                    base: {
                        forcedColorAdjust: 'none',
                        background: 'CanvasText',
                        top: 'calc(var(--switch-pad) - 1px)',
                        insetInlineStart: 'calc(var(--switch-pad) - 1px)',
                    },
                    states: { checked: { background: 'Highlight' } },
                    // A disabled switch draws in GrayText, the forced palette's
                    // own disabled ink, not full-strength ink faded by an
                    // author opacity the user's theme cannot style. Keyed off
                    // the control's flag, which outranks `checked`.
                    selectors: { '[data-scope="switch"][data-part="control"][data-disabled] &': { background: 'GrayText' } },
                },
            },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', letterSpacing: 'var(--tracking-wide)' },
            states: { checked: {}, unchecked: {}, disabled: {} },
        },
    },
    variants: {
        /** Carbon ships default and small toggles; `lg` extends the ramp's shape. */
        size: {
            sm: { root: { base: { '--switch-width': 'calc(var(--size-selector) * 8)', '--switch-height': 'calc(var(--size-selector) * 4)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step.
            md: {},
            lg: { root: { base: { '--switch-width': 'calc(var(--size-selector) * 14)', '--switch-height': 'calc(var(--size-selector) * 7)' } } },
            // The 2:1 track holds at every step, so the two upper ones scale
            // both axes together (#258).
            xl: { root: { base: { '--switch-width': 'calc(var(--size-selector) * 18)', '--switch-height': 'calc(var(--size-selector) * 9)' } } },
            '2xl': { root: { base: { '--switch-width': 'calc(var(--size-selector) * 24)', '--switch-height': 'calc(var(--size-selector) * 12)' } } },
        },
    },
    // The visible ring lives on `control`; the <label> root only groups the
    // control and its text. Declared rather than left implicit so the
    // delegation reads as a decision.
    skipStates: { root: ['focus-visible'] },
};

// ── Dialog ────────────────────────────────────────────────────────────────
/**
 * The size axis for the four ghost overlay triggers (#321). Dialog, popover,
 * tooltip and menu carry `data-size` on the TRIGGER — the anatomy's carrier
 * part. Their popups mirror it (#514, `mirrorsAxes`), but Carbon sizes a
 * surface by its content, not by the button that opened it, so size means
 * the control itself. The ramp is the Button's
 * verbatim, including its anchor: `ghostTrigger` rests at Carbon's 48px
 * `lg`, exactly as the button does, so `lg` is the empty entry and `md`
 * SHRINKS the un-attributed render — and, past `lg`, the tall steps top-align
 * their label the way Carbon's expressive buttons do. (There is no colour
 * axis to wire: `roles: {}`, and `kind` stays Button-only by #183.)
 */
const overlayTriggerSizes: Record<string, Record<string, PartStyles>> = {
    sm: { trigger: { base: { minHeight: '2rem' } } },
    md: { trigger: { base: { minHeight: '2.5rem' } } },
    lg: {},
    xl: { trigger: { base: { minHeight: '4rem', alignItems: 'flex-start', paddingTop: 'var(--space-md)' } } },
    '2xl': { trigger: { base: { minHeight: '5rem', alignItems: 'flex-start', paddingTop: 'var(--space-md)' } } },
};

export const dialog: RecipeInput = {
    component: 'dialog',
    parts: {
        trigger: ghostTrigger,
        // Carbon's Modal: a square card sliding down from above the centre,
        // on the $layer-01 step so it separates from the page in both
        // schemes; depth from the scrim and the shadow ramp — never a border.
        popup: withPresence(popupPresence('translateY(-16px)'), {
            base: {
                width: 'calc(100% - 2rem)',
                maxWidth: '36rem',
                maxHeight: 'calc(100% - 2rem)',
                // The popup owns no padding: each region carries its own, so
                // the footer's button bar can reach the edges (below).
                padding: '0',
                border: 'none',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                boxShadow: 'var(--shadow-xl)',
                fontFamily: 'var(--font-sans)',
            },
            states: { open: {}, closed: {} },
        }),
        backdrop: {
            // Carbon's overlay: gray-100 at half strength. Achromatic alpha —
            // a scrim, not palette.
            base: {
                background: 'oklch(0% 0 0 / 0.5)',
                opacity: '0',
                transition: 'opacity var(--duration-normal) var(--ease-standard), '
                    + 'display var(--duration-normal) allow-discrete, '
                    + 'overlay var(--duration-normal) allow-discrete',
            },
            states: { open: { opacity: '1' }, closed: {} },
            at: {
                'starting-style': { states: { open: { opacity: '0' } } },
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
        title: {
            base: {
                margin: '0',
                // Inline-end clearance ≥ the 3rem close button parked in the
                // corner, so a long title never runs under its hit area.
                padding: 'var(--space-md) calc(var(--space-2xl) + var(--space-sm)) var(--space-md) var(--space-md)',
                fontSize: 'var(--text-xl)',
                // Carbon's heading-03 runs at the normal weight — hierarchy
                // comes from size, not boldness.
                fontWeight: 'var(--weight-normal)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        description: {
            base: {
                margin: '0',
                padding: '0 var(--space-md) var(--space-lg)',
                fontSize: 'var(--text-sm)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-normal)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
            },
        },
        footer: {
            // The flush button bar: full-width 64px actions splitting the row
            // evenly, square against the modal's own corners.
            base: {
                display: 'flex',
                marginBlockStart: 'var(--space-lg)',
            },
            selectors: {
                '& > *': {
                    flex: '1 1 0',
                    minHeight: '4rem',
                    margin: '0',
                    borderRadius: '0',
                },
            },
        },
        /**
         * Carbon's modal has two dismisses — the corner ✕ and a labelled
         * action in the footer bar — and zero's anatomy has one `close` part
         * for both. So the recipe cannot pick by name; it picks by *where the
         * consumer put it*, which is the only signal the contract carries and
         * happens to be exactly the distinction Carbon draws.
         *
         * The ghost icon box is the shared base — one hover wash, one press
         * wash, one ring, whichever job the close is doing.
         */
        close: (() => {
            const shared = ghostIconButton('3rem');
            return {
                ...shared,
                selectors: {
                    ...shared.selectors,
                    // The corner ✕: the close the popup owns directly. The
                    // popup (fixed, top layer) is its containing block, so no
                    // wrapper is needed. Unconditional `position: absolute`
                    // here is what pulled a footer close out of flow and
                    // stacked it on top of this one — with the footer then
                    // collapsing to 0px, which made Carbon's own two footer
                    // rules unreachable (#257).
                    '[data-scope="dialog"][data-part="popup"] > &': {
                        position: 'absolute',
                        insetBlockStart: '0',
                        insetInlineEnd: '0',
                    },
                    // The footer action: it stays in flow and joins the flush
                    // button bar above, which already gives it the 64px height
                    // and an equal share of the row. What it drops is the ✕'s
                    // square — a labelled action is as wide as the bar allows,
                    // with Carbon's leading-aligned label rather than a
                    // centred glyph.
                    '[data-scope="dialog"][data-part="footer"] > &': {
                        width: 'auto',
                        height: 'auto',
                        justifyContent: 'flex-start',
                        padding: '0 var(--space-md)',
                        fontFamily: 'var(--font-sans)',
                        fontSize: 'var(--text-sm)',
                        letterSpacing: 'var(--tracking-wide)',
                    },
                },
            };
        })(),
        // The alertdialog's least-destructive action: the footer shape of the
        // ghost close, in flow — Carbon's secondary modal action.
        cancel: (() => {
            const shared = ghostIconButton('3rem');
            return {
                ...shared,
                base: {
                    ...shared.base,
                    width: 'auto',
                    height: 'auto',
                    justifyContent: 'flex-start',
                    padding: '0 var(--space-md)',
                    fontFamily: 'var(--font-sans)',
                    fontSize: 'var(--text-sm)',
                    letterSpacing: 'var(--tracking-wide)',
                },
            };
        })(),
    },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

// ── Popover ───────────────────────────────────────────────────────────────
/**
 * Carbon's popover `caret` (#279): a small wedge of the surface it hangs
 * from — 0.5rem, so the tip stands about 6px proud, Carbon's caret height.
 * Popover and tooltip take it, as Carbon's do. Carbon's menus have no
 * caret, so this skin paints no `Menu.Arrow`: the part renders, empty and
 * unstyled, and the menu keeps its flush surface.
 */
const caret = (scope: string, paint: CssProps): PartStyles =>
    popupArrow(scope, { size: '0.5rem', paint });

export const popover: RecipeInput = {
    component: 'popover',
    parts: {
        trigger: ghostTrigger,
        // The one floating surface that carries a hairline: a popover sits on
        // the same layer language as a card, so it gets the line AND the
        // shadow.
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: {
                padding: 'var(--space-md)',
                minWidth: '14rem',
                border: 'var(--border) solid var(--carbon-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                boxShadow: 'var(--shadow-lg)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-normal)',
            },
            states: { open: {}, closed: {} },
            selectors: popupArrowHost('popover'),
        }),
        title: {
            base: {
                margin: '0 0 var(--space-sm)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
            },
        },
        // helper-text: the secondary ink, body-compact.
        description: {
            base: {
                margin: '0 0 var(--space-sm)',
                fontSize: 'var(--text-sm)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
            },
        },
        arrow: caret('popover', {
            background: 'var(--color-base-100)',
            border: 'var(--border) solid var(--carbon-line)',
        }),
        close: ghostIconButton('2rem'),
    },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

// ── Tooltip ───────────────────────────────────────────────────────────────
export const tooltip: RecipeInput = {
    component: 'tooltip',
    parts: {
        // `ghostTrigger`, minus its press rule and with `cursor: help`.
        // Dialog, popover and menu take the helper whole; tooltip takes
        // everything about it except the two things that do not apply — the
        // anatomy declares no `pressed` flag, so `&[data-pressed]` here could
        // only ever be a rule the runtime never satisfies, and the pointer
        // says "explain" because nothing opens.
        trigger: {
            ...ghostTrigger,
            base: { ...ghostTrigger.base, cursor: 'help' },
            selectors: {},
        },
        // Inverted — the one surface that swaps the scheme: background-inverse
        // under text-inverse ink. Carbon tooltips fade in place, no travel.
        popup: withPresence(popupPresence('none'), {
            base: {
                padding: 'var(--space-sm) var(--space-md)',
                maxWidth: '18rem',
                background: 'var(--color-base-content)',
                color: 'var(--color-base-100)',
                border: 'none',
                borderRadius: 'var(--radius-field)',
                boxShadow: 'var(--shadow-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-normal)',
            },
            states: { open: {}, closed: {} },
            selectors: popupArrowHost('tooltip'),
        }),
        arrow: caret('tooltip', { background: 'var(--color-base-content)', border: 'none' }),
    },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

// ── HoverCard ─────────────────────────────────────────────────────────────
/**
 * Carbon's inline `Link` opening its popover. The trigger is running text in
 * `$link-primary` (`--carbon-interactive`), underlined as Carbon's inline
 * link is, with the focus outline drawn outside rather than inset (a link
 * has no box to inset into). The card is the popover's surface — hairline
 * and shadow, the caret — verbatim. Size moves the link's type (Carbon's
 * sm/md/lg link sizes), wired on every step of the declared ramp; there is
 * no colour axis here.
 */
export const hoverCard: RecipeInput = {
    component: 'hover-card',
    parts: {
        trigger: {
            base: {
                color: 'var(--carbon-interactive)',
                textDecoration: 'underline',
                textUnderlineOffset: '0.15em',
                cursor: 'pointer',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { textDecorationThickness: '2px' },
                open: { textDecorationThickness: '2px' },
                closed: {},
                'focus-visible': {
                    outline: '2px solid var(--carbon-focus)',
                    outlineOffset: '1px',
                },
            },
        },
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: {
                padding: 'var(--space-md)',
                maxWidth: '20rem',
                border: 'var(--border) solid var(--carbon-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                boxShadow: 'var(--shadow-lg)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-normal)',
            },
            states: { open: {}, closed: {} },
            selectors: popupArrowHost('hover-card'),
        }),
        arrow: caret('hover-card', {
            background: 'var(--color-base-100)',
            border: 'var(--border) solid var(--carbon-line)',
        }),
    },
    variants: {
        size: {
            sm: { trigger: { base: { fontSize: 'var(--text-xs)' } } },
            md: { trigger: { base: { fontSize: 'var(--text-sm)' } } },
            lg: {},
            xl: { trigger: { base: { fontSize: 'var(--text-md)' } } },
            '2xl': { trigger: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

// ── Menu ──────────────────────────────────────────────────────────────────
export const menu: RecipeInput = {
    component: 'menu',
    parts: {
        trigger: ghostTrigger,
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: menuSurface,
            states: { open: {}, closed: {} },
        }),
        item: {
            base: menuItem,
            states: {
                // The ink wash, not a layer step — the popup already sits on
                // base-200, so a base-200 highlight would be invisible.
                highlighted: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
            },
        },
        // The stateful rows are the item, unchanged; the mark column in front
        // carries the state as a tick in the row's own ink.
        'checkbox-item': {
            base: menuItem,
            states: {
                highlighted: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
            },
        },
        'radio-item': {
            base: menuItem,
            states: {
                highlighted: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
            },
        },
        'item-indicator': {
            base: {
                width: '1em',
                flexShrink: '0',
                fontSize: 'var(--text-xs)',
                lineHeight: '1',
            },
            states: { checked: {}, unchecked: {} },
            selectors: {
                '&[data-state="checked"]::after': { content: '"\\2713"' },
            },
        },
        // The item look, plus a chevron and an `open` state that keeps it
        // visually active after focus moves into the submenu.
        'sub-trigger': {
            base: menuItem,
            states: {
                open: { background: layerHover },
                closed: {},
                highlighted: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                // A submenu opens toward the reading end, so the chevron that
                // announces it has to point that way. `\203A` points right in
                // every writing direction; `\2039` is its mirror, and the swap
                // agrees with the side `Menu.tsx` itself resolves from `:dir()`.
                '&::after': { content: '"\\203A"', marginInlineStart: 'auto', opacity: '0.6' },
                [`&${rtl}::after`]: { content: '"\\2039"' },
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
            },
        },
        // The same surface, entering from the side it attaches on.
        'sub-popup': withPresence(popupPresence('translateX(-4px)'), {
            base: menuSurface,
            states: { open: {}, closed: {} },
        }),
        'context-trigger': {
            base: {},
            states: { open: {}, closed: {}, disabled: {} },
        },
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-xs) var(--space-md)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
        },
        // Carbon's menu shortcut: helper-text ink at the row's trailing edge.
        shortcut: {
            base: {
                marginInlineStart: 'auto',
                paddingInlineStart: 'var(--space-md)',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
        },
        separator: {
            base: {
                height: 'var(--border)',
                margin: 'var(--space-xs) 0',
                background: 'var(--carbon-line)',
            },
        },
    },
    // The context surface is the consumer's own box — this recipe declares it
    // only to name the part, and deliberately leaves its ring to whatever the
    // app draws around that content.
    skipStates: { 'context-trigger': ['focus-visible'] },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

// Carbon's header menu bar: a flush layer-01 strip, square, no frame.
export const menubar: RecipeInput = {
    component: 'menubar',
    parts: {
        root: {
            base: {
                display: 'flex',
                alignItems: 'stretch',
                gap: '0',
                minBlockSize: '3rem',
                width: 'max-content',
                maxWidth: '100%',
                flexWrap: 'wrap',
                background: 'var(--color-base-200)',
                borderRadius: 'var(--radius-box)',
                fontFamily: 'var(--font-sans)',
            },
            // The triggers fade themselves.
            states: { disabled: {} },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column' },
            },
        },
    },
    variants: {
        // Carbon's field heights (32/40/48/64/80px): the bar is as tall as
        // the controls of its size, and the triggers stretch to fill it.
        size: {
            sm: { root: { base: { minBlockSize: '2rem' } } },
            md: { root: { base: { minBlockSize: '2.5rem' } } },
            lg: {},
            xl: { root: { base: { minBlockSize: '4rem' } } },
            '2xl': { root: { base: { minBlockSize: '5rem' } } },
        },
    },
};

// ── Field ─────────────────────────────────────────────────────────────────
export const field: RecipeInput = {
    component: 'field',
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-sm)',
                fontFamily: 'var(--font-sans)',
            },
        },
        label: {
            // Carbon's label-01: 12px, regular weight, wide tracking, muted.
            base: {
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 65%, transparent)',
            },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
            selectors: {
                '&[data-required]::after': { content: '" *"', color: 'var(--carbon-danger)' },
            },
        },
        description: {
            base: {
                margin: '0',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 65%, transparent)',
            },
        },
        error: {
            base: {
                margin: '0',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'var(--carbon-danger)',
            },
        },
    },
    variants: {
        // A field wrapper has no control height to ramp, so size moves what
        // it does own: label-01's 12px is Carbon's fixed caption at the
        // resting steps (`sm` only tightens the stack), and the wide steps
        // scale the three text parts together — the `expressive` move.
        size: {
            sm: { root: { base: { gap: 'var(--space-xs)' } } },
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
            '2xl': {
                label: { base: { fontSize: 'var(--text-lg)' } },
                description: { base: { fontSize: 'var(--text-lg)' } },
                error: { base: { fontSize: 'var(--text-lg)' } },
            },
        },
    },
    skipStates: { label: ['invalid', 'required'], error: ['invalid'] },
};

/**
 * Fieldset (#285), Carbon's `cds--fieldset`: no frame, no padding, and a
 * legend set as the `cds--label` caption — label-01's 12px, wide tracking,
 * muted ink — with the same 8px under it a form item's label has.
 * `min-inline-size: 0` undoes the UA's `min-content`. Danger ink on invalid;
 * no colour axis to wire (`roles: {}`).
 */
export const fieldset: RecipeInput = {
    component: 'fieldset',
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-md)',
                minInlineSize: '0',
                margin: '0',
                padding: '0',
                border: 'none',
                fontFamily: 'var(--font-sans)',
            },
        },
        legend: {
            base: {
                padding: '0',
                marginBlockEnd: 'var(--space-sm)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 65%, transparent)',
            },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--carbon-danger)' },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { gap: 'var(--space-sm)' } } },
            // `md` is the un-attributed render.
            md: {},
            lg: { legend: { base: { fontSize: 'var(--text-sm)' } } },
            xl: { legend: { base: { fontSize: 'var(--text-md)' } } },
            '2xl': { legend: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

/**
 * Carbon's $support-success, deepened toward the page ink by the same
 * scheme-aware mix — it darkens on white and lightens on g100.
 *
 * `--carbon-toggle-on` IS that green (green-50 / green-40), but raw it measures
 * 2.58:1 against Progress's own base-300 track on white, and a finished bar has
 * to be seen against the track it replaces. At 85% it reads 3.37:1 on white and
 * 5.18:1 on g100, hue intact.
 */
const successFill = 'color-mix(in oklab, var(--carbon-toggle-on) 85%, var(--color-base-content))';

/**
 * Progress's resting fill: the interactive blue, deepened by the same
 * scheme-aware mix — darker on white, lighter on g100.
 *
 * Same reason as `successFill`, and the same 2.95:1 `pressedInteractiveInk`
 * was introduced for: raw `--carbon-interactive` on Progress's own base-300
 * track measures 2.95:1 on g100, so a bar at 40% reads as a bar at 0% for
 * anyone who cannot resolve that step. At 85% it reads 3.64:1 on g100 and
 * 5.15:1 on white, hue intact (#228). Carbon's own g100 pairs blue-50 on
 * gray-70 and lands at 2.51:1 — the one place this package deepens rather
 * than transcribes, for the same reason it deepens the finished bar.
 */
const rangeFill = 'color-mix(in oklab, var(--carbon-interactive) 85%, var(--color-base-content))';

// ─────────────────────────────────────────────────────────────────────────────
// 2. NEW HELPER — immediately above `export const checkbox`
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The checkbox mark's glyph fallback, for the two renders where a filled box
 * cannot be relied on: forced colors (author fills are replaced by the forced
 * palette) and print (`print-color-adjust: economy` drops backgrounds, and an
 * inverse-ink mark on a dropped fill is white on white).
 *
 * It neutralises the geometry rather than layering on top of it — the flat
 * `states` rules carry the stroke lengths, so the override has to restate them
 * or a 65%-wide box would still be forced around a text glyph. `ink` is the
 * one thing the two renders disagree on: forced colors wants a system colour,
 * print wants the page's own ink.
 */
const markGlyphFallback = (ink: string): PartStyles => ({
    base: {
        position: 'static',
        width: 'auto',
        height: 'auto',
        border: '0',
        rotate: 'none',
        opacity: '1',
        color: ink,
        fontSize: 'calc(var(--checkbox-size) * 0.75)',
        lineHeight: 'var(--leading-none)',
        transition: 'none',
    },
    states: {
        checked: { width: 'auto', height: 'auto', opacity: '1' },
        indeterminate: {
            inset: 'auto',
            width: 'auto',
            height: 'auto',
            opacity: '1',
            borderLeftWidth: '0',
            rotate: 'none',
        },
    },
    selectors: {
        '&[data-state="checked"]::after': { content: '"\\2713"' },
        '&[data-state="indeterminate"]::after': { content: '"\\2212"' },
    },
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. REPLACES `export const checkbox`
// ─────────────────────────────────────────────────────────────────────────────

export const checkbox: RecipeInput = {
    component: 'checkbox',
    /** Carbon's 16px control; checked is a base-content fill, base-100 check. */
    tokens: {
        '--checkbox-size': 'calc(var(--size-selector) * 4)',
        /**
         * The mark's stroke. Carbon's check is 2px at every control size — the
         * ramp moves the box, never the stroke — so this is a literal, not a
         * fraction of `--checkbox-size`.
         */
        '--checkbox-mark-stroke': '2px',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                fontFamily: 'var(--font-sans)',
                cursor: 'pointer',
            },
            states: {
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {},
                unchecked: {},
                indeterminate: {},
            },
        },
        control: {
            base: {
                // `position: relative` is load-bearing: the mark is anchored
                // by its own corner rather than centred, so it can grow out
                // of that corner without swimming (see `indicator`).
                display: 'inline-flex',
                position: 'relative',
                alignItems: 'center',
                justifyContent: 'center',
                width: 'var(--checkbox-size)',
                height: 'var(--checkbox-size)',
                border: 'var(--border) solid var(--color-base-content)',
                borderRadius: 'var(--radius-selector)',
                background: 'transparent',
                transition: motion('background, border-color'),
            },
            states: {
                checked: { background: 'var(--color-base-content)' },
                indeterminate: { background: 'var(--color-base-content)' },
                unchecked: {},
                invalid: { borderColor: 'var(--carbon-danger)' },
                disabled: {},
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { filter: 'brightness(0.8)' },
            },
        },
        /**
         * Carbon's mark, geometry rather than a font glyph: an L of two 2px
         * borders rotated −45°, which is what `_checkbox.scss` draws. One
         * element covers both marks — `indeterminate` straightens the rotation
         * and drops the short arm, so the check *unfolds* into Carbon's 2px
         * bar instead of swapping symbols.
         *
         * Anchored at the L's corner (`bottom`/`left`, `transform-origin:
         * bottom left`) so the two arms *draw* out of the vertex: the short
         * arm at fast-01, the long arm following one fast-01 later at
         * fast-02. Percentages are of the control's box, so the whole mark
         * rides the size ramp with no per-step values.
         *
         * Physical `left`/`bottom`, not logical: a checkmark is not mirrored
         * in RTL, and Carbon does not mirror it either.
         */
        indicator: {
            base: {
                position: 'absolute',
                boxSizing: 'border-box',
                left: '38%',
                bottom: '27%',
                width: '0',
                height: '0',
                opacity: '0',
                color: 'var(--color-base-100)',
                borderLeft: 'var(--checkbox-mark-stroke) solid currentColor',
                borderBottom: 'var(--checkbox-mark-stroke) solid currentColor',
                rotate: '-45deg',
                transformOrigin: 'bottom left',
                // The delay in the `width` slot is a token, so reduced motion
                // collapses it with everything else — `reducedMotionBlock`
                // rewrites every declared duration, delays included.
                //
                // Accepted cost: `width`, `height`, `inset` and
                // `border-left-width` are all on the layout path, so the draw-on
                // dirties layout every frame where daisy's `clip-path` and
                // material's `scale` stay on the compositor. It buys the thing
                // this mark is for — the check *unfolding* into Carbon's bar,
                // one element, no cross-fade — and the arms are borders, which
                // `scale` would thin. Fine for a 16px control; worth knowing
                // before a thousand of them share a scroll container.
                transition: 'height var(--duration-fast) var(--ease-decelerate), '
                    + 'width var(--duration-normal) var(--ease-decelerate) var(--duration-fast), '
                    + 'opacity var(--duration-fast) var(--ease-standard), '
                    + 'rotate var(--duration-normal) var(--ease-standard), '
                    + 'inset var(--duration-normal) var(--ease-standard), '
                    + 'border-left-width var(--duration-fast) var(--ease-standard)',
            },
            states: {
                // Carbon's 0.65rem × 0.3125rem check on a 1rem control.
                checked: { width: '65%', height: '31%', opacity: '1' },
                // The bar: no short arm, no rotation, centred on the box —
                // `50%` minus half a stroke, since the stroke is the height.
                indeterminate: {
                    left: '25%',
                    bottom: 'calc(50% - var(--checkbox-mark-stroke) / 2)',
                    width: '50%',
                    height: '0',
                    opacity: '1',
                    borderLeftWidth: '0',
                    rotate: '0deg',
                },
                // `unchecked` IS the base: both arms at zero length, faded out.
                unchecked: {},
            },
            at: {
                'forced-colors': markGlyphFallback('CanvasText'),
                // The other medium a background-painted mark vanishes in. Same
                // preference tier as `forced-colors`, so it lands after the
                // flat state rules it replaces.
                // `--print-ink`, not `--color-base-content`: the latter is
                // white under a dark theme, so it printed white on white (#233).
                print: markGlyphFallback('var(--print-ink)'),
            },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', letterSpacing: 'var(--tracking-wide)' },
            states: { checked: {}, unchecked: {}, indeterminate: {}, disabled: {} },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 3.5)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step.
            md: {},
            lg: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 5)' } } },
            xl: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 6.5)' } } },
            '2xl': { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 8)' } } },
        },
    },
    // The visible ring lives on `control`; the <label> root only groups the
    // control and its text. Declared rather than left implicit so the
    // delegation reads as a decision.
    skipStates: { root: ['focus-visible'] },
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. REPLACES `export const progress`  (keep the `// ── Progress ──` banner)
// ─────────────────────────────────────────────────────────────────────────────

// ── Radio group ───────────────────────────────────────────────────────────
export const radioGroup: RecipeInput = {
    component: 'radio-group',
    /** Carbon's 18px radio — with the toggle, the only rounded controls. */
    tokens: {
        '--radio-size': 'calc(var(--size-selector) * 4.5)',
    },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-sm)',
                fontFamily: 'var(--font-sans)',
            },
            // `invalid` paints on each `item-control`, which carries the flag
            // itself (#267) — the root only groups the items.
            states: { invalid: {}, required: {} },
        },
        label: {
            // The group legend speaks label-01, same as Field's label.
            base: {
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 65%, transparent)',
            },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        item: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                cursor: 'pointer',
            },
            states: {
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {},
                unchecked: {},
            },
        },
        'item-control': {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 'var(--radio-size)',
                height: 'var(--radio-size)',
                border: 'var(--border) solid var(--color-base-content)',
                borderRadius: '9999px',
                background: 'transparent',
            },
            states: {
                checked: {},
                unchecked: {},
                // Carbon's radio marks its error on the circle itself rather
                // than with the fields' inset rule, so this is a border and
                // not an outline.
                invalid: { borderColor: 'var(--carbon-danger)' },
                disabled: {},
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { filter: 'brightness(0.8)' },
            },
        },
        'item-indicator': {
            // Carbon's checked radio is circle + dot, both in base-content.
            base: {
                width: 'calc(var(--radio-size) / 2)',
                height: 'calc(var(--radio-size) / 2)',
                borderRadius: '9999px',
                background: 'transparent',
                transition: motion('background'),
            },
            states: {
                checked: { background: 'var(--color-base-content)' },
                unchecked: {},
            },
        },
        'item-label': {
            base: { fontSize: 'var(--text-sm)', letterSpacing: 'var(--tracking-wide)' },
            states: { checked: {}, unchecked: {}, disabled: {} },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 4)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step.
            md: {},
            lg: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 5.5)' } } },
            xl: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 7)' } } },
            '2xl': { root: { base: { '--radio-size': 'calc(var(--size-selector) * 9)' } } },
        },
    },
    // The visible ring lives on `item-control`; `item` is the <label> that
    // wraps it. Declared rather than left implicit so the delegation reads
    // as a decision.
    skipStates: { label: ['invalid', 'required'], item: ['focus-visible'] },
};

/**
 * CheckboxGroup (#282) — Carbon's checkbox group is a fieldset: a
 * label-01 legend over the stacked boxes. The boxes keep the checkbox
 * recipe; the legend speaks Field's label. No colour axis: `roles: {}`.
 */
export const checkboxGroup: RecipeInput = {
    component: 'checkbox-group',
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-xs)',
                fontFamily: 'var(--font-sans)',
            },
            // `invalid` and `readonly` paint on each box — the root only
            // lays the boxes out.
            states: { invalid: {}, required: {}, readonly: {} },
            selectors: {
                '&[data-orientation="horizontal"]': { flexDirection: 'row', flexWrap: 'wrap', columnGap: 'var(--space-md)' },
            },
        },
        label: {
            base: {
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 65%, transparent)',
            },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
            selectors: {
                '&[data-required]::after': { content: '" *"', color: 'var(--carbon-danger)' },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { gap: 'var(--space-2xs)' } } },
            md: {},
            lg: { label: { base: { fontSize: 'var(--text-sm)' } } },
            xl: { label: { base: { fontSize: 'var(--text-md)' } } },
            '2xl': { label: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
    skipStates: { label: ['invalid'] },
};

export const progress: RecipeInput = {
    component: 'progress',
    /** Carbon's 4px bar — the size ramp only rebinds the thickness. */
    tokens: { '--progress-track-size': '0.25rem' },
    parts: {
        /**
         * `complete` also draws Carbon's status mark — the same 2px L the
         * checkbox draws, in the same success green, at the end of the label
         * row where Carbon's ProgressBar puts its finished icon. Colour alone
         * carried completion before, and a hue swap is the one signal a
         * colour-blind reader may not get; the mark is geometry, so it does
         * not depend on the hue landing.
         *
         * It hangs off `label` rather than `root` — every row below the label
         * is optional, so the root's own top-right corner is the track's on a
         * label-less Progress and the mark would land on the bar.
         */
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', width: '100%' },
            states: { loading: {}, complete: {}, indeterminate: {} },
            selectors: {
                '& [data-part="label"]::after': {
                    content: '""',
                    position: 'absolute',
                    top: '50%',
                    insetInlineEnd: '0',
                    boxSizing: 'border-box',
                    width: 'calc(var(--text-xs) * 0.7)',
                    height: 'calc(var(--text-xs) * 0.35)',
                    borderLeft: `2px solid ${successFill}`,
                    borderBottom: `2px solid ${successFill}`,
                    rotate: '-45deg',
                    // Half its own height back up for the `top: 50%` anchor,
                    // then a hair more: the rotated L's ink sits below its own
                    // box centre.
                    translate: '0 calc(-50% - var(--text-xs) * 0.12)',
                    scale: '0',
                    opacity: '0',
                    transition: 'scale var(--duration-normal) var(--ease-decelerate), '
                        + 'opacity var(--duration-fast) var(--ease-standard)',
                },
                '&[data-state="complete"] [data-part="label"]::after': { scale: '1', opacity: '1' },
            },
        },
        // `position` carries the completion mark; the inline-end gutter is
        // that mark's, so a wrapping label cannot run under it.
        label: { base: { ...fieldLabel, position: 'relative', paddingInlineEnd: 'var(--space-md)' } },
        track: {
            base: {
                width: '100%',
                height: 'var(--progress-track-size)',
                background: 'var(--color-base-300)',
                overflow: 'hidden',
            },
        },
        range: {
            base: {
                height: '100%',
                background: rangeFill,
                transition: motion('width, background'),
                '--progress-sweep-dir': '1',
            },
            selectors: { [`&${rtl}`]: { '--progress-sweep-dir': '-1' } },
            states: {
                loading: {},
                /**
                 * Carbon's finished ProgressBar recolours the fill to
                 * $support-success. There is no success *role* in this
                 * vocabulary, but there is that exact green — see
                 * `successFill`. Completion was otherwise carried only by
                 * `range`'s inline width, which no stylesheet can see.
                 */
                complete: { background: successFill },
                indeterminate: { width: '40%', animation: 'carbon-indeterminate 1.4s ease-in-out infinite' },
            },
            // A looping animation must STOP under reduced motion, not speed
            // up — which is why its duration is a literal rather than a
            // `var(--duration-*)` that would collapse to ~0.
            at: { 'reduced-motion': { states: { indeterminate: { animation: 'none', width: '100%' } } } },
        },
        'value-text': { base: { ...fieldLabel } },
    },
    variants: {
        size: {
            sm: { root: { base: { '--progress-track-size': '0.125rem' } } },
            md: {},
            lg: { root: { base: { '--progress-track-size': '0.5rem' } } },
            xl: { root: { base: { '--progress-track-size': '0.75rem' } } },
            '2xl': { root: { base: { '--progress-track-size': '1rem' } } },
        },
    },
    // Transform, not margin: no layout work per frame. The percentages are
    // of the 40%-wide bar itself — -100% hides it before the track, 250%
    // (100/40 of the track) carries it past the far edge.
    //
    // Neither `translate` nor `transform` has a logical form, so the sign is
    // carried by a value the RTL rule on `range` can rebind. Without it the
    // determinate `width`, an ordinary flow child, mirrors while the
    // indeterminate sweep of the same element does not.
    keyframes: {
        'carbon-indeterminate':
            'from { translate: calc(var(--progress-sweep-dir) * -100%) 0; } '
            + 'to { translate: calc(var(--progress-sweep-dir) * 250%) 0; }',
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// 5. REPLACES `export const ratingGroup`  (keep the `// ── Rating group ──` banner)
// ─────────────────────────────────────────────────────────────────────────────

// ── Slider ────────────────────────────────────────────────────────────────
export const slider: RecipeInput = {
    component: 'slider',
    /**
     * Slider geometry, named once. Carbon's rail is 2px and its handle 14px
     * at every size, and the resting row is the 40px control box — none of
     * which is spacing, so none of it rides `--space-*`; what the three
     * centring offsets below owe the ramp is only that they stop restating
     * these numbers as bare margins. Each is now arithmetic over the metric
     * it actually derives from (`spacing/off-ramp`, #469).
     */
    tokens: {
        // 2px, Carbon's rail — the same literal `--progress-track-size` keeps
        // and for the same reason: the ramp moves boxes, never hairlines.
        '--slider-track-size': '0.125rem',
        // 14px on the 4px mini-unit grid.
        '--slider-thumb-size': 'calc(var(--size-selector) * 3.5)',
        // The resting 40px row. `size` moves the control's own box (below)
        // and deliberately leaves the composed rail's row where it is.
        '--slider-control-size': 'calc(var(--size-selector) * 10)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', width: '100%' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        label: {
            base: { ...fieldLabel },
            states: { disabled: {} },
        },
        // A custom skin (`appearance: none`): Blink ignores thumb-pseudo
        // styling on a native slider, so Carbon's square thumb and its inset
        // focus ring could never render there. Both ring states set one
        // custom property the thumb pseudos read — vendor thumb pseudos
        // cannot share a selector list (an unrecognized selector invalidates
        // the whole rule), and the variable keeps the ring defined once per
        // engine instead of once per state per engine. The filled track
        // reads the runtime-published `--slider-percent` (set on the slider
        // root, inherited here) as a gradient stop.
        control: {
            base: {
                appearance: 'none',
                width: '100%',
                height: 'var(--slider-control-size)',
                margin: '0',
                background: 'transparent',
                cursor: 'pointer',
                outline: 'none',
                accentColor: 'var(--carbon-interactive)',
                '--slider-ring': thumbRingIdle,
                '--slider-track':
                    'linear-gradient(to right, var(--carbon-interactive) var(--slider-percent, 50%), var(--carbon-line) 0)',
            },
            states: {
                'focus-visible': { '--slider-ring': thumbRing },
                // A drag has no one-shot — the ring doubling as the held
                // feedback is the whole press treatment.
                pressed: { '--slider-ring': thumbRing },
                invalid: {
                    '--slider-track':
                        'linear-gradient(to right, var(--carbon-danger) var(--slider-percent, 50%), var(--carbon-line) 0)',
                },
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { cursor: 'not-allowed' },
            },
            selectors: {
                '&::-webkit-slider-runnable-track': {
                    height: 'var(--slider-track-size)',
                    background: 'var(--slider-track)',
                },
                '&::-webkit-slider-thumb': {
                    appearance: 'none',
                    width: 'var(--slider-thumb-size)',
                    height: 'var(--slider-thumb-size)',
                    // Centre the handle on the rail it overhangs.
                    marginTop: 'calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2)',
                    border: 'none',
                    borderRadius: 'var(--radius-selector)',
                    background: 'var(--color-base-content)',
                    boxShadow: 'var(--slider-ring)',
                    transition: 'box-shadow var(--duration-fast) var(--ease-standard)',
                },
                '&::-moz-range-track': {
                    height: 'var(--slider-track-size)',
                    background: 'var(--slider-track)',
                },
                '&::-moz-range-thumb': {
                    width: 'var(--slider-thumb-size)',
                    height: 'var(--slider-thumb-size)',
                    border: 'none',
                    borderRadius: 'var(--radius-selector)',
                    background: 'var(--color-base-content)',
                    boxShadow: 'var(--slider-ring)',
                    transition: 'box-shadow var(--duration-fast) var(--ease-standard)',
                },
            },
            at: {
                // Native rendering knows forced colors better than a custom
                // skin; the retained accentColor keeps the fallback branded.
                'forced-colors': { base: { appearance: 'auto' } },
            },
        },
        // The composed range projection (#325): Carbon's hairline rail and
        // square handle as real parts, same inks as the rebuilt control.
        track: {
            base: {
                height: 'var(--slider-track-size)',
                // Pad the rail out to the control's resting box, so the
                // composed projection occupies the same row as the native one.
                marginBlock: 'calc((var(--slider-control-size) - var(--slider-track-size)) / 2)',
                // Progress's rail, not `--carbon-line`: the audited
                // `rangeFill` pair is fill-on-base-300 (3.64:1 on g100);
                // on the lighter line grey it drops to 2.11:1.
                background: 'var(--color-base-300)',
                cursor: 'pointer',
            },
            states: { readonly: { cursor: 'default' }, disabled: { cursor: 'not-allowed' } },
        },
        range: {
            base: {
                height: '100%',
                // `rangeFill`, not the raw interactive blue: on the g100 rail
                // the raw token is 1.71:1 — the same fill-vs-track failure
                // progress already deepened its way out of (#228).
                background: rangeFill,
            },
            states: { disabled: {} },
        },
        thumb: {
            base: {
                width: 'var(--slider-thumb-size)',
                height: 'var(--slider-thumb-size)',
                insetBlockStart: '50%',
                translate: '0 -50%',
                // Centre the handle on the position — a LOGICAL negative
                // margin of half its own width, never a transform.
                marginInlineStart: 'calc(var(--slider-thumb-size) / -2)',
                borderRadius: 'var(--radius-selector)',
                background: 'var(--color-base-content)',
                cursor: 'pointer',
                outline: 'none',
                // Over the ticks, which sit over the filled span.
                zIndex: '1',
                touchAction: 'none',
                transition: 'box-shadow var(--duration-fast) var(--ease-standard)',
            },
            states: {
                'focus-visible': { boxShadow: thumbRing },
                // A drag has no one-shot — the ring doubling as the held
                // feedback is the whole press treatment, as on the control.
                pressed: { boxShadow: thumbRing },
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { cursor: 'not-allowed' },
            },
        },
        // The thumb's value (#490) in the tooltip's inverse chip over the
        // handle, shown while it is dragged or keyboard-focused. Where it
        // sits is web geometry (targets.web below).
        'thumb-value': {
            base: {
                position: 'absolute',
                padding: 'var(--space-2xs) var(--space-xs)',
                background: 'var(--color-base-content)',
                color: 'var(--color-base-100)',
                borderRadius: 'var(--radius-field)',
                boxShadow: 'var(--shadow-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                lineHeight: '1.25',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                opacity: '0',
                transition: 'opacity var(--duration-fast) var(--ease-standard)',
            },
            states: {
                pressed: { opacity: '1' },
                'focus-visible': { opacity: '1' },
            },
        },
        // A notch in the hairline rail; on the filled span it is cut in the
        // page's own ink, above the span that would otherwise cover it
        // (#490).
        mark: {
            base: {
                zIndex: '1',
                paddingBlockStart: 'calc(0.125rem + var(--space-2xs))',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: '1',
                whiteSpace: 'nowrap',
                color: 'color-mix(in oklab, var(--color-base-content) 65%, transparent)',
            },
            states: {
                active: { '--slider-stop-ink': 'var(--color-base-100)' },
                inactive: { '--slider-stop-ink': 'var(--carbon-line)' },
                disabled: {},
            },
            selectors: {
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    insetBlockStart: '0',
                    insetInlineStart: '-1px',
                    width: '2px',
                    height: '0.125rem',
                    background: 'var(--slider-stop-ink)',
                },
            },
        },
        'value-text': { base: { ...fieldLabel } },
    },
    variants: {
        // The control's box height is the size lever — track and thumb keep
        // their Carbon metrics; md is the resting height, so it emits nothing.
        size: {
            sm: { control: { base: { height: '2rem' } } },
            md: {},
            lg: { control: { base: { height: '3rem' } } },
            xl: { control: { base: { height: '4rem' } } },
            '2xl': { control: { base: { height: '5rem' } } },
        },
    },
    // The ring lives on the control's thumb; invalid draws on the track.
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
                            width: 'var(--slider-control-size)',
                            height: 'var(--slider-length)',
                            '--slider-track': 'linear-gradient(to top, var(--carbon-interactive) var(--slider-percent, 50%), var(--carbon-line) 0)',
                        },
                        // `invalid` restates the track wholesale (above), so its
                        // vertical spelling has to as well.
                        '&[data-orientation="vertical"][data-invalid]': {
                            '--slider-track': 'linear-gradient(to top, var(--carbon-danger) var(--slider-percent, 50%), var(--carbon-line) 0)',
                        },
                        '&[data-orientation="vertical"]::-webkit-slider-runnable-track': {
                            width: 'var(--slider-track-size)',
                            height: 'auto',
                        },
                        // Blink lays the thumb against the channel's block axis — in
                        // vertical-lr that is its left edge.
                        '&[data-orientation="vertical"]::-webkit-slider-thumb': {
                            marginTop: '0',
                            marginBlockStart: 'calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2)',
                        },
                        '&[data-orientation="vertical"]::-moz-range-track': {
                            width: 'var(--slider-track-size)',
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
                            '--slider-length': 'calc(var(--size-selector) * 40)',
                        },
                    },
                },
                track: {
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            width: 'var(--slider-track-size)',
                            height: 'var(--slider-length)',
                            marginBlock: '0',
                            marginInline: 'calc((var(--slider-control-size) - var(--slider-track-size)) / 2)',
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
                            paddingInlineStart: 'calc(var(--slider-track-size) + var(--space-2xs))',
                            translate: '0 50%',
                        },
                        '&[data-orientation="vertical"]::before': {
                            insetBlockStart: '50%',
                            insetInlineStart: '0',
                            width: 'var(--slider-track-size)',
                            height: '2px',
                            translate: '0 -50%',
                        },
                    },
                },
            },
        },
    },
};

// ── Accordion ─────────────────────────────────────────────────────────────
export const accordion: RecipeInput = {
    component: 'accordion',
    targets: disclosureExit('accordion'),
    parts: {
        root: {
            // Items carry their own block-start hairline; the root closes the
            // run with the final edge.
            base: {
                display: 'flex',
                flexDirection: 'column',
                borderBlockEnd: 'var(--border) solid var(--carbon-line)',
                borderRadius: 'var(--radius-box)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
            },
            // `orientation="horizontal"` (#276): the rows sit side by side,
            // the block-start hairlines joining into one rule above them.
            selectors: { '&[data-orientation="horizontal"]': { flexDirection: 'row', alignItems: 'start' } },
        },
        item: withPresence(disclosurePresence, {
            base: { borderBlockStart: 'var(--border) solid var(--carbon-line)' },
            states: { open: {}, closed: {} },
            selectors: { '[data-scope="accordion"][data-part="root"][data-orientation="horizontal"] > &': { flex: '1 1 0', minInlineSize: '0' } },
        }),
        trigger: disclosureTrigger,
        indicator: disclosureIndicator,
        panel: disclosurePanel,
    },
    variants: { size: disclosureSizes },
};

// ── Select ────────────────────────────────────────────────────────────────

/**
 * Carbon's list-box menu, sized by the geometry the anchored-position
 * strategy publishes (#278): exactly as wide as its field at the least
 * (`--anchor-width`, 12rem otherwise) — a Carbon list box menu is the
 * field's width — and never taller than the room on the side it opened to
 * (`--available-height`), scrolling past Carbon's 18.75rem menu cap.
 * Border-box, so both bounds measure the box the strategy positions.
 */
const anchoredListbox: CssProps = {
    boxSizing: 'border-box',
    minWidth: 'var(--anchor-width, 12rem)',
    maxHeight: 'min(18.75rem, var(--available-height, 18.75rem))',
    overflowY: 'auto',
};

export const select: RecipeInput = {
    component: 'select',
    parts: {
        // Positioned: the clear-trigger sits over the trigger's inline end.
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', position: 'relative' },
        },
        trigger: {
            // Carbon's field-01: a base-200 fill with ONLY the assertive
            // bottom stroke — the square input language every text-entry
            // surface here speaks (shared shape inlined: this trigger is a
            // flex row, not a wrapper box).
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-md)',
                minWidth: '12rem',
                minHeight: '2.5rem',
                padding: '0 var(--space-md)',
                border: 'none',
                borderBlockEnd: 'var(--border) solid var(--carbon-border-strong)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                cursor: 'pointer',
                transition: motion('background, border-color'),
            },
            states: {
                ...fieldHover,
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: {
                    opacity: 'var(--disabled-opacity)',
                    cursor: 'not-allowed',
                },
                open: {},
                closed: {},
                // Carbon marks an invalid field the way it marks a focused one:
                // a 2px inset outline, in the danger ink. Declared before the
                // focus ring so focus wins while both apply.
                invalid: { outline: '2px solid var(--carbon-danger)', outlineOffset: '-2px' },
                placeholder: {},
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--carbon-field-hover)' },
            },
        },
        value: {
            base: {},
            states: {
                placeholder: { color: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)' },
            },
        },
        indicator: {
            base: { display: 'inline-flex', transition: motion('transform') },
            states: {
                open: { transform: 'rotate(180deg)' },
                closed: {},
                // Room for the clear-trigger laid over the field (#280) — the
                // `clearable` flag the runtime stamps while it renders (#387).
                clearable: { marginInlineStart: 'calc(var(--space-2xl) + var(--space-sm))' },
            },
        },
        // Clears the selection (#280): Carbon's list-box selection-clear, a
        // square icon button over the field's inline end before the chevron
        // — the layer-hover wash, the inset focus outline.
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
                font: 'inherit',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                hover: { background: layerHover },
                ...focusRing,
            },
        },
        popup: {
            // A Carbon flyout: square, flush, borderless, on the $layer-01
            // step — the shadow is the secondary depth cue. Presence is the
            // standard top-layer pattern: zero keeps the node mounted and
            // toggles `data-state`, so `display`/`overlay` with
            // `allow-discrete` hold the exit and `@starting-style` supplies
            // the entry's FROM state.
            base: {
                opacity: '0',
                transform: 'translateY(-0.25rem)',
                padding: '0',
                ...anchoredListbox,
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                borderRadius: 'var(--radius-box)',
                boxShadow: 'var(--shadow-md)',
                transition: 'opacity var(--duration-normal) var(--ease-standard), '
                    + 'transform var(--duration-normal) var(--ease-standard), '
                    + 'display var(--duration-normal) allow-discrete, '
                    + 'overlay var(--duration-normal) allow-discrete',
            },
            states: {
                open: { opacity: '1', transform: 'none' },
                closed: {},
            },
            at: {
                'starting-style': { states: { open: { opacity: '0', transform: 'translateY(-0.25rem)' } } },
                'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: 'none' } } },
            },
        },
        // The optgroup equivalent (#325) — the menu's group grammar.
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-xs) var(--space-md)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
        },
        // A windowed group's heading (#127): the same overline as the label,
        // as a row of the flat window instead of inside a `group`.
        'group-heading': {
            base: {
                padding: 'var(--space-xs) var(--space-md)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
        },
        item: {
            // Carbon's list-box option: a subtle divider under every row but
            // the last — the same treatment the combobox options carry.
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-md)',
                minHeight: '2.5rem',
                padding: '0 var(--space-md)',
                fontSize: 'var(--text-sm)',
                letterSpacing: 'var(--tracking-wide)',
                borderBlockEnd: 'var(--border) solid var(--carbon-line)',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                highlighted: { background: layerHover },
                selected: { fontWeight: 'var(--weight-semibold)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&:last-child': { borderBlockEnd: 'none' },
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
            },
        },
        'item-indicator': {
            base: { fontSize: 'var(--text-xs)' },
            states: { selected: {} },
        },
        // The menu's rule between runs of options (#280).
        separator: {
            base: { height: 'var(--border)', margin: 'var(--space-xs) 0', background: 'var(--carbon-line)' },
        },
    },
    variants: {
        /** Carbon's five field heights: 32 / 40 / 48 / 64 / 80. */
        size: {
            sm: { trigger: { base: { minHeight: '2rem' } } },
            // `md` is the un-attributed render — the defaults in `base`
            // already ARE the middle step.
            md: {},
            lg: { trigger: { base: { minHeight: '3rem' } } },
            xl: { trigger: { base: { minHeight: '4rem' } } },
            '2xl': { trigger: { base: { minHeight: '5rem' } } },
        },
    },
};

// ── Button ────────────────────────────────────────────────────────────────
export const button: RecipeInput = {
    /**
     * The un-attributed render IS `kind="primary"` at `size="lg"` (Carbon's
     * 48px default) — the defaults live in the base, so variants only rebind.
     */
    tokens: {
        '--btn-fill': 'var(--carbon-button-primary)',
        '--btn-ink': 'var(--carbon-interactive-ink)',
        '--btn-line': 'transparent',
        // Hover/pressed are per-kind rebinds, not a filter — a brightness
        // filter on a transparent fill only dims the ink, so the four
        // transparent kinds would show no feedback at all. Solid kinds
        // derive their darker steps from their own fill; transparent kinds
        // rebind all three outright (below), matching Carbon: ghost hovers
        // the layer ramp, tertiary fills solid and flips its ink.
        '--btn-fill-hover': 'color-mix(in oklab, var(--btn-fill) 90%, black)',
        '--btn-fill-active': 'color-mix(in oklab, var(--btn-fill) 78%, black)',
        '--btn-ink-hover': 'var(--btn-ink)',
        '--btn-ink-active': 'var(--btn-ink-hover)',
    },
    component: 'button',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--btn-fill': 'The fill the kind paints.',
            '--btn-ink': 'The label ink.',
            '--btn-line': 'The border colour.',
            '--btn-fill-hover': 'The hover fill.',
            '--btn-fill-active': 'The pressed fill.',
            '--btn-ink-hover': 'The hover ink.',
            '--btn-ink-active': 'The pressed ink.',
        },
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
                borderRadius: '9999px',
                border: 'var(--border) solid currentColor',
                borderBlockStartColor: 'transparent',
                // Carbon's button sets no gap of its own.
                marginInlineEnd: 'var(--space-sm)',
                animation: 'zero-carbon-btn-spin 0.9s linear infinite',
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
                // Carbon's signature: label leads, trailing space follows —
                // buttons are left-aligned boxes, not centered pills.
                justifyContent: 'flex-start',
                width: 'fit-content',
                padding: '0 calc(var(--space-2xl) + var(--space-lg)) 0 var(--space-md)',
                minHeight: '3rem',
                border: 'var(--border) solid var(--btn-line)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--btn-fill)',
                color: 'var(--btn-ink)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-tight)',
                cursor: 'pointer',
                transition: motion('background, border-color, color'),
            },
            states: {
                // Work in flight (`loading`, #50): still focusable, still legible —
                // the label is what the reader is waiting on — so no fade here.
                loading: { cursor: 'progress' },
                hover: { background: 'var(--btn-fill-hover)', color: 'var(--btn-ink-hover)' },
                disabled: {
                    opacity: 'var(--disabled-opacity)',
                    cursor: 'not-allowed',
                },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': {
                    background: 'var(--btn-fill-active)',
                    color: 'var(--btn-ink-active)',
                },
            },
        },
    },
    variants: {
        variant: {
            primary: {},
            secondary: { root: { base: { '--btn-fill': 'var(--carbon-secondary)', '--btn-ink': 'var(--carbon-secondary-ink)' } } },
            // Tertiary hover fills solid and flips the ink to inverse — the
            // Carbon $button-tertiary-hover treatment.
            tertiary: {
                root: {
                    base: {
                        '--btn-fill': 'transparent',
                        '--btn-ink': 'var(--carbon-interactive)',
                        '--btn-line': 'var(--carbon-interactive)',
                        // The solid hover is a white-label fill, so it takes
                        // the button fill, not the lighter interactive ink (#190).
                        '--btn-fill-hover': 'var(--carbon-button-primary)',
                        '--btn-fill-active': 'color-mix(in oklab, var(--carbon-button-primary) 78%, black)',
                        '--btn-ink-hover': 'var(--carbon-interactive-ink)',
                    },
                },
            },
            // Ghost hovers the layer ramp — the same base-200/base-300
            // feedback the overlay ghost triggers use ($background-hover).
            // The pressed ink mixes toward base-content: scheme-aware, it
            // darkens on white and lightens on g100, keeping the label above
            // 3:1 on the base-300 pressed fill in both.
            ghost: {
                root: {
                    base: {
                        '--btn-fill': 'transparent',
                        '--btn-ink': 'var(--carbon-interactive)',
                        '--btn-fill-hover': 'var(--color-base-200)',
                        '--btn-fill-active': 'var(--color-base-300)',
                        '--btn-ink-hover': 'var(--carbon-interactive)',
                        '--btn-ink-active': pressedInteractiveInk,
                    },
                },
            },
            danger: { root: { base: { '--btn-fill': 'var(--carbon-danger)', '--btn-ink': 'var(--carbon-danger-ink)' } } },
            // Carbon's `danger--tertiary` / `danger--ghost`, in the attribute
            // grammar's spelling — the api's values remap owns the vendor one.
            // Both hover to the solid danger fill with inverse ink, Carbon's
            // $button-danger-hover.
            'danger-tertiary': {
                root: {
                    base: {
                        '--btn-fill': 'transparent',
                        '--btn-ink': 'var(--carbon-danger)',
                        '--btn-line': 'var(--carbon-danger)',
                        '--btn-fill-hover': 'var(--carbon-danger)',
                        '--btn-fill-active': 'color-mix(in oklab, var(--carbon-danger) 78%, black)',
                        '--btn-ink-hover': 'var(--carbon-danger-ink)',
                    },
                },
            },
            'danger-ghost': {
                root: {
                    base: {
                        '--btn-fill': 'transparent',
                        '--btn-ink': 'var(--carbon-danger)',
                        '--btn-fill-hover': 'var(--carbon-danger)',
                        '--btn-fill-active': 'color-mix(in oklab, var(--carbon-danger) 78%, black)',
                        '--btn-ink-hover': 'var(--carbon-danger-ink)',
                    },
                },
            },
        },
        /** Carbon's five field heights: 32 / 40 / 48 / 64 / 80. */
        size: {
            sm: { root: { base: { minHeight: '2rem' } } },
            md: { root: { base: { minHeight: '2.5rem' } } },
            lg: {},
            xl: { root: { base: { minHeight: '4rem', alignItems: 'flex-start', paddingTop: 'var(--space-md)' } } },
            '2xl': { root: { base: { minHeight: '5rem', alignItems: 'flex-start', paddingTop: 'var(--space-md)' } } },
        },
    },
    /** Carbon's `hasIconOnly` / `isExpressive` — presence-only, no value. */
    modifiers: {
        'icon-only': {
            root: {
                base: {
                    justifyContent: 'center',
                    padding: '0',
                    aspectRatio: '1',
                },
            },
        },
        expressive: {
            root: { base: { fontSize: 'var(--text-md)', letterSpacing: 'var(--tracking-normal)' } },
        },
    },
    keyframes: { 'zero-carbon-btn-spin': 'to { transform: rotate(360deg) }' },
};

// ── Avatar ────────────────────────────────────────────────────────────────
export const avatar: RecipeInput = {
    component: 'avatar',
    tokens: {
        '--avatar-size': 'calc(var(--size-selector) * 10)',
        '--avatar-text': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: {
                position: 'relative',
                display: 'inline-grid',
                width: 'var(--avatar-size)',
                height: 'var(--avatar-size)',
                // Square — the radius token resolves to 0, and the corner is
                // the identity statement, same as every other Carbon box.
                borderRadius: 'var(--radius-selector)',
                overflow: 'hidden',
                verticalAlign: 'middle',
                background: 'var(--color-base-300)',
            },
            states: { loading: {}, loaded: {}, error: {} },
        },
        image: {
            base: {
                gridArea: '1 / 1',
                width: '100%',
                height: '100%',
                objectFit: 'cover',
            },
            states: { loading: {}, loaded: {}, error: {} },
        },
        fallback: {
            base: {
                gridArea: '1 / 1',
                placeItems: 'center',
                width: '100%',
                height: '100%',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--avatar-text)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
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
        // `overflow: hidden` clips the image and the fallback alike. Carbon's radii are 0 (square is its default), so `rounded`
        // is a fixed corner in proportion to the avatar.
        shape: {
            circle: { root: { base: { borderRadius: '9999px' } } },
            square: { root: { base: { borderRadius: '0' } } },
            rounded: { root: { base: { borderRadius: 'calc(var(--avatar-size) / 8)' } } },
        },
        size: {
            sm: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 8)', '--avatar-text': 'var(--text-xs)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step.
            md: {},
            lg: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 12)', '--avatar-text': 'var(--text-md)' } } },
            // 48 → 64 → 80 px: the button ramp exactly, since an avatar is
            // sized in the same control units.
            xl: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 16)', '--avatar-text': 'var(--text-lg)' } } },
            '2xl': { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 20)', '--avatar-text': 'var(--text-xl)' } } },
        },
    },
};

// ── Avatar group ──────────────────────────────────────────────────────────
/**
 * Avatar group (#297) — Carbon does not overlap: its square tiles sit in a
 * row with the 2px spacing-01 gap between them, the grid's own rhythm, and
 * the "+N" count is one more tile on the next layer up. No colour axis here
 * (`roles: {}`); the group's `size` borrows the avatar's own size step
 * (`composes`), so a group sizes its tiles without a prop on each, and an
 * avatar's own `size` still wins.
 */
const avatarGroupSteps: Record<string, [string, string]> = {
    sm: ['calc(var(--size-selector) * 8)', 'var(--text-xs)'],
    lg: ['calc(var(--size-selector) * 12)', 'var(--text-md)'],
    xl: ['calc(var(--size-selector) * 16)', 'var(--text-lg)'],
    '2xl': ['calc(var(--size-selector) * 20)', 'var(--text-xl)'],
};

export const avatarGroup: RecipeInput = {
    component: 'avatar-group',
    tokens: {
        '--avatar-group-size': 'calc(var(--size-selector) * 10)',
        '--avatar-group-text': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-2xs)',
                verticalAlign: 'middle',
            },
        },
        overflow: {
            base: {
                display: 'inline-grid',
                placeItems: 'center',
                boxSizing: 'border-box',
                minWidth: 'var(--avatar-group-size)',
                height: 'var(--avatar-group-size)',
                paddingInline: 'var(--space-2xs)',
                borderRadius: 'var(--radius-selector)',
                background: 'var(--color-base-300)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--avatar-group-text)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                fontVariantNumeric: 'tabular-nums',
                whiteSpace: 'nowrap',
                userSelect: 'none',
            },
        },
    },
    compoundVariants: Object.keys(avatarGroupSteps).map((size) => ({
        match: { size },
        parts: {},
        composes: { avatar: { axes: { size } } },
    })),
    variants: {
        size: {
            ...Object.fromEntries(Object.entries(avatarGroupSteps).map(([size, [box, text]]) => [size, { root: { base: {
                '--avatar-group-size': box, '--avatar-group-text': text,
            } } }])),
            // `md` is the un-attributed render — the defaults in `tokens:`.
            md: {},
        },
    },
};

// ── Toast ─────────────────────────────────────────────────────────────────
/**
 * A toast whose indicator is rendered (#292): the grid grows a leading column
 * for the mark, and the text, action and close step one column along.
 */
const TOAST_MARKED = '[data-scope="toast"][data-part="root"]:has(> [data-scope="toast"][data-part="indicator"]) > &';
/** The indicator's marks, cut from its fill — not mirrored in RTL (a tick is not a direction). */
const TOAST_CHECK = 'polygon(15.1% 41.3%, 1% 55%, 37.6% 92.8%, 99% 19.8%, 83.9% 7.2%, 36.6% 63.5%)';
const TOAST_CROSS = 'polygon(20% 8%, 50% 38%, 80% 8%, 92% 20%, 62% 50%, 92% 80%, 80% 92%, 50% 62%, 20% 92%, 8% 80%, 38% 50%, 8% 20%)';

/**
 * ── WHY CARBON'S ANSWER TO #225 IS NOT MATERIAL'S ──────────────────────────
 * Material's `toast({ color })` was a WEAK axis — every role reached the
 * stylesheet and landed somewhere almost nobody could see. Carbon's is a
 * MISSING one, and missing on purpose: `roles: {}` is this package's whole
 * thesis (Carbon Button has no colour prop; `kind` fuses colour and
 * treatment), the recipe validator rejects any `variants.color` key that
 * names no declared role, and since #241 the playground reads the live
 * vocabulary and passes no `color` to a carbon toast at all. So the fix
 * cannot be "wire the roles" — there are none to wire, and inventing four
 * would trade the acceptance test this package exists to be for one
 * component's demo.
 *
 * What was actually broken is narrower and worse: the accent bar was
 * hardcoded `--carbon-interactive`, so every notification this design system
 * can render is an INFORMATIONAL one, permanently — Carbon's notification
 * language has four kinds and this one could only ever say the first.
 *
 * The status distinction zero guarantees on every toast, with no vocabulary
 * at all, is the ARIA one: `Toast.Root` renders `role="alert"` for an
 * assertive toast and `role="status"` for the rest. That is the same
 * urgency split Carbon draws between an error notification and an
 * informational one, it is already semantic rather than decorative, and it
 * needs neither a role vocabulary nor an axis zero's `toast()` API could not
 * carry anyway (it takes `color`, not `axes`). So the bar reads it:
 * `$support-error` red when the toast asserts itself, the interactive blue
 * otherwise.
 *
 * It is a two-way signal where Carbon has four kinds — success and warning
 * are both `role="status"` and both stay blue. That is the honest ceiling of
 * what this design system currently declares, and it is stated here rather
 * than papered over.
 */
export const toast: RecipeInput = {
    component: 'toast',
    tokens: {
        '--toast-from': '8px',
        // The notification kind's colour, as one rebindable channel — the
        // shape every other accent in this package uses.
        '--toast-accent': 'var(--carbon-interactive)',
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
                // The UA hides closed popovers by unsetting display — an
                // unconditional `display: flex` would defeat that.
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
        // Carbon's notification: a $layer-01 surface under an overlay shadow,
        // square, with the 3px inset-start accent bar. Presence is
        // runtime-managed (toasts must eventually unmount), so this is a
        // plain two-state transition — no `@starting-style`.
        root: {
            base: {
                pointerEvents: 'auto',
                display: 'grid',
                gridTemplateColumns: '1fr auto auto',
                alignItems: 'center',
                columnGap: 'var(--space-md)',
                padding: 'var(--space-md)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--carbon-line)',
                borderInlineStart: '3px solid var(--toast-accent)',
                borderRadius: 'var(--radius-box)',
                boxShadow: 'var(--shadow-lg)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-tight)',
                opacity: '0',
                transform: `${SWIPE} translateY(var(--toast-from))`,
                // The swipe is the runtime's: no pan or pinch starts on a toast.
                touchAction: 'none',
                transition: motion('opacity, transform'),
            },
            selectors: {
                // Mid-swipe the toast tracks the pointer, not a transition.
                '&[data-swiping]': { transition: 'none', userSelect: 'none' },
                // The kind, read off the ARIA semantics zero already renders
                // (see the note above the recipe): an assertive toast is an
                // error notification and takes $support-error; a polite one
                // stays informational. `role` is the runtime's own attribute,
                // not a styling hook this recipe invented — every toast root
                // carries one of these two, always.
                '&[role="alert"]': { '--toast-accent': 'var(--carbon-danger)' },
                '&[data-placement^="top"]': { '--toast-from': '-8px' },
                '&:has(> [data-scope="toast"][data-part="indicator"])': { gridTemplateColumns: 'auto 1fr auto auto' },
            },
            states: {
                open: { opacity: '1', transform: SWIPE },
                closed: {},
            },
            at: {
                'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: SWIPE } } },
                // Forced palettes drop border colours to the system's; the
                // bar survives as a bar, but the kind does not survive as a
                // colour. `role` is what AT reads anyway, so nothing the
                // stylesheet could add here would tell them apart honestly.
                'forced-colors': { base: { borderInlineStartColor: 'CanvasText' } },
            },
        },
        // Carbon's inline loading, at the notification's leading edge: the
        // interactive ring while pending, then the finished tick or the
        // error cross in the kind's colours.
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
                    borderRadius: '50%',
                    border: 'calc(var(--border) * 2) solid var(--carbon-line)',
                    borderBlockStartColor: 'var(--carbon-interactive)',
                    animation: 'zero-carbon-toast-spin 0.7s linear infinite',
                },
                complete: { background: 'var(--carbon-interactive)', clipPath: TOAST_CHECK },
                error: { background: 'var(--carbon-danger)', clipPath: TOAST_CROSS },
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
            base: { gridColumn: '1', fontWeight: 'var(--weight-semibold)' },
            selectors: { [TOAST_MARKED]: { gridColumn: '2' } },
        },
        description: {
            base: {
                gridColumn: '1',
                fontSize: 'var(--text-sm)',
                color: 'color-mix(in oklab, var(--color-base-content) 78%, transparent)',
            },
            selectors: { [TOAST_MARKED]: { gridColumn: '2' } },
        },
        action: {
            base: {
                appearance: 'none',
                gridColumn: '2',
                gridRow: '1',
                border: 'none',
                background: 'transparent',
                padding: 'var(--space-2xs) var(--space-sm)',
                font: 'inherit',
                fontSize: 'var(--text-sm)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'var(--carbon-interactive)',
                cursor: 'pointer',
                transition: motion('background, color'),
            },
            states: {
                // Ink washes — the toast surface is already base-200.
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': {
                    background: layerActive,
                    color: pressedInteractiveInk,
                },
                [TOAST_MARKED]: { gridColumn: '3' },
            },
        },
        close: {
            base: {
                appearance: 'none',
                gridColumn: '3',
                gridRow: '1',
                border: 'none',
                background: 'transparent',
                padding: 'var(--space-2xs) var(--space-xs)',
                font: 'inherit',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
                [TOAST_MARKED]: { gridColumn: '4' },
            },
        },
    },
    variants: {
        // Size moves the notification's box and type — never the accent bar
        // or the kind. (There is no colour axis: `roles: {}`; the accent is
        // keyed off the runtime's own `role` attribute above.)
        size: {
            sm: {
                root: { base: { padding: 'var(--space-sm)', fontSize: 'var(--text-xs)' } },
                description: { base: { fontSize: 'var(--text-xs)' } },
            },
            // `md` is the un-attributed render — the base already IS the
            // middle step.
            md: {},
            lg: { root: { base: { padding: 'var(--space-lg)', fontSize: 'var(--text-md)' } } },
            xl: {
                root: { base: { padding: 'var(--space-xl)', fontSize: 'var(--text-md)' } },
                description: { base: { fontSize: 'var(--text-md)' } },
            },
            '2xl': {
                root: { base: { padding: 'var(--space-2xl)', fontSize: 'var(--text-lg)' } },
                description: { base: { fontSize: 'var(--text-md)' } },
            },
        },
    },
    keyframes: { 'zero-carbon-toast-spin': 'to { transform: rotate(360deg); }' },
    // The viewport's `open` (the stack expanded) is a fact this skin has no
    // use for: its toasts are always a plain column, so both states look the
    // same by design (#292).
    skipStates: { viewport: ['open', 'closed'] },
};

// ── Combobox ──────────────────────────────────────────────────────────────
export const combobox: RecipeInput = {
    component: 'combobox',
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column' },
        },
        // The field chrome (field-01) lives on the box wrapping input +
        // trigger; the inset ring draws here from the input's forwarded
        // focus-visible. Invalid is Carbon's 2px danger outline, same inset.
        control: {
            base: {
                ...field01,
                display: 'inline-flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                minWidth: '12rem',
                minHeight: '2.5rem',
                color: 'var(--color-base-content)',
                transition: motion('background'),
            },
            states: {
                ...fieldHover,
                open: {},
                closed: {},
                invalid: { outline: '2px solid var(--carbon-danger)', outlineOffset: '-2px' },
                disabled: { opacity: 'var(--disabled-opacity)', borderBlockEndColor: 'transparent' },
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
                font: 'inherit',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                padding: '0 var(--space-md)',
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
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)' },
            },
        },
        // A chosen value under `multiple` (#39): a chip in the control, before
        // the input. Symmetric metrics only — the physical-direction lint and
        // the lynx emitter both refuse a one-sided inset.
        // Carbon's filter tag: a gray pill whose close button squares off.
        tag: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-2xs)',
                margin: 'var(--space-2xs)',
                padding: 'var(--space-2xs) var(--space-sm)',
                background: 'var(--color-base-300)',
                color: 'var(--color-base-content)',
                borderRadius: 'var(--radius-selector)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-none)',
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
                borderRadius: '0',
                padding: '0 var(--space-2xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { background: layerActive } },
        },
        trigger: {
            base: {
                appearance: 'none',
                alignSelf: 'stretch',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                padding: '0 var(--space-md)',
                cursor: 'pointer',
                transition: motion('background, transform'),
            },
            states: {
                open: { transform: 'rotate(180deg)' },
                closed: {},
                disabled: { cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
            },
        },
        // A layer under an overlay shadow — no border, no padding: Carbon
        // menus are flush lists. Presence is the popup pattern: entry from
        // `@starting-style`, exit held open by the two allow-discrete
        // transitions (`overlay` is Chromium-only; elsewhere zero defers the
        // native close until the exit has played, #17).
        // Clears the value and the text (#280): Carbon's selection-clear
        // beside the chevron — the same square, the layer-hover wash.
        'clear-trigger': {
            base: {
                appearance: 'none',
                alignSelf: 'stretch',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                padding: '0 var(--space-xs)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: { hover: { background: layerHover } },
        },
        popup: {
            base: {
                ...anchoredListbox,
                padding: '0',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                borderRadius: 'var(--radius-box)',
                boxShadow: 'var(--shadow-md)',
                opacity: '0',
                transform: 'translateY(-2px)',
                transition: 'opacity var(--duration-fast) var(--ease-standard), '
                    + 'transform var(--duration-fast) var(--ease-standard), '
                    + 'display var(--duration-fast) allow-discrete, '
                    + 'overlay var(--duration-fast) allow-discrete',
            },
            states: {
                open: { opacity: '1', transform: 'none' },
                closed: {},
            },
            at: {
                'starting-style': { states: { open: { opacity: '0', transform: 'translateY(-2px)' } } },
                'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: 'none' } } },
            },
        },
        // The optgroup equivalent (#325) — the menu's group grammar.
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-xs) var(--space-md)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
        },
        // A windowed group's heading (#127): the same overline as the label,
        // as a row of the flat window instead of inside a `group`.
        'group-heading': {
            base: {
                padding: 'var(--space-xs) var(--space-md)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-md)',
                minHeight: '2.5rem',
                padding: '0 var(--space-md)',
                fontSize: 'var(--text-sm)',
                letterSpacing: 'var(--tracking-wide)',
                borderBlockEnd: 'var(--border) solid var(--carbon-line)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                highlighted: { background: layerHover },
                selected: { fontWeight: 'var(--weight-semibold)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&:last-child': { borderBlockEnd: 'none' },
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
            },
        },
        'item-indicator': {
            base: { fontSize: 'var(--text-xs)', color: 'var(--carbon-interactive)' },
            states: { selected: {} },
        },
        empty: {
            base: {
                padding: 'var(--space-md)',
                fontSize: 'var(--text-sm)',
                color: 'color-mix(in oklab, var(--color-base-content) 55%, transparent)',
            },
        },
        // The list still arriving (#280): the empty row's helper ink.
        loading: {
            base: {
                padding: 'var(--space-md)',
                fontSize: 'var(--text-sm)',
                color: 'color-mix(in oklab, var(--color-base-content) 55%, transparent)',
            },
        },
        // The menu's rule between runs of options (#280).
        separator: {
            base: { height: 'var(--border)', margin: 'var(--space-xs) 0', background: 'var(--carbon-line)' },
        },
    },
    variants: {
        /** Carbon's five field heights: 32 / 40 / 48 / 64 / 80. */
        size: {
            sm: { control: { base: { minHeight: '2rem' } } },
            md: {},
            lg: { control: { base: { minHeight: '3rem' } } },
            xl: { control: { base: { minHeight: '4rem' } } },
            '2xl': { control: { base: { minHeight: '5rem' } } },
        },
    },
    // The visible ring lives on `control`; input and trigger delegate.
    skipStates: {
        input: ['focus-visible'],
        trigger: ['focus-visible'],
    },
};

// ── Toggle ────────────────────────────────────────────────────────────────
export const toggle: RecipeInput = {
    component: 'toggle',
    /**
     * A ghost button that holds a state — the on fill is the selected-layer
     * gray (base-300), not the interactive blue, matching Carbon's selected
     * icon buttons.
     */
    parts: {
        root: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--space-xs)',
                minHeight: '2.5rem',
                padding: '0 var(--space-md)',
                background: 'transparent',
                color: 'var(--color-base-content)',
                border: 'none',
                borderRadius: 'var(--radius-field)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-tight)',
                cursor: 'pointer',
                transition: motion('background, color'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                on: { background: 'var(--color-base-300)' },
                off: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                // Hover on an on toggle must not fade toward the hover wash —
                // equal specificity, later in source, so on wins.
                '&[data-state="on"]:hover:not([data-disabled])': { background: 'var(--color-base-300)' },
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { minHeight: '2rem', padding: '0 var(--space-sm)' } } },
            md: {},
            lg: { root: { base: { minHeight: '3rem' } } },
            xl: { root: { base: { minHeight: '4rem' } } },
            '2xl': { root: { base: { minHeight: '5rem' } } },
        },
    },
};

// ── Toggle group ──────────────────────────────────────────────────────────
export const toggleGroup: RecipeInput = {
    component: 'toggle-group',
    parts: {
        root: {
            // Flush — no outer frame; the items meet at hairlines, the same
            // language as Carbon's content-switcher row.
            base: { display: 'inline-flex' },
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
                gap: 'var(--space-xs)',
                minHeight: '2.5rem',
                padding: '0 var(--space-md)',
                background: 'transparent',
                color: 'var(--color-base-content)',
                border: 'none',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-tight)',
                cursor: 'pointer',
                transition: motion('background, color'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                on: { background: 'var(--color-base-300)' },
                off: {},
                selected: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-state="on"]:hover:not([data-disabled])': { background: 'var(--color-base-300)' },
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
                // The hairline separators between adjacent items.
                '&[data-orientation="horizontal"] + &': {
                    borderInlineStart: 'var(--border) solid var(--carbon-line)',
                },
                '&[data-orientation="vertical"] + &': {
                    borderBlockStart: 'var(--border) solid var(--carbon-line)',
                },
            },
        },
        // The item's optional check (#437): Carbon's 16px `checkmark` in the
        // item's ink, present only on the selected item.
        'item-indicator': {
            base: {
                display: 'none',
                flexShrink: '0',
                width: '1rem',
                height: '1rem',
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
        // The group is flush around its items, so the ramp lands on the items
        // and the row follows their box.
        size: {
            sm: { item: { base: { minHeight: '2rem', padding: '0 var(--space-sm)' } } },
            md: {},
            lg: { item: { base: { minHeight: '3rem' } } },
            xl: { item: { base: { minHeight: '4rem' } } },
            '2xl': { item: { base: { minHeight: '5rem' } } },
        },
    },
};

// ── Chip (#544) ───────────────────────────────────────────────────────────
/**
 * Carbon's Tag (v11): a pill on the layer above the surface — the one place
 * this square skin rounds a corner, because Carbon's own tags do. 24px tall
 * at md (18 / 24 / 32 across sm–lg, the ramp extended to 40 / 48 above).
 * A selectable tag that is on takes Carbon's selected-inverse fill: the
 * surface and its ink swap, the same high-contrast flip Carbon draws. `root`
 * is the box and `action` fills it, so the hover and press washes land on the
 * action alone and a trailing `remove` (the dismissible tag's 16px close)
 * keeps a wash of its own. No colour axis, and `kind` stays Button-only.
 */
const chipOnHover = 'color-mix(in oklab, var(--color-base-100) 12%, transparent)';
const chipOnActive = 'color-mix(in oklab, var(--color-base-100) 22%, transparent)';

export const chip: RecipeInput = {
    component: 'chip',
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                verticalAlign: 'middle',
                maxWidth: '100%',
                minHeight: '1.5rem',
                background: 'var(--color-base-300)',
                color: 'var(--color-base-content)',
                border: 'none',
                borderRadius: '1rem',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                transition: motion('background, color'),
            },
            states: {
                on: {
                    background: 'var(--color-base-content)',
                    color: 'var(--color-base-100)',
                },
                off: {},
                selected: {},
                disabled: { opacity: 'var(--disabled-opacity)' },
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
                alignSelf: 'stretch',
                gap: 'var(--space-xs)',
                minWidth: '0',
                margin: '0',
                padding: '0 var(--space-sm)',
                background: 'transparent',
                color: 'inherit',
                border: 'none',
                borderRadius: 'inherit',
                font: 'inherit',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'inherit',
                lineHeight: 'var(--leading-none)',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                hover: { background: layerHover },
                on: {},
                off: {},
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
                // On the inverse fill the ink-mix washes vanish — wash toward
                // the surface instead, later in source so it wins.
                '&[data-state="on"]:hover:not([data-disabled])': { background: chipOnHover },
                '&[data-state="on"][data-pressed]:not([data-disabled])': { background: chipOnActive },
                '&[data-disabled]:hover': { background: 'transparent' },
            },
        },
        icon: {
            base: {
                display: 'inline-flex',
                flexShrink: '0',
                fontSize: '1rem',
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
        // The dismissible tag's close: a 16px round target inside the pill's
        // trailing end, washed on hover like combobox's tag-remove.
        remove: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: '0',
                inlineSize: '1rem',
                blockSize: '1rem',
                margin: '0 var(--space-2xs)',
                padding: '0',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                lineHeight: 'var(--leading-none)',
                borderRadius: '50%',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                hover: { background: layerHover },
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
                '[data-state="on"] > &:hover:not([data-disabled])': { background: chipOnHover },
                '[data-state="on"] > &[data-pressed]:not([data-disabled])': { background: chipOnActive },
                '&[data-disabled]:hover': { background: 'transparent' },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { minHeight: '1.125rem' } }, action: { base: { padding: '0 var(--space-xs)' } } },
            // The base IS the middle step.
            md: {},
            lg: { root: { base: { minHeight: '2rem', fontSize: 'var(--text-sm)' } }, action: { base: { padding: '0 var(--space-md)' } } },
            xl: { root: { base: { minHeight: '2.5rem', fontSize: 'var(--text-sm)' } }, action: { base: { padding: '0 var(--space-md)' } } },
            '2xl': { root: { base: { minHeight: '3rem', fontSize: 'var(--text-md)' } }, action: { base: { padding: '0 var(--space-lg)' } } },
        },
    },
};

// ── Chip group ────────────────────────────────────────────────────────────
/** A wrapping row of tags; the chips keep the chip recipe, the group owns the flow. */
export const chipGroup: RecipeInput = {
    component: 'chip-group',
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
        size: {
            sm: { root: { base: { gap: 'var(--space-xs)' } } },
            md: {},
            lg: { root: { base: { gap: 'var(--space-md)' } } },
            xl: { root: { base: { gap: 'var(--space-md)' } } },
            '2xl': { root: { base: { gap: 'var(--space-lg)' } } },
        },
    },
};

// ── Number input ──────────────────────────────────────────────────────────
export const numberInput: RecipeInput = {
    component: 'number-input',
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...fieldLabel },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--carbon-danger)' },
                required: {},
            },
        },
        // The field chrome (field-01, the combobox split): the inset ring and
        // the invalid outline draw on the box, input and steppers sit inside.
        control: {
            base: {
                ...field01,
                display: 'inline-flex',
                alignItems: 'stretch',
                minHeight: '2.5rem',
                color: 'var(--color-base-content)',
                transition: motion('background'),
            },
            states: {
                ...fieldHover,
                invalid: { outline: '2px solid var(--carbon-danger)', outlineOffset: '-2px' },
                disabled: { opacity: 'var(--disabled-opacity)', borderBlockEndColor: 'transparent' },
                readonly: {},
                ...focusRing,
            },
        },
        input: {
            base: {
                width: '6rem',
                minWidth: '0',
                appearance: 'none',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                padding: '0 var(--space-md)',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                readonly: {},
                invalid: {},
                required: {},
            },
            selectors: {
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)' },
            },
        },
        // Square ghost steppers, separated from the readout (and each other)
        // by hairline dividers — Carbon's [input | − | +] row.
        'increment-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                borderInlineStart: 'var(--border) solid var(--carbon-line)',
                background: 'transparent',
                color: 'inherit',
                width: '2.5rem',
                cursor: 'pointer',
                userSelect: 'none',
                transition: motion('background'),
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)', filter: 'brightness(0.9)' },
            },
        },
        'decrement-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                borderInlineStart: 'var(--border) solid var(--carbon-line)',
                background: 'transparent',
                color: 'inherit',
                width: '2.5rem',
                cursor: 'pointer',
                userSelect: 'none',
                transition: motion('background'),
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)', filter: 'brightness(0.9)' },
            },
        },
    },
    variants: {
        /** Carbon's five field heights: 32 / 40 / 48 / 64 / 80. */
        size: {
            sm: { control: { base: { minHeight: '2rem' } } },
            md: {},
            lg: { control: { base: { minHeight: '3rem' } } },
            xl: { control: { base: { minHeight: '4rem' } } },
            '2xl': { control: { base: { minHeight: '5rem' } } },
        },
    },
    // The visible ring lives on `control`; the input delegates.
    skipStates: { input: ['focus-visible'] },
};

export const ratingGroup: RecipeInput = {
    component: 'rating-group',
    /**
     * The mark's box — the size ramp only rebinds it. A *fixed* text step:
     * the mark is drawn, not typeset, so it is control chrome and must not
     * grow with in-app text scaling.
     */
    tokens: { '--rating-size': 'var(--text-fixed-xl)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...fieldLabel },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--carbon-danger)' },
                required: {},
            },
        },
        control: {
            // A wider gutter than the glyph row needed: solid squares that
            // touch read as one block, so the marks get 4px of air.
            base: { display: 'inline-flex', gap: 'var(--space-xs)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                ...focusRing,
            },
        },
        /**
         * Carbon has no rating component, so the symbol is this design
         * system's own: the square it uses for every selection control, at
         * the same 2px stroke, filling from the inline start.
         *
         * That is also the only honest way to render `half` — the runtime's
         * fallback text is `★`/`★`/`☆`: the half-star codepoint `⯪` (U+2BEA) is
         * in neither IBM Plex Sans nor most system fonts, so zero renders a full
         * star for a half value and leaves the halving to the skin (#222). A
         * tinted glyph would therefore say `full`. A geometric fill can stop
         * dead centre, so it does: `scale` on the fill, `transform-origin` at
         * the inline start, one moderate-01 wipe that follows the pointer across
         * halves.
         *
         * The glyph is collapsed (`font-size: 0`) rather than tinted — it is
         * a fallback symbol this recipe replaces. A consumer supplying its own
         * symbol through the item slot should style it itself.
         */
        item: {
            base: {
                position: 'relative',
                display: 'inline-block',
                width: 'var(--rating-size)',
                height: 'var(--rating-size)',
                fontSize: '0',
                color: 'transparent',
                cursor: 'pointer',
                userSelect: 'none',
            },
            states: {
                full: {},
                half: {},
                empty: {},
                highlighted: {},
                disabled: { cursor: 'not-allowed' },
                readonly: { cursor: 'default' },
                /**
                 * The group ring lives on control; per-item focus still gets
                 * its own marker for the value-following tab stop.
                 *
                 * The one place this package rings OUTSIDE the box: the mark
                 * fills its box edge to edge, so Carbon's inset ring would be
                 * blue on the blue fill of exactly the item most likely to
                 * have focus.
                 */
                'focus-visible': { outline: '2px solid var(--carbon-focus)', outlineOffset: '1px' },
            },
            selectors: {
                // The empty box: Carbon's assertive stroke, not the hairline —
                // `--carbon-line` is a 1.1:1 divider tone and a mark has to be
                // seen. It doubles as the hover-preview channel.
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    inset: '0',
                    border: '2px solid var(--carbon-border-strong)',
                    transition: motion('border-color'),
                },
                // The fill. Every state sets its own `scale`, so there is no
                // resting value to inherit — `data-state` is always one of the
                // three.
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: '0',
                    background: 'var(--carbon-interactive)',
                    transformOrigin: 'left',
                    transition: 'scale var(--duration-slow) var(--ease-standard)',
                },
                // `scale`, not `clip-path`, so the wipe can start from the
                // inline start in both directions.
                [`&${rtl}::after`]: { transformOrigin: 'right' },
                '&[data-state="empty"]::after': { scale: '0 1' },
                '&[data-state="half"]::after': { scale: '0.5 1' },
                '&[data-state="full"]::after': { scale: '1 1' },
                '&[data-highlighted]::before': { borderColor: 'var(--carbon-interactive)' },
            },
            at: {
                // A fill is meaning here — half of it is the whole point — so
                // both fallbacks keep the geometry and re-source its paint
                // rather than swapping in a glyph that cannot say "half":
                // the forced palette's own ink, and on paper border ink, which
                // `print-color-adjust: economy` cannot drop.
                'forced-colors': {
                    selectors: {
                        '&::before': { borderColor: 'CanvasText' },
                        '&::after': { background: 'CanvasText' },
                    },
                },
                // The fill is background paint, which paper drops by default,
                // and `exact` only asks for it back — a reader who disables
                // background graphics refuses it, and the row printed blank
                // (#25). So on paper the fill is BORDER ink, which no print
                // setting drops: half the box's side as a solid border on
                // every edge paints the whole box, and the `scale` above still
                // cuts it to the fraction. A square has no glyph that fills
                // its frame exactly; a border does. Frame and fill both take
                // `--print-ink` — paper is not theme-aware, and the strong
                // border tone is near-white under a dark theme (#233).
                print: {
                    selectors: {
                        '&::before': { borderColor: 'var(--print-ink)' },
                        '&::after': {
                            background: 'none',
                            border: 'calc(var(--rating-size) / 2) solid var(--print-ink)',
                        },
                    },
                },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--rating-size': 'var(--text-fixed-md)' } } },
            md: {},
            lg: { root: { base: { '--rating-size': 'var(--text-fixed-2xl)' } } },
            // The fixed scale stops at `3xl`, so the last step continues it
            // by the same ratio rather than minting a token the scale does
            // not have.
            xl: { root: { base: { '--rating-size': 'var(--text-fixed-3xl)' } } },
            '2xl': { root: { base: { '--rating-size': 'calc(var(--text-fixed-3xl) * 1.25)' } } },
        },
    },
};

// ── Tree view ─────────────────────────────────────────────────────────────
/**
 * `markGlyphFallback` for the node check box, whose mark is its `::after`:
 * the geometry is neutralised per state (the state rules carry the stroke
 * lengths) and the same pseudo carries the glyph, in the medium's own ink.
 */
const nodeMarkFallback = (ink: string): PartStyles => {
    const glyph = {
        inset: '0',
        width: 'auto',
        height: 'auto',
        border: '0',
        rotate: 'none',
        opacity: '1',
        display: 'grid',
        placeItems: 'center',
        color: ink,
        fontSize: '0.75rem',
        lineHeight: 'var(--leading-none)',
    };
    return {
        selectors: {
            '&::after': { transition: 'none' },
            '&[data-state="checked"]::after': { ...glyph, content: '"\\2713"' },
            '&[data-state="indeterminate"]::after': { ...glyph, content: '"\\2212"' },
        },
    };
};

export const treeView: RecipeInput = {
    component: 'tree-view',
    tokens: { '--tree-text': 'var(--text-sm)' },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        label: {
            base: {
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                letterSpacing: 'var(--tracking-wide)',
            },
        },
        tree: {
            base: { display: 'flex', flexDirection: 'column', fontSize: 'var(--tree-text)' },
        },
        // Indentation comes from branch-content's inline padding — depth is
        // the DOM nesting, no per-level rules needed.
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                minHeight: '2rem',
                padding: '0 var(--space-sm)',
                // The selection accent is a border, not a fill — keep the
                // slot reserved so rows never shift when it lights up.
                borderInlineStart: '3px solid transparent',
                cursor: 'pointer',
                transition: motion('background, border-color'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                selected: {
                    background: 'var(--color-base-300)',
                    borderInlineStartColor: 'var(--carbon-interactive)',
                },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                // Hover on a selected row must not fade toward the hover wash.
                '&[data-selected]:hover:not([data-disabled])': { background: 'var(--color-base-300)' },
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        branch: {
            base: { display: 'flex', flexDirection: 'column', outline: 'none' },
            states: { open: {}, closed: {}, selected: {}, disabled: {} },
        },
        'branch-trigger': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                minHeight: '2rem',
                padding: '0 var(--space-sm)',
                borderInlineStart: '3px solid transparent',
                cursor: 'pointer',
                userSelect: 'none',
                transition: motion('background, border-color'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                open: {},
                closed: {},
                selected: {
                    background: 'var(--color-base-300)',
                    borderInlineStartColor: 'var(--carbon-interactive)',
                },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-selected]:hover:not([data-disabled])': { background: 'var(--color-base-300)' },
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        'branch-indicator': {
            base: {
                display: 'inline-block',
                // The token duration collapses under reduced motion — no
                // extra `at` block needed.
                transition: 'transform var(--duration-fast) var(--ease-standard)',
            },
            // Loading: the chevron sits half-turned — static (no loop), same
            // ink, so contrast is untouched.
            states: { open: { transform: 'rotate(90deg)' }, closed: {}, loading: { transform: 'rotate(45deg)' } },
            // The glyph is element text the runtime renders (`TreeView.tsx`), not
            // `content:`, so the `:dir(rtl)` swap the submenu chevron uses is not
            // available here — a mirror is its equivalent. `scale` composes
            // OUTSIDE `transform` (and outside the individual `rotate`), so the
            // closed glyph flips to point at the reading end while the open one,
            // already rotated to point down, is unaffected by a horizontal flip.
            selectors: { [`&${rtl}`]: { scale: '-1 1' } },
        },
        // Carbon's 16px checkbox, as it sits in its tree view: the
        // base-content frame, the base-content fill on check, and the mark
        // `checkbox.indicator` draws — an L of two 2px borders rotated −45°
        // that unfolds into the bar — on the box's `::after`, since the part
        // is one span. A selected row is a base-300 wash, which the frame
        // clears as it clears the page.
        'node-checkbox': {
            base: {
                display: 'inline-block',
                position: 'relative',
                flexShrink: '0',
                boxSizing: 'border-box',
                width: '1rem',
                height: '1rem',
                border: 'var(--border) solid var(--color-base-content)',
                borderRadius: 'var(--radius-selector)',
                background: 'transparent',
                cursor: 'pointer',
                transition: motion('background, border-color'),
            },
            states: {
                checked: { background: 'var(--color-base-content)' },
                indeterminate: { background: 'var(--color-base-content)' },
                unchecked: {},
                disabled: { cursor: 'not-allowed' },
            },
            selectors: {
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    boxSizing: 'border-box',
                    left: '38%',
                    bottom: '27%',
                    width: '0',
                    height: '0',
                    opacity: '0',
                    borderLeft: '2px solid var(--color-base-100)',
                    borderBottom: '2px solid var(--color-base-100)',
                    rotate: '-45deg',
                    transformOrigin: 'bottom left',
                    transition: 'height var(--duration-fast) var(--ease-decelerate), '
                        + 'width var(--duration-normal) var(--ease-decelerate) var(--duration-fast), '
                        + 'opacity var(--duration-fast) var(--ease-standard), '
                        + 'rotate var(--duration-normal) var(--ease-standard), '
                        + 'inset var(--duration-normal) var(--ease-standard), '
                        + 'border-left-width var(--duration-fast) var(--ease-standard)',
                },
                '&[data-state="checked"]::after': { width: '65%', height: '31%', opacity: '1' },
                '&[data-state="indeterminate"]::after': {
                    left: '25%',
                    bottom: 'calc(50% - 1px)',
                    width: '50%',
                    height: '0',
                    opacity: '1',
                    borderLeftWidth: '0',
                    rotate: '0deg',
                },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' }, selectors: { '&::after': { transition: 'none' } } },
                'forced-colors': nodeMarkFallback('CanvasText'),
                print: nodeMarkFallback('var(--print-ink)'),
            },
        },
        'branch-content': {
            base: { display: 'flex', flexDirection: 'column', paddingInlineStart: 'var(--space-md)' },
            states: { open: {}, closed: {} },
        },
    },
    // Open-and-loading content lays out exactly as open content does — the
    // indicator and the treeitem's aria-busy carry the state.
    sameAs: { 'branch-content': { loading: 'open' } },
    variants: {
        size: {
            sm: { root: { base: { '--tree-text': 'var(--text-xs)' } } },
            // `md` is the un-attributed render: `--tree-text`'s default in
            // `tokens:` already IS the middle step.
            md: {},
            lg: { root: { base: { '--tree-text': 'var(--text-md)' } } },
            xl: { root: { base: { '--tree-text': 'var(--text-lg)' } } },
            '2xl': { root: { base: { '--tree-text': 'var(--text-xl)' } } },
        },
    },
};

// ── Text fields ───────────────────────────────────────────────────────────
/**
 * The affordances inside a text field (#281): Carbon's $icon-secondary ink,
 * and the square field icon button that fills the field's height — so it
 * follows the five-step height ramp with no size rules of its own.
 */
const iconSecondary = 'color-mix(in oklab, var(--color-base-content) 75%, transparent)';
const fieldButton: NonNullable<PartStyles['base']> = {
    appearance: 'none',
    border: 'none',
    borderRadius: '0',
    background: 'transparent',
    color: iconSecondary,
    flex: 'none',
    order: '1',
    minWidth: '2.5rem',
    padding: '0 var(--space-sm)',
    fontSize: 'var(--text-sm)',
    lineHeight: 'var(--leading-none)',
    cursor: 'pointer',
    transition: motion('background'),
};

/**
 * Carbon's in-field icon ($icon-secondary), at one edge, ordered
 * logically.
 *
 * The same slot holds an icon (`adornment`) or prefix/suffix text
 * (`affix`, #467): this skin sets both alike, the text kept on one line.
 */
const inputEdge: PartStyles = {
    base: {
        display: 'inline-flex',
        alignItems: 'center',
        flex: 'none',
        color: iconSecondary,
        fontSize: 'var(--text-sm)',
        lineHeight: 'var(--leading-none)',
    },
    states: { disabled: {} },
    selectors: {
        '&[data-placement="start"]': { order: '-1', paddingInlineStart: 'var(--space-md)' },
        '&[data-placement="end"]': { order: '1', paddingInlineEnd: 'var(--space-md)' },
    },
};

/**
 * Carbon's text input: `field-01` — a filled well with a single strong rule
 * under it, no side or top borders. The inset focus ring and the invalid
 * outline draw on the box, the same way the number input, the select and the
 * combobox do it, and the five Carbon field heights ride `minHeight` on the
 * control. No `color` axis: this design system declares no colour roles.
 */
export const input: RecipeInput = {
    component: 'input',
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...fieldLabel },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--carbon-danger)' },
                required: {},
            },
        },
        control: {
            base: {
                ...field01,
                display: 'inline-flex',
                alignItems: 'stretch',
                minHeight: '2.5rem',
                color: 'var(--color-base-content)',
                transition: motion('background'),
            },
            states: {
                ...fieldHover,
                invalid: { outline: '2px solid var(--carbon-danger)', outlineOffset: '-2px' },
                disabled: { opacity: 'var(--disabled-opacity)', borderBlockEndColor: 'transparent' },
                readonly: {},
                ...focusRing,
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
                font: 'inherit',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                padding: '0 var(--space-md)',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                readonly: {},
                invalid: {},
                required: {},
            },
            selectors: {
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)' },
                // zero draws its own ClearTrigger and clears on Escape, and Firefox
                // draws no native clear: hide the engine's cancel button everywhere (#446).
                '&::-webkit-search-cancel-button': { appearance: 'none', display: 'none' },
                '&::-webkit-search-decoration': { appearance: 'none' },
            },
        },
        adornment: inputEdge,
        affix: { ...inputEdge, base: { ...inputEdge.base, whiteSpace: 'nowrap' } },
        // Carbon's field icon buttons (the search close, the password
        // toggle): square, full field height, layer hover, inset focus.
        'clear-trigger': {
            base: fieldButton,
            states: {
                hover: { background: layerHover, color: 'var(--color-base-content)' },
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        'visibility-trigger': {
            base: fieldButton,
            states: {
                on: { color: 'var(--color-base-content)', background: 'color-mix(in oklab, var(--color-base-content) 12%, transparent)' },
                off: {},
                hover: { background: layerHover, color: 'var(--color-base-content)' },
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        // The optional outline (#468) exists to be notched for a floated
        // label. This skin's label sits above the field and never floats,
        // so the control keeps its own plain border and the outline stays
        // undisplayed: placing one changes nothing.
        outline: { base: { display: 'none' } },
        notch: { base: { display: 'none' } },
    },
    variants: {
        /** Carbon's five field heights: 32 / 40 / 48 / 64 / 80. */
        size: {
            sm: { control: { base: { minHeight: '2rem' } } },
            md: {},
            lg: { control: { base: { minHeight: '3rem' } } },
            xl: { control: { base: { minHeight: '4rem' } } },
            '2xl': { control: { base: { minHeight: '5rem' } } },
        },
    },
    // The visible ring lives on `control`; the input delegates.
    skipStates: { input: ['focus-visible'] },
};

/**
 * Carbon's text area: the same `field-01` well, drawn on the element (the
 * anatomy has no `control`). The size ramp moves the FLOOR rather than the
 * height — a text area's height is the reader's, which is what `resize` is
 * for; Carbon's own text area ships a `rows`-driven default and a resize
 * handle for the same reason.
 */
export const textarea: RecipeInput = {
    component: 'textarea',
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...fieldLabel },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--carbon-danger)' },
                required: {},
            },
        },
        textarea: {
            base: {
                ...field01,
                display: 'block',
                width: '100%',
                // border-box, or `width: 100%` plus the padding and border is
                // wider than the column it fills — 26–34px at phone width (#45).
                boxSizing: 'border-box',
                minWidth: '0',
                minHeight: '5rem',
                appearance: 'none',
                color: 'var(--color-base-content)',
                font: 'inherit',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-normal)',
                padding: 'var(--space-sm) var(--space-md)',
                resize: 'vertical',
                transition: motion('background'),
            },
            states: {
                ...fieldHover,
                invalid: { outline: '2px solid var(--carbon-danger)', outlineOffset: '-2px' },
                disabled: { opacity: 'var(--disabled-opacity)', borderBlockEndColor: 'transparent', cursor: 'not-allowed' },
                readonly: {},
                required: {},
                ...focusRing,
            },
            selectors: {
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)' },
            },
        },
    },
    variants: {
        size: {
            sm: { textarea: { base: { minHeight: '4rem' } } },
            md: {},
            lg: { textarea: { base: { minHeight: '6rem' } } },
            xl: { textarea: { base: { minHeight: '8rem' } } },
            '2xl': { textarea: { base: { minHeight: '10rem' } } },
        },
    },
};

// ── Content tier (#311) ───────────────────────────────────────────────────
/**
 * Carbon's tile: a layer surface, square corners, no shadow — depth here is
 * the layer ramp, not elevation. No `color` axis (`roles: {}`), so the five
 * Carbon steps are the only ramp these four carry.
 */
export const card: RecipeInput = {
    component: 'card',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--card-pad': 'The card padding.',
        },
    },
    tokens: { '--card-pad': 'var(--space-lg)' },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--carbon-line)',
                borderRadius: 'var(--radius-box)',
                overflow: 'hidden',
            },
        },
        /**
         * Media (#302) — Carbon's tile media: flush to the tile's edges on
         * the layer below it, square like everything on the grid.
         */
        media: {
            base: {
                display: 'block',
                margin: '0',
                inlineSize: '100%',
                objectFit: 'cover',
                background: 'var(--color-base-300)',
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
                // The corners it shares with the card (#302): the root clips
                // too, but an asChild <img> is the band itself and rounds on
                // its own.
                '&:first-child': { borderStartStartRadius: 'calc(var(--radius-box) - var(--border))', borderStartEndRadius: 'calc(var(--radius-box) - var(--border))' },
                '&:last-child': { borderEndStartRadius: 'calc(var(--radius-box) - var(--border))', borderEndEndRadius: 'calc(var(--radius-box) - var(--border))' },
            },
        },
        header: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2xs)',
                padding: 'var(--card-pad) var(--card-pad) 0',
            },
        },
        title: {
            base: {
                margin: '0',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-md)',
                fontWeight: 'var(--weight-semibold)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        description: {
            base: {
                margin: '0',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                color: 'color-mix(in oklab, var(--color-base-content) 78%, transparent)',
            },
        },
        body: {
            base: {
                padding: 'var(--card-pad)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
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
        size: {
            sm: { root: { base: { '--card-pad': 'var(--space-md)' } } },
            md: {},
            lg: { root: { base: { '--card-pad': 'var(--space-xl)' } } },
            xl: { root: { base: { '--card-pad': 'var(--space-2xl)' } } },
            '2xl': { root: { base: { '--card-pad': 'var(--space-2xl)' } } },
        },
    },
};

/**
 * Carbon's inline notification: the 3px status rule on the reading edge over
 * a layer fill, square corners, and the text left where the layer put it.
 */
export const alert: RecipeInput = {
    component: 'alert',
    parts: {
        root: {
            base: {
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto',
                alignItems: 'start',
                gap: 'var(--space-2xs) var(--space-md)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                borderRadius: 'var(--radius-box)',
                borderInlineStart: '3px solid var(--carbon-danger)',
                padding: 'var(--space-md) var(--space-lg)',
            },
            states: { open: {}, closed: {} },
        },
        icon: {
            base: {
                gridRow: '1 / span 2',
                display: 'inline-flex',
                alignItems: 'center',
                color: 'var(--carbon-danger)',
                fontSize: 'var(--text-md)',
                lineHeight: 'var(--leading-none)',
            },
        },
        title: {
            base: {
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        description: {
            base: {
                gridColumn: '2',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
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
                borderRadius: '0',
                padding: 'var(--space-2xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { background: layerActive } },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { padding: 'var(--space-sm) var(--space-md)' } } },
            md: {},
            lg: { root: { base: { padding: 'var(--space-lg) var(--space-xl)' } } },
            xl: { root: { base: { padding: 'var(--space-xl) var(--space-2xl)' } } },
            '2xl': { root: { base: { padding: 'var(--space-2xl)' } } },
        },
    },
};

/**
 * EmptyState (zero#131) — Carbon's empty-state pattern: an illustration,
 * a heading and a body ranged left on the layer, with the actions below.
 * No colour axis (`roles: {}`); the icon takes the interactive ink.
 */
export const emptyState: RecipeInput = {
    component: 'empty-state',
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                gap: 'var(--space-sm)',
                padding: 'var(--space-2xl) var(--space-xl)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                borderRadius: 'var(--radius-box)',
            },
        },
        icon: {
            base: {
                display: 'inline-flex',
                color: 'var(--carbon-interactive)',
                fontSize: 'var(--text-3xl)',
                lineHeight: 'var(--leading-none)',
                marginBlockEnd: 'var(--space-xs)',
            },
        },
        title: {
            base: {
                margin: '0',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-lg)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        description: {
            base: {
                maxInlineSize: '40ch',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-normal)',
            },
        },
        actions: {
            base: {
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--space-sm)',
                marginBlockStart: 'var(--space-md)',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { padding: 'var(--space-lg)', gap: 'var(--space-xs)' } }, icon: { base: { fontSize: 'var(--text-2xl)' } }, title: { base: { fontSize: 'var(--text-md)' } }, description: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { padding: 'calc(var(--space-2xl) * 1.5) var(--space-2xl)', gap: 'var(--space-md)' } }, icon: { base: { fontSize: 'var(--text-3xl)' } }, title: { base: { fontSize: 'var(--text-xl)' } }, description: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { padding: 'calc(var(--space-2xl) * 2) var(--space-2xl)', gap: 'var(--space-lg)' } }, icon: { base: { fontSize: 'var(--text-3xl)' } }, title: { base: { fontSize: 'var(--text-2xl)' } }, description: { base: { fontSize: 'var(--text-md)' } } },
            '2xl': { root: { base: { padding: 'calc(var(--space-2xl) * 2.5) var(--space-2xl)', gap: 'var(--space-lg)' } }, icon: { base: { fontSize: 'var(--text-3xl)' } }, title: { base: { fontSize: 'var(--text-3xl)' } }, description: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

/** Carbon's tag: a square-cornered chip on the layer above the surface. */
export const badge: RecipeInput = {
    component: 'badge',
    tokens: {
        '--badge-dot': 'currentColor',
        '--badge-dot-ring': 'currentColor',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375em',
                background: 'var(--color-base-300)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid transparent',
                borderRadius: 'var(--radius-selector)',
                padding: '0 var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-normal)',
                whiteSpace: 'nowrap',
                textDecoration: 'none',
            },
        },
        // The status dot (zero#130). At rest it is the pill's INK — a dot in
        // `currentColor` is legible on whatever fill the pill has — and
        // this design system declares no colour axis, so the dot is only
        // ever the pill's ink. `running` is a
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
                    animation: 'zero-carbon-badge-pulse 1.6s ease-out infinite',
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
        size: {
            sm: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-sm)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)', padding: '0 var(--space-lg)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-2xs) var(--space-xl)' } } },
            '2xl': { root: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-xs) var(--space-2xl)' } } },
        },
    },    keyframes: {
        'zero-carbon-badge-pulse': 'from { box-shadow: 0 0 0 0 color-mix(in oklch, var(--badge-dot) 45%, transparent); } to { box-shadow: 0 0 0 0.5em transparent; }',
    },
};

/** Carbon's divider: the hairline every field and menu here is drawn with. */
export const divider: RecipeInput = {
    component: 'divider',
    tokens: { '--divider-thickness': 'var(--border)' },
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
                '&[data-orientation="horizontal"]::before': { borderBlockStart: 'var(--divider-thickness) solid var(--carbon-line)' },
                '&[data-orientation="horizontal"]::after': { borderBlockStart: 'var(--divider-thickness) solid var(--carbon-line)' },
                '&[data-orientation="vertical"]': { flexDirection: 'column', minBlockSize: '1em' },
                '&[data-orientation="vertical"]::before': { borderInlineStart: 'var(--divider-thickness) solid var(--carbon-line)' },
                '&[data-orientation="vertical"]::after': { borderInlineStart: 'var(--divider-thickness) solid var(--carbon-line)' },
                // A placed label sits flush at its edge: the segment on
                // that side goes, and the other one takes the whole run.
                '&:has(> [data-scope="divider"][data-part="label"][data-placement="start"])::before': { display: 'none' },
                '&:has(> [data-scope="divider"][data-part="label"][data-placement="end"])::after': { display: 'none' },
            },
        },
        label: {
            base: {
                // Carbon's label-01: 12px, the secondary text tone.
                flex: 'none',
                paddingInline: 'var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                letterSpacing: '0.32px',
                whiteSpace: 'nowrap',
                color: 'color-mix(in oklab, var(--color-base-content) 78%, transparent)',
            },
            selectors: {
                '[data-scope="divider"][data-part="root"][data-orientation="vertical"] > &': {
                    paddingInline: '0',
                    paddingBlock: 'var(--space-sm)',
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
        // No `color` axis: this design system declares `roles: {}`, so a
        // divider has exactly one ink and the ramp moves its weight alone.
        size: {
            sm: { root: { base: { '--divider-thickness': 'var(--border)' } } },
            md: {},
            lg: { root: { base: { '--divider-thickness': 'calc(var(--border) * 2)' } } },
            xl: { root: { base: { '--divider-thickness': 'calc(var(--border) * 3)' } } },
            '2xl': { root: { base: { '--divider-thickness': 'calc(var(--border) * 4)' } } },
        },
    },
};

// ── Loading (#314) ────────────────────────────────────────────────────────
/**
 * Skeleton — see zero-basic's for the shared reasoning: children stay in the
 * DOM, `loading` blanks them with `color: transparent`, the loop STOPS under
 * reduced motion rather than speeding up, and the static fallback is a flat
 * fill that still reads as "not content yet".
 *
 * No `color` axis: this design system declares `roles: {}`, so the size ramp
 * is the only one these two carry.
 */
export const skeleton: RecipeInput = {
    component: 'skeleton',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--skeleton-fill': 'The placeholder fill.',
        },
    },
    tokens: { '--skeleton-fill': 'var(--color-base-300)' },
    parts: {
        root: {
            base: { borderRadius: 'var(--radius-box)' },
            states: {
                loading: {
                    color: 'transparent',
                    background: 'var(--skeleton-fill)',
                    animation: 'zero-carbon-skeleton 1.6s ease-in-out infinite',
                    userSelect: 'none',
                    pointerEvents: 'none',
                },
                loaded: {},
            },
            at: { 'reduced-motion': { states: { loading: { animation: 'none' } } } },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { borderRadius: 'var(--radius-selector)' } } },
            md: {},
            lg: { root: { base: { borderRadius: 'var(--radius-box)' } } },
            xl: { root: { base: { borderRadius: 'var(--radius-box)' } } },
            '2xl': { root: { base: { borderRadius: 'var(--radius-box)' } } },
        },
    },
    keyframes: { 'zero-carbon-skeleton': 'from, to { opacity: 1; } 50% { opacity: 0.55; }' },
};

/**
 * Spinner — a ring with one segment in the ink, turning. Borders rather than a
 * gradient so it survives `forced-colors`. Under reduced motion it STOPS; the
 * inked segment is what carries the meaning standing still.
 */
export const spinner: RecipeInput = {
    component: 'spinner',
    tokens: {
        '--spinner-size': 'calc(var(--size-field) * 5)',
        '--spinner-ink': 'var(--carbon-interactive)',
        '--spinner-track': 'var(--carbon-line)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-block',
                inlineSize: 'var(--spinner-size)',
                blockSize: 'var(--spinner-size)',
                boxSizing: 'border-box',
                borderRadius: '50%',
                border: 'calc(var(--border) * 2) solid var(--spinner-track)',
                borderBlockStartColor: 'var(--spinner-ink)',
                animation: 'zero-carbon-spin 0.7s linear infinite',
            },
            at: { 'reduced-motion': { base: { animation: 'none' } } },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 4)' } } },
            md: {},
            lg: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 7)' } } },
            xl: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 9)' } } },
            '2xl': { root: { base: { '--spinner-size': 'calc(var(--size-field) * 10)' } } },
        },
    },
    keyframes: { 'zero-carbon-spin': 'to { transform: rotate(360deg); }' },
};

// ── The content-tier sweep (#334) ─────────────────────────────────────────
/**
 * Carbon kbd: IBM Plex Mono in a sharp-cornered field-tone chip — the same
 * layer-line grammar every field here uses, at glyph scale. No colour axis;
 * the fused `kind` vocabulary stays Button-only (#183).
 */
export const kbd: RecipeInput = {
    component: 'kbd',
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: '1.75em',
                padding: '0 var(--space-sm)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--carbon-line)',
                borderRadius: '0',
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-normal)',
                whiteSpace: 'nowrap',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-xs)', minInlineSize: '1.5em' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)', padding: '0 var(--space-md)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-2xs) var(--space-lg)' } } },
            '2xl': { root: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-xs) var(--space-xl)' } } },
        },
    },
};

/**
 * Status — Carbon's status indicators are filled circles in the alert
 * palette; the default is the interactive blue. Border in the same ink for
 * `forced-colors`, where the fill drops and the ring stays.
 */
export const status: RecipeInput = {
    component: 'status',
    tokens: {
        '--status-ink': 'var(--carbon-interactive)',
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
                background: 'var(--status-ink)',
                border: 'calc(var(--status-size) / 2) solid var(--status-ink)',
                borderRadius: '50%',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--status-size': 'calc(var(--size-selector) * 2)' } } },
            md: {},
            lg: { root: { base: { '--status-size': 'calc(var(--size-selector) * 3)' } } },
            xl: { root: { base: { '--status-size': 'calc(var(--size-selector) * 3.5)' } } },
            '2xl': { root: { base: { '--status-size': 'calc(var(--size-selector) * 4)' } } },
        },
    },
};

/**
 * Indicator — pure position; the item's content brings its own paint. Size
 * moves the type scale a bare-text item renders at.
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
        size: {
            sm: { item: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { item: { base: { fontSize: 'var(--text-md)' } } },
            xl: { item: { base: { fontSize: 'var(--text-lg)' } } },
            '2xl': { item: { base: { fontSize: 'var(--text-xl)' } } },
        },
    },
};

/** Carbon stats: the layer surface, hairline joins, IBM Plex numerals. */
export const stats: RecipeInput = {
    component: 'stats',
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
                background: 'var(--color-base-200)',
                border: 'var(--border) solid var(--carbon-line)',
                borderRadius: '0',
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
                    borderInlineStart: 'var(--border) solid var(--carbon-line)',
                },
                '&[data-orientation="vertical"] + &': {
                    borderBlockStart: 'var(--border) solid var(--carbon-line)',
                },
            },
        },
        title: {
            base: {
                gridColumn: '1',
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklch, var(--color-base-content) 70%, transparent)',
            },
        },
        value: {
            base: {
                gridColumn: '1',
                // A figure is read whole: `$12 930` never breaks at its space.
                whiteSpace: 'nowrap',
                fontSize: 'var(--text-2xl)',
                fontWeight: 'var(--weight-normal)',
                fontVariantNumeric: 'tabular-nums',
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
        size: {
            sm: { value: { base: { fontSize: 'var(--text-xl)' } } },
            md: {},
            lg: { value: { base: { fontSize: 'var(--text-3xl)' } } },
            xl: { value: { base: { fontSize: 'var(--text-3xl)' } } },
            '2xl': { value: { base: { fontSize: 'var(--text-3xl)', letterSpacing: 'var(--tracking-tight)' } } },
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

/** Carbon timeline: the layer-line grammar along an axis. */
export const timeline: RecipeInput = {
    component: 'timeline',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--timeline-marker-size': 'The marker diameter.',
        },
    },
    tokens: { '--timeline-marker-size': 'calc(var(--size-selector) * 3)' },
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
                borderRadius: '50%',
                background: 'var(--carbon-interactive)',
                border: 'calc(var(--timeline-marker-size) / 2) solid var(--carbon-interactive)',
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
                background: 'var(--carbon-border-strong)',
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
                background: 'var(--color-base-200)',
                border: 'var(--border) solid var(--carbon-line)',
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
        // Title and description (#302): Carbon's heading-compact over
        // helper text — semibold with tracking, then the secondary ink.
        title: { base: { display: 'block', margin: '0', fontWeight: 'var(--weight-semibold)', letterSpacing: 'var(--tracking-wide)', lineHeight: 'var(--leading-tight)' } },
        description: { base: { display: 'block', margin: '0', marginBlockStart: 'var(--space-2xs)', color: 'color-mix(in oklab, var(--color-base-content) 78%, transparent)' } },
    },
    variants: {
        size: {
            sm: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 2.5)' } }, content: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 3.5)' } }, content: { base: { fontSize: 'var(--text-md)' } } },
            xl: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 4)' } }, content: { base: { fontSize: 'var(--text-md)' } } },
            '2xl': { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 4.5)' } }, content: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

/** Carbon chat: layer-tone blocks, sharp corners, hairline joins. */
export const chat: RecipeInput = {
    component: 'chat',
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
                padding: 'var(--space-xs) var(--space-lg)',
                fontSize: 'var(--text-sm)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--carbon-line)',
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
        size: {
            sm: { bubble: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-md)' } } },
            md: {},
            lg: { bubble: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-md) var(--space-lg)' } } },
            xl: { bubble: { base: { fontSize: 'var(--text-lg)', padding: 'var(--space-md) var(--space-xl)' } } },
            '2xl': { bubble: { base: { fontSize: 'var(--text-lg)', padding: 'var(--space-lg) var(--space-2xl)' } } },
        },
    },
};

/**
 * ChatLog — a flush layer that scrolls (Carbon draws regions with layers,
 * not boxes: square corners, no outline, the inset 2px focus ring). No
 * colour axis (`roles: {}`), so the jump trigger is Carbon's small primary
 * button — `$button-primary` fill, square, its own hover and active steps —
 * floated over the rows by `position: sticky` at the layer's foot. Its
 * negative block margin gives back the line it would take, so appearing
 * moves no row.
 */
export const chatLog: RecipeInput = {
    component: 'chat-log',
    tokens: { '--chat-log-jump-size': '2rem' },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                overflowY: 'auto',
                overscrollBehaviorY: 'contain',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                padding: 'var(--space-sm) var(--space-md)',
            },
            // Drawn inside the box (negative offset): an outward ring would
            // be clipped by whatever scrolls around the transcript.
            states: { 'focus-visible': { outline: '2px solid var(--carbon-focus)', outlineOffset: '-2px' } },
        },
        content: {
            base: {
                // `auto` gathers a short transcript at the foot; a long one
                // overflows and the margin resolves to nothing.
                marginBlockStart: 'auto',
                flex: 'none',
                display: 'grid',
                rowGap: 'var(--space-xs)',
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
                gap: 'var(--space-2xs)',
                paddingInline: 'var(--space-md)',
                border: 'var(--border) solid transparent',
                borderRadius: 'var(--radius-field)',
                background: 'var(--carbon-button-primary)',
                color: 'var(--carbon-interactive-ink)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-normal)',
                letterSpacing: 'var(--tracking-wide)',
                lineHeight: 'var(--leading-tight)',
                cursor: 'pointer',
                transition: motion('background'),
            },
            states: {
                open: {},
                closed: {},
                hover: { background: 'color-mix(in oklab, var(--carbon-button-primary) 90%, black)' },
                ...focusRing,
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { background: 'color-mix(in oklab, var(--carbon-button-primary) 78%, black)' } },
        },
    },
    variants: {
        size: {
            sm: { content: { base: { rowGap: 'var(--space-2xs)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': '1.5rem', fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { content: { base: { rowGap: 'var(--space-sm)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': '2.5rem' } } },
            xl: { content: { base: { rowGap: 'var(--space-md)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': '3rem' } } },
            '2xl': { content: { base: { rowGap: 'var(--space-md)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': '4rem', fontSize: 'var(--text-md)' } } },
        },
    },
};

/** Carbon radial: interactive-blue arc; complete goes the toggle green. */
export const radialProgress: RecipeInput = {
    component: 'radial-progress',
    tokens: {
        '--radial-size': 'calc(var(--size-selector) * 16)',
        '--radial-thickness': 'calc(var(--size-selector) * 1.5)',
        '--radial-ink': 'var(--carbon-interactive)',
        '--radial-track': 'var(--color-base-300)',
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
                complete: { '--radial-ink': 'var(--carbon-toggle-on)' },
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
                    animation: 'zero-carbon-radial-spin 1.2s linear infinite',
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
                fontWeight: 'var(--weight-semibold)',
                fontVariantNumeric: 'tabular-nums',
                color: 'var(--color-base-content)',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 13)', '--radial-thickness': 'calc(var(--size-selector) * 1.25)' } } },
            md: {},
            lg: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 20)', '--radial-thickness': 'calc(var(--size-selector) * 2)' } } },
            xl: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 24)', '--radial-thickness': 'calc(var(--size-selector) * 2.5)' } } },
            '2xl': { root: { base: { '--radial-size': 'calc(var(--size-selector) * 28)', '--radial-thickness': 'calc(var(--size-selector) * 3)' } } },
        },
    },
    keyframes: { 'zero-carbon-radial-spin': 'to { transform: rotate(360deg); }' },
};

/**
 * Join — inner corners squared, seams folded to one border; the joined
 * controls keep their own chrome. Colour/size wire as on indicator: the
 * wrapper has no paint of its own.
 */
export const join: RecipeInput = {
    component: 'join',
    parts: {
        root: {
            // The group's own scroll box (#45): fused segments cannot wrap
            // without breaking the fusion, so a group wider than its column
            // scrolls — Pagination's answer. `max-inline-size` is what gives
            // an inline-level box a width to scroll in; without it the box
            // shrinks-to-fit its unbreakable content and overflows anyway.
            // No ring room: every control carbon joins draws its ring inset.
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                overflowX: 'auto',
                maxInlineSize: '100%',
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
                    marginInlineStart: 'calc(var(--border) * -1)',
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
                    marginBlockStart: 'calc(var(--border) * -1)',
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
        size: {
            sm: { item: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { item: { base: { fontSize: 'var(--text-md)' } } },
            xl: { item: { base: { fontSize: 'var(--text-lg)' } } },
            '2xl': { item: { base: { fontSize: 'var(--text-xl)' } } },
        },
    },
};

/**
 * Navbar — Carbon's UI Shell header: a flat 3rem band on the shell surface
 * with a single line under it, square everywhere. Size-only: this design
 * system declares no colour axis.
 */
export const navbar: RecipeInput = {
    component: 'navbar',
    parts: {
        root: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                minBlockSize: '3rem',
                paddingInline: 'var(--space-md)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                borderBlockEnd: 'var(--border) solid var(--carbon-line)',
                borderRadius: '0',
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
        size: {
            sm: { root: { base: { minBlockSize: '2.5rem', fontSize: 'var(--text-sm)' } } },
            md: {},
            lg: { root: { base: { minBlockSize: '3.5rem' } } },
            xl: { root: { base: { minBlockSize: '4rem' } } },
            '2xl': { root: { base: { minBlockSize: '5rem', fontSize: 'var(--text-lg)' } } },
        },
    },
};

/**
 * NavList (zero#132) — Carbon's side-nav: square rows on the layer, the
 * hover wash, and the current page marked by the interactive rule at its
 * reading edge over a selected layer — the tab's answer, one level down.
 * No colour axis (`roles: {}`).
 */
export const navList: RecipeInput = {
    component: 'nav-list',
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-lg)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
            },
        },
        group: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
        },
        heading: {
            base: {
                padding: '0 var(--space-lg)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
            },
        },
        list: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: '0',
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
                color: 'var(--color-base-content)',
                padding: 'var(--space-sm) var(--space-lg)',
                borderRadius: '0',
                borderInlineStart: '3px solid transparent',
                lineHeight: 'var(--leading-tight)',
                transition: motion('background, color'),
            },
            states: {
                hover: { background: layerHover },
                active: { background: layerActive, borderInlineStartColor: 'var(--carbon-interactive)', fontWeight: 'var(--weight-semibold)' },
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
                fontSize: 'var(--text-xs)',
                fontVariantNumeric: 'tabular-nums',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { fontSize: 'var(--text-xs)' } }, link: { base: { padding: 'var(--space-xs) var(--space-md)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } }, link: { base: { padding: 'var(--space-md) var(--space-xl)' } } },
            xl: { root: { base: { fontSize: 'var(--text-lg)' } }, link: { base: { padding: 'var(--space-lg) var(--space-xl)' } } },
            '2xl': { root: { base: { fontSize: 'var(--text-xl)' } }, link: { base: { padding: 'var(--space-xl) var(--space-2xl)' } } },
        },
    },
};

/**
 * Breadcrumbs — Carbon's breadcrumb: body-compact links in the secondary
 * text ink, underline only on hover, the current page in full text ink
 * with weight. Size-only; the focus ring is the shared `--carbon-focus`.
 */
export const breadcrumbs: RecipeInput = {
    component: 'breadcrumbs',
    parts: {
        root: {
            base: {
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
            },
        },
        list: {
            base: {
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                listStyle: 'none',
                margin: '0',
                padding: '0',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
            },
            // `closed` is presence: the runtime hides the part (#295).
            states: { open: {}, closed: {} },
        },
        link: {
            base: {
                color: 'color-mix(in oklch, var(--color-base-content) 75%, transparent)',
                textDecoration: 'none',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { color: 'var(--color-base-content)', textDecoration: 'underline' },
                active: {
                    color: 'var(--color-base-content)',
                    fontWeight: 'var(--weight-semibold)',
                },
                inactive: {},
                'focus-visible': {
                    outline: '2px solid var(--carbon-focus)',
                    outlineOffset: '1px',
                },
            },
        },
        separator: {
            base: {
                color: 'color-mix(in oklch, var(--color-base-content) 45%, transparent)',
                userSelect: 'none',
            },
        },
        ellipsis: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
            },
            // `closed` is presence: the runtime hides the part (#295).
            states: { open: {}, closed: {} },
        },
        'ellipsis-trigger': {
            base: {
                appearance: 'none',
                background: 'transparent',
                border: '0',
                borderRadius: '0',
                padding: '0 var(--space-2xs)',
                margin: '0',
                font: 'inherit',
                lineHeight: 'inherit',
                color: 'color-mix(in oklch, var(--color-base-content) 75%, transparent)',
                cursor: 'pointer',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { color: 'var(--color-base-content)', textDecoration: 'underline' },
                'focus-visible': {
                    outline: '2px solid var(--carbon-focus)',
                    outlineOffset: '1px',
                },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)' } } },
            '2xl': { root: { base: { fontSize: 'var(--text-lg)' } } },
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
        background: 'transparent',
        color: 'var(--color-base-content)',
        border: 'none',
        borderRadius: '0',
        fontSize: 'calc(var(--pg-font) * 1.2)',
        lineHeight: 'var(--leading-none)',
        appearance: 'none',
        // Link mode renders an <a> (#294): no UA underline.
        textDecoration: 'none',
        cursor: 'pointer',
        transition: motion('background'),
    },
    states: {
        hover: { background: 'var(--color-base-200)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
        [`&${rtl}`]: { scale: '-1 1' },
    },
};

/**
 * Pagination — Carbon's square page cells: transparent at rest, layer-hover,
 * the current page marked the Carbon way — a 2px interactive rule on the
 * block-start edge over a raised layer, plus weight (Carbon marks selection
 * with rules, not fills). Size-only; glyphs flip under the rtl guard.
 */
export const pagination: RecipeInput = {
    component: 'pagination',
    tokens: {
        '--pg-size': 'calc(var(--size-field) * 10)',
        '--pg-font': 'var(--text-sm)',
    },
    parts: {
        root: {
            // The row's own scroll box (#44): the window is constant-width by
            // design, so a narrow container scrolls it rather than clipping it —
            // Table's answer. No padding: the focus ring is drawn inset.
            base: { display: 'flex', alignItems: 'center', gap: '0', overflowX: 'auto' },
        },
        item: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: 'var(--pg-size)',
                blockSize: 'var(--pg-size)',
                paddingInline: 'var(--space-2xs)',
                background: 'transparent',
                color: 'var(--color-base-content)',
                border: 'none',
                borderRadius: '0',
                fontSize: 'var(--pg-font)',
                fontVariantNumeric: 'tabular-nums',
                appearance: 'none',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: motion('background, color'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                active: {
                    background: 'var(--color-base-200)',
                    boxShadow: 'inset 0 2px 0 0 var(--color-base-content)',
                    fontWeight: 'var(--weight-semibold)',
                },
                inactive: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        ellipsis: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: 'var(--pg-size)',
                blockSize: 'var(--pg-size)',
                color: 'color-mix(in oklch, var(--color-base-content) 55%, transparent)',
                fontSize: 'var(--pg-font)',
                userSelect: 'none',
            },
        },
        'first-trigger': pageTrigger,
        'prev-trigger': pageTrigger,
        'next-trigger': pageTrigger,
        'last-trigger': pageTrigger,
    },
    variants: {
        size: {
            sm: { root: { base: { '--pg-size': 'calc(var(--size-field) * 9)', '--pg-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--pg-size': 'calc(var(--size-field) * 12)' } } },
            xl: { root: { base: { '--pg-size': 'calc(var(--size-field) * 13)', '--pg-font': 'var(--text-md)' } } },
            '2xl': { root: { base: { '--pg-size': 'calc(var(--size-field) * 14)', '--pg-font': 'var(--text-md)' } } },
        },
    },
};

/** A Steps root holding wizard parts (#296) — the panel or the triggers. */
const STEPS_WIZARD = '&:has(> [data-scope="steps"]:is([data-part="content"], [data-part="prev-trigger"], [data-part="next-trigger"]))';

/** Steps' Back/Next (#296): the ghost trigger, climbing the layer ramp. */
const stepsTrigger: PartStyles = {
    base: { ...ghostTrigger.base, flex: '0 0 auto', alignSelf: 'flex-start' },
    states: {
        hover: { background: 'var(--color-base-200)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: ghostTrigger.selectors,
};

/**
 * Steps — Carbon's ProgressIndicator: the discs are the one circle Carbon
 * allows itself (its step markers are SVG rings) — a border ring at rest,
 * filled once walked, the current one filled AND double-ringed. Size-only;
 * progress is marked with fill and weight, never colour.
 */
export const steps: RecipeInput = {
    component: 'steps',
    tokens: {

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
                [STEPS_WIZARD]: { flexWrap: 'wrap', rowGap: 'var(--space-lg)' },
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
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
            states: {
                active: { color: 'var(--color-base-content)', fontWeight: 'var(--weight-semibold)' },
                complete: { color: 'var(--color-base-content)' },
                inactive: { color: 'color-mix(in oklch, var(--color-base-content) 65%, transparent)' },
                // Carbon's invalid step, whatever its phase: after the
                // phases, so it wins at equal weight.
                invalid: { color: 'var(--carbon-danger)' },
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
                borderRadius: '9999px',
                fontSize: 'calc(var(--steps-ind) * 0.45)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                position: 'relative',
                zIndex: '1',
                flexShrink: '0',
                border: 'var(--border) solid var(--color-base-content)',
                transition: motion('background, color'),
            },
            states: {
                active: { background: 'var(--color-base-content)', color: 'var(--color-base-100)', boxShadow: '0 0 0 2px var(--color-base-100), 0 0 0 3px var(--color-base-content)' },
                complete: { background: 'var(--color-base-content)', color: 'var(--color-base-100)' },
                inactive: { background: 'transparent', color: 'var(--color-base-content)' },
                invalid: { background: 'var(--carbon-danger)', color: 'var(--carbon-danger-ink)', borderColor: 'var(--carbon-danger)' },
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
                invalid: { background: 'var(--carbon-danger)' },
            },
        },
        title: {
            base: {
                fontWeight: 'var(--weight-medium)',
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
         * The active step's panel: a full-width line under the rail (the
         * wizard wrap above). Inactive panels are `hidden`, so they need no
         * rule.
         */
        content: {
            base: {
                flex: '1 0 100%',
                fontSize: 'var(--text-md)',
                color: 'var(--color-base-content)',
            },
            states: { active: {}, inactive: {} },
        },
        // Back/Next are the ghost trigger; Next takes the far end of their line.
        'prev-trigger': stepsTrigger,
        'next-trigger': {
            ...stepsTrigger,
            base: { ...stepsTrigger.base, marginInlineStart: 'auto' },
        },
    },
    variants: {

        size: {
            sm: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 5)', '--steps-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 8)' } } },
            xl: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 8.5)', '--steps-font': 'var(--text-md)' } } },
            '2xl': { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 9)', '--steps-font': 'var(--text-md)' } } },
        },
    },
};

/**
 * The modal sheet's slide (#83): in from its edge, back out to it.
 *
 * `translate` is physical, so the travel is a custom property — the whole
 * `x y` pair — that flips with the placement AND the direction: off the
 * reading start is leftward in LTR and rightward in RTL (the `rtl` hedge, as
 * everywhere here), while a `top` / `bottom` sheet travels on Y and mirrors
 * in neither (#291). Keyed on
 * `data-l-dock="sheet"`, the regime, which holds through the exit where
 * `:modal` does not, so the slide-out leaves from the sheet's own box.
 * Opacity stays at 1: the travel is the transition. Each direction rides the
 * transition declared at its destination; reduced motion drops both.
 */
const sheetSlide = (enter: string, exit: string): PartStyles => {
    const sheet = '&[data-l-dock="sheet"]';
    const open = `${sheet}[data-state="open"]`;
    const travel = (tempo: string): string => {
        const duration = tempo.split(' ')[0];
        // `transform` rides along for the swipe's spring back (#293).
        return `translate ${tempo}, transform ${tempo}, display ${duration} allow-discrete, overlay ${duration} allow-discrete`;
    };
    return {
        base: { '--drawer-travel': '-100% 0' },
        selectors: {
            '&[data-placement="end"]': { '--drawer-travel': '100% 0' },
            [`&[data-placement="start"]${rtl}`]: { '--drawer-travel': '100% 0' },
            [`&[data-placement="end"]${rtl}`]: { '--drawer-travel': '-100% 0' },
            // The block edges travel on Y, and no direction mirrors them (#291).
            '&[data-placement="top"]': { '--drawer-travel': '0 -100%' },
            '&[data-placement="bottom"]': { '--drawer-travel': '0 100%' },
            [sheet]: { opacity: '1', translate: 'var(--drawer-travel)', transition: travel(exit) },
            [open]: { translate: 'none', transition: travel(enter) },
        },
        at: {
            'starting-style': { selectors: { [open]: { opacity: '1', translate: 'var(--drawer-travel)' } } },
            'reduced-motion': { selectors: { [sheet]: { transition: 'none' }, [open]: { transition: 'none' } } },
        },
    };
};

/**
 * Drawer — Carbon's side panel: the $layer-01 sheet with a single line on
 * its inner edge, square of course, sliding in from its edge on the
 * productive entrance curve and out on the exit one (#83). Base render is
 * the inline mode; `data-l-dock="sheet"` is the top-layer edge sheet —
 * the regime rather than `:modal`, so it keeps its box through the exit.
 * Size-only, on the trigger.
 */
export const drawer: RecipeInput = {
    component: 'drawer',
    parts: {
        trigger: ghostTrigger,
        panel: withPresence(withPresence(popupPresence('none'), sheetSlide(
            'var(--duration-slow) var(--ease-decelerate)',
            'var(--duration-normal) var(--ease-accelerate)',
        )), {
            base: {
                padding: 'var(--space-lg)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--carbon-line)',
                borderRadius: '0',
                fontFamily: 'var(--font-sans)',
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
                    boxShadow: 'var(--shadow-xl)',
                },
                '&[data-placement="start"][data-l-dock="sheet"]': {
                    insetInlineStart: '0',
                    insetInlineEnd: 'auto',
                    borderInlineEnd: 'var(--border) solid var(--carbon-line)',
                },
                '&[data-placement="end"][data-l-dock="sheet"]': {
                    insetInlineStart: 'auto',
                    insetInlineEnd: '0',
                    borderInlineStart: 'var(--border) solid var(--carbon-line)',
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
                    borderBlockEnd: 'var(--border) solid var(--carbon-line)',
                },
                '&[data-placement="bottom"][data-l-dock="sheet"]': {
                    insetBlockStart: 'auto',
                    insetBlockEnd: '0',
                    insetInlineStart: '0',
                    insetInlineEnd: '0',
                    marginInline: 'auto',
                    blockSize: 'auto',
                    maxBlockSize: '85dvh',
                    borderBlockStart: 'var(--border) solid var(--carbon-line)',
                },
            },
        }),
        backdrop: {
            base: {
                background: 'oklch(0% 0 0 / 0.5)',
                opacity: '0',
                transition: 'opacity var(--duration-normal) var(--ease-standard), '
                    + 'display var(--duration-normal) allow-discrete, '
                    + 'overlay var(--duration-normal) allow-discrete',
            },
            states: { open: { opacity: '1' }, closed: {} },
            at: {
                'starting-style': { states: { open: { opacity: '0' } } },
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
        title: {
            base: {
                margin: '0 0 var(--space-md)',
                fontSize: 'var(--text-xl)',
                fontWeight: 'var(--weight-normal)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        close: (() => {
            const shared = ghostIconButton('3rem');
            return {
                ...shared,
                base: {
                    ...shared.base,
                    width: 'auto',
                    height: 'auto',
                    justifyContent: 'flex-start',
                    padding: 'var(--space-xs) var(--space-md)',
                    fontFamily: 'var(--font-sans)',
                    fontSize: 'var(--text-sm)',
                    letterSpacing: 'var(--tracking-wide)',
                },
            };
        })(),
    },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

/**
 * Carbon data table: no outer chrome (the page layer is the chrome), a
 * base-200 header band, hairline `--carbon-line` row rules, and the layer
 * washes for interaction — selected rows on the 15% active layer. `zebra`
 * is Carbon's `useZebraStyles` (the api maps it). Square everything.
 */
export const table: RecipeInput = {
    component: 'table',
    // A sortable header cell (any sort state) hands its padding to the
    // trigger that fills it; the trigger and indicator paint the direction.
    sameAs: { 'header-cell': { descending: 'ascending', none: 'ascending' } },
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--table-cell-align': 'Cell text alignment; zero writes it inline from the column spec.',
            '--table-pad-block': 'Cell block padding.',
            '--table-pad-inline': 'Cell inline padding.',
            '--table-font': 'The table font size.',
        },
    },
    tokens: {
        // The column spec's alignment (#55): a cell that names an aligned
        // column overrides it inline; everything else reads `start`.
        '--table-cell-align': 'start',
        '--table-pad-block': 'var(--space-sm)',
        '--table-pad-inline': 'var(--space-md)',
        '--table-font': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: {
                overflowX: 'auto',
                background: 'var(--color-base-100)',
            },
            // The scroll box is a keyboard stop (#270): Carbon's own inset
            // focus ring, which already stays inside the box it marks.
            states: { ...focusRing },
        // Stacked (Table.Root stack, #55): zero lays each row out as a block
        // below the table's breakpoint; the card it becomes is drawn here.
            at: tableStackAt(tokens, 'root', { background: 'transparent' }),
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
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
            },
            at: tableStackAt(tokens, 'caption', { paddingInline: '0' }),
        },
        head: {
            base: { background: 'var(--color-base-200)' },
        },
        body: { at: tableStackAt(tokens, 'body', { rowGap: 'var(--space-sm)' }) },
        foot: {
            base: {
                background: 'var(--color-base-200)',
                fontSize: 'var(--text-xs)',
            },
            at: tableStackAt(tokens, 'foot', { rowGap: 'var(--space-sm)', marginBlockStart: 'var(--space-sm)', background: 'transparent' }),
        },
        row: {
            base: { borderBlockEnd: 'var(--border) solid var(--carbon-line)' },
            states: {
                selected: { background: layerActive },
            },
            // A square tile on the layer, ruled like a row.
            at: tableStackAt(tokens, 'row', {
                background: 'var(--color-base-200)',
                borderBlockEnd: 'var(--border) solid var(--carbon-line)',
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
            }),
        },
        'header-cell': {
            base: {
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
                textAlign: 'var(--table-cell-align)',
                fontWeight: 'var(--weight-semibold)',
                fontSize: 'var(--table-font)',
            },
            states: { ascending: { padding: '0' }, descending: { padding: '0' }, none: { padding: '0' } },
            at: tableStackAt(tokens, 'header-cell', { paddingInline: '0' }),
        },
        // Sorting (#286): Carbon's sortable header is the whole cell — the
        // cell gives its padding to the trigger, which fills it and takes the
        // layer's hover and active fills; the arrow turns with the direction.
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
                justifyContent: 'space-between',
                gap: 'var(--space-xs)',
                boxSizing: 'border-box',
                inlineSize: '100%',
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
                borderRadius: '0',
                background: 'transparent',
                color: 'inherit',
                transition: 'background-color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                ascending: {},
                descending: {},
                none: {},
                hover: { background: layerHover },
                disabled: { cursor: 'not-allowed', opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { background: layerActive } },
            at: { 'reduced-motion': { base: { transition: 'none' } } },
        },
        // The arrow: zero's ▲ turned for descending. Carbon shows an unsorted
        // column's arrow only under the hovered or focused trigger.
        'sort-indicator': {
            base: {
                display: 'inline-block',
                fontSize: '0.75em',
                lineHeight: '1',
                transition: 'transform var(--duration-fast) var(--ease-standard)',
            },
            states: {
                ascending: {},
                descending: { transform: 'rotate(180deg)' },
                none: { opacity: '0' },
            },
            selectors: { '[data-scope="table"][data-part="sort-trigger"]:is(:hover, [data-focus-visible]) > &[data-state="none"]': { opacity: '1' } },
            at: { 'reduced-motion': { base: { transition: 'none' } } },
        },
        cell: {
            base: {
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
                textAlign: 'var(--table-cell-align)',
            },
            at: tableStackAt(tokens, 'cell', { paddingInline: '0', paddingBlock: 'var(--space-xs)' }),
        },
        // A stacked cell's column label: Carbon's label-01 — small, secondary text.
        'cell-label': {
            base: {
                fontSize: 'var(--text-xs)',
                letterSpacing: 'var(--tracking-wide)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--table-pad-block': 'calc(var(--space-xs) / 2)', '--table-pad-inline': 'var(--space-sm)', '--table-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--table-pad-block': 'var(--space-md)', '--table-pad-inline': 'var(--space-lg)', '--table-font': 'var(--text-sm)' } } },
            xl: { root: { base: { '--table-pad-block': 'var(--space-md)', '--table-pad-inline': 'var(--space-lg)', '--table-font': 'var(--text-md)' } } },
            '2xl': { root: { base: { '--table-pad-block': 'var(--space-lg)', '--table-pad-inline': 'var(--space-xl)', '--table-font': 'var(--text-md)' } } },
        },
    },
    modifiers: {
        zebra: {
            row: {
                selectors: {
                    '[data-scope="table"][data-part="body"] > &:nth-child(even):not([data-selected])': {
                        background: layerHover,
                    },
                },
            },
        },
    },
};

/**
 * Carbon file uploader: a tertiary-button trigger (interactive ink on a
 * transparent fill), a dashed layer dropzone that fills toward the
 * interactive blue under a hovering drag, and square item rows on the
 * base-200 layer — Carbon's own uploader look. Square everything.
 */
export const fileUpload: RecipeInput = {
    component: 'file-upload',
    tokens: {
        '--fu-pad': 'var(--space-lg)',
        '--fu-font': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: { display: 'grid', gap: 'var(--space-sm)', justifyItems: 'start' },
        },
        label: {
            base: { fontSize: 'var(--text-xs)', color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        trigger: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                padding: 'var(--space-sm) var(--space-lg)',
                fontSize: 'var(--fu-font)',
                lineHeight: 'var(--leading-none)',
                color: 'var(--carbon-interactive)',
                background: 'transparent',
                border: 'var(--border) solid var(--carbon-interactive)',
                borderRadius: '0',
                cursor: 'pointer',
            },
            states: {
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                invalid: { borderColor: 'var(--carbon-danger)', color: 'var(--carbon-danger)' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
            },
        },
        dropzone: {
            base: {
                justifySelf: 'stretch',
                padding: 'var(--fu-pad)',
                textAlign: 'center',
                fontSize: 'var(--fu-font)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
                border: 'var(--border) dashed var(--carbon-border-strong)',
                background: 'var(--color-base-100)',
                cursor: 'pointer',
            },
            states: {
                highlighted: {
                    borderColor: 'var(--carbon-interactive)',
                    borderStyle: 'solid',
                    background: layerHover,
                    color: 'var(--color-base-content)',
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
                gap: 'var(--space-2xs)',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-md)',
                background: 'var(--color-base-200)',
            },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                // A rejected file the app renders through Item: Carbon's
                // invalid file row is a 2px danger outline drawn inside.
                invalid: { outline: '2px solid var(--carbon-danger)', outlineOffset: '-2px' },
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
                fontSize: 'var(--text-xs)',
                fontVariantNumeric: 'tabular-nums',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
            },
        },
        'item-remove': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                borderRadius: '0',
                padding: 'var(--space-2xs) var(--space-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        // Carbon's ghost button, small: square, layer hover, at text size.
        'clear-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'var(--carbon-interactive)',
                borderRadius: '0',
                padding: 'var(--space-2xs) var(--space-sm)',
                fontSize: 'var(--fu-font)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--fu-pad': 'var(--space-md)', '--fu-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--fu-pad': 'var(--space-xl)', '--fu-font': 'var(--text-sm)' } } },
            xl: { root: { base: { '--fu-pad': 'var(--space-xl)', '--fu-font': 'var(--text-md)' } } },
            '2xl': { root: { base: { '--fu-pad': 'calc(var(--space-xl) * 1.25)', '--fu-font': 'var(--text-md)' } } },
        },
    },
};

/**
 * Carbon carousel: square everything — the nav triggers are ghost-square
 * buttons with the layer washes, the dots square marks: a strong-border
 * outline resting, the interactive blue filling the active one.
 */
export const carousel: RecipeInput = {
    component: 'carousel',
    tokens: {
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
                background: 'var(--color-base-100)',
            },
            selectors: {
                // The viewport is a tab stop (scrollable-region-focusable) and
                // owes the keyboard user a ring. Real :focus-visible — no
                // runtime flag exists on this part.
                '&:focus-visible': { outline: '2px solid var(--carbon-focus)', outlineOffset: '-2px' },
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
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-none)',
                color: 'var(--color-base-content)',
                background: 'var(--color-base-200)',
                border: 'var(--border) solid var(--carbon-border-strong)',
                borderRadius: '0',
                cursor: 'pointer',
                zIndex: '1',
            },
            states: {
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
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
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-none)',
                color: 'var(--color-base-content)',
                background: 'var(--color-base-200)',
                border: 'var(--border) solid var(--carbon-border-strong)',
                borderRadius: '0',
                cursor: 'pointer',
                zIndex: '1',
            },
            states: {
                hover: { background: layerHover },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: layerActive },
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
                    border: 'calc(var(--border) * 2) solid var(--carbon-border-strong)',
                    borderRadius: '0',
                    background: 'transparent',
                },
                '&[data-state="active"]::before': {
                    background: 'var(--carbon-interactive)',
                    borderColor: 'var(--carbon-interactive)',
                },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--carousel-dot': '0.5rem', '--carousel-nav': '1.75rem' } } },
            md: {},
            lg: { root: { base: { '--carousel-dot': '0.75rem', '--carousel-nav': '2.25rem' } } },
            xl: { root: { base: { '--carousel-dot': '0.875rem', '--carousel-nav': '2.5rem' } } },
            '2xl': { root: { base: { '--carousel-dot': '1rem', '--carousel-nav': '3rem' } } },
        },
    },
};

/**
 * Carbon swap: a fast productive fade, nothing more — motion in Carbon is
 * utilitarian. Square focus, layer hover on the interactive form.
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
        size: {
            sm: { root: { base: { '--swap-size': 'var(--text-md)' } } },
            md: {},
            lg: { root: { base: { '--swap-size': 'var(--text-2xl)' } } },
            xl: { root: { base: { '--swap-size': 'var(--text-3xl)' } } },
            '2xl': { root: { base: { '--swap-size': 'var(--text-3xl)' } } },
        },
    },
};

/**
 * Countdown — display-only digits. The runtime replaces the `digits`
 * element per tick (keyed), so the enter animation below plays once per
 * change — fast and productive; a loop never exists, and reduced motion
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
                animation: 'zero-carbon-countdown-in 0.24s var(--ease-standard)',
            },
            at: {
                'reduced-motion': { base: { animation: 'none' } },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--countdown-font': 'var(--text-xl)' } } },
            md: {},
            lg: { root: { base: { '--countdown-font': 'var(--text-3xl)' } } },
            xl: { root: { base: { '--countdown-font': 'var(--text-3xl)' } } },
            '2xl': { root: { base: { '--countdown-font': 'var(--text-3xl)' } } },
        },
    },
    // One line inside a sentence (#57): the surrounding text's size and
    // weight instead of the display step. What stays is what makes
    // it a countdown — tabular digits, its ink, the per-tick entry.
    modifiers: {
        inline: { root: { base: { fontSize: 'inherit', fontWeight: 'inherit' } } },
    },
    keyframes: { 'zero-carbon-countdown-in': 'from { transform: translateY(0.5em); opacity: 0; }' },
};

/**
 * Carbon diff: the interactive blue divider with a SQUARE grip — square
 * everything — and the active layer when pressed. Size only.
 */
export const diff: RecipeInput = {
    component: 'diff',
    tokens: {
        '--diff-accent': 'var(--carbon-interactive)',
        '--diff-grip': '1.5rem',
        '--diff-hit': '2rem',
    },
    parts: {
        root: {
            base: {
                display: 'grid',
                overflow: 'hidden',
                background: 'var(--color-base-100)',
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
                // Carbon's disabled fade and not-allowed cursor (#272), as on
                // every other control; the images are content, unfaded.
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                pressed: { '--diff-accent': 'color-mix(in oklab, var(--carbon-interactive) 85%, var(--color-base-content))' },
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
                    background: 'var(--diff-accent)',
                    border: 'calc(var(--border) * 2) solid var(--diff-accent)',
                    borderRadius: '0',
                    zIndex: '1',
                },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--diff-grip': '1.25rem', '--diff-hit': '1.75rem' } } },
            md: {},
            lg: { root: { base: { '--diff-grip': '2rem', '--diff-hit': '2.5rem' } } },
            xl: { root: { base: { '--diff-grip': '2.25rem', '--diff-hit': '2.75rem' } } },
            '2xl': { root: { base: { '--diff-grip': '2.5rem', '--diff-hit': '3rem' } } },
        },
    },
};

export const recipes: RecipeInput[] = [
    tabs, collapsible, switchRecipe, dialog, popover, tooltip, hoverCard, menu, menubar,
    field, fieldset, checkbox, checkboxGroup, radioGroup, progress, slider, accordion, select, button, avatar, avatarGroup, toast, combobox,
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
