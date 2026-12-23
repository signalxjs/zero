/**
 * The following rules of `followTail`, the core of `createStickToBottom` and
 * of `createVirtualList({ stickToBottom })`, against a viewport whose geometry
 * is set by hand. The components on top have their own suites, and the real
 * scrolling is `e2e/virtual-list.spec.ts` and `e2e/chat-log.spec.ts`.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { followTail, type TailFollow } from '../src/behaviors/stick-to-bottom';

describe('followTail', () => {
    let el: HTMLElement;
    let tail: TailFollow;
    let scrollTop: number;
    let scrollHeight: number;

    /** Moves the viewport to `gap` px from its end. */
    const moveTo = (gap: number): void => { scrollTop = scrollHeight - 400 - gap; };
    const scrolled = (): void => { el.dispatchEvent(new Event('scroll')); };
    const wheel = (deltaY: number): void => { el.dispatchEvent(new WheelEvent('wheel', { deltaY })); };

    beforeEach(() => {
        el = document.createElement('div');
        scrollHeight = 1400;
        moveTo(0);
        Object.defineProperties(el, {
            clientHeight: { get: () => 400 },
            scrollHeight: { get: () => scrollHeight },
            scrollTop: { get: () => scrollTop, set: (v: number) => { scrollTop = v; } },
        });
        tail = followTail({});
        tail.viewportRef(el);
    });

    it('stays let go when the list corrects its own position near the end (#580)', () => {
        wheel(-500);
        moveTo(32);
        scrolled();
        expect(tail.following()).toBe(false);
        // A row rendered above, and the list put the viewport back in place:
        // recorded by settle(), then reported by the browser.
        moveTo(18);
        tail.settle();
        scrolled();
        expect(tail.following()).toBe(false);
    });

    it('resumes when the reader scrolls down into the threshold', () => {
        moveTo(300);
        scrolled();
        expect(tail.following()).toBe(false);
        moveTo(25);
        scrolled();
        expect(tail.following()).toBe(false);
        moveTo(20);
        scrolled();
        expect(tail.following()).toBe(true);
    });

    it.each([false, true])('a list the browser clamps while it shrinks is at the end (settled first: %s)', (settled) => {
        moveTo(300);
        scrolled();
        expect(tail.following()).toBe(false);
        scrollHeight = 900;
        moveTo(0);
        // createStickToBottom pins in its ResizeObserver, before the event.
        if (settled) tail.settle();
        scrolled();
        expect(tail.following()).toBe(true);
    });

    it('keeps following through a clamp', () => {
        scrollHeight = 900;
        moveTo(0);
        scrolled();
        expect(tail.following()).toBe(true);
    });
});
