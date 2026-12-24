/* Six answer colours, one per letter (A to F; no question has more than six options).
 * The key you press, the progress block it fills, your answer chips, the share image and the
 * homepage's first question all use the colour of the answer you picked. */
export const ANSWER_COLORS = [
    { bg: 'bg-violet-500', hex: '#8b5cf6' },
    { bg: 'bg-cyan-400', hex: '#22d3ee' },
    { bg: 'bg-yellow-400', hex: '#facc15' },
    { bg: 'bg-emerald-400', hex: '#34d399' },
    { bg: 'bg-orange-400', hex: '#fb923c' },
    { bg: 'bg-pink-400', hex: '#f472b6' },
] as const;
