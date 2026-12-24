type Kind = 'main' | 'outline';

const base = 'inline-flex h-10 items-center justify-center gap-2 px-[18px] font-mono text-ds-label transition-colors duration-150 ' +
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:opacity-40 disabled:pointer-events-none';
const kinds: Record<Kind, string> = {
    main: 'bg-fg text-surface-page border border-fg hover:bg-fg-secondary hover:border-fg-secondary',
    outline: 'bg-transparent text-fg border border-line hover:border-fg',
};

/** The two button kinds of the admin and the awards slides: `main` (filled white) and `outline`. */
export const buttonClass = (kind: Kind = 'main') => `${base} ${kinds[kind]}`;
