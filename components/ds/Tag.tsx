import type { ReactNode } from 'react';

type Tone = 'neutral' | 'page' | 'success' | 'warning' | 'error';
const tones: Record<Tone, string> = {
    neutral: 'text-fg-secondary border-line',
    page: 'text-page border-page',
    success: 'text-status-success border-status-success',
    warning: 'text-status-warning border-status-warning',
    error: 'text-status-error border-status-error',
};

/** A small read-only label: status, OS, "New". */
export function Tag({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
    return <span className={`inline-flex items-center h-6 px-2 border font-mono text-ds-caption ${tones[tone]}`}>{children}</span>;
}
