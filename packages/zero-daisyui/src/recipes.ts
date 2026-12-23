/**
 * zero-daisyui recipes — daisyUI's component look expressed against the
 * zero anatomy. Pure data; compiled to CSS by build.mjs. The point of this
 * package: a design system is data, and "looks like daisy" is one possible
 * value of that data.
 */
import type { CssProps, PartStyles, RecipeInput } from '@sigx/zero-kit';
import { axisRoles, popupArrow, popupArrowHost, tableStackAt } from '@sigx/zero-kit/define';
import { roles, tokens } from './tokens.js';

/**
 * Every role a consumer can pass as `color`, derived from the declaration
 * rather than retyped — a role declared in `tokens.ts` but missing here would
 * silently render as the default colour instead. Roles opting out of
 * `-content` or `-soft` are fills or hairlines, not action colours; this
 * design system declares none.
 */
const ROLES = axisRoles(roles);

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

const focusRing: Record<string, NonNullable<PartStyles['base']>> = {
    'focus-visible': {
        outline: '2px solid var(--color-base-content)',
        outlineOffset: '2px',
    },
};

/**
 * The focus ring on lynx, for `targets.lynx` (signalxjs/lynx#1163): the same
 * 2px ring 2px clear of the part, spelled as spread box-shadows.
 *
 * The web ring is `outline` + `outline-offset`, and neither survives on
 * lynx: its `outline` ignores `border-radius` (a square box around a
 * rounded button, a rectangle around the switch pill) and it has no
 * `outline-offset` property at all, so the ring sat flush on the fill. A
 * zero-blur shadow's spread follows the element's radius. Shadows stack
 * rather than mask, so the offset gap cannot be transparent: the inner
 * shadow paints it in `gap` — the surface the part sits on, which is what
 * the web's gap shows through to. `outline: none` retires the shared ring
 * in the same merged declaration block.
 *
 * `under` appends the part's own lynx shadows (a knob's depth relief), which
 * the focus rule would otherwise replace. `inset` draws the ring inside the
 * part, flush with its edge, for a part whose parent clips an outside ring
 * away (signalxjs/lynx#1164, the accordion trigger inside its card).
 */
const lynxFocusRing = (
    ink: string,
    { gap = 'var(--color-base-100)', under, inset = false }: { gap?: string; under?: string; inset?: boolean } = {},
): CssProps => ({
    outline: 'none',
    boxShadow: [
        ...(inset ? [`inset 0 0 0 2px ${ink}`] : [`0 0 0 2px ${gap}`, `0 0 0 4px ${ink}`]),
        ...(under ? [under] : []),
    ].join(', '),
});

/** `focusRing`'s lynx spelling — the base-content ring, as a states entry. */
const lynxFocus = (opts?: Parameters<typeof lynxFocusRing>[1]): Record<string, CssProps> => ({
    'focus-visible': lynxFocusRing('var(--color-base-content)', opts),
});

/**
 * How far each role survives in the button's INK — the colour a transparent or
 * tinted fill draws its label, border and focus ring with.
 *
 * A raw role token is a FILL colour: it is contrast-validated against its own
 * `-content` pair and against nothing else. Used as ink on a base surface it
 * has no floor at all, and daisy's palettes prove it — `neutral` is a dark grey
 * in all three dark themes (1.12–1.22:1 on `base-100`, 1.11–1.18 on its own
 * `-soft`) and `accent` a pale teal in light and nord (1.63–1.83). That is
 * #210: the `outline`, `soft` and `ghost` cells rendered as empty boxes.
 *
 * The mix partner is `--color-base-content`, NOT the role's own `-content`.
 * `ratingFill` (below) deepens toward `-content` and its comment says why that
 * cannot generalise: "deepening toward `-content` helps a light theme and hurts
 * a dark one" — because `-content` is the pole opposite the ROLE, which in a
 * dark theme means darker, straight into a dark `base-100`. `base-content` is
 * by construction the pole opposite the SURFACE, so the same percentage lightens
 * on dark themes and darkens on light ones. One number per role then holds
 * across all five themes.
 *
 * Per role, and each the gentlest 5% step that clears 3:1 — the same rule
 * `progressFill` and `RATING_DEEPEN` follow. Measured through Chromium's own
 * canvas (the technique `contrast-audit.spec.ts` uses, so gamut mapping matches
 * what is painted): 5 themes × 8 roles × {base-100, base-200, base-300, the
 * role's `-soft`, and `-soft` under the hover `brightness(.95)`} = 200 cells,
 * all ≥3:1, worst 3.10 (nord `secondary` on `base-300`).
 *
 * One 5% step gentler puts five of the eight under the floor — `primary` 2.98,
 * `secondary` 2.87, `accent` 2.96, `neutral` 2.87, `success` 2.97 — and leaves
 * the other three sitting on it with nothing to spare (`info` 3.00, `error`
 * 3.03, `warning` 3.04). Every one of those worst cells is nord on `base-300`
 * except `neutral`'s, which is dim's own `-soft` under the hover brightness.
 *
 * `primary` keeps 95% because raw already sat at 2.98 — a nudge, not a repaint.
 * `neutral` keeps 40% because a role whose fill is a near-surface grey has
 * nowhere else to go.
 *
 * `error` USED to keep 95% for the same reason as `primary` (raw sat at 3.03),
 * and no longer can: correcting the palette to daisyUI 5.7.8's own values
 * (#231) moved light's `error` from `oklch(63.72% 0.237 25.33)` to
 * `oklch(71% 0.194 13.428)` — lighter and less saturated — which took the raw
 * ink to 2.75:1 on its own `soft` fill. 85% is the gentlest step that clears,
 * at 3.31:1, which puts it in the same band as every other role here
 * (3.25–3.85). 90% reaches only 3.01, sitting on the floor with nothing to
 * spare.
 *
 * Verified again on the compiled output rather than the tokens: the emitted
 * CSS rendered in all five themes, 4 variants × 8 roles, gives 160 label cells
 * and 40 `outline` borders with none under 3:1, worst 3.23 (nord / `soft` /
 * `primary`). Before: 35 labels and 11 borders under, worst 1.11.
 *
 * This is the ad-hoc `color-mix` #126 describes: the contract has no name for
 * "this role's muted ink", so every design system invents one. When #126 lands,
 * this map is what it replaces — which is also why it is named for the JOB
 * rather than for the button: the four error-text sites below read the same
 * definition, and a second hand-tuned copy of it is precisely what #126 exists
 * to stop.
 */
/**
 * Keyed on the DECLARED roles, so a typo here is a build error rather than a
 * silent fall through to the default — and optional, so the `?? 55` below is a
 * real branch the type system can see rather than dead code. It stays optional
 * because `roleInk` is also reachable for a role this map has no opinion on.
 */
const ROLE_INK_KEEP: { [K in keyof typeof roles]?: number } = {
    primary: 95, secondary: 70, accent: 55, neutral: 40,
    info: 70, success: 55, warning: 45, error: 85,
};

const roleInk = (role: string): string =>
    `color-mix(in oklab, var(--color-${role}) `
    + `${ROLE_INK_KEEP[role as keyof typeof roles] ?? 55}%, var(--color-base-content))`;

// daisy "tabs-box" flavor: a rounded container, lifted active tab.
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
 * `overlay` is Chromium-only as of writing; elsewhere the entry still animates
 * and the exit is instant.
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
    at: { 'reduced-motion': { selectors: { '&[open]::details-content': { transition: 'none' } } } },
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

/**
 * daisy's three tab flavors (#377): `tabs-border` — daisy's own default look,
 * an underline under the active tab — plus `tabs-lift` (bordered tab lifting
 * out of a baseline) and `tabs-box` (list on a base-200 surface, active tab a
 * raised base-100 pill). All three ported from daisyUI 5.5.19
 * `components/tab.css`.
 *
 * The base holds only flavor-neutral structure. Every flavor's chrome —
 * including the box surface this recipe used to keep in `parts` — lives in
 * its own `variant` entry, because the web emitter twins the DEFAULT value's
 * rules as `:not([data-variant])`: a default that leaned on base styles would
 * leak them into the other two flavors, and the box chrome in base is exactly
 * what `variant="border"` must not inherit.
 *
 * Sizing goes through a `--tab-py`/`--tab-px` pair rather than a literal
 * `padding` per size — daisy's own mechanism (`--tab-p`/`--tab-paddings` in
 * tab.css). It is what lets `lift` move `var(--border)` between border and
 * padding without restating the size ramp per flavor: axis rules all target
 * the same part with equal specificity, so a `lift` padding literal would
 * either lose to or beat the size axis by source order alone.
 *
 * variant × color: `color` paints the active tab's INK (`roleInk`, not the
 * raw role — #210: raw roles are fill colours with no contrast floor as ink).
 * `border`'s underline and `lift`'s label follow it via `currentColor`;
 * `box` is the one flavor where daisy fills the active pill with the role
 * (`checked:bg-primary checked:text-primary-content` in its docs), so a
 * compound per role restores the fill+`-content` pair there.
 */
export const tabs: RecipeInput = {
    component: 'tabs',
    tokens: {
        // How far the focus ring reaches outside a tab (2px + 2px offset):
        // the list's scroll box pads by it so the ring is never clipped (#45).
        '--tabs-ring-room': '4px',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' },
        },
        list: {
            // The row's own scroll box (#45), Pagination's and Stats' answer:
            // a row of labels wider than its column (a phone, a wide fallback
            // face) scrolls instead of pushing the page sideways.
            // `max-inline-size` (border-box, so it includes the padding)
            // gives the shrink-to-fit list a width to scroll in. The padding is room for the focus ring, which the
            // scroll box would otherwise clip at the row's edges; the
            // matching scroll padding keeps it clear when focus scrolls a
            // tab into view. The box variant's own padding (space-xs, the
            // same 4px) replaces it there.
            base: {
                display: 'inline-flex',
                alignSelf: 'flex-start',
                boxSizing: 'border-box',
                maxInlineSize: '100%',
                overflowX: 'auto',
                padding: 'var(--tabs-ring-room)',
                scrollPaddingInline: 'var(--tabs-ring-room)',
            },
        },
        tab: {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                '--tab-py': 'var(--space-sm)',
                '--tab-px': 'var(--space-xl)',
                // daisy's per-size underline/corner cap: `--tab-radius-min`
                // in tab.css, `calc(.75rem - var(--border))` at md. Declared
                // here (not in `lift`, its only reader) so the size axis can
                // override it — a definition inside the variant entry would
                // beat the size rules on source order.
                '--tab-radius-min': 'calc(0.75rem - var(--border))',
                padding: 'var(--tab-py) var(--tab-px)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
                cursor: 'pointer',
                // For the flavors' ::before marks (border's underline, lift's
                // corner shoulders) — daisy's base `.tab` is `position:
                // relative` for the same reason.
                position: 'relative',
                transition: 'background var(--duration-normal) var(--ease-standard), color var(--duration-normal) var(--ease-standard)',
            },
            states: {
                hover: { color: 'var(--color-base-content)' },
                // Full-strength ink is the one active mark all three flavors
                // share; each flavor's own chrome (underline, lift, pill)
                // lives in its `variant` entry.
                active: { color: 'var(--color-base-content)' },
                inactive: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        // daisy draws each flavor's active mark on the tab itself (the
        // underline, the lift, the pill) and none of them slides, so a
        // `Tabs.Indicator` renders nothing here (#283). On lynx, which has
        // no pseudo-elements, the `border` flavor's underline is drawn on
        // this part instead (see `targets.lynx`).
        indicator: { base: { display: 'none' } },
        // The tab's optional text wrapper (#530), which the indicator
        // measures for its content geometry: an icon beside the text sits on
        // its centre line, and the ink stays the tab's.
        'tab-label': { base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)' } },
        panel: {
            base: { fontSize: 'var(--text-md)' },
            states: { active: {}, inactive: {} },
        },
    },
    variants: {
        size: {
            xs: { tab: { base: { fontSize: 'var(--text-xs)', '--tab-py': 'var(--space-2xs)', '--tab-px': 'var(--space-md)', '--tab-radius-min': 'calc(0.5rem - var(--border))' } } },
            sm: { tab: { base: { fontSize: 'var(--text-xs)', '--tab-py': 'var(--space-xs)', '--tab-px': 'var(--space-lg)', '--tab-radius-min': 'calc(0.5rem - var(--border))' } } },
            // `md` is the un-attributed render: the base already IS the
            // middle step, so restating it here would be a second copy free
            // to drift. An empty entry emits no rule and keeps the base.
            md: {},
            lg: { tab: { base: { fontSize: 'var(--text-md)', '--tab-py': 'var(--space-md)', '--tab-px': 'var(--space-2xl)', '--tab-radius-min': 'calc(1.5rem - var(--border))' } } },
            xl: { tab: { base: { fontSize: 'var(--text-lg)', '--tab-py': 'var(--space-lg)', '--tab-px': 'var(--space-2xl)', '--tab-radius-min': 'calc(2rem - var(--border))' } } },
        },
        // Every role, not just primary. `data-color` passes through whatever a
        // consumer sets, so a one-role axis made `<Tabs.Root color="success">`
        // type-check, emit the attribute, and match nothing — the tab just
        // stayed primary with no diagnostic anywhere.
        //
        // The role lands as the active tab's INK — `border`'s underline and
        // everything drawn `currentColor` follow it for free. `box` refines
        // this per role through `compoundVariants` below (fill + `-content`).
        color: Object.fromEntries(
            ROLES.map((c) => [
                c,
                {
                    tab: {
                        states: {
                            active: { color: roleInk(c) },
                        },
                    },
                },
            ]),
        ),
        variant: {
            // daisy `.tabs-border`: an always-present ::before bar under each
            // tab — transparent at rest (daisy reaches transparent through an
            // invalid-at-computed-value-time 4-value custom property; the
            // rendered result is the same), currentColor + a 3px top border
            // when active. The border is daisy's forced-colors survival for a
            // background-painted mark, kept verbatim so the bar's geometry
            // matches daisy's exactly.
            border: {
                tab: {
                    base: { borderRadius: 'var(--radius-field)' },
                    selectors: {
                        '&::before': {
                            content: '""',
                            position: 'absolute',
                            bottom: '0',
                            insetInlineStart: '10%',
                            width: '80%',
                            // daisy renders under Tailwind preflight, whose
                            // `*,::before,::after { box-sizing: border-box }`
                            // makes the active `border-top: 3px` swallow the
                            // 3px height rather than stack on it. zero ships
                            // no such reset, so the bar carries the one
                            // declaration itself — without it the active
                            // underline doubles to 6px (review catch).
                            boxSizing: 'border-box',
                            height: '3px',
                            borderRadius: 'var(--radius-field)',
                            backgroundColor: 'transparent',
                            transition: 'background-color var(--duration-normal) var(--ease-standard)',
                        },
                        '&[data-state="active"]:not([data-disabled])::before': {
                            backgroundColor: 'currentColor',
                            borderTop: '3px solid',
                        },
                    },
                },
            },
            // daisy `.tabs-lift`: every tab sits on a base-300 baseline; the
            // active one swaps that bottom hairline for top/side borders, a
            // base-100 fill, rounded top corners, and the radial-gradient
            // "shoulders" that curve its bottom corners outward into the
            // baseline. Widths and paddings trade `var(--border)` exactly as
            // daisy's `--tab-border`/`--tab-paddings` do, so activating a tab
            // never changes its box size.
            lift: {
                tab: {
                    base: {
                        '--tab-radius-limit': 'min(var(--radius-field), var(--tab-radius-min))',
                        borderStartStartRadius: 'var(--tab-radius-limit)',
                        borderStartEndRadius: 'var(--tab-radius-limit)',
                        borderWidth: '0 0 var(--border) 0',
                        borderStyle: 'solid',
                        borderColor: 'var(--color-base-300)',
                        padding: 'calc(var(--tab-py) + var(--border)) var(--tab-px) var(--tab-py)',
                    },
                    states: {
                        active: {
                            background: 'var(--color-base-100)',
                            borderWidth: 'var(--border) var(--border) 0 var(--border)',
                            padding: 'var(--tab-py) calc(var(--tab-px) - var(--border)) calc(var(--tab-py) + var(--border))',
                        },
                    },
                    selectors: {
                        '&[data-state="active"]::before': {
                            // daisy's `--tab-radius-grad` stop list:
                            // transparent inside the corner arc, a base-300
                            // ring of the border's width, base-100 outside.
                            // Declared here rather than on the tab: every
                            // shoulder rule below styles this same
                            // pseudo-element, so they all read it — and on
                            // lynx it drops with the ::before selector
                            // instead of surviving as a dead declaration.
                            '--tab-grad': '#0000 calc(69% - var(--border)), var(--color-base-300) calc(69% - var(--border) + 0.25px), var(--color-base-300) 69%, var(--color-base-100) calc(69% + 0.25px)',
                            content: '""',
                            position: 'absolute',
                            zIndex: '1',
                            bottom: '0',
                            // daisy centres the shoulders through the flex
                            // static position; an explicit symmetric overhang
                            // of one corner radius per side is the same
                            // geometry without needing the tab to be a flex
                            // container.
                            insetInlineStart: 'calc(var(--tab-radius-limit) * -1)',
                            width: 'calc(100% + var(--tab-radius-limit) * 2)',
                            height: 'var(--tab-radius-limit)',
                            backgroundImage: 'radial-gradient(circle at top left, var(--tab-grad)), radial-gradient(circle at top right, var(--tab-grad))',
                            backgroundPosition: 'top left, top right',
                            backgroundSize: 'var(--tab-radius-limit) var(--tab-radius-limit)',
                            backgroundRepeat: 'no-repeat',
                        },
                        // No shoulder past the row's edges — daisy's
                        // `--radius-start: none` / `--radius-end: none` on
                        // first/last, both suppressed for an only tab.
                        '&[data-state="active"]:first-child::before': {
                            backgroundImage: 'none, radial-gradient(circle at top right, var(--tab-grad))',
                        },
                        '&[data-state="active"]:last-child::before': {
                            backgroundImage: 'radial-gradient(circle at top left, var(--tab-grad)), none',
                        },
                        '&[data-state="active"]:only-child::before': {
                            backgroundImage: 'none',
                        },
                        // The gradients' corners are physical; when one side
                        // is suppressed the image is asymmetric, so RTL needs
                        // daisy's mirror on exactly the first/last tabs.
                        [`&[data-state="active"]:first-child${rtl}::before`]: {
                            transform: 'rotateY(180deg)',
                        },
                        [`&[data-state="active"]:last-child${rtl}::before`]: {
                            transform: 'rotateY(180deg)',
                        },
                    },
                },
            },
            // daisy `.tabs-box`: the styles this recipe shipped as its only
            // look, moved verbatim out of `parts` — list on a padded base-200
            // surface, active tab a raised base-100 pill.
            box: {
                list: {
                    base: {
                        padding: 'var(--space-xs)',
                        gap: 'var(--space-xs)',
                        background: 'var(--color-base-200)',
                        borderRadius: 'var(--radius-field)',
                    },
                },
                tab: {
                    base: { borderRadius: 'calc(var(--radius-field) - 0.25rem)' },
                    states: {
                        active: {
                            background: 'var(--color-base-100)',
                            boxShadow: 'var(--shadow-sm)',
                        },
                    },
                },
            },
        },
    },
    // box × color: daisy's box flavor fills the active pill with the role and
    // flips the label to `-content` — the fill+pair form is contrast-safe by
    // construction, so the raw role is right here (unlike the ink the single-
    // axis rule paints). Emitted after the single-axis rules, so it wins the
    // `color` tie on source order.
    compoundVariants: ROLES.map((c) => ({
        match: { variant: 'box', color: c },
        parts: {
            tab: {
                states: {
                    active: {
                        background: `var(--color-${c})`,
                        color: `var(--color-${c}-content)`,
                    },
                },
            },
        },
    })),
    // `md: {}` emits nothing — it states the size default for the manifest
    // (signalxjs/lynx#1070). `border` is daisy's own default tab look, and a
    // DELIBERATE web visual change (#377): the un-attributed render used to
    // be the box pill. Deliberately no `color` default: the un-attributed
    // active ink is base-content, outside the color vocabulary.
    defaultVariants: { size: 'md', variant: 'border' },
    targets: {
        lynx: {
            parts: {
                // No hover on a touch platform: the held tab takes the ink
                // daisy's hover gives it.
                tab: { states: { pressed: { color: 'var(--color-base-content)' }, ...lynxFocus() } },
                // The list is the indicator's containing block.
                list: { base: { position: 'relative' } },
                // The underline's ink (read by the `border` flavor below) —
                // base-content by default, exactly what the shared
                // `states.active.color` paints on the tab. One class, so any
                // color-axis definition below (host + two classes, baked per
                // theme) wins on specificity.
                indicator: { base: { '--tab-active-ink': 'var(--color-base-content)' } },
            },
            variants: {
                // `currentColor` never resolves on lynx (measured on device
                // on both platforms, signalxjs/lynx#1079 — the underline was
                // transparent everywhere), so the color axis restates its
                // active ink as a plain custom property. `roleInk` reads
                // theme colors through color-mix(), which the emitter bakes
                // once per theme — the same per-color/per-theme literal the
                // active `color:` rules already land as.
                color: Object.fromEntries(
                    ROLES.map((c) => [c, { indicator: { base: { '--tab-active-ink': roleInk(c) } } }]),
                ),
                variant: {
                    // The underline is a ::before on the web, which lynx
                    // drops. It is redrawn on the `indicator` part (zero#324),
                    // which lynx-zero renders in every list and positions
                    // over the active tab from measured geometry (the web's
                    // `--tabs-indicator-*` properties are web-only). The part
                    // IS the tab's box, so daisy's bar is its bottom edge:
                    // 3px, 80% wide and centred, like `left: 10%; width: 80%`
                    // on the web. The ink rides `--tab-active-ink` — a plain
                    // var() chain, device-proven — instead of `currentColor`,
                    // which lynx never resolves.
                    border: {
                        indicator: {
                            base: {
                                display: 'flex',
                                boxSizing: 'border-box',
                                borderBottomWidth: '3px',
                                borderBottomStyle: 'solid',
                                borderBottomColor: 'var(--tab-active-ink)',
                                transform: 'scaleX(0.8)',
                            },
                        },
                    },
                    // `min()` does not exist on lynx (signalxjs/lynx#1066) and
                    // the shared `--tab-radius-limit` would drop, leaving its
                    // readers dangling — the uncapped field radius is the
                    // closest expressible value.
                    lift: {
                        tab: {
                            base: { '--tab-radius-limit': 'var(--radius-field)' },
                        },
                    },
                    // The box flavor's tabs sit on the list's base-200
                    // surface, so the ring's gap is that surface. Stated on
                    // the variant (one class more than the part rule) so it
                    // also outranks the active pill's `--shadow-sm`, which
                    // is a box-shadow too.
                    box: {
                        tab: { states: lynxFocus({ gap: 'var(--color-base-200)' }) },
                    },
                },
            },
        },
    },
};

/**
 * The disclosure size ramp collapsible and accordion share (#321): the same
 * trigger/panel geometry, so the same steps — padding plus type, daisy's
 * "size moves the box" rule, never ink. `md` is the un-attributed render.
 */
const disclosureSizes: Record<string, Record<string, PartStyles>> = {
    xs: {
        trigger: { base: { padding: 'var(--space-md) var(--space-lg)', fontSize: 'var(--text-sm)' } },
        panel: { base: { padding: '0 var(--space-lg) var(--space-md)', fontSize: 'var(--text-sm)' } },
    },
    sm: {
        trigger: { base: { padding: 'var(--space-lg) var(--space-xl)', fontSize: 'var(--text-sm)' } },
        panel: { base: { padding: '0 var(--space-xl) var(--space-lg)', fontSize: 'var(--text-sm)' } },
    },
    md: {},
    lg: {
        trigger: { base: { padding: 'var(--space-2xl) var(--space-2xl)', fontSize: 'var(--text-lg)' } },
        panel: { base: { padding: '0 var(--space-2xl) var(--space-2xl)', fontSize: 'var(--text-md)' } },
    },
    xl: {
        trigger: { base: { padding: 'var(--space-2xl) var(--space-2xl)', fontSize: 'var(--text-xl)' } },
        panel: { base: { padding: '0 var(--space-2xl) var(--space-2xl)', fontSize: 'var(--text-lg)' } },
    },
};

/**
 * daisy's collapse-arrow as a part (#437): `collapsible.indicator` and
 * `accordion.indicator`, the optional mark an app places inside the trigger.
 * The same two-border arrow the trigger's `::after` draws, so a trigger that
 * holds an indicator hands its arrow over (`disclosureArrowHandOff`) and
 * reads exactly as one without. The trigger's `space-between` puts it at the
 * trailing edge.
 */
const disclosureIndicator: PartStyles = {
    base: {
        flex: 'none',
        width: '0.5rem',
        height: '0.5rem',
        border: '2px solid currentColor',
        borderTop: 'none',
        borderLeft: 'none',
        transform: 'rotate(45deg)',
        transition: 'transform var(--duration-normal) var(--ease-standard)',
        opacity: '0.6',
    },
    states: { open: { transform: 'rotate(225deg)' }, closed: {} },
};

/**
 * The arrow on lynx, where `currentColor` does not resolve: the two edges in
 * the open heading's ink, as longhands (a var-bearing `border` shorthand
 * expands after the cascade, lynx#1161/#1162).
 */
const lynxDisclosureIndicator = (scope: 'collapsible' | 'accordion'): PartStyles => ({
    base: {
        borderRightWidth: '2px',
        borderRightStyle: 'solid',
        borderRightColor: `var(--${scope}-accent)`,
        borderBottomWidth: '2px',
        borderBottomStyle: 'solid',
        borderBottomColor: `var(--${scope}-accent)`,
    },
});

/** The trigger's own arrow steps aside while an indicator part draws it. */
const disclosureArrowHandOff = (scope: 'collapsible' | 'accordion'): Record<string, CssProps> => ({
    [`&:has(> [data-scope="${scope}"][data-part="indicator"])::after`]: { display: 'none' },
});

// daisy "collapse collapse-arrow" flavor.
export const collapsible: RecipeInput = withNonNative({
    component: 'collapsible',
    targets: {
        ...disclosureExit('collapsible'),
        lynx: { parts: { indicator: lynxDisclosureIndicator('collapsible') } },
    },
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--collapsible-accent': 'The accent of the open trigger.',
        },
        pseudo: { trigger: ['::after'] },
    },
    // The accent is the open heading's INK, so the default is base-content —
    // the un-attributed render stays exactly daisy's neutral collapse and a
    // role only arrives through `data-color`.
    tokens: { '--collapsible-accent': 'var(--color-base-content)' },
    parts: {
        root: withPresence(disclosurePresence, {
            base: {
                border: 'var(--border) solid var(--color-base-300)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                overflow: 'hidden',
            },
            states: { open: {}, closed: {} },
        }),
        trigger: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--space-xl) var(--space-2xl)',
                fontSize: 'var(--text-md)',
                fontWeight: 'var(--weight-semibold)',
            },
            states: {
                // With the default accent this is a no-op ink (base-content on
                // base-content) — the rule exists so `data-color` has a state
                // to land on.
                open: { color: 'var(--collapsible-accent)' },
                closed: {},
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
            selectors: {
                '&::after': {
                    content: '""',
                    width: '0.5rem',
                    height: '0.5rem',
                    border: '2px solid currentColor',
                    borderTop: 'none',
                    borderLeft: 'none',
                    transform: 'rotate(45deg)',
                    transition: 'transform var(--duration-normal) var(--ease-standard)',
                    opacity: '0.6',
                },
                '&[data-state="open"]::after': {
                    transform: 'rotate(225deg)',
                },
                ...disclosureArrowHandOff('collapsible'),
            },
        },
        indicator: disclosureIndicator,
        panel: {
            base: { padding: '0 var(--space-2xl) var(--space-xl)', fontSize: 'var(--text-md)' },
            states: { open: {}, closed: {} },
        },
    },
    variants: {
        // The open heading's ink per role, through `roleInk` — a raw role
        // token is a fill colour, not an ink (#210), and the mix is the map
        // measured against all five daisy themes.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--collapsible-accent': roleInk(c),
        } } }])),
        size: disclosureSizes,
    },
    // Size only: `md: {}` emits nothing, so no CSS changes — manifest fact for
    // signalxjs/lynx#1070. No `color` default: the un-attributed accent is
    // base-content ink, outside the color vocabulary.
    defaultVariants: { size: 'md' },
});

// daisy "toggle" flavor.
export const switchRecipe: RecipeInput = {
    component: 'switch',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--switch-size': 'The height; width, padding and knob travel derive from it.',
            '--switch-accent': 'The checked track and knob accent.',
            '--switch-ink': 'The unchecked border, knob and ring ink (daisy --input-color).',
        },
    },
    /**
     * daisy drives the whole toggle off ONE size, exactly as it drives the
     * checkbox: `--size` is the height, the padding is a fixed eighth of it,
     * and the WIDTH is derived — `(size × 2) − (border + pad) × 2`. Declaring
     * width and height independently (as this recipe used to) puts the knob's
     * travel and the box's proportions out of daisy's lockstep.
     *
     * `--switch-ink` is what the colour axis rebinds: daisy's `--input-color`,
     * read through `color`, so ONE property drives the border, the knob fill
     * and the focus ring — its unchecked value is a half-strength base-content
     * hairline, and checking swaps it for the accent.
     */
    tokens: {
        '--switch-size': 'calc(var(--size-selector) * 6)',
        '--switch-p': 'calc(var(--switch-size) * 0.125)',
        '--switch-accent': 'var(--color-primary)',
        // daisy's `--input-color` default is a 50% base-content mix, which puts
        // the unchecked knob at 2.74:1 on `nord` and 3.13:1 on `sunset` —
        // under the 3:1 floor for a non-text mark. 60% clears every theme this
        // package ships (light 4.66, dark 6.23, dim 3.85, nord 3.49,
        // sunset 3.88) and is invisible against daisy at the same hue, the same
        // deepening `--rating-fill` already makes for the same reason.
        '--switch-ink': 'color-mix(in oklab, var(--color-base-content) 60%, #0000)',
    },
    parts: {
        root: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-lg)', cursor: 'pointer' },
            states: {
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {},
                unchecked: {},
            },
        },
        control: {
            // The track's whole box lives in `targets`: the web mechanism is
            // an inline-grid whose leading column grows, spelled with grid
            // and `min()` — both measured unresolvable by lynx's engine
            // (signalxjs/lynx#1066), so the lynx section lays the same
            // geometry out with flex + calc() instead. Whole blocks move
            // (not single declarations) so the merged web view keeps its
            // declaration order and the web goldens stay byte-identical.
            states: {
                // daisy's checked toggle empties its track to base-100 and paints
                // the KNOB with the accent — so the checked knob's contrast is
                // accent-on-base-100, not accent-content-on-accent. Same
                // trade-off as the checkbox's unchecked outline: 1.11:1 at worst
                // (sunset/`neutral`), 7.68 at best, daisy's own numbers.
                // Both targets restate the paint in their own spelling below.
                checked: {},
                unchecked: {},
                // `invalid` is semantic: it stays error under every colour
                // variant. Stated as a longhand because the track's border is
                // `currentColor`, and `color` is what `checked` moves — the
                // explicit border-color outranks both.
                invalid: { borderColor: 'var(--color-error)' },
                'focus-visible': { outline: '2px solid var(--switch-accent)', outlineOffset: '2px' },
                disabled: {},
            },
        },
        thumb: {
            // Like `control`, the knob's box is per-target: the web knob fills
            // its grid cell, the lynx knob is an explicit calc() square that
            // `translateX`es — see `targets` below.
            states: {
                checked: {},
                unchecked: {},
            },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)' },
            states: { checked: {}, unchecked: {}, disabled: {} },
        },
    },
    variants: {
        // daisy's toggle ramp is the selector ramp — ×4…×8 of ONE size, with
        // everything else derived from it.
        size: {
            xs: { root: { base: { '--switch-size': 'calc(var(--size-selector) * 4)' } } },
            sm: { root: { base: { '--switch-size': 'calc(var(--size-selector) * 5)' } } },
            // `md` is the un-attributed render — the defaults in `tokens:`
            // already ARE the middle step.
            md: {},
            lg: { root: { base: { '--switch-size': 'calc(var(--size-selector) * 7)' } } },
            xl: { root: { base: { '--switch-size': 'calc(var(--size-selector) * 8)' } } },
        },
        color: Object.fromEntries(
            ROLES.map((c) => [c, { root: { base: { '--switch-accent': `var(--color-${c})` } } }]),
        ),
    },
    defaultVariants: { color: 'primary' },
    // The visible ring lives on `control`; the <label> root only groups the
    // control and its text. Declared rather than left implicit so the
    // delegation reads as a decision.
    skipStates: { root: ['focus-visible'] },
    // ONE design decision, two spellings. The web track is daisy's own
    // mechanism — an inline-grid whose leading column grows (`0fr 1fr 1fr` →
    // `1fr 1fr 0fr`) with a min()-clamped radius — and lynx's engine resolves
    // neither grid nor the comparison functions (measured on device,
    // signalxjs/lynx#1066; the emitter refuses min()/max()/clamp() on that
    // evidence). So the whole box moves here per target: the web section is
    // the original spelling verbatim, the lynx section rebuilds the same
    // geometry with flex + calc() and slides the knob with `translateX`.
    targets: {
        web: {
            parts: {
                control: {
                    base: {
                        // The knob slides because the grid's leading column GROWS:
                        // `0fr 1fr 1fr` → `1fr 1fr 0fr`, with the knob parked in
                        // column 2. That is daisy's own mechanism, and unlike a
                        // `translateX` it is RTL-correct for free.
                        display: 'inline-grid',
                        gridTemplateColumns: '0fr 1fr 1fr',
                        placeContent: 'center',
                        position: 'relative',
                        verticalAlign: 'middle',
                        flexShrink: '0',
                        boxSizing: 'border-box',
                        width: 'calc((var(--switch-size) * 2) - (var(--border) + var(--switch-p)) * 2)',
                        height: 'var(--switch-size)',
                        padding: 'var(--switch-p)',
                        // daisy's radius formula: the selector radius GROWN by the
                        // padding and the border so the knob's own corner and the
                        // track's stay concentric, each clamped at 3× the token so a
                        // square-cornered theme (cyberpunk, wireframe) stays square.
                        '--switch-radius-max': 'calc(var(--radius-selector) + var(--radius-selector) + var(--radius-selector))',
                        borderRadius: 'calc(var(--radius-selector) + min(var(--switch-p), var(--switch-radius-max)) + min(var(--border), var(--switch-radius-max)))',
                        border: 'var(--border) solid currentColor',
                        color: 'var(--switch-ink)',
                        boxShadow: '0 1px color-mix(in oklab, currentColor calc(var(--depth) * 10%), #0000) inset',
                        userSelect: 'none',
                        transition: 'color var(--duration-slow) var(--ease-standard), '
                            + 'background-color var(--duration-normal) var(--ease-standard), '
                            + 'grid-template-columns var(--duration-normal) var(--ease-standard)',
                    },
                    states: {
                        checked: {
                            gridTemplateColumns: '1fr 1fr 0fr',
                            color: 'var(--switch-accent)',
                            backgroundColor: 'var(--color-base-100)',
                        },
                    },
                },
                thumb: {
                    base: {
                        // daisy's `.toggle:before`: a square knob that fills its grid
                        // cell and takes the UNGROWN selector radius, so it is a
                        // rounded square in daisy's rounded-square themes and a circle
                        // only where the theme says so.
                        gridRowStart: '1',
                        gridColumnStart: '2',
                        aspectRatio: '1',
                        width: '100%',
                        height: '100%',
                        borderRadius: 'var(--radius-selector)',
                        backgroundColor: 'currentColor',
                        backgroundSize: 'auto, calc(var(--noise) * 100%)',
                        backgroundImage: 'none, var(--fx-noise)',
                        boxShadow: '0 -1px var(--depth-shade) inset, 0 8px 0 -4px var(--depth-sheen) inset, '
                            + '0 1px color-mix(in oklab, currentColor calc(var(--depth) * 10%), #0000)',
                        transition: 'background-color var(--duration-instant) var(--ease-standard)',
                    },
                    at: {
                        // The knob is `currentColor` background plus shadows:
                        // forced colours revalue the one to Canvas and drop the
                        // others, leaving two empty pill outlines that read the
                        // same on and off (#189). Opt the knob out of forcing
                        // and paint it in system colours — CanvasText at rest,
                        // Highlight once checked. The noise and the shadows go
                        // too: unforced, they would mix the forced ink back in.
                        'forced-colors': {
                            base: {
                                forcedColorAdjust: 'none',
                                backgroundColor: 'CanvasText',
                                backgroundImage: 'none',
                                boxShadow: 'none',
                            },
                            states: { checked: { backgroundColor: 'Highlight' } },
                            // A disabled switch draws in GrayText, the forced palette's
                            // own disabled ink, not full-strength ink faded by an
                            // author opacity the user's theme cannot style. Keyed off
                            // the control's flag, which outranks `checked`.
                            selectors: { '[data-scope="switch"][data-part="control"][data-disabled] &': { backgroundColor: 'GrayText' } },
                        },
                    },
                },
            },
        },
        lynx: {
            parts: {
                root: {
                    // `inline-flex` has no lynx projection; restated as plain
                    // flex with the direction explicit (lynx does not default
                    // it the way a browser does).
                    base: { display: 'flex', flexDirection: 'row', alignItems: 'center' },
                },
                control: {
                    base: {
                        display: 'flex',
                        alignItems: 'center',
                        flexShrink: '0',
                        boxSizing: 'border-box',
                        // Same geometry as the web track: daisy's derived
                        // width, ONE `--switch-size` driving everything.
                        width: 'calc((var(--switch-size) * 2) - (var(--border) + var(--switch-p)) * 2)',
                        height: 'var(--switch-size)',
                        padding: 'var(--switch-p)',
                        // The radius formula minus its min() clamps: exact for
                        // every shipped theme (the clamp only bites when the
                        // padding or border exceeds 3× the selector radius,
                        // i.e. near-square themes this package does not ship).
                        borderRadius: 'calc(var(--radius-selector) + var(--switch-p) + var(--border))',
                        // No currentColor on this target — the ink is named
                        // directly, and `checked` moves border + fill below.
                        border: 'var(--border) solid var(--switch-ink)',
                        // daisy's 1px inset depth line along the track's top
                        // edge — `currentColor` at `--depth` × 10% on the
                        // web, the theme's own depth shade here.
                        boxShadow: '0 1px var(--depth-shade) inset',
                        userSelect: 'none',
                        transition: 'border-color var(--duration-slow) var(--ease-standard), '
                            + 'background-color var(--duration-normal) var(--ease-standard)',
                    },
                    states: {
                        checked: {
                            borderColor: 'var(--switch-accent)',
                            backgroundColor: 'var(--color-base-100)',
                        },
                        // The pill ring (signalxjs/lynx#1163), keeping the
                        // track's inset depth line under it.
                        'focus-visible': lynxFocusRing('var(--switch-accent)', { under: '0 1px var(--depth-shade) inset' }),
                    },
                },
                thumb: {
                    base: {
                        // The web knob fills its square grid cell; here the
                        // same square is explicit: track height minus border
                        // and padding on both sides.
                        width: 'calc(var(--switch-size) - (var(--border) + var(--switch-p)) * 2)',
                        height: 'calc(var(--switch-size) - (var(--border) + var(--switch-p)) * 2)',
                        borderRadius: 'var(--radius-selector)',
                        backgroundColor: 'var(--switch-ink)',
                        // daisy's knob relief (`.toggle:before`): a shade
                        // along the bottom edge, a sheen across the top, and
                        // a 1px drop — the web's `currentColor` drop spelled
                        // as the theme's depth shade. The noise layer has no
                        // lynx spelling and stays web-only.
                        boxShadow: '0 -1px var(--depth-shade) inset, 0 8px 0 -4px var(--depth-sheen) inset, 0 1px var(--depth-shade)',
                        transition: 'transform var(--duration-normal) var(--ease-standard), '
                            + 'background-color var(--duration-instant) var(--ease-standard)',
                    },
                    states: {
                        // The knob's travel is exactly one knob-width: the
                        // content box is two knobs wide, and the knob starts
                        // at the near end. `translateX` is measured working
                        // on lynx. The axis is PHYSICAL where the web's
                        // growing grid column was logical — an RTL layout
                        // would need a direction-aware multiplier, but the
                        // lynx grammar carries no direction hook yet and the
                        // runtime does not stamp one; revisit with the RTL
                        // plumbing rather than guessing at it here.
                        checked: {
                            backgroundColor: 'var(--switch-accent)',
                            transform: 'translateX(calc(var(--switch-size) - (var(--border) + var(--switch-p)) * 2))',
                        },
                    },
                },
            },
        },
    },
};

// --------------------------------------------------------------------------
// 2. checkbox — the three clip-paths, the fallback helper, then the recipe
// --------------------------------------------------------------------------

/**
 * daisy's field ramp — one height per size step, in `--size-field` units.
 *
 * Named once because three components step on it: `select`'s trigger reads it
 * through `btn`, and `combobox`/`number-input` had no height at all and sized
 * implicitly off their input's padding — 48px next to 31px on the same page
 * (#219). A ramp restated in three recipes is a ramp free to drift, which is
 * exactly what happened.
 */
const FIELD_STEPS = { xs: 8, sm: 10, md: 12, lg: 14, xl: 16 } as const;
const fieldHeight = (step: keyof typeof FIELD_STEPS): string =>
    `calc(var(--size-field) * ${FIELD_STEPS[step]})`;

// daisy "modal" flavor (+ "btn" trigger/close).
const btn: NonNullable<PartStyles['base']> = {
    appearance: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.5em',
    height: 'calc(var(--size-field) * 12)',
    paddingInline: 'calc(var(--size-field) * 4)',
    fontSize: 'var(--text-sm)',
    fontWeight: 'var(--weight-semibold)',
    color: 'var(--color-base-content)',
    background: 'var(--color-base-200)',
    border: 'var(--border) solid var(--color-base-300)',
    borderRadius: 'var(--radius-field)',
    boxShadow: 'var(--shadow-xs)',
    cursor: 'pointer',
    transition: 'background var(--duration-normal) var(--ease-standard)',
};

/**
 * The axes for the four btn-wearing overlay triggers (#321). Dialog, popover,
 * tooltip and menu carry their axis props on the TRIGGER — the anatomy's
 * carrier part. Their popups, top-layer siblings, mirror every axis
 * attribute the trigger renders (#514, `mirrorsAxes`), but daisy's
 * `btn-{color}` / `btn-{size}` are the button's classes, never the
 * dropdown's or the modal box's — so the axes style the btn itself.
 *
 * Colour is daisy's own `btn-{color}`: solid role fill, `-content` ink. The
 * hover/open states restate the fill under the solid button's brightness dip
 * — necessary, not decorative: the variant's flat base rule lands after the
 * part's state rules at equal specificity, so without the restatement the
 * neutral `base-300` hover would lose and the button would freeze.
 */
const btnColors = (): Record<string, Record<string, PartStyles>> =>
    Object.fromEntries(ROLES.map((c) => [c, { trigger: {
        base: {
            background: `var(--color-${c})`,
            color: `var(--color-${c}-content)`,
            borderColor: 'transparent',
        },
        states: {
            hover: { background: `var(--color-${c})`, filter: 'brightness(0.92)' },
            open: { background: `var(--color-${c})`, filter: 'brightness(0.92)' },
        },
    } }]));

/** The btn size ramp — select's trigger steps, off the shared field ramp. */
const btnSizes: Record<string, Record<string, PartStyles>> = {
    xs: { trigger: { base: { height: fieldHeight('xs'), paddingInline: 'calc(var(--size-field) * 2)', fontSize: 'var(--text-xs)' } } },
    sm: { trigger: { base: { height: fieldHeight('sm'), paddingInline: 'calc(var(--size-field) * 3)', fontSize: 'var(--text-sm)' } } },
    // `md` is the un-attributed render — `btn` already IS the middle step.
    md: {},
    lg: { trigger: { base: { height: fieldHeight('lg'), paddingInline: 'calc(var(--size-field) * 5)', fontSize: 'var(--text-md)' } } },
    xl: { trigger: { base: { height: fieldHeight('xl'), paddingInline: 'calc(var(--size-field) * 6)', fontSize: 'var(--text-lg)' } } },
};

/**
 * `btn`'s inline padding restated physically, for the `targets.lynx`
 * sections of every btn-wearing recipe: logical spellings resolve on iOS but
 * not on Android (measured, signalxjs/lynx#1084), so the lynx emitter
 * refuses `padding-inline`. Physical is that target's norm — lynx has no
 * RTL flow for the logical spelling to flip with.
 */
const lynxBtnPad = (mult: number): NonNullable<PartStyles['base']> => ({
    paddingLeft: `calc(var(--size-field) * ${mult})`,
    paddingRight: `calc(var(--size-field) * ${mult})`,
});

/**
 * A four-side property spelled as its physical longhands, for `targets.lynx`
 * sections that must not ship a `var()`-bearing shorthand.
 *
 * Lynx keeps a declaration holding `var()` under its own property id,
 * unexpanded, and expands it only after the cascade has merged every rule
 * into one insertion-ordered style map — in that map's order, writing over
 * the longhands already there (`CSSVariableHandler::HandleCSSVariables`). A
 * static shorthand, by contrast, is expanded into its longhands at parse
 * time. So a var-bearing `border-color` and a static `border-top-color` never
 * meet in the cascade at all: whichever key the map saw later wins, whatever
 * the specificity (signalxjs/lynx#1161, #1162). Longhands share one key per
 * side, and the cascade decides again.
 */
const lynxSides = (
    prop: 'border{}Width' | 'border{}Color' | 'padding{}',
    value: string,
    sides: readonly ('Top' | 'Right' | 'Bottom' | 'Left')[] = ['Top', 'Right', 'Bottom', 'Left'],
): NonNullable<PartStyles['base']> =>
    Object.fromEntries(sides.map((side) => [prop.replace('{}', side), value]));

/**
 * daisy's `.btn` is content-sized and never squeezed: `display: inline-flex`
 * with `flex-shrink: 0; flex-wrap: nowrap`, so a narrow row makes the button
 * overflow, never break its label. A lynx view has no inline formatting
 * context: it stretches to a linear or column parent, and a squeezed label
 * `<text>` then wraps per character ("Bt / n", signalxjs/lynx#1165).
 * `width: max-content` is the intrinsic keyword starlight implements (an
 * intrinsic width is also exempt from the cross-axis stretch), so the box
 * sizes to its content as the web's does; the other two are daisy's own.
 */
const lynxBtnFit: NonNullable<PartStyles['base']> = {
    width: 'max-content',
    flexShrink: '0',
    flexWrap: 'nowrap',
};

/** The btn size ramp's physical inline padding, for `targets.lynx.variants`. */
const lynxBtnSizes = (part: string): Record<string, Record<string, PartStyles>> => ({
    xs: { [part]: { base: lynxBtnPad(2) } },
    sm: { [part]: { base: lynxBtnPad(3) } },
    lg: { [part]: { base: lynxBtnPad(5) } },
    xl: { [part]: { base: lynxBtnPad(6) } },
});

/**
 * The press rendering of the overlay btns (dialog, popover), for their
 * `targets.lynx` sections. The web answers a pointer with `:hover`, which
 * the lynx emitter drops (a touch platform), and these parts' `pressed`
 * flag — stamped by the lynx runtime on every touch — had no rule, so a
 * tap showed nothing (signalxjs/lynx#1146). daisy's `:hover` wash plus the
 * btn's 1px sink, the same pair `button` paints for its own `pressed`. A
 * colour variant restates the background after the states at equal
 * specificity, so a coloured trigger keeps its fill and sinks.
 */
const lynxBtnPressed: NonNullable<PartStyles['base']> = {
    background: 'var(--color-base-300)',
    transform: 'translateY(1px)',
    boxShadow: 'none',
};

export const dialog: RecipeInput = {
    component: 'dialog',
    // Public to a design system derived from this one (#73).
    hooks: {
        keyframes: ['zero-daisy-pop'],
    },
    keyframes: {
        'zero-daisy-pop': 'from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); }',
    },
    parts: {
        trigger: {
            base: btn,
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                open: {},
                closed: {},
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translateY(8px) scale(0.97)'), {
            base: {
                // A <dialog> keeps the UA's `content-box`, and zero ships no
                // reset — so a width or max-width meant to leave a gutter
                // grew by the padding, and at phone width the popup ran past
                // both edges (#101). Its box is the border box.
                boxSizing: 'border-box',
                padding: 'var(--space-2xl)',
                maxWidth: '32rem',
                width: 'calc(100% - 2rem)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                border: 'none',
                borderRadius: 'var(--radius-box)',
                boxShadow: 'var(--shadow-xl)',
            },
            states: {
                open: { animation: 'zero-daisy-pop var(--duration-normal) ease-out' },
                closed: {},
            },
        }),
        backdrop: {
            base: { background: 'oklch(0% 0 0 / 0.4)' },
            states: { open: {}, closed: {} },
        },
        title: {
            base: { margin: '0 0 var(--space-md)', fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)' },
        },
        description: {
            base: {
                margin: '0 0 var(--space-2xl)',
                fontSize: 'var(--text-sm)',
                color: 'color-mix(in oklab, var(--color-base-content) 75%, transparent)',
            },
        },
        // daisy's `modal-action`: the actions sit at the trailing edge, one
        // step of the button gap apart, pushed down by the modal's own
        // padding — daisy writes 1.5rem for both, and both now read the top
        // of the ramp (`--space-2xl`, 1.25rem) so a density override moves
        // the popup's inset and the footer's push-down together.
        footer: {
            base: {
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 'var(--space-md)',
                marginBlockStart: 'var(--space-2xl)',
            },
        },
        close: {
            base: btn,
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
        },
        // The least-destructive action of an alertdialog — the same neutral
        // btn chrome as close.
        cancel: {
            base: btn,
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
        },
    },
    // Trigger-carried axes — see `btnColors` for why they stay on the btn
    // although the popup mirrors them (#514).
    variants: { color: btnColors(), size: btnSizes },
    // The btn paddings and the footer's push-down, restated physically —
    // see `lynxBtnPad` for the #1084 verdict this answers — and the btns'
    // press rendering (`lynxBtnPressed`). The footer states its row: on lynx
    // a row container says so next to `display: flex`.
    targets: {
        lynx: {
            parts: {
                // Content-sized like daisy's btn, never broken mid-word (signalxjs/lynx#1165).
                trigger: { base: { ...lynxBtnPad(4), ...lynxBtnFit }, states: { pressed: lynxBtnPressed, ...lynxFocus() } },
                close: { base: lynxBtnPad(4), states: { pressed: lynxBtnPressed, ...lynxFocus() } },
                cancel: { base: lynxBtnPad(4), states: { pressed: lynxBtnPressed, ...lynxFocus() } },
                footer: { base: { marginTop: 'var(--space-2xl)', flexDirection: 'row' } },
            },
            variants: { size: lynxBtnSizes('trigger') },
        },
    },
};

// daisy "dropdown-content"/card look for floating panels.
const floatingPanel: NonNullable<PartStyles['base']> = {
    background: 'var(--color-base-100)',
    color: 'var(--color-base-content)',
    border: 'var(--border) solid var(--color-base-300)',
    borderRadius: 'var(--radius-box)',
    boxShadow: 'var(--shadow-lg)',
};

/**
 * The arrow a floating surface grows toward its anchor (#279), in the
 * surface's own paint: the dropdown's base-100 and border for popover and
 * menu, the tooltip's borderless neutral for the tooltip — daisy's
 * `tooltip` draws exactly that tail under its bubble. Web-only (placed by
 * the runtime's `--arrow-x`/`--arrow-y`), so it rides `targets.web` with
 * the popup's permission to let it out.
 */
const floatingArrow = (scope: string, paint: CssProps, size = '0.625rem'): NonNullable<NonNullable<RecipeInput['targets']>['web']> => ({
    parts: {
        popup: { selectors: popupArrowHost(scope) },
        arrow: popupArrow(scope, { size, paint }),
    },
});
const panelArrowPaint: CssProps = { background: 'var(--color-base-100)', border: 'var(--border) solid var(--color-base-300)' };

/**
 * daisy's dropdown menu for a listbox, sized by the geometry the
 * anchored-position strategy publishes (#278): at least the width of the
 * control that opened it (`--anchor-width`, daisy's 13rem floor otherwise)
 * and never taller than the room on the side it opened to
 * (`--available-height`), scrolling past a 20rem cap. Border-box, so both
 * bounds measure the box the strategy positions. Runtime-published
 * properties are web-only, so this is each listbox recipe's `targets.web`;
 * lynx keeps the shared 13rem.
 */
const anchoredListbox: CssProps = {
    boxSizing: 'border-box',
    minWidth: 'var(--anchor-width, 13rem)',
    maxHeight: 'min(20rem, var(--available-height, 20rem))',
    overflowY: 'auto',
};

export const popover: RecipeInput = {
    component: 'popover',
    parts: {
        trigger: {
            base: btn,
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                open: { background: 'var(--color-base-300)' },
                closed: {},
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: { ...floatingPanel, padding: 'var(--space-2xl)', minWidth: '15rem' },
            states: { open: {}, closed: {} },
        }),
        title: {
            base: { margin: '0 0 var(--space-md)', fontSize: 'var(--text-md)', fontWeight: 'var(--weight-bold)' },
        },
        // The modal's muted body line, at the dropdown's tighter rhythm.
        description: {
            base: {
                margin: '0 0 var(--space-lg)',
                fontSize: 'var(--text-sm)',
                color: 'color-mix(in oklab, var(--color-base-content) 75%, transparent)',
            },
        },
        close: {
            base: { ...btn, height: 'calc(var(--size-field) * 8)', paddingInline: 'calc(var(--size-field) * 3)', fontSize: 'var(--text-xs)' },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
        },
    },
    // Trigger-carried axes — same wiring as dialog, same reason.
    variants: { color: btnColors(), size: btnSizes },
    // The btn paddings, restated physically — see `lynxBtnPad` (#1084) —
    // and the btns' press rendering (`lynxBtnPressed`).
    targets: {
        web: floatingArrow('popover', panelArrowPaint),
        lynx: {
            parts: {
                // Content-sized like daisy's btn, never broken mid-word (signalxjs/lynx#1165).
                trigger: { base: { ...lynxBtnPad(4), ...lynxBtnFit }, states: { pressed: lynxBtnPressed, ...lynxFocus() } },
                close: { base: lynxBtnPad(3), states: { pressed: lynxBtnPressed, ...lynxFocus() } },
            },
            variants: { size: lynxBtnSizes('trigger') },
        },
    },
};

export const tooltip: RecipeInput = {
    component: 'tooltip',
    parts: {
        // daisy's `btn`, exactly as dialog, popover and menu wear it — the row
        // reads as three buttons because it is three buttons. `cursor: help`
        // is the one deviation: the trigger explains rather than opens. No
        // pressed rule: tooltip's anatomy declares no `pressed` flag.
        trigger: {
            base: { ...btn, cursor: 'help' },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                open: { background: 'var(--color-base-300)' },
                closed: {},
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translateY(-2px)'), {
            base: {
                padding: 'var(--space-xs) var(--space-lg)',
                maxWidth: '18rem',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-medium)',
                background: 'var(--color-neutral)',
                color: 'var(--color-neutral-content)',
                border: 'none',
                borderRadius: 'var(--radius-field)',
            },
            states: { open: {}, closed: {} },
        }),
    },
    // Trigger-carried axes — same wiring as dialog, same reason. The bubble
    // stays daisy's neutral tooltip whatever the trigger's colour.
    variants: { color: btnColors(), size: btnSizes },
    // The btn paddings, restated physically — see `lynxBtnPad` (#1084).
    targets: {
        web: floatingArrow('tooltip', { background: 'var(--color-neutral)' }, '0.5rem'),
        lynx: {
            parts: {
                // Content-sized like daisy's btn, never broken mid-word
                // (signalxjs/lynx#1165). No pressed rule: the anatomy
                // declares none — the long press paints the `open` state.
                trigger: { base: { ...lynxBtnPad(4), ...lynxBtnFit } },
                // The arrow's paint: the bubble's neutral, continued. The
                // web's `floatingArrow` geometry rides runtime custom
                // properties lynx does not write, so lynx-zero places the
                // 8px square and turns it itself (signalxjs/lynx#1277).
                arrow: { base: { background: 'var(--color-neutral)' } },
            },
            variants: { size: lynxBtnSizes('trigger') },
        },
    },
};

/**
 * Hover card — daisy's `link` opening a `dropdown-content` card. The trigger
 * is running text, not a btn: underlined in the ink it sits in (daisy's bare
 * `link`), and a colour is `link-<role>` in the role's readable ink
 * (`roleInk`). The underline thickens on hover and while the card is up,
 * rather than the ink dimming — the `btn-link` reasoning. The card is the
 * floating panel popover and menu wear.
 */
export const hoverCard: RecipeInput = {
    component: 'hover-card',
    parts: {
        trigger: {
            base: {
                color: 'inherit',
                textDecorationLine: 'underline',
                textUnderlineOffset: '2px',
                cursor: 'pointer',
                borderRadius: 'var(--radius-selector)',
            },
            states: {
                hover: { textDecorationThickness: '2px' },
                open: { textDecorationThickness: '2px' },
                closed: {},
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: {
                ...floatingPanel,
                padding: 'var(--space-xl)',
                maxWidth: '20rem',
                fontSize: 'var(--text-sm)',
            },
            states: { open: {}, closed: {} },
        }),
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { trigger: { base: { color: roleInk(c) } } }])),
        size: {
            xs: { trigger: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { trigger: { base: { fontSize: 'var(--text-sm)' } } },
            md: {},
            lg: { trigger: { base: { fontSize: 'var(--text-lg)' } } },
            xl: { trigger: { base: { fontSize: 'var(--text-xl)' } } },
        },
    },
    // Web-only: the popover top layer and the runtime's arrow geometry have
    // no lynx counterpart.
    targets: { web: floatingArrow('hover-card', panelArrowPaint) },
};

// daisy "menu in a dropdown" look.
export const menu: RecipeInput = {
    component: 'menu',
    parts: {
        trigger: {
            base: btn,
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                open: { background: 'var(--color-base-300)' },
                closed: {},
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: { ...floatingPanel, padding: 'var(--space-md)', minWidth: '13rem' },
            states: { open: {}, closed: {} },
        }),
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                padding: 'var(--space-md) var(--space-lg)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                borderRadius: 'var(--radius-field)',
                cursor: 'pointer',
                outline: 'none',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
        },
        // The stateful rows read as the plain item; the mark in front carries
        // the state, glyph-drawn the way the select's tick is.
        'checkbox-item': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                padding: 'var(--space-md) var(--space-lg)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                borderRadius: 'var(--radius-field)',
                cursor: 'pointer',
                outline: 'none',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
            },
        },
        'radio-item': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                padding: 'var(--space-md) var(--space-lg)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                borderRadius: 'var(--radius-field)',
                cursor: 'pointer',
                outline: 'none',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
            },
        },
        // A reserved mark column so rows align whether checked or not; the
        // glyph appears only while checked and rides the row's own ink.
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
        // The item look plus a chevron; `open` keeps it lit while focus is
        // inside the submenu.
        'sub-trigger': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                padding: 'var(--space-md) var(--space-lg)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                borderRadius: 'var(--radius-field)',
                cursor: 'pointer',
                outline: 'none',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                open: { background: 'var(--color-base-200)' },
                closed: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                // A submenu opens toward the reading end, so the chevron that
                // announces it has to point that way. `\203A` points right in
                // every writing direction; `\2039` is its mirror, and the swap
                // agrees with the side `Menu.tsx` itself resolves from `:dir()`.
                '&::after': { content: '"\\203A"', marginInlineStart: 'auto', opacity: '0.6' },
                [`&${rtl}::after`]: { content: '"\\2039"' },
            },
        },
        'sub-popup': withPresence(popupPresence('translateX(-4px)'), {
            base: { ...floatingPanel, padding: 'var(--space-md)', minWidth: '13rem' },
            states: { open: {}, closed: {} },
        }),
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-md) var(--space-lg) var(--space-xs)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-bold)',
                opacity: '0.6',
            },
        },
        // daisy's menu hint: the group label's faded ink, pushed to the
        // row's reading end — faded less, since 0.6 leaves nord's paper
        // under the 4.5:1 a line read by eye owes.
        shortcut: {
            base: {
                marginInlineStart: 'auto',
                paddingInlineStart: 'var(--space-lg)',
                fontSize: 'var(--text-xs)',
                opacity: '0.75',
            },
        },
        separator: {
            base: {
                height: 'var(--border)',
                margin: 'var(--space-sm) var(--space-md)',
                background: 'var(--color-base-300)',
            },
        },
    },
    // Trigger-carried axes — same wiring as dialog, same reason: the dropdown
    // and its items see them (#514), and stay daisy's menu by choice.
    variants: { color: btnColors(), size: btnSizes },
    // The btn paddings, restated physically — see `lynxBtnPad` (#1084) —
    // and the trigger's press rendering, as popover's (`lynxBtnPressed`).
    targets: {
        web: floatingArrow('menu', panelArrowPaint),
        lynx: {
            parts: {
                // Content-sized like daisy's btn (signalxjs/lynx#1165), an
                // explicit row (lynx does not default the direction the way a
                // browser does), the held state in place of the dropped
                // `:hover`, and the box-shadow ring (signalxjs/lynx#1163).
                trigger: {
                    base: { ...lynxBtnPad(4), ...lynxBtnFit, flexDirection: 'row' },
                    states: { pressed: lynxBtnPressed, ...lynxFocus() },
                },
                // The popups' rows stack and span the panel: a flex column
                // (a lynx view's default is a shrink-wrapping linear box).
                popup: { base: { display: 'flex', flexDirection: 'column' } },
                'sub-popup': { base: { display: 'flex', flexDirection: 'column' } },
                // Every row kind is a mark / label / shortcut / chevron row.
                // A touch list has no hover: lynx-zero stamps `highlighted` on
                // the row under the finger, so the web's highlight wash is the
                // press rendering as it stands. The ✓ (item-indicator) and ›
                // (sub-trigger) the web draws with `::after` render as
                // `<text>` glyphs in lynx-zero — there is no pseudo-element.
                item: { base: { flexDirection: 'row' } },
                'checkbox-item': { base: { flexDirection: 'row' } },
                'radio-item': { base: { flexDirection: 'row' } },
                'sub-trigger': { base: { flexDirection: 'row' } },
                // The shortcut's reading-end push, restated physically (#1084).
                shortcut: { base: { marginLeft: 'auto', paddingLeft: 'var(--space-lg)' } },
            },
            variants: { size: lynxBtnSizes('trigger') },
        },
    },
};

// The menubar row: daisy's `menu-horizontal` strip — a base-200 box the
// menu triggers sit in. The triggers are ordinary `menu` triggers.
export const menubar: RecipeInput = {
    component: 'menubar',
    tokens: { '--menubar-surface': 'var(--color-base-200)' },
    parts: {
        root: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                padding: 'var(--space-xs)',
                width: 'max-content',
                maxWidth: '100%',
                flexWrap: 'wrap',
                background: 'var(--menubar-surface)',
                borderRadius: 'var(--radius-box)',
            },
            // The triggers fade themselves — see basic.
            states: { disabled: {} },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column', alignItems: 'stretch' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--menubar-surface': `color-mix(in oklch, var(--color-${c}) 12%, var(--color-base-200))`,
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

export const field: RecipeInput = {
    component: 'field',
    // The label's accent ink — base-content by default, so the un-attributed
    // field is unchanged and a role only arrives through `data-color`.
    tokens: { '--field-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--field-accent)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
            // lynx has no pseudo-elements and the anatomy no part to carry
            // the asterisk, so it stays a web-only mark: on lynx a required
            // field still stamps `required` on its root and label, and the
            // control inside adopts it (signalxjs/lynx#1205).
            selectors: {
                '&[data-required]::after': { content: '" *"', color: roleInk('error') },
            },
        },
        description: {
            base: { margin: '0', fontSize: 'var(--text-xs)', opacity: '0.6' },
        },
        error: {
            base: { margin: '0', fontSize: 'var(--text-xs)', color: roleInk('error'), fontWeight: 'var(--weight-medium)' },
        },
    },
    variants: {
        // Colour accents the LABEL only, through `roleInk` (#210): the
        // description keeps its muting and the error message stays error
        // whatever the field's role.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--field-accent': roleInk(c),
        } } }])),
        size: {
            xs: { label: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { label: { base: { fontSize: 'var(--text-xs)' } } },
            // `md` is the un-attributed render — the base already IS the
            // middle step.
            md: {},
            lg: {
                label: { base: { fontSize: 'var(--text-md)' } },
                description: { base: { fontSize: 'var(--text-sm)' } },
                error: { base: { fontSize: 'var(--text-sm)' } },
            },
            xl: {
                label: { base: { fontSize: 'var(--text-lg)' } },
                description: { base: { fontSize: 'var(--text-md)' } },
                error: { base: { fontSize: 'var(--text-md)' } },
            },
        },
    },
};

/**
 * Fieldset (#285), daisyUI 5's `.fieldset` / `.fieldset-legend`: a
 * one-column grid with a tight row gap and a little block padding, no frame
 * of its own (daisy draws one only when the app adds `border`), and a
 * semibold legend with block padding standing in for its margin. The UA
 * `min-inline-size: min-content` is undone so a wide control cannot push the
 * group past its column. Colour accents the legend through `roleInk`, the
 * Field way.
 */
export const fieldset: RecipeInput = {
    component: 'fieldset',
    tokens: { '--fieldset-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: {
                display: 'grid',
                gridTemplateColumns: '1fr',
                gridAutoRows: 'max-content',
                gap: 'var(--space-sm)',
                minInlineSize: '0',
                margin: '0',
                paddingBlock: 'var(--space-xs)',
                paddingInline: '0',
                border: 'none',
            },
        },
        legend: {
            base: {
                paddingBlock: 'var(--space-sm)',
                paddingInline: '0',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--fieldset-accent)',
            },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: roleInk('error') },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--fieldset-accent': roleInk(c),
        } } }])),
        size: {
            xs: { legend: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { legend: { base: { fontSize: 'var(--text-xs)' } } },
            // `md` is the un-attributed render.
            md: {},
            lg: { legend: { base: { fontSize: 'var(--text-md)' } } },
            xl: { legend: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
    // Lynx has no grid: the one-column track becomes a flex column (the gap
    // survives), and the block/inline paddings are restated physically —
    // logical spellings resolve on iOS but not on Android (signalxjs/lynx#1084).
    targets: {
        lynx: {
            parts: {
                root: {
                    base: {
                        display: 'flex',
                        flexDirection: 'column',
                        paddingTop: 'var(--space-xs)',
                        paddingBottom: 'var(--space-xs)',
                        paddingLeft: '0',
                        paddingRight: '0',
                    },
                },
                legend: {
                    base: {
                        paddingTop: 'var(--space-sm)',
                        paddingBottom: 'var(--space-sm)',
                        paddingLeft: '0',
                        paddingRight: '0',
                    },
                },
            },
        },
    },
};

/**
 * daisy's tick, drawn by a clip-path that GROWS.
 *
 * The mark is a 45°-rotated bar pair clipped out of a solid box: six points,
 * three of which start collapsed onto their neighbours, so the "unchecked"
 * polygon is a degenerate sliver. Checking moves two of them to the top edge
 * and the tick draws itself — point counts match, so `clip-path` interpolates
 * instead of popping. Indeterminate un-rotates the same six points into a
 * horizontal bar and lifts it to the middle. All three verbatim from daisyUI
 * 5.7.8's `.checkbox:before` / `:checked` / `:indeterminate`.
 */
/**
 * The lynx tick's stroke: 20% of the checkbox's content box — the width of
 * daisy's polygon bars — as a length, since borders take no percentage.
 * The content box is the control less its padding and border on both sides.
 */
const CHECKBOX_LYNX_STROKE = 'calc((var(--checkbox-size) - var(--checkbox-pad) * 2 - var(--border) * 2) * 0.2)';

const TICK_COLLAPSED = 'polygon(20% 100%, 20% 80%, 50% 80%, 50% 80%, 70% 80%, 70% 100%)';
const TICK_DRAWN = 'polygon(20% 100%, 20% 80%, 50% 80%, 50% 0%, 70% 0%, 70% 100%)';
const DASH_DRAWN = 'polygon(20% 100%, 20% 80%, 50% 80%, 50% 80%, 80% 80%, 80% 100%)';

/**
 * The geometry-for-glyph swap daisy ships for forced colours and print, where
 * a clip-path painted with `currentColor` can disappear.
 *
 * daisy hangs the glyph on the same `::before` it uses for the geometry, via
 * `--tw-content`. Our indicator is a real element, and `content` on a
 * non-pseudo element is Chromium/WebKit-only — so the glyph goes on the
 * `::after` this recipe already had, and the indicator itself just drops the
 * geometry. daisyUI 5.7.8 emits the two at-rules as separate blocks; so do we.
 *
 * Both are named built-in conditions since #226, so both sort into the
 * preference tier and land after the flat state rules they override.
 *
 * One helper, an ink per medium — and daisy declares neither. Its fallback sets
 * `--tw-content`, `clip-path: none`, `background-color: #0000` and `rotate` and
 * nothing else, leaving the glyph to inherit the control's `color` (the
 * on-accent role, or `base-content` unskinned). Verified against daisyUI 5's
 * own `checkbox.css`, both at-rules.
 *
 * Inheriting is survivable in forced colours — the UA revalues the inherited
 * ink to its own text colour, 21:1 against the forced backdrop — and it is not
 * on paper: `primary-content` is a pale lavender over a fill that did not
 * print, 1.37:1, exactly as real daisy prints it (#233). So this is a
 * deliberate divergence, and the two media get different inks because they
 * fail differently: `CanvasText` is the forced palette's own ink and follows
 * `color-scheme`, which is right there and white-on-white on paper under a
 * dark theme. Print names `--print-ink`, which is theme-independent by
 * construction. Recorded in the package README beside the other divergences —
 * fidelity to a mark nobody can see is not fidelity.
 */
const tickGlyphFallback = (ink: string): PartStyles => ({
    base: { color: ink },
    states: {
        checked: { opacity: '1', clipPath: 'none', backgroundColor: '#0000', rotate: '0deg', color: ink },
        indeterminate: { opacity: '1', clipPath: 'none', backgroundColor: '#0000', rotate: '0deg', translate: 'none', color: ink },
    },
    selectors: {
        '&[data-state="checked"]::after': { content: '"✔︎"' },
        '&[data-state="indeterminate"]::after': { content: '"−"' },
    },
});

export const checkbox: RecipeInput = {
    component: 'checkbox',
    // The accent defaults live in `tokens:` (emitted flat on the carrier, no
    // added specificity), so the un-attributed render IS the primary variant
    // and `variants.color` only rebinds custom properties — the toast shape.
    //
    // `--checkbox-pad` is daisy's `padding`, and it is load-bearing: the
    // indicator is `100%`/`100%` of the control's CONTENT box, so the padding
    // is what sizes the tick and what centres it. daisy ramps it with the box.
    tokens: {
        '--checkbox-size': 'calc(var(--size-selector) * 6)',
        '--checkbox-pad': '0.25rem',
        '--checkbox-accent': 'var(--color-primary)',
        '--checkbox-on-accent': 'var(--color-primary-content)',
    },
    parts: {
        root: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-md)', cursor: 'pointer' },
            states: {
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {}, indeterminate: {},
            },
        },
        control: {
            base: {
                // daisy's own box: `inline-block` + padding, NOT a flex
                // centring box. The padding does the centring, which is the
                // whole geometric trick — as a flex item the indicator would
                // get `align-self: center` and shrink instead of filling.
                display: 'inline-block',
                position: 'relative',
                verticalAlign: 'middle',
                flexShrink: '0',
                // daisy inherits this from Tailwind's global reset; zero's
                // base.css does not set it, and without it `--checkbox-size`
                // would be the CONTENT box and every checkbox 2×(pad+border)
                // too large.
                boxSizing: 'border-box',
                width: 'var(--checkbox-size)',
                height: 'var(--checkbox-size)',
                padding: 'var(--checkbox-pad)',
                // daisy's `--input-color` border, fallback included: the accent
                // is the UNCHECKED outline too, which is what `.checkbox-primary`
                // does. Faithful, and faithfully weak for the pale roles —
                // measured against base-100 the outline is 1.66:1 on
                // light/`warning`, 1.83 light/`accent`, 1.22 dark/`neutral`
                // (worst 1.11 on sunset/`neutral`), the same numbers real daisy
                // ships and the same ones the checked fill, the radio dot and
                // the toggle knob carry. It is a palette fact, not a geometry
                // one — the tick itself clears 3:1 in all forty cells — and it
                // belongs to the indicator-contrast audit (#228).
                border: 'var(--border) solid var(--checkbox-accent, color-mix(in oklab, var(--color-base-content) 20%, #0000))',
                borderRadius: 'var(--radius-selector)',
                // One `color` declaration drives the tick's `currentColor` fill
                // and the forced-colors glyph, exactly as daisy's does.
                color: 'var(--checkbox-on-accent)',
                // No `background-color`: daisy's unchecked `.checkbox` is
                // TRANSPARENT (computed `rgba(0, 0, 0, 0)`), so the surface it
                // sits on shows through. Painting `--color-base-100` here is
                // invisible on a base-100 page and wrong on every tinted one —
                // a checkbox in a `card` or a `base-200` panel would be an
                // opaque white chip. `checked`/`indeterminate` fill themselves.
                boxShadow: '0 1px var(--depth-shade) inset, 0 0 #0000 inset, 0 0 #0000',
                backgroundSize: 'auto, calc(var(--noise) * 100%)',
                backgroundImage: 'none, var(--fx-noise)',
                cursor: 'pointer',
                transition: 'background-color var(--duration-normal) var(--ease-standard), '
                    + 'box-shadow var(--duration-normal) var(--ease-standard)',
            },
            states: {
                // `checked` is the one state daisy restates the shadow list in,
                // and this IS its list, in its order: the inset relief drops
                // out, a sheen band lights the top of the fill, and the box
                // gains a 1px drop. Three shadows, matching `base`'s three, so
                // the depth interpolates rather than switching.
                checked: {
                    backgroundColor: 'var(--checkbox-accent)',
                    boxShadow: '0 0 #0000 inset, 0 8px 0 -4px var(--depth-sheen) inset, 0 1px var(--depth-shade)',
                },
                // `indeterminate` takes the fill and NOTHING else: daisy's
                // `.checkbox:indeterminate` declares no `box-shadow`, so it
                // keeps the recessed base list — no sheen band, no outer drop.
                // Restating `checked`'s list here (as this recipe did before)
                // put a bright band across the top of the bar that real daisy
                // does not have.
                indeterminate: { backgroundColor: 'var(--checkbox-accent)' },
                unchecked: {},
                'focus-visible': { outline: '2px solid var(--checkbox-accent)', outlineOffset: '2px' },
                // `invalid` is semantic, not an accent: it stays error under
                // every colour variant, on purpose.
                invalid: { borderColor: 'var(--color-error)' },
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: {},
            },
        },
        indicator: {
            base: {
                // daisy's `.checkbox:before`, declaration for declaration.
                display: 'block',
                width: '100%',
                height: '100%',
                opacity: '0',
                rotate: '45deg',
                backgroundColor: 'currentColor',
                clipPath: TICK_COLLAPSED,
                boxShadow: '0 3px 0 0 var(--depth-sheen) inset',
                // Metrics for the forced-colors/print glyph only — daisy
                // carries them on the same element for the same reason.
                fontSize: '1rem',
                lineHeight: '0.75',
                // daisy's staggered four-property transition: the tick's draw
                // and rotation are slow, its fade is instant, and everything
                // waits out the control's fill first. daisy spells the delay
                // `.1s`; the `instant` duration token is the same 100ms AND
                // collapses under prefers-reduced-motion, which a literal
                // cannot.
                transition: 'clip-path var(--duration-slow) var(--ease-standard) var(--duration-instant), '
                    + 'opacity var(--duration-instant) var(--ease-standard) var(--duration-instant), '
                    + 'rotate var(--duration-slow) var(--ease-standard) var(--duration-instant), '
                    + 'translate var(--duration-slow) var(--ease-standard) var(--duration-instant)',
            },
            states: {
                checked: { clipPath: TICK_DRAWN, opacity: '1' },
                indeterminate: { clipPath: DASH_DRAWN, opacity: '1', translate: '0 -35%', rotate: '0deg' },
                unchecked: {},
            },
            // Real daisy declares no ink in either at-rule, so its glyph
            // inherits `--color-primary-content` and prints at 1.37:1 — a pale
            // lavender on white paper (#233). The sixth deliberate divergence
            // from daisy in this package, and the same trade as the other five:
            // 3:1 is the floor a mark owes the reader, and a mark nobody can
            // see is not fidelity.
            at: {
                'forced-colors': tickGlyphFallback('CanvasText'),
                print: tickGlyphFallback('var(--print-ink)'),
            },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)' },
            states: { checked: {}, unchecked: {}, indeterminate: {}, disabled: {} },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--checkbox-accent': `var(--color-${c})`,
            '--checkbox-on-accent': `var(--color-${c}-content)`,
        } } }])),
        // daisy's own selector ramp — ×4…×8 of `--size-selector`, i.e.
        // 1 / 1.25 / 1.5 / 1.75 / 2rem, each with its own padding step.
        size: {
            xs: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 4)', '--checkbox-pad': '0.125rem' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 5)', '--checkbox-pad': '0.1875rem' } }, label: { base: { fontSize: 'var(--text-sm)' } } },
            md: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 6)', '--checkbox-pad': '0.25rem' } }, label: { base: { fontSize: 'var(--text-sm)' } } },
            lg: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 7)', '--checkbox-pad': '0.3125rem' } }, label: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 8)', '--checkbox-pad': '0.375rem' } }, label: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
    // The visible ring lives on `control`; the <label> root only groups the
    // control and its text. Declared rather than left implicit so the
    // delegation reads as a decision.
    skipStates: { root: ['focus-visible'] },
    // `currentColor` never resolves on lynx (measured on device on both
    // platforms, signalxjs/lynx#1079), so the tick shipped invisible and the
    // ring's color-mix-over-currentColor fallback dropped the whole border.
    // Both restated with the named accents the web spellings resolve to —
    // plain var() chains, the switch's device-proven #380 mechanism.
    targets: {
        lynx: {
            parts: {
                // The box/label row, pinned: `inline-flex` is rewritten to
                // `flex`, and the row must not depend on the engine's
                // default direction (signalxjs/lynx#1203).
                root: { base: { display: 'flex', flexDirection: 'row' } },
                control: {
                    // The web fallback (`color-mix(in oklab, … currentColor …)`)
                    // exists for consumers that unset the accent; this package
                    // always defines it, so the plain accent IS the ring.
                    //
                    // `inline-block` is not a lynx display value (no inline
                    // formatting context); a flex box keeps daisy's geometry —
                    // the padding insets the 100%-sized indicator either way.
                    base: { display: 'flex', border: 'var(--border) solid var(--checkbox-accent)' },
                    // The ring as spread shadows that follow the box's radius
                    // (signalxjs/lynx#1163 — lynx's `outline` ignores it and
                    // has no offset), keeping the box's inset depth line.
                    states: {
                        'focus-visible': lynxFocusRing('var(--checkbox-accent)', { under: '0 1px var(--depth-shade) inset' }),
                    },
                },
                indicator: {
                    // The tick WITHOUT clip-path, which lynx does not apply
                    // (measured on iOS, signalxjs/lynx#1216 — daisy's
                    // polygon-cut box drew as a solid diamond; the emitter
                    // now drops every clip-path). daisy's drawn polygon is an
                    // L inside the content box: a bar at x 50–70% over the
                    // full height and a foot at y 80–100% from x 20%, both
                    // 20% of the box thick, rotated 45° about the box's
                    // centre. That is exactly the classic two-border check:
                    // a 50%-wide full-height box at x 20% with a right and a
                    // bottom border 20% of the content box thick, turned
                    // about the content box's centre (60% 50% of itself).
                    //
                    // The ink: the control's `color:` names
                    // `--checkbox-on-accent`, and `currentColor` was that ink
                    // by inheritance (it never resolves on lynx,
                    // signalxjs/lynx#1079) — spent directly on the borders.
                    //
                    // The motion is `transform`: the standalone `rotate` /
                    // `translate` properties resolve on iOS but not on
                    // Android (signalxjs/lynx#1084). No sheen shadow — on a
                    // hollow box it would band the inside of the L.
                    base: {
                        boxSizing: 'border-box',
                        width: '50%',
                        height: '100%',
                        marginLeft: '20%',
                        backgroundColor: 'transparent',
                        borderStyle: 'solid',
                        borderColor: 'var(--checkbox-on-accent)',
                        borderTopWidth: '0',
                        borderLeftWidth: '0',
                        borderRightWidth: CHECKBOX_LYNX_STROKE,
                        borderBottomWidth: CHECKBOX_LYNX_STROKE,
                        boxShadow: 'none',
                        transformOrigin: '60% 50%',
                        transform: 'rotate(45deg)',
                        transition: 'opacity var(--duration-instant) var(--ease-standard) var(--duration-instant), '
                            + 'transform var(--duration-slow) var(--ease-standard) var(--duration-instant)',
                    },
                    states: {
                        // daisy's dash (signalxjs/lynx#1217): the same six
                        // points un-rotated into a bar at x 20–80%, 20% of
                        // the box tall, lifted to the middle. Here a filled,
                        // borderless 60% × 20% box centred on the cross
                        // axis — the unclipped full-height box had painted
                        // the top half of the control.
                        indeterminate: {
                            width: '60%',
                            height: '20%',
                            alignSelf: 'center',
                            borderRightWidth: '0',
                            borderBottomWidth: '0',
                            backgroundColor: 'var(--checkbox-on-accent)',
                            transform: 'rotate(0deg)',
                        },
                    },
                },
            },
        },
    },
};

// --------------------------------------------------------------------------
// 3. radioGroup — replace the whole export
// --------------------------------------------------------------------------

export const radioGroup: RecipeInput = {
    component: 'radio-group',
    // Same padding-derived geometry as the checkbox: daisy's `.radio:before` is
    // `100%`/`100%` of the padded box, so `--radio-pad` IS the dot's size.
    tokens: {
        '--radio-size': 'calc(var(--size-selector) * 6)',
        '--radio-pad': '0.25rem',
        '--radio-accent': 'var(--color-primary)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' },
            // `invalid` paints on each `item-control`, which carries the flag
            // itself (#267) — the root only groups the items.
            states: { invalid: {}, required: {} },
            // `orientation="horizontal"` lays the items in a wrapping row —
            // checkbox-group's rule (signalxjs/zero#393).
            selectors: {
                '&[data-orientation="horizontal"]': { flexDirection: 'row', flexWrap: 'wrap', columnGap: 'var(--space-lg)' },
            },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        item: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-md)', cursor: 'pointer' },
            states: {
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
            },
        },
        'item-control': {
            base: {
                // daisy's `.radio`: an inline-block padded box, not a flex
                // centring box — the padding is what insets the dot.
                display: 'inline-block',
                position: 'relative',
                verticalAlign: 'middle',
                flexShrink: '0',
                boxSizing: 'border-box',
                width: 'var(--radio-size)',
                height: 'var(--radio-size)',
                padding: 'var(--radio-pad)',
                border: 'var(--border) solid var(--radio-accent, color-mix(in srgb, currentColor 20%, #0000))',
                borderRadius: '9999px',
                color: 'var(--radio-accent)',
                backgroundColor: 'var(--color-base-100)',
                boxShadow: '0 1px var(--depth-shade) inset',
                transition: 'border-color var(--duration-normal) var(--ease-standard), '
                    + 'box-shadow var(--duration-normal) var(--ease-standard)',
            },
            states: {
                // daisy's checked radio squeezes its padding — the dot pops in
                // rather than fading. The keyframe is daisy's own (5px → 3px
                // against a 4px base), rewritten as a ratio so it tracks the
                // size ramp instead of only being right at `md`.
                checked: {
                    borderColor: 'currentColor',
                    animation: 'var(--duration-fast) var(--ease-standard) zero-daisy-radio',
                },
                unchecked: {},
                // `invalid` is semantic: it stays error under every colour
                // variant, and after `checked` so it holds whichever radio is
                // chosen.
                invalid: { borderColor: 'var(--color-error)' },
                'focus-visible': { outline: '2px solid var(--radio-accent)', outlineOffset: '2px' },
                disabled: {},
            },
        },
        'item-indicator': {
            base: {
                // daisy's `.radio:before` — the dot IS the content box.
                display: 'block',
                width: '100%',
                height: '100%',
                borderRadius: '9999px',
                backgroundColor: 'transparent',
                backgroundSize: 'auto, calc(var(--noise) * 100%)',
                backgroundImage: 'none, var(--fx-noise)',
                transition: 'background-color var(--duration-instant) var(--ease-standard)',
            },
            states: {
                checked: {
                    backgroundColor: 'currentColor',
                    boxShadow: '0 -1px var(--depth-shade) inset, 0 8px 0 -4px var(--depth-sheen) inset, 0 1px var(--depth-shade)',
                },
                unchecked: {},
            },
        },
        'item-label': {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)' },
            states: { checked: {}, unchecked: {}, disabled: {} },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--radio-accent': `var(--color-${c})`,
        } } }])),
        // Same selector ramp daisy gives its radios — ×4…×8 with daisy's own
        // padding step, which is what sizes the dot.
        size: {
            xs: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 4)', '--radio-pad': '0.125rem' } }, 'item-label': { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 5)', '--radio-pad': '0.1875rem' } }, 'item-label': { base: { fontSize: 'var(--text-sm)' } } },
            md: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 6)', '--radio-pad': '0.25rem' } }, 'item-label': { base: { fontSize: 'var(--text-sm)' } } },
            lg: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 7)', '--radio-pad': '0.3125rem' } }, 'item-label': { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 8)', '--radio-pad': '0.375rem' } }, 'item-label': { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
    keyframes: {
        'zero-daisy-radio': '0% { padding: calc(var(--radio-pad) * 1.25); } 50% { padding: calc(var(--radio-pad) * 0.75); }',
    },
    // The visible ring lives on `item-control`; `item` is the <label> that
    // wraps it. Declared rather than left implicit so the delegation reads
    // as a decision.
    skipStates: { item: ['focus-visible'] },
    // `currentColor` never resolves on lynx (measured on device on both
    // platforms, signalxjs/lynx#1079), so the checked ring and dot shipped
    // invisible, and the unchecked ring's color-mix-over-currentColor
    // fallback dropped the whole border. All three restated with the accent
    // the control's own `color:` names — plain var() chains, the switch's
    // device-proven #380 mechanism.
    targets: {
        lynx: {
            parts: {
                // The control/label row, pinned — as checkbox's root
                // (signalxjs/lynx#1203).
                item: { base: { display: 'flex', flexDirection: 'row' } },
                'item-control': {
                    // `display: flex` in place of `inline-block`, which lynx
                    // does not have — the padding still insets the dot.
                    base: { display: 'flex', border: 'var(--border) solid var(--radio-accent)' },
                    states: {
                        checked: { borderColor: 'var(--radio-accent)' },
                        // The round ring (signalxjs/lynx#1163): spread
                        // shadows follow the 9999px radius where `outline`
                        // drew a square.
                        'focus-visible': lynxFocusRing('var(--radio-accent)', { under: '0 1px var(--depth-shade) inset' }),
                    },
                },
                'item-indicator': {
                    states: { checked: { backgroundColor: 'var(--radio-accent)' } },
                },
            },
        },
    },
};

/**
 * CheckboxGroup (#282) — daisy has no group component; its forms stack
 * `.checkbox` rows under a `fieldset-legend`. The boxes keep the checkbox
 * recipe; the group owns the stack and the legend, which speaks Field's
 * label (colour through `roleInk`, #210).
 */
export const checkboxGroup: RecipeInput = {
    component: 'checkbox-group',
    tokens: { '--checkbox-group-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' },
            // `invalid` and `readonly` paint on each box — the root only
            // lays the boxes out.
            states: { invalid: {}, required: {}, readonly: {} },
            selectors: {
                '&[data-orientation="horizontal"]': { flexDirection: 'row', flexWrap: 'wrap', columnGap: 'var(--space-lg)' },
            },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)', color: 'var(--checkbox-group-accent)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
            selectors: {
                '&[data-required]::after': { content: '" *"', color: roleInk('error') },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--checkbox-group-accent': roleInk(c),
        } } }])),
        size: {
            xs: { root: { base: { gap: 'var(--space-sm)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { label: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { label: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { gap: 'var(--space-lg)' } }, label: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
    skipStates: { label: ['invalid'] },
};

// --------------------------------------------------------------------------
// 4. progress — replace the whole export (only the two radius lines move)
// --------------------------------------------------------------------------

/**
 * A progress fill, deepened toward its own content pair just enough to clear
 * the 3:1 a bar owes the track it fills.
 *
 * Two strengths, each the gentlest that works — measured against the base-300
 * track in all five themes (#228):
 *
 * - the ACCENT at 90/10: raw `--color-primary` lands at 2.98:1 on `nord`, and
 *   nowhere else under 3. 90/10 lifts nord to 3.63 and leaves the rest at
 *   3.9+ (dark 4.36, light 5.02, sunset 6.31, dim 8.40). Deepening further is
 *   what fails: at 70/30 the dark theme drops to 2.83, because a mix toward
 *   `-content` darkens a fill that already sits on a dark track.
 * - `complete`'s SUCCESS at 55/45: raw success is the worst cell in the whole
 *   indicator matrix — a finished bar that reads as an empty one. 70/30 used
 *   to clear every theme; correcting the palette to daisyUI 5.7.8's values
 *   (#231) lightened light's `success` from `oklch(64.8% 0.15 160)` to
 *   `oklch(76% 0.177 163.223)` and took that cell to 2.65:1. 55/45 is the
 *   best of the range — light 3.37, dark 4.53, dim 3.34, nord 4.52,
 *   sunset 3.93 — and it is a peak rather than a plateau: 60/40 gives up a
 *   third of the margin (worst 3.10) and 50/50 falls back under on dim (2.88),
 *   because a mix toward `-content` darkens a fill that already sits on a dark
 *   track.
 */
const progressFill = (role: string, keep: number): string =>
    `color-mix(in oklab, var(--color-${role}) ${keep}%, var(--color-${role}-content))`;

export const progress: RecipeInput = {
    component: 'progress',
    tokens: {
        '--progress-accent': progressFill('primary', 90),
        '--progress-track-size': 'calc(var(--size-selector) * 2.5)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', width: '100%' },
            states: { loading: {}, complete: {}, indeterminate: {} },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
        },
        track: {
            base: {
                width: '100%',
                height: 'var(--progress-track-size)',
                background: 'var(--color-base-300)',
                // daisy's `.progress` is a BOX, not a selector control — it
                // reads --radius-box. Reading --radius-selector only looked
                // right while that token was 3x too large.
                borderRadius: 'var(--radius-box)',
                overflow: 'hidden',
            },
        },
        range: {
            base: {
                height: '100%',
                background: 'var(--progress-accent)',
                borderRadius: 'var(--radius-box)',
                transition: 'width var(--duration-slow) var(--ease-standard)',
            },
            states: {
                // `complete` keeps the colour axis. daisyUI 5 has no complete
                // tint — a full `progress-primary` stays primary — and a
                // `color="secondary"` bar that turns green at 100% reads as a
                // bug, not as meaning (signalxjs/lynx#1144). A caller who wants
                // "done" to look like success says so: `color="success"`.
                // Declared equal to `loading` in `sameAs` below.
                complete: {},
                loading: {},
                indeterminate: { width: '40%', animation: 'zero-daisy-indeterminate 1.2s ease-in-out infinite' },
            },
            // A looping animation must STOP under reduced motion, not speed
            // up — which is why its duration is a literal rather than a
            // `var(--duration-*)` that would collapse to 0.01ms.
            at: {
                'reduced-motion': {
                    states: { indeterminate: { animation: 'none', width: '100%' } },
                },
            },
        },
        'value-text': {
            base: { fontSize: 'var(--text-xs)', opacity: '0.6' },
        },
    },
    variants: {
        // The same 90/10 deepening the default gets, so the un-attributed
        // render IS `color="primary"` and no role is left on the raw token.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--progress-accent': progressFill(c, 90),
        } } }])),
        size: {
            xs: { root: { base: { '--progress-track-size': 'var(--size-selector)' } } },
            sm: { root: { base: { '--progress-track-size': 'calc(var(--size-selector) * 1.5)' } } },
            md: { root: { base: { '--progress-track-size': 'calc(var(--size-selector) * 2.5)' } } },
            lg: { root: { base: { '--progress-track-size': 'calc(var(--size-selector) * 3.5)' } } },
            xl: { root: { base: { '--progress-track-size': 'calc(var(--size-selector) * 4.5)' } } },
        },
    },
    // The base already IS this render — `tokens:` binds the primary accent and
    // the md track size — so the web `:not()` twins only restate it. Declared
    // so the manifest states the default for runtimes with no `:not()`
    // fallback (the lynx target; signalxjs/lynx#1070).
    defaultVariants: { color: 'primary', size: 'md' },
    // A finished bar is a full bar of the same ink (see `complete` above).
    sameAs: { root: { complete: 'loading' }, range: { complete: 'loading' } },
    keyframes: {
        // Logical, so the sweep runs the way the bar fills — `margin-inline-start`
        // is animatable and direction-aware on its own. The determinate `width`,
        // an ordinary flow child, was already mirroring while this travelled the
        // other way.
        'zero-daisy-indeterminate': 'from { margin-inline-start: -40%; } to { margin-inline-start: 100%; }',
    },
    // The same sweep with a physical margin: logical spellings resolve on
    // iOS but not on Android (measured, signalxjs/lynx#1084), so the emitter
    // refuses the shared keyframes. Physical is the lynx target's norm — no
    // RTL flow there for the sweep to mirror with. Keyframes merge per name,
    // so this REPLACES the shared animation on lynx.
    targets: {
        lynx: {
            keyframes: {
                'zero-daisy-indeterminate': 'from { margin-left: -40%; } to { margin-left: 100%; }',
            },
        },
    },
};

/** The slider's deepened fill — the web's `--slider-fill` mix, for a given accent. */
const sliderFill = (accent: string): string =>
    `color-mix(in oklab, ${accent} 90%, var(--color-base-content))`;

export const slider: RecipeInput = {
    component: 'slider',
    // daisy's `.range` metrics: the thumb is `--range-thumb-size`
    // (×6 of `--size-selector` at md, ×4…×8 across the ramp — the same
    // selector ramp checkbox rides) and the track is half of it. Both the
    // native control and the composed parts read these.
    tokens: {
        '--slider-accent': 'var(--color-primary)',
        // The tick ink on the filled span (#490).
        '--slider-on-accent': 'var(--color-primary-content)',
        '--slider-track-size': 'calc(var(--size-selector) * 3)',
        '--slider-thumb-size': 'calc(var(--size-selector) * 6)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', width: '100%' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
            states: { disabled: {} },
        },
        // A custom skin (`appearance: none`), ported from daisyUI 5's
        // `range.css`: a `--radius-selector` track half the thumb's height,
        // and daisy's real range thumb — a `base-100` knob inside a
        // `.25rem` ring of the fill ink (daisy's `--range-p`), carrying the
        // same `--depth` inset shading the checkbox and radio wear. daisy
        // throws the elapsed fill as a 100cqw box-shadow off the thumb and
        // clips it with `overflow: hidden`; here the track reads the
        // runtime-published `--slider-percent` as a gradient stop instead,
        // as every other skin does. The fill is deepened toward
        // `base-content` the way `progressFill` deepens daisy's bar — a raw
        // role on the base-300 rail is exactly the #210/#228 bug class.
        //
        // The rebuild is also the correctness move (see the kit skill): Blink
        // treats range inputs as ALWAYS `:focus-visible`, even on mouse
        // focus, so the base kills the native outline and the
        // `focus-visible` state — compiled to the runtime's keyboard-only
        // `[data-focus-visible]` flag — draws the ring only when it means it.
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
                // `--slider-fill` and `--slider-track` live in targets.web
                // below: the fill is a color-mix() the lynx emitter drops,
                // and the track reads the runtime-published
                // `--slider-percent`, a web-only mechanism.
            },
            states: {
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { cursor: 'not-allowed' },
                'focus-visible': { outline: '2px solid var(--slider-accent)', outlineOffset: '2px' },
                // `invalid` is semantic: it stays error under every colour
                // variant, on purpose — the accent indirection swaps the
                // fill, the thumb ring, the focus ring and the forced-colors
                // fallback together.
                invalid: { '--slider-accent': 'var(--color-error)' },
            },
            selectors: {
                // Vendor pseudos cannot share a selector list — one unknown
                // selector invalidates the whole rule — so each engine gets
                // its own copy reading the shared custom properties.
                '&::-webkit-slider-runnable-track': {
                    height: 'var(--slider-track-size)',
                    borderRadius: 'var(--radius-selector)',
                    background: 'var(--slider-track)',
                },
                '&::-webkit-slider-thumb': {
                    appearance: 'none',
                    boxSizing: 'border-box',
                    width: 'var(--slider-thumb-size)',
                    height: 'var(--slider-thumb-size)',
                    marginTop: 'calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2)',
                    borderRadius: 'calc(var(--radius-selector) + min(0.25rem, var(--radius-selector) * 3))',
                    border: '0.25rem solid var(--slider-fill)',
                    background: 'var(--color-base-100)',
                    boxShadow: '0 -1px var(--depth-shade) inset, 0 8px 0 -4px var(--depth-sheen) inset',
                },
                '&::-moz-range-track': {
                    height: 'var(--slider-track-size)',
                    borderRadius: 'var(--radius-selector)',
                    background: 'var(--slider-track)',
                },
                '&::-moz-range-thumb': {
                    boxSizing: 'border-box',
                    width: 'var(--slider-thumb-size)',
                    height: 'var(--slider-thumb-size)',
                    borderRadius: 'calc(var(--radius-selector) + min(0.25rem, var(--radius-selector) * 3))',
                    border: '0.25rem solid var(--slider-fill)',
                    background: 'var(--color-base-100)',
                    boxShadow: '0 -1px var(--depth-shade) inset, 0 8px 0 -4px var(--depth-sheen) inset',
                },
            },
            at: {
                // Native rendering knows forced colors better than a custom
                // skin; the retained accentColor keeps the fallback branded.
                'forced-colors': { base: { appearance: 'auto' } },
            },
        },
        // The composed range projection (#325): the same metrics as the
        // native control above, restating its accent as real boxes. The
        // fill is the same deepened ink the native track paints.
        track: {
            base: {
                height: 'var(--slider-track-size)',
                // Reserve the thumb's overhang so the row's box matches the
                // native control's.
                marginBlock: 'calc((var(--slider-thumb-size) - var(--slider-track-size)) / 2)',
                borderRadius: '9999px',
                background: 'var(--color-base-300)',
                cursor: 'pointer',
            },
            states: { readonly: { cursor: 'default' }, disabled: { cursor: 'not-allowed' } },
        },
        range: {
            base: {
                height: '100%',
                borderRadius: '9999px',
                background: 'color-mix(in oklab, var(--slider-accent) 90%, var(--color-base-content))',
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
                borderRadius: '9999px',
                background: 'color-mix(in oklab, var(--slider-accent) 90%, var(--color-base-content))',
                cursor: 'pointer',
                outline: 'none',
                // Over the ticks, which sit over the filled span.
                zIndex: '1',
                touchAction: 'none',
            },
            states: {
                'focus-visible': { outline: '2px solid var(--slider-accent)', outlineOffset: '2px' },
                pressed: {},
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { cursor: 'not-allowed' },
            },
        },
        // The thumb's value (#490) in daisy's tooltip: a `neutral` strip of
        // `neutral-content` over the knob, shown while it is dragged or
        // keyboard-focused. Where it sits is web geometry (targets.web).
        'thumb-value': {
            base: {
                position: 'absolute',
                padding: 'var(--space-2xs) var(--space-sm)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-medium)',
                lineHeight: '1.25',
                whiteSpace: 'nowrap',
                background: 'var(--color-neutral)',
                color: 'var(--color-neutral-content)',
                borderRadius: 'var(--radius-field)',
                pointerEvents: 'none',
                opacity: '0',
                transition: 'opacity var(--duration-fast) var(--ease-standard)',
            },
            states: {
                pressed: { opacity: '1' },
                'focus-visible': { opacity: '1' },
            },
        },
        // A tick through the channel; on the filled span it takes the
        // accent's own ink, above the span that would otherwise cover it
        // (#490).
        mark: {
            base: {
                zIndex: '1',
                paddingBlockStart: 'calc(var(--slider-track-size) + var(--space-2xs))',
                fontSize: 'var(--text-xs)',
                lineHeight: '1',
                whiteSpace: 'nowrap',
                opacity: '0.6',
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
                    height: 'var(--slider-track-size)',
                    background: 'var(--slider-stop-ink)',
                },
            },
        },
        'value-text': {
            base: { fontSize: 'var(--text-xs)', opacity: '0.6' },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--slider-accent': `var(--color-${c})`,
            '--slider-on-accent': `var(--color-${c}-content)`,
        } } }])),
        // daisy's `.range-{xs…xl}` ramp: `--range-thumb-size` at ×4…×8 of
        // `--size-selector` (1 / 1.25 / 1.5 / 1.75 / 2rem), the track half
        // of it — so every step moves the whole widget; the un-attributed
        // (and `md`) render takes the middle step from `tokens:`.
        size: {
            xs: { root: { base: { '--slider-track-size': 'calc(var(--size-selector) * 2)', '--slider-thumb-size': 'calc(var(--size-selector) * 4)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { '--slider-track-size': 'calc(var(--size-selector) * 2.5)', '--slider-thumb-size': 'calc(var(--size-selector) * 5)' } }, label: { base: { fontSize: 'var(--text-sm)' } } },
            // `md`'s metrics ARE the `tokens:` defaults — one source of truth.
            md: { label: { base: { fontSize: 'var(--text-sm)' } } },
            lg: { root: { base: { '--slider-track-size': 'calc(var(--size-selector) * 3.5)', '--slider-thumb-size': 'calc(var(--size-selector) * 7)' } }, label: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { '--slider-track-size': 'calc(var(--size-selector) * 4)', '--slider-thumb-size': 'calc(var(--size-selector) * 8)' } }, label: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
    // Base equals the default — `tokens:` binds the primary accent and the
    // middle-step metrics, and `md` only restates the label font-size the
    // base already declares — so the twins restate it;
    // declared for the manifest (signalxjs/lynx#1070).
    defaultVariants: { color: 'primary', size: 'md' },
    skipStates: { root: ['invalid', 'focus-visible'] },
    // ONE design decision, two paints. On the web the accent reaches the
    // screen twice, both times deepened with `color-mix()`: the native
    // control's gradient track and thumb ring (via `--slider-fill`, below),
    // and the composed range/thumb. Lynx renders neither — it has no native
    // `<input type=range>`, and the emitter drops `color-mix()` as
    // unresolvable — so the compiled range and thumb once shipped with no
    // paint at all: grey track, invisible fill, invisible knob (measured on
    // device, signalxjs/lynx#1075). The geometry all survives (the sizes are
    // direct calc() over the metric tokens); paint is the only gap, so the
    // lynx section only restates paint, in lynx-expressible spellings, plus
    // the physical restatement of the logical geometry.
    targets: {
        web: {
            parts: {
                control: {
                    base: {
                        // The fill ink, deepened like the composed range.
                        '--slider-fill': 'color-mix(in oklab, var(--slider-accent) 90%, var(--color-base-content))',
                        // The filled track reads the runtime-published
                        // `--slider-percent` — web-only (`RUNTIME_PROPERTIES`);
                        // the lynx runtime paints its own track/range parts.
                        '--slider-track':
                            'linear-gradient(to right, var(--slider-fill) var(--slider-percent, 50%), var(--color-base-300) 0)',
                    },
                    selectors: {
                        // A vertical native range is spelled through writing
                        // mode by the runtime (#170), so the long axis is the
                        // box's HEIGHT and the channel's WIDTH; the fill
                        // grows from the foot.
                        '&[data-orientation="vertical"]': {
                            width: 'var(--slider-thumb-size)',
                            height: 'var(--slider-length)',
                            '--slider-track':
                                'linear-gradient(to top, var(--slider-fill) var(--slider-percent, 50%), var(--color-base-300) 0)',
                        },
                        '&[data-orientation="vertical"]::-webkit-slider-runnable-track': {
                            width: 'var(--slider-track-size)',
                            height: 'auto',
                        },
                        // Blink lays the thumb against the channel's block
                        // axis — in vertical-lr that is its left edge.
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
                // re-centre the knob on the other axis. Web-only — the lynx
                // runtime ships no vertical slider.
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
        lynx: {
            // The web's deepened fill, theme-baked: `color-mix()` over theme
            // colours cannot resolve on device, but the emitter restates a
            // colour function per theme as literals (as `progress` does for
            // its accent), so each colour step gets the same 90/10 mix the
            // web track and knob ring wear. Bound on the root like
            // `--slider-accent`, rebound by `color` below and by `invalid`
            // on the control (which wraps the rail on lynx).
            tokens: { '--slider-fill': sliderFill('var(--color-primary)') },
            variants: {
                color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
                    '--slider-fill': sliderFill(`var(--color-${c})`),
                } } }])),
            },
            parts: {
                // Vertical (lynx#1144): the lynx runtime positions the moving
                // parts itself — `top` percentages, the knob centred by
                // `left: 50%` plus the base's `translateY(-50%)` and
                // negative `margin-left` — so the class rules only turn the
                // channel upright: the control is a thumb-wide column of
                // daisy's rail length, the track fills it.
                root: {
                    selectors: {
                        '&[data-orientation="vertical"]': { width: 'auto', alignItems: 'center' },
                    },
                },
                control: {
                    states: {
                        invalid: { '--slider-fill': sliderFill('var(--color-error)') },
                        // The control's ring is the NATIVE input's on the web;
                        // lynx always renders the composed parts, where the
                        // thumb is what takes focus and wears the ring below
                        // (signalxjs/lynx#1163 — both at once read as two
                        // nested boxes).
                        'focus-visible': { outline: 'none' },
                    },
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            display: 'flex',
                            flexDirection: 'row',
                            justifyContent: 'center',
                            width: 'var(--slider-thumb-size)',
                            height: 'calc(var(--size-selector) * 40)',
                        },
                    },
                },
                track: {
                    // The web track's `margin-block` breathing room,
                    // restated physically: logical spellings resolve on iOS
                    // but not on Android (measured, signalxjs/lynx#1084), so
                    // the emitter refuses them. Physical is the lynx
                    // target's norm — no RTL flow there.
                    //
                    // daisy's channel radius is the selector radius (the
                    // native control's runnable-track), not a pill.
                    base: {
                        marginTop: 'calc((var(--slider-thumb-size) - var(--slider-track-size)) / 2)',
                        marginBottom: 'calc((var(--slider-thumb-size) - var(--slider-track-size)) / 2)',
                        borderRadius: 'var(--radius-selector)',
                    },
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            width: 'var(--slider-track-size)',
                            height: '100%',
                            marginTop: '0',
                            marginBottom: '0',
                        },
                    },
                },
                mark: {
                    // The web draws the tick with `::before`, which lynx has
                    // no projection for — the mark was an empty, invisible
                    // box. Here the mark IS the tick: a 2px rule across the
                    // channel, centred on its runtime-set `left` percent.
                    // (Lynx marks carry no label text.)
                    base: {
                        top: '0',
                        width: '2px',
                        height: 'var(--slider-track-size)',
                        marginLeft: '-1px',
                        paddingTop: '0',
                        backgroundColor: 'var(--color-base-content)',
                    },
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            left: '0',
                            width: 'var(--slider-track-size)',
                            height: '2px',
                            marginLeft: '0',
                            marginTop: '-1px',
                        },
                    },
                },
                range: {
                    base: { background: 'var(--slider-fill)', borderRadius: 'var(--radius-selector)' },
                },
                thumb: {
                    // daisy's real range thumb, ported from daisyUI 5
                    // `range.css` `::-webkit-slider-thumb`. The source reads
                    // `background-color: var(--range-thumb)` +
                    // `border: var(--range-p) solid` in the range's
                    // currentColor; here each resolves to its value —
                    // `--range-thumb` defaults to `var(--color-base-100)`,
                    // `--range-p` is daisy's literal `.25rem` (deliberately
                    // not the theme's size token), and the border ink is the
                    // deepened fill the web's native thumb ring reads. daisy
                    // paints the progress fill itself as a 100cqw box-shadow
                    // thrown off this thumb — a native-input trick with no
                    // lynx equivalent; the composed `.zx-slider__range` box
                    // above IS that fill here, so the knob only needs its own
                    // paints. Its radius is daisy's formula minus the min()
                    // clamp lynx cannot evaluate — exact for every shipped
                    // theme (all set `--radius-selector` ≥ .25rem / 3) — and
                    // it wears daisy's depth shading (`currentColor`'s 10%
                    // outer shadow spelled as the theme's shade).
                    //
                    // The centering geometry is restated physically beside
                    // the paint: `inset-block-start`/`translate`/
                    // `margin-inline-start` resolve on iOS but not on
                    // Android (measured, signalxjs/lynx#1084 — the knob sat
                    // off-center there), so the emitter refuses them.
                    // `top` + `transform: translateY()` + `margin-left` are
                    // proven on both platforms.
                    base: {
                        background: 'var(--color-base-100)',
                        border: '0.25rem solid var(--slider-fill)',
                        borderRadius: 'calc(var(--radius-selector) + 0.25rem)',
                        boxShadow: '0 -1px var(--depth-shade) inset, 0 8px 0 -4px var(--depth-sheen) inset, 0 1px var(--depth-shade)',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        marginLeft: 'calc(var(--slider-thumb-size) / -2)',
                    },
                    // The round ring (signalxjs/lynx#1163), over the knob's
                    // depth relief.
                    states: {
                        'focus-visible': lynxFocusRing('var(--slider-accent)', {
                            under: '0 -1px var(--depth-shade) inset, 0 8px 0 -4px var(--depth-sheen) inset, 0 1px var(--depth-shade)',
                        }),
                    },
                },
            },
        },
    },
};

export const accordion: RecipeInput = {
    component: 'accordion',
    targets: {
        ...disclosureExit('accordion'),
        lynx: {
            parts: {
                // No hover on a touch platform: the held trigger takes daisy's
                // hover fill. The ::after chevron has no lynx counterpart (no
                // pseudo-elements): there the arrow is the `indicator` part
                // (#437), drawn where the app places `Accordion.Indicator`.
                //
                // The item card clips (`overflow: hidden`) and the trigger
                // fills it, so an outside ring is clipped away entirely
                // (signalxjs/lynx#1164): the ring is drawn inset, rounded to
                // the card's inner corners.
                trigger: {
                    states: {
                        pressed: { background: 'var(--color-base-200)' },
                        'focus-visible': {
                            ...lynxFocusRing('var(--color-base-content)', { inset: true }),
                            borderRadius: 'calc(var(--radius-box) - var(--border))',
                        },
                    },
                },
                indicator: lynxDisclosureIndicator('accordion'),
            },
        },
    },
    // Same accent grammar as collapsible: the open heading's ink, defaulting
    // to base-content so the un-attributed render is unchanged.
    tokens: { '--accordion-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' },
            // `orientation="horizontal"` (#276): the cards sit in a row.
            selectors: { '&[data-orientation="horizontal"]': { flexDirection: 'row', alignItems: 'start' } },
        },
        item: withPresence(disclosurePresence, {
            base: {
                border: 'var(--border) solid var(--color-base-300)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                overflow: 'hidden',
            },
            states: { open: {}, closed: {} },
            selectors: { '[data-scope="accordion"][data-part="root"][data-orientation="horizontal"] > &': { flex: '1 1 0', minInlineSize: '0' } },
        }),
        trigger: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 'var(--space-xl) var(--space-2xl)',
                fontSize: 'var(--text-md)',
                fontWeight: 'var(--weight-semibold)',
                cursor: 'pointer',
                listStyle: 'none',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                // No-op with the default accent — the state `data-color`'s
                // ink lands on, exactly as collapsible does it.
                open: { color: 'var(--accordion-accent)' },
                closed: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&::after': {
                    content: '""',
                    width: '0.5rem',
                    height: '0.5rem',
                    border: '2px solid currentColor',
                    borderTop: 'none',
                    borderLeft: 'none',
                    transform: 'rotate(45deg)',
                    transition: 'transform var(--duration-normal) var(--ease-standard)',
                    opacity: '0.6',
                },
                '&[data-state="open"]::after': { transform: 'rotate(225deg)' },
                ...disclosureArrowHandOff('accordion'),
            },
        },
        indicator: disclosureIndicator,
        panel: {
            base: { padding: '0 var(--space-2xl) var(--space-xl)', fontSize: 'var(--text-md)' },
            states: { open: {}, closed: {} },
        },
    },
    variants: {
        // The open heading's ink per role — `roleInk`, since it is ink on a
        // base surface (#210).
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--accordion-accent': roleInk(c),
        } } }])),
        size: disclosureSizes,
    },
    // Size only: `md: {}` emits nothing, so no CSS changes — manifest fact for
    // signalxjs/lynx#1070. No `color` default: the un-attributed accent is
    // base-content ink, outside the color vocabulary.
    defaultVariants: { size: 'md' },
};

/**
 * The metrics every form control shares: the `md` height off the ramp above,
 * daisy's field inset and the `xs` lift that makes a field read as raised
 * rather than drawn.
 *
 * Deliberately NOT `btn`. `btn` is the daisy button chip — `appearance`,
 * typography, `cursor`, the hover transition — and it is worn by six other
 * parts (dialog/popover/menu/tooltip triggers, dialog/popover close). A field
 * is not a button; only the box metrics are common, so only the box metrics
 * are shared. `select`'s trigger IS a daisy btn and keeps `btn` as well: the
 * two spreads agree on every property they both name, so its only new
 * declaration is the `box-sizing` below and it renders exactly as it shipped.
 *
 * `box-sizing` is stated because the three parts are not the same element.
 * `select/trigger` is a `<button>`, which every UA stylesheet gives
 * `border-box`; `combobox/control` and `number-input/control` are `<div>`s,
 * which are `content-box` — the same `height` measured 48px on one and 50px on
 * the others. zero's `base.css` ships no reset (it is structural, not visual),
 * so a shared height is only shared if the box it measures is stated with it.
 */
const fieldControl: NonNullable<PartStyles['base']> = {
    boxSizing: 'border-box',
    height: fieldHeight('md'),
    background: 'var(--color-base-100)',
    border: 'var(--border) solid var(--color-base-300)',
    borderRadius: 'var(--radius-field)',
    boxShadow: 'var(--shadow-xs)',
};

/**
 * The select trigger's lynx steps — `[inline padding in --size-field units,
 * font-size step]` — as the size variants set them (`lynxBtnPad` and the
 * web ramp's `fontSize`). One table, so the clear-trigger's offset below
 * cannot drift from the trigger it sits in.
 */
const SELECT_LYNX_STEPS = {
    xs: [2, 'xs'],
    sm: [3, 'sm'],
    md: [4, 'sm'],
    lg: [5, 'md'],
    xl: [6, 'lg'],
} as const satisfies Record<keyof typeof FIELD_STEPS, readonly [number, string]>;

/**
 * Where the lynx clear-trigger's 1.5rem chip sits at one size step
 * (signalxjs/lynx#1184): centred in the field — the root is exactly the
 * trigger's height, so half the field less half the chip, from the top —
 * and one `--space-xs` short of the chevron's 1em box, which sits inside the
 * trigger's border and end padding at that step's font size. Physical
 * `top`/`right` and direct `calc(var())` only: lynx resolves no logical
 * insets on Android and no `min()`, and drops a `var()` that holds a
 * `calc()`.
 */
const lynxSelectClear = (step: keyof typeof SELECT_LYNX_STEPS): NonNullable<PartStyles['base']> => {
    const [pad, text] = SELECT_LYNX_STEPS[step];
    return {
        top: `calc(var(--size-field) * ${FIELD_STEPS[step] / 2} - 0.75rem)`,
        right: `calc(var(--border) + var(--size-field) * ${pad} + var(--text-${text}) + var(--space-xs))`,
    };
};

export const select: RecipeInput = {
    component: 'select',
    // Accent as text/border ink only — daisy's highlighted item is a neutral
    // base-200 wash, so no `-on-accent` content colour is consumed here.
    tokens: { '--select-accent': 'var(--color-primary)' },
    parts: {
        // Positioned: the clear-trigger sits over the trigger's inline end.
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', position: 'relative' },
        },
        trigger: {
            base: {
                ...btn,
                ...fieldControl,
                justifyContent: 'space-between',
                gap: 'var(--space-lg)',
                minWidth: '13rem',
                fontWeight: 'var(--weight-medium)',
            },
            states: {
                hover: { borderColor: 'var(--color-base-content)' },
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                open: { borderColor: 'var(--select-accent)' },
                closed: {},
                // `invalid` is semantic: it stays error under every colour
                // variant, on purpose.
                invalid: { borderColor: 'var(--color-error)' },
                placeholder: {},
                ...focusRing,
            },
        },
        value: {
            base: {},
            states: {
                /**
                 * The placeholder's muting is a COLOUR, not an `opacity`.
                 *
                 * `opacity` is a multiplier on whatever ink the theme happens
                 * to supply, so one value was correct in four daisy themes and
                 * wrong in the fifth: on nord the base ink is already muted and
                 * the 0.5 fade compounded past the floor, to 2.71:1 (#264). An
                 * alpha stated on `color` composites the same way but stays on
                 * the TEXT — it cannot take a child down with it.
                 *
                 * 60% is the minimal correction: it keeps the placeholder as
                 * close to daisy's own 0.5 as the floor allows, it is the same
                 * muting `tabs/tab` already uses, and it lands nord — the theme
                 * that sets the level for all five — at 3.49:1. 70% was tried
                 * first and reached 4.59:1, which clears the floor by more than
                 * it needs to and makes a placeholder look like filled text.
                 */
                placeholder: { color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)' },
            },
        },
        indicator: {
            base: { opacity: '0.6', transition: 'transform var(--duration-normal) var(--ease-standard)' },
            states: {
                open: { transform: 'rotate(180deg)' },
                closed: {},
                // Room for the clear-trigger laid over the field (#280) — the
                // `clearable` flag the runtime stamps while it renders (#387).
                clearable: { marginInlineStart: 'calc(var(--space-2xl) + var(--space-sm))' },
            },
        },
        // Clears the selection (#280): daisy's ghost-btn over the field's
        // inline end, just before the chevron — muted like it, the base-200
        // wash on hover, the base-content ring on focus.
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
                insetInlineEnd: 'calc(var(--size-field) * 4 + 1em + var(--space-xs))',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 var(--space-xs)',
                border: 'none',
                background: 'transparent',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
                font: 'inherit',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-none)',
                borderRadius: 'var(--radius-field)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'var(--color-base-200)', color: 'var(--color-base-content)' },
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: { ...floatingPanel, padding: 'var(--space-md)', minWidth: '13rem' },
            states: { open: {}, closed: {} },
        }),
        // The optgroup equivalent (#325) — the menu's group grammar.
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-md) var(--space-lg) var(--space-xs)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-bold)',
                opacity: '0.6',
            },
        },
        // A windowed group's heading (#127): the same overline as the label,
        // as a row of the flat window instead of inside a `group`.
        'group-heading': {
            base: {
                padding: 'var(--space-md) var(--space-lg) var(--space-xs)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-bold)',
                opacity: '0.6',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-md)',
                padding: 'var(--space-md) var(--space-lg)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                borderRadius: 'var(--radius-field)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                selected: { color: 'var(--select-accent)', fontWeight: 'var(--weight-bold)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
        },
        'item-indicator': {
            base: { fontSize: 'var(--text-xs)', color: 'var(--select-accent)' },
            states: { selected: {} },
        },
        // The menu's rule between runs of options (#280).
        separator: {
            base: {
                height: 'var(--border)',
                margin: 'var(--space-sm) var(--space-md)',
                background: 'var(--color-base-300)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--select-accent': `var(--color-${c})`,
        } } }])),
        // The trigger is a daisy btn, so it sizes the btn way: a fixed
        // height off the shared field ramp plus paddingInline.
        size: {
            xs: { trigger: { base: { height: fieldHeight('xs'), paddingInline: 'calc(var(--size-field) * 2)', fontSize: 'var(--text-xs)' } } },
            sm: { trigger: { base: { height: fieldHeight('sm'), paddingInline: 'calc(var(--size-field) * 3)', fontSize: 'var(--text-sm)' } } },
            md: { trigger: { base: { height: fieldHeight('md'), paddingInline: 'calc(var(--size-field) * 4)', fontSize: 'var(--text-sm)' } } },
            lg: { trigger: { base: { height: fieldHeight('lg'), paddingInline: 'calc(var(--size-field) * 5)', fontSize: 'var(--text-md)' } } },
            xl: { trigger: { base: { height: fieldHeight('xl'), paddingInline: 'calc(var(--size-field) * 6)', fontSize: 'var(--text-lg)' } } },
        },
    },
    // Base equals the default (`tokens:` accent, `fieldControl`'s md height),
    // so the twins restate it; declared for the manifest (signalxjs/lynx#1070).
    defaultVariants: { color: 'primary', size: 'md' },
    // The btn paddings, restated physically — see `lynxBtnPad` (#1084).
    // The trigger ramp restates `md` too (unlike `btnSizes`), so its lynx
    // counterpart does as well.
    targets: {
        web: { parts: { popup: { base: anchoredListbox } } },
        lynx: {
            parts: {
                // daisy's `.select` is `width: clamp(3rem, 20rem, 100%)`: 20rem,
                // never wider than its container. lynx has no `clamp()`, so the
                // same bounds are spelled out — and the base's 13rem floor
                // comes down to daisy's 3rem, or the trigger overflowed any
                // cell narrower than 208px (signalxjs/lynx#1146).
                //
                // The bounds sit on the ROOT, the box daisy's `.select` is,
                // and the trigger fills it. The web root is `inline-flex`, so
                // it shrink-wraps the trigger; lynx rewrites that to `flex`,
                // and a root stretched by its parent while the trigger stayed
                // capped left the clear-trigger — positioned against the root
                // — floating past the trigger's end (signalxjs/lynx#1166).
                root: { base: { width: '20rem', maxWidth: '100%', minWidth: '3rem' } },
                trigger: {
                    base: { ...lynxBtnPad(4), width: '100%', maxWidth: '100%', minWidth: '3rem' },
                    // The web's `:hover` border is dropped on a touch
                    // platform; a press gets a wash instead — a background,
                    // so it never fights the open/invalid border inks.
                    states: { pressed: { background: 'var(--color-base-200)' }, ...lynxFocus() },
                },
                // The popup renders in the overlay outlet, outside the root,
                // so it cannot inherit the root's `--select-accent`, and an
                // unresolved `var()` on lynx has no fallback: the selected
                // item and its tick fell back to base-content
                // (signalxjs/lynx#1168). The popup restates the accent; its
                // colour-axis twins are in `variants.color` below.
                popup: { base: { '--select-accent': 'var(--color-primary)' } },
                // A touch list has no highlight: the pressed item takes the
                // highlighted item's wash.
                item: { states: { pressed: { background: 'var(--color-base-200)' } } },
                // The × and the ▾ get a spacing contract (signalxjs/lynx#1184).
                // The web offsets the clear-trigger by "the md padding + 1em",
                // and the 1em is the clear-trigger's own text-sm: at lg/xl the
                // trigger's padding and chevron both grow, so the × slid onto
                // the ▾. Here the chevron is a 1em box (right-aligned, so an
                // unclearable select looks as before) and the clear-trigger a
                // 1.5rem square (WCAG 2.5.8's target) placed per size beside
                // it — see `lynxSelectClear`. The web's `min()` height and
                // `margin-block: auto` centring are dropped on lynx, which
                // left the box stretched to the field's full height: its
                // focus ring was a tall pill. The ring is inset, so it hugs
                // the chip and can never reach the chevron, and no gap shadow
                // paints past the chip's rounded corners.
                indicator: {
                    base: { width: '1em', textAlign: 'right' },
                    // The web's room for the chip (`margin-inline-start`) is a
                    // logical spelling Android never resolves, and it is
                    // sized off the web's own offset. Here the chip is a
                    // 1.5rem square one `--space-xs` short of the chevron
                    // at every size, so the room is exactly that — and the
                    // trigger's `gap` stays between the value and the chip.
                    // Before the `clearable` flag the web reached this with
                    // `:has()`, which lynx cannot express: at lg/xl the value
                    // ran under the chip and its focus ring
                    // (signalxjs/lynx#1191).
                    states: { clearable: { marginLeft: 'calc(1.5rem + var(--space-xs))' } },
                },
                // The value gives way to the chip instead of running under
                // it: one line, clipped with an ellipsis — the web's
                // `nowrap` button text, with a flex item's `min-width: auto`
                // lifted so it can shrink below its content at all.
                value: { base: { flexShrink: '1', minWidth: '0', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' } },
                'clear-trigger': {
                    base: { ...lynxSelectClear('md'), width: '1.5rem', height: '1.5rem', minWidth: '1.5rem', boxSizing: 'border-box' },
                    states: lynxFocus({ inset: true }),
                },
            },
            variants: {
                // The popup's accent follows the root's colour axis — the
                // popup carries the axis class itself (lynx stamps every part).
                color: Object.fromEntries(ROLES.map((c) => [c, { popup: { base: {
                    '--select-accent': `var(--color-${c})`,
                } } }])),
                size: Object.fromEntries((Object.keys(SELECT_LYNX_STEPS) as (keyof typeof SELECT_LYNX_STEPS)[]).map((step) => [step, {
                    trigger: { base: lynxBtnPad(SELECT_LYNX_STEPS[step][0]) },
                    'clear-trigger': { base: lynxSelectClear(step) },
                }])),
            },
        },
    },
};

/**
 * daisy's BUTTON ramp — `.btn`'s fixed height per size step, in `--size-field`
 * units, exactly as daisyUI 5 ships it (`components/button.css`: `.btn-xs`
 * `--size: calc(var(--size-field, .25rem) * 6)` through `.btn-xl` `* 14`,
 * `.btn`/`.btn-md` `* 10` — 1.5 / 2 / 2.5 / 3 / 3.5rem at the default
 * `--size-field: 0.25rem`).
 *
 * Its own table, not `FIELD_STEPS`: this repo's field ramp sits one step
 * higher than daisy's (md = 12 units, 3rem), and restating the button off it
 * would bake that offset into a second component. The button states daisy's
 * own numbers; #376 is exactly what happened while it had no height at all —
 * padding alone rendered md at ~30px against daisy's 40px.
 */
const BTN_STEPS = { xs: 6, sm: 8, md: 10, lg: 12, xl: 14 } as const;
const btnHeight = (step: keyof typeof BTN_STEPS): string =>
    `calc(var(--size-field) * ${BTN_STEPS[step]})`;

/**
 * The btn padding ramp — `[size, block space, inline space]` per step. One
 * table for the web's `padding` shorthand and the lynx section's longhands,
 * so the two spellings cannot drift apart.
 */
const BTN_PAD = [
    ['xs', '2xs', 'xs'],
    ['sm', 'xs', 'sm'],
    ['md', 'sm', 'lg'],
    ['lg', 'md', 'xl'],
    ['xl', 'lg', '2xl'],
] as const satisfies readonly (readonly [keyof typeof BTN_STEPS, string, string])[];
const btnPadding = (step: keyof typeof BTN_STEPS): string => {
    const [, block, inline] = BTN_PAD.find(([size]) => size === step)!;
    return `var(--space-${block}) var(--space-${inline})`;
};

/**
 * daisy 5's disabled btn, for the lynx target (signalxjs/lynx#1143). The web
 * fades the whole button (`opacity: var(--disabled-opacity)`, 0.3 on the
 * dark themes), which on device left a solid button's label barely legible.
 * daisy's own `.btn:disabled` paints instead: a base-content wash (not on
 * ghost/link), a transparent border, no shadow, and a muted base-content
 * label. daisy mutes that label to 20%; this keeps it at 50%, still plainly
 * inert but readable on a phone at arm's length.
 */
const lynxBtnDisabled: CssProps = {
    opacity: '1',
    background: 'color-mix(in oklab, var(--color-base-content) 10%, transparent)',
    color: 'color-mix(in oklab, var(--color-base-content) 50%, transparent)',
    borderColor: 'transparent',
    boxShadow: 'none',
};

export const button: RecipeInput = {
    component: 'button',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--btn-accent': 'The fill of the solid variant.',
            '--btn-on-accent': 'The ink on --btn-accent.',
            '--btn-soft': 'The soft fill (soft variant, unfilled hover).',
            '--btn-ink': 'The ink of the unfilled variants.',
        },
    },
    // The two axes meet here instead of multiplying. `color` sets the accent
    // pair; `variant` decides how the accent is used. 8 + 4 + 5 rules rather
    // than 8 × 4.
    tokens: {
        '--btn-accent': 'var(--color-primary)',
        '--btn-on-accent': 'var(--color-primary-content)',
        '--btn-soft': 'var(--color-primary-soft)',
        '--btn-ink': roleInk('primary'),
    },
    parts: {
        // The loading spinner (#50): a real part zero renders before the
        // label while `loading`, drawn as a ring in `currentColor` with one
        // transparent quadrant — it takes whatever ink the variant chose.
        // A literal duration and an explicit reduced-motion `none`: the kit
        // collapses `--duration-*` under reduced motion, and an infinite
        // loop at ~0s strobes rather than stops.
        // daisy marks a loading button with a `loading loading-spinner` span;
        // this is that span, zero's own now (it was a `loading` modifier's
        // `::before` until #50 made loading a Button state).
        spinner: {
            base: {
                boxSizing: 'border-box',
                inlineSize: '1em',
                blockSize: '1em',
                flex: 'none',
                borderRadius: '9999px',
                border: 'calc(var(--border) * 2) solid currentColor',
                borderBlockStartColor: 'transparent',
                animation: 'zero-daisyui-btn-spin 0.7s linear infinite',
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
                gap: '0.5em',
                border: 'var(--border) solid transparent',
                borderRadius: 'var(--radius-field)',
                boxShadow: 'var(--shadow-xs)',
                fontFamily: 'inherit',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard), '
                    + 'border-color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                // Work in flight (`loading`, #50): still focusable, still legible —
                // the label is what the reader is waiting on — so no fade here.
                loading: { cursor: 'progress' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                // The ring is drawn on the page, offset clear of the button —
                // ink, not fill, and the same 3:1 floor. On `--btn-accent` it
                // was the same 1.22:1 `neutral` the label was.
                'focus-visible': {
                    outline: '2px solid var(--btn-ink)',
                    outlineOffset: '2px',
                },
            },
            selectors: {
                // Pressed: the runtime's press feedback, not `:active` — same
                // sink, but with keyboard parity and drag-off semantics the
                // pseudo-class can't guarantee across browsers. The :not
                // keeps specificity EQUAL to the hover rule — pressed then
                // wins by source order, as :active did — and covers a press
                // that goes disabled mid-gesture.
                '&[data-pressed]:not([data-disabled])': { transform: 'translateY(1px)', boxShadow: 'none' },
            },
        },
    },
    variants: {
        // One rule per role rather than per role × fill: the fill
        // variants below read these two tokens, so adding a colour
        // costs one rule instead of four.
        color: Object.fromEntries(
            ROLES.map((c) => [
                c,
                {
                    root: {
                        base: {
                            '--btn-accent': `var(--color-${c})`,
                            '--btn-on-accent': `var(--color-${c}-content)`,
                            '--btn-soft': `var(--color-${c}-soft)`,
                            '--btn-ink': roleInk(c),
                        },
                    },
                },
            ]),
        ),
        variant: {
            solid: {
                root: {
                    base: { background: 'var(--btn-accent)', color: 'var(--btn-on-accent)' },
                    states: { hover: { filter: 'brightness(0.92)' } },
                },
            },
            // The three fills that paint no `-content` pair read `--btn-ink`,
            // never `--btn-accent`: on a transparent or `-soft` surface the raw
            // role has no contrast guarantee (#210). `solid` above keeps the
            // raw accent, because there it is the fill and `--btn-on-accent`
            // is the pair that answers for it.
            outline: {
                root: {
                    base: {
                        background: 'transparent',
                        color: 'var(--btn-ink)',
                        // The border is the whole variant: a 1.22:1 hairline is
                        // an invisible box, so it takes the ink too.
                        borderColor: 'var(--btn-ink)',
                    },
                    states: { hover: { background: 'var(--btn-soft)' } },
                },
            },
            soft: {
                root: {
                    base: { background: 'var(--btn-soft)', color: 'var(--btn-ink)' },
                    states: { hover: { filter: 'brightness(0.95)' } },
                },
            },
            ghost: {
                root: {
                    base: { background: 'transparent', color: 'var(--btn-ink)' },
                    states: { hover: { background: 'var(--btn-soft)' } },
                },
            },
            // daisy 5's `btn-dash` (#332): `outline` with the border drawn
            // dashed — same ink, same hover tint, so it inherits outline's
            // measured contrast margins unchanged.
            dash: {
                root: {
                    base: {
                        background: 'transparent',
                        color: 'var(--btn-ink)',
                        borderColor: 'var(--btn-ink)',
                        borderStyle: 'dashed',
                    },
                    states: { hover: { background: 'var(--btn-soft)' } },
                },
            },
            // daisy 5's `btn-link` (#332): the button box kept (metrics,
            // focus ring, press feedback), painted as a link — role ink,
            // underlined, no fill, no lift. The underline thickens on hover
            // rather than the ink dimming: a brightness dip on bare ink would
            // eat the ~3.1:1 margin `roleInk` clears on its worst themes.
            link: {
                root: {
                    base: {
                        background: 'transparent',
                        color: 'var(--btn-ink)',
                        textDecoration: 'underline',
                        textUnderlineOffset: '2px',
                        boxShadow: 'none',
                    },
                    states: { hover: { textDecorationThickness: '2px' } },
                },
            },
        },
        // daisy sizes a btn by fixed height (`--size`), not by padding: each
        // step states its `BTN_STEPS` height and keeps the padding/font ramps
        // for inline air; the root's flex centering absorbs the block axis.
        // The `<button>` element is UA `border-box`, so the stated height is
        // the rendered height, border included — as in daisy.
        size: {
            xs: { root: { base: { height: btnHeight('xs'), padding: btnPadding('xs'), fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { height: btnHeight('sm'), padding: btnPadding('sm'), fontSize: 'var(--text-sm)' } } },
            md: { root: { base: { height: btnHeight('md'), padding: btnPadding('md'), fontSize: 'var(--text-md)' } } },
            lg: { root: { base: { height: btnHeight('lg'), padding: btnPadding('lg'), fontSize: 'var(--text-lg)' } } },
            xl: { root: { base: { height: btnHeight('xl'), padding: btnPadding('xl'), fontSize: 'var(--text-xl)' } } },
        },
    },
    /**
     * daisy's button modifiers (#332), each a documented daisy 5 `btn-*`
     * class and a boolean prop on the old `@sigx/daisyui` Button. Emitted
     * after the variant rules at equal specificity, so a modifier wins the
     * declarations it restates — which is what `btn-square`'s zeroed inline
     * padding relies on.
     */
    modifiers: {
        // `btn-wide`: full width, capped at daisy's 16rem (w-full max-w-64).
        wide: { root: { base: { inlineSize: '100%', maxInlineSize: '16rem' } } },
        // `btn-block`: the full-width form action.
        block: { root: { base: { inlineSize: '100%' } } },
        // `btn-square` / `btn-circle`: a 1:1 icon chip. The inline padding
        // goes to zero and `aspect-ratio` squares the box off the height the
        // size axis already sets — so both track the ramp with no per-size
        // metrics of their own.
        square: { root: { base: { paddingInline: '0', aspectRatio: '1' } } },
        circle: { root: { base: { paddingInline: '0', aspectRatio: '1', borderRadius: '9999px' } } },
        // `btn-active`: "looks active" — the pressed rendering, held. Same
        // sink and shadow-drop as the runtime's press feedback plus the
        // solid hover's brightness dip, so a toggled-on button reads as the
        // press it represents.
        active: {
            root: { base: { transform: 'translateY(1px)', boxShadow: 'none', filter: 'brightness(0.92)' } },
        },
    },
    defaultVariants: { color: 'primary', variant: 'solid', size: 'md' },
    keyframes: { 'zero-daisyui-btn-spin': 'to { transform: rotate(360deg) }' },
    targets: {
        lynx: {
            parts: {
                // The ring, restated: `currentColor` never resolves on lynx
                // (signalxjs/lynx#1079) and the logical sizes/edge are
                // unproven there, so the lynx ring is physical longhands in
                // the variant's own ink (the variants below pick it). Every
                // var-bearing edge is a longhand (`lynxSides`): a var-bearing
                // `border` expanded after the transparent top and closed the
                // ring (signalxjs/lynx#1161). The shorthand stays, static, so
                // the shared `currentColor` spelling never ships.
                spinner: {
                    base: {
                        width: '1em',
                        height: '1em',
                        border: '0 solid transparent',
                        ...lynxSides('border{}Width', 'calc(var(--border) * 2)'),
                        ...lynxSides('border{}Color', 'var(--btn-ink)', ['Right', 'Bottom', 'Left']),
                        borderTopColor: 'transparent',
                    },
                },
                root: {
                    // daisy's content-sized, never-squeezed btn (#1165), and
                    // the hairline as longhands: a var-bearing `border`
                    // shorthand would expand over the variants' and the
                    // disabled state's edge colours (see `lynxSides`).
                    base: {
                        ...lynxBtnFit,
                        border: '0 solid transparent',
                        ...lynxSides('border{}Width', 'var(--border)'),
                    },
                    // The ring in the variant's own ink (signalxjs/lynx#1163).
                    states: { disabled: lynxBtnDisabled, 'focus-visible': lynxFocusRing('var(--btn-ink)') },
                },
            },
            variants: {
                // The baked disabled paint above outranks every variant's fill
                // (the theme host adds a class), but its plain declarations
                // do not: outline/dash restate the border, ghost/link drop
                // the wash (as in daisy). outline/dash draw their ink edge as
                // longhands, so that transparent restatement wins by
                // specificity instead of losing to a var-bearing
                // `border-color` (signalxjs/lynx#1162); the shared shorthand
                // is neutralised to a static value.
                variant: {
                    solid: { spinner: { base: lynxSides('border{}Color', 'var(--btn-on-accent)', ['Right', 'Bottom', 'Left']) } },
                    outline: {
                        root: {
                            base: { borderColor: 'transparent', ...lynxSides('border{}Color', 'var(--btn-ink)') },
                            states: { disabled: { borderColor: 'transparent' } },
                        },
                    },
                    dash: {
                        root: {
                            base: { borderColor: 'transparent', ...lynxSides('border{}Color', 'var(--btn-ink)') },
                            states: { disabled: { borderColor: 'transparent' } },
                        },
                    },
                    ghost: { root: { states: { disabled: { background: 'transparent' } } } },
                    // `link` zeroes the box-shadow in a variant rule that
                    // lands after the ring, so it restates the ring.
                    link: { root: { states: { disabled: { background: 'transparent' }, 'focus-visible': lynxFocusRing('var(--btn-ink)') } } },
                },
                // The size ramp's paddings as longhands, so square/circle's
                // zeroed sides below win by the cascade rather than by the
                // order lynx happens to expand a var-bearing `padding` in.
                size: Object.fromEntries(BTN_PAD.map(([size, block, inline]) => [size, {
                    root: {
                        base: {
                            padding: '0',
                            ...lynxSides('padding{}', `var(--space-${block})`, ['Top', 'Bottom']),
                            ...lynxSides('padding{}', `var(--space-${inline})`, ['Right', 'Left']),
                        },
                    },
                }])),
            },
            // The icon chips' zeroed inline padding, restated physically: logical
            // spellings resolve on iOS but not on Android (measured,
            // signalxjs/lynx#1084), so the emitter refuses them. `width: auto`
            // undoes the root's `max-content`, which would otherwise switch
            // off the `aspect-ratio` that squares the chip. `wide`/`block`
            // restate their width physically: `inline-size` and
            // `max-inline-size` are not lynx properties at all.
            modifiers: {
                wide: { root: { base: { width: '100%', maxWidth: '16rem' } } },
                block: { root: { base: { width: '100%' } } },
                square: { root: { base: { width: 'auto', paddingLeft: '0', paddingRight: '0' } } },
                circle: { root: { base: { width: 'auto', paddingLeft: '0', paddingRight: '0' } } },
                // `active` zeroes the box-shadow too (the held press look).
                active: { root: { states: { 'focus-visible': lynxFocusRing('var(--btn-ink)') } } },
            },
        },
    },
};

export const avatar: RecipeInput = {
    component: 'avatar',
    tokens: {
        '--avatar-size': 'calc(var(--size-selector) * 10)',
        '--avatar-text': 'var(--text-sm)',
        '--avatar-ring': 'var(--color-primary)',
    },
    parts: {
        root: {
            base: {
                position: 'relative',
                display: 'inline-grid',
                width: 'var(--avatar-size)',
                height: 'var(--avatar-size)',
                borderRadius: '9999px',
                overflow: 'hidden',
                verticalAlign: 'middle',
                background: 'var(--color-base-200)',
                // daisy's avatar ring, in role color.
                boxShadow: '0 0 0 2px var(--color-base-100), 0 0 0 4px var(--avatar-ring)',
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
                background: 'var(--color-neutral)',
                color: 'var(--color-neutral-content)',
                fontSize: 'var(--avatar-text)',
                fontWeight: 'var(--weight-semibold)',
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
        // `overflow: hidden` clips the image and the fallback alike. `rounded` is daisy's selector radius; the default is the circle.
        shape: {
            circle: { root: { base: { borderRadius: '9999px' } } },
            square: { root: { base: { borderRadius: '0' } } },
            rounded: { root: { base: { borderRadius: 'var(--radius-selector)' } } },
        },
        // daisy colours the RING, not the fallback — that is what its avatar
        // does, and the fallback stays neutral so initials read the same
        // whichever role is chosen.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--avatar-ring': `var(--color-${c})`,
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
    // signalxjs/lynx#1237 — the lynx layout for what the web gets from grid.
    targets: {
        lynx: {
            parts: {
                // No grid on lynx (signalxjs/lynx#1075): the web stacks the
                // image and the fallback in one grid cell. Here the root is a
                // flex box that does not shrink in a row, and both faces are
                // laid over it absolutely — the fallback, later in the tree,
                // paints over a pending image exactly as the grid's second
                // item does. lynx-zero renders neither face while its state
                // hides it (`hiddenIn`), so the web's `&:not([hidden])`
                // display rule has nothing to replace.
                root: {
                    base: {
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: '0',
                    },
                },
                // Each face also rounds itself to the root's shape (below),
                // rather than trusting the root's clip to round an image on
                // both engines.
                image: {
                    base: { position: 'absolute', top: '0', left: '0', borderRadius: '9999px' },
                },
                fallback: {
                    base: {
                        position: 'absolute',
                        top: '0',
                        left: '0',
                        borderRadius: '9999px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        textAlign: 'center',
                    },
                },
            },
            variants: {
                shape: Object.fromEntries(([
                    ['circle', '9999px'], ['square', '0'], ['rounded', 'var(--radius-selector)'],
                ] as const).map(([shape, radius]) => [shape, {
                    image: { base: { borderRadius: radius } },
                    fallback: { base: { borderRadius: radius } },
                }])),
            },
            // Every avatar after the first in an AvatarGroup overlaps its
            // neighbour by a quarter of its own box — the web's
            // `avatar-group` compose, `&:not(:first-child)`. Lynx has neither
            // the nested-scope compose nor `:first-child`, so lynx-zero stamps
            // those avatars `stacked` itself (`zx-m-stacked`, in mount order).
            // A lynx-zero rendering detail, not a modifier an author sets, so
            // it is styled from raw lynx css, one rule per avatar size.
            css: `
.zx-avatar__root.zx-m-stacked {
    margin-left: calc(var(--size-selector) * -2.5);
}
.zx-avatar__root.zx-m-stacked.zx-a-size-xs {
    margin-left: calc(var(--size-selector) * -1.5);
}
.zx-avatar__root.zx-m-stacked.zx-a-size-sm {
    margin-left: calc(var(--size-selector) * -2);
}
.zx-avatar__root.zx-m-stacked.zx-a-size-lg {
    margin-left: calc(var(--size-selector) * -3);
}
.zx-avatar__root.zx-m-stacked.zx-a-size-xl {
    margin-left: calc(var(--size-selector) * -4);
}
`,
        },
    },
};

/**
 * Avatar group (#297) — daisy's `avatar-group`: the faces overlap by a
 * quarter, each already cut out by the avatar's own base-100 gap ring, and the
 * "+N" chip is daisy's `avatar-placeholder` (neutral fill, neutral-content
 * ink, a circle) wearing the same ring. The group's `size` borrows the
 * avatar's own size step (`composes`), so a group sizes its faces without a
 * prop on each, and an avatar's own `size` still wins. Colour is daisy's
 * ring colour: it rings the chip, and it is borrowed by the avatars too, so
 * one `color` on the group rings every face alike.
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
        '--avatar-group-ring': 'var(--color-primary)',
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
                display: 'inline-grid',
                placeItems: 'center',
                boxSizing: 'border-box',
                minWidth: 'var(--avatar-group-size)',
                height: 'var(--avatar-group-size)',
                paddingInline: 'var(--space-2xs)',
                marginInlineStart: 'calc(var(--avatar-group-size) * -0.25)',
                borderRadius: '9999px',
                boxShadow: '0 0 0 2px var(--color-base-100), 0 0 0 4px var(--avatar-group-ring)',
                background: 'var(--color-neutral)',
                color: 'var(--color-neutral-content)',
                fontSize: 'var(--avatar-group-text)',
                fontWeight: 'var(--weight-semibold)',
                fontVariantNumeric: 'tabular-nums',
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
    compoundVariants: [
        ...Object.keys(avatarGroupSteps).map((size) => ({
            match: { size },
            parts: {},
            composes: { avatar: { axes: { size } } },
        })),
        ...ROLES.map((color) => ({
            match: { color },
            parts: {},
            composes: { avatar: { axes: { color } } },
        })),
    ],
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--avatar-group-ring': `var(--color-${c})`,
        } } }])),
        size: {
            ...Object.fromEntries(Object.entries(avatarGroupSteps).map(([size, [box, text]]) => [size, { root: { base: {
                '--avatar-group-size': box, '--avatar-group-text': text,
            } } }])),
            // `md` is the un-attributed render — the defaults in `tokens:`.
            md: {},
        },
    },
    // signalxjs/lynx#1237. The avatars inside take the group's size and
    // colour from lynx-zero (the `composes` above has no class form on this
    // target), and their overlap is the avatar recipe's `stacked` rule.
    targets: {
        lynx: {
            parts: {
                // A row that sizes to its faces (a lynx view stretches to its
                // column otherwise).
                root: { base: { display: 'flex', flexDirection: 'row', width: 'max-content' } },
                // `inline-grid` centring as flex, and the logical inline
                // padding and overlap as physical spellings — logical
                // margins and paddings resolve on iOS but not on Android
                // (signalxjs/lynx#1084); lynx has no RTL flow, so start IS left.
                overflow: {
                    base: {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: '0',
                        paddingLeft: 'var(--space-2xs)',
                        paddingRight: 'var(--space-2xs)',
                        marginLeft: 'calc(var(--avatar-group-size) * -0.25)',
                    },
                },
            },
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
 * daisy's success and error are FILLS — light enough in `light` and `nord`
 * that a bare mark in them reads under 2:1 on the toast's base-200. Deepened
 * toward base-content (which flips with the theme), the hue survives and the
 * mark clears the 3:1 non-text floor in every theme.
 */
const TOAST_SUCCESS_INK = 'color-mix(in oklab, var(--color-success) 55%, var(--color-base-content))';
const TOAST_ERROR_INK = 'color-mix(in oklab, var(--color-error) 55%, var(--color-base-content))';

/**
 * Toast presence is runtime-managed (see the SKILL's Toast section): plain
 * two-state transitions only — no `@starting-style`, no `allow-discrete`.
 */
export const toast: RecipeInput = {
    component: 'toast',
    tokens: {
        '--toast-bg': 'var(--color-base-200)',
        '--toast-ink': 'var(--color-base-content)',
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
        // daisy's alert, floating: soft role fill, generous radius.
        root: {
            base: {
                pointerEvents: 'auto',
                display: 'grid',
                gridTemplateColumns: '1fr auto auto',
                alignItems: 'center',
                columnGap: 'var(--space-md)',
                padding: 'var(--space-md) var(--space-lg)',
                background: 'var(--toast-bg)',
                color: 'var(--toast-ink)',
                borderRadius: 'var(--radius-box)',
                boxShadow: 'var(--shadow-lg)',
                fontSize: 'var(--text-sm)',
                opacity: '0',
                transform: 'translateY(var(--toast-from))',
                transition: 'opacity var(--duration-normal) var(--ease-standard), '
                    + 'transform var(--duration-normal) var(--ease-standard)',
            },
            selectors: {
                '&[data-placement^="top"]': { '--toast-from': '-8px' },
                '&:has(> [data-scope="toast"][data-part="indicator"])': { gridTemplateColumns: 'auto 1fr auto auto' },
            },
            states: {
                open: { opacity: '1', transform: 'none' },
                closed: {},
                // Styled in `targets.web` — the swipe is web-only (#293).
                swiping: {},
            },
            at: {
                'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: 'none' } } },
            },
        },
        // daisy's `loading-spinner` ring in the alert's own ink, then the
        // success tick or the error cross — the promise toast's status.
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
                    border: 'calc(var(--border) * 2) solid color-mix(in oklab, var(--toast-ink) 25%, transparent)',
                    borderBlockStartColor: 'var(--toast-ink)',
                    animation: 'zero-daisyui-toast-spin 0.75s linear infinite',
                },
                complete: { background: TOAST_SUCCESS_INK, clipPath: TOAST_CHECK },
                error: { background: TOAST_ERROR_INK, clipPath: TOAST_CROSS },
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
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklab, var(--toast-ink) 75%, transparent)',
            },
            selectors: { [TOAST_MARKED]: { gridColumn: '2' } },
        },
        action: {
            base: {
                gridColumn: '2',
                gridRow: '1',
                appearance: 'none',
                border: 'var(--border) solid color-mix(in oklab, var(--toast-ink) 25%, transparent)',
                background: 'transparent',
                color: 'var(--toast-ink)',
                borderRadius: '9999px',
                padding: 'var(--space-2xs) var(--space-md)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'color-mix(in oklab, var(--toast-ink) 10%, transparent)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { [TOAST_MARKED]: { gridColumn: '3' } },
        },
        close: {
            base: {
                gridColumn: '3',
                gridRow: '1',
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'var(--toast-ink)',
                borderRadius: '9999px',
                padding: 'var(--space-2xs) var(--space-xs)',
                fontSize: 'var(--text-xs)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'color-mix(in oklab, var(--toast-ink) 10%, transparent)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
            selectors: { [TOAST_MARKED]: { gridColumn: '4' } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((role) => [
            role,
            {
                root: {
                    base: {
                        '--toast-bg': `var(--color-${role}-soft)`,
                        '--toast-ink': `var(--color-${role})`,
                    },
                },
            },
        ])),
        // Size moves the alert's box — padding and type — never its role
        // tint. The description meta-text steps only at the wide end.
        size: {
            xs: { root: { base: { padding: 'var(--space-xs) var(--space-md)', fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { padding: 'var(--space-sm) var(--space-md)', fontSize: 'var(--text-sm)' } } },
            // `md` is the un-attributed render — the base already IS the
            // middle step.
            md: {},
            lg: {
                root: { base: { padding: 'var(--space-lg) var(--space-xl)', fontSize: 'var(--text-md)' } },
                description: { base: { fontSize: 'var(--text-sm)' } },
            },
            xl: {
                root: { base: { padding: 'var(--space-xl) var(--space-2xl)', fontSize: 'var(--text-lg)' } },
                description: { base: { fontSize: 'var(--text-md)' } },
            },
        },
    },
    // Size only: `md: {}` emits nothing, so no CSS changes — manifest fact for
    // signalxjs/lynx#1070. No `color` default: the un-attributed toast is a
    // neutral base-200 surface, outside the color vocabulary.
    defaultVariants: { size: 'md' },
    keyframes: { 'zero-daisyui-toast-spin': 'to { transform: rotate(360deg); }' },
    targets: {
        // The swipe (#293) — web only, since the runtime's `--swipe-*` offset
        // is: composed ahead of the enter/exit offset, and no pan or pinch
        // starts on a toast, so a touch drag is the swipe's.
        web: {
            parts: {
                root: {
                    base: { transform: `${SWIPE} translateY(var(--toast-from))`, touchAction: 'none' },
                    states: { open: { transform: SWIPE } },
                    selectors: {
                        // Mid-swipe the toast tracks the pointer, not a transition.
                        '&[data-swiping]': { transition: 'none', userSelect: 'none' },
                    },
                    at: { 'reduced-motion': { states: { open: { transform: SWIPE } } } },
                },
            },
        },
        lynx: {
            parts: {
                // The viewport is a full-width strip on lynx (the runtime pins
                // it to the outlet's top or bottom edge). What the web gets
                // from `:popover-open` and `min(24rem, 100vw)` is restated:
                // flex (a lynx view defaults to linear layout, which ignores
                // flex-direction and gap), and the cards aligned to the
                // placement's edge. The centred pair's `left: 50%` +
                // `translateX(-50%)` pull-back is for a shrink-wrapped popover;
                // on the strip it shifted everything half a width left, so it
                // is cancelled. The corner anchors are physical: logical
                // insets resolve on iOS but not on Android (measured,
                // signalxjs/lynx#1084), and lynx has no RTL flow, so `start`
                // IS left and `end` IS right.
                viewport: {
                    base: { display: 'flex', width: 'auto' },
                    selectors: {
                        '&[data-placement="top-start"]': { left: '0', alignItems: 'flex-start' },
                        '&[data-placement="top"]': { left: '0', right: '0', transform: 'none', alignItems: 'center' },
                        '&[data-placement="top-end"]': { right: '0', alignItems: 'flex-end' },
                        '&[data-placement="bottom-start"]': { left: '0', alignItems: 'flex-start' },
                        '&[data-placement="bottom"]': { left: '0', right: '0', transform: 'none', alignItems: 'center' },
                        '&[data-placement="bottom-end"]': { right: '0', alignItems: 'flex-end' },
                    },
                },
                // No grid on lynx (signalxjs/lynx#1075): the card is a flex
                // column (title, description, then the action), with the
                // close button pinned to the top-right corner and the title
                // kept clear of it. The web's 24rem viewport cap becomes the
                // card's own cap. The `^="top"` entry offset has no class
                // form, so each top placement restates it.
                root: {
                    base: {
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        position: 'relative',
                        boxSizing: 'border-box',
                        width: '100%',
                        maxWidth: '24rem',
                    },
                    selectors: {
                        '&[data-placement="top-start"]': { '--toast-from': '-8px' },
                        '&[data-placement="top"]': { '--toast-from': '-8px' },
                        '&[data-placement="top-end"]': { '--toast-from': '-8px' },
                    },
                },
                title: { base: { paddingRight: '1.75em' } },
                // The 75% ink mix over a recipe-local property cannot bake;
                // the same ink at 75% opacity reads the same on the soft fill.
                description: { base: { color: 'var(--toast-ink)', opacity: '0.75' } },
                // The 25% ink border cannot bake either: it takes the full ink.
                // Their rings' gap is the card's own fill.
                action: {
                    base: {
                        marginTop: 'var(--space-xs)',
                        border: 'var(--border) solid var(--toast-ink)',
                    },
                    states: lynxFocus({ gap: 'var(--toast-bg)' }),
                },
                close: {
                    base: { position: 'absolute', top: 'var(--space-xs)', right: 'var(--space-xs)' },
                    states: lynxFocus({ gap: 'var(--toast-bg)' }),
                },
                // The promise toast's mark (signalxjs/lynx#1196). No grid and
                // no `:has()`: the mark is laid over the card's leading
                // padding, at the root's own padding offsets (per size,
                // below), and lynx-zero stamps `marked` on every part of a
                // toast that shows it, so the text steps aside (the raw css
                // below) — the web's leading grid column.
                indicator: {
                    base: {
                        position: 'absolute',
                        left: 'var(--space-lg)',
                        top: 'var(--space-md)',
                        width: 'var(--toast-mark)',
                        height: 'var(--toast-mark)',
                    },
                    states: {
                        // daisy's ring in the toast's ink. The track is the
                        // ink at 25%, which cannot bake over the recipe-local
                        // `--toast-ink`: the neutral toast's track mixes the
                        // theme's base-content, and each colour's twin (the
                        // variants below) its role. Longhands, and the head as
                        // `border-top-color`: logical spellings are not lynx's
                        // (signalxjs/lynx#1084), and a var-bearing shorthand
                        // would repaint the head after the cascade (#1161).
                        loading: {
                            // The shared shorthand is dropped on lynx (its
                            // track cannot bake); a static one here keeps it
                            // that way should the shared value ever bake.
                            border: '0 solid transparent',
                            borderStyle: 'solid',
                            ...lynxSides('border{}Width', 'calc(var(--border) * 2)'),
                            ...lynxSides('border{}Color', 'color-mix(in oklab, var(--color-base-content) 25%, transparent)', ['Right', 'Bottom', 'Left']),
                            borderTopColor: 'var(--toast-ink)',
                        },
                        // The tick without clip-path, which lynx does not apply
                        // (signalxjs/lynx#1216): the checkbox's two-border
                        // check — a box 3/8 of the mark wide and 3/4 tall with
                        // its right and bottom borders drawn, turned 45° —
                        // pulled to the middle of the mark's slot by its
                        // margins. The fill the web cuts the tick from is
                        // cleared.
                        complete: {
                            background: 'transparent',
                            boxSizing: 'border-box',
                            width: 'calc(var(--toast-mark) * 0.375)',
                            height: 'calc(var(--toast-mark) * 0.75)',
                            marginLeft: 'calc(var(--toast-mark) * 0.3125)',
                            borderStyle: 'solid',
                            borderColor: TOAST_SUCCESS_INK,
                            borderTopWidth: '0',
                            borderLeftWidth: '0',
                            borderRightWidth: 'calc(var(--border) * 2)',
                            borderBottomWidth: 'calc(var(--border) * 2)',
                            transform: 'rotate(45deg)',
                        },
                        // The cross without clip-path: its two diagonal bars
                        // as hard-stop gradients over a clear fill.
                        error: {
                            background: `linear-gradient(45deg, transparent 41%, ${TOAST_ERROR_INK} 41%, ${TOAST_ERROR_INK} 59%, transparent 59%), `
                                + `linear-gradient(-45deg, transparent 41%, ${TOAST_ERROR_INK} 41%, ${TOAST_ERROR_INK} 59%, transparent 59%)`,
                        },
                    },
                },
            },
            variants: {
                // Each colour's ring track: its role at 25% (the web's mix
                // over `--toast-ink`, which is that role).
                color: Object.fromEntries(ROLES.map((role) => [role, {
                    indicator: {
                        states: {
                            loading: lynxSides('border{}Color', `color-mix(in oklab, var(--color-${role}) 25%, transparent)`, ['Right', 'Bottom', 'Left']),
                        },
                    },
                }])),
                // The mark sits at the root's padding offsets for its size.
                size: {
                    xs: { indicator: { base: { left: 'var(--space-md)', top: 'var(--space-xs)' } } },
                    sm: { indicator: { base: { left: 'var(--space-md)', top: 'var(--space-sm)' } } },
                    lg: { indicator: { base: { left: 'var(--space-xl)', top: 'var(--space-lg)' } } },
                    xl: { indicator: { base: { left: 'var(--space-2xl)', top: 'var(--space-xl)' } } },
                },
            },
            // The text of a marked toast steps past the mark and the web's
            // column gap. `marked` is a lynx-zero rendering detail (the
            // spelling of `:has(> indicator)`), not a modifier an author sets,
            // so it is styled from raw lynx css. The reduced-motion and
            // forced-colors stops cannot follow: lynx emits no `@media`.
            css: `
.zx-toast__title.zx-m-marked,
.zx-toast__description.zx-m-marked,
.zx-toast__action.zx-m-marked {
    margin-left: calc(var(--toast-mark) + var(--space-md));
}
`,
        },
    },
    // The viewport's `open` (the stack expanded) is a fact this skin has no
    // use for: its toasts are always a plain column, so both states look the
    // same by design (#292).
    skipStates: { viewport: ['open', 'closed'] },
};

export const combobox: RecipeInput = {
    component: 'combobox',
    // Accent as text/border ink only — daisy's highlighted item is a neutral
    // base-200 wash, so no `-on-accent` content colour is consumed here.
    tokens: { '--combobox-accent': 'var(--color-primary)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column' },
        },
        // `alignItems: stretch`, not `center`: the control now has a height of
        // its own, and a 48px field whose input occupies the middle 31px is a
        // worse thing than the drift. The input and the trigger fill it, so the
        // whole field is the target — the same reason `number-input` stretches.
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                flexWrap: 'wrap',
                minWidth: '13rem',
                ...fieldControl,
                // The one field control that wraps: under `multiple` its tags
                // flow onto new rows, so the field step is a floor, not a cap —
                // a fixed height spills wrapped tags over the next field (#407).
                height: 'auto',
                minHeight: fieldHeight('md'),
                transition: 'border-color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { borderColor: 'var(--color-base-content)' },
                open: { borderColor: 'var(--combobox-accent)' },
                closed: {},
                // `invalid` is semantic: it stays error under every colour
                // variant, on purpose.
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
                font: 'inherit',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                padding: 'var(--space-sm) var(--space-lg)',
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
                // Same muting, same reason as `select/value` above: a colour
                // rather than an `opacity`, at the level nord clears the floor
                // at. A pseudo-element is out of the audit's reach, so this
                // half is fixed by argument rather than by measurement (#264).
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)' },
            },
        },
        // A chosen value under `multiple` (#39): a chip in the control, before
        // the input. Symmetric metrics only — the physical-direction lint and
        // the lynx emitter both refuse a one-sided inset.
        // daisy's badge: a base-200 pill, centred in the stretched row.
        tag: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                alignSelf: 'center',
                gap: 'var(--space-2xs)',
                margin: 'var(--space-2xs)',
                padding: 'var(--space-2xs) var(--space-sm)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                borderRadius: 'var(--radius-selector)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-medium)',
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
                borderRadius: 'var(--radius-selector)',
                padding: '0 var(--space-2xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'color-mix(in oklab, var(--color-base-content) 10%, transparent)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': {
                    background: 'color-mix(in oklab, var(--color-base-content) 18%, transparent)',
                },
            },
        },
        trigger: {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                opacity: '0.6',
                padding: '0 var(--space-lg)',
                cursor: 'pointer',
                transition: 'transform var(--duration-normal) var(--ease-standard)',
            },
            states: {
                open: { transform: 'rotate(180deg)' },
                closed: {},
                disabled: { cursor: 'not-allowed' },
            },
        },
        // Clears the value and the text (#280): the chevron's ghost, one
        // step before it — muted, full ink on hover.
        'clear-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                opacity: '0.6',
                padding: '0 var(--space-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: 'opacity var(--duration-fast) var(--ease-standard)',
            },
            states: { hover: { opacity: '1' } },
        },
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: { ...floatingPanel, padding: 'var(--space-md)', minWidth: '13rem' },
            states: { open: {}, closed: {} },
        }),
        // The optgroup equivalent (#325) — the menu's group grammar.
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-md) var(--space-lg) var(--space-xs)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-bold)',
                opacity: '0.6',
            },
        },
        // A windowed group's heading (#127): the same overline as the label,
        // as a row of the flat window instead of inside a `group`.
        'group-heading': {
            base: {
                padding: 'var(--space-md) var(--space-lg) var(--space-xs)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-bold)',
                opacity: '0.6',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-md)',
                padding: 'var(--space-md) var(--space-lg)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                borderRadius: 'var(--radius-field)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                selected: { color: 'var(--combobox-accent)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
        },
        'item-indicator': {
            base: { fontSize: 'var(--text-xs)' },
            states: { selected: {} },
        },
        empty: {
            base: {
                padding: 'var(--space-lg)',
                fontSize: 'var(--text-sm)',
                textAlign: 'center',
                opacity: '0.6',
            },
        },
        // The list still arriving (#280): the empty row's muted grammar.
        loading: {
            base: {
                padding: 'var(--space-lg)',
                fontSize: 'var(--text-sm)',
                textAlign: 'center',
                opacity: '0.6',
            },
        },
        // The menu's rule between runs of options (#280).
        separator: {
            base: {
                height: 'var(--border)',
                margin: 'var(--space-sm) var(--space-md)',
                background: 'var(--color-base-300)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--combobox-accent': `var(--color-${c})`,
        } } }])),
        // The control carries the height — the shared field ramp, the same one
        // `select`'s trigger steps on, as a floor so wrapped tags can grow it
        // — and the input carries the inset and the type. `md` restates exactly the resting values so the union stays
        // complete.
        size: {
            xs: { control: { base: { minHeight: fieldHeight('xs') } }, input: { base: { padding: 'var(--space-2xs) var(--space-md)', fontSize: 'var(--text-xs)' } } },
            sm: { control: { base: { minHeight: fieldHeight('sm') } }, input: { base: { padding: 'var(--space-xs) var(--space-md)', fontSize: 'var(--text-sm)' } } },
            md: { control: { base: { minHeight: fieldHeight('md') } }, input: { base: { padding: 'var(--space-sm) var(--space-lg)', fontSize: 'var(--text-sm)' } } },
            lg: { control: { base: { minHeight: fieldHeight('lg') } }, input: { base: { padding: 'var(--space-md) var(--space-xl)', fontSize: 'var(--text-md)' } } },
            xl: { control: { base: { minHeight: fieldHeight('xl') } }, input: { base: { padding: 'var(--space-lg) var(--space-2xl)', fontSize: 'var(--text-lg)' } } },
        },
    },
    // The visible ring lives on `control`; input and trigger delegate.
    skipStates: {
        input: ['focus-visible'],
        trigger: ['focus-visible'],
    },
    targets: {
        web: { parts: { popup: { base: anchoredListbox } } },
        // lynx-zero's combobox (signalxjs/lynx#1278): a native text field in
        // a painted `control` view, the list in the overlay outlet.
        lynx: {
            parts: {
                // select's bounds (signalxjs/lynx#1146): 20rem, never wider
                // than the container. The web's 13rem control floor
                // overflowed any cell narrower than 208px on a phone; the
                // control fills the root instead.
                root: { base: { width: '20rem', maxWidth: '100%', minWidth: '3rem' } },
                // The web `:hover` border is dropped on a touch platform. The
                // ring is the box-shadow spelling (signalxjs/lynx#1163): lynx
                // has no `outline-offset`, and its outline ignores the radius.
                control: {
                    base: { minWidth: '3rem', width: '100%' },
                    states: lynxFocus(),
                },
                // `color: inherit` never reaches a native text field, and
                // `::placeholder` does not exist: the ink is explicit, and the
                // placeholder takes lynx's `-x-placeholder-color` — the web's
                // 60% mix, baked per theme (input's spelling; its constant is
                // declared below this recipe, so the value is restated).
                input: {
                    base: {
                        color: 'var(--color-base-content)',
                        '-x-placeholder-color': 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
                        flexGrow: '1',
                        flexShrink: '1',
                    },
                },
                // The chevron and the × are `<view>`s holding a glyph: centred
                // in the stretched row (a lynx view lays its child out at the
                // top), in explicit ink. A held chevron comes up to full ink —
                // the touch answer to the web's resting 60%. The clear-trigger
                // declares no pressed flag; its feedback is the text leaving.
                trigger: {
                    base: { color: 'var(--color-base-content)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
                    states: { pressed: { opacity: '1' } },
                },
                'clear-trigger': {
                    base: { color: 'var(--color-base-content)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
                },
                // The chip's ring is the lynx one; its remove button's ring is
                // drawn inside, so it never paints over the chip's label.
                tag: { states: lynxFocus() },
                'tag-remove': {
                    base: { color: 'var(--color-base-content)' },
                    states: lynxFocus({ inset: true }),
                },
                // The popup renders in the overlay outlet, outside the root,
                // so it cannot inherit `--combobox-accent`, and an unresolved
                // `var()` on lynx has no fallback (select's
                // signalxjs/lynx#1168). The popup restates the accent; its
                // colour-axis twins are in `variants.color` below.
                popup: { base: { '--combobox-accent': 'var(--color-primary)' } },
                // A touch list has no pointer highlight: a held option takes
                // the highlighted wash.
                item: { states: { pressed: { background: 'var(--color-base-200)' } } },
            },
            variants: {
                color: Object.fromEntries(ROLES.map((c) => [c, { popup: { base: {
                    '--combobox-accent': `var(--color-${c})`,
                } } }])),
            },
        },
    },
};

// daisy "btn" that stays pressed: the off state is the neutral btn, the on
// state is the solid accent fill.
export const toggle: RecipeInput = {
    component: 'toggle',
    // Same accent machinery as button: `color` sets the pair once, the on
    // state consumes it — a role costs one rule, not one per state.
    tokens: {
        '--toggle-accent': 'var(--color-primary)',
        '--toggle-on-accent': 'var(--color-primary-content)',
        '--toggle-soft': 'var(--color-primary-soft)',
    },
    parts: {
        root: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5em',
                color: 'var(--color-base-content)',
                background: 'var(--color-base-200)',
                border: 'var(--border) solid var(--color-base-300)',
                borderRadius: 'var(--radius-field)',
                boxShadow: 'var(--shadow-xs)',
                fontFamily: 'inherit',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard), '
                    + 'color var(--duration-fast) var(--ease-standard), '
                    + 'border-color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                on: {
                    background: 'var(--toggle-accent)',
                    color: 'var(--toggle-on-accent)',
                    borderColor: 'var(--toggle-accent)',
                },
                off: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                'focus-visible': {
                    outline: '2px solid var(--toggle-accent)',
                    outlineOffset: '2px',
                },
            },
            selectors: {
                // Hover on an on toggle must not fade toward the neutral hover
                // wash — equal specificity, later in source, so on wins; the
                // filter supplies daisy's darkened-fill hover instead.
                '&[data-state="on"]:hover': {
                    background: 'var(--toggle-accent)',
                    filter: 'brightness(0.92)',
                },
                // Pressed: the runtime's press feedback, not `:active` — see
                // the button recipe for why the :not matters.
                '&[data-pressed]:not([data-disabled])': { transform: 'translateY(1px)', boxShadow: 'none' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(
            ROLES.map((c) => [
                c,
                {
                    root: {
                        base: {
                            '--toggle-accent': `var(--color-${c})`,
                            '--toggle-on-accent': `var(--color-${c}-content)`,
                            '--toggle-soft': `var(--color-${c}-soft)`,
                        },
                    },
                },
            ]),
        ),
        size: {
            xs: { root: { base: { padding: 'var(--space-2xs) var(--space-xs)', fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { padding: 'var(--space-xs) var(--space-sm)', fontSize: 'var(--text-sm)' } } },
            md: { root: { base: { padding: 'var(--space-sm) var(--space-lg)', fontSize: 'var(--text-md)' } } },
            lg: { root: { base: { padding: 'var(--space-md) var(--space-xl)', fontSize: 'var(--text-lg)' } } },
            xl: { root: { base: { padding: 'var(--space-lg) var(--space-2xl)', fontSize: 'var(--text-xl)' } } },
        },
    },
    defaultVariants: { color: 'primary', size: 'md' },
    // signalxjs/lynx#1204 — the lynx replacements for what this recipe's
    // shared sections cannot say there.
    targets: {
        lynx: {
            parts: {
                root: {
                    // daisy's content-sized, never-squeezed btn (lynx#1165):
                    // a lynx view has no inline formatting context, so the
                    // toggle stretched to its column and a squeezed label
                    // wrapped per character. The glyph + label sit in a row.
                    // The hairline as longhands: a var-bearing `border`
                    // shorthand expands after the cascade and would beat
                    // any edge a later rule restates (lynx#1161/#1162).
                    base: {
                        ...lynxBtnFit,
                        flexDirection: 'row',
                        border: '0 solid transparent',
                        ...lynxSides('border{}Width', 'var(--border)'),
                        ...lynxSides('border{}Color', 'var(--color-base-300)'),
                    },
                    states: {
                        // No hover on a touch platform: the held toggle
                        // takes the wash daisy's hover gives it. The shared
                        // pressed rule adds the btn's 1px sink.
                        pressed: { background: 'var(--color-base-300)' },
                        on: lynxSides('border{}Color', 'var(--toggle-accent)'),
                        // lynx's `outline` ignores the radius and has no
                        // offset (lynx#1163): the ring as spread shadows.
                        'focus-visible': lynxFocusRing('var(--toggle-accent)'),
                    },
                    selectors: {
                        // A held on toggle keeps its fill (the web's
                        // `[data-state=on]:hover` stays on the accent too).
                        '&[data-state="on"][data-pressed]': { background: 'var(--toggle-accent)' },
                    },
                },
            },
        },
    },
};

/** A toggle-group end item's outer corner: the frame's radius inside its hairline. */
const joinInnerRadius = 'calc(var(--radius-field) - var(--border))';
/** A zero seam width that still holds var(), so it can beat the var-bearing seam on lynx. */
const noSeam = 'calc(var(--border) * 0)';

// daisy "join" of btns: one bordered capsule, hairline seams between items,
// the on item filled with the accent.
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
                background: 'var(--color-base-200)',
                border: 'var(--border) solid var(--color-base-300)',
                borderRadius: 'var(--radius-field)',
                boxShadow: 'var(--shadow-xs)',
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
                gap: '0.5em',
                background: 'transparent',
                color: 'var(--color-base-content)',
                border: 'none',
                padding: 'var(--space-sm) var(--space-lg)',
                fontFamily: 'inherit',
                fontWeight: 'var(--weight-semibold)',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard), '
                    + 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                on: {
                    background: 'var(--toggle-group-accent)',
                    color: 'var(--toggle-group-on-accent)',
                },
                off: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                'focus-visible': {
                    // The group clips its children (joined corners), so an
                    // offset ring would be swallowed — inset it instead.
                    outline: '2px solid var(--toggle-group-accent)',
                    outlineOffset: '-2px',
                },
            },
            selectors: {
                // On beats hover by source order at equal specificity; the
                // filter supplies daisy's darkened-fill hover instead.
                '&[data-state="on"]:hover': {
                    background: 'var(--toggle-group-accent)',
                    filter: 'brightness(0.92)',
                },
                // The join seams, flipping to the block axis when vertical.
                '&[data-orientation="horizontal"] + &': {
                    borderInlineStart: 'var(--border) solid var(--color-base-300)',
                },
                '&[data-orientation="vertical"] + &': {
                    borderBlockStart: 'var(--border) solid var(--color-base-300)',
                },
            },
        },
        // The item's optional check (#437): daisy's toast tick at label
        // scale in the item's own ink, present only while on.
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
                // Forced colours revalue the fill the clip cuts, and print
                // drops backgrounds: keep the mark the item's ink.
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
            lg: { item: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-md) var(--space-xl)' } } },
            xl: { item: { base: { fontSize: 'var(--text-lg)', padding: 'var(--space-lg) var(--space-2xl)' } } },
        },
        color: Object.fromEntries(
            ROLES.map((c) => [
                c,
                {
                    item: {
                        base: {
                            '--toggle-group-accent': `var(--color-${c})`,
                            '--toggle-group-on-accent': `var(--color-${c}-content)`,
                        },
                    },
                },
            ]),
        ),
    },
    defaultVariants: { color: 'primary' },
    // signalxjs/lynx#1204 — the lynx replacements for what this recipe's
    // shared sections cannot say there.
    targets: {
        lynx: {
            parts: {
                root: {
                    // Content-sized like the web's inline-flex capsule (a
                    // lynx view stretches to its column otherwise), a row
                    // unless vertical, and the frame as longhands so the
                    // orientation rules below can drop one edge by
                    // specificity (a var-bearing `border` shorthand would
                    // expand over them, lynx#1161/#1162).
                    base: {
                        width: 'max-content',
                        flexShrink: '0',
                        flexDirection: 'row',
                        border: '0 solid transparent',
                        ...lynxSides('border{}Width', 'var(--border)'),
                        ...lynxSides('border{}Color', 'var(--color-base-300)'),
                    },
                    // The frame keeps all four edges (signalxjs/lynx#1218).
                    // It used to give up its leading edge to the first item's
                    // seam and trust its own clip to round that item's
                    // corners, but on iOS the frame's clip does not round the
                    // leading corners: the first item painted square, and its
                    // seam was lost with them. The `first`/`last` modifiers
                    // below carry the join's ends instead.
                },
                item: {
                    base: { flexShrink: '0', flexWrap: 'nowrap' },
                    states: {
                        // No hover on a touch platform: a held item takes the
                        // wash daisy's hover gives it; an on item keeps its
                        // fill (the selector below).
                        pressed: { background: 'var(--color-base-300)' },
                        // The frame clips its items, so the ring is drawn
                        // inside the item (lynx's `outline` has no offset
                        // and ignores the radius, lynx#1163).
                        'focus-visible': lynxFocusRing('var(--toggle-group-accent)', { inset: true }),
                    },
                    selectors: {
                        '&[data-state="on"][data-pressed]': { background: 'var(--toggle-group-accent)' },
                        // The join seams: lynx has no sibling combinator, so
                        // the web's `item + item` edge cannot be selected.
                        // Every item draws its leading seam, and the `first`
                        // modifier takes it off the item at the frame's edge.
                        '&[data-orientation="horizontal"]': {
                            borderLeftWidth: 'var(--border)',
                            borderLeftStyle: 'solid',
                            borderLeftColor: 'var(--color-base-300)',
                        },
                        '&[data-orientation="vertical"]': {
                            borderTopWidth: 'var(--border)',
                            borderTopStyle: 'solid',
                            borderTopColor: 'var(--color-base-300)',
                        },
                    },
                },
                // The check (#437) without clip-path or currentColor: daisy's
                // own tick construction, two edges of a narrow box turned
                // 45°, in the on item's ink.
                'item-indicator': {
                    base: {
                        width: '0.35em',
                        height: '0.65em',
                        borderRightWidth: '2px',
                        borderRightStyle: 'solid',
                        borderRightColor: 'var(--toggle-group-on-accent)',
                        borderBottomWidth: '2px',
                        borderBottomStyle: 'solid',
                        borderBottomColor: 'var(--toggle-group-on-accent)',
                        transform: 'rotate(45deg)',
                    },
                },
            },
            // The ends of the join (signalxjs/lynx#1218). Lynx has no
            // `:first-child` or `:last-child`, so lynx-zero stamps the end
            // items itself, as `data-mod-first` / `data-mod-last` (the
            // `zx-m-first` / `zx-m-last` classes). They are a lynx-zero
            // rendering detail, not modifiers an author sets, so they are
            // not declared in the vocabulary and are styled from raw lynx
            // css. The end items round their own outer corners to the
            // frame's inner radius, so an on or held end item follows the
            // frame's corners without relying on its clip; `first` also
            // drops the leading seam, which would double the frame's edge.
            // That zero width is spelled through var() on purpose: a static
            // longhand loses to the var-bearing seam width whatever its
            // specificity (lynx expands var() declarations after the
            // cascade, signalxjs/lynx#1161).
            css: `
.zx-toggle-group__item.zx-m-first.zx-o-horizontal {
    border-left-width: ${noSeam};
    border-top-left-radius: ${joinInnerRadius};
    border-bottom-left-radius: ${joinInnerRadius};
}
.zx-toggle-group__item.zx-m-first.zx-o-vertical {
    border-top-width: ${noSeam};
    border-top-left-radius: ${joinInnerRadius};
    border-top-right-radius: ${joinInnerRadius};
}
.zx-toggle-group__item.zx-m-last.zx-o-horizontal {
    border-top-right-radius: ${joinInnerRadius};
    border-bottom-right-radius: ${joinInnerRadius};
}
.zx-toggle-group__item.zx-m-last.zx-o-vertical {
    border-bottom-left-radius: ${joinInnerRadius};
    border-bottom-right-radius: ${joinInnerRadius};
}
`,
        },
    },
};

/**
 * Chip (#544) — daisy has no chip, so this is daisy 5's `filter` idiom (a
 * row of `btn-sm` radios whose checked one turns `btn-primary`) drawn with
 * the badge's pill: a base-200 fill inside a base-300 hairline at
 * `--radius-selector`, semibold, until a selectable chip is on — then the
 * solid accent fill with its `-content` ink, toggle's on state. `root` is
 * the box and `action` fills it, so the hover wash (base-300 at rest,
 * daisy's own 7%-black btn hover on the accent) lands on the action alone
 * and a trailing `remove` keeps the combobox tag-remove's wash of its own.
 *
 * The accent reads the group's first: a `color` on `chip-group` publishes
 * `--chip-group-*`, which every chip inside falls back to — a group recolours
 * its chips without either scope reaching into the other, and a chip's own
 * `color` still wins.
 */
export const chip: RecipeInput = {
    component: 'chip',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--chip-accent': 'The fill of a selected chip.',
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
                alignItems: 'center',
                verticalAlign: 'middle',
                maxWidth: '100%',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--color-base-300)',
                borderRadius: 'var(--radius-selector)',
                fontSize: 'var(--text-sm)',
                transition: 'background var(--duration-fast) var(--ease-standard), '
                    + 'color var(--duration-fast) var(--ease-standard), '
                    + 'border-color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                on: {
                    background: 'var(--chip-accent)',
                    color: 'var(--chip-on-accent)',
                    borderColor: 'var(--chip-accent)',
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
                gap: '0.375em',
                minWidth: '0',
                margin: '0',
                padding: 'var(--space-xs) var(--space-md)',
                background: 'transparent',
                color: 'inherit',
                border: 'none',
                borderRadius: 'inherit',
                font: 'inherit',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                on: {},
                off: {},
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                // On beats hover by source order at equal specificity: an on
                // chip darkens its fill daisy's way (the btn hover mixes 7%
                // black into its colour) instead of fading to base-300.
                '&[data-state="on"]:hover': {
                    background: 'color-mix(in oklab, var(--chip-accent) 93%, black)',
                },
                '&[data-disabled]:hover': { background: 'transparent' },
                // Pressed: the runtime's press feedback, not `:active` — the
                // btn's 1px sink, on the label rather than the whole pill.
                '&[data-pressed]:not([data-disabled])': { transform: 'translateY(1px)' },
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
        // combobox's tag-remove, at the chip's own scale: a glyph inside the
        // pill, washed in its own ink on hover, never an accented control.
        remove: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: '0',
                margin: '0 var(--space-2xs)',
                padding: 'var(--space-2xs) var(--space-xs)',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                lineHeight: 'var(--leading-none)',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'color-mix(in oklab, currentColor 10%, transparent)' },
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-disabled]:hover': { background: 'transparent' },
                '&[data-pressed]:not([data-disabled])': {
                    background: 'color-mix(in oklab, currentColor 18%, transparent)',
                },
            },
        },
    },
    variants: {
        color: Object.fromEntries(
            ROLES.map((c) => [
                c,
                {
                    root: {
                        base: {
                            '--chip-accent': `var(--color-${c})`,
                            '--chip-on-accent': `var(--color-${c}-content)`,
                        },
                    },
                },
            ]),
        ),
        // daisy's badge ramp: xs/sm stay at the smallest type and tighten
        // the pill; the base IS the middle step (toggle-group's rule).
        size: {
            xs: { root: { base: { fontSize: 'var(--text-xs)' } }, action: { base: { padding: 'var(--space-2xs) var(--space-sm)' } } },
            sm: { root: { base: { fontSize: 'var(--text-xs)' } }, action: { base: { padding: 'var(--space-xs) var(--space-sm)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } }, action: { base: { padding: 'var(--space-sm) var(--space-lg)' } } },
            xl: { root: { base: { fontSize: 'var(--text-lg)' } }, action: { base: { padding: 'var(--space-md) var(--space-xl)' } } },
        },
    },
};

/**
 * ChipGroup (#544) — daisy's `filter`: a wrapping row of chips. The chips
 * keep the chip recipe; the group owns the flow and publishes its `color`
 * as `--chip-group-*` for the chips inside to read (see `chip`).
 */
export const chipGroup: RecipeInput = {
    component: 'chip-group',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--chip-group-accent': 'The selected fill the chips inside fall back to.',
            '--chip-group-on-accent': 'The ink on --chip-group-accent the chips inside fall back to.',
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
        color: Object.fromEntries(
            ROLES.map((c) => [
                c,
                {
                    root: {
                        base: {
                            '--chip-group-accent': `var(--color-${c})`,
                            '--chip-group-on-accent': `var(--color-${c}-content)`,
                        },
                    },
                },
            ]),
        ),
        size: {
            xs: { root: { base: { gap: 'var(--space-xs)' } } },
            sm: { root: { base: { gap: 'var(--space-xs)' } } },
            md: {},
            lg: { root: { base: { gap: 'var(--space-md)' } } },
            xl: { root: { base: { gap: 'var(--space-lg)' } } },
        },
    },
};

// daisy "join" of an input and two btns: one bordered capsule (the control),
// hairline seams on the triggers' inner edges, neutral btn fills for the steppers.
export const numberInput: RecipeInput = {
    component: 'number-input',
    tokens: { '--number-input-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-sm)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: roleInk('error') },
                required: {},
            },
        },
        // The field chrome (combobox split): the ring and the invalid border
        // draw on the box; input and triggers sit joined inside it.
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                ...fieldControl,
                overflow: 'hidden',
                transition: 'border-color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { borderColor: 'var(--color-base-content)' },
                invalid: { borderColor: 'var(--color-error)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                'focus-visible': { ...focusRing['focus-visible'], outline: '2px solid var(--number-input-accent)' },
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
                font: 'inherit',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                textAlign: 'center',
                padding: 'var(--space-sm) var(--space-md)',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                readonly: {},
                invalid: {},
                required: {},
            },
            selectors: {
                // Same muting, same reason as `select/value` above: a colour
                // rather than an `opacity`, at the level nord clears the floor
                // at. A pseudo-element is out of the audit's reach, so this
                // half is fixed by argument rather than by measurement (#264).
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)' },
            },
        },
        // Steppers: compact join-item btns flanking the input. The decrement
        // renders before the input, the increment after — each seam is a
        // hairline on the trigger's inner edge.
        'increment-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                fontFamily: 'inherit',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                paddingInline: 'var(--space-lg)',
                cursor: 'pointer',
                userSelect: 'none',
                borderInlineStart: 'var(--border) solid var(--color-base-300)',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                // Pressed: the runtime's press feedback, not `:active` — see
                // the button recipe for why the :not matters.
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        'decrement-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                fontFamily: 'inherit',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                paddingInline: 'var(--space-lg)',
                cursor: 'pointer',
                userSelect: 'none',
                borderInlineEnd: 'var(--border) solid var(--color-base-300)',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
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
        // The control carries the height — the shared field ramp, the same one
        // `select`'s trigger and `combobox`'s control step on — and the readout
        // carries the type; the steppers follow it so the frame stays
        // proportional.
        size: {
            xs: { control: { base: { height: fieldHeight('xs') } }, input: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-2xs) var(--space-xs)' } } },
            sm: { control: { base: { height: fieldHeight('sm') } }, input: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-sm)' } } },
            // `md` is the un-attributed render: the base already IS the
            // middle step, so restating it here would be a second copy free
            // to drift. An empty entry emits no rule and keeps the base.
            md: {},
            lg: { control: { base: { height: fieldHeight('lg') } }, input: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-md) var(--space-lg)' } } },
            xl: { control: { base: { height: fieldHeight('xl') } }, input: { base: { fontSize: 'var(--text-lg)', padding: 'var(--space-lg) var(--space-xl)' } } },
        },
    },
    // Lynx restatements:
    // - the steppers' inline padding and their seams, physically: logical
    //   spellings resolve on iOS but not on Android (measured,
    //   signalxjs/lynx#1084);
    // - the steppers are views around a text glyph, with none of a
    //   button's content centering;
    // - the native input takes no `inherit`: its ink is spelled out, and it
    //   grows into any room a stretched control leaves between the steppers;
    // - the web root is inline-flex and hugs its content; lynx's flex column
    //   stretches, so the children align to the start instead;
    // - the focus ring is `lynxFocusRing` (lynx's outline ignores the radius
    //   and has no offset, signalxjs/lynx#1163). A shadow must not be
    //   clipped by the box's own `overflow: hidden`, so the control stops
    //   clipping and the steppers round their own outer corners instead.
    targets: {
        lynx: {
            parts: {
                root: { base: { alignItems: 'flex-start' } },
                control: {
                    base: { overflow: 'visible' },
                    states: { 'focus-visible': lynxFocusRing('var(--number-input-accent)') },
                },
                // `::placeholder` does not exist on lynx, so the web's 60%
                // mix rides lynx's own `-x-placeholder-color` (baked per
                // theme) — without it the platform default reads dark on
                // dark (signalxjs/lynx#1222). Spelled out, not the
                // `textFieldPlaceholder` const: that one is declared further
                // down the module, after this literal is evaluated.
                input: {
                    base: {
                        color: 'var(--color-base-content)',
                        '-x-placeholder-color': 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
                        flexGrow: '1',
                    },
                },
                'increment-trigger': {
                    base: {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingLeft: 'var(--space-lg)',
                        paddingRight: 'var(--space-lg)',
                        borderLeft: 'var(--border) solid var(--color-base-300)',
                        borderTopRightRadius: 'var(--radius-field)',
                        borderBottomRightRadius: 'var(--radius-field)',
                    },
                },
                'decrement-trigger': {
                    base: {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        paddingLeft: 'var(--space-lg)',
                        paddingRight: 'var(--space-lg)',
                        borderRight: 'var(--border) solid var(--color-base-300)',
                        borderTopLeftRadius: 'var(--radius-field)',
                        borderBottomLeftRadius: 'var(--radius-field)',
                    },
                },
            },
        },
    },
};

/**
 * daisy "rating" flavor: a row of orange filled symbols. The default content
 * is a text star, so `color` + `font-size` carry the whole visual — and, for a
 * HALF, a two-layer mask.
 *
 * RATING_HALF_SPLIT — why this is daisy's technique on a different anatomy.
 * daisy halves a rating by rendering TWO half-width inputs per symbol
 * (`.rating-half *` → `width: calc(var(--size) * .5)`) and masking each to one
 * side of the star: `.mask-half-1` is `mask-position: 0; mask-size: 200%`,
 * `.mask-half-2` is `mask-position: 100%`. Neither half of that is available
 * here. zero's anatomy gives ONE `item` span per symbol, carrying
 * `full|half|empty` itself, and that span paints CONTENT (the symbol slot,
 * defaulting to a text star) where daisy's paints a `mask-image` the design
 * system owns. So the split moves off two masked siblings and onto one masked
 * element: two mask layers, an opaque one sized to the filled fraction and a
 * 25%-alpha one under it, which reproduces daisy's "solid leading half,
 * ghosted trailing half" on whatever symbol the consumer renders. It is
 * `mask-size` that differs between the states, so the fill wipes rather than
 * switches. What is NOT reproduced is daisy's two-hue split (its ghost half is
 * base-content, ours is the fill at low alpha) — a second hue needs a second
 * paint layer, and the only way to get one out of a text node is
 * `background-clip: text`, which would make an SVG symbol slot invisible.
 *
 * The mask HALVES whatever the item paints, so it depends on the symbol being
 * full width in all three states. zero's default is: `★`/`★`/`☆`, because the
 * half-star codepoint U+2BEA is tofu in the system stacks and the runtime
 * therefore does not attempt a half of its own (#222).
 */
/**
 * How far each role's rating symbol is deepened toward its own content pair.
 *
 * daisy's raw roles are not safe on bare paper — `--color-warning` sits at
 * 1.62:1 on light base-100 — so the symbol is mixed toward the role's own
 * `-content`, which keeps the hue. 70/30 was measured across all five themes
 * (#226) at 3.34 light, 4.74 dark, 4.19 dim, 5.32 sunset — and **2.81 on
 * `nord`**, whose pale-yellow warning on a 95%-white base-100 was the one cell
 * under 3:1.
 *
 * That comment ended "the fill/ghost pair needs a per-role decision … which is
 * the indicator-contrast audit's job (#228)". This is that decision, and it is
 * per-role because moving the ratio for EVERYONE is what does not work: at
 * 60/40 nord's warning clears (3.70) but two more theme×role cells drop under
 * 3:1 (sunset's `secondary` and `accent`), because deepening toward `-content`
 * helps a light theme and hurts a dark one. Deepening only the role that needs
 * it fixes nord's warning — the DEFAULT symbol, the one the audit measures —
 * and moves nothing else: warning at 60/40 reads 4.40 light, 3.60 dark, 3.17
 * dim, 3.70 nord, 4.03 sunset.
 *
 * The nine remaining sub-3:1 theme×role cells are daisy's own accent-on-paper
 * numbers and stay that way — the indicator audit measures the DEFAULT variant
 * only (`variants` would explode the matrix into thousands of cells), so they
 * are recorded here rather than allowlisted there.
 */
const RATING_DEEPEN: Record<string, number> = { warning: 60 };

const ratingFill = (role: string): string =>
    `color-mix(in oklab, var(--color-${role}) ${RATING_DEEPEN[role] ?? 70}%, var(--color-${role}-content))`;

export const ratingGroup: RecipeInput = {
    component: 'rating-group',
    tokens: {
        '--rating-size': 'calc(var(--size-selector) * 6)',
        '--rating-fill': ratingFill('warning'),
    },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-sm)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: roleInk('error') },
                required: {},
            },
        },
        control: {
            base: { display: 'inline-flex', gap: 'var(--space-2xs)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                'focus-visible': {
                    outline: '2px solid var(--color-base-content)',
                    outlineOffset: '2px',
                    borderRadius: 'var(--radius-selector)',
                },
            },
        },
        item: {
            base: {
                fontSize: 'var(--rating-size)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                userSelect: 'none',
                /**
                 * The unfilled symbol, in daisy's own model — base-content at
                 * reduced strength, nothing else changing.
                 *
                 * daisy's fraction is 20%, which measures 1.44:1 (nord) to
                 * 1.88:1 (dark) against base-100: five stars whose count you
                 * cannot read. 60% is the same fraction daisy's `--input-color`
                 * was raised to in this package, for the same reason and to the
                 * same floor — 4.66 light, 6.23 dark, 3.85 dim, 3.49 nord,
                 * 3.88 sunset (#228).
                 */
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
                // The split that makes a half a half — see RATING_HALF_SPLIT.
                // Both stops are ALPHA channels, not palette colours: the top
                // layer is opaque over the filled fraction, the bottom one
                // ghosts whatever it does not cover.
                maskImage: 'linear-gradient(black 0 0), linear-gradient(rgb(0 0 0 / 0.25) 0 0)',
                maskRepeat: 'no-repeat',
                maskPosition: '0 0, 0 0',
                maskSize: '100% 100%, 100% 100%',
                transition: 'color var(--duration-fast) var(--ease-standard), '
                    + 'mask-size var(--duration-fast) var(--ease-standard), '
                    + 'transform var(--duration-fast) var(--ease-standard), '
                    + 'filter var(--duration-fast) var(--ease-standard)',
            },
            states: {
                full: { color: 'var(--rating-fill)' },
                // Only `mask-size` moves, so the fill WIPES across the symbol
                // rather than switching — and at rest the split is daisy's
                // hard 50%.
                half: { color: 'var(--rating-fill)', maskSize: '50% 100%, 100% 100%' },
                empty: {},
                // The hover-preview range: daisy scales and brightens the
                // symbols under the pointer.
                highlighted: { transform: 'scale(1.15)', filter: 'brightness(1.1)' },
                disabled: { cursor: 'not-allowed' },
                readonly: { cursor: 'default' },
                // The group ring lives on control; per-item focus still gets
                // a marker for the value-following tab stop.
                'focus-visible': {
                    outline: '2px solid var(--color-base-content)',
                    outlineOffset: '1px',
                    borderRadius: 'var(--radius-selector)',
                },
            },
            selectors: {
                // A half fills from the inline START, so the mask origin flips
                // with the writing mode — daisy flips `.mask-half-*` through
                // the same guard, and for the same reason.
                [`&${rtl}`]: { maskPosition: '100% 0, 0 0' },
            },
            at: {
                // The brightness lift stays — only the motion goes.
                'reduced-motion': {
                    base: { transition: 'none' },
                    states: { highlighted: { transform: 'none' } },
                },
            },
        },
    },
    variants: {
        // The same deepening the default gets, per role — see `RATING_DEEPEN`.
        // It does NOT clear 3:1 for every role in every theme (measured worst
        // cells: dim/`neutral` 1.58, sunset/`neutral` 1.82, dark/`error` 2.25,
        // light/`secondary` 2.45): those are daisy's own accent-on-paper
        // numbers, and only a per-role table could move them one at a time.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--rating-fill': ratingFill(c),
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

// daisy "menu" row, shared by the two clickable tree rows (item and
// branch-trigger) the way `btn` is shared across button-shaped parts.
const treeRow: NonNullable<PartStyles['base']> = {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--space-md)',
    padding: 'var(--space-sm) var(--space-md)',
    fontSize: 'var(--tree-text)',
    fontWeight: 'var(--weight-medium)',
    borderRadius: 'var(--radius-field)',
    cursor: 'pointer',
    outline: 'none',
    transition: 'background var(--duration-fast) var(--ease-standard), '
        + 'color var(--duration-fast) var(--ease-standard)',
};

const treeRowStates: NonNullable<PartStyles['states']> = {
    hover: { background: 'var(--color-base-200)' },
    // daisy menu's active row: role fill, its own -content ink. Both track
    // `color`, or a secondary row would keep primary's ink on a secondary fill.
    selected: { background: 'var(--tree-accent)', color: 'var(--tree-on-accent)' },
    disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
    // Rows sit flush inside the tree, so an offset ring would collide with
    // the neighbouring rows — inset it, as toggle-group does.
    'focus-visible': {
        outline: '2px solid var(--color-base-content)',
        outlineOffset: '-2px',
    },
};

const treeRowSelectors: NonNullable<PartStyles['selectors']> = {
    // Selection must outrank the hover wash — equal specificity
    // ([data-selected]:hover vs :hover:not([data-disabled])), later in
    // source, so selected wins.
    '&[data-selected]:hover': { background: 'var(--color-primary)' },
    // Pressed: the runtime's press feedback, not `:active` — see button.
    // Rows sink by tint (toggle-row idiom), not translate; excluded on
    // selected rows so base-300 never sits under -content ink.
    '&[data-pressed]:not([data-disabled]):not([data-selected])': {
        background: 'var(--color-base-300)',
    },
};

/**
 * The tree rows' lynx states (signalxjs/lynx#1256). The web's press wash is
 * `[data-pressed]:not([data-disabled]):not([data-selected])`; lynx has no
 * absence classes, so the wash is the plain `pressed` state and a selected
 * row restores its accent fill below. The web's descendant rule that swaps
 * the check box's pair on a selected row (`[data-selected] &` on the box)
 * becomes the ROW's own custom properties: they inherit to the box inside
 * it. The focus ring is inset (rows sit flush) and drawn as a box-shadow,
 * which follows the row's radius where lynx's `outline` does not.
 */
const lynxTreeRowStates: Record<string, CssProps> = {
    pressed: { background: 'var(--color-base-300)' },
    selected: {
        '--tree-check': 'var(--tree-on-accent)',
        '--tree-on-check': 'var(--tree-accent)',
    },
    ...lynxFocus({ inset: true }),
};

/**
 * The tree rows' lynx base: the fill still eases, the ink snaps — a
 * transitioned `color` never reaches the row's inheriting label on lynx
 * (signalxjs/lynx#1292; see the tree-view recipe's `targets`).
 */
const lynxTreeRowBase: CssProps = {
    transition: 'background var(--duration-fast) var(--ease-standard)',
};

/** A held selected row keeps its accent fill (the web's `:not([data-selected])`). */
const lynxTreeRowSelectors: Record<string, CssProps> = {
    '&[data-selected][data-pressed]': { background: 'var(--tree-accent)' },
};

/**
 * `tickGlyphFallback` for the node check box, whose tick is its `::after`:
 * the geometry drops and the same pseudo carries the glyph, in the medium's
 * own ink (the #233 divergence, restated).
 */
const nodeTickFallback = (ink: string): PartStyles => ({
    selectors: {
        '&::after': { clipPath: 'none', backgroundColor: '#0000', rotate: '0deg', inset: '0', display: 'grid', placeItems: 'center', color: ink, fontSize: '0.85em', lineHeight: '1' },
        '&[data-state="checked"]::after': { content: '"✔︎"', clipPath: 'none', rotate: '0deg' },
        '&[data-state="indeterminate"]::after': { content: '"−"', clipPath: 'none', rotate: '0deg', translate: 'none' },
    },
});

export const treeView: RecipeInput = {
    component: 'tree-view',
    tokens: {
        '--tree-accent': 'var(--color-primary)',
        '--tree-text': 'var(--text-sm)',
        '--tree-on-accent': 'var(--color-primary-content)',
        // The node check box's pair — the tree's own accent, so a colour
        // variant retints the box with the row.
        '--tree-check': 'var(--tree-accent)',
        '--tree-on-check': 'var(--tree-on-accent)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
        },
        tree: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
        },
        item: {
            base: treeRow,
            states: treeRowStates,
            selectors: treeRowSelectors,
        },
        // Structural wrapper — the row look lives on branch-trigger; the
        // wrapper only stacks trigger over content and stays invisible.
        branch: {
            base: { display: 'flex', flexDirection: 'column', outline: 'none' },
            states: { open: {}, closed: {}, selected: {}, disabled: {} },
        },
        'branch-trigger': {
            base: { ...treeRow, userSelect: 'none' },
            states: { ...treeRowStates, open: {}, closed: {} },
            selectors: treeRowSelectors,
        },
        'branch-indicator': {
            base: {
                display: 'inline-block',
                opacity: '0.6',
                transition: 'transform var(--duration-fast) var(--ease-standard)',
            },
            // Loading: the chevron halts at daisy's own collapse-arrow angle —
            // static (no loop), ink unchanged, so contrast is untouched.
            states: { open: { transform: 'rotate(90deg)' }, closed: {}, loading: { transform: 'rotate(45deg)' } },
            // The glyph is element text the runtime renders (`TreeView.tsx`), not
            // `content:`, so the `:dir(rtl)` swap the submenu chevron uses is not
            // available here — a mirror is its equivalent. `scale` composes
            // OUTSIDE `transform` (and outside the individual `rotate`), so the
            // closed glyph flips to point at the reading end while the open one,
            // already rotated to point down, is unaffected by a horizontal flip.
            selectors: { [`&${rtl}`]: { scale: '-1 1' } },
            at: {
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
        // daisy's `.checkbox` at row scale: the accent outline, the recessed
        // depth shade, the fill on check — and daisy's own tick, the six
        // clip-path points rotated 45°, drawn on the box's `::after` since
        // the part is one span. On a selected row (the accent fill) the pair
        // swaps, so the box never vanishes into the row it sits on.
        'node-checkbox': {
            base: {
                display: 'inline-block',
                position: 'relative',
                flexShrink: '0',
                boxSizing: 'border-box',
                width: '1.25em',
                height: '1.25em',
                border: 'var(--border) solid var(--tree-check)',
                borderRadius: 'var(--radius-selector)',
                boxShadow: '0 1px var(--depth-shade) inset',
                cursor: 'pointer',
                transition: 'background-color var(--duration-normal) var(--ease-standard)',
            },
            states: {
                checked: { backgroundColor: 'var(--tree-check)' },
                indeterminate: { backgroundColor: 'var(--tree-check)' },
                unchecked: {},
                disabled: { cursor: 'not-allowed' },
            },
            selectors: {
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    inset: '15%',
                    opacity: '0',
                    rotate: '45deg',
                    backgroundColor: 'var(--tree-on-check)',
                    clipPath: TICK_COLLAPSED,
                    transition: 'clip-path var(--duration-slow) var(--ease-standard) var(--duration-instant), '
                        + 'opacity var(--duration-instant) var(--ease-standard) var(--duration-instant), '
                        + 'rotate var(--duration-slow) var(--ease-standard) var(--duration-instant), '
                        + 'translate var(--duration-slow) var(--ease-standard) var(--duration-instant)',
                },
                '&[data-state="checked"]::after': { clipPath: TICK_DRAWN, opacity: '1' },
                '&[data-state="indeterminate"]::after': { clipPath: DASH_DRAWN, opacity: '1', translate: '0 -35%', rotate: '0deg' },
                '[data-scope="tree-view"][data-selected] &': {
                    '--tree-check': 'var(--tree-on-accent)',
                    '--tree-on-check': 'var(--tree-accent)',
                },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' }, selectors: { '&::after': { transition: 'none' } } },
                'forced-colors': nodeTickFallback('CanvasText'),
                print: nodeTickFallback('var(--print-ink)'),
            },
        },
        // Indentation comes from this inline padding — depth is the DOM
        // nesting, no per-level rules needed.
        'branch-content': {
            base: { display: 'flex', flexDirection: 'column', paddingInlineStart: 'var(--space-lg)' },
            states: { open: {}, closed: {} },
        },
    },
    // Open-and-loading content lays out exactly as open content does — the
    // indicator and the treeitem's aria-busy carry the state.
    sameAs: { 'branch-content': { loading: 'open' } },
    variants: {
        // A tree colours one thing: the selected row. Everything else is
        // structure, and tinting it would fight the content.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--tree-accent': `var(--color-${c})`,
            '--tree-on-accent': `var(--color-${c}-content)`,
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
    // lynx (signalxjs/lynx#1256, zero#478). No hover on a touch platform, no
    // `:not()`, no pseudo-elements, no descendant selectors: each web rule
    // those carry is restated on the part the runtime stamps. The skin's
    // `:dir(rtl)` mirror and the `@media` stops have no lynx form (no RTL
    // flow, no conditions) and stay dropped.
    //
    // The rows transition `background` only (signalxjs/lynx#1292, zero#521).
    // A row's label is the author's `<text>`, inked by inheritance from the
    // row. Lynx's new animator (on by default) takes a transitioned `color`
    // change away from the element's own style pass and ticks it into the
    // row's paint alone, and the row's children inherit its computed colour
    // only in that pass, so they kept the OLD ink: a row selected live
    // painted base-content text on the accent fill, while a row selected at
    // mount (no transition runs) was right. Read in Lynx's
    // `fiber_element.cc` (`ConsumeStyleInternal`) and
    // `css_transition_manager.cc` (`ConsumeCSSProperty`). Without a `color`
    // transition the new ink is set in the style pass and reaches the label.
    targets: {
        lynx: {
            parts: {
                item: { base: lynxTreeRowBase, states: lynxTreeRowStates, selectors: lynxTreeRowSelectors },
                'branch-trigger': { base: lynxTreeRowBase, states: lynxTreeRowStates, selectors: lynxTreeRowSelectors },
                // `inline-block` is not a lynx display value. The glyph is a
                // `<text>` part: a 1em box centred on it, so the quarter turn
                // pivots on the chevron instead of swinging it sideways.
                'branch-indicator': { base: { display: 'flex', width: '1em', textAlign: 'center' } },
                // The mark is a `<text>` child lynx-zero renders (`✓` checked,
                // `−` indeterminate) in place of the web's clip-path `::after`
                // tick — clip-path and pseudo-elements are both dropped on
                // lynx. The glyph is the forced-colors fallback's shape
                // (`nodeTickFallback`), inked with the box's `-on` pair and
                // sized by inheritance from the row.
                'node-checkbox': {
                    base: {
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'var(--tree-on-check)',
                    },
                },
                // The indent, restated physically: logical spellings resolve
                // on iOS but not on Android (measured, signalxjs/lynx#1084),
                // so the emitter refuses them.
                'branch-content': { base: { paddingLeft: 'var(--space-lg)' } },
            },
        },
    },
};

/**
 * The affordances inside a text field (#281): daisy's in-field label ink and
 * the ghost circle button, both following the size step.
 */
const affixInk = 'color-mix(in oklab, var(--color-base-content) 70%, transparent)';
const fieldButton: NonNullable<PartStyles['base']> = {
    appearance: 'none',
    border: 'none',
    background: 'transparent',
    color: affixInk,
    borderRadius: '9999px',
    alignSelf: 'center',
    flex: 'none',
    order: '1',
    marginInlineEnd: 'var(--space-xs)',
    padding: 'var(--space-2xs) var(--space-xs)',
    fontSize: 'var(--text-sm)',
    fontWeight: 'var(--weight-semibold)',
    lineHeight: 'var(--leading-none)',
    cursor: 'pointer',
};
const affixSize = (fontSize: string) => ({
    adornment: { base: { fontSize } },
    affix: { base: { fontSize } },
    'clear-trigger': { base: { fontSize } },
    'visibility-trigger': { base: { fontSize } },
});

/**
 * A text field's placeholder ink on lynx (signalxjs/lynx#1205): the web's
 * `::placeholder` mix, for lynx's `-x-placeholder-color` property — the
 * emitter bakes the `color-mix()` to one literal per theme.
 */
const textFieldPlaceholder = 'color-mix(in oklab, var(--color-base-content) 60%, transparent)';
/** The ghost field button's held look on lynx — the web's hover wash, on a press. */
const fieldButtonHeld: CssProps = { color: 'var(--color-base-content)', background: 'var(--color-base-200)' };

/**
 * daisy's `label` inside `.input`: a quiet prefix/suffix at one edge,
 * ordered logically so it flips with the reading direction.
 *
 * The same slot holds an icon (`adornment`) or prefix/suffix text
 * (`affix`, #467): this skin sets both alike, the text kept on one line.
 */
const inputEdge: PartStyles = {
    base: {
        display: 'inline-flex',
        alignItems: 'center',
        flex: 'none',
        color: affixInk,
        fontSize: 'var(--text-sm)',
        lineHeight: 'var(--leading-none)',
    },
    states: { disabled: {} },
    selectors: {
        '&[data-placement="start"]': { order: '-1', paddingInlineStart: 'var(--space-md)' },
        '&[data-placement="end"]': { order: '1', paddingInlineEnd: 'var(--space-md)' },
    },
};
const lynxEdge: PartStyles = {
    selectors: {
        '&[data-placement="start"]': { paddingLeft: 'var(--space-md)' },
        '&[data-placement="end"]': { paddingRight: 'var(--space-md)' },
    },
};

/**
 * daisy "input" flavor: the shared field box with nothing in it but the text.
 * Same `fieldControl` metrics as select's trigger, combobox's control and the
 * number input's — the whole point of that helper is that a row of mixed
 * fields lines up.
 */
export const input: RecipeInput = {
    component: 'input',
    tokens: { '--input-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-sm)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: roleInk('error') },
                required: {},
            },
        },
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                gap: 'var(--space-2xs)',
                ...fieldControl,
                overflow: 'hidden',
                transition: 'border-color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { borderColor: 'var(--color-base-content)' },
                invalid: { borderColor: 'var(--color-error)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                'focus-visible': { ...focusRing['focus-visible'], outline: '2px solid var(--input-accent)' },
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
                fontSize: 'var(--text-sm)',
                padding: 'var(--space-sm) var(--space-md)',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                readonly: {},
                invalid: {},
                required: {},
            },
            selectors: {
                // Same muting, same reason as `number-input/input` (#264).
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)' },
                // zero draws its own ClearTrigger and clears on Escape, and Firefox
                // draws no native clear: hide the engine's cancel button everywhere (#446).
                '&::-webkit-search-cancel-button': { appearance: 'none', display: 'none' },
                '&::-webkit-search-decoration': { appearance: 'none' },
            },
        },
        adornment: inputEdge,
        affix: { ...inputEdge, base: { ...inputEdge.base, whiteSpace: 'nowrap' } },
        // `btn btn-ghost btn-circle btn-xs` inside the field.
        'clear-trigger': {
            base: fieldButton,
            states: {
                hover: { color: 'var(--color-base-content)', background: 'var(--color-base-200)' },
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        // Shown: the ghost button's active fill and full ink.
        'visibility-trigger': {
            base: fieldButton,
            states: {
                on: { color: 'var(--color-base-content)', background: 'var(--color-base-200)' },
                off: {},
                hover: { color: 'var(--color-base-content)', background: 'var(--color-base-200)' },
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
    // The visible ring lives on `control`; the input delegates.
    skipStates: { input: ['focus-visible'] },
    variants: {
        // The ring carries the role — daisy's field chrome is neutral, so
        // focus is the only place colour surfaces.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--input-accent': `var(--color-${c})`,
        } } }])),
        // The control carries the height off the shared field ramp; the text
        // follows so the box stays proportional.
        size: {
            xs: { control: { base: { height: fieldHeight('xs') } }, input: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-2xs) var(--space-xs)' } }, ...affixSize('var(--text-xs)') },
            sm: { control: { base: { height: fieldHeight('sm') } }, input: { base: { fontSize: 'var(--text-xs)', padding: 'var(--space-xs) var(--space-sm)' } }, ...affixSize('var(--text-xs)') },
            // `md` is the un-attributed render: the base already IS the
            // middle step.
            md: {},
            lg: { control: { base: { height: fieldHeight('lg') } }, input: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-md) var(--space-lg)' } }, ...affixSize('var(--text-md)') },
            xl: { control: { base: { height: fieldHeight('xl') } }, input: { base: { fontSize: 'var(--text-lg)', padding: 'var(--space-lg) var(--space-xl)' } }, ...affixSize('var(--text-lg)') },
        },
    },
    // lynx (signalxjs/lynx#1205). The field is a native text widget inside
    // a view `control`, so what the web gets from the cascade is restated:
    targets: {
        lynx: {
            parts: {
                // The web control is an `inline-flex` row; the emitter's
                // `flex` rewrite keeps no direction, so the row is explicit.
                // No `:hover` border on a touch platform — the ring below
                // (box-shadow spread, signalxjs/lynx#1163) is the focus cue,
                // in the root's accent like the web outline.
                control: {
                    base: { flexDirection: 'row' },
                    states: { 'focus-visible': lynxFocusRing('var(--input-accent)') },
                },
                // `color: inherit` never reaches a native text field, and
                // `::placeholder` does not exist: the ink is explicit and the
                // placeholder takes lynx's own `-x-placeholder-color`, the
                // web's 60% mix baked per theme.
                input: {
                    base: {
                        color: 'var(--color-base-content)',
                        '-x-placeholder-color': textFieldPlaceholder,
                        flexGrow: '1',
                        flexShrink: '1',
                    },
                },
                // The adornment's and the affix's edge padding, physical:
                // Android never resolves the logical spellings
                // (signalxjs/lynx#1084).
                adornment: lynxEdge,
                affix: lynxEdge,
                // Same for the ghost buttons' end margin; the web's `:hover`
                // wash answers a press instead.
                'clear-trigger': {
                    base: { marginRight: 'var(--space-xs)' },
                    states: { pressed: fieldButtonHeld },
                },
                'visibility-trigger': {
                    base: { marginRight: 'var(--space-xs)' },
                    states: { pressed: fieldButtonHeld },
                },
            },
        },
    },
};

/** The lynx textarea floor: two field heights, as ONE calc() (signalxjs/lynx#1219). */
const textareaFloor = (step: keyof typeof FIELD_STEPS): string =>
    `calc(var(--size-field) * ${FIELD_STEPS[step] * 2})`;

/**
 * daisy "textarea" flavor. The `fieldControl` box minus its `height`: the
 * whole point of a textarea is that its height is the content's (and the
 * reader's, via `resize`), so the shared ramp becomes a `min-height` floor
 * rather than a fixed measure.
 */
export const textarea: RecipeInput = {
    component: 'textarea',
    tokens: { '--textarea-accent': 'var(--color-base-content)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-sm)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: roleInk('error') },
                required: {},
            },
        },
        textarea: {
            base: {
                ...fieldControl,
                display: 'block',
                height: 'auto',
                minHeight: `calc(${fieldHeight('md')} * 2)`,
                width: '100%',
                minWidth: '0',
                appearance: 'none',
                color: 'inherit',
                font: 'inherit',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-normal)',
                padding: 'var(--space-sm) var(--space-md)',
                resize: 'vertical',
                transition: 'border-color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { borderColor: 'var(--color-base-content)' },
                invalid: { borderColor: 'var(--color-error)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                readonly: {},
                required: {},
                'focus-visible': { ...focusRing['focus-visible'], outline: '2px solid var(--textarea-accent)' },
            },
            selectors: {
                '&::placeholder': { color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)' },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--textarea-accent': `var(--color-${c})`,
        } } }])),
        // The ramp moves the type and the floor together — a bigger textarea
        // is a taller one, not just a wider-set one.
        size: {
            xs: { textarea: { base: { fontSize: 'var(--text-xs)', minHeight: `calc(${fieldHeight('xs')} * 2)`, padding: 'var(--space-2xs) var(--space-xs)' } } },
            sm: { textarea: { base: { fontSize: 'var(--text-xs)', minHeight: `calc(${fieldHeight('sm')} * 2)`, padding: 'var(--space-xs) var(--space-sm)' } } },
            md: {},
            lg: { textarea: { base: { fontSize: 'var(--text-md)', minHeight: `calc(${fieldHeight('lg')} * 2)`, padding: 'var(--space-md) var(--space-lg)' } } },
            xl: { textarea: { base: { fontSize: 'var(--text-lg)', minHeight: `calc(${fieldHeight('xl')} * 2)`, padding: 'var(--space-lg) var(--space-xl)' } } },
        },
    },
    // lynx (signalxjs/lynx#1205): lynx-zero renders the part as a view (the
    // box, whose state classes repaint) around the native field, which wears
    // the part's base class as its text face. So the ink and the placeholder
    // are explicit here — `color: inherit` and `::placeholder` never reach a
    // native widget — and the web's `:hover` border and outline ring become
    // the lynx focus ring in the root's accent (signalxjs/lynx#1163).
    //
    // The floor is one flat `calc(var(--size-field) * n)` per size
    // (signalxjs/lynx#1219): the shared `calc(fieldHeight * 2)` nests a
    // calc() in a calc(), and on device the box never took it — an empty
    // textarea sat one line tall.
    //
    // The focus ring is NOT `lynxFocusRing`'s two stacked outset shadows
    // (signalxjs/lynx#1220). Lynx iOS re-inserts a view's outset shadow
    // layers at a stale index whenever it re-lays the view out
    // (`LynxBackgroundManager.updateShadow` reads the sublayer count before
    // removing the old layers), which reverses their stacking: the 4px ring
    // lands on top of the 2px gap and paints one solid band. A fixed-height
    // box never re-lays out; this auto-height one does, as its native field
    // measures and grows. So the ring is spelled with one outset shadow and
    // inset shadows, which paint areas the outset never reaches: the ring
    // just outside the box, the box's own border repainted as the base-100
    // gap, and the hairline redrawn inside it by the edge inset's spread, in the
    // edge colour (`--textarea-edge`, the error colour while invalid). The
    // gap is the border's width instead of the web's 2px.
    //
    // Android paints inset shadows OVER the border, where iOS paints them
    // under it (signalxjs/lynx#1230): the base-100 border vanished and the
    // whole 2px inset showed as a grey band against the ring. So the gap is
    // also drawn as a 1px base-100 inset stacked above the edge inset. On
    // Android that inset is the gap. On iOS the border already covers it,
    // whichever order the layers end up in, so iOS paints as before.
    targets: {
        lynx: {
            parts: {
                textarea: {
                    base: {
                        color: 'var(--color-base-content)',
                        '-x-placeholder-color': textFieldPlaceholder,
                        '--textarea-edge': 'var(--color-base-300)',
                        minHeight: textareaFloor('md'),
                    },
                    states: {
                        invalid: { '--textarea-edge': 'var(--color-error)' },
                        'focus-visible': {
                            outline: 'none',
                            borderColor: 'var(--color-base-100)',
                            boxShadow: '0 0 0 2px var(--textarea-accent), '
                                // The gap: the border's width in base-100,
                                // for Android, which paints this over the border.
                                + 'inset 0 0 0 1px var(--color-base-100), '
                                // Twice the border (1px in every shipped
                                // theme): the inner half shows as the hairline.
                                + 'inset 0 0 0 2px var(--textarea-edge)',
                        },
                    },
                },
            },
            variants: {
                size: {
                    xs: { textarea: { base: { minHeight: textareaFloor('xs') } } },
                    sm: { textarea: { base: { minHeight: textareaFloor('sm') } } },
                    lg: { textarea: { base: { minHeight: textareaFloor('lg') } } },
                    xl: { textarea: { base: { minHeight: textareaFloor('xl') } } },
                },
            },
        },
    },
};

// ── Content tier (#311) ───────────────────────────────────────────────────
/**
 * daisy "card" flavor: `bg-base-100` on a `rounded-box` with a real shadow —
 * daisy's card IS elevated where zero-basic's is not, and `card-body` carries
 * the padding rather than the card.
 */
export const card: RecipeInput = {
    component: 'card',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--card-pad': 'The card padding.',
        },
    },
    tokens: { '--card-pad': 'var(--space-xl)' },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                borderRadius: 'var(--radius-box)',
                boxShadow: 'var(--shadow-md)',
                overflow: 'hidden',
            },
        },
        /**
         * Media (#302) — daisy's `card > figure`: a centred flex box, flush
         * to the card's edges, the image filling it.
         */
        media: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0',
                inlineSize: '100%',
                objectFit: 'cover',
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
                '&:first-child': { borderStartStartRadius: 'var(--radius-box)', borderStartEndRadius: 'var(--radius-box)' },
                '&:last-child': { borderEndStartRadius: 'var(--radius-box)', borderEndEndRadius: 'var(--radius-box)' },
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
                fontSize: 'var(--text-lg)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        description: {
            base: {
                margin: '0',
                fontSize: 'var(--text-sm)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
            },
        },
        body: {
            base: { padding: 'var(--card-pad)', fontSize: 'var(--text-sm)', lineHeight: 'var(--leading-normal)' },
        },
        footer: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 'var(--space-md)',
                padding: '0 var(--card-pad) var(--card-pad)',
            },
        },
    },
    variants: {
        // daisy's card has no colour of its own; the accent lands on the top
        // rule, which is how `card-bordered` reads with a role applied.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            borderTop: `calc(var(--border) * 3) solid var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--card-pad': 'var(--space-sm)' } } },
            sm: { root: { base: { '--card-pad': 'var(--space-md)' } } },
            md: {},
            lg: { root: { base: { '--card-pad': 'var(--space-2xl)' } } },
            xl: { root: { base: { '--card-pad': 'var(--space-2xl)' } } },
        },
    },
    targets: {
        lynx: {
            parts: {
                // The root does not clip on lynx: a clipping layer takes its
                // own shadow with it on iOS, and the card's elevation is the
                // daisy look. The media band rounds its own corners instead
                // (below), which is all the clip was for.
                root: { base: { overflow: 'visible' } },
                // `inline-size` has no lynx spelling; the image selector and
                // the `:first-child` / `:last-child` corners are dropped (no
                // child or structural pseudo-classes). The band clips its
                // own content, so an `<image>` inside it takes the corners.
                media: { base: { width: '100%', overflow: 'hidden' } },
                // A lynx view is a column unless told otherwise.
                footer: { base: { flexDirection: 'row' } },
            },
            // The corners the media band shares with the card
            // (signalxjs/lynx#1235). Lynx has no `:first-child` or
            // `:last-child`, so lynx-zero stamps the band itself from its
            // mount order among the card's bands, as `data-mod-first` /
            // `data-mod-last` (the `zx-m-first` / `zx-m-last` classes). They
            // are a lynx-zero rendering detail, not modifiers an author sets,
            // so they are not declared in the vocabulary and are styled from
            // raw lynx css (toggle-group's join ends are the precedent).
            css: `
.zx-card__media.zx-m-first {
    border-top-left-radius: var(--radius-box);
    border-top-right-radius: var(--radius-box);
}
.zx-card__media.zx-m-last {
    border-bottom-left-radius: var(--radius-box);
    border-bottom-right-radius: var(--radius-box);
}
`,
        },
    },
};

/**
 * daisy "alert" flavor: the role's soft tint edge to edge, its ink for the
 * words, and a rounded-box corner. The text ink is `roleInk`, the same
 * on-tint mix daisy's own alerts use and the one the token validator has
 * already measured — NOT the role at full strength, which is a fill.
 */
export const alert: RecipeInput = {
    component: 'alert',
    tokens: {
        '--alert-tint': 'var(--color-info-soft)',
        '--alert-ink': 'var(--color-base-content)',
    },
    parts: {
        root: {
            base: {
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto',
                alignItems: 'center',
                gap: 'var(--space-sm) var(--space-md)',
                background: 'var(--alert-tint)',
                color: 'var(--color-base-content)',
                borderRadius: 'var(--radius-box)',
                padding: 'var(--space-md) var(--space-lg)',
            },
            states: { open: {}, closed: {} },
        },
        icon: {
            base: {
                gridRow: '1 / span 2',
                display: 'inline-flex',
                alignItems: 'center',
                color: 'var(--alert-ink)',
                fontSize: 'var(--text-lg)',
                lineHeight: 'var(--leading-none)',
            },
        },
        title: {
            base: {
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        description: {
            base: {
                gridColumn: '2',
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
                borderRadius: 'var(--radius-selector)',
                padding: 'var(--space-2xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'color-mix(in oklab, var(--color-base-content) 10%, transparent)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': {
                    background: 'color-mix(in oklab, var(--color-base-content) 18%, transparent)',
                },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--alert-tint': `var(--color-${c}-soft)`,
            '--alert-ink': roleInk(c),
        } } }])),
        size: {
            xs: { root: { base: { padding: 'var(--space-2xs) var(--space-sm)' } } },
            sm: { root: { base: { padding: 'var(--space-xs) var(--space-md)' } } },
            md: {},
            lg: { root: { base: { padding: 'var(--space-lg) var(--space-xl)' } } },
            xl: { root: { base: { padding: 'var(--space-xl) var(--space-2xl)' } } },
        },
    },
    targets: {
        // No grid on lynx (signalxjs/lynx#1075, #1235): the web's three
        // columns (the icon over both rows | the title over the description
        // | the close button) are rebuilt as a flex column with the icon and
        // the close button placed absolutely — the toast's close pin is the
        // precedent. The padding moves onto two properties so the icon and
        // the close button can follow it per size.
        lynx: {
            tokens: {
                '--alert-pad-y': 'var(--space-md)',
                '--alert-pad-x': 'var(--space-lg)',
            },
            parts: {
                root: {
                    base: {
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'stretch',
                        gap: 'var(--space-sm)',
                        position: 'relative',
                        boxSizing: 'border-box',
                        padding: 'var(--alert-pad-y) var(--alert-pad-x)',
                    },
                },
                // The icon column: a --text-xl slot at the padding edge,
                // centred over the alert's height (the web's two-row span).
                icon: {
                    base: {
                        position: 'absolute',
                        left: 'var(--alert-pad-x)',
                        top: '0',
                        bottom: '0',
                        width: 'var(--text-xl)',
                        display: 'flex',
                        justifyContent: 'center',
                    },
                },
                // Pinned top-right, its glyph on the padding edge. `inherit`
                // is spelled as the root's own ink. A square chip, the
                // glyph centred in it: the web's `line-height: 1` + 2xs
                // padding make an almost-square box, but lynx does not carry
                // the line-height into the glyph's `<text>`, so the padded
                // box was a narrow × in a tall line — a 14 × 20pt pill whose
                // press wash and focus ring drew as vertical ovals
                // (signalxjs/lynx#1253). The box is sized outright instead.
                close: {
                    base: {
                        position: 'absolute',
                        top: 'calc(var(--alert-pad-y) - var(--space-2xs))',
                        right: 'calc(var(--alert-pad-x) - var(--space-2xs))',
                        color: 'var(--color-base-content)',
                        fontSize: 'var(--text-md)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxSizing: 'border-box',
                        padding: '0',
                        width: 'calc(var(--text-md) + var(--space-2xs) * 2)',
                        height: 'calc(var(--text-md) + var(--space-2xs) * 2)',
                    },
                    states: lynxFocus({ gap: 'var(--alert-tint)' }),
                },
            },
            variants: {
                size: {
                    xs: { root: { base: { '--alert-pad-y': 'var(--space-2xs)', '--alert-pad-x': 'var(--space-sm)' } } },
                    sm: { root: { base: { '--alert-pad-y': 'var(--space-xs)', '--alert-pad-x': 'var(--space-md)' } } },
                    lg: { root: { base: { '--alert-pad-y': 'var(--space-lg)', '--alert-pad-x': 'var(--space-xl)' } } },
                    xl: { root: { base: { '--alert-pad-y': 'var(--space-xl)', '--alert-pad-x': 'var(--space-2xl)' } } },
                },
            },
            // The title and description keep clear of the icon column and
            // the close button's corner. Lynx has no `:has()`, so lynx-zero
            // stamps what the alert renders onto both text parts, as
            // `data-mod-with-icon` / `data-mod-with-close` (the
            // `zx-m-with-icon` / `zx-m-with-close` classes) — a lynx-zero
            // rendering detail like toggle-group's join ends, styled from raw
            // lynx css.
            css: `
.zx-alert__title.zx-m-with-icon {
    margin-left: calc(var(--text-xl) + var(--space-md));
}
.zx-alert__description.zx-m-with-icon {
    margin-left: calc(var(--text-xl) + var(--space-md));
}
.zx-alert__title.zx-m-with-close {
    margin-right: calc(var(--text-md) + var(--space-md));
}
.zx-alert__description.zx-m-with-close {
    margin-right: calc(var(--text-md) + var(--space-md));
}
`,
        },
    },
};

/**
 * EmptyState (zero#131) — daisy has no empty-state component; this is the
 * `hero`-content idiom at card scale: a centred column on the base-200
 * surface with the box radius, the icon in the role's ink and the surface
 * in its soft tint when a tone is given.
 */
export const emptyState: RecipeInput = {
    component: 'empty-state',
    hooks: {
        properties: {
            '--empty-accent': 'The icon ink.',
            '--empty-tint': 'The surface fill.',
        },
    },
    tokens: {
        '--empty-accent': 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
        '--empty-tint': 'var(--color-base-200)',
    },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-2xl) var(--space-xl)',
                background: 'var(--empty-tint)',
                color: 'var(--color-base-content)',
                borderRadius: 'var(--radius-box)',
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
            base: {
                margin: '0',
                fontSize: 'var(--text-lg)',
                fontWeight: 'var(--weight-bold)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        description: {
            base: {
                maxInlineSize: '36ch',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-normal)',
                color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
            },
        },
        actions: {
            base: {
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 'var(--space-sm)',
                marginBlockStart: 'var(--space-sm)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--empty-accent': roleInk(c),
            '--empty-tint': `var(--color-${c}-soft)`,
        } } }])),
        size: {
            xs: { root: { base: { padding: 'var(--space-md)', gap: 'var(--space-2xs)' } }, icon: { base: { fontSize: 'var(--text-xl)' } }, title: { base: { fontSize: 'var(--text-sm)' } }, description: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { padding: 'var(--space-lg)', gap: 'var(--space-xs)' } }, icon: { base: { fontSize: 'var(--text-2xl)' } }, title: { base: { fontSize: 'var(--text-md)' } }, description: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { padding: 'calc(var(--space-2xl) * 1.5) var(--space-2xl)', gap: 'var(--space-md)' } }, icon: { base: { fontSize: 'var(--text-2xl)' } }, title: { base: { fontSize: 'var(--text-xl)' } }, description: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { padding: 'calc(var(--space-2xl) * 2) var(--space-2xl)', gap: 'var(--space-lg)' } }, icon: { base: { fontSize: 'var(--text-2xl)' } }, title: { base: { fontSize: 'var(--text-2xl)' } }, description: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
    // signalxjs/lynx#1236 — the lynx replacements for what the shared
    // sections cannot say there.
    targets: {
        lynx: {
            parts: {
                // Physical margins: Android resolves no logical margin
                // (signalxjs/lynx#1084).
                icon: { base: { marginBottom: 'var(--space-xs)' } },
                // Title and description are lynx `<text>`: a view's
                // `text-align` and `color` do not reach one unless the app
                // turned CSS inheritance on, so each states its own ink and
                // centring. The web's 36ch measure becomes the root's width:
                // `ch` is unmeasured on lynx.
                title: { base: { color: 'var(--color-base-content)', textAlign: 'center' } },
                description: { base: { textAlign: 'center', maxInlineSize: '100%' } },
                actions: { base: { flexDirection: 'row', marginTop: 'var(--space-sm)' } },
            },
        },
    },
};

/**
 * daisy "badge" flavor: a fully-rounded pill with a hairline, filled by the
 * role. No `variant` — the repo-wide decision (#175) holds everywhere except
 * zero-basic's badge, which narrows its own vocabulary through `tokens.scopes`
 * to prove the mechanism.
 */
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
        '--badge-dot': 'currentColor',
        '--badge-dot-ring': 'currentColor',
        '--badge-fill': 'var(--color-base-200)',
        '--badge-ink': 'var(--color-base-content)',
    },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.375em',
                background: 'var(--badge-fill)',
                color: 'var(--badge-ink)',
                border: 'var(--border) solid transparent',
                // daisy badges are pills; a large radius rather than 9999px so
                // a square-cornered theme can still say so through the token.
                borderRadius: 'var(--radius-selector)',
                padding: 'var(--space-2xs) var(--space-lg)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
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
                    animation: 'zero-daisy-badge-pulse 1.6s ease-out infinite',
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
            xs: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-sm)' } } },
            sm: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-md)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-2xs) var(--space-lg)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-xs) var(--space-xl)' } } },
        },
    },    keyframes: {
        'zero-daisy-badge-pulse': 'from { box-shadow: 0 0 0 0 color-mix(in oklch, var(--badge-dot) 45%, transparent); } to { box-shadow: 0 0 0 0.5em transparent; }',
    },
    /**
     * Lynx (signalxjs/lynx#1234). The dot's `currentColor` never resolves
     * there (lynx#1079), so the uncoloured dot and its ring take the pill's
     * ink token, the value `currentColor` names on the web. The running halo
     * and pulse mix the recipe-local `--badge-dot`, which cannot bake, so the
     * halo is its own token mixed from each role's `--color-*` (baked per
     * theme) and the pulse breathes opacity instead of the halo's spread.
     * `inline-size`/`block-size` do not resolve on lynx (lynx#1145): the dot
     * is sized physically. A lynx view has no inline formatting context, so
     * the pill is content-sized with an explicit row (lynx#1165), and its
     * hairline and the dot's ring are longhands (lynx#1161/#1162).
     */
    targets: {
        lynx: {
            tokens: {
                '--badge-dot': 'var(--badge-ink)',
                '--badge-dot-ring': 'var(--badge-ink)',
                '--badge-dot-halo': 'color-mix(in oklch, var(--color-base-content) 35%, transparent)',
            },
            parts: {
                root: {
                    base: {
                        ...lynxBtnFit,
                        flexDirection: 'row',
                        border: '0 solid transparent',
                        ...lynxSides('border{}Width', 'var(--border)'),
                    },
                },
                dot: {
                    base: {
                        display: 'flex',
                        width: '0.5em',
                        height: '0.5em',
                        flexShrink: '0',
                        border: '0 solid transparent',
                        ...lynxSides('border{}Width', '0.1em'),
                        ...lynxSides('border{}Color', 'var(--badge-dot-ring)'),
                    },
                    states: {
                        running: {
                            boxShadow: '0 0 0 0.2em var(--badge-dot-halo)',
                            animation: 'zero-daisy-badge-pulse 1.6s ease-in-out infinite',
                        },
                    },
                },
            },
            variants: {
                color: Object.fromEntries(ROLES.map((c) => [c, {
                    dot: { base: { '--badge-dot-halo': `color-mix(in oklch, var(--color-${c}) 35%, transparent)` } },
                }])),
            },
            keyframes: {
                'zero-daisy-badge-pulse': 'from, to { opacity: 1; } 50% { opacity: 0.45; }',
            },
        },
    },
};

/** daisy "divider": the base-300 rule, thickening with the ramp. */
export const divider: RecipeInput = {
    component: 'divider',
    tokens: { '--divider-ink': 'var(--color-base-300)', '--divider-thickness': 'var(--border)' },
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
                // daisy's `divider` text: the content colour, the rule
                // stopping a gap short of it on either side.
                flex: 'none',
                paddingInline: 'var(--space-md)',
                fontSize: 'var(--text-sm)',
                whiteSpace: 'nowrap',
                color: 'var(--color-base-content)',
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
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--divider-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--divider-thickness': 'var(--border)' } } },
            sm: { root: { base: { '--divider-thickness': 'var(--border)' } } },
            md: {},
            lg: { root: { base: { '--divider-thickness': 'calc(var(--border) * 2)' } } },
            xl: { root: { base: { '--divider-thickness': 'calc(var(--border) * 3)' } } },
        },
    },
    targets: {
        lynx: {
            // `auto` behind a custom property, so the labelled root's size
            // is var-bearing too and can beat the var-bearing line thickness
            // below (lynx expands var() declarations after the cascade,
            // signalxjs/lynx#1161).
            tokens: { '--divider-fit': 'auto' },
            parts: {
                // Lynx drops the ::before/::after segments the rule is drawn
                // with above, which left the lynx divider with no line and,
                // since only those rules read `--divider-thickness`, no size
                // ramp either (#375). There the root itself is the line, as
                // it was before the segments (#356): filled with the ink and
                // one thickness across.
                root: {
                    base: { background: 'var(--divider-ink)' },
                    selectors: {
                        '&[data-orientation="horizontal"]': { blockSize: 'var(--divider-thickness)' },
                        '&[data-orientation="vertical"]': { inlineSize: 'var(--divider-thickness)' },
                    },
                },
                // The label's inset, physical (Android resolves no logical
                // padding, signalxjs/lynx#1084), and flush on the side its
                // placement gave up. Lynx has no descendant combinator from
                // the root, so lynx-zero stamps the root's orientation on the
                // label itself; vertical, the inset turns to the block axis.
                // Every zero is spelled through var() so it beats the
                // var-bearing inset (signalxjs/lynx#1161).
                label: {
                    base: {
                        paddingLeft: 'var(--space-md)',
                        paddingRight: 'var(--space-md)',
                    },
                    selectors: {
                        '&[data-placement="start"]': { paddingLeft: 'calc(var(--space-md) * 0)' },
                        '&[data-placement="end"]': { paddingRight: 'calc(var(--space-md) * 0)' },
                        '&[data-orientation="vertical"]': {
                            paddingLeft: 'calc(var(--space-md) * 0)',
                            paddingRight: 'calc(var(--space-md) * 0)',
                            paddingTop: 'var(--space-sm)',
                            paddingBottom: 'var(--space-sm)',
                        },
                        '&[data-orientation="vertical"][data-placement="start"]': { paddingTop: 'calc(var(--space-sm) * 0)' },
                        '&[data-orientation="vertical"][data-placement="end"]': { paddingBottom: 'calc(var(--space-sm) * 0)' },
                    },
                },
            },
            // A labelled divider (signalxjs/lynx#1236). With no pseudo-
            // elements, lynx-zero draws the rule's two segments as views
            // carrying the root's own line classes plus `zx-m-segment` —
            // so each paints this recipe's line, ink and thickness ramp — and
            // leaves out the one on the label's placed side (the web's
            // `:has(> [data-placement])::before { display: none }`). The root
            // holding them is stamped `zx-m-labelled` and stops being a line:
            // no fill, its cross size following the label, a row when
            // horizontal. Both are lynx-zero rendering details, not
            // modifiers an author sets, so they are styled from raw lynx css
            // (the toggle-group join ends' reasoning). A segment centres
            // itself on the label (signalxjs/lynx#1272): it carries the
            // root's `align-self: stretch`, and a stretched item with a
            // definite thickness lands at cross-start on lynx — the top of
            // the label row, not the middle daisy's rules sit on.
            css: `
.zx-divider__root.zx-m-labelled {
    --divider-ink: transparent;
}
.zx-divider__root.zx-m-labelled.zx-o-horizontal {
    flex-direction: row;
    block-size: var(--divider-fit);
}
.zx-divider__root.zx-m-labelled.zx-o-vertical {
    inline-size: var(--divider-fit);
}
.zx-divider__root.zx-m-segment {
    flex: 1 1 0;
    align-self: center;
}
.zx-divider__root.zx-m-segment.zx-o-horizontal {
    min-width: 0;
}
.zx-divider__root.zx-m-segment.zx-o-vertical {
    min-height: 0;
}
`,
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
    tokens: { '--skeleton-fill': 'var(--color-base-300)' },
    parts: {
        root: {
            base: { borderRadius: 'var(--radius-box)' },
            states: {
                // daisy's skeleton is a PULSE rather than a sweep — an opacity
                // loop on a flat fill, which is also why its reduced-motion
                // fallback is the fill at rest and nothing else changes.
                loading: {
                    color: 'transparent',
                    background: 'var(--skeleton-fill)',
                    animation: 'zero-daisyui-skeleton 1.6s ease-in-out infinite',
                    userSelect: 'none',
                    pointerEvents: 'none',
                },
                loaded: {},
            },
            at: {
                'reduced-motion': { states: { loading: { animation: 'none' } } },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--skeleton-fill': `color-mix(in oklab, var(--color-${c}) 20%, var(--color-base-300))`,
        } } }])),
        size: {
            xs: { root: { base: { borderRadius: 'var(--radius-selector)' } } },
            sm: { root: { base: { borderRadius: 'var(--radius-selector)' } } },
            md: {},
            lg: { root: { base: { borderRadius: 'var(--radius-box)' } } },
            xl: { root: { base: { borderRadius: 'var(--radius-box)' } } },
        },
    },
    keyframes: {
        'zero-daisyui-skeleton': 'from, to { opacity: 1; } 50% { opacity: 0.55; }',
    },
    // signalxjs/lynx#1237. The pulse is an opacity loop on the part itself —
    // no pseudo-element, so it carries as is; only its keyframes are
    // restated as three plain stops, not the `from, to` selector list. The
    // reduced-motion stop cannot follow: lynx emits no `@media`.
    targets: {
        lynx: {
            keyframes: {
                'zero-daisyui-skeleton': '0% { opacity: 1; } 50% { opacity: 0.55; } 100% { opacity: 1; }',
            },
        },
    },
};

/**
 * daisy "loading-spinner": the ring, with one quadrant in the role's ink.
 * Sized on daisy's `loading-*` ramp — `--size-selector * 4…8` (16–32px), md
 * the `loading` default of `* 6` (signalxjs/lynx#1237: the ramp was
 * `--size-field * 0.35…0.9`, a 2px box that the 2px border swallowed).
 */
export const spinner: RecipeInput = {
    component: 'spinner',
    tokens: {
        '--spinner-size': 'calc(var(--size-selector) * 6)',
        '--spinner-ink': 'var(--color-primary)',
        '--spinner-track': 'var(--color-base-300)',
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
                animation: 'zero-daisyui-spin 0.7s linear infinite',
            },
            at: { 'reduced-motion': { base: { animation: 'none' } } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--spinner-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--spinner-size': 'calc(var(--size-selector) * 4)' } } },
            sm: { root: { base: { '--spinner-size': 'calc(var(--size-selector) * 5)' } } },
            md: {},
            lg: { root: { base: { '--spinner-size': 'calc(var(--size-selector) * 7)' } } },
            xl: { root: { base: { '--spinner-size': 'calc(var(--size-selector) * 8)' } } },
        },
    },
    keyframes: { 'zero-daisyui-spin': 'to { transform: rotate(360deg); }' },
    // signalxjs/lynx#1237 — the ring in physical spellings. The logical box
    // size and `border-block-start-color` are not lynx's; the ring is
    // restated as longhands, because a var-bearing `border` shorthand
    // expands after the cascade and would repaint the head in the track
    // colour (signalxjs/lynx#1161). A flex box, since `inline-block` is not a
    // lynx display value, that keeps its size in a row. The reduced-motion
    // stop cannot follow: lynx emits no `@media`.
    targets: {
        lynx: {
            parts: {
                root: {
                    base: {
                        display: 'flex',
                        flexShrink: '0',
                        width: 'var(--spinner-size)',
                        height: 'var(--spinner-size)',
                        border: '0 solid transparent',
                        borderStyle: 'solid',
                        ...lynxSides('border{}Width', 'calc(var(--border) * 2)'),
                        ...lynxSides('border{}Color', 'var(--spinner-track)', ['Right', 'Bottom', 'Left']),
                        borderTopColor: 'var(--spinner-ink)',
                    },
                },
            },
        },
    },
};

// ── The content-tier sweep (#334) ─────────────────────────────────────────
/** daisy kbd: the raised base-200 cap with the doubled bottom edge. */
export const kbd: RecipeInput = {
    component: 'kbd',
    tokens: { '--kbd-fill': 'var(--color-base-200)', '--kbd-ink': 'var(--color-base-content)' },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: '1.75em',
                // daisy's .0625rem/.4375rem, restated as the ramp steps they
                // already are once the cap's own border is absorbed: the OUTER
                // box lands on 2xs/md, so the cap rides the ramp under a density
                // override while keeping daisy's painted size exactly at 1px.
                padding: 'calc(var(--space-2xs) - var(--border)) calc(var(--space-md) - var(--border))',
                background: 'var(--kbd-fill)',
                color: 'var(--kbd-ink)',
                border: 'var(--border) solid var(--color-base-300)',
                borderBlockEndWidth: 'calc(var(--border) * 2)',
                borderRadius: 'var(--radius-field)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-normal)',
                whiteSpace: 'nowrap',
            },
        },
    },
    variants: {
        // The badge pairing: the cap takes the role's fill, the ink its
        // validated `-content` partner.
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--kbd-fill': `var(--color-${c})`,
            '--kbd-ink': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-xs)', minInlineSize: '1.5em' } } },
            sm: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-sm)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-2xs) var(--space-md)' } } },
            xl: { root: { base: { fontSize: 'var(--text-md)', padding: 'var(--space-xs) var(--space-lg)' } } },
        },
    },
    /**
     * Lynx (signalxjs/lynx#1234). `min-inline-size` and the logical bottom
     * edge do not resolve on lynx (lynx#1145, #1084), so the cap's floor is
     * a physical `min-width` and its doubled bottom edge a physical
     * longhand; the whole hairline is longhands so a var-bearing shorthand
     * cannot expand over the thicker edge (lynx#1161/#1162). A lynx view has
     * no inline formatting context: the cap is content-sized with an
     * explicit row (lynx#1165).
     */
    targets: {
        lynx: {
            parts: {
                root: {
                    base: {
                        ...lynxBtnFit,
                        flexDirection: 'row',
                        minWidth: '1.75em',
                        border: '0 solid transparent',
                        ...lynxSides('border{}Width', 'var(--border)', ['Top', 'Right', 'Left']),
                        borderBottomWidth: 'calc(var(--border) * 2)',
                        ...lynxSides('border{}Color', 'var(--color-base-300)'),
                        // The web's monospace cap comes from the browser's
                        // UA style for `<kbd>`, not the recipe; lynx has no
                        // UA sheet, so the face is spelled here
                        // (signalxjs/lynx#1254). Concrete names, not a
                        // token: iOS Lynx walks the list with
                        // `UIFont fontWithName:` (Menlo ships on iOS, the
                        // CSS generics do not resolve there), and
                        // `monospace` serves the lynx web target.
                        fontFamily: 'Menlo, monospace',
                    },
                },
            },
            variants: {
                size: { xs: { root: { base: { minWidth: '1.5em' } } } },
            },
        },
    },
};

/**
 * daisy status: the dot with the soft halo ring daisy draws around it —
 * spelled as a border in the ink's own colour so the mark survives
 * `forced-colors`, with the halo as an outer box-shadow that may drop there
 * without taking the dot with it.
 */
export const status: RecipeInput = {
    component: 'status',
    tokens: {
        '--status-ink': 'var(--color-base-content)',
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
                borderRadius: '9999px',
                boxShadow: '0 0 0 calc(var(--status-size) / 4) color-mix(in oklch, var(--status-ink) 25%, transparent)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--status-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--status-size': 'calc(var(--size-selector) * 1.5)' } } },
            sm: { root: { base: { '--status-size': 'calc(var(--size-selector) * 2)' } } },
            md: {},
            lg: { root: { base: { '--status-size': 'calc(var(--size-selector) * 3)' } } },
            xl: { root: { base: { '--status-size': 'calc(var(--size-selector) * 3.5)' } } },
        },
    },
    /**
     * Lynx (signalxjs/lynx#1234). The halo mixes the recipe-local
     * `--status-ink`, which cannot bake, so it is its own token mixed from
     * each role's `--color-*` (baked per theme). `inline-size`/`block-size`
     * do not resolve on lynx (lynx#1145): the dot is sized physically, and
     * it is a flex box rather than an inline-block the engine has no
     * formatting context for.
     */
    targets: {
        lynx: {
            tokens: {
                '--status-halo': 'color-mix(in oklch, var(--color-base-content) 25%, transparent)',
            },
            parts: {
                root: {
                    base: {
                        display: 'flex',
                        flexShrink: '0',
                        width: 'var(--status-size)',
                        height: 'var(--status-size)',
                        boxShadow: '0 0 0 calc(var(--status-size) / 4) var(--status-halo)',
                    },
                },
            },
            variants: {
                color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
                    '--status-halo': `color-mix(in oklch, var(--color-${c}) 25%, transparent)`,
                } } }])),
            },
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
    // The corner slots, restated physically: logical inset spellings and the
    // standalone `translate` property resolve on iOS but not on Android
    // (measured, signalxjs/lynx#1084), so the emitter refuses them. Physical
    // anchors plus `transform: translate()` are proven on both platforms,
    // and physical is the lynx target's norm — no RTL flow there, so the
    // hand-flipped RTL rules above have nothing to engage with either.
    targets: {
        lynx: {
            parts: {
                item: {
                    selectors: {
                        '&[data-placement="top-start"]': { top: '0', left: '0', transform: 'translate(-50%, -50%)' },
                        '&[data-placement="top"]': { top: '0', left: '50%', transform: 'translate(-50%, -50%)' },
                        '&[data-placement="top-end"]': { top: '0', right: '0', transform: 'translate(50%, -50%)' },
                        '&[data-placement="start"]': { top: '50%', left: '0', transform: 'translate(-50%, -50%)' },
                        '&[data-placement="end"]': { top: '50%', right: '0', transform: 'translate(50%, -50%)' },
                        '&[data-placement="bottom-start"]': { bottom: '0', left: '0', transform: 'translate(-50%, 50%)' },
                        '&[data-placement="bottom"]': { bottom: '0', left: '50%', transform: 'translate(-50%, 50%)' },
                        '&[data-placement="bottom-end"]': { bottom: '0', right: '0', transform: 'translate(50%, 50%)' },
                    },
                },
            },
        },
    },
};

/** daisy stats: the rounded base-100 panel with rule-thin item joins. */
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
                border: 'var(--border) solid var(--color-base-200)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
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
                    borderInlineStart: 'var(--border) solid var(--color-base-200)',
                },
                '&[data-orientation="vertical"] + &': {
                    borderBlockStart: 'var(--border) solid var(--color-base-200)',
                },
            },
        },
        title: {
            base: {
                gridColumn: '1',
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklch, var(--color-base-content) 70%, transparent)',
            },
        },
        value: {
            base: {
                gridColumn: '1',
                // A figure is read whole: `$12 930` never breaks at its space.
                whiteSpace: 'nowrap',
                fontSize: 'var(--text-2xl)',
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
        // readable ink: measured by the text matrix once the item re-carried
        // the axis (#161), light warning is 1.76:1 and dark neutral 1.26:1
        // on base-100. `roleInk` is the shared answer for a role used as ink
        // (a per-role share of the role over base-content, which flips with
        // the scheme), the same one the field and button text use.
        color: Object.fromEntries(ROLES.map((c) => [c, { item: { base: {
            '--stats-accent': roleInk(c),
        } } }])),
        size: {
            xs: { value: { base: { fontSize: 'var(--text-lg)' } } },
            sm: { value: { base: { fontSize: 'var(--text-xl)' } } },
            md: {},
            lg: { value: { base: { fontSize: 'var(--text-3xl)' } } },
            xl: { value: { base: { fontSize: 'var(--text-3xl)' } } },
        },
    },
    // signalxjs/lynx#1236 — the lynx replacements for what the shared
    // sections cannot say there.
    targets: {
        lynx: {
            parts: {
                // A row unless vertical: a lynx flex container does not
                // default to one.
                root: { base: { flexDirection: 'row' } },
                // Lynx has no grid, so `display: grid` left the item in the
                // engine's default linear layout. The bands stack in a
                // centred column instead, and the figure is pinned to the
                // item's end edge (below). The padding as longhands, so the
                // `figure` rule below can widen one side by specificity (a
                // var-bearing `padding` shorthand would expand over it,
                // signalxjs/lynx#1161).
                item: {
                    base: {
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        position: 'relative',
                        padding: '0',
                        paddingTop: 'var(--space-lg)',
                        paddingBottom: 'var(--space-lg)',
                        paddingLeft: 'var(--space-xl)',
                        paddingRight: 'var(--space-xl)',
                    },
                    selectors: {
                        // The seams: lynx has no sibling combinator, so the
                        // web's `item + item` edge cannot be selected. Every
                        // item draws its leading seam and the `first`
                        // modifier takes it off the first (raw css below).
                        '&[data-orientation="horizontal"]': {
                            borderLeftWidth: 'var(--border)',
                            borderLeftStyle: 'solid',
                            borderLeftColor: 'var(--color-base-200)',
                        },
                        '&[data-orientation="vertical"]': {
                            borderTopWidth: 'var(--border)',
                            borderTopStyle: 'solid',
                            borderTopColor: 'var(--color-base-200)',
                        },
                    },
                },
                // The web's second grid column, spanning the three bands and
                // centred on them: pinned to the item's end edge, inside its
                // padding, and centred top to bottom.
                figure: {
                    base: {
                        position: 'absolute',
                        top: '0',
                        bottom: '0',
                        right: 'var(--space-xl)',
                        // The web centres the grid cell with align-self; the
                        // insets place it here.
                        alignSelf: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                    },
                },
            },
            // lynx-zero stamps the row's first item `zx-m-first` (mount
            // order; no `:first-child`) and an item holding a figure
            // `zx-m-figure`. Rendering details, not author modifiers, so raw
            // lynx css (the toggle-group join ends' reasoning). The first
            // item drops the leading seam, its zero width spelled through
            // var() to beat the var-bearing seam (signalxjs/lynx#1161). An
            // item with a figure keeps the figure's column clear: the
            // padding, the web's `--space-md` column gap, and a 2rem figure
            // (daisy's `stat-figure` holds a `size-8` icon or avatar).
            css: `
.zx-stats__item.zx-m-first.zx-o-horizontal {
    border-left-width: calc(var(--border) * 0);
}
.zx-stats__item.zx-m-first.zx-o-vertical {
    border-top-width: calc(var(--border) * 0);
}
.zx-stats__item.zx-m-figure {
    padding-right: calc(var(--space-xl) + var(--space-md) + 2rem);
}
`,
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

/** daisy timeline: the boxed content beside a dotted axis. */
export const timeline: RecipeInput = {
    component: 'timeline',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--timeline-accent': 'The marker and connector accent.',
            '--timeline-ring': 'The ring around a coloured marker — the role\'s -content ink (#94).',
            '--timeline-marker-size': 'The marker diameter.',
        },
    },
    tokens: {
        '--timeline-accent': 'var(--color-base-content)',
        // The coloured dot's ring (#94); uncoloured, it IS the dot.
        '--timeline-ring': 'var(--timeline-accent)',
        '--timeline-marker-size': 'calc(var(--size-selector) * 3)',
    },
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
                borderRadius: '9999px',
                background: 'var(--timeline-accent)',
                // A coloured dot is the role fill inside a RING in the role's
                // `-content` ink (#94): a light role on a light page, or a dark
                // one on a dark page, has no edge of its own, and a per-entry
                // tone is exactly the mark a reader has to find. One half of
                // the role's own pair clears 3:1 against the page (the contrast
                // audit measures every colour). With no colour the ring is the
                // fill — the same solid dot as before.
                border: 'calc(var(--timeline-marker-size) / 6) solid var(--timeline-ring)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0',
            },
            at: {
                // Forced colours strip the fill and keep the border, so the
                // border draws the whole dot there, as it always did.
                'forced-colors': { base: { borderWidth: 'calc(var(--timeline-marker-size) / 2)' } },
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
                background: 'var(--color-base-300)',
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
                margin: 'var(--space-xs) var(--space-md)',
                padding: 'var(--space-xs) var(--space-md)',
                fontSize: 'var(--text-sm)',
                border: 'var(--border) solid var(--color-base-200)',
                borderRadius: 'var(--radius-box)',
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
        // Title and description (#302): daisy's timeline-box leads with a
        // bold line; the detail under it in the card description's ink.
        title: { base: { display: 'block', margin: '0', fontWeight: 'var(--weight-semibold)', lineHeight: 'var(--leading-tight)' } },
        description: { base: { display: 'block', margin: '0', marginBlockStart: 'var(--space-2xs)', color: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)' } },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { marker: { base: {
            '--timeline-accent': `var(--color-${c})`,
            '--timeline-ring': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 2)' } }, content: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 2.5)' } }, content: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 3.5)' } }, content: { base: { fontSize: 'var(--text-md)' } } },
            xl: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 4)' } }, content: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
    /**
     * Lynx has no grid, and it does not resolve `inline-size`/`block-size`:
     * the item fell back to the engine's default layout and the marker,
     * sized only logically, stretched into a pill (signalxjs/lynx#1145).
     *
     * The item is a wrapping flex row instead. Vertical: line one is the
     * marker beside its content (start-side content ordered before the
     * marker), and the connector takes line two by itself (`flex-basis:
     * 100%`), drawn as a left border under the marker's centre, which is the
     * web's row-2 segment. Horizontal: line one is the marker with the
     * connector running on to the item's end, and the content wraps under it
     * (start-side content above). Content grows from a zero basis, so long
     * text never wraps onto its own line.
     *
     * The web collapses the start track when no item has start-side content
     * (`:has()`); lynx has no such test. The vertical connector sits under a
     * marker at the item's start edge, which is where the marker is unless
     * that item has start-side content: an alternating vertical timeline is
     * web-only for now.
     */
    targets: {
        lynx: {
            parts: {
                item: { base: { display: 'flex', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } },
                marker: {
                    base: {
                        width: 'var(--timeline-marker-size)',
                        height: 'var(--timeline-marker-size)',
                        flexGrow: '0',
                        flexShrink: '0',
                    },
                },
                connector: {
                    selectors: {
                        '&[data-orientation="vertical"]': {
                            flexGrow: '0',
                            flexShrink: '1',
                            flexBasis: '100%',
                            height: 'var(--space-lg)',
                            background: 'transparent',
                            borderLeftWidth: 'var(--border)',
                            borderLeftStyle: 'solid',
                            borderLeftColor: 'var(--color-base-300)',
                            marginLeft: 'calc(var(--timeline-marker-size) / 2 - var(--border) / 2)',
                        },
                        '&[data-orientation="horizontal"]': {
                            order: '1',
                            flexGrow: '1',
                            flexShrink: '1',
                            flexBasis: '0',
                            height: 'var(--border)',
                            minWidth: 'var(--space-lg)',
                        },
                    },
                },
                content: {
                    selectors: {
                        '&[data-orientation="vertical"][data-placement="start"]': {
                            order: '-1',
                            flexGrow: '1',
                            flexShrink: '1',
                            flexBasis: '0',
                        },
                        '&[data-orientation="vertical"][data-placement="end"]': {
                            flexGrow: '1',
                            flexShrink: '1',
                            flexBasis: '0',
                        },
                        '&[data-orientation="horizontal"][data-placement="start"]': {
                            order: '-1',
                            flexBasis: '100%',
                        },
                        '&[data-orientation="horizontal"][data-placement="end"]': {
                            order: '2',
                            flexBasis: '100%',
                        },
                    },
                },
            },
        },
    },
};

/** daisy chat: the classic bubble, colour-refilled per role. */
export const chat: RecipeInput = {
    component: 'chat',
    tokens: { '--chat-fill': 'var(--color-base-200)', '--chat-ink': 'var(--color-base-content)' },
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
                background: 'var(--chat-fill)',
                color: 'var(--chat-ink)',
                borderRadius: 'var(--radius-box)',
            },
            selectors: {
                '[data-scope="chat"][data-part="root"][data-placement="start"] > &': {
                    gridColumn: '2',
                    borderEndStartRadius: '0',
                },
                '[data-scope="chat"][data-part="root"][data-placement="end"] > &': {
                    gridColumn: '1',
                    borderEndEndRadius: '0',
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
    // Lynx (signalxjs/lynx#1276):
    // - the row's vertical padding, restated physically: logical spellings
    //   resolve on iOS but not on Android (measured, signalxjs/lynx#1084), so
    //   the emitter refuses them;
    // - lynx has no grid, so the row is a flex column (header, bubble,
    //   footer), gathered to the placement's side. The avatar leaves the
    //   flow: lynx-zero pins it to the row's bottom corner and reserves its
    //   measured width beside the column;
    // - the `[data-placement] > &` selectors have no class form on the
    //   parts (placement is the root's), so the bubble's square tail corner
    //   is raw lynx css, a descendant of the placed root — the shape the
    //   theme restatements are proven to match. Physical corners: lynx has
    //   no RTL flow.
    targets: {
        lynx: {
            parts: {
                root: {
                    base: {
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        paddingTop: 'var(--space-2xs)',
                        paddingBottom: 'var(--space-2xs)',
                    },
                    selectors: {
                        '&[data-placement="end"]': { alignItems: 'flex-end' },
                    },
                },
            },
            css: `
.zx-chat__root.zx-p-start .zx-chat__bubble {
    border-bottom-left-radius: 0;
}
.zx-chat__root.zx-p-end .zx-chat__bubble {
    border-bottom-right-radius: 0;
}
`,
        },
    },
};

/**
 * ChatLog — daisy's `bg-base-200 rounded-box` well that the chat bubbles
 * already sit in, scrolling; the jump trigger is a `btn btn-sm` pill in the
 * role's solid pair with daisy's `shadow-xs` and its 1px press sink, floated
 * over the rows by `position: sticky` at the box's foot. Its negative block
 * margin gives back the line it would take, so appearing moves no row.
 */
export const chatLog: RecipeInput = {
    component: 'chat-log',
    tokens: {
        '--chat-log-fill': 'var(--color-primary)',
        '--chat-log-on-fill': 'var(--color-primary-content)',
        '--chat-log-jump-size': 'calc(var(--size-field) * 8)',
    },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                overflowY: 'auto',
                overscrollBehaviorY: 'contain',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--color-base-300)',
                padding: 'var(--space-sm) var(--space-md)',
            },
            // Drawn inside the box (negative offset): an outward ring would
            // be clipped by whatever scrolls around the transcript.
            states: { 'focus-visible': { outline: '2px solid var(--color-base-content)', outlineOffset: '-2px' } },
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
                insetBlockEnd: 'var(--space-sm)',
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
                borderRadius: '9999px',
                background: 'var(--chat-log-fill)',
                color: 'var(--chat-log-on-fill)',
                boxShadow: 'var(--shadow-xs)',
                fontFamily: 'inherit',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                open: {},
                closed: {},
                hover: { background: 'color-mix(in oklab, var(--chat-log-fill) 90%, black)' },
                'focus-visible': { outline: '2px solid var(--color-base-content)', outlineOffset: '2px' },
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { transform: 'translateY(1px)', boxShadow: 'none' } },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { 'jump-trigger': { base: {
            '--chat-log-fill': `var(--color-${c})`,
            '--chat-log-on-fill': `var(--color-${c}-content)`,
        } } }])),
        size: {
            xs: { content: { base: { rowGap: 'var(--space-2xs)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 6)', fontSize: 'var(--text-xs)' } } },
            sm: { content: { base: { rowGap: 'var(--space-2xs)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 7)', fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { content: { base: { rowGap: 'var(--space-sm)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 9)', fontSize: 'var(--text-sm)' } } },
            xl: { content: { base: { rowGap: 'var(--space-md)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 10)', fontSize: 'var(--text-sm)' } } },
        },
    },
    // Lynx (signalxjs/lynx#1276). lynx-zero's root is the frame and a native
    // scroll-view inside Content does the scrolling, so:
    // - the frame's padding moves onto the content (physical — logical
    //   spellings do not resolve on Android, signalxjs/lynx#1084), so rows
    //   scroll to the frame's edge instead of clipping at an inset;
    // - the content's grid is a flex column (lynx has no grid); a short
    //   transcript sits at the top — `margin-block-start: auto` has nothing
    //   to push against inside a scroll-view;
    // - the jump trigger floats in lynx-zero's absolute dock at the frame's
    //   foot, so it drops `position: sticky` and the negative margin, and
    //   restates its inline padding physically;
    // - `:hover` is dropped on touch: the held trigger shows the hover's
    //   90% darkening (restated per colour — a colour function over
    //   `--chat-log-fill` cannot bake), with the existing 1px sink;
    // - the focus rings as `lynxFocus` (lynx#1163), the frame's drawn inside
    //   like the web's negative offset.
    targets: {
        lynx: {
            parts: {
                root: {
                    base: { padding: '0', overflow: 'hidden' },
                    states: { 'focus-visible': lynxFocusRing('var(--color-base-content)', { inset: true }) },
                },
                content: {
                    base: {
                        display: 'flex',
                        flexDirection: 'column',
                        paddingTop: 'var(--space-sm)',
                        paddingBottom: 'var(--space-sm)',
                        paddingLeft: 'var(--space-md)',
                        paddingRight: 'var(--space-md)',
                    },
                },
                'jump-trigger': {
                    base: {
                        position: 'relative',
                        flexDirection: 'row',
                        paddingLeft: 'var(--space-md)',
                        paddingRight: 'var(--space-md)',
                    },
                    states: {
                        pressed: { background: 'color-mix(in oklab, var(--color-primary) 90%, black)' },
                        ...lynxFocus(),
                    },
                },
            },
            variants: {
                color: Object.fromEntries(ROLES.map((c) => [c, { 'jump-trigger': { states: {
                    pressed: { background: `color-mix(in oklab, var(--color-${c}) 90%, black)` },
                } } }])),
            },
        },
    },
};

/** daisy radial-progress: --value became --progress-percent; same ring. */
export const radialProgress: RecipeInput = {
    component: 'radial-progress',
    tokens: {
        '--radial-size': 'calc(var(--size-selector) * 16)',
        '--radial-thickness': 'calc(var(--size-selector) * 1.5)',
        '--radial-ink': 'var(--color-primary)',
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
                // whatever the colour variant — linear progress's rule. But
                // daisy's raw success is a light ink (1.96:1 on light's
                // base-100, 1.77:1 on nord's — the indicator matrix caught
                // both), and a recipe cannot scope a rule to one theme, so
                // the fix is symmetric: deepening toward base-content keeps
                // the green and lands on the readable side in BOTH schemes,
                // because base-content flips with them. zero-basic's
                // `softInk('warning')` is the same codified move.
                complete: { '--radial-ink': 'color-mix(in oklch, var(--color-success) 55%, var(--color-base-content))' },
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
                    animation: 'zero-daisyui-radial-spin 1.2s linear infinite',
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
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--radial-ink': `var(--color-${c})`,
        } } }])),
        size: {
            xs: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 10)', '--radial-thickness': 'calc(var(--size-selector) * 1)' } } },
            sm: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 13)', '--radial-thickness': 'calc(var(--size-selector) * 1.25)' } } },
            md: {},
            lg: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 20)', '--radial-thickness': 'calc(var(--size-selector) * 2)' } } },
            xl: { root: { base: { '--radial-size': 'calc(var(--size-selector) * 24)', '--radial-thickness': 'calc(var(--size-selector) * 2.5)' } } },
        },
    },
    keyframes: { 'zero-daisyui-radial-spin': 'to { transform: rotate(360deg); }' },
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
 * Navbar — daisy's navbar is a comfortable padded bar on base-100 with a
 * generous min-height; start/end split the width and the centre hugs its
 * content, which is daisy's own 50/50 layout translated to flex slack.
 * Colour is the daisy `navbar bg-primary text-primary-content` move: refill
 * the whole bar with the role pair.
 */
export const navbar: RecipeInput = {
    component: 'navbar',
    parts: {
        root: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                minBlockSize: '4rem',
                padding: 'var(--space-sm)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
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
            xs: { root: { base: { minBlockSize: '2.5rem', fontSize: 'var(--text-sm)' } } },
            sm: { root: { base: { minBlockSize: '3rem', fontSize: 'var(--text-sm)' } } },
            md: {},
            lg: { root: { base: { minBlockSize: '5rem' } } },
            xl: { root: { base: { minBlockSize: '6rem', fontSize: 'var(--text-lg)' } } },
        },
    },
    // Lynx (signalxjs/lynx#1257): `min-block-size` is not a lynx property,
    // so the bar's height ramp is restated as `min-height`; and a lynx flex
    // container is only a row when it says so, so the bar and its three
    // sections spell `flex-direction: row`.
    //
    // No section squeezes a word (signalxjs/lynx#1274, zero#499). On the web
    // `flex: 1 1 0%` is floored by the flex item's automatic minimum (its
    // min-content width), so "Acme" never breaks. Lynx's flex layout has no
    // automatic minimum, and its `min-width` takes no intrinsic keyword, so
    // a zero basis shrank the start below its text and the `<text>` wrapped
    // per character ("Acm / e"). On lynx the ends start from their content
    // (`flex-basis: auto`), never shrink, and share the slack equally; the
    // centre takes daisy's own `flex-shrink: 0`. A bar too narrow for its
    // content overflows whole, as daisy's does — the btn rule (lynx#1165).
    // The cost: with a centre and unequal ends, the centre sits off-centre
    // by half the ends' difference (the web's is exact until a section
    // reaches its min-content).
    targets: {
        lynx: {
            parts: {
                root: { base: { flexDirection: 'row', minHeight: '4rem' } },
                start: { base: { flexDirection: 'row', flexBasis: 'auto', flexShrink: '0' } },
                center: { base: { flexDirection: 'row', flexShrink: '0' } },
                end: { base: { flexDirection: 'row', flexBasis: 'auto', flexShrink: '0' } },
            },
            variants: {
                size: {
                    xs: { root: { base: { minHeight: '2.5rem' } } },
                    sm: { root: { base: { minHeight: '3rem' } } },
                    lg: { root: { base: { minHeight: '5rem' } } },
                    xl: { root: { base: { minHeight: '6rem' } } },
                },
            },
        },
    },
};

/**
 * NavList (zero#132) — daisy's `menu` idiom for a sidebar: rounded rows, a
 * base-200 wash on hover, and the current page as the role's soft fill in
 * the role's ink. `meta` is where daisy's menu puts its badge.
 */
export const navList: RecipeInput = {
    component: 'nav-list',
    hooks: {
        properties: {
            '--nav-accent': 'The current link\'s ink.',
            '--nav-tint': 'The current link\'s fill.',
            '--nav-ink': 'The resting link ink.',
        },
    },
    tokens: {
        '--nav-accent': 'var(--color-base-content)',
        '--nav-tint': 'var(--color-base-300)',
        '--nav-ink': 'var(--color-base-content)',
    },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-lg)',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
            },
        },
        group: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' },
        },
        heading: {
            base: {
                padding: '0 var(--space-lg)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-bold)',
                opacity: '0.6',
            },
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
                padding: 'var(--space-sm) var(--space-lg)',
                borderRadius: 'var(--radius-field)',
                fontWeight: 'var(--weight-medium)',
                lineHeight: 'var(--leading-tight)',
                transition: 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                active: { background: 'var(--nav-tint)', color: 'var(--nav-accent)' },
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
                opacity: '0.7',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--nav-accent': roleInk(c),
            '--nav-tint': `var(--color-${c}-soft)`,
        } } }])),
        size: {
            xs: { root: { base: { fontSize: 'var(--text-xs)' } }, link: { base: { padding: 'var(--space-2xs) var(--space-md)' } } },
            sm: { root: { base: { fontSize: 'var(--text-xs)' } }, link: { base: { padding: 'var(--space-xs) var(--space-md)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } }, link: { base: { padding: 'var(--space-md) var(--space-lg)' } } },
            xl: { root: { base: { fontSize: 'var(--text-lg)' } }, link: { base: { padding: 'var(--space-lg) var(--space-xl)' } } },
        },
    },
    // The web's block and inline boxes, restated for lynx (signalxjs/lynx#1259).
    // No `:hover` on a touch platform, and the link's anatomy declares no
    // `pressed` flag: a held link has lynx-zero's main-thread press scale.
    targets: {
        lynx: {
            parts: {
                // `display: block` has no lynx projection: a column, so the
                // link spans the list as a block `<li>` makes it.
                item: { base: { display: 'flex', flexDirection: 'column' } },
                // The icon / label / meta row, explicit (lynx does not
                // default the direction the way a browser does).
                link: { base: { flexDirection: 'row' } },
                // `inline-size` restated physically; the glyph centred in
                // its column on both axes.
                icon: { base: { width: '1.25em', flexDirection: 'row', alignItems: 'center' } },
                // The count's push to the far edge, restated physically —
                // `margin-inline-start` does not resolve on Android (#1084).
                meta: { base: { marginLeft: 'auto', flexDirection: 'row' } },
            },
        },
    },
};

/**
 * Breadcrumbs — daisy's breadcrumbs: a compact text-sm trail, links
 * underlining on hover, the current crumb plain full ink. Colour rebinds
 * the current crumb through `roleInk` (the readable-ink map daisy already
 * carries for role text on paper).
 */
export const breadcrumbs: RecipeInput = {
    component: 'breadcrumbs',
    tokens: { '--bc-accent': 'var(--color-base-content)' },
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
                padding: 'var(--space-xs) 0',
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
                borderRadius: 'var(--radius-selector)',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { color: 'var(--color-base-content)', textDecoration: 'underline' },
                active: {
                    color: 'var(--bc-accent)',
                    fontWeight: 'var(--weight-semibold)',
                    textDecoration: 'none',
                },
                inactive: {},
                'focus-visible': {
                    outline: '2px solid var(--color-primary)',
                    outlineOffset: '2px',
                },
            },
        },
        separator: {
            base: {
                color: 'color-mix(in oklch, var(--color-base-content) 40%, transparent)',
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
                padding: '0 var(--space-2xs)',
                margin: '0',
                font: 'inherit',
                lineHeight: 'inherit',
                color: 'color-mix(in oklch, var(--color-base-content) 75%, transparent)',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { color: 'var(--color-base-content)', textDecoration: 'underline' },
                'focus-visible': {
                    outline: '2px solid var(--color-primary)',
                    outlineOffset: '2px',
                },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--bc-accent': roleInk(c),
        } } }])),
        size: {
            xs: { root: { base: { fontSize: 'var(--text-xs)' } } },
            sm: { root: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } } },
            xl: { root: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
    // Lynx (signalxjs/lynx#1257):
    // - The list, the items and the ellipsis are explicit rows (a lynx flex
    //   container is only a row when it says so).
    // - The trigger's `hover` ink is dropped on a touch platform; the
    //   `pressed` flag carries it instead. Its resting ink moves onto a
    //   lynx-only token so the base rule stays a plain var() read: the
    //   emitter bakes a `color-mix` declaration per theme under the host
    //   class, and that baked rule would outrank the pressed one.
    // - The focus ring is the lynx box-shadow ring (outline has no offset
    //   and ignores the radius there).
    // - The link's `hover` stays dropped: the link anatomy declares no
    //   pressed flag, so there is nothing on lynx to carry it.
    // - The separator is a real part on both targets (lynx-zero renders it
    //   as a text glyph), so daisy's `::before` chevron needs no lynx form.
    targets: {
        lynx: {
            tokens: { '--bc-trigger-ink': 'color-mix(in oklch, var(--color-base-content) 75%, transparent)' },
            parts: {
                list: { base: { flexDirection: 'row' } },
                item: { base: { flexDirection: 'row' } },
                ellipsis: { base: { flexDirection: 'row' } },
                'ellipsis-trigger': {
                    base: { color: 'var(--bc-trigger-ink)' },
                    states: {
                        pressed: { color: 'var(--color-base-content)' },
                        'focus-visible': lynxFocusRing('var(--color-primary)'),
                    },
                },
            },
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
        background: 'var(--color-base-200)',
        color: 'var(--color-base-content)',
        border: 'none',
        borderRadius: 'var(--radius-field)',
        fontSize: 'calc(var(--pg-font) * 1.2)',
        lineHeight: 'var(--leading-none)',
        appearance: 'none',
        // Link mode renders an <a> (#294): no UA underline.
        textDecoration: 'none',
        cursor: 'pointer',
        transition: 'background var(--duration-fast) var(--ease-standard)',
    },
    states: {
        hover: { background: 'var(--color-base-300)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        '&[data-pressed]:not([data-disabled])': { transform: 'translateY(1px)' },
        [`&${rtl}`]: { scale: '-1 1' },
    },
};

/** A pagination cell's box on lynx — see the recipe's lynx section. */
const pageCellLynx: NonNullable<PartStyles['base']> = {
    minWidth: 'var(--pg-size)',
    height: 'var(--pg-size)',
    flexShrink: '0',
};

/** The four triggers on lynx: the cell box, the held wash + sink, the ring. */
const pageTriggerLynx: PartStyles = {
    base: pageCellLynx,
    states: { pressed: { background: 'var(--color-base-300)' }, ...lynxFocus() },
};

/**
 * Pagination — daisy's join-of-buttons made of standalone btn cells: the
 * quiet base-200 fill, base-300 hover, the current page inverted into the
 * accent pair (primary by default). Pressed is the daisy 1px sink. The
 * `‹ › « »` glyphs flip under the shared rtl guard.
 */
export const pagination: RecipeInput = {
    component: 'pagination',
    tokens: {
        '--pg-accent': 'var(--color-primary)',
        '--pg-accent-content': 'var(--color-primary-content)',
        '--pg-size': 'calc(var(--size-field) * 10)',
        '--pg-font': 'var(--text-sm)',
        // How far the focus ring reaches outside a control: the root's
        // scroll box pads by it so the ring is never clipped (#44).
        '--pg-ring-room': '4px',
    },
    parts: {
        root: {
            // The row's own scroll box (#44): the window is constant-width by
            // design, so a narrow container scrolls it rather than clipping
            // it — Table's answer. The padding is room for the focus ring's
            // 2px + 2px offset, which the scroll box would otherwise clip at
            // the row's edges; the matching scroll padding keeps it clear
            // when focus scrolls a page into view.
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2xs)',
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
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'none',
                borderRadius: 'var(--radius-field)',
                fontSize: 'var(--pg-font)',
                fontWeight: 'var(--weight-semibold)',
                fontVariantNumeric: 'tabular-nums',
                appearance: 'none',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: 'background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                active: { background: 'var(--pg-accent)', color: 'var(--pg-accent-content)' },
                inactive: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { transform: 'translateY(1px)' } },
        },
        ellipsis: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: 'var(--pg-size)',
                blockSize: 'var(--pg-size)',
                // 65%, not the house 50% wash: nord's base-content is light
                // enough that 50% computes 2.74:1 on base-100 — the contrast
                // audit's finding, fixed at source rather than allowlisted.
                color: 'color-mix(in oklch, var(--color-base-content) 65%, transparent)',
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
    // Lynx (signalxjs/lynx#1258):
    // - the cells' size, restated physically: `min-inline-size` and
    //   `block-size` do not resolve on lynx (lynx#1145), so every cell
    //   collapsed to its glyph. Read through `--pg-size`, so the compile
    //   inlines the size steps per part, as it does the web's;
    // - the item's inline padding, physical: logical spellings resolve on
    //   iOS but not on Android (measured, lynx#1084);
    // - the press: the web answers a pointer with `:hover`, which a touch
    //   platform drops, so the held cell paints daisy's hover wash with the
    //   1px sink (`lynxBtnPressed`'s pair) — the current page keeps its
    //   accent fill and only sinks;
    // - the focus ring as `lynxFocus`: lynx's outline has no offset and
    //   ignores the radius (lynx#1163);
    // - no row shrink: a cell never squeezes below its size in a narrow row.
    // The glyphs' rtl flip has no replacement: lynx has no RTL flow.
    targets: {
        lynx: {
            parts: {
                root: { base: { flexDirection: 'row' } },
                item: {
                    base: { ...pageCellLynx, paddingLeft: 'var(--space-2xs)', paddingRight: 'var(--space-2xs)' },
                    states: lynxFocus(),
                    selectors: { '&[data-pressed][data-state="inactive"]': { background: 'var(--color-base-300)' } },
                },
                ellipsis: { base: pageCellLynx },
                'first-trigger': pageTriggerLynx,
                'prev-trigger': pageTriggerLynx,
                'next-trigger': pageTriggerLynx,
                'last-trigger': pageTriggerLynx,
            },
        },
    },
};

/**
 * The complete step's digit: the role hue deepened toward base-content, on
 * the disc's 20% tint of that role — `roleInk`'s per-role keep, capped at
 * 70%. The cap is the primary story: 95% on the tint measured 2.96:1 under
 * nord's muted primary (the static contrast matrix, #403). The per-role part
 * arrived with per-step colour (#112), when the matrix first measured every
 * role here: a flat 70% put nord's muted accent/success/warning at 2.2–2.6:1
 * and the dark themes' neutral (darker than the page) at 1.7–2.0:1, and
 * `ROLE_INK_KEEP` already knew how much hue each of those can keep.
 */
const stepInk = (accent: string, role: string): string =>
    `color-mix(in oklab, ${accent} `
    + `${Math.min(ROLE_INK_KEEP[role as keyof typeof roles] ?? 55, 70)}%, var(--color-base-content))`;

/**
 * The complete disc's fill: 20% of the accent over base-100, in OKLAB (see
 * the indicator's `complete` state for why not OKLCH).
 */
const stepTint = (accent: string): string => `color-mix(in oklab, ${accent} 20%, var(--color-base-100))`;

/** A Steps root holding wizard parts (#296) — the panel or the triggers. */
const STEPS_WIZARD = '&:has(> [data-scope="steps"]:is([data-part="content"], [data-part="prev-trigger"], [data-part="next-trigger"]))';

/** Steps' Back/Next (#296): the neutral daisy btn, with its 1px sink. */
const stepsTrigger: PartStyles = {
    base: { ...btn, flex: '0 0 auto', alignSelf: 'flex-start' },
    states: {
        hover: { background: 'var(--color-base-300)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        '&[data-pressed]:not([data-disabled])': { transform: 'translateY(1px)' },
    },
};

/**
 * Steps — daisy's steps translated to the richer rail: bold numbered discs
 * on base-200, the walked disc and line refilled with the accent pair
 * (primary by default; daisy colours completed steps, and `roleInk` keeps
 * the accent readable as text ink). Pressed is the daisy 1px sink.
 */
export const steps: RecipeInput = {
    component: 'steps',
    tokens: {
        '--steps-accent': 'var(--color-primary)',
        '--steps-accent-content': 'var(--color-primary-content)',
        '--steps-accent-ink': roleInk('primary'),
        // Read through the accent, so it resolves on the element that sets
        // it; a colour on the item restates it for that role.
        '--steps-complete-ink': stepInk('var(--steps-accent)', 'primary'),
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
                '&[data-pressed]:not([data-disabled])': { transform: 'translateY(1px)' },
            },
            states: {
                active: { color: 'var(--steps-accent-ink)', fontWeight: 'var(--weight-semibold)' },
                complete: { color: 'var(--color-base-content)' },
                inactive: { color: 'color-mix(in oklch, var(--color-base-content) 65%, transparent)' },
                // daisy's `step-error`, whatever the phase: after the phases,
                // so it wins at equal weight. `stepInk`, not `roleInk`: the
                // 85% error ink measured 3.79:1 on light's page as text.
                invalid: { color: stepInk('var(--color-error)', 'error') },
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
                transition: 'background var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                active: { background: 'var(--steps-accent)', color: 'var(--steps-accent-content)' },
                // Ink deepened toward base-content, per role (`stepInk`). The
                // tint mixes in OKLAB: daisy's light base-100 is
                // `oklch(100% 0 0)`, whose 0 hue the browser interpolates as
                // written, so an OKLCH mix swung every role's tint toward red
                // (warning's yellow came out pink) — which the browser parity
                // check caught once per-step colour put all eight roles on
                // the disc (#112).
                complete: { background: stepTint('var(--steps-accent)'), color: 'var(--steps-complete-ink)' },
                inactive: { background: 'var(--color-base-200)', color: 'var(--color-base-content)' },
                invalid: { background: 'var(--color-error)', color: 'var(--color-error-content)' },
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
                complete: { background: 'var(--steps-accent)' },
                inactive: { background: 'var(--color-base-300)' },
                invalid: { background: 'var(--color-error)' },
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
        // Back/Next are daisy btns; Next takes the far end of their line.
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
            '--steps-accent-ink': roleInk(c),
            '--steps-complete-ink': stepInk(`var(--color-${c})`, c),
        } } }])),
        size: {
            xs: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 5)', '--steps-font': 'var(--text-xs)' } } },
            sm: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 6)' } } },
            md: {},
            lg: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 8)' } } },
            xl: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 9)', '--steps-font': 'var(--text-md)' } } },
        },
    },
    // Lynx. Physical spellings throughout: logical insets, margins and
    // paddings resolve on iOS but not on Android (measured,
    // signalxjs/lynx#1084), and `inline-size` / `block-size` do not resolve
    // at all (lynx#1145) — without the restatement the discs and lines did
    // not paint. Also (signalxjs/lynx#1258):
    // - the complete disc's tint and ink read `--steps-accent` through a
    //   colour function, which cannot bake; the base pair is restated over
    //   primary, and each colour already restates the ink on its item, so
    //   the tint joins it there;
    // - the bridge runs from this disc's edge to the next disc's edge —
    //   `50% + ind/2` for `100% - ind` — instead of centre to centre under
    //   the disc, so it needs no z-index across sibling items; the item
    //   stops clipping (a lynx view's `overflow` defaults to hidden) so the
    //   bridge can reach past its box;
    // - the `:has()` wizard wrap becomes the `wizard` stamp lynx-zero puts on
    //   the root while a panel or trigger is mounted (raw css below);
    // - the focus ring as `lynxFocus` (lynx#1163), and Back/Next's press as
    //   daisy's hover wash + sink (`lynxBtnPressed`), `:hover` being dropped.
    targets: {
        lynx: {
            tokens: {
                '--steps-complete-ink': stepInk('var(--color-primary)', 'primary'),
                '--steps-complete-tint': stepTint('var(--color-primary)'),
            },
            parts: {
                root: { base: { flexDirection: 'row', overflow: 'visible' } },
                item: {
                    base: { overflow: 'visible' },
                    states: lynxFocus(),
                    selectors: {
                        '&[data-orientation="vertical"]': { paddingBottom: 'var(--space-lg)' },
                    },
                },
                indicator: {
                    base: { width: 'var(--steps-ind)', height: 'var(--steps-ind)' },
                    states: { complete: { background: 'var(--steps-complete-tint)' } },
                },
                separator: {
                    selectors: {
                        '&[data-orientation="horizontal"]': {
                            top: 'calc(var(--space-xs) + (var(--steps-ind) - var(--border)) / 2)',
                            left: 'calc(50% + var(--steps-ind) / 2)',
                            width: 'calc(100% - var(--steps-ind))',
                            height: 'var(--border)',
                        },
                        '&[data-orientation="vertical"]': {
                            left: 'calc(var(--space-xs) + (var(--steps-ind) - var(--border)) / 2)',
                            top: 'calc(var(--space-xs) + var(--steps-ind))',
                            bottom: 'calc(var(--space-xs) * -1)',
                            width: 'var(--border)',
                        },
                    },
                },
                'prev-trigger': {
                    base: { ...lynxBtnPad(4), ...lynxBtnFit },
                    states: { pressed: lynxBtnPressed, ...lynxFocus() },
                },
                'next-trigger': {
                    base: { ...lynxBtnPad(4), ...lynxBtnFit, marginLeft: 'auto' },
                    states: { pressed: lynxBtnPressed, ...lynxFocus() },
                },
            },
            variants: {
                color: Object.fromEntries(ROLES.map((c) => [c, { item: { base: {
                    '--steps-complete-tint': stepTint(`var(--color-${c})`),
                } } }])),
            },
            // lynx-zero stamps `wizard` on the root while a Content,
            // PrevTrigger or NextTrigger is mounted — the web's `:has()`.
            // A lynx-zero rendering detail, not a modifier an author sets.
            css: `
.zx-steps__root.zx-m-wizard {
    flex-wrap: wrap;
    row-gap: var(--space-md);
}
`,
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
 * Drawer — daisy's drawer-side as a native <dialog> edge sheet: base-100
 * paper, no border (daisy separates the drawer with the scrim), sliding in
 * from its edge the way daisy's drawer-side does (`translate` over 0.3s,
 * #83). Base render is the inline mode; `data-l-dock="sheet"` is the
 * top-layer edge sheet.
 */
export const drawer: RecipeInput = {
    component: 'drawer',
    parts: {
        trigger: {
            base: btn,
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                open: {},
                closed: {},
                ...focusRing,
            },
        },
        panel: withPresence(withPresence(popupPresence('none'), sheetSlide(
            'var(--duration-slow) var(--ease-standard)',
            'var(--duration-slow) var(--ease-standard)',
        )), {
            base: {
                padding: 'var(--space-lg)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                border: 'none',
                borderRadius: 'var(--radius-box)',
                boxShadow: 'var(--shadow-xl)',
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
                 * The top-layer edge sheet, keyed on the regime
                 * (`data-l-dock="sheet"`) rather than `:modal`, which stops
                 * matching the moment `close()` runs — so the sheet keeps its
                 * box through the exit (#83). The base styles above are the
                 * INLINE render. Logical insets pin the edge, so RTL mirrors
                 * free.
                 */
                '&[data-l-dock="sheet"]': {
                    position: 'fixed',
                    insetBlockStart: '0',
                    insetBlockEnd: '0',
                    blockSize: '100dvh',
                    maxBlockSize: '100dvh',
                    margin: '0',
                    borderRadius: '0',
                },
                '&[data-placement="start"][data-l-dock="sheet"]': { insetInlineStart: '0', insetInlineEnd: 'auto' },
                '&[data-placement="end"][data-l-dock="sheet"]': { insetInlineStart: 'auto', insetInlineEnd: '0' },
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
                    borderEndStartRadius: 'var(--radius-box)',
                    borderEndEndRadius: 'var(--radius-box)',
                },
                '&[data-placement="bottom"][data-l-dock="sheet"]': {
                    insetBlockStart: 'auto',
                    insetBlockEnd: '0',
                    insetInlineStart: '0',
                    insetInlineEnd: '0',
                    marginInline: 'auto',
                    blockSize: 'auto',
                    maxBlockSize: '85dvh',
                    borderStartStartRadius: 'var(--radius-box)',
                    borderStartEndRadius: 'var(--radius-box)',
                },
            },
        }),
        backdrop: {
            base: { background: 'oklch(0% 0 0 / 0.4)' },
            states: { open: {}, closed: {} },
        },
        title: {
            base: { margin: '0 0 var(--space-md)', fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-bold)' },
        },
        close: {
            base: btn,
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
        },
    },
    // Trigger-carried axes — see `btnColors` for why they stay on the btn
    // although the panel mirrors them (#514).
    variants: { color: btnColors(), size: btnSizes },
    targets: {
        // Swipe to dismiss (#293) — web only, since the runtime's `--swipe-*`
        // offset is: the sheet wears the drag offset (`SWIPE`) in every
        // state — so a swiped sheet leaves from where it was let go — at a
        // weight above the presence's own open `transform`. Mid-swipe no
        // transition runs. A touch pan across the dismiss axis stays the
        // page's; along it is the gesture's, so content taller than a
        // block-edge sheet scrolls in a box of its own inside the panel.
        web: {
            parts: {
                panel: {
                    selectors: {
                        '&[data-l-dock="sheet"][data-state]': { transform: SWIPE },
                        '&[data-l-dock="sheet"][data-state="open"][data-swiping]': { transition: 'none', userSelect: 'none' },
                        '&[data-l-dock="sheet"]:where([data-placement="start"], [data-placement="end"])': { touchAction: 'pan-y' },
                        '&[data-l-dock="sheet"]:where([data-placement="top"], [data-placement="bottom"])': { touchAction: 'pan-x' },
                    },
                },
            },
        },
        // The btn paddings, restated physically — see `lynxBtnPad` (#1084) —
        // and the btns' press rendering (`lynxBtnPressed`), as dialog wears
        // them. The edge sheet (signalxjs/lynx#1277): lynx-zero lays the
        // panel on its edge with flexbox inside the backdrop, so the sheet
        // stays in flow (`position: relative`, never `fixed`) and sizes to
        // it — no viewport units, which lynx does not resolve against the
        // overlay outlet. The skin keeps the cap, the corners and the slide.
        lynx: {
            keyframes: {
                // `translate` is Android-asymmetric (#1084): the travel is a
                // transform function, one per edge.
                'zero-daisy-drawer-in-start': 'from { transform: translateX(-100%); } to { transform: translateX(0); }',
                'zero-daisy-drawer-in-end': 'from { transform: translateX(100%); } to { transform: translateX(0); }',
                'zero-daisy-drawer-in-top': 'from { transform: translateY(-100%); } to { transform: translateY(0); }',
                'zero-daisy-drawer-in-bottom': 'from { transform: translateY(100%); } to { transform: translateY(0); }',
            },
            parts: {
                trigger: { base: { ...lynxBtnPad(4), ...lynxBtnFit }, states: { pressed: lynxBtnPressed, ...lynxFocus() } },
                close: { base: { ...lynxBtnPad(4), ...lynxBtnFit }, states: { pressed: lynxBtnPressed, ...lynxFocus() } },
                panel: {
                    // The cap alone: `min(20rem, 85vw)` has no lynx spelling
                    // (no min()); lynx-zero states the 85% share inline and
                    // this caps it — together, the web's width.
                    base: { '--l-measure': '20rem' },
                    selectors: {
                        '&[data-l-dock="sheet"]': {
                            position: 'relative',
                            blockSize: 'auto',
                            maxBlockSize: 'none',
                        },
                        // The block edges run full width (the web's `:where()`
                        // pair, one selector each — no `:where()` on lynx),
                        // content-sized up to 85% of the outlet.
                        '&[data-placement="top"]': { '--l-measure': 'none' },
                        '&[data-placement="bottom"]': { '--l-measure': 'none' },
                        '&[data-placement="top"][data-l-dock="sheet"]': {
                            maxBlockSize: '85%',
                            borderBottomLeftRadius: 'var(--radius-box)',
                            borderBottomRightRadius: 'var(--radius-box)',
                        },
                        '&[data-placement="bottom"][data-l-dock="sheet"]': {
                            maxBlockSize: '85%',
                            borderTopLeftRadius: 'var(--radius-box)',
                            borderTopRightRadius: 'var(--radius-box)',
                        },
                        // The slide in from the edge (the web's `translate`
                        // over `@starting-style`, both dropped here). The
                        // exit is an unmount on lynx, so only the entry runs.
                        '&[data-placement="start"][data-l-dock="sheet"][data-state="open"]': {
                            animation: 'zero-daisy-drawer-in-start var(--duration-slow) var(--ease-standard)',
                        },
                        '&[data-placement="end"][data-l-dock="sheet"][data-state="open"]': {
                            animation: 'zero-daisy-drawer-in-end var(--duration-slow) var(--ease-standard)',
                        },
                        '&[data-placement="top"][data-l-dock="sheet"][data-state="open"]': {
                            animation: 'zero-daisy-drawer-in-top var(--duration-slow) var(--ease-standard)',
                        },
                        '&[data-placement="bottom"][data-l-dock="sheet"][data-state="open"]': {
                            animation: 'zero-daisy-drawer-in-bottom var(--duration-slow) var(--ease-standard)',
                        },
                    },
                },
            },
            variants: { size: lynxBtnSizes('trigger') },
        },
    },
};

/**
 * Table — daisy's `table`: quiet base-200 row rules in a rounded box,
 * muted semibold headers. `zebra` and `hover` are daisy's own names
 * (`table-zebra`, the row `hover` class), declared as mods; a selected row
 * (daisy's `active`) sits on base-300 so it reads over both.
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
            '--table-accent': 'The header ink accent.',
            '--table-pad-block': 'Cell block padding.',
            '--table-pad-inline': 'Cell inline padding.',
            '--table-font': 'The table font size.',
        },
    },
    tokens: {
        '--table-accent': 'var(--color-base-content)',
        '--table-pad-block': 'var(--space-sm)',
        '--table-pad-inline': 'var(--space-md)',
        '--table-font': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: {
                overflowX: 'auto',
                border: 'var(--border) solid var(--color-base-200)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
            },
            // The scroll box is a keyboard stop (#270): daisy's ink ring,
            // drawn inside the box (negative offset) — the root is as wide
            // as its column, so an outward ring would be clipped by
            // whatever scrolls around it.
            states: { 'focus-visible': { outline: '2px solid var(--color-base-content)', outlineOffset: '-2px' } },
        // Stacked (Table.Root stack, #55): zero lays each row out as a block
        // below the table's breakpoint; the card it becomes is drawn here.
            at: tableStackAt(tokens, 'root', { border: '0', borderRadius: '0', background: 'transparent' }),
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
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
            at: tableStackAt(tokens, 'caption', { paddingInline: '0' }),
        },
        head: {},
        body: { at: tableStackAt(tokens, 'body', { rowGap: 'var(--space-md)' }) },
        foot: {
            base: {
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
            at: tableStackAt(tokens, 'foot', { rowGap: 'var(--space-md)', marginBlockStart: 'var(--space-md)' }),
        },
        row: {
            base: { borderBlockEnd: 'var(--border) solid var(--color-base-200)' },
            states: {
                selected: { background: 'var(--color-base-300)' },
            },
            at: tableStackAt(tokens, 'row', {
                border: 'var(--border) solid var(--color-base-200)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
            }),
        },
        'header-cell': {
            base: {
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
                fontWeight: 'var(--weight-semibold)',
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklab, var(--table-accent) 60%, transparent)',
            },
            at: tableStackAt(tokens, 'header-cell', { paddingInline: '0' }),
        },
        // Sorting (#286): daisy's header label made a button — the sorted
        // column's label takes the full accent ink, and the mark beside it
        // turns with the direction.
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
                padding: '0',
                borderRadius: 'var(--radius-selector)',
                background: 'transparent',
                color: 'inherit',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                ascending: { color: 'var(--table-accent)' },
                descending: { color: 'var(--table-accent)' },
                none: {},
                hover: { color: 'var(--table-accent)' },
                disabled: { cursor: 'not-allowed', opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
            at: { 'reduced-motion': { base: { transition: 'none' } } },
        },
        // zero's ▲, turned for descending; an unsorted column shows it only
        // under a hovered or keyboard-focused trigger.
        'sort-indicator': {
            base: {
                display: 'inline-block',
                fontSize: '0.75em',
                lineHeight: '1',
                transition: 'transform var(--duration-fast) var(--ease-standard), opacity var(--duration-fast) var(--ease-standard)',
            },
            states: {
                ascending: {},
                descending: { transform: 'rotate(180deg)' },
                none: { opacity: '0' },
            },
            selectors: { '[data-scope="table"][data-part="sort-trigger"]:is(:hover, [data-focus-visible]) > &[data-state="none"]': { opacity: '0.6' } },
            at: { 'reduced-motion': { base: { transition: 'none' } } },
        },
        cell: {
            base: {
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
            },
            at: tableStackAt(tokens, 'cell', { paddingInline: '0', paddingBlock: 'var(--space-xs)' }),
        },
        // A stacked cell's column label, in the header's muted semibold.
        'cell-label': {
            base: {
                fontWeight: 'var(--weight-semibold)',
                fontSize: 'var(--text-xs)',
                color: 'color-mix(in oklab, var(--table-accent) 60%, transparent)',
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--table-accent': roleInk(c),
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
    // signalxjs/lynx#1279. Lynx has no table layout: lynx-zero lays the
    // parts out as flex rows itself. The `hover` modifier has no lynx
    // answer (a touch screen has no hover), nor has the viewport-width
    // `@media` of the stacked mode — lynx-zero resolves `stack` in JS and
    // stamps the parts instead (see `css` below).
    targets: {
        // The column spec's alignment (#55, #538): a cell that names an
        // aligned column writes `--table-cell-align` inline, and everything
        // else reads the `start` default here. A runtime-written property is
        // web-only (lynx has no inline write to read), so the default and
        // both reads live in the web section; lynx cells keep the engine's
        // start alignment.
        web: {
            tokens: { '--table-cell-align': 'start' },
            parts: {
                'header-cell': { base: { textAlign: 'var(--table-cell-align)' } },
                cell: { base: { textAlign: 'var(--table-cell-align)' } },
            },
        },
        lynx: {
            parts: {
                // The web's `overflow-x: auto` box: a lynx view clips its
                // rounded frame; a table of fixed columns scrolls in a
                // scroll-view lynx-zero renders.
                root: {
                    base: { overflow: 'hidden' },
                    // daisy's ring drawn inside the box, as on the web
                    // (outline-offset: -2px) — spelled as an inset shadow.
                    states: { 'focus-visible': lynxFocusRing('var(--color-base-content)', { inset: true }) },
                },
                // The muted header ink: the colour function over
                // `--table-accent` cannot bake (a recipe-local property),
                // so the default accent's mix is restated here and each
                // colour's below.
                'header-cell': { base: { color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)' } },
                'cell-label': { base: { color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)' } },
                // The web's hover ink, while held; the lynx ring.
                'sort-trigger': {
                    base: { flexDirection: 'row' },
                    states: { pressed: { color: 'var(--table-accent)' }, ...lynxFocus() },
                },
                // The mark never takes its width out of the header's word
                // (signalxjs/lynx#1299): lynx's flex has no automatic
                // minimum, so the ▲ (kept in layout while unsorted) squeezed
                // "Name" into "Nam / e" at xl. lynx-zero holds the label's
                // `<text>` at its content width; a header too narrow for
                // both overflows whole, as the web's column grows.
                'sort-indicator': { base: { flexShrink: '0' } },
            },
            variants: {
                color: Object.fromEntries(ROLES.map((c) => {
                    const muted = `color-mix(in oklab, ${roleInk(c)} 60%, transparent)`;
                    return [c, {
                        'header-cell': { base: { color: muted } },
                        'cell-label': { base: { color: muted } },
                    }];
                })),
            },
            // lynx-zero rendering details, not modifiers an author sets:
            // - `stripe`: lynx has no `:nth-child`, so the body stamps its
            //   even, unselected rows (mount order) under `zebra`.
            // - `held`: the unsorted mark the web reveals under a hovered or
            //   keyboard-focused trigger, shown while the trigger is held.
            // - `stacked`: the stacked mode's card chrome (the web's
            //   below-breakpoint rules). Zero widths and paddings keep a
            //   var() so they beat the var-bearing base values (lynx expands
            //   var() declarations after the cascade, signalxjs/lynx#1161);
            //   the root keeps its base-100 fill (a var-free transparent
            //   would lose the same way).
            css: `
.zx-table__root.zx-m-stacked {
    border-width: calc(var(--border) * 0);
    border-radius: calc(var(--radius-box) * 0);
}
.zx-table__caption.zx-m-stacked {
    padding-left: calc(var(--table-pad-inline) * 0);
    padding-right: calc(var(--table-pad-inline) * 0);
}
.zx-table__row.zx-m-stacked {
    border: var(--border) solid var(--color-base-200);
    border-radius: var(--radius-box);
    background: var(--color-base-100);
    padding: var(--space-sm) var(--table-pad-inline);
    margin-bottom: var(--space-md);
}
.zx-table__row.zx-m-stacked.zx-f-selected {
    background: var(--color-base-300);
}
.zx-table__cell.zx-m-stacked {
    padding-left: calc(var(--table-pad-inline) * 0);
    padding-right: calc(var(--table-pad-inline) * 0);
    padding-top: var(--space-xs);
    padding-bottom: var(--space-xs);
}
.zx-table__row.zx-m-stripe {
    background: var(--color-base-200);
}
.zx-table__sort-indicator.zx-m-held.zx-s-none {
    opacity: 0.6;
}
`,
        },
    },
};

/**
 * FileUpload — daisy's file-input family reshaped for the composed anatomy:
 * a btn-ish trigger, a dashed base-300 dropzone washing toward the role ink
 * under a hovering drag, and rounded item rows. Colour rebinds the accent.
 */
export const fileUpload: RecipeInput = {
    component: 'file-upload',
    tokens: {
        '--fu-accent': 'var(--color-primary)',
        '--fu-pad': 'var(--space-lg)',
        '--fu-font': 'var(--text-sm)',
    },
    parts: {
        root: {
            base: { display: 'grid', gap: 'var(--space-sm)', justifyItems: 'start' },
        },
        label: {
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        trigger: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-xs)',
                padding: 'var(--space-xs) var(--space-lg)',
                fontSize: 'var(--fu-font)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-none)',
                color: 'var(--color-base-content)',
                background: 'var(--color-base-200)',
                border: 'var(--border) solid var(--color-base-300)',
                borderRadius: 'var(--radius-field)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                invalid: { borderColor: 'var(--color-error)' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { translate: '0 1px' },
            },
        },
        dropzone: {
            base: {
                justifySelf: 'stretch',
                padding: 'var(--fu-pad)',
                textAlign: 'center',
                fontSize: 'var(--fu-font)',
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
                border: 'calc(var(--border) * 2) dashed var(--color-base-300)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                cursor: 'pointer',
            },
            states: {
                highlighted: {
                    borderColor: 'var(--fu-accent)',
                    background: 'color-mix(in oklab, var(--fu-accent) 8%, var(--color-base-100))',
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
                gap: 'var(--space-xs)',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-md)',
                border: 'var(--border) solid var(--color-base-200)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--color-base-100)',
            },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                // A rejected file the app renders through Item: daisy's
                // error border over a faint error wash.
                invalid: {
                    borderColor: 'var(--color-error)',
                    background: 'color-mix(in oklab, var(--color-error) 8%, var(--color-base-100))',
                },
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
                color: 'color-mix(in oklab, var(--color-base-content) 60%, transparent)',
            },
        },
        'item-remove': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                borderRadius: '9999px',
                padding: 'var(--space-2xs) var(--space-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        // daisy's btn-ghost btn-xs: the remove button's pill, at text size.
        'clear-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                borderRadius: '9999px',
                padding: 'var(--space-2xs) var(--space-sm)',
                fontSize: 'var(--fu-font)',
                fontWeight: 'var(--weight-semibold)',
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
            '--fu-accent': roleInk(c),
        } } }])),
        size: {
            xs: { root: { base: { '--fu-pad': 'var(--space-sm)', '--fu-font': 'var(--text-xs)' } } },
            sm: { root: { base: { '--fu-pad': 'var(--space-md)', '--fu-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--fu-pad': 'var(--space-xl)', '--fu-font': 'var(--text-md)' } } },
            xl: { root: { base: { '--fu-pad': 'calc(var(--space-xl) * 1.25)', '--fu-font': 'var(--text-md)' } } },
        },
    },
    // Lynx (signalxjs/lynx#1276):
    // - lynx has no grid: the root and the item list are flex columns, and
    //   the stretched parts (dropzone, item list) say so with `align-self`;
    //   the rows (trigger, item) state `flex-direction: row`;
    // - the dropzone centres its words in a column (lynx text alignment is
    //   the text's own), and its highlighted wash — a colour function over
    //   `--fu-accent`, which cannot bake — is restated per colour over the
    //   role. lynx never drives `highlighted` (no drag source); it shows
    //   through `ForceStates` in the gallery;
    // - `:hover` is dropped on touch: the held trigger shows daisy's
    //   base-300 wash + 1px sink (`lynxBtnPressed`, in place of the
    //   standalone `translate`, which Android does not resolve), and the
    //   held × and clear show the ghost's base-200 wash;
    // - the focus rings as `lynxFocus` (lynx#1163).
    targets: {
        lynx: {
            parts: {
                root: { base: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start' } },
                trigger: {
                    base: { flexDirection: 'row' },
                    states: { pressed: lynxBtnPressed, ...lynxFocus() },
                },
                dropzone: {
                    base: { alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center' },
                    states: {
                        highlighted: { background: 'color-mix(in oklab, var(--color-primary) 8%, var(--color-base-100))' },
                    },
                },
                'item-group': {
                    base: { alignSelf: 'stretch', display: 'flex', flexDirection: 'column' },
                },
                item: { base: { flexDirection: 'row' } },
                // Only the name gives way in a narrow row (signalxjs/lynx#1294).
                // Lynx's flex has no automatic minimum, so every item
                // shrank below its content: "1.5 kB" wrapped to two lines
                // and the × squeezed into an oval. The size and the × keep
                // their content width, as the web's do; the name
                // (`flex: 1 1 auto; min-width: 0`) ellipsizes.
                'item-size': { base: { flexShrink: '0' } },
                'item-remove': {
                    base: { flexShrink: '0' },
                    states: { pressed: { background: 'var(--color-base-200)' }, ...lynxFocus() },
                },
                'clear-trigger': {
                    states: { pressed: { background: 'var(--color-base-200)' }, ...lynxFocus() },
                },
            },
            variants: {
                color: Object.fromEntries(ROLES.map((c) => [c, { dropzone: { states: {
                    highlighted: { background: `color-mix(in oklab, var(--color-${c}) 8%, var(--color-base-100))` },
                } } }])),
            },
        },
    },
};

/** A carousel nav circle on lynx: the glyph centred as flex (no `grid`). */
const carouselTriggerLynx: CssProps = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
};

/** A held carousel nav circle on lynx: daisy's hover wash plus the 1px sink, and the lynx ring. */
const carouselTriggerLynxStates: Record<string, CssProps> = {
    pressed: { background: 'var(--color-base-300)', transform: 'translateY(1px)' },
    ...lynxFocus(),
};

/**
 * Carousel — daisy's carousel is exactly a scroll-snap box; the additions
 * are btn-circle nav triggers floating on the inline edges and pill dots.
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
                borderRadius: 'var(--radius-box)',
            },
            selectors: {
                // The viewport is a tab stop (scrollable-region-focusable) and
                // owes the keyboard user a ring. Real :focus-visible — no
                // runtime flag exists on this part.
                '&:focus-visible': { outline: '2px solid var(--color-base-content)', outlineOffset: '2px' },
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
                border: 'var(--border) solid var(--color-base-300)',
                borderRadius: '9999px',
                cursor: 'pointer',
                zIndex: '1',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { translate: '0 1px' },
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
                border: 'var(--border) solid var(--color-base-300)',
                borderRadius: '9999px',
                cursor: 'pointer',
                zIndex: '1',
            },
            states: {
                hover: { background: 'var(--color-base-300)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { translate: '0 1px' },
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
                    border: 'calc(var(--border) * 2) solid color-mix(in oklab, var(--color-base-content) 70%, transparent)',
                    borderRadius: '9999px',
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
            '--carousel-accent': roleInk(c),
        } } }])),
        size: {
            xs: { root: { base: { '--carousel-dot': '0.375rem', '--carousel-nav': '1.5rem' } } },
            sm: { root: { base: { '--carousel-dot': '0.5rem', '--carousel-nav': '1.75rem' } } },
            md: {},
            lg: { root: { base: { '--carousel-dot': '0.75rem', '--carousel-nav': '2.5rem' } } },
            xl: { root: { base: { '--carousel-dot': '0.875rem', '--carousel-nav': '3rem' } } },
        },
    },
    // The nav buttons' anchors, restated physically: logical inset
    // spellings resolve on iOS but not on Android (measured,
    // signalxjs/lynx#1084), so the emitter refuses them. Physical is the
    // lynx target's norm — no RTL flow there, so `start` IS left.
    //
    // signalxjs/lynx#1279 — the rest of the lynx shape:
    // - `grid` does not lay out on lynx: the root is a flex column, and a
    //   trigger centres its glyph as flex.
    // - The dot: the web draws it on `::before` inside a
    //   `max(dot, 1.5rem)` button; lynx has neither pseudo-elements nor
    //   `max()`, so lynx-zero renders the dot AS the indicator (its touch
    //   area widened with `hit-slop`) and the ring and the active fill ride
    //   the part.
    // - The web sinks a held trigger with the standalone `translate`,
    //   which Android ignores (#1084): a transform function here, over
    //   daisy's hover wash (no hover on touch).
    // - Rings: lynx's outline ignores radius and has no offset (#1163).
    // No replacement for the viewport's `:focus-visible` ring: there is no
    // keyboard focus on lynx, and the part declares no flag to key it on.
    targets: {
        lynx: {
            parts: {
                root: { base: { display: 'flex', flexDirection: 'column' } },
                'prev-trigger': {
                    base: {
                        top: 'calc(50% - var(--carousel-nav) / 2)',
                        left: 'var(--space-sm)',
                        ...carouselTriggerLynx,
                    },
                    states: carouselTriggerLynxStates,
                },
                'next-trigger': {
                    base: {
                        top: 'calc(50% - var(--carousel-nav) / 2)',
                        right: 'var(--space-sm)',
                        ...carouselTriggerLynx,
                    },
                    states: carouselTriggerLynxStates,
                },
                'indicator-group': { base: { flexDirection: 'row', alignItems: 'center' } },
                indicator: {
                    base: {
                        display: 'flex',
                        width: 'var(--carousel-dot)',
                        height: 'var(--carousel-dot)',
                        flexShrink: '0',
                        // Longhands: the ring's colour bakes per theme only
                        // on its own (a shorthand mixing it with the
                        // --border calc cannot).
                        borderWidth: 'calc(var(--border) * 2)',
                        borderStyle: 'solid',
                        borderColor: 'color-mix(in oklab, var(--color-base-content) 70%, transparent)',
                        borderRadius: '9999px',
                    },
                    states: {
                        active: { background: 'var(--carousel-accent)', borderColor: 'var(--carousel-accent)' },
                        ...lynxFocus(),
                    },
                },
            },
        },
    },
};

/**
 * Swap — daisy's signature swap-rotate as the ONE look: the leaving face
 * spins out through 45° while fading, the arriving one spins in. All of
 * it is data-state styling; reduced motion swaps with a hard cut.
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
                transition: 'transform var(--duration-normal) var(--ease-standard), opacity var(--duration-normal) var(--ease-standard)',
            },
            states: {
                on: {},
                off: { opacity: '0', transform: 'rotate(45deg)' },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
        off: {
            base: {
                gridArea: '1 / 1',
                transition: 'transform var(--duration-normal) var(--ease-standard), opacity var(--duration-normal) var(--ease-standard)',
            },
            states: {
                off: {},
                on: { opacity: '0', transform: 'rotate(-45deg)' },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--swap-ink': roleInk(c),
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
 * change — daisy's rolling-odometer rise; a loop never exists, and reduced motion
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
                animation: 'zero-daisyui-countdown-in 0.35s var(--ease-standard)',
            },
            at: {
                'reduced-motion': { base: { animation: 'none' } },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--countdown-ink': roleInk(c),
        } } }])),
        size: {
            xs: { root: { base: { '--countdown-font': 'var(--text-md)' } } },
            sm: { root: { base: { '--countdown-font': 'var(--text-xl)' } } },
            md: {},
            lg: { root: { base: { '--countdown-font': 'var(--text-3xl)' } } },
            xl: { root: { base: { '--countdown-font': 'var(--text-3xl)' } } },
        },
    },
    // One line inside a sentence (#57): the surrounding text's size and
    // weight instead of the display step. What stays is what makes
    // it a countdown — tabular digits, its ink, the per-tick entry.
    modifiers: {
        inline: { root: { base: { fontSize: 'inherit', fontWeight: 'inherit' } } },
    },
    keyframes: { 'zero-daisyui-countdown-in': 'from { transform: translateY(0.6em); opacity: 0; }' },
};

/**
 * Diff — daisy's diff: the resizer line with a round grip riding it,
 * role ink through the colour axis.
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
                borderRadius: 'var(--radius-box)',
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
                // The reveal itself lives in targets.web below: it reads the
                // runtime-published `--diff-percent`, a web-only mechanism.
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
                // daisy's disabled look (#272): the uniform fade, and no grab
                // cursor — the images are content and stay unfaded.
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                pressed: { '--diff-accent': 'color-mix(in oklab, var(--color-base-content) 85%, var(--color-base-100))' },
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
                    borderRadius: '9999px',
                    zIndex: '1',
                },
            },
        },
    },
    variants: {
        color: Object.fromEntries(ROLES.map((c) => [c, { root: { base: {
            '--diff-accent': roleInk(c),
        } } }])),
        size: {
            xs: { root: { base: { '--diff-grip': '1rem', '--diff-hit': '1.5rem' } } },
            sm: { root: { base: { '--diff-grip': '1.25rem', '--diff-hit': '1.75rem' } } },
            md: {},
            lg: { root: { base: { '--diff-grip': '2rem', '--diff-hit': '2.5rem' } } },
            xl: { root: { base: { '--diff-grip': '2.25rem', '--diff-hit': '2.75rem' } } },
        },
    },
    targets: {
        web: {
            parts: {
                after: {
                    base: {
                        // The reveal: a LOGICAL clip reading the
                        // runtime-published `--diff-percent`
                        // (`RUNTIME_PROPERTIES`, web-only). inline-size
                        // mirrors under RTL where a physical clip-path
                        // inset would not.
                        inlineSize: 'var(--diff-percent)',
                        overflow: 'hidden',
                    },
                },
            },
        },
        // The reveal pane's pin and the handle's centering margin, restated
        // physically: logical spellings resolve on iOS but not on Android
        // (measured, signalxjs/lynx#1084), so the emitter refuses them.
        // Physical is the lynx target's norm — no RTL flow there to mirror
        // with.
        lynx: {
            parts: {
                after: {
                    base: { top: '0', bottom: '0', left: '0' },
                },
                handle: {
                    base: { top: '0', bottom: '0', marginLeft: 'calc(var(--diff-hit) / -2)' },
                },
            },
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
