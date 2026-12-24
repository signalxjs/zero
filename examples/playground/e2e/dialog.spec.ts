/**
 * Dialog — the native `<dialog>` top layer in real engines.
 *
 * The unit suite (happy-dom) proves the state wiring; only a real engine has
 * `showModal()`, `:modal`, a ::backdrop that hit-tests as the dialog element
 * itself, a native `cancel` event for Escape, and native focus restore. This
 * spec covers those, plus the two behaviors zero adds on top:
 *
 * - the geometric backdrop test (#324): a ::backdrop click targets the
 *   `<dialog>` element, but so does a click on the dialog's own padding —
 *   only the pointer's position can tell them apart, so a padding click must
 *   NOT close while a genuine backdrop click must — and (#260) the press
 *   has to START outside too, so selecting text by dragging out over the
 *   backdrop never dismisses;
 * - Escape on a `dismissible={false}` modal (#260): Chromium lets a page
 *   prevent only the first `cancel` without a fresh user activation, so
 *   zero prevents the Escape keydown itself — pressed again and again, the
 *   dialog stays, while a menu open inside it still closes;
 * - the non-modal fallback: `show()` fires no `cancel`, so Escape dismissal
 *   is zero's own document-level dismiss layer, and focus restore is zero's
 *   `createFocusRestore` rather than the platform's. That layer yields
 *   Escape to a native popup nested inside it (#261): a Menu open in the
 *   find bar closes on its own, and only the next Escape closes the bar;
 * - #277: the modal scroll lock (a wheel over the backdrop moves nothing
 *   behind it — only real layout scrolls), the focus hand-off when the
 *   native restore target sits in a menu that has since closed, and
 *   `escapeKeyDown` / `interactOutside` vetoes on the real close request and
 *   the real backdrop.
 */
import { test, expect, type Page } from '@playwright/test';
import { bootPage, gotoPage } from './nav';
import { controlledPopup, settledBox } from './demo';

test.beforeEach(async ({ page }) => {
    await bootPage(page, 'dialog', 'basic');
});

/**
 * `Dialog.Root` renders no element, so there is no demo root to hang parts
 * off — each demo is pinned by the text on its own trigger, and the popup
 * resolves through the `aria-controls` id that trigger publishes (`demo.ts`).
 * The page holds two dialogs: the modal one and the non-modal find bar.
 */
const modalTrigger = (page: Page) => page.getByRole('button', { name: 'Open dialog', exact: true });
const findTrigger = (page: Page) => page.getByRole('button', { name: 'Open find bar', exact: true });

test('opens modal in the top layer: showModal, :modal matches, backdrop exists', async ({ page }) => {
    const trigger = modalTrigger(page);
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the modal dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await expect(popup).toBeVisible();
    // `:modal` only matches a dialog opened via showModal() — this is the
    // top-layer assertion, not an attribute echo.
    expect(await popup.evaluate((el) => el.matches(':modal'))).toBe(true);
});

test('Escape closes (native cancel routed through the model) and restores focus', async ({ page }) => {
    const trigger = modalTrigger(page);
    // Keyboard open, so the trigger genuinely HOLDS focus first — WebKit
    // does not focus buttons on click, so a click-open would leave the
    // restore target as body and assert nothing.
    await trigger.focus();
    await page.keyboard.press('Enter');
    const popup = await controlledPopup(page, trigger, 'the modal dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(popup).toHaveAttribute('data-state', 'closed');
    await expect(popup).not.toBeVisible();
    await expect(trigger).toBeFocused();
});

test('a ::backdrop click closes; a click on the dialog\'s own padding does not (#324)', async ({ page }) => {
    const trigger = modalTrigger(page);
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the modal dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');

    // Padding first: a click inside the dialog's box that still targets the
    // <dialog> element itself (no child under the pointer). Both clicks have
    // e.target === dialog — only the geometry differs.
    const box = await settledBox(popup, 'the modal dialog popup');
    await page.mouse.click(box.x + 4, box.y + 4);
    // The close would be prompt if it were (wrongly) triggered — give it a
    // beat, then assert nothing happened.
    await page.waitForTimeout(300);
    await expect(popup).toHaveAttribute('data-state', 'open');

    // Backdrop: any pointer position outside the dialog's box. The backdrop
    // covers the viewport, so a corner well away from the centered dialog is
    // reliably outside.
    expect(box.x).toBeGreaterThan(20); // precondition: the corner IS outside
    await page.mouse.click(8, 8);
    await expect(popup).toHaveAttribute('data-state', 'closed');
});

test('a press that starts on text inside and ends over the backdrop does not dismiss (#260)', async ({ page }) => {
    const trigger = modalTrigger(page);
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the modal dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    const box = await settledBox(popup, 'the modal dialog popup');
    expect(box.x).toBeGreaterThan(20); // precondition: the corner IS outside
    const text = await settledBox(popup.locator('[data-part="description"]'), 'the modal dialog description');

    // A text selection dragged past the edge: the release lands on the
    // ::backdrop, so the click targets the <dialog> (the common ancestor of
    // press and release) at a point outside its box — only where the press
    // started tells it apart from a backdrop click.
    await page.mouse.move(text.x + 8, text.y + text.height / 2);
    await page.mouse.down();
    await page.mouse.move(text.x + text.width / 2, text.y + text.height / 2, { steps: 4 });
    await page.mouse.move(8, 8, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    await expect(popup).toHaveAttribute('data-state', 'open');

    // …and the reverse: pressed on the backdrop, released inside.
    await page.mouse.move(8, 8);
    await page.mouse.down();
    await page.mouse.move(text.x + text.width / 2, text.y + text.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(300);
    await expect(popup).toHaveAttribute('data-state', 'open');

    // A press that starts and ends on the backdrop still dismisses.
    await page.mouse.click(8, 8);
    await expect(popup).toHaveAttribute('data-state', 'closed');
});

test('Escape again and again on a non-dismissible dialog keeps it open (#260)', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Open required dialog', exact: true });
    // A click open: the one user activation the first Escape's `cancel`
    // consumes in Chromium — every Escape after it arrives with none.
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the required dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    for (let i = 0; i < 3; i++) {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(150);
        await expect(popup).toHaveAttribute('data-state', 'open');
        expect(await popup.evaluate((el) => el.matches(':modal'))).toBe(true);
    }
    // Nor does the backdrop.
    const box = await settledBox(popup, 'the required dialog popup');
    expect(box.x).toBeGreaterThan(20);
    await page.mouse.click(8, 8);
    await page.waitForTimeout(300);
    await expect(popup).toHaveAttribute('data-state', 'open');
    // Its own action does.
    await popup.getByRole('button', { name: 'Accept', exact: true }).click();
    await expect(popup).toHaveAttribute('data-state', 'closed');
});

test('a menu open inside a non-dismissible dialog still closes on Escape (#260)', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Open required dialog', exact: true });
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the required dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    // The menu's light-dismiss popover is the topmost close watcher: the
    // dialog must not swallow the Escape that belongs to it.
    const menuTrigger = popup.getByRole('button', { name: 'More options', exact: true });
    await menuTrigger.click();
    const menu = await controlledPopup(page, menuTrigger, 'the menu trigger inside the required dialog');
    await expect(menu).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('data-state', 'closed');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
    await expect(popup).toHaveAttribute('data-state', 'open');
});

test('the Close button closes and native focus restore lands on the trigger', async ({ page }) => {
    const trigger = modalTrigger(page);
    // Keyboard open — see the Escape test for why (WebKit click focus).
    await trigger.focus();
    await page.keyboard.press('Enter');
    const popup = await controlledPopup(page, trigger, 'the modal dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await popup.locator('[data-part="close"]', { hasText: 'Got it' }).click();
    await expect(popup).toHaveAttribute('data-state', 'closed');
    await expect(trigger).toBeFocused();
});

test('non-modal: no :modal, the page stays live, outside clicks do not dismiss', async ({ page }) => {
    const trigger = findTrigger(page);
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the find bar trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await expect(popup).toBeVisible();
    expect(await popup.evaluate((el) => el.matches(':modal'))).toBe(false);

    // A find bar survives the user working elsewhere — clicking the page is
    // not a dismissal (and the click actually reaches the page: no backdrop,
    // no inertness).
    await page.locator('h1').click();
    await page.waitForTimeout(300);
    await expect(popup).toHaveAttribute('data-state', 'open');
});

test('non-modal: Escape closes via the dismiss-layer fallback and restores focus', async ({ page }) => {
    const trigger = findTrigger(page);
    // Keyboard open — see the modal Escape test for why (WebKit click focus).
    await trigger.focus();
    await page.keyboard.press('Enter');
    const popup = await controlledPopup(page, trigger, 'the find bar trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    // Park focus OUTSIDE the dialog: a non-modal <dialog> fires no cancel
    // event, so this Escape can only be seen by zero's document-level
    // dismiss layer — the platform contributes nothing here.
    await page.locator('h1').click();
    await page.keyboard.press('Escape');
    await expect(popup).toHaveAttribute('data-state', 'closed');
    // show() does not restore focus natively — this is createFocusRestore.
    await expect(trigger).toBeFocused();
});

test('non-modal: with a modal open over it, Escape closes the modal first (#605)', async ({ page }) => {
    const findBar = findTrigger(page);
    await findBar.focus();
    await page.keyboard.press('Enter');
    const find = await controlledPopup(page, findBar, 'the find bar trigger');
    await expect(find).toHaveAttribute('data-state', 'open');
    const trigger = modalTrigger(page);
    await trigger.focus();
    await page.keyboard.press('Enter');
    const popup = await controlledPopup(page, trigger, 'the modal dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');

    // The find bar is inert behind the modal: this Escape is the modal's.
    await page.keyboard.press('Escape');
    await expect(popup).toHaveAttribute('data-state', 'closed');
    await expect(find).toHaveAttribute('data-state', 'open');

    await page.keyboard.press('Escape');
    await expect(find).toHaveAttribute('data-state', 'closed');
});

test('non-modal: a modal that is animating out no longer holds the Escape back (#605)', async ({ page }) => {
    // Where CSS `overlay` is missing (WebKit, Firefox) the native close waits
    // for the exit, so the closing dialog is still `:modal`. Every engine
    // takes that path here.
    await page.addInitScript(() => {
        const supports = CSS.supports.bind(CSS) as (...args: string[]) => boolean;
        CSS.supports = ((...args: string[]) => args[0] !== 'overlay' && supports(...args)) as typeof CSS.supports;
    });
    await page.reload();
    await gotoPage(page, 'dialog', 'basic');
    const findBar = findTrigger(page);
    await findBar.focus();
    await page.keyboard.press('Enter');
    const find = await controlledPopup(page, findBar, 'the find bar trigger');
    const trigger = modalTrigger(page);
    await trigger.focus();
    await page.keyboard.press('Enter');
    const popup = await controlledPopup(page, trigger, 'the modal dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await popup.evaluate((el) => { (el as HTMLElement).style.transition = 'opacity 5s'; });

    await page.keyboard.press('Escape');
    await expect(popup).toHaveAttribute('data-state', 'closed');
    expect(await popup.evaluate((el) => el.matches(':modal'))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(find).toHaveAttribute('data-state', 'closed');
});

test('non-modal: Escape in a nested Menu closes only the menu, the next closes the dialog (#261)', async ({ page }, testInfo) => {
    // Linux WebKit headless does not reliably synthesize keyboard input.
    test.skip(testInfo.project.name === 'webkit' && process.platform === 'linux', 'headless WPE keyboard');
    const trigger = findTrigger(page);
    await trigger.focus();
    await page.keyboard.press('Enter');
    const popup = await controlledPopup(page, trigger, 'the find bar trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');

    // The Match menu lives inside the find bar — reached through it, and
    // opened by keyboard so focus sits on an item inside the menu popup.
    const menuTrigger = popup.getByRole('button', { name: 'Match options', exact: true });
    await menuTrigger.focus();
    await page.keyboard.press('ArrowDown');
    const menu = await controlledPopup(page, menuTrigger, 'the Match options trigger');
    await expect(menu).toHaveAttribute('data-state', 'open');
    await expect(menu.getByRole('menuitem', { name: 'Match case' })).toBeFocused();

    // First Escape: the menu's own native close — the dialog's dismiss
    // layer yields to the popover nested inside its surface.
    await page.keyboard.press('Escape');
    await expect(menu).toHaveAttribute('data-state', 'closed');
    await expect(menuTrigger).toBeFocused();
    await page.waitForTimeout(300);
    await expect(popup).toHaveAttribute('data-state', 'open');

    // Second Escape: focus is back on the dialog's own content, so the
    // dialog's layer takes it.
    await page.keyboard.press('Escape');
    await expect(popup).toHaveAttribute('data-state', 'closed');
    await expect(trigger).toBeFocused();
});

test('the popup is labelled by its Title — and only when a Title is rendered', async ({ page }) => {
    const modal = await controlledPopup(page, modalTrigger(page), 'the modal dialog trigger');
    const titleId = await modal.locator('[data-part="title"]').getAttribute('id');
    expect(titleId).toBeTruthy();
    await expect(modal).toHaveAttribute('aria-labelledby', titleId!);
    await expect(modal).toHaveAttribute('aria-describedby', /.+/);

    // The find bar renders no Title: the ref must be ABSENT, not dangling.
    const find = await controlledPopup(page, findTrigger(page), 'the find bar trigger');
    await expect(find).not.toHaveAttribute('aria-labelledby', /.*/);
});

test('the close event reports why: native Escape, a valued Close, Cancel (#52)', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Delete file…', exact: true });
    const readout = page.locator('[data-demo="close-reason"]');
    await expect(readout).toHaveText('Last close: none yet');

    // Escape in a real engine is the native `cancel` event, routed through
    // the model — the reason must survive that detour.
    await trigger.focus();
    await page.keyboard.press('Enter');
    const popup = await controlledPopup(page, trigger, 'the alert dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(popup).toHaveAttribute('data-state', 'closed');
    await expect(readout).toHaveText('Last close: escape');

    // The destructive action carries its value back with the close; the
    // native close event that follows the requested close adds no second
    // report.
    await trigger.click();
    await expect(popup).toHaveAttribute('data-state', 'open');
    await popup.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(popup).toHaveAttribute('data-state', 'closed');
    await expect(readout).toHaveText('Last close: close · delete');

    await trigger.click();
    await popup.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(readout).toHaveText('Last close: cancel');
});

/**
 * The alert dialog (#128), in a real engine. The unit suite proves the
 * `autofocus` attribute lands on Cancel; only `showModal()`'s own focusing
 * steps prove it is what receives focus. And a backdrop click's geometry is
 * the engine's.
 */
test('alertdialog: initial focus is the least-destructive action, and the backdrop does not dismiss', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Delete workspace…', exact: true });
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the confirm dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await expect(popup).toHaveAttribute('role', 'alertdialog');
    await expect(popup.getByRole('button', { name: 'Keep workspace', exact: true })).toBeFocused();

    // A click on the ::backdrop — outside the dialog's box — keeps an
    // alertdialog open; the same click closes a plain dialog (#324). The
    // same geometry precondition as that test: the corner IS outside.
    const box = await settledBox(popup, 'the confirm dialog');
    expect(box.x).toBeGreaterThan(20);
    expect(box.y).toBeGreaterThan(20);
    await page.mouse.click(8, 8);
    await page.waitForTimeout(300);
    await expect(popup).toHaveAttribute('data-state', 'open');
    await page.keyboard.press('Escape');
    await expect(popup).toHaveAttribute('data-state', 'closed');
});

test('alertdialog: the destructive action is a <form method="dialog"> submit, reported with its value', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Delete workspace…', exact: true });
    const readout = page.locator('[data-demo="confirm-reason"]');
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the confirm dialog trigger');
    // The app's own Button, in its danger colour — not a dialog part.
    const destroy = popup.getByRole('button', { name: 'Delete workspace', exact: true });
    await expect(destroy).toHaveAttribute('data-scope', 'button');
    await expect(destroy).toHaveAttribute('data-color', 'error');
    await destroy.click();
    await expect(popup).toHaveAttribute('data-state', 'closed');
    // The platform closed it (method="dialog"), so the reason is
    // `programmatic`, and the submitter's value is the close's value.
    await expect(readout).toHaveText('Last confirm: programmatic · delete');

    await trigger.click();
    await popup.getByRole('button', { name: 'Keep workspace', exact: true }).click();
    await expect(readout).toHaveText('Last confirm: cancel');
});

test('a dialog whose model is already open at mount opens, and throws nothing (#102)', async ({ page }) => {
    // The popup mounts before its parent inserts the subtree, so a
    // synchronous `showModal()` hits a detached element — which every real
    // engine refuses with InvalidStateError. The demo mounts the dialog on
    // demand with its model already `true`, the issue's exact shape.
    const errors: string[] = [];
    page.on('pageerror', (error) => { errors.push(error.message); });
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await page.locator('[data-demo="mount-open"]').click();
    const popup = page.locator('[data-demo="restored"] [data-scope="dialog"][data-part="popup"]');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await expect(popup).toBeVisible();
    expect(await popup.evaluate((el) => el.matches(':modal'))).toBe(true);
    expect(errors).toEqual([]);
    // And it is a working dialog: Close takes it down and unmounts the demo.
    await popup.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.locator('[data-demo="restored"]')).toHaveCount(0);
});

test('a modal locks the document scroll: a wheel over the backdrop moves nothing behind it (#277)', async ({ page }) => {
    // Short enough that the page genuinely scrolls — without that the
    // assertion below would hold for a lock that does nothing.
    await page.setViewportSize({ width: 1280, height: 480 });
    const scrollable = await page.evaluate(() => document.documentElement.scrollHeight > innerHeight + 200);
    expect(scrollable).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 120));
    const trigger = modalTrigger(page);
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the modal dialog trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
    const before = await page.evaluate(() => scrollY);
    // The backdrop beside the popup — over the page's main column, not the
    // sidebar (a scroller of its own), so once the lock is gone the same
    // point scrolls the document.
    const box = await settledBox(popup, 'the modal dialog popup');
    const point = { x: box.x + box.width + 40, y: 240 };
    expect(point.x).toBeLessThan(1100);
    await page.mouse.move(point.x, point.y);
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBe(before);
    await expect(popup).toHaveAttribute('data-state', 'open');

    // Released with the close: the same wheel scrolls the page again.
    await page.keyboard.press('Escape');
    await expect(popup).not.toBeVisible();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden');
    await page.mouse.move(point.x, point.y);
    await page.mouse.wheel(0, 200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before);
});

test('a dialog opened from a menu item: initialFocus on open, focus back on the menu trigger after (#277)', async ({ page }) => {
    const menuTrigger = page.getByRole('button', { name: 'File actions', exact: true });
    // Keyboard all the way — WebKit does not focus a clicked button, and
    // the point is where FOCUS goes.
    await menuTrigger.focus();
    await page.keyboard.press('Enter');
    const menu = await controlledPopup(page, menuTrigger, 'the File actions menu trigger');
    const rename = menu.getByRole('menuitem', { name: 'Rename…', exact: true });
    await expect(rename).toBeFocused();
    await page.keyboard.press('Enter');

    const dialog = page.locator('[data-scope="dialog"][data-part="popup"]', { has: page.getByRole('heading', { name: 'Rename file', exact: true }) });
    await expect(dialog).toHaveAttribute('data-state', 'open');
    expect(await dialog.evaluate((el) => el.matches(':modal'))).toBe(true);
    // initialFocus: the name field, past the Cancel button that comes first.
    await expect(dialog.getByRole('textbox', { name: 'File name', exact: true })).toBeFocused();
    await expect(menu).not.toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    // The native restore aims at the item, hidden with its menu; zero hands
    // off to the trigger that controls that menu.
    await expect(menuTrigger).toBeFocused();
});

test('escapeKeyDown / interactOutside vetoes keep the dialog open until the app allows it (#277)', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Edit draft', exact: true });
    await trigger.click();
    const popup = await controlledPopup(page, trigger, 'the Edit draft trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    // Twice, as #260's test does: Chromium lets a page prevent only the
    // first close request without fresh activation — the veto acts on the
    // keydown, before any close request exists.
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    const box = await settledBox(popup, 'the Edit draft popup');
    expect(box.x).toBeGreaterThan(20);
    await page.mouse.click(8, 8);
    await page.waitForTimeout(300);
    await expect(popup).toHaveAttribute('data-state', 'open');
    await expect(popup).toBeVisible();
    await expect(popup.getByText(/refused \(3 so far\)/)).toBeVisible();

    await popup.getByRole('checkbox', { name: 'Unsaved changes' }).uncheck();
    await page.keyboard.press('Escape');
    await expect(popup).toHaveAttribute('data-state', 'closed');
});

/**
 * The trigger and a close lent to Button.Root (#495): one element each, the
 * Button's, with the dialog's behaviour. The close runs before the Button's
 * own onClick, and still reports its value.
 */
test('Save and close: a Dialog.Close lent to a Button closes with its value (#495)', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Edit profile', exact: true });
    const readout = page.locator('[data-demo="profile-reason"]');
    await expect(readout).toHaveText('Last profile close: none yet (saved 0×)');
    await expect(trigger).toHaveAttribute('data-scope', 'button');
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

    // Keyboard open, so the trigger holds focus for the native restore.
    await trigger.focus();
    await page.keyboard.press('Enter');
    const popup = await controlledPopup(page, trigger, 'the Edit profile trigger');
    await expect(popup).toHaveAttribute('data-state', 'open');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const save = popup.getByRole('button', { name: 'Save and close', exact: true });
    await expect(save).toHaveAttribute('data-scope', 'button');
    await expect(popup.locator('[data-scope="dialog"][data-part="close"]', { hasText: 'Save and close' })).toHaveCount(0);
    await save.click();
    await expect(popup).toHaveAttribute('data-state', 'closed');
    await expect(popup).not.toBeVisible();
    await expect(readout).toHaveText('Last profile close: close · save (saved 1×)');
    await expect(trigger).toBeFocused();
});
