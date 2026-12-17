/* The order the visitor picked the two consoles in.
 *
 * A comparison has one address (slugs in alphabetical order, see pairKey), so on its own the
 * page would always put the alphabetically first console on the left, which looks like the
 * consoles swap places at random. The hub and the swap picker note the picked order here
 * just before opening the page, and the page shows that order. The address never changes. */

const KEY = 'vs-order';

/** Call right before opening a comparison: `left` is the console the visitor put first. */
export function rememberOrder(left: string, right: string) {
    try { sessionStorage.setItem(KEY, `${left}|${right}`); } catch {}
}

/** True when the visitor picked this pair the other way round from the page's a/b. */
export function pickedReversed(a: string, b: string): boolean {
    try { return sessionStorage.getItem(KEY) === `${b}|${a}`; } catch { return false; }
}
