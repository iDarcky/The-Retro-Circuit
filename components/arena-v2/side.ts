/* Each side keeps one colour all the way down the page, like player 1 and player 2:
 * blue and red, the VS Mode page colours. */
export const SIDE = {
    a: { tag: 'P1', name: 'Player 1', text: 'text-blue-400', top: 'border-t-blue-500', left: 'border-l-blue-500', bar: 'bg-blue-500', block: 'bg-blue-600', box: 'bg-blue-950/50 border-blue-500/40', line: 'border-blue-500/40' },
    b: { tag: 'P2', name: 'Player 2', text: 'text-red-400', top: 'border-t-red-500', left: 'border-l-red-500', bar: 'bg-red-500', block: 'bg-red-600', box: 'bg-red-950/50 border-red-500/40', line: 'border-red-500/40' },
} as const;

/** An LCD-style dot grid laid over the coloured photo blocks. */
export const DOT_GRID = { backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 1px, transparent 1.3px)', backgroundSize: '14px 14px' } as const;
