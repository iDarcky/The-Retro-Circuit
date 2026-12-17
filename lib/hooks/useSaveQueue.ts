import { useState } from 'react';

/**
 * Runs saves one after another, in the order they were asked for, so a quick second
 * edit never lands before the first. Kept in state rather than a ref so the editors
 * don't touch a ref while they render.
 */
export function useSaveQueue() {
    const [enqueue] = useState(() => {
        let tail: Promise<void> = Promise.resolve();
        return (job: () => Promise<void>) => { tail = tail.then(job); };
    });
    return enqueue;
}

/**
 * A value event handlers can read and write between renders (what a ref does), kept out
 * of render so the React Compiler can check the component.
 */
export function useLatest<T>(initial: () => T) {
    const [box] = useState(() => {
        let v = initial();
        return { get: () => v, set: (n: T) => { v = n; } };
    });
    return box;
}
