import type { ReactNode } from 'react';

/** Page column of the console page, shared by every part of it. */
export const COLUMN = 'max-w-[1120px] mx-auto px-5 lg:px-10';

/** One titled block of the console page, below the shops. */
export default function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
    return (
        <section id={id} aria-labelledby={`${id}-title`} className={`${COLUMN} py-[30px] lg:py-10 first-of-type:pt-10 lg:first-of-type:pt-[60px] scroll-mt-[52px] lg:scroll-mt-10`}>
            <h2 id={`${id}-title`} className="mb-[18px] lg:mb-[26px] text-[32px] lg:text-[34px] leading-[1.15] font-extrabold tracking-[-0.01em] text-fg">{title}</h2>
            {children}
        </section>
    );
}

/** The quiet line under a block. */
export const Note = ({ children, className = 'mt-4' }: { children: ReactNode; className?: string }) => (
    <p className={`text-[17px] leading-[1.5] text-fg-secondary ${className}`}>{children}</p>
);

/** Keeps "USB-C", "Wi-Fi" and "PSP-1000" on one line: no break after a hyphen. */
export const whole = (s: string) => s.replace(/-(?=\w)/g, '-\u2060');

export const inlineLink = 'text-link underline underline-offset-4 decoration-1 hover:text-fg hover:decoration-2';
