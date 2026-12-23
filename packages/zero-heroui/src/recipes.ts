/**
 * zero-heroui recipes — HeroUI v3's look over zero's anatomy.
 *
 * Two things here exist nowhere else in the repo, and are the reason the
 * package exists (docs/architecture.md, "Thesis and shape"):
 *
 *  1. **No `variants.color` anywhere.** There are no roles to key it on, so
 *     every component types `color: never`. Colour reaches the CSS through
 *     declared custom tokens instead, because in HeroUI v3 colour is not an
 *     axis a consumer can pass.
 *  2. **A fused `variant`.** `primary`/`secondary`/`tertiary` are a semantic
 *     hierarchy and `danger`/`danger-soft` fold colour and treatment into one
 *     member — a vocabulary that cannot be expressed as colour × fill.
 *
 * Plus the first design-system use of `modifiers` (HeroUI's `isIconOnly` /
 * `isPending`) and of a `compoundVariants` entry that matches one.
 */
import type { CssProps, PartStyles, RecipeInput } from '@sigx/zero-kit';
import { popupArrow, popupArrowHost, tableStackAt } from '@sigx/zero-kit/define';
import { tokens } from './tokens.js';

const motion = (props: string): string =>
    props.split(', ').map((p) => `${p} var(--duration-fast) var(--ease-standard)`).join(', ');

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

/** v3's ring: the focus colour, offset, never an outline on the fill itself. */
const focusRing: Record<string, CssProps> = {
    'focus-visible': {
        outline: '2px solid var(--hero-focus)',
        outlineOffset: '2px',
    },
};

const label: CssProps = {
    fontFamily: 'var(--font-sans)',
    fontSize: 'var(--text-sm)',
    fontWeight: 'var(--weight-medium)',
    color: 'var(--color-base-content)',
};

/**
 * HeroUI v3's `secondary` button box — base-100 fill inside a hairline, content
 * ink, the field radius — written out rather than reached for, because
 * `--btn-fill` and its two siblings are tokens the button RECIPE declares and
 * no other recipe can see. Every control in this file whose job is to read as a
 * button, without claiming to be the primary one, starts here.
 */
const secondaryButton: CssProps = {
    appearance: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 'var(--space-sm)',
    // v3 sizes to its content — v2's min-widths are gone.
    width: 'fit-content',
    padding: 'var(--space-sm) var(--space-lg)',
    border: 'var(--border) solid var(--hero-line)',
    borderRadius: 'var(--radius-field)',
    background: 'var(--color-base-100)',
    ...label,
    lineHeight: 'var(--leading-none)',
    cursor: 'pointer',
};

/** Button's own gesture: v3 presses inward rather than darkening further. */
const pressScale: Record<string, CssProps> = {
    '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
};

/**
 * The corner ✕ — an icon-only dismiss, and ONLY that.
 *
 * Transparent, `2xs` padding and muted ink are right for a glyph that sits in a
 * corner and must not compete with the surface it is attached to; they are
 * wrong for anything carrying a word, which is why this is no longer the recipe
 * dialog and popover reach for (#218). Toast is its one user, and toast is the
 * one of the three whose anatomy makes the job unambiguous: it declares a
 * separate `action` part for the labelled job, so its `close` is a glyph by
 * construction.
 */
const iconClose: PartStyles = {
    base: {
        appearance: 'none',
        border: 'none',
        background: 'transparent',
        color: 'var(--hero-muted)',
        borderRadius: 'var(--radius-selector)',
        padding: 'var(--space-2xs)',
        cursor: 'pointer',
        transition: motion('background, color'),
    },
    states: {
        hover: { color: 'var(--color-base-content)', background: 'var(--color-base-200)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
};

/**
 * The labelled dismiss — dialog's `close` and popover's `close` (#218).
 *
 * Neither anatomy has an `action` part, so `close` IS the surface's action:
 * `Dialog.Close` is the dialog's primary dismiss and `Popover.Close` its only
 * one. A word-carrying control that a person is meant to aim at is a button, so
 * it gets the button box rather than the ✕'s caption shape, and it presses like
 * every other button in the system. It stays `secondary` rather than `primary`
 * because a recipe cannot know whether the label reads "Got it" or "Cancel" —
 * neutral is the honest default, and the app can wrap the part in a Button when
 * it wants to say more.
 */
const dismissAction: PartStyles = {
    base: { ...secondaryButton, transition: motion('background, border-color, opacity, transform') },
    states: {
        hover: { background: 'var(--color-base-200)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: pressScale,
};

/**
 * The swipe-to-dismiss offset (#293): `createSwipe` publishes the drag as
 * `--swipe-x` / `--swipe-y` on a toast root or a drawer sheet, and this is
 * the one place it is read — composed first into the part's `transform`, so
 * an enter/exit offset or a slide rides on top of it. Unset, it is nothing.
 */
const SWIPE = 'translate(var(--swipe-x, 0px), var(--swipe-y, 0px))';

/**
 * Enter/exit for a top-layer popup — the same platform mechanism every design
 * system in this repo uses: transition `display`/`overlay` with
 * `allow-discrete` so the browser keeps the element around for the exit, and
 * `@starting-style` supplies the state the entry animates from.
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
    states: { open: { opacity: '1', transform: 'none' }, closed: {} },
    at: {
        'starting-style': { states: { open: { opacity: '0', transform: from } } },
        'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: 'none' } } },
    },
});

/**
 * Enter/exit for a disclosure panel, which is not in the top layer.
 *
 * Collapsible and Accordion are native `<details>`, so the height animation
 * lives on the browser's own `::details-content` wrapper —
 * `interpolate-size: allow-keywords` (set on the element, not globally) makes
 * `auto` a legal endpoint.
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
 * The shared disclosure row — collapsible IS the accordion language minus the
 * dividers, so both take this trigger and panel verbatim. The chevron is
 * drawn (two borders, rotated) rather than glyphed so it can turn about its
 * own center, and a row presses with a deeper tint — a scale would visibly
 * shear something full-width.
 */
const disclosureTrigger: PartStyles = {
    base: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-md)',
        padding: 'var(--space-md) var(--space-xs)',
        borderRadius: 'var(--radius-field)',
        fontFamily: 'var(--font-sans)',
        // The text tokens both disclosure recipes declare (the tabs idiom):
        // `variants.size` rebinds them on the carrier, one flat rule per step.
        fontSize: 'var(--disclosure-text)',
        fontWeight: 'var(--weight-medium)',
        color: 'var(--color-base-content)',
        cursor: 'pointer',
        listStyle: 'none',
        transition: motion('background'),
    },
    states: {
        hover: { background: 'var(--color-base-200)' },
        open: {},
        closed: {},
        // The dim lives on the owning part (root / item); the row only re-cursors.
        disabled: { cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        '&::after': {
            content: '""',
            flex: 'none',
            width: '0.4em',
            height: '0.4em',
            border: 'solid var(--hero-muted)',
            borderWidth: '0 2px 2px 0',
            marginInlineEnd: 'var(--space-2xs)',
            transform: 'rotate(45deg)',
            transition: motion('transform'),
        },
        '&[data-state="open"]::after': { transform: 'rotate(225deg)' },
        // An `indicator` part (#437) draws the chevron instead: the row's own
        // steps aside, so a trigger reads the same with or without one.
        '&:has(> :is([data-scope="collapsible"], [data-scope="accordion"])[data-part="indicator"])::after': { display: 'none' },
        '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
    },
};

/**
 * The disclosure chevron as a part (#437): `collapsible.indicator` and
 * `accordion.indicator`, the optional mark an app places inside the
 * trigger. The row's own `::after` chevron verbatim — two muted borders
 * turned about their own centre — so the hand-off above is invisible.
 */
const disclosureIndicator: PartStyles = {
    base: {
        flex: 'none',
        width: '0.4em',
        height: '0.4em',
        border: 'solid var(--hero-muted)',
        borderWidth: '0 2px 2px 0',
        marginInlineEnd: 'var(--space-2xs)',
        transform: 'rotate(45deg)',
        transition: motion('transform'),
    },
    states: { open: { transform: 'rotate(225deg)' }, closed: {} },
};

const disclosurePanel: PartStyles = {
    base: {
        padding: '0 var(--space-xs) var(--space-md)',
        fontFamily: 'var(--font-sans)',
        fontSize: 'var(--disclosure-panel-text)',
        color: 'var(--hero-muted)',
    },
    states: { open: {}, closed: {} },
};

/** The resting values of the disclosure text tokens — md, the same steps as before #321. */
const disclosureTokens = {
    '--disclosure-text': 'var(--text-md)',
    '--disclosure-panel-text': 'var(--text-sm)',
};

/** v3's three steps, moving the row's type only — the tabs/select shape. */
const disclosureSizes: Record<string, Record<string, PartStyles>> = {
    sm: { root: { base: { '--disclosure-text': 'var(--text-sm)', '--disclosure-panel-text': 'var(--text-xs)' } } },
    // `md` is the un-attributed render — the tokens above already ARE it.
    md: {},
    lg: { root: { base: { '--disclosure-text': 'var(--text-lg)', '--disclosure-panel-text': 'var(--text-md)' } } },
};

// ── Tabs ──────────────────────────────────────────────────────────────────
export const tabs: RecipeInput = {
    component: 'tabs',
    tokens: { '--tabs-text': 'var(--text-sm)' },
    parts: {
        root: { base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' } },
        list: {
            base: {
                display: 'inline-flex',
                gap: 'var(--space-2xs)',
                padding: 'var(--space-2xs)',
                background: 'var(--color-base-200)',
                borderRadius: 'var(--radius-box)',
                width: 'fit-content',
            },
        },
        tab: {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                padding: 'var(--space-xs) var(--space-md)',
                borderRadius: 'var(--radius-field)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--tabs-text)',
                fontWeight: 'var(--weight-medium)',
                color: 'var(--hero-muted)',
                cursor: 'pointer',
                transition: motion('background, color, transform'),
            },
            states: {
                // v3's segmented look: the active tab is a raised pill.
                active: {
                    background: 'var(--color-base-100)',
                    color: 'var(--color-base-content)',
                    boxShadow: 'var(--shadow-sm)',
                },
                inactive: {},
                hover: { color: 'var(--color-base-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            // v3 presses inward rather than darkening further.
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
        // v3's cursor is the raised base-100 pill, and that pill stays on
        // the tab: it is a surface one step off the track, which
        // the indicator matrix would measure as a mark and fail against its
        // 3:1 floor. So a `Tabs.Indicator` renders nothing here (#283).
        indicator: { base: { display: 'none' } },
        // The tab's optional text wrapper (#530), which the indicator
        // measures for its content geometry: an icon beside the text sits on
        // its centre line, and the ink stays the tab's.
        'tab-label': { base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-xs)' } },
        panel: {
            base: { fontFamily: 'var(--font-sans)', fontSize: 'var(--text-md)', color: 'var(--color-base-content)' },
            states: { active: {}, inactive: {} },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--tabs-text': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--tabs-text': 'var(--text-md)' } } },
        },
    },
};

// ── Collapsible ───────────────────────────────────────────────────────────
export const collapsible: RecipeInput = withNonNative({
    component: 'collapsible',
    targets: disclosureExit('collapsible'),
    tokens: disclosureTokens,
    parts: {
        root: withPresence(disclosurePresence, {
            base: { color: 'var(--color-base-content)' },
            states: {
                open: {},
                closed: {},
                disabled: { opacity: 'var(--disabled-opacity)' },
            },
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
    tokens: {
        '--switch-width': 'calc(var(--size-selector) * 11)',
        '--switch-height': 'calc(var(--size-selector) * 6)',
        '--switch-pad': 'calc(var(--size-selector) * 0.5)',
        /**
         * The off-knob's edge. `--hero-line` is v3's hairline everywhere else
         * in this package, and it cannot be used here: against the
         * `base-300` track it measures 1.11:1, and the knob's own paper fill is
         * 1.23:1, so the pair leaves nothing to see. A quieted `--hero-muted`
         * does — 3.46:1 light, 3.68:1 dark (#228) — and unlike the `shadow-sm`
         * v3 delineates the knob with, a border survives `forced-colors`.
         *
         * Elsewhere in this package a hairline may be near-invisible because
         * the FILL carries the state (the checkbox box goes solid primary). The
         * switch is the one control where the knob's edge is all there is.
         */
        '--switch-thumb-edge': 'color-mix(in oklab, var(--hero-muted) 75%, transparent)',
    },
    parts: {
        root: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-sm)', cursor: 'pointer' },
            states: {
                checked: {}, unchecked: {},
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                invalid: {}, required: {},
            },
        },
        control: {
            base: {
                position: 'relative',
                flex: 'none',
                width: 'var(--switch-width)',
                height: 'var(--switch-height)',
                borderRadius: '9999px',
                background: 'var(--color-base-300)',
                transition: motion('background'),
            },
            states: {
                checked: { background: 'var(--hero-primary)' },
                unchecked: {},
                disabled: {},
                // The system's error idiom is a danger BORDER, and this track
                // has none to recolour — adding one would move the thumb's
                // geometry. An inset ring is the same mark at the same weight,
                // drawn inside the box instead of around it, and it survives
                // the checked fill.
                invalid: { boxShadow: 'inset 0 0 0 2px var(--hero-danger)' },
                ...focusRing,
            },
        },
        // v3's paper knob and its lift, plus the edge the lift cannot be
        // (see `--switch-thumb-edge`). On the primary track the edge goes —
        // paper on the accent is 5.06:1 light / 7.22:1 dark on its own, and a
        // grey rule around a knob on blue is not v3.
        thumb: {
            base: {
                position: 'absolute',
                top: 'var(--switch-pad)',
                insetInlineStart: 'var(--switch-pad)',
                boxSizing: 'border-box',
                width: 'calc(var(--switch-height) - var(--switch-pad) * 2)',
                height: 'calc(var(--switch-height) - var(--switch-pad) * 2)',
                borderRadius: '9999px',
                border: 'var(--border) solid var(--switch-thumb-edge)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-sm)',
                transition: motion('translate, border-color'),
                // The anchor above is logical; the travel below could not be,
                // because `translate` has no logical form. That half-measure was
                // worse than neither half: under RTL the anchor moved the thumb
                // to the reading end and the travel then carried it further the
                // same way, off the track entirely. The sign is the missing half.
                '--switch-thumb-dir': '1',
            },
            states: {
                checked: {
                    translate: 'calc(var(--switch-thumb-dir) * (var(--switch-width) - var(--switch-height))) 0',
                    borderColor: 'transparent',
                },
                unchecked: {},
            },
            selectors: { [`&${rtl}`]: { '--switch-thumb-dir': '-1' } },
        },
        label: {
            base: { ...label },
            states: { checked: {}, unchecked: {}, disabled: {} },
        },
    },
    variants: {
        size: {
            sm: {
                root: {
                    base: {
                        '--switch-width': 'calc(var(--size-selector) * 9)',
                        '--switch-height': 'calc(var(--size-selector) * 5)',
                    },
                },
            },
            md: {},
            lg: {
                root: {
                    base: {
                        '--switch-width': 'calc(var(--size-selector) * 13)',
                        '--switch-height': 'calc(var(--size-selector) * 7)',
                    },
                },
            },
        },
    },
    // The ring draws on `control`; the root only groups it with its text.
    skipStates: { root: ['focus-visible'] },
};

/**
 * The control an overlay opens from: the `secondaryButton` box, with `hover`
 * and `open` taking one layer step. Button's own `[data-pressed]` scale is left
 * out here and added by `pressableOverlayTrigger` below, because tooltip — the
 * one trigger that opens nothing — declares no `pressed` flag, and a rule the
 * runtime can never satisfy is dead CSS.
 */
const overlayTrigger: PartStyles = {
    base: { ...secondaryButton, transition: motion('background, border-color, opacity') },
    states: {
        hover: { background: 'var(--color-base-200)' },
        open: { background: 'var(--color-base-200)' },
        closed: {},
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
};

/**
 * The same control where the anatomy declares `pressed` — dialog, popover and
 * menu (#214). All three shipped `{ cursor: 'pointer' }` and nothing else, so
 * Chrome painted them as 13.33px Arial chips with a 2px outset bevel, sitting a
 * few rows below HeroUI's own tinted buttons on the same page. They are one
 * control with one treatment, not three inline literals that happen to agree.
 */
const pressableOverlayTrigger: PartStyles = {
    ...overlayTrigger,
    base: { ...overlayTrigger.base, transition: motion('background, border-color, opacity, transform') },
    selectors: pressScale,
};

/**
 * The size axis for the four overlay triggers (#321). Dialog, popover,
 * tooltip and menu carry `data-size` on the TRIGGER — the anatomy's carrier
 * part. Their popups mirror it (#514, `mirrorsAxes`), but HeroUI sizes the
 * button, not the surface it opens, so size means the control itself,
 * stepped exactly as the button steps its own box. (There is no colour axis to wire: `roles: {}`.)
 */
const overlayTriggerSizes: Record<string, Record<string, PartStyles>> = {
    sm: { trigger: { base: { padding: 'var(--space-xs) var(--space-md)', fontSize: 'var(--text-xs)' } } },
    // `md` is the un-attributed render — `secondaryButton` already IS it.
    md: {},
    lg: { trigger: { base: { padding: 'var(--space-md) var(--space-xl)', fontSize: 'var(--text-md)' } } },
};

// ── Dialog ────────────────────────────────────────────────────────────────
export const dialog: RecipeInput = {
    component: 'dialog',
    parts: {
        trigger: pressableOverlayTrigger,
        popup: withPresence(popupPresence('translateY(8px) scale(0.98)'), {
            base: {
                // A <dialog> keeps the UA's `content-box`, and zero ships no
                // reset — so a width or max-width meant to leave a gutter
                // grew by the padding, and at phone width the popup ran past
                // both edges (#101). Its box is the border box.
                boxSizing: 'border-box',
                border: 'none',
                borderRadius: 'var(--radius-box)',
                padding: 'var(--space-xl)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                boxShadow: 'var(--shadow-xl)',
                maxWidth: 'min(32rem, calc(100vw - var(--space-2xl)))',
            },
        }),
        backdrop: {
            base: {
                background: 'var(--hero-scrim)',
                backdropFilter: 'blur(2px)',
                transition: 'opacity var(--duration-fast) var(--ease-standard), '
                    + 'display var(--duration-fast) allow-discrete, '
                    + 'overlay var(--duration-fast) allow-discrete',
                opacity: '0',
            },
            states: { open: { opacity: '1' }, closed: {} },
            at: {
                'starting-style': { states: { open: { opacity: '0' } } },
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
        title: {
            base: {
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-lg)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--color-base-content)',
            },
        },
        description: {
            base: {
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                color: 'var(--hero-muted)',
                marginBlockStart: 'var(--space-xs)',
            },
        },
        footer: {
            base: { display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-sm)', marginBlockStart: 'var(--space-xl)' },
        },
        close: dismissAction,
        // The alertdialog's least-destructive action — the same quiet chrome.
        cancel: dismissAction,
    },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

// ── Popover ───────────────────────────────────────────────────────────────
/**
 * HeroUI's `showArrow` (#279): a 10px square of the surface it hangs from,
 * turned 45°, its hairline continuing the surface's. Popover, tooltip and
 * menu (HeroUI's dropdown takes the same prop) share it.
 */
const heroArrow = (scope: string, paint: CssProps): PartStyles =>
    popupArrow(scope, { size: '0.625rem', paint });
const surfaceArrowPaint: CssProps = {
    background: 'var(--color-base-100)',
    border: 'var(--border) solid var(--hero-line)',
};

export const popover: RecipeInput = {
    component: 'popover',
    parts: {
        trigger: pressableOverlayTrigger,
        // Dialog's surface, one step lighter: hairline instead of borderless,
        // `lg` shadow instead of `xl`, and it rises into place from below.
        popup: withPresence(popupPresence('translateY(4px)'), {
            base: {
                margin: '0',
                padding: 'var(--space-lg)',
                minWidth: '14rem',
                maxWidth: 'min(20rem, calc(100vw - var(--space-2xl)))',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                boxShadow: 'var(--shadow-lg)',
            },
            selectors: popupArrowHost('popover'),
        }),
        title: {
            base: {
                margin: '0 0 var(--space-xs)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-md)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--color-base-content)',
            },
        },
        // Dialog's muted small print, at the popover's tighter step.
        description: {
            base: {
                margin: '0 0 var(--space-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                color: 'var(--hero-muted)',
            },
        },
        arrow: heroArrow('popover', surfaceArrowPaint),
        close: dismissAction,
    },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

// ── Tooltip ───────────────────────────────────────────────────────────────
export const tooltip: RecipeInput = {
    component: 'tooltip',
    parts: {
        // `overlayTrigger` (above), with `cursor: help` as the one deviation:
        // nothing opens, so the pointer explains rather than acts. No pressed
        // rule — tooltip's anatomy declares no `pressed` flag.
        trigger: {
            ...overlayTrigger,
            base: { ...overlayTrigger.base, cursor: 'help' },
        },
        // The one inverted surface in the system: content ink as the fill.
        popup: withPresence(popupPresence('translateY(2px)'), {
            base: {
                margin: '0',
                padding: 'var(--space-xs) var(--space-sm)',
                maxWidth: '18rem',
                border: 'none',
                borderRadius: 'var(--radius-selector)',
                background: 'var(--color-base-content)',
                color: 'var(--color-base-100)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-tight)',
                boxShadow: 'var(--shadow-sm)',
            },
            selectors: popupArrowHost('tooltip'),
        }),
        arrow: heroArrow('tooltip', { background: 'var(--color-base-content)', border: 'none' }),
    },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

// ── HoverCard ─────────────────────────────────────────────────────────────
/**
 * HeroUI's `Link` opening its popover surface. The trigger is running text
 * in the primary ink with HeroUI's `underline="hover"` — no underline at
 * rest, one under the pointer and while the card is up. The card is the
 * popover's surface and arrow verbatim. Size moves the link's type on the
 * three-step ramp; there is no colour axis here (`roles: {}`).
 */
export const hoverCard: RecipeInput = {
    component: 'hover-card',
    parts: {
        trigger: {
            base: {
                color: 'var(--hero-primary)',
                textDecoration: 'none',
                textUnderlineOffset: '0.2em',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
            },
            states: {
                hover: { textDecoration: 'underline' },
                open: { textDecoration: 'underline' },
                closed: {},
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translateY(4px)'), {
            base: {
                margin: '0',
                padding: 'var(--space-lg)',
                maxWidth: 'min(20rem, calc(100vw - var(--space-2xl)))',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                boxShadow: 'var(--shadow-lg)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
            },
            selectors: popupArrowHost('hover-card'),
        }),
        arrow: heroArrow('hover-card', surfaceArrowPaint),
    },
    variants: {
        size: {
            sm: { trigger: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { trigger: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
};

// ── Menu ──────────────────────────────────────────────────────────────────
export const menu: RecipeInput = {
    component: 'menu',
    parts: {
        trigger: pressableOverlayTrigger,
        // The select popup's surface, verbatim — one floating-list look.
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: {
                margin: '0',
                padding: 'var(--space-2xs)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-lg)',
                minWidth: '12rem',
            },
            selectors: popupArrowHost('menu'),
        }),
        arrow: heroArrow('menu', surfaceArrowPaint),
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                borderRadius: 'var(--radius-selector)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
                cursor: 'pointer',
                outline: 'none',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        // The stateful rows are the item, unchanged; the mark column in front
        // carries the state (HeroUI marks selected menu rows with a tick).
        'checkbox-item': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                borderRadius: 'var(--radius-selector)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
                cursor: 'pointer',
                outline: 'none',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        'radio-item': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                borderRadius: 'var(--radius-selector)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
                cursor: 'pointer',
                outline: 'none',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                checked: {}, unchecked: {},
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        // The reserved mark column; the tick appears while checked, in the
        // row's own ink.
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
        // The item look, plus an `open` state that keeps it lit after focus
        // moves into the submenu. `open` before `highlighted`, so the pointer
        // hover wins both properties when the two apply at once (#116).
        'sub-trigger': {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                borderRadius: 'var(--radius-selector)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                color: 'var(--color-base-content)',
                cursor: 'pointer',
                outline: 'none',
            },
            states: {
                open: { background: 'var(--color-base-200)' },
                closed: {},
                highlighted: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                // A submenu opens toward the reading end, so the chevron that
                // announces it has to point that way. `\203A` points right in
                // every writing direction; `\2039` is its mirror, and the swap
                // agrees with the side `Menu.tsx` itself resolves from `:dir()`.
                '&::after': { content: '"\\203A"', marginInlineStart: 'auto', color: 'var(--hero-muted)' },
                [`&${rtl}::after`]: { content: '"\\2039"' },
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        // The popup surface again, entering from the side it attaches on.
        'sub-popup': withPresence(popupPresence('translateX(-4px)'), {
            base: {
                margin: '0',
                padding: 'var(--space-2xs)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-lg)',
                minWidth: '12rem',
            },
        }),
        'context-trigger': {
            base: {},
            states: { open: {}, closed: {}, disabled: {} },
        },
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-xs) var(--space-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--hero-muted)',
            },
        },
        // HeroUI's `shortcut` slot: muted small type at the row's end.
        shortcut: {
            base: {
                marginInlineStart: 'auto',
                paddingInlineStart: 'var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                color: 'var(--hero-muted)',
            },
        },
        separator: {
            base: {
                height: 'var(--border)',
                margin: 'var(--space-2xs) 0',
                background: 'var(--hero-line)',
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

// HeroUI has no menubar; the bar borrows its navbar strip — the hairline
// the popups draw, the triggers sitting inside.
export const menubar: RecipeInput = {
    component: 'menubar',
    parts: {
        root: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2xs)',
                padding: 'var(--space-2xs)',
                width: 'max-content',
                maxWidth: '100%',
                flexWrap: 'wrap',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
            },
            // The triggers fade themselves.
            states: { disabled: {} },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column', alignItems: 'stretch' },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { gap: '0', padding: '0' } } },
            md: {},
            lg: { root: { base: { gap: 'var(--space-xs)', padding: 'var(--space-xs)' } } },
        },
    },
};

// ── Field ─────────────────────────────────────────────────────────────────
export const field: RecipeInput = {
    component: 'field',
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' }, invalid: {}, required: {} },
        },
        label: {
            base: { ...label },
            states: {
                disabled: {},
                invalid: { color: 'var(--hero-danger)' },
                // v3 marks required with the label's own weight, not an asterisk.
                required: { fontWeight: 'var(--weight-semibold)' },
            },
        },
        description: {
            base: { fontFamily: 'var(--font-sans)', fontSize: 'var(--text-xs)', color: 'var(--hero-muted)' },
        },
        error: {
            base: { fontFamily: 'var(--font-sans)', fontSize: 'var(--text-xs)', color: 'var(--hero-danger)' },
            states: { invalid: {} },
        },
    },
    variants: {
        // v3's three steps, moving type only (the tabs/select shape). There
        // is no colour axis to wire: `roles: {}`.
        size: {
            sm: { label: { base: { fontSize: 'var(--text-xs)' } } },
            // `md` is the un-attributed render — the base already IS it.
            md: {},
            lg: {
                label: { base: { fontSize: 'var(--text-md)' } },
                description: { base: { fontSize: 'var(--text-sm)' } },
                error: { base: { fontSize: 'var(--text-sm)' } },
            },
        },
    },
};

/**
 * Fieldset (#285). HeroUI v3's Fieldset is an unframed stack under a
 * medium-weight legend — the UA frame reset away, `min-inline-size: 0`
 * undoing the UA's `min-content`. Danger ink on invalid, the Field label's
 * answer; no colour axis to wire (`roles: {}`).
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
            },
        },
        legend: {
            base: { ...label, padding: '0', marginBlockEnd: 'var(--space-sm)', fontSize: 'var(--text-md)', fontWeight: 'var(--weight-semibold)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: { color: 'var(--hero-danger)' },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { gap: 'var(--space-sm)' } }, legend: { base: { fontSize: 'var(--text-sm)' } } },
            // `md` is the un-attributed render.
            md: {},
            lg: { legend: { base: { fontSize: 'var(--text-lg)' } } },
        },
    },
};

/**
 * Forced colors and print both erase painted geometry — the forced palette
 * revalues every colour the marks are drawn in, and a print engine drops
 * background paint by default — so both swap the drawn tick for text, the way
 * daisyUI's checkbox does. Zero renders no glyph of its own inside the
 * indicator, so here the mark IS the content.
 *
 * Both are named conditions (#226 added `print` beside `forced-colors`), so
 * both resolve at the preference tier — after the flat state rules they
 * replace.
 *
 * `ink` is the one thing the two renders disagree on, which is why each
 * condition gets its own object instead of sharing one: forced colours want a
 * SYSTEM colour, named, because an author colour there is only as good as the
 * UA's remapping of it — and the mode whose whole job is to make ink
 * predictable is the last place to leave it undefined. Print wants the page's
 * own ink: the near-white on-accent ink is right on the primary fill and wrong
 * on paper, where the fill does not print. Carbon's `markGlyphFallback` is the
 * same shape for the same reason.
 */
const drawnMarkFallback = (ink: string): PartStyles => ({
    base: { color: ink },
    selectors: {
        '&::before': { display: 'none' },
        // Not a pair of arms any more: a centred glyph, so the lengths, the
        // borders and the elbow rotation all have to go with them.
        '&::after': {
            width: 'auto',
            height: 'auto',
            border: 'none',
            borderRadius: '0',
            opacity: '1',
            left: '50%',
            top: '50%',
            transformOrigin: '50% 50%',
            transform: 'translate(-50%, -50%)',
            fontFamily: 'var(--font-sans)',
            fontSize: 'calc(var(--checkbox-size) * 0.78)',
            lineHeight: 'var(--leading-none)',
        },
        '&[data-state="checked"]::after': { content: '"\\2713"' },
        '&[data-state="indeterminate"]::after': { content: '"\\2013"' },
    },
});

// ── Checkbox ──────────────────────────────────────────────────────────────
/**
 * The tick and the indeterminate bar are DRAWN, not glyphed: two borders of a
 * box rotated 45° about the elbow they share, and a pill-capped bar. Geometry
 * is what lets them scale with `--checkbox-size` and animate — a font glyph
 * can only fade, and half the fonts in the wild have no half-decent check in
 * them anyway.
 *
 * The three states set two 0|1 drivers instead of styling the marks
 * themselves. That keeps the geometry in one place and makes each state a
 * LENGTH: `--checkbox-tick: 1` grows both arms out of an elbow that is pinned
 * (`transform-origin` sits on the corner both borders meet at, so the
 * rotation never moves while the arms grow), which is a tick drawing itself
 * rather than one fading in. Two durations, one start: the short arm lands
 * first and the long one keeps going, which is the stroke order a hand uses.
 */
export const checkbox: RecipeInput = {
    component: 'checkbox',
    tokens: {
        '--checkbox-size': 'calc(var(--size-selector) * 5)',
        // ~2.4px at md, and never hairline-thin at sm.
        '--checkbox-stroke': 'max(1.5px, calc(var(--checkbox-size) * 0.12))',
        '--checkbox-tick': '0',
        '--checkbox-dash': '0',
    },
    parts: {
        root: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-sm)', cursor: 'pointer' },
            states: {
                checked: {}, unchecked: {}, indeterminate: {},
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                invalid: {}, required: {},
            },
        },
        control: {
            base: {
                display: 'inline-grid',
                placeItems: 'center',
                flex: 'none',
                width: 'var(--checkbox-size)',
                height: 'var(--checkbox-size)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-selector)',
                background: 'var(--color-base-100)',
                transition: motion('background, border-color, transform'),
            },
            states: {
                checked: { background: 'var(--hero-primary)', borderColor: 'var(--hero-primary)' },
                indeterminate: { background: 'var(--hero-primary)', borderColor: 'var(--hero-primary)' },
                unchecked: {},
                invalid: { borderColor: 'var(--hero-danger)' },
                disabled: {},
                ...focusRing,
            },
            // v3 presses inward — the radio item-control's language.
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
        indicator: {
            base: {
                position: 'relative',
                display: 'block',
                width: '100%',
                height: '100%',
                color: 'var(--hero-primary-ink)',
                lineHeight: 'var(--leading-none)',
            },
            // Each state is the pair of arm/bar lengths, so the marks
            // interpolate between states instead of swapping.
            states: {
                checked: { '--checkbox-tick': '1', '--checkbox-dash': '0' },
                indeterminate: { '--checkbox-tick': '0', '--checkbox-dash': '1' },
                unchecked: { '--checkbox-tick': '0', '--checkbox-dash': '0' },
            },
            selectors: {
                // The tick. `left`/`top` are physical on purpose — a check is
                // not mirrored in RTL, only laid out on the other side.
                //
                // The anchor is the elbow, and it is SOLVED, not eyeballed. The
                // rotated L's ink reaches `0.707·(long arm + stroke)` up-right
                // of the elbow and `0.707·(short arm)` up-left of it, so with
                // arms of 58% + stroke and 30% + stroke the ink's bounding box
                // is centred when the elbow sits at
                //   left = 0.401,  top = 0.7051 + 0.7071·stroke/box = 0.79
                // (`--checkbox-stroke` is a fixed 0.12 of the box at every step
                // of the ramp, which is what makes `top` one number). Measured
                // on the 22px control at 16× device scale, that lands the ink at
                // T 6.00 / B 5.44 and L 3.13 / R 3.44 — the residual is the
                // corner radius below trimming the elbow's lowest point.
                // Eyeballed 38%/72% had it at T 4.00 / B 7.42: 1.7px high in a
                // 20px box, a visibly empty band underneath, where HeroUI's own
                // check icon is optically centred.
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    left: '40%',
                    top: '79%',
                    width: 'calc(30% * var(--checkbox-tick))',
                    height: 'calc(58% * var(--checkbox-tick))',
                    borderRight: 'var(--checkbox-stroke) solid currentColor',
                    borderBottom: 'var(--checkbox-stroke) solid currentColor',
                    // v3's softness, at the one corner a checkmark has.
                    borderBottomRightRadius: 'calc(var(--checkbox-stroke) * 0.75)',
                    opacity: 'var(--checkbox-tick)',
                    transformOrigin: '100% 100%',
                    transform: 'translate(-100%, -100%) rotate(45deg)',
                    // Accepted cost: `width`/`height` are on the layout path, so
                    // every frame of the draw-on dirties layout, where daisy's
                    // `clip-path` and material's `scale` run on the compositor.
                    // The arms ARE two borders of this box, and `scale` would
                    // scale the stroke with them — the alternative is a third
                    // element or a clip-path polygon, i.e. a different mark.
                    // One 20px box inside a checkbox is not a layout problem;
                    // a long virtualised list of them might be.
                    transition: 'width var(--duration-fast) var(--ease-decelerate), '
                        + 'height var(--duration-normal) var(--ease-decelerate), '
                        + 'opacity var(--duration-fast) var(--ease-standard)',
                },
                // The indeterminate bar — pill-capped, grown from its middle.
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    insetInline: '24%',
                    top: '50%',
                    height: 'var(--checkbox-stroke)',
                    borderRadius: '9999px',
                    background: 'currentColor',
                    opacity: 'var(--checkbox-dash)',
                    transform: 'translateY(-50%) scaleX(var(--checkbox-dash))',
                    transition: 'transform var(--duration-normal) var(--ease-decelerate), '
                        + 'opacity var(--duration-fast) var(--ease-standard)',
                },
            },
            at: {
                'forced-colors': drawnMarkFallback('CanvasText'),
                // `--print-ink`, not `--color-base-content`: the latter is
                // white under a dark theme, so it printed white on white (#233).
                print: drawnMarkFallback('var(--print-ink)'),
            },
        },
        label: {
            base: { ...label },
            states: { checked: {}, unchecked: {}, indeterminate: {}, disabled: {} },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 4)' } } },
            md: {},
            lg: { root: { base: { '--checkbox-size': 'calc(var(--size-selector) * 6)' } } },
        },
    },
    skipStates: { root: ['focus-visible'] },
};

// ── Radio group ───────────────────────────────────────────────────────────
export const radioGroup: RecipeInput = {
    component: 'radio-group',
    tokens: { '--radio-size': 'calc(var(--size-selector) * 5)' },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: {}, required: {},
            },
            selectors: {
                '&[data-orientation="horizontal"]': { flexDirection: 'row' },
            },
        },
        label: {
            base: { ...label },
            states: {
                disabled: {},
                invalid: { color: 'var(--hero-danger)' },
                // v3 marks required with the label's own weight, not an asterisk.
                required: { fontWeight: 'var(--weight-semibold)' },
            },
        },
        item: {
            base: { display: 'inline-flex', alignItems: 'center', gap: 'var(--space-sm)', cursor: 'pointer' },
            states: {
                checked: {}, unchecked: {},
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
        },
        'item-control': {
            base: {
                display: 'inline-grid',
                placeItems: 'center',
                flex: 'none',
                width: 'var(--radio-size)',
                height: 'var(--radio-size)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: '9999px',
                background: 'var(--color-base-100)',
                transition: motion('border-color, transform'),
            },
            states: {
                checked: { borderColor: 'var(--hero-primary)' },
                unchecked: {},
                // The danger border, on the control that carries the flag
                // (#267) — after `checked`, so it holds whichever radio is
                // chosen, as the checkbox's does.
                invalid: { borderColor: 'var(--hero-danger)' },
                disabled: {},
                ...focusRing,
            },
            // v3 presses inward rather than darkening further.
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
        'item-indicator': {
            base: {
                width: 'calc(var(--radio-size) / 2)',
                height: 'calc(var(--radio-size) / 2)',
                borderRadius: '9999px',
                background: 'transparent',
                transition: motion('background'),
            },
            states: {
                checked: { background: 'var(--hero-primary)' },
                unchecked: {},
            },
        },
        'item-label': {
            base: { ...label },
            states: { checked: {}, unchecked: {}, disabled: {} },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 4)' } } },
            md: {},
            lg: { root: { base: { '--radio-size': 'calc(var(--size-selector) * 6)' } } },
        },
    },
    // The ring draws on `item-control`; `item` is the <label> row around it.
    skipStates: { item: ['focus-visible'] },
};

/**
 * CheckboxGroup (#282) — HeroUI's CheckboxGroup: a label over a stack (or
 * a row) of checkboxes. The boxes keep the checkbox recipe; the label
 * speaks Field's — danger ink when invalid, the label's own weight for
 * required. No colour axis to wire: `roles: {}`.
 */
export const checkboxGroup: RecipeInput = {
    component: 'checkbox-group',
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                invalid: {}, required: {}, readonly: {},
            },
            selectors: {
                '&[data-orientation="horizontal"]': { flexDirection: 'row', flexWrap: 'wrap', columnGap: 'var(--space-lg)' },
            },
        },
        label: {
            base: { ...label },
            states: {
                disabled: {},
                invalid: { color: 'var(--hero-danger)' },
                required: { fontWeight: 'var(--weight-semibold)' },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { gap: 'var(--space-sm)' } }, label: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { label: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
};

// ── Progress ──────────────────────────────────────────────────────────────
export const progress: RecipeInput = {
    component: 'progress',
    tokens: {
        '--progress-height': 'calc(var(--size-selector) * 2)',
        /** The value readout's ink — the one thing `complete` recolours. */
        '--progress-ink': 'var(--hero-muted)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)', width: '100%' },
            states: {
                loading: {},
                // A finished bar is a full bar, so `complete` cannot be the
                // fill's own colour without giving v3 a second accent. It is
                // the READOUT that settles onto the accent instead, and the
                // fill picks up the hairline below.
                complete: { '--progress-ink': 'var(--hero-primary)' },
                indeterminate: {},
            },
        },
        label: {
            base: { ...label },
        },
        track: {
            base: {
                width: '100%',
                height: 'var(--progress-height)',
                background: 'var(--color-base-300)',
                borderRadius: '9999px',
                overflow: 'hidden',
            },
        },
        range: {
            base: {
                height: '100%',
                background: 'var(--hero-primary)',
                borderRadius: '9999px',
                transition: motion('width, box-shadow'),
            },
            states: {
                loading: {},
                // v3 keeps its one accent, so completion is depth rather than
                // hue: the inset hairline that every other v3 fill carries
                // when it is done being provisional. The track is fully
                // covered at 100%, which is why the cue lives here.
                complete: {
                    boxShadow: 'inset 0 0 0 var(--border) '
                        + 'color-mix(in oklab, var(--hero-primary-ink) 70%, transparent)',
                },
                indeterminate: { width: '40%', animation: 'hero-indeterminate 1.2s ease-in-out infinite' },
            },
            // A looping animation must STOP under reduced motion, not speed
            // up — which is why its duration is a literal rather than a
            // `var(--duration-*)` that would collapse to 0.
            at: {
                'reduced-motion': {
                    states: { indeterminate: { animation: 'none', width: '100%' } },
                },
            },
        },
        'value-text': {
            base: {
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                color: 'var(--progress-ink)',
                transition: motion('color'),
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--progress-height': 'calc(var(--size-selector) * 1.5)' } } },
            md: {},
            lg: { root: { base: { '--progress-height': 'calc(var(--size-selector) * 3)' } } },
        },
    },
    keyframes: {
        // Logical, so the sweep runs the way the bar fills — `margin-inline-start`
        // is animatable and direction-aware on its own. The determinate `width`,
        // an ordinary flow child, was already mirroring while this travelled the
        // other way.
        'hero-indeterminate': 'from { margin-inline-start: -40%; } to { margin-inline-start: 100%; }',
    },
};

// ── Slider ────────────────────────────────────────────────────────────────
export const slider: RecipeInput = {
    component: 'slider',
    tokens: {
        '--slider-accent': 'var(--hero-primary)',
        '--slider-track-size': 'calc(var(--size-selector) * 2)',
        '--slider-thumb-size': 'calc(var(--size-selector) * 5)',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)', width: '100%' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        label: {
            base: { ...label },
            states: { disabled: {} },
        },
        // A custom skin (`appearance: none`): Blink ignores thumb-pseudo
        // styling on a native slider, and Chrome treats range inputs as
        // always `:focus-visible` — so the offset ring would read as stuck.
        // Each state sets ONE custom property the vendor thumb pseudos read
        // (they cannot share a selector list), and the filled track reads the
        // runtime-published `--slider-percent` as a gradient stop.
        control: {
            base: {
                appearance: 'none',
                width: '100%',
                height: 'calc(var(--slider-thumb-size) + var(--size-selector) * 2)',
                margin: '0',
                background: 'transparent',
                cursor: 'pointer',
                outline: 'none',
                accentColor: 'var(--slider-accent)',
                '--slider-ring': 'transparent',
                '--slider-thumb-scale': '1',
                '--slider-track': 'linear-gradient(to right, '
                    + 'var(--slider-accent) var(--slider-percent, 50%), var(--color-base-300) 0)',
            },
            states: {
                // The ring IS the focus indicator here — see the skin comment.
                'focus-visible': { '--slider-ring': 'var(--hero-focus)' },
                pressed: { '--slider-thumb-scale': '0.94' },
                // `invalid` is semantic: the whole fill turns danger.
                invalid: { '--slider-accent': 'var(--hero-danger)' },
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { cursor: 'not-allowed' },
            },
            selectors: {
                '&::-webkit-slider-runnable-track': {
                    height: 'var(--slider-track-size)',
                    borderRadius: '9999px',
                    background: 'var(--slider-track)',
                },
                '&::-webkit-slider-thumb': {
                    appearance: 'none',
                    width: 'var(--slider-thumb-size)',
                    height: 'var(--slider-thumb-size)',
                    marginTop: 'calc((var(--slider-track-size) - var(--slider-thumb-size)) / 2)',
                    borderRadius: '9999px',
                    border: 'var(--border) solid var(--hero-line)',
                    background: 'var(--color-base-100)',
                    boxShadow: '0 0 0 2px var(--slider-ring), var(--shadow-sm)',
                    transform: 'scale(var(--slider-thumb-scale))',
                    transition: motion('box-shadow, transform'),
                },
                '&::-moz-range-track': {
                    height: 'var(--slider-track-size)',
                    borderRadius: '9999px',
                    background: 'var(--slider-track)',
                },
                '&::-moz-range-thumb': {
                    width: 'var(--slider-thumb-size)',
                    height: 'var(--slider-thumb-size)',
                    borderRadius: '9999px',
                    border: 'var(--border) solid var(--hero-line)',
                    background: 'var(--color-base-100)',
                    boxShadow: '0 0 0 2px var(--slider-ring), var(--shadow-sm)',
                    transform: 'scale(var(--slider-thumb-scale))',
                    transition: motion('box-shadow, transform'),
                },
            },
            at: {
                // Native rendering knows forced colors better than a custom
                // skin; the retained accentColor keeps the fallback branded.
                'forced-colors': {
                    base: { appearance: 'auto', '--slider-ring': 'transparent' },
                },
            },
        },
        // The composed range projection (#325): the same rail and paper disc
        // as the rebuilt control, as real parts. The thumb's edge is the
        // switch's 75%-muted border — `--hero-line` on this rail is the ring
        // nobody can see (#228).
        track: {
            base: {
                height: 'var(--slider-track-size)',
                marginBlock: 'calc((var(--slider-thumb-size) - var(--slider-track-size)) / 2 + var(--size-selector))',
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
                borderRadius: '9999px',
                border: 'var(--border) solid color-mix(in oklab, var(--hero-muted) 75%, transparent)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-sm)',
                cursor: 'pointer',
                outline: 'none',
                // Over the ticks, which sit over the filled span.
                zIndex: '1',
                touchAction: 'none',
                transition: motion('box-shadow, scale'),
            },
            states: {
                pressed: { scale: '0.94' },
                'focus-visible': { boxShadow: '0 0 0 2px var(--hero-focus), var(--shadow-sm)' },
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { cursor: 'not-allowed' },
            },
        },
        // HeroUI's `showTooltip` (#490): the thumb's value in the tooltip's
        // inverted chip over the disc, shown while it is dragged or
        // keyboard-focused. Where it sits is web geometry (targets.web).
        'thumb-value': {
            base: {
                position: 'absolute',
                padding: 'var(--space-2xs) var(--space-xs)',
                borderRadius: 'var(--radius-selector)',
                background: 'var(--color-base-content)',
                color: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                lineHeight: '1.25',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                opacity: '0',
                transition: motion('opacity'),
            },
            states: {
                pressed: { opacity: '1' },
                'focus-visible': { opacity: '1' },
            },
        },
        // A tick through the rail; on the filled span it takes the primary's
        // own ink, above the span that would otherwise cover it (#490).
        mark: {
            base: {
                zIndex: '1',
                paddingBlockStart: 'calc(var(--slider-track-size) + var(--space-2xs))',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                lineHeight: '1',
                whiteSpace: 'nowrap',
                color: 'var(--hero-muted)',
            },
            states: {
                active: { '--slider-stop-ink': 'var(--hero-primary-ink)' },
                inactive: { '--slider-stop-ink': 'var(--hero-muted)' },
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
            base: { fontFamily: 'var(--font-sans)', fontSize: 'var(--text-xs)', color: 'var(--hero-muted)' },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--slider-thumb-size': 'calc(var(--size-selector) * 4)' } } },
            md: {},
            lg: {
                root: {
                    base: {
                        '--slider-thumb-size': 'calc(var(--size-selector) * 6)',
                        '--slider-track-size': 'calc(var(--size-selector) * 2.5)',
                    },
                },
            },
        },
    },
    // The focus indicator lives on the control's thumb; `invalid` recolours
    // the fill there too.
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
                            width: 'calc(var(--slider-thumb-size) + var(--size-selector) * 2)',
                            height: 'var(--slider-length)',
                            '--slider-track': 'linear-gradient(to top, var(--slider-accent) var(--slider-percent, 50%), var(--color-base-300) 0)',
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
                            marginInline: 'calc((var(--slider-thumb-size) - var(--slider-track-size)) / 2 + var(--size-selector))',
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
    tokens: disclosureTokens,
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', color: 'var(--color-base-content)' },
            // `orientation="horizontal"` (#276): the rows become columns, and
            // the dividing hairline turns with them.
            selectors: { '&[data-orientation="horizontal"]': { flexDirection: 'row', alignItems: 'start' } },
        },
        // Hairline-divided rows, no outer box — v3 keeps the frame this light.
        item: withPresence(disclosurePresence, {
            base: { borderBlockEnd: 'var(--border) solid var(--hero-line)' },
            states: {
                open: {},
                closed: {},
                disabled: { opacity: 'var(--disabled-opacity)' },
            },
            selectors: {
                '&:last-child': { borderBlockEnd: 'none' },
                '[data-scope="accordion"][data-part="root"][data-orientation="horizontal"] > &': {
                    flex: '1 1 0',
                    minInlineSize: '0',
                    borderBlockEnd: 'none',
                    borderInlineEnd: 'var(--border) solid var(--hero-line)',
                },
                '[data-scope="accordion"][data-part="root"][data-orientation="horizontal"] > &:last-child': { borderInlineEnd: 'none' },
            },
        }),
        trigger: disclosureTrigger,
        indicator: disclosureIndicator,
        panel: disclosurePanel,
    },
    variants: { size: disclosureSizes },
};

// ── Select ────────────────────────────────────────────────────────────────

/**
 * HeroUI's listbox popover, sized by the geometry the anchored-position
 * strategy publishes (#278): the trigger's width (`--anchor-width`, 12rem
 * otherwise) — HeroUI's popover matches its trigger — and never taller than
 * the room on the side it opened to (`--available-height`), scrolling past
 * HeroUI's 16rem `maxListboxHeight`. Border-box, so both bounds measure the
 * box the strategy positions.
 */
const anchoredListbox: CssProps = {
    boxSizing: 'border-box',
    minWidth: 'var(--anchor-width, 12rem)',
    maxHeight: 'min(16rem, var(--available-height, 16rem))',
    overflowY: 'auto',
};

export const select: RecipeInput = {
    component: 'select',
    tokens: { '--select-text': 'var(--text-sm)' },
    parts: {
        // Positioned: the clear-trigger sits over the trigger's inline end.
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', position: 'relative' },
            states: { disabled: {}, invalid: {}, required: {} },
        },
        trigger: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-md)',
                minWidth: '12rem',
                padding: 'var(--space-sm) var(--space-md)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--select-text)',
                cursor: 'pointer',
                transition: motion('border-color, background'),
            },
            states: {
                open: { borderColor: 'var(--hero-primary)' },
                closed: {},
                hover: { borderColor: 'var(--color-base-content)' },
                invalid: { borderColor: 'var(--hero-danger)' },
                placeholder: { color: 'var(--hero-muted)' },
                // Readonly answers to nothing, so it does not invite a click.
                readonly: { cursor: 'default' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            // A tint, not a scale — a full-width field would visibly shear.
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-200)' },
            },
        },
        value: {
            base: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
            states: { placeholder: { color: 'var(--hero-muted)' } },
        },
        indicator: {
            base: { flex: 'none', color: 'var(--hero-muted)', transition: motion('rotate') },
            states: {
                open: { rotate: '180deg' },
                closed: {},
                // Room for the clear-trigger laid over the field (#280) — the
                // `clearable` flag the runtime stamps while it renders (#387).
                clearable: { marginInlineStart: 'calc(var(--space-2xl) + var(--space-sm))' },
            },
        },
        // Clears the selection (#280): HeroUI's clear button in the field's
        // end content, before the chevron — muted ink that firms up on a
        // base-300 wash, the focus ring on keyboard focus.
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
                background: 'transparent',
                color: 'var(--hero-muted)',
                font: 'inherit',
                fontSize: 'var(--select-text)',
                lineHeight: 'var(--leading-none)',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
                transition: motion('background, color'),
            },
            states: {
                hover: { background: 'var(--color-base-300)', color: 'var(--color-base-content)' },
                ...focusRing,
            },
        },
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: {
                margin: '0',
                padding: 'var(--space-2xs)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-lg)',
                ...anchoredListbox,
            },
        }),
        // The optgroup equivalent (#325) — the menu's group grammar.
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-xs) var(--space-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--hero-muted)',
            },
        },
        // A windowed group's heading (#127): the same overline as the label,
        // as a row of the flat window instead of inside a `group`.
        'group-heading': {
            base: {
                padding: 'var(--space-xs) var(--space-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--hero-muted)',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                borderRadius: 'var(--radius-selector)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--select-text)',
                color: 'var(--color-base-content)',
                cursor: 'pointer',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                selected: { color: 'var(--hero-primary)', fontWeight: 'var(--weight-medium)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            // The menu-item press — the same row language, one popup over.
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        'item-indicator': {
            base: { flex: 'none', color: 'var(--hero-primary)' },
            states: { selected: {} },
        },
        // The menu's rule between runs of options (#280).
        separator: {
            base: { height: 'var(--border)', margin: 'var(--space-2xs) 0', background: 'var(--hero-line)' },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--select-text': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--select-text': 'var(--text-md)' } } },
        },
    },
};

// ── Button ────────────────────────────────────────────────────────────────
export const button: RecipeInput = {
    component: 'button',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--btn-fill': 'The fill the variant paints.',
            '--btn-ink': 'The label ink.',
            '--btn-line': 'The border colour (transparent unless the variant draws one).',
        },
    },
    /**
     * The un-attributed render IS `variant="primary"` at `size="md"`, so the
     * defaults live here rather than in `defaultVariants` — no `:not([…])`
     * mirror is emitted and the variants only rebind (the "toast shape").
     */
    tokens: {
        '--btn-fill': 'var(--hero-primary)',
        '--btn-ink': 'var(--hero-primary-ink)',
        '--btn-line': 'transparent',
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
                border: 'calc(var(--border) * 2) solid currentColor',
                borderBlockStartColor: 'transparent',
                animation: 'zero-heroui-btn-spin 0.7s linear infinite',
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
                // v3 sizes to its content — v2's min-widths are gone.
                width: 'fit-content',
                padding: 'var(--space-sm) var(--space-lg)',
                border: 'var(--border) solid var(--btn-line)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--btn-fill)',
                color: 'var(--btn-ink)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background, border-color, opacity, transform'),
            },
            states: {
                // Work in flight (`loading`, #50) — the same reading as `pending`
                // below: a fade held at 0.8 so the label clears 3:1 (#263).
                loading: { cursor: 'progress', opacity: '0.8' },
                hover: { filter: 'brightness(0.95)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed', filter: 'none' },
                ...focusRing,
            },
            // v3 presses inward rather than darkening further.
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
    },
    variants: {
        /**
         * The fused axis. Note what is NOT here: any notion of colour a
         * consumer could pass separately. `danger` is a variant.
         */
        variant: {
            primary: { root: { base: { '--btn-fill': 'var(--hero-primary)', '--btn-ink': 'var(--hero-primary-ink)', '--btn-line': 'transparent' } } },
            secondary: {
                root: {
                    base: {
                        '--btn-fill': 'var(--color-base-100)',
                        '--btn-ink': 'var(--color-base-content)',
                        '--btn-line': 'var(--hero-line)',
                    },
                },
            },
            tertiary: { root: { base: { '--btn-fill': 'transparent', '--btn-ink': 'var(--hero-muted)', '--btn-line': 'transparent' } } },
            outline: { root: { base: { '--btn-fill': 'transparent', '--btn-ink': 'var(--hero-primary)', '--btn-line': 'var(--hero-primary)' } } },
            ghost: { root: { base: { '--btn-fill': 'transparent', '--btn-ink': 'var(--color-base-content)', '--btn-line': 'transparent' } } },
            danger: { root: { base: { '--btn-fill': 'var(--hero-danger)', '--btn-ink': 'var(--hero-danger-ink)', '--btn-line': 'transparent' } } },
            'danger-soft': { root: { base: { '--btn-fill': 'var(--hero-danger-soft)', '--btn-ink': 'var(--hero-danger)', '--btn-line': 'transparent' } } },
        },
        size: {
            sm: { root: { base: { padding: 'var(--space-xs) var(--space-md)', fontSize: 'var(--text-xs)' } } },
            // `md` is the un-attributed render — the base already IS it.
            md: {},
            lg: { root: { base: { padding: 'var(--space-md) var(--space-xl)', fontSize: 'var(--text-md)' } } },
        },
    },
    /** HeroUI's `isIconOnly` / `isPending` — presence-only, no value. */
    modifiers: {
        'icon-only': {
            root: { base: { padding: 'var(--space-sm)', aspectRatio: '1', gap: '0' } },
        },
        /**
         * `pending` is a LOADING state, not a disabled one: the reader is
         * waiting on that label, so it gets no WCAG 1.4.3 carve-out and no
         * lower floor. At 0.7 the group fade took the label with the fill and
         * dropped `primary` to 2.92:1 and `outline` to 2.97:1 on the light
         * theme (#263) — under the floor by a hair, in the one state where the
         * text matters most.
         *
         * 0.8 keeps the fade legible as a fade (with `cursor: progress` saying
         * the rest) while clearing 3:1 on every variant and theme.
         */
        pending: {
            root: { base: { cursor: 'progress', opacity: '0.8' } },
        },
    },
    compoundVariants: [
        {
            // A destructive icon button reads as a target, not a label — the
            // first `compoundVariants` entry in the repo that matches a
            // presence-only modifier rather than only axis values.
            match: { variant: 'danger', 'icon-only': true },
            parts: { root: { base: { borderRadius: '9999px' } } },
        },
    ],
    keyframes: { 'zero-heroui-btn-spin': 'to { transform: rotate(360deg) }' },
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
                // v3 avatars are circles, not rounded squares.
                borderRadius: '9999px',
                overflow: 'hidden',
                verticalAlign: 'middle',
                background: 'var(--color-base-200)',
            },
            states: { loading: {}, loaded: {}, error: {} },
        },
        image: {
            base: { gridArea: '1 / 1', width: '100%', height: '100%', objectFit: 'cover' },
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
                fontWeight: 'var(--weight-medium)',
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
        // `overflow: hidden` clips the image and the fallback alike. `rounded` is HeroUI's `radius="sm"`; the default is the circle.
        shape: {
            circle: { root: { base: { borderRadius: '9999px' } } },
            square: { root: { base: { borderRadius: '0' } } },
            rounded: { root: { base: { borderRadius: 'var(--radius-selector)' } } },
        },
        size: {
            sm: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 8)', '--avatar-text': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--avatar-size': 'calc(var(--size-selector) * 12)', '--avatar-text': 'var(--text-md)' } } },
        },
    },
};

// ── Avatar group ──────────────────────────────────────────────────────────
/**
 * HeroUI v3's `AvatarGroup` (#297): circles overlapping by a fifth, each
 * cut out of the one before by a background ring (`ring-2 ring-background`),
 * and the "+N" count as one more circle in the default avatar's fill. No
 * colour axis here (`roles: {}`); the group's `size` borrows the avatar's
 * own size step (`composes`), so a group sizes its faces without a prop on
 * each, and an avatar's own `size` still wins.
 */
const avatarGroupSteps: Record<string, [string, string]> = {
    sm: ['calc(var(--size-selector) * 8)', 'var(--text-xs)'],
    lg: ['calc(var(--size-selector) * 12)', 'var(--text-md)'],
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
                marginInlineStart: 'calc(var(--avatar-group-size) * -0.2)',
                borderRadius: '9999px',
                boxShadow: '0 0 0 2px var(--color-base-100)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--avatar-group-text)',
                fontWeight: 'var(--weight-medium)',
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
                    base: { boxShadow: '0 0 0 2px var(--color-base-100)' },
                    selectors: {
                        '&:not(:first-child)': { marginInlineStart: 'calc(var(--avatar-group-size) * -0.2)' },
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
        size: {
            ...Object.fromEntries(Object.entries(avatarGroupSteps).map(([size, [box, text]]) => [size, { root: { base: {
                '--avatar-group-size': box, '--avatar-group-text': text,
            } } }])),
            md: {},
        },
    },
};

// ── Toast ─────────────────────────────────────────────────────────────────
const TOAST_FANNED = '[data-scope="toast"][data-part="viewport"][data-state="open"] > &';
const TOAST_STACKED = '[data-scope="toast"][data-part="viewport"]:not([data-state="open"]) > &';
/** The indicator's marks, cut from its fill — not mirrored in RTL (a tick is not a direction). */
const TOAST_CHECK = 'polygon(15.1% 41.3%, 1% 55%, 37.6% 92.8%, 99% 19.8%, 83.9% 7.2%, 36.6% 63.5%)';
const TOAST_CROSS = 'polygon(20% 8%, 50% 38%, 80% 8%, 92% 20%, 62% 50%, 92% 80%, 80% 92%, 50% 62%, 20% 92%, 8% 80%, 38% 50%, 8% 20%)';

/**
 * Toast presence is runtime-managed — the one popup-shaped component where
 * `@starting-style`/`allow-discrete` must NOT be used: zero mounts the root
 * `closed`, flips it `open` a frame later, and keeps it mounted after
 * dismissal until the longest transition here finishes. Both directions are
 * the ordinary two-state transition. The viewport IS the top-layer popover
 * (`popover="manual"`), so its recipe neutralizes the UA popover box —
 * `inset`, border, Canvas fill — and lets `data-placement` position it.
 */
export const toast: RecipeInput = {
    component: 'toast',
    tokens: { '--toast-mark': '1rem' },
    parts: {
        viewport: {
            base: {
                position: 'fixed',
                inset: 'auto',
                margin: '0',
                padding: 'var(--space-xl)',
                border: 'none',
                background: 'transparent',
                overflow: 'visible',
                width: 'min(24rem, 100vw)',
                listStyle: 'none',
                // The deck sits on the placement's edge; `--toast-lift` is
                // which way "behind" is — up from a bottom edge, down from a
                // top one.
                alignItems: 'end',
                '--toast-lift': '-1',
                pointerEvents: 'none',
            },
            // The stack's two layouts are painted on its toasts (the root's
            // fanned selector), not on the viewport box itself.
            states: { open: {}, closed: {} },
            selectors: {
                // The UA hides closed popovers by unsetting display — an
                // unconditional `display: grid` would defeat that. One grid
                // cell: the toasts are a deck (see the root), not a column.
                '&:popover-open': { display: 'grid' },
                '&[data-placement^="top"]': { alignItems: 'start', '--toast-lift': '1' },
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
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 'var(--space-md)',
                minWidth: '18rem',
                padding: 'var(--space-md) var(--space-lg)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-lg)',
                opacity: '0',
                // heroui is the one skin whose toast enters on the INLINE axis;
                // the other five use `translateY`, which no writing direction
                // touches. So this is the only one that has to know which way
                // "in" is — and it did not: a flat `translateX(8px)` entered from
                // the physical right, which is the wrong side under RTL and the
                // wrong side for a `*-start` placement even in LTR.
                //
                // The offset is signed by the placement, and `--toast-dir` flips
                // the axis, because `transform` has no logical form. The centred
                // placements keep the end-side entry they already had.
                '--toast-from': '8px',
                '--toast-dir': '1',
                transform: `${SWIPE} translateX(calc(var(--toast-dir) * var(--toast-from)))`,
                // The swipe is the runtime's: no pan or pinch starts on a toast.
                touchAction: 'none',
                // HeroUI's stacked toasts (#292): at rest a deck on the edge,
                // newest in front, each older card a step behind and smaller
                // with its content faded; fanned into a column while the
                // viewport is `open`. `--toast-offset` — the measured height
                // of the newer cards in front — is the column's arithmetic.
                // `translate`/`scale` are separate from the enter/exit
                // `transform`, so the two compose.
                gridArea: '1 / 1',
                position: 'relative',
                zIndex: 'var(--toast-index)',
                '--toast-depth': 'calc(var(--toast-count) - var(--toast-index) - 1)',
                translate: '0 calc(var(--toast-lift) * var(--toast-depth) * var(--space-md))',
                scale: 'calc(1 - var(--toast-depth) * 0.05)',
                transition: `${motion('opacity, transform')}, `
                    + 'translate var(--duration-normal) var(--ease-standard), '
                    + 'scale var(--duration-normal) var(--ease-standard)',
            },
            states: {
                open: { opacity: '1', transform: SWIPE },
                closed: {},
            },
            selectors: {
                // Mid-swipe the toast tracks the pointer, not a transition.
                '&[data-swiping]': { transition: 'none', userSelect: 'none' },
                '&[data-placement$="-start"]': { '--toast-from': '-8px' },
                [`&${rtl}`]: { '--toast-dir': '-1' },
                [TOAST_FANNED]: {
                    translate: '0 calc(var(--toast-lift) * (var(--toast-offset) + var(--toast-depth) * var(--space-sm)))',
                    scale: '1',
                },
                // The gap between fanned cards is still the stack: a bridge
                // on each card's far side keeps the pointer in while it
                // crosses, or the column would fold under it.
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    insetInline: '0',
                    blockSize: 'var(--space-sm)',
                    insetBlockEnd: '100%',
                },
                '&[data-placement^="top"]::after': { insetBlockEnd: 'auto', insetBlockStart: '100%' },
                [`${TOAST_STACKED}:not(:last-child) > *`]: { opacity: '0' },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' }, states: { open: { transform: SWIPE } } },
            },
        },
        // The promise status, leading the row: v3's spinner ring while
        // loading, then a tick or a cross cut from the fill.
        indicator: {
            base: {
                flexShrink: '0',
                alignSelf: 'center',
                inlineSize: 'var(--toast-mark)',
                blockSize: 'var(--toast-mark)',
                boxSizing: 'border-box',
            },
            states: {
                loading: {
                    borderRadius: '50%',
                    border: 'calc(var(--border) * 2) solid var(--hero-line)',
                    borderBlockStartColor: 'var(--hero-primary)',
                    animation: 'zero-heroui-toast-spin 0.7s linear infinite',
                },
                complete: { background: 'var(--hero-primary)', clipPath: TOAST_CHECK },
                error: { background: 'var(--hero-danger)', clipPath: TOAST_CROSS },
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
            base: {
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--color-base-content)',
            },
        },
        description: {
            base: { fontFamily: 'var(--font-sans)', fontSize: 'var(--text-sm)', color: 'var(--hero-muted)' },
        },
        action: {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'var(--hero-primary)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                cursor: 'pointer',
                borderRadius: 'var(--radius-selector)',
            },
            states: {
                hover: { textDecoration: 'underline' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
        },
        close: {
            ...iconClose,
            base: { ...iconClose.base, marginInlineStart: 'auto' },
        },
    },
    variants: {
        // Size moves the card's box and its type together — the three text
        // parts carry fixed sizes, so each step restates them. There is no
        // colour axis to wire: `roles: {}`.
        size: {
            sm: {
                root: { base: { padding: 'var(--space-sm) var(--space-md)' } },
                title: { base: { fontSize: 'var(--text-xs)' } },
                description: { base: { fontSize: 'var(--text-xs)' } },
                action: { base: { fontSize: 'var(--text-xs)' } },
            },
            // `md` is the un-attributed render — the base already IS it.
            md: {},
            lg: {
                root: { base: { padding: 'var(--space-lg) var(--space-xl)' } },
                title: { base: { fontSize: 'var(--text-md)' } },
                description: { base: { fontSize: 'var(--text-md)' } },
                action: { base: { fontSize: 'var(--text-md)' } },
            },
        },
    },
    keyframes: { 'zero-heroui-toast-spin': 'to { transform: rotate(360deg); }' },
};

// ── Combobox ──────────────────────────────────────────────────────────────
export const combobox: RecipeInput = {
    component: 'combobox',
    tokens: { '--combobox-text': 'var(--text-sm)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column' },
            states: { disabled: {}, invalid: {}, required: {} },
        },
        // The field chrome — the select trigger's language, split so the
        // input and the disclosure button sit joined inside one border.
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                minWidth: '12rem',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--color-base-100)',
                transition: motion('border-color'),
            },
            states: {
                open: { borderColor: 'var(--hero-primary)' },
                closed: {},
                hover: { borderColor: 'var(--color-base-content)' },
                invalid: { borderColor: 'var(--hero-danger)' },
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
                padding: 'var(--space-sm) var(--space-md)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--combobox-text)',
            },
            states: {
                open: {}, closed: {},
                disabled: { cursor: 'not-allowed' },
                invalid: {}, required: {}, readonly: {},
            },
            selectors: {
                '&::placeholder': { color: 'var(--hero-muted)' },
            },
        },
        // A chosen value under `multiple` (#39): a chip in the control, before
        // the input. Symmetric metrics only — the physical-direction lint and
        // the lynx emitter both refuse a one-sided inset.
        // HeroUI's flat chip: a base-200 pill.
        tag: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-2xs)',
                margin: 'var(--space-2xs)',
                padding: 'var(--space-2xs) var(--space-sm)',
                background: 'var(--color-base-200)',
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
                color: 'var(--hero-muted)',
                font: 'inherit',
                borderRadius: 'var(--radius-selector)',
                padding: '0 var(--space-2xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background, color, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-300)', color: 'var(--color-base-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' } },
        },
        trigger: {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'var(--hero-muted)',
                padding: '0 var(--space-md)',
                cursor: 'pointer',
                transition: motion('rotate, transform'),
            },
            states: {
                open: { rotate: '180deg' },
                closed: {},
                disabled: { cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
        // Clears the value and the text (#280): HeroUI's clear button in
        // the end content, before the chevron — muted, firming on hover.
        'clear-trigger': {
            base: {
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'var(--hero-muted)',
                font: 'inherit',
                padding: '0 var(--space-xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('color'),
            },
            states: { hover: { color: 'var(--color-base-content)' } },
        },
        popup: withPresence(popupPresence('translateY(-4px)'), {
            base: {
                margin: '0',
                padding: 'var(--space-2xs)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                boxShadow: 'var(--shadow-lg)',
                ...anchoredListbox,
            },
        }),
        // The optgroup equivalent (#325) — the menu's group grammar.
        group: { base: {} },
        'group-label': {
            base: {
                padding: 'var(--space-xs) var(--space-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--hero-muted)',
            },
        },
        // A windowed group's heading (#127): the same overline as the label,
        // as a row of the flat window instead of inside a `group`.
        'group-heading': {
            base: {
                padding: 'var(--space-xs) var(--space-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--hero-muted)',
            },
        },
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                borderRadius: 'var(--radius-selector)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--combobox-text)',
                color: 'var(--color-base-content)',
                cursor: 'pointer',
            },
            states: {
                highlighted: { background: 'var(--color-base-200)' },
                selected: { color: 'var(--hero-primary)', fontWeight: 'var(--weight-medium)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            // The menu-item press — the same row language, one popup over.
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        'item-indicator': {
            base: { flex: 'none', color: 'var(--hero-primary)' },
            states: { selected: {} },
        },
        empty: {
            base: {
                padding: 'var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--combobox-text)',
                color: 'var(--hero-muted)',
                textAlign: 'center',
            },
        },
        // The list still arriving (#280): the empty row's muted ink.
        loading: {
            base: {
                padding: 'var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--combobox-text)',
                color: 'var(--hero-muted)',
                textAlign: 'center',
            },
        },
        // The menu's rule between runs of options (#280).
        separator: {
            base: { height: 'var(--border)', margin: 'var(--space-2xs) 0', background: 'var(--hero-line)' },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--combobox-text': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--combobox-text': 'var(--text-md)' } } },
        },
    },
    // The ring draws on `control`; the input and the trigger sit inside it.
    skipStates: { input: ['focus-visible'], trigger: ['focus-visible'] },
};

// ── Number input ──────────────────────────────────────────────────────────
export const numberInput: RecipeInput = {
    component: 'number-input',
    tokens: { '--number-input-text': 'var(--text-sm)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...label },
            states: {
                disabled: {},
                invalid: { color: 'var(--hero-danger)' },
                // v3 marks required with the label's own weight, not an asterisk.
                required: { fontWeight: 'var(--weight-semibold)' },
            },
        },
        // The field chrome (the combobox split): the ring and the invalid
        // border draw on the box; input and steppers sit joined inside it.
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--color-base-100)',
                transition: motion('border-color'),
            },
            states: {
                hover: { borderColor: 'var(--color-base-content)' },
                invalid: { borderColor: 'var(--hero-danger)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                ...focusRing,
            },
        },
        input: {
            base: {
                width: '4.5rem',
                minWidth: '0',
                appearance: 'none',
                border: 'none',
                outline: 'none',
                background: 'transparent',
                padding: 'var(--space-sm) var(--space-md)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--number-input-text)',
                textAlign: 'center',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                invalid: {}, required: {}, readonly: {},
            },
            selectors: {
                '&::placeholder': { color: 'var(--hero-muted)' },
            },
        },
        // Steppers as ghost squares flanking the readout — muted until
        // hovered, no seams; the shared border already frames them.
        'increment-trigger': {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                background: 'transparent',
                color: 'var(--hero-muted)',
                borderRadius: 'var(--radius-selector)',
                padding: '0 var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--number-input-text)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                userSelect: 'none',
                transition: motion('background, color, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)', color: 'var(--color-base-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
        'decrement-trigger': {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: 'none',
                background: 'transparent',
                color: 'var(--hero-muted)',
                borderRadius: 'var(--radius-selector)',
                padding: '0 var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--number-input-text)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                userSelect: 'none',
                transition: motion('background, color, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)', color: 'var(--color-base-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
    },
    variants: {
        size: {
            sm: {
                root: { base: { '--number-input-text': 'var(--text-xs)' } },
                input: { base: { padding: 'var(--space-xs) var(--space-sm)' } },
            },
            md: {},
            lg: {
                root: { base: { '--number-input-text': 'var(--text-md)' } },
                input: { base: { padding: 'var(--space-md) var(--space-lg)' } },
            },
        },
    },
    // The ring draws on `control`; the input delegates.
    skipStates: { input: ['focus-visible'] },
};

// ── Rating group ──────────────────────────────────────────────────────────
/**
 * One clipped paint layer of the star: `track` is what shows where the fill
 * has not reached, and the fill itself is a flat image layer whose
 * `background-size` the states drive. Used twice — the silhouette, and the
 * hollow inside it.
 */
const ratingLayer = (track: string): CssProps => ({
    content: '""',
    position: 'absolute',
    clipPath: 'var(--rating-star)',
    backgroundColor: track,
    backgroundImage: 'linear-gradient(to right, var(--hero-primary) 0 100%)',
    backgroundRepeat: 'no-repeat',
    backgroundSize: 'var(--rating-fill-stop) 100%',
    transition: motion('background-size'),
});

/**
 * What the fill layer becomes under forced colours: the mode revalues author
 * paint, so the layer names a SYSTEM colour instead — the only way a painted
 * fill still adapts to the user's palette rather than vanishing into it. The
 * opt-out that makes it stick is on the item (see the `forced-colors` block).
 */
const ratingSystemFill: CssProps = {
    backgroundImage: 'linear-gradient(to right, Highlight 0 100%)',
};

/**
 * The print stand-in for the drawn star: glyph ink instead of background
 * paint (#25). `☆` (U+2606) underneath, `★` (U+2605) on top — the runtime's
 * own default pair, so no font coverage is at stake — each clipped to its side
 * of `--rating-fill-stop`, so a half is half a solid star beside half an
 * outline one and the state stays geometric. Both in `--print-ink`: paper is
 * not theme-aware (#233), and the solid/outline shape is what separates them.
 * The item's `color: transparent` is inherited, so each glyph restores its own
 * ink; the fill still grows from the leading edge.
 */
const ratingPrintGlyph = (content: string, clipPath: string): CssProps => ({
    content,
    inset: '0',
    clipPath,
    backgroundColor: 'transparent',
    backgroundImage: 'none',
    color: 'var(--print-ink)',
    WebkitTextFillColor: 'currentcolor',
    fontSize: 'var(--rating-size)',
    lineHeight: 'var(--leading-none)',
    textAlign: 'center',
});

const ratingPrintGlyphs: PartStyles = {
    selectors: {
        '&::before': ratingPrintGlyph('"\\2606"', 'inset(0 0 0 var(--rating-fill-stop))'),
        '&::after': ratingPrintGlyph('"\\2605"', 'inset(0 calc(100% - var(--rating-fill-stop)) 0 0)'),
        [`&${rtl}::before`]: { clipPath: 'inset(0 var(--rating-fill-stop) 0 0)' },
        [`&${rtl}::after`]: { clipPath: 'inset(0 0 0 calc(100% - var(--rating-fill-stop)))' },
    },
};

/**
 * The star is DRAWN — a clip-path polygon over a two-layer paint — and the
 * item's own symbol is hidden behind it. Two reasons, both load-bearing:
 *
 *  - `full` and `half` used to be the same colour, so a half star was a full
 *    star. Here the fill is one flat layer whose `background-size` is
 *    0% / 50% / 100%, so `half` is a real geometric half of the same shape,
 *    and it INTERPOLATES: the fill wipes across the symbol as the hover
 *    preview moves over the row.
 *  - zero's fallback symbol cannot say `half` at all. U+2BEA (⯪) is shipped by
 *    almost no system font — it rendered as a tofu box on macOS — so the
 *    default `half` is a full `★` (#222), identical to `full`. Drawing the star
 *    means the three states never depend on a font, or on that default, at all.
 *
 * A consumer symbol (the default slot exists for SVGs) opts out through
 * `:has(*)` and takes plain per-state ink instead; it gets `state` in the slot
 * and can draw its own half.
 */
export const ratingGroup: RecipeInput = {
    component: 'rating-group',
    tokens: {
        '--rating-size': 'calc(var(--size-selector) * 6)',
        /** How much of the star the fill covers — the whole state axis. */
        '--rating-fill-stop': '0%',
        /** Ink for a symbol we don't draw — a consumer's own SVG or glyph. */
        '--rating-symbol': 'var(--hero-muted)',
        /** A five-pointed star, as one clip. */
        '--rating-star': 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, '
            + '50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
    },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...label },
            states: {
                disabled: {},
                invalid: { color: 'var(--hero-danger)' },
                // v3 marks required with the label's own weight, not an asterisk.
                required: { fontWeight: 'var(--weight-semibold)' },
            },
        },
        control: {
            base: { display: 'inline-flex', gap: 'var(--space-2xs)', borderRadius: 'var(--radius-selector)' },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                readonly: {},
                ...focusRing,
            },
        },
        item: {
            base: {
                position: 'relative',
                display: 'inline-block',
                width: 'var(--rating-size)',
                height: 'var(--rating-size)',
                fontSize: 'var(--rating-size)',
                lineHeight: 'var(--leading-none)',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
                userSelect: 'none',
                // The symbol still sizes and reads (it is the accessible
                // content); the drawn star is what paints.
                color: 'transparent',
                WebkitTextFillColor: 'transparent',
                transition: motion('transform'),
            },
            states: {
                full: { '--rating-fill-stop': '100%', '--rating-symbol': 'var(--hero-primary)' },
                half: { '--rating-fill-stop': '50%', '--rating-symbol': 'var(--hero-primary)' },
                empty: { '--rating-fill-stop': '0%', '--rating-symbol': 'var(--hero-muted)' },
                // The hover-preview range lifts gently — v3 never jumps.
                highlighted: { transform: 'scale(1.1)' },
                disabled: { cursor: 'not-allowed' },
                readonly: { cursor: 'default' },
                // The group ring lives on control and the focused item flags
                // simultaneously — an inward ring keeps the pair from reading
                // as two identical concentric rings.
                'focus-visible': { outline: '2px solid var(--hero-focus)', outlineOffset: '-2px' },
            },
            selectors: {
                // The silhouette, and the star inset inside it. Both take the
                // same fill layer, so the fill's edge cuts through outline and
                // interior together: filled side solid, unfilled side hollow.
                '&::before': { ...ratingLayer('var(--hero-muted)'), inset: '0' },
                '&::after': { ...ratingLayer('var(--color-base-100)'), inset: '12%' },
                // The fill grows from the leading edge, and its layer is one
                // flat colour — so direction is a background-position, not a
                // gradient angle.
                [`&${rtl}::before, &${rtl}::after`]: { backgroundPositionX: 'right' },
                // A consumer symbol draws itself: hand it back the box, the
                // ink and the paint.
                '&:has(*)': {
                    width: 'auto',
                    height: 'auto',
                    color: 'var(--rating-symbol)',
                    WebkitTextFillColor: 'currentcolor',
                },
                '&:has(*)::before, &:has(*)::after': { display: 'none' },
            },
            at: {
                'reduced-motion': {
                    base: { transition: 'none' },
                    states: { highlighted: { transform: 'none' } },
                    selectors: { '&::before, &::after': { transition: 'none' } },
                },
                // Both fallbacks keep the GEOMETRY and re-source its paint,
                // rather than swapping in a glyph that cannot say "half":
                // zero's default `half` is a full `★` (U+2BEA, the half-star
                // codepoint, is tofu in most system fonts — #222), so a row
                // handed back to the text would read a half as a whole and
                // overstate the value.
                //
                // The forced palette revalues an author's colour but honours a
                // SYSTEM one, so the item opts out of the revaluation and the
                // layers name system colours by hand. The opt-out is also what
                // keeps `color: transparent` honoured — a forced CanvasText
                // would paint the default text star straight over the drawn one.
                'forced-colors': {
                    base: { forcedColorAdjust: 'none' },
                    // The one thing the opt-out costs: an author-coloured ring
                    // is exactly what this mode exists to replace, so hand the
                    // ring back to the system palette explicitly.
                    states: { 'focus-visible': { outline: '2px solid Highlight' } },
                    selectors: {
                        '&::before': { ...ratingLayer('CanvasText'), ...ratingSystemFill },
                        '&::after': { ...ratingLayer('Canvas'), ...ratingSystemFill },
                    },
                },
                // Paper drops background paint under `print-color-adjust:
                // economy`, and asking for it back with `exact` is a request a
                // reader can refuse by turning background graphics off — the
                // row then printed blank. So on paper the two layers become
                // GLYPH ink, which no print setting drops (#25).
                print: ratingPrintGlyphs,
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--rating-size': 'calc(var(--size-selector) * 5)' } } },
            md: {},
            lg: { root: { base: { '--rating-size': 'calc(var(--size-selector) * 7)' } } },
        },
    },
};

// ── Tree view ─────────────────────────────────────────────────────────────
/**
 * `drawnMarkFallback` for the node check box, whose marks are its own two
 * pseudos: the bar goes, the tick becomes a centred glyph in the medium's
 * ink. Sized off the row's text, since there is no `--checkbox-size` here.
 */
const nodeMarkFallback = (ink: string): PartStyles => {
    const fallback = drawnMarkFallback(ink);
    return {
        base: fallback.base,
        selectors: {
            ...fallback.selectors,
            '&::after': { ...fallback.selectors!['&::after'], fontSize: '0.85em' },
        },
    };
};

export const treeView: RecipeInput = {
    component: 'tree-view',
    tokens: {
        '--tree-text': 'var(--text-sm)',
        // The node check box's mark drivers — checkbox's `--checkbox-tick` /
        // `--checkbox-dash`, one 0|1 length each.
        '--tree-tick': '0',
        '--tree-dash': '0',
    },
    parts: {
        root: {
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        label: {
            base: { ...label, fontWeight: 'var(--weight-semibold)' },
        },
        tree: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2xs)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--tree-text)',
                color: 'var(--color-base-content)',
            },
        },
        // Rows speak the menu-item language: quiet until highlighted, and a
        // selected row keeps its ink rather than taking a fill.
        item: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
                transition: motion('background, color'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                selected: { color: 'var(--hero-primary)', fontWeight: 'var(--weight-medium)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                // Rows sit flush — an offset ring would collide with the
                // neighbours, so it draws inward.
                'focus-visible': { outline: '2px solid var(--hero-focus)', outlineOffset: '-2px' },
            },
            selectors: {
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
                gap: 'var(--space-sm)',
                padding: 'var(--space-xs) var(--space-sm)',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
                userSelect: 'none',
                transition: motion('background, color'),
            },
            states: {
                open: {}, closed: {},
                hover: { background: 'var(--color-base-200)' },
                selected: { color: 'var(--hero-primary)', fontWeight: 'var(--weight-medium)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                'focus-visible': { outline: '2px solid var(--hero-focus)', outlineOffset: '-2px' },
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { background: 'var(--color-base-300)' },
            },
        },
        'branch-indicator': {
            base: { display: 'inline-block', flex: 'none', color: 'var(--hero-muted)', transition: motion('rotate') },
            // Loading: the chevron pauses half-turned — static (no loop),
            // same muted ink, so contrast is untouched.
            states: { open: { rotate: '90deg' }, closed: {}, loading: { rotate: '45deg' } },
            // The glyph is element text the runtime renders (`TreeView.tsx`), not
            // `content:`, so the `:dir(rtl)` swap the submenu chevron uses is not
            // available here — a mirror is its equivalent. `scale` composes
            // OUTSIDE `transform` (and outside the individual `rotate`), so the
            // closed glyph flips to point at the reading end while the open one,
            // already rotated to point down, is unaffected by a horizontal flip.
            selectors: { [`&${rtl}`]: { scale: '-1 1' } },
        },
        // The checkbox at row scale, drawn the checkbox's way: the box on the
        // span, the tick as two borders of its `::after` rotated about their
        // shared elbow and grown by `--tree-tick`, the bar a pill on its
        // `::before` grown by `--tree-dash` — the same solved elbow, so the
        // mark sits where the checkbox's does. Rows take no fill when
        // selected, so the box needs no second pairing. The ring is the muted
        // ink rather than `--hero-line`: here it is the whole unchecked mark.
        'node-checkbox': {
            base: {
                position: 'relative',
                display: 'inline-block',
                flex: 'none',
                boxSizing: 'border-box',
                width: '1.15em',
                height: '1.15em',
                border: 'var(--border) solid var(--hero-muted)',
                borderRadius: 'var(--radius-selector)',
                background: 'var(--color-base-100)',
                color: 'var(--hero-primary-ink)',
                cursor: 'pointer',
                transition: motion('background, border-color'),
            },
            states: {
                checked: { background: 'var(--hero-primary)', borderColor: 'var(--hero-primary)', '--tree-tick': '1', '--tree-dash': '0' },
                indeterminate: { background: 'var(--hero-primary)', borderColor: 'var(--hero-primary)', '--tree-tick': '0', '--tree-dash': '1' },
                unchecked: { '--tree-tick': '0', '--tree-dash': '0' },
                disabled: { cursor: 'not-allowed' },
            },
            selectors: {
                '&::after': {
                    content: '""',
                    position: 'absolute',
                    left: '40%',
                    top: '79%',
                    width: 'calc(30% * var(--tree-tick))',
                    height: 'calc(58% * var(--tree-tick))',
                    borderRight: 'max(1.5px, 0.12em) solid currentColor',
                    borderBottom: 'max(1.5px, 0.12em) solid currentColor',
                    borderBottomRightRadius: '0.1em',
                    opacity: 'var(--tree-tick)',
                    transformOrigin: '100% 100%',
                    transform: 'translate(-100%, -100%) rotate(45deg)',
                    transition: 'width var(--duration-fast) var(--ease-decelerate), '
                        + 'height var(--duration-normal) var(--ease-decelerate), '
                        + 'opacity var(--duration-fast) var(--ease-standard)',
                },
                '&::before': {
                    content: '""',
                    position: 'absolute',
                    insetInline: '24%',
                    top: '50%',
                    height: 'max(1.5px, 0.12em)',
                    borderRadius: '9999px',
                    background: 'currentColor',
                    opacity: 'var(--tree-dash)',
                    transform: 'translateY(-50%) scaleX(var(--tree-dash))',
                    transition: 'transform var(--duration-normal) var(--ease-decelerate), '
                        + 'opacity var(--duration-fast) var(--ease-standard)',
                },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' }, selectors: { '&::after': { transition: 'none' }, '&::before': { transition: 'none' } } },
                'forced-colors': nodeMarkFallback('CanvasText'),
                print: nodeMarkFallback('var(--print-ink)'),
            },
        },
        // Depth is the DOM nesting; a hairline guide traces each level.
        'branch-content': {
            base: {
                display: 'flex',
                flexDirection: 'column',
                marginInlineStart: 'var(--space-md)',
                paddingInlineStart: 'var(--space-sm)',
                borderInlineStart: 'var(--border) solid var(--hero-line)',
            },
            states: { open: {}, closed: {} },
        },
    },
    // Open-and-loading content lays out exactly as open content does — the
    // indicator and the treeitem's aria-busy carry the state.
    sameAs: { 'branch-content': { loading: 'open' } },
    variants: {
        size: {
            sm: { root: { base: { '--tree-text': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--tree-text': 'var(--text-md)' } } },
        },
    },
};

// ── Toggle ────────────────────────────────────────────────────────────────
export const toggle: RecipeInput = {
    component: 'toggle',
    parts: {
        root: {
            base: {
                appearance: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--space-sm)',
                width: 'fit-content',
                padding: 'var(--space-sm) var(--space-md)',
                border: 'none',
                borderRadius: 'var(--radius-field)',
                background: 'transparent',
                color: 'var(--hero-muted)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                fontWeight: 'var(--weight-medium)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background, color, transform'),
            },
            states: {
                // v3's toggle reads as a ghost button until it holds.
                on: { background: 'var(--color-base-200)', color: 'var(--color-base-content)' },
                off: {},
                hover: { color: 'var(--color-base-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { padding: 'var(--space-xs) var(--space-sm)', fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { padding: 'var(--space-md) var(--space-lg)', fontSize: 'var(--text-md)' } } },
        },
    },
};

// ── Toggle group ──────────────────────────────────────────────────────────
export const toggleGroup: RecipeInput = {
    component: 'toggle-group',
    // Public to a design system derived from this one (#73).
    hooks: {
        properties: {
            '--toggle-group-text': 'The item font size.',
        },
    },
    tokens: { '--toggle-group-text': 'var(--text-sm)' },
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                gap: 'var(--space-2xs)',
                padding: 'var(--space-2xs)',
                background: 'var(--color-base-200)',
                borderRadius: 'var(--radius-box)',
                width: 'fit-content',
            },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
            selectors: {
                '&[data-orientation="vertical"]': { flexDirection: 'column' },
            },
        },
        item: {
            base: {
                appearance: 'none',
                // A row, so an `item-indicator` (#437) sits beside the label.
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'var(--space-xs)',
                border: 'none',
                background: 'transparent',
                padding: 'var(--space-xs) var(--space-md)',
                borderRadius: 'var(--radius-field)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--toggle-group-text)',
                fontWeight: 'var(--weight-medium)',
                color: 'var(--hero-muted)',
                cursor: 'pointer',
                transition: motion('background, color, transform'),
            },
            states: {
                // The tabs-list look: a held item is a raised pill.
                on: {
                    background: 'var(--color-base-100)',
                    color: 'var(--color-base-content)',
                    boxShadow: 'var(--shadow-sm)',
                },
                off: {},
                // `data-selected` mirrors `on` in a group — the raised pill
                // above already says it.
                selected: {},
                hover: { color: 'var(--color-base-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' },
            },
        },
        // The item's optional check (#437): the toast's tick at label scale
        // in the item's ink, present only on the raised pill.
        'item-indicator': {
            base: {
                display: 'none',
                flexShrink: '0',
                width: '0.85em',
                height: '0.85em',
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
        size: {
            sm: { root: { base: { '--toggle-group-text': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--toggle-group-text': 'var(--text-md)' } } },
        },
    },
};

// ── Chip (#544) ───────────────────────────────────────────────────────────
/**
 * HeroUI v3's Chip: a full-round pill in the default `soft` treatment — a
 * base-200 fill, content ink, no border — which is the combobox tag's look
 * at a control's scale. A selectable chip that is on takes the primary fill
 * and its ink (the button's `primary` pair), because heroui has no colour
 * axis to key a tint on. `root` is the box and `action` fills it, so the
 * hover film lands on the action alone and a trailing `remove` keeps a wash
 * of its own. `variant` stays button-only (#175).
 */
const chipWash = 'color-mix(in oklch, var(--color-base-content) 8%, transparent)';

export const chip: RecipeInput = {
    component: 'chip',
    parts: {
        root: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                verticalAlign: 'middle',
                maxWidth: '100%',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'none',
                borderRadius: '9999px',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                transition: motion('background, color'),
            },
            states: {
                on: { background: 'var(--hero-primary)', color: 'var(--hero-primary-ink)' },
                off: {},
                // `data-selected` mirrors `on` — the primary fill already says it.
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
                gap: 'var(--space-xs)',
                minWidth: '0',
                margin: '0',
                padding: 'var(--space-xs) var(--space-md)',
                background: 'transparent',
                color: 'inherit',
                border: 'none',
                borderRadius: 'inherit',
                font: 'inherit',
                fontWeight: 'var(--weight-medium)',
                lineHeight: 'var(--leading-none)',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: motion('background, transform'),
            },
            states: {
                hover: { background: chipWash },
                on: {},
                off: {},
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-disabled]:hover': { background: 'transparent' },
                ...pressScale,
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
        // The combobox tag-remove at the chip's scale: HeroUI's close button,
        // a glyph inside the pill, washed on hover.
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
                borderRadius: '9999px',
                cursor: 'pointer',
                transition: motion('background, transform'),
            },
            states: {
                hover: { background: chipWash },
                disabled: { cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: {
                '&[data-disabled]:hover': { background: 'transparent' },
                ...pressScale,
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { fontSize: 'var(--text-xs)' } }, action: { base: { padding: 'var(--space-2xs) var(--space-sm)' } } },
            // The base IS the middle step.
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } }, action: { base: { padding: 'var(--space-sm) var(--space-lg)' } } },
        },
    },
};

// ── Chip group ────────────────────────────────────────────────────────────
/** A wrapping row of chips; the chips keep the chip recipe. */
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
        },
    },
};

/**
 * Merge presence into a part's own styles per KEY, so a recipe that already
 * writes `states: { open: {} }` does not replace the open state presence needs.
 */
function withPresence(presence: PartStyles, styles: PartStyles): PartStyles {
    const merge = (a: Record<string, CssProps> | undefined, b: Record<string, CssProps> | undefined) =>
        Object.fromEntries(
            [...new Set([...Object.keys(a ?? {}), ...Object.keys(b ?? {})])]
                .map((key) => [key, { ...a?.[key], ...b?.[key] }]),
        );
    return {
        base: { ...presence.base, ...styles.base },
        states: merge(presence.states, styles.states),
        selectors: merge(presence.selectors, styles.selectors),
        at: Object.fromEntries(
            [...new Set([...Object.keys(presence.at ?? {}), ...Object.keys(styles.at ?? {})])]
                .map((key) => [key, withPresence(presence.at?.[key] ?? {}, styles.at?.[key] ?? {})]),
        ),
    };
}

// ── Text fields ───────────────────────────────────────────────────────────
/**
 * The field buttons inside a text field (#281): `iconClose`'s quiet chrome,
 * centred in the row, kept after the text, at the field's text size.
 */
const fieldButton: NonNullable<PartStyles['base']> = {
    ...iconClose.base,
    alignSelf: 'center',
    flex: 'none',
    order: '1',
    marginInlineEnd: 'var(--space-xs)',
    padding: 'var(--space-2xs) var(--space-xs)',
    fontSize: 'var(--input-text)',
    lineHeight: 'var(--leading-none)',
};

/**
 * HeroUI's `startContent` / `endContent`: muted, at the field's own
 * text size (`--input-text` already follows the size step), ordered
 * to its edge logically.
 *
 * The same slot holds an icon (`adornment`) or prefix/suffix text
 * (`affix`, #467): this skin sets both alike, the text kept on one line.
 */
const inputEdge: PartStyles = {
    base: {
        display: 'inline-flex',
        alignItems: 'center',
        flex: 'none',
        color: 'var(--hero-muted)',
        fontSize: 'var(--input-text)',
        lineHeight: 'var(--leading-none)',
    },
    states: { disabled: {} },
    selectors: {
        '&[data-placement="start"]': { order: '-1', paddingInlineStart: 'var(--space-md)' },
        '&[data-placement="end"]': { order: '1', paddingInlineEnd: 'var(--space-md)' },
    },
};

/**
 * HeroUI's bordered input. Same chrome as the number input's control, and the
 * same three-step ramp — no `color` axis, because this design system declares
 * none (`roles: {}`); the ring is always `--hero-focus` and the invalid border
 * always `--hero-danger`.
 */
export const input: RecipeInput = {
    component: 'input',
    tokens: { '--input-text': 'var(--text-sm)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...label },
            states: {
                disabled: {},
                invalid: { color: 'var(--hero-danger)' },
                // v3 marks required with the label's own weight, not an asterisk.
                required: { fontWeight: 'var(--weight-semibold)' },
            },
        },
        control: {
            base: {
                display: 'inline-flex',
                alignItems: 'stretch',
                gap: 'var(--space-2xs)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--color-base-100)',
                transition: motion('border-color'),
            },
            states: {
                hover: { borderColor: 'var(--color-base-content)' },
                invalid: { borderColor: 'var(--hero-danger)' },
                disabled: { opacity: 'var(--disabled-opacity)' },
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
                padding: 'var(--space-sm) var(--space-md)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--input-text)',
            },
            states: {
                disabled: { cursor: 'not-allowed' },
                invalid: {}, required: {}, readonly: {},
            },
            selectors: {
                '&::placeholder': { color: 'var(--hero-muted)' },
                // zero draws its own ClearTrigger and clears on Escape, and Firefox
                // draws no native clear: hide the engine's cancel button everywhere (#446).
                '&::-webkit-search-cancel-button': { appearance: 'none', display: 'none' },
                '&::-webkit-search-decoration': { appearance: 'none' },
            },
        },
        adornment: inputEdge,
        affix: { ...inputEdge, base: { ...inputEdge.base, whiteSpace: 'nowrap' } },
        // `isClearable`'s button: the quiet ✕ chrome, inside the field.
        'clear-trigger': {
            ...iconClose,
            base: fieldButton,
        },
        // The password toggle from HeroUI's docs, as a pressed-state button:
        // shown lifts the muted glyph to full ink on the hover fill.
        'visibility-trigger': {
            ...iconClose,
            base: fieldButton,
            states: {
                ...iconClose.states,
                on: { color: 'var(--color-base-content)', background: 'var(--color-base-200)' },
                off: {},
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
        size: {
            sm: {
                root: { base: { '--input-text': 'var(--text-xs)' } },
                input: { base: { padding: 'var(--space-xs) var(--space-sm)' } },
            },
            md: {},
            lg: {
                root: { base: { '--input-text': 'var(--text-md)' } },
                input: { base: { padding: 'var(--space-md) var(--space-lg)' } },
            },
        },
    },
    // The ring draws on `control`; the input delegates.
    skipStates: { input: ['focus-visible'] },
};

/** The same bordered field, drawn on the element — see the textarea anatomy. */
export const textarea: RecipeInput = {
    component: 'textarea',
    tokens: { '--textarea-text': 'var(--text-sm)' },
    parts: {
        root: {
            base: { display: 'inline-flex', flexDirection: 'column', gap: 'var(--space-2xs)' },
            states: { disabled: {}, invalid: {}, required: {}, readonly: {} },
        },
        label: {
            base: { ...label },
            states: {
                disabled: {},
                invalid: { color: 'var(--hero-danger)' },
                required: { fontWeight: 'var(--weight-semibold)' },
            },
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
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--color-base-100)',
                padding: 'var(--space-sm) var(--space-md)',
                color: 'var(--color-base-content)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--textarea-text)',
                lineHeight: 'var(--leading-normal)',
                resize: 'vertical',
                transition: motion('border-color'),
            },
            states: {
                hover: { borderColor: 'var(--color-base-content)' },
                invalid: { borderColor: 'var(--hero-danger)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                readonly: {},
                required: {},
                ...focusRing,
            },
            selectors: {
                '&::placeholder': { color: 'var(--hero-muted)' },
            },
        },
    },
    variants: {
        size: {
            sm: {
                root: { base: { '--textarea-text': 'var(--text-xs)' } },
                textarea: { base: { padding: 'var(--space-xs) var(--space-sm)' } },
            },
            md: {},
            lg: {
                root: { base: { '--textarea-text': 'var(--text-md)' } },
                textarea: { base: { padding: 'var(--space-md) var(--space-lg)' } },
            },
        },
    },
};

// ── Content tier (#311) ───────────────────────────────────────────────────
/**
 * HeroUI's card: base-100 inside the hairline, `radius-box`, a soft shadow.
 * No `color` axis anywhere in this skin (`roles: {}`), so the only axis these
 * four carry is the three-step size ramp.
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
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                boxShadow: 'var(--shadow-sm)',
                overflow: 'hidden',
            },
        },
        /**
         * Media (#302) — HeroUI's full-bleed `CardHeader` image: edge to edge
         * inside the hairline, the card's radius carried through.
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
                ...label,
                fontSize: 'var(--text-md)',
                fontWeight: 'var(--weight-semibold)',
                lineHeight: 'var(--leading-tight)',
            },
        },
        description: {
            base: { margin: '0', fontFamily: 'var(--font-sans)', fontSize: 'var(--text-sm)', color: 'var(--hero-muted)' },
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
                justifyContent: 'flex-end',
                gap: 'var(--space-sm)',
                padding: '0 var(--card-pad) var(--card-pad)',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--card-pad': 'var(--space-md)' } } },
            md: {},
            lg: { root: { base: { '--card-pad': 'var(--space-xl)' } } },
        },
    },
};

/** HeroUI's alert: a bordered panel in the danger tone this skin ships. */
export const alert: RecipeInput = {
    component: 'alert',
    parts: {
        root: {
            base: {
                display: 'grid',
                gridTemplateColumns: 'auto 1fr auto',
                alignItems: 'center',
                gap: 'var(--space-2xs) var(--space-md)',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--hero-line)',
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
                color: 'var(--hero-primary)',
                fontSize: 'var(--text-md)',
                lineHeight: 'var(--leading-none)',
            },
        },
        title: {
            base: { ...label, fontWeight: 'var(--weight-semibold)', lineHeight: 'var(--leading-tight)' },
        },
        description: {
            base: {
                gridColumn: '2',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-normal)',
                color: 'var(--color-base-content)',
            },
        },
        close: {
            base: {
                gridRow: '1',
                gridColumn: '3',
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                color: 'var(--hero-muted)',
                borderRadius: 'var(--radius-selector)',
                padding: 'var(--space-2xs)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('background, color, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-300)', color: 'var(--color-base-content)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { '&[data-pressed]:not([data-disabled])': { transform: 'scale(0.97)' } },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { padding: 'var(--space-sm) var(--space-md)' } } },
            md: {},
            lg: { root: { base: { padding: 'var(--space-lg) var(--space-xl)' } } },
        },
    },
};

/**
 * EmptyState (zero#131) — HeroUI ships none; this is its card idiom with
 * the content centred: the hairline, the box radius, the icon in the
 * primary and the body in the muted ink. No colour axis here (`roles: {}`),
 * so a failure's tone is the app's own icon and copy.
 */
export const emptyState: RecipeInput = {
    component: 'empty-state',
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 'var(--space-sm)',
                padding: 'var(--space-2xl) var(--space-xl)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
            },
        },
        icon: {
            base: {
                display: 'inline-flex',
                color: 'var(--hero-primary)',
                fontSize: 'var(--text-3xl)',
                lineHeight: 'var(--leading-none)',
                marginBlockEnd: 'var(--space-xs)',
            },
        },
        title: {
            base: { ...label, margin: '0', fontSize: 'var(--text-lg)', fontWeight: 'var(--weight-semibold)', lineHeight: 'var(--leading-tight)' },
        },
        description: {
            base: {
                maxInlineSize: '36ch',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                lineHeight: 'var(--leading-normal)',
                color: 'var(--hero-muted)',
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
        size: {
            sm: { root: { base: { padding: 'var(--space-lg)', gap: 'var(--space-xs)' } }, icon: { base: { fontSize: 'var(--text-2xl)' } }, title: { base: { fontSize: 'var(--text-md)' } }, description: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { padding: 'calc(var(--space-2xl) * 1.5) var(--space-2xl)', gap: 'var(--space-md)' } }, icon: { base: { fontSize: 'var(--text-3xl)' } }, title: { base: { fontSize: 'var(--text-xl)' } }, description: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
};

/** HeroUI's chip: a pill in base-200, muted ink, the hairline around it. */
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
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-selector)',
                padding: 'var(--space-2xs) var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-medium)',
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
                    animation: 'zero-heroui-badge-pulse 1.6s ease-out infinite',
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
            lg: { root: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-2xs) var(--space-lg)' } } },
        },
    },    keyframes: {
        'zero-heroui-badge-pulse': 'from { box-shadow: 0 0 0 0 color-mix(in oklch, var(--badge-dot) 45%, transparent); } to { box-shadow: 0 0 0 0.5em transparent; }',
    },
};

/** HeroUI's divider: the same hairline every bordered surface here uses. */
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
                '&[data-orientation="horizontal"]::before': { borderBlockStart: 'var(--divider-thickness) solid var(--hero-line)' },
                '&[data-orientation="horizontal"]::after': { borderBlockStart: 'var(--divider-thickness) solid var(--hero-line)' },
                '&[data-orientation="vertical"]': { flexDirection: 'column', minBlockSize: '1em' },
                '&[data-orientation="vertical"]::before': { borderInlineStart: 'var(--divider-thickness) solid var(--hero-line)' },
                '&[data-orientation="vertical"]::after': { borderInlineStart: 'var(--divider-thickness) solid var(--hero-line)' },
                // A placed label sits flush at its edge: the segment on
                // that side goes, and the other one takes the whole run.
                '&:has(> [data-scope="divider"][data-part="label"][data-placement="start"])::before': { display: 'none' },
                '&:has(> [data-scope="divider"][data-part="label"][data-placement="end"])::after': { display: 'none' },
            },
        },
        label: {
            base: {
                flex: 'none',
                paddingInline: 'var(--space-md)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-sm)',
                whiteSpace: 'nowrap',
                color: 'var(--hero-muted)',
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
    tokens: { '--skeleton-fill': 'var(--color-base-200)' },
    parts: {
        root: {
            base: { borderRadius: 'var(--radius-box)' },
            states: {
                loading: {
                    color: 'transparent',
                    background: 'var(--skeleton-fill)',
                    animation: 'zero-heroui-skeleton 1.6s ease-in-out infinite',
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
        },
    },
    keyframes: { 'zero-heroui-skeleton': 'from, to { opacity: 1; } 50% { opacity: 0.55; }' },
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
        '--spinner-ink': 'var(--hero-primary)',
        '--spinner-track': 'var(--hero-line)',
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
                animation: 'zero-heroui-spin 0.7s linear infinite',
            },
            at: { 'reduced-motion': { base: { animation: 'none' } } },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 4)' } } },
            md: {},
            lg: { root: { base: { '--spinner-size': 'calc(var(--size-field) * 7)' } } },
        },
    },
    keyframes: { 'zero-heroui-spin': 'to { transform: rotate(360deg); }' },
};

// ── The content-tier sweep (#334) ─────────────────────────────────────────
/**
 * HeroUI kbd: the soft base-200 chip inside the same hairline every bordered
 * surface here wears. No colour axis — `roles: {}` is this design system's
 * whole thesis — so the cap has exactly one costume.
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
                padding: 'calc(var(--space-2xs) - var(--border)) calc(var(--space-sm) - var(--border))',
                background: 'var(--color-base-200)',
                color: 'var(--color-base-content)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-selector)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                lineHeight: 'var(--leading-normal)',
                whiteSpace: 'nowrap',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { fontSize: 'var(--text-xs)', padding: '0 var(--space-sm)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-sm)', padding: 'var(--space-2xs) var(--space-lg)' } } },
        },
    },
};

/**
 * Status — the dot in HeroUI's primary fill. One costume (`roles: {}`),
 * three sizes; border in the same ink so the mark survives `forced-colors`.
 */
export const status: RecipeInput = {
    component: 'status',
    tokens: {
        '--status-ink': 'var(--hero-primary)',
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
        },
    },
};

/** HeroUI stats: the hairline card grammar, one costume. */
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
                border: 'var(--border) solid var(--hero-line)',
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
                    borderInlineStart: 'var(--border) solid var(--hero-line)',
                },
                '&[data-orientation="vertical"] + &': {
                    borderBlockStart: 'var(--border) solid var(--hero-line)',
                },
            },
        },
        title: {
            base: {
                gridColumn: '1',
                fontSize: 'var(--text-xs)',
                color: 'var(--hero-muted)',
            },
        },
        value: {
            base: {
                gridColumn: '1',
                // A figure is read whole: `$12 930` never breaks at its space.
                whiteSpace: 'nowrap',
                fontSize: 'var(--text-2xl)',
                fontWeight: 'var(--weight-semibold)',
                fontVariantNumeric: 'tabular-nums',
            },
        },
        desc: {
            base: {
                gridColumn: '1',
                fontSize: 'var(--text-xs)',
                color: 'var(--hero-muted)',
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

/** HeroUI timeline: hairline axis, primary dot, quiet content. */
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
                background: 'var(--hero-primary)',
                border: 'calc(var(--timeline-marker-size) / 2) solid var(--hero-primary)',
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
                background: 'var(--hero-line)',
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
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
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
        // Title and description (#302): HeroUI's semibold label over the
        // muted detail ink the card's description uses.
        title: { base: { display: 'block', margin: '0', fontWeight: 'var(--weight-semibold)', lineHeight: 'var(--leading-tight)' } },
        description: { base: { display: 'block', margin: '0', marginBlockStart: 'var(--space-2xs)', color: 'var(--hero-muted)' } },
    },
    variants: {
        size: {
            sm: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 2.5)' } }, content: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { marker: { base: { '--timeline-marker-size': 'calc(var(--size-selector) * 3.5)' } }, content: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
};

/** HeroUI chat: soft base-200 bubbles inside the hairline grammar. */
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
                color: 'var(--hero-muted)',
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
                borderRadius: 'var(--radius-box)',
            },
            selectors: {
                '[data-scope="chat"][data-part="root"][data-placement="start"] > &': {
                    gridColumn: '2',
                    borderEndStartRadius: 'var(--radius-selector)',
                },
                '[data-scope="chat"][data-part="root"][data-placement="end"] > &': {
                    gridColumn: '1',
                    borderEndEndRadius: 'var(--radius-selector)',
                },
            },
        },
        footer: {
            base: {
                fontSize: 'var(--text-xs)',
                color: 'var(--hero-muted)',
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
        },
    },
};

/**
 * ChatLog — HeroUI's bordered surface (base-100 inside the hairline, the box
 * radius), scrolling. No colour axis (`roles: {}`), so the jump trigger is
 * the one identity HeroUI gives a floating call to action: the `primary`
 * button — `--hero-primary` fill, pill-rounded, `shadow-sm`, v3's inward
 * press — floated over the rows by `position: sticky` at the box's foot.
 * Its negative block margin gives back the line it would take, so
 * appearing moves no row.
 */
export const chatLog: RecipeInput = {
    component: 'chat-log',
    tokens: { '--chat-log-jump-size': 'calc(var(--size-field) * 8)' },
    parts: {
        root: {
            base: {
                display: 'flex',
                flexDirection: 'column',
                overflowY: 'auto',
                overscrollBehaviorY: 'contain',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                color: 'var(--color-base-content)',
                padding: 'var(--space-sm) var(--space-md)',
            },
            // Drawn inside the box (negative offset): an outward ring would
            // be clipped by whatever scrolls around the transcript.
            states: { 'focus-visible': { outline: '2px solid var(--hero-focus)', outlineOffset: '-2px' } },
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
                gap: 'var(--space-sm)',
                paddingInline: 'var(--space-md)',
                border: 'none',
                borderRadius: '9999px',
                background: 'var(--hero-primary)',
                color: 'var(--hero-primary-ink)',
                boxShadow: 'var(--shadow-sm)',
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--weight-medium)',
                lineHeight: 'var(--leading-none)',
                cursor: 'pointer',
                transition: motion('opacity, transform'),
            },
            states: {
                open: {},
                closed: {},
                hover: { filter: 'brightness(0.95)' },
                ...focusRing,
            },
            selectors: { ...pressScale },
        },
    },
    variants: {
        size: {
            sm: { content: { base: { rowGap: 'var(--space-2xs)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 7)' } } },
            md: {},
            lg: { content: { base: { rowGap: 'var(--space-sm)' } }, 'jump-trigger': { base: { '--chat-log-jump-size': 'calc(var(--size-field) * 10)', fontSize: 'var(--text-sm)' } } },
        },
    },
};

/**
 * HeroUI radial: primary arc in the one costume. Complete drops the channel
 * — a full ring needs no track — which is also what keeps the three states
 * distinct for the legibility guard in a design system with no success role.
 */
export const radialProgress: RecipeInput = {
    component: 'radial-progress',
    tokens: {
        '--radial-size': 'calc(var(--size-selector) * 16)',
        '--radial-thickness': 'calc(var(--size-selector) * 1.5)',
        '--radial-ink': 'var(--hero-primary)',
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
                complete: { '--radial-track': 'transparent' },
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
                    animation: 'zero-heroui-radial-spin 1.2s linear infinite',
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
                color: 'var(--hero-muted)',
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
        },
    },
    keyframes: { 'zero-heroui-radial-spin': 'to { transform: rotate(360deg); }' },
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
        size: {
            sm: { item: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { item: { base: { fontSize: 'var(--text-md)' } } },
        },
    },
};

/**
 * Navbar — HeroUI's Navbar is a translucent, blurred bar over the page with
 * a hairline under it. Size-only: this design system declares no colour
 * axis (`roles: {}`), so the bar has exactly one surface.
 */
export const navbar: RecipeInput = {
    component: 'navbar',
    parts: {
        root: {
            base: {
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-md)',
                minBlockSize: '4rem',
                paddingInline: 'var(--space-lg)',
                background: 'color-mix(in oklch, var(--color-base-100) 70%, transparent)',
                backdropFilter: 'saturate(1.5) blur(10px)',
                color: 'var(--color-base-content)',
                borderBlockEnd: 'var(--border) solid var(--hero-line)',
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
            sm: { root: { base: { minBlockSize: '3rem', fontSize: 'var(--text-sm)' } } },
            md: {},
            lg: { root: { base: { minBlockSize: '5rem' } } },
        },
    },
};

/**
 * NavList (zero#132) — HeroUI's sidebar rows: the muted ink at rest, a
 * base-200 wash on hover, and the current page in the primary on its soft
 * tint. No colour axis here (`roles: {}`).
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
            base: { display: 'flex', flexDirection: 'column', gap: 'var(--space-xs)' },
        },
        heading: {
            base: { ...label, padding: '0 var(--space-md)', fontSize: 'var(--text-xs)', color: 'var(--hero-muted)' },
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
                color: 'var(--hero-muted)',
                padding: 'var(--space-sm) var(--space-md)',
                borderRadius: 'var(--radius-field)',
                fontWeight: 'var(--weight-medium)',
                lineHeight: 'var(--leading-tight)',
                transition: motion('background, color'),
            },
            states: {
                hover: { background: 'var(--color-base-200)', color: 'var(--color-base-content)' },
                active: { background: 'color-mix(in oklab, var(--hero-primary) 15%, transparent)', color: 'var(--hero-primary)' },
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
                color: 'var(--hero-muted)',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { fontSize: 'var(--text-xs)' } }, link: { base: { padding: 'var(--space-xs) var(--space-md)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } }, link: { base: { padding: 'var(--space-md) var(--space-lg)' } } },
        },
    },
};

/**
 * Breadcrumbs — HeroUI's muted-foreground trail: quiet links that rise to
 * full foreground on hover, the current crumb full foreground. Size-only.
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
                color: 'var(--hero-muted)',
                textDecoration: 'none',
                borderRadius: 'var(--radius-selector)',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { color: 'var(--color-base-content)' },
                active: {
                    color: 'var(--color-base-content)',
                    fontWeight: 'var(--weight-semibold)',
                },
                inactive: {},
                'focus-visible': {
                    outline: '2px solid var(--color-base-content)',
                    outlineOffset: '2px',
                },
            },
        },
        separator: {
            base: {
                color: 'var(--hero-muted)',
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
                color: 'var(--hero-muted)',
                borderRadius: 'var(--radius-selector)',
                cursor: 'pointer',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                hover: { color: 'var(--color-base-content)' },
                'focus-visible': {
                    outline: '2px solid var(--color-base-content)',
                    outlineOffset: '2px',
                },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { fontSize: 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { fontSize: 'var(--text-md)' } } },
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
        borderRadius: 'var(--radius-field)',
        fontSize: 'calc(var(--pg-font) * 1.2)',
        lineHeight: 'var(--leading-none)',
        appearance: 'none',
        // Link mode renders an <a> (#294): no UA underline.
        textDecoration: 'none',
        cursor: 'pointer',
        transition: motion('background, transform'),
    },
    states: {
        hover: { background: 'var(--color-base-200)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: {
        ...pressScale,
        [`&${rtl}`]: { scale: '-1 1' },
    },
};

/**
 * Pagination — HeroUI's rounded cells: transparent at rest, base-200 under
 * the pointer, the current page inverted to full foreground (this design
 * system has no colour axis, so the inversion IS the accent). Pressed is
 * the v3 inward scale. Size-only; glyphs flip under the rtl guard.
 */
export const pagination: RecipeInput = {
    component: 'pagination',
    tokens: {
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
                background: 'transparent',
                color: 'var(--color-base-content)',
                border: 'none',
                borderRadius: 'var(--radius-field)',
                fontSize: 'var(--pg-font)',
                fontWeight: 'var(--weight-medium)',
                fontVariantNumeric: 'tabular-nums',
                appearance: 'none',
                textDecoration: 'none',
                cursor: 'pointer',
                transition: motion('background, color, transform'),
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                active: { background: 'var(--color-base-content)', color: 'var(--color-base-100)' },
                inactive: {},
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { ...pressScale },
        },
        ellipsis: {
            base: {
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                minInlineSize: 'var(--pg-size)',
                blockSize: 'var(--pg-size)',
                color: 'var(--hero-muted)',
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
            lg: { root: { base: { '--pg-size': 'calc(var(--size-field) * 12)', '--pg-font': 'var(--text-md)' } } },
        },
    },
};

/** A Steps root holding wizard parts (#296) — the panel or the triggers. */
const STEPS_WIZARD = '&:has(> [data-scope="steps"]:is([data-part="content"], [data-part="prev-trigger"], [data-part="next-trigger"]))';

/** Steps' Back/Next (#296): the secondary button box, pressing inward. */
const stepsTrigger: PartStyles = {
    base: { ...secondaryButton, transition: motion('background, border-color, opacity, transform'), flex: '0 0 auto', alignSelf: 'flex-start' },
    states: {
        hover: { background: 'var(--color-base-200)' },
        disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
        ...focusRing,
    },
    selectors: pressScale,
};

/**
 * Steps — HeroUI's wizard rail without a colour axis: the inversion is the
 * accent (current disc = full foreground on its content), the walked disc
 * a soft foreground tint, everything else the muted base-200 disc. Pressed
 * is the v3 inward scale. Size-only.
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
                ...pressScale,
            },
            states: {
                active: { color: 'var(--color-base-content)', fontWeight: 'var(--weight-semibold)' },
                complete: { color: 'var(--color-base-content)' },
                inactive: { color: 'color-mix(in oklch, var(--color-base-content) 65%, transparent)' },
                // A step with errors writes in the danger ink whatever its
                // phase: after the phases, so it wins at equal weight.
                invalid: { color: 'var(--hero-danger)' },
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
                transition: motion('background, color'),
            },
            states: {
                active: { background: 'var(--color-base-content)', color: 'var(--color-base-100)' },
                // `in oklab`, as every tint against an achromatic token here
                // (#123): base-100 is `oklch(100% 0 0)`, whose written hue 0
                // an `in oklch` mix swings toward.
                complete: { background: 'color-mix(in oklab, var(--color-base-content) 12%, var(--color-base-100))', color: 'var(--color-base-content)' },
                inactive: { background: 'var(--color-base-200)', color: 'var(--hero-muted)' },
                invalid: { background: 'var(--hero-danger)', color: 'var(--hero-danger-ink)' },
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
                invalid: { background: 'var(--hero-danger)' },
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
                color: 'var(--hero-muted)',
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
        // Back/Next are v3's secondary button; Next takes the far end of
        // their line.
        'prev-trigger': stepsTrigger,
        'next-trigger': {
            ...stepsTrigger,
            base: { ...stepsTrigger.base, marginInlineStart: 'auto' },
        },
    },
    variants: {

        size: {
            sm: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 5.5)', '--steps-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--steps-ind': 'calc(var(--size-selector) * 8)', '--steps-font': 'var(--text-md)' } } },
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
 * Drawer — HeroUI's Drawer: the base-100 sheet under the blurred scrim,
 * sliding in from its placement edge as HeroUI's does (#83). Base render is
 * the inline mode; `data-l-dock="sheet"` is the top-layer edge sheet.
 * Size-only, carried by the trigger.
 */
export const drawer: RecipeInput = {
    component: 'drawer',
    parts: {
        trigger: pressableOverlayTrigger,
        panel: withPresence(withPresence(popupPresence('none'), sheetSlide(
            'var(--duration-normal) var(--ease-decelerate)',
            'var(--duration-fast) var(--ease-accelerate)',
        )), {
            base: {
                padding: 'var(--space-xl)',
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
            base: {
                background: 'var(--hero-scrim)',
                backdropFilter: 'blur(2px)',
                transition: 'opacity var(--duration-fast) var(--ease-standard), '
                    + 'display var(--duration-fast) allow-discrete, '
                    + 'overlay var(--duration-fast) allow-discrete',
                opacity: '0',
            },
            states: { open: { opacity: '1' }, closed: {} },
            at: {
                'starting-style': { states: { open: { opacity: '0' } } },
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
        title: {
            base: {
                fontFamily: 'var(--font-sans)',
                fontSize: 'var(--text-lg)',
                fontWeight: 'var(--weight-semibold)',
                color: 'var(--color-base-content)',
                margin: '0 0 var(--space-md)',
            },
        },
        close: dismissAction,
    },
    // Trigger-carried size — see `overlayTriggerSizes`.
    variants: { size: overlayTriggerSizes },
};

/**
 * HeroUI table: a soft rounded box, base-200 header band, hairline rows.
 * `striped` is HeroUI's own `isStriped` (the api maps it); selection is a
 * primary-soft wash. No colour axis — there are no roles to key it on.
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
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
            },
            // The scroll box is a keyboard stop (#270): the focus ring,
            // drawn inside the box (negative offset) — the root is as wide
            // as its column, so an outward ring would be clipped by
            // whatever scrolls around it.
            states: { 'focus-visible': { outline: '2px solid var(--hero-focus)', outlineOffset: '-2px' } },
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
                color: 'var(--hero-muted)',
            },
            at: tableStackAt(tokens, 'caption', { paddingInline: '0' }),
        },
        head: {
            base: { background: 'var(--color-base-200)' },
        },
        body: { at: tableStackAt(tokens, 'body', { rowGap: 'var(--space-md)' }) },
        foot: {
            base: {
                fontSize: 'var(--text-xs)',
                color: 'var(--hero-muted)',
            },
            at: tableStackAt(tokens, 'foot', { rowGap: 'var(--space-md)', marginBlockStart: 'var(--space-md)' }),
        },
        row: {
            base: { borderBlockEnd: 'var(--border) solid var(--hero-line)' },
            states: {
                selected: { background: 'color-mix(in oklch, var(--hero-primary) 12%, transparent)' },
            },
            at: tableStackAt(tokens, 'row', {
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
            }),
        },
        'header-cell': {
            base: {
                padding: 'var(--table-pad-block) var(--table-pad-inline)',
                textAlign: 'var(--table-cell-align)',
                fontWeight: 'var(--weight-semibold)',
                fontSize: 'var(--text-xs)',
                color: 'var(--hero-muted)',
            },
            at: tableStackAt(tokens, 'header-cell', { paddingInline: '0' }),
        },
        // Sorting (#286): HeroUI's sortable column — the muted label goes to
        // foreground when sorted, and the chevron beside it turns.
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
                borderRadius: 'var(--radius-field)',
                background: 'transparent',
                color: 'inherit',
                transition: 'color var(--duration-fast) var(--ease-standard)',
            },
            states: {
                ascending: { color: 'var(--color-base-content)' },
                descending: { color: 'var(--color-base-content)' },
                none: {},
                hover: { color: 'var(--color-base-content)' },
                disabled: { cursor: 'not-allowed', opacity: 'var(--disabled-opacity)' },
                ...focusRing,
            },
            at: { 'reduced-motion': { base: { transition: 'none' } } },
        },
        // zero's ▲, turned for descending; unsorted, it appears only under a
        // hovered or keyboard-focused trigger.
        'sort-indicator': {
            base: {
                display: 'inline-block',
                fontSize: '0.7em',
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
                textAlign: 'var(--table-cell-align)',
            },
            at: tableStackAt(tokens, 'cell', { paddingInline: '0', paddingBlock: 'var(--space-xs)' }),
        },
        // A stacked cell's column label, in the header's muted semibold.
        'cell-label': {
            base: {
                fontWeight: 'var(--weight-semibold)',
                fontSize: 'var(--text-xs)',
                color: 'var(--hero-muted)',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--table-pad-block': 'var(--space-xs)', '--table-pad-inline': 'var(--space-sm)', '--table-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--table-pad-block': 'var(--space-md)', '--table-pad-inline': 'var(--space-lg)', '--table-font': 'var(--text-md)' } } },
        },
    },
    modifiers: {
        striped: {
            row: {
                selectors: {
                    '[data-scope="table"][data-part="body"] > &:nth-child(even):not([data-selected])': {
                        background: 'var(--color-base-200)',
                    },
                },
            },
        },
    },
};

/**
 * HeroUI file upload: a secondary-button trigger with the v3 press-scale,
 * a soft dashed dropzone washing toward `--hero-primary` while a drag
 * hovers, and rounded item rows. Size only — there is no colour axis.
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
            base: { fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-medium)' },
            states: { disabled: { opacity: 'var(--disabled-opacity)' } },
        },
        trigger: {
            base: { ...secondaryButton, fontSize: 'var(--fu-font)' },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                invalid: { borderColor: 'var(--hero-danger)' },
                ...focusRing,
            },
            selectors: { ...pressScale },
        },
        dropzone: {
            base: {
                justifySelf: 'stretch',
                padding: 'var(--fu-pad)',
                textAlign: 'center',
                fontSize: 'var(--fu-font)',
                color: 'var(--hero-muted)',
                border: 'var(--border) dashed var(--hero-line)',
                borderRadius: 'var(--radius-box)',
                background: 'var(--color-base-100)',
                cursor: 'pointer',
                transition: 'border-color var(--duration-fast) var(--ease-standard), '
                    + 'background var(--duration-fast) var(--ease-standard)',
            },
            states: {
                highlighted: {
                    borderColor: 'var(--hero-primary)',
                    // `in oklab` (#123): light base-100 is `oklch(100% 0 0)`,
                    // and `in oklch` swung this blue wash pink (hue ~352).
                    background: 'color-mix(in oklab, var(--hero-primary) 8%, var(--color-base-100))',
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
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: 'var(--radius-field)',
                background: 'var(--color-base-100)',
            },
            states: {
                disabled: { opacity: 'var(--disabled-opacity)' },
                // A rejected file the app renders through Item: HeroUI's
                // danger border over a soft danger wash.
                invalid: {
                    borderColor: 'var(--hero-danger)',
                    background: 'color-mix(in oklch, var(--hero-danger) 8%, var(--color-base-100))',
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
                color: 'var(--hero-muted)',
            },
        },
        'item-remove': {
            ...iconClose,
        },
        // The remove button's quiet chrome, at text size.
        'clear-trigger': {
            ...iconClose,
            base: {
                ...iconClose.base,
                padding: 'var(--space-2xs) var(--space-sm)',
                fontSize: 'var(--fu-font)',
                fontWeight: 'var(--weight-medium)',
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--fu-pad': 'var(--space-md)', '--fu-font': 'var(--text-xs)' } } },
            md: {},
            lg: { root: { base: { '--fu-pad': 'var(--space-xl)', '--fu-font': 'var(--text-md)' } } },
        },
    },
};

/**
 * HeroUI carousel: soft rounded viewport, hairline circle nav triggers
 * with the v3 press-scale, and primary dots — hollow line resting, filled
 * `--hero-primary` active. Size only.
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
                borderRadius: 'var(--radius-box)',
            },
            selectors: {
                // The viewport is a tab stop (scrollable-region-focusable) and
                // owes the keyboard user a ring. Real :focus-visible — no
                // runtime flag exists on this part.
                '&:focus-visible': { outline: '2px solid var(--hero-focus)', outlineOffset: '2px' },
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
                background: 'var(--color-base-100)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: '9999px',
                cursor: 'pointer',
                zIndex: '1',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { ...pressScale },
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
                background: 'var(--color-base-100)',
                border: 'var(--border) solid var(--hero-line)',
                borderRadius: '9999px',
                cursor: 'pointer',
                zIndex: '1',
            },
            states: {
                hover: { background: 'var(--color-base-200)' },
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                ...focusRing,
            },
            selectors: { ...pressScale },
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
                    border: 'calc(var(--border) * 2) solid color-mix(in oklch, var(--color-base-content) 70%, transparent)',
                    borderRadius: '9999px',
                    background: 'transparent',
                },
                '&[data-state="active"]::before': {
                    background: 'var(--hero-primary)',
                    borderColor: 'var(--hero-primary)',
                },
            },
        },
    },
    variants: {
        size: {
            sm: { root: { base: { '--carousel-dot': '0.5rem', '--carousel-nav': '1.75rem' } } },
            md: {},
            lg: { root: { base: { '--carousel-dot': '0.75rem', '--carousel-nav': '2.5rem' } } },
        },
    },
};

/**
 * HeroUI swap: the v3 gesture vocabulary — the arriving face presses in
 * from 97% scale while fading. Size only; ink stays `base-content`.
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
                transition: 'transform var(--duration-fast) var(--ease-standard), opacity var(--duration-fast) var(--ease-standard)',
            },
            states: {
                on: {},
                off: { opacity: '0', transform: 'scale(0.9)' },
            },
            at: {
                'reduced-motion': { base: { transition: 'none' } },
            },
        },
        off: {
            base: {
                gridArea: '1 / 1',
                transition: 'transform var(--duration-fast) var(--ease-standard), opacity var(--duration-fast) var(--ease-standard)',
            },
            states: {
                off: {},
                on: { opacity: '0', transform: 'scale(0.9)' },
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
        },
    },
};

/**
 * Countdown — display-only digits. The runtime replaces the `digits`
 * element per tick (keyed), so the enter animation below plays once per
 * change — a soft rise; a loop never exists, and reduced motion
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
                animation: 'zero-heroui-countdown-in 0.3s var(--ease-standard)',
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
        },
    },
    // One line inside a sentence (#57): the surrounding text's size and
    // weight instead of the display step. What stays is what makes
    // it a countdown — tabular digits, its ink, the per-tick entry.
    modifiers: {
        inline: { root: { base: { fontSize: 'inherit', fontWeight: 'inherit' } } },
    },
    keyframes: { 'zero-heroui-countdown-in': 'from { transform: translateY(0.5em); opacity: 0; }' },
};

/**
 * HeroUI diff: soft rounded box, hairline divider in --hero-primary with
 * a filled grip; pressed presses the ink denser. Size only.
 */
export const diff: RecipeInput = {
    component: 'diff',
    tokens: {
        '--diff-accent': 'var(--hero-primary)',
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
                // HeroUI's `opacity-disabled cursor-not-allowed` (#272); the
                // images are content and stay unfaded.
                disabled: { opacity: 'var(--disabled-opacity)', cursor: 'not-allowed' },
                // `in oklab` (#123): dark base-content is `oklch(98% 0 0)`, and
                // `in oklch` pulled the pressed accent's hue off the primary.
                pressed: { '--diff-accent': 'color-mix(in oklab, var(--hero-primary) 85%, var(--color-base-content))' },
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
                    borderRadius: '9999px',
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
