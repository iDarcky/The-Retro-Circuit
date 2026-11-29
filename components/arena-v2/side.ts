/* Each side keeps one colour all the way down the page, like player 1 and player 2:
 * blue and red, the VS Mode page colours. */
export const SIDE = {
    a: { tag: 'P1', text: 'text-blue-400', top: 'border-t-blue-500', left: 'border-l-blue-500', bar: 'bg-blue-500' },
    b: { tag: 'P2', text: 'text-red-400', top: 'border-t-red-500', left: 'border-l-red-500', bar: 'bg-red-500' },
} as const;
