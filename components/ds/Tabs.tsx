'use client';
import { useId, useState, type ReactNode } from 'react';

/** Underline tabs. The active tab gets a 2px page-colour line. */
export function Tabs({ tabs }: { tabs: { label: string; content: ReactNode }[] }) {
    const [active, setActive] = useState(0);
    const id = useId();
    return (
        <div>
            <div role="tablist" className="flex gap-6 border-b border-line overflow-x-auto">
                {tabs.map((t, i) => (
                    <button
                        key={t.label}
                        role="tab"
                        id={`${id}-t${i}`}
                        aria-selected={active === i}
                        aria-controls={`${id}-p${i}`}
                        onClick={() => setActive(i)}
                        className={`-mb-px h-11 shrink-0 border-b-2 font-mono text-ds-label transition-colors duration-150 ${
                            active === i ? 'border-page text-fg' : 'border-transparent text-fg-muted hover:text-fg'
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>
            <div role="tabpanel" id={`${id}-p${active}`} aria-labelledby={`${id}-t${active}`} className="pt-5">
                {tabs[active]?.content}
            </div>
        </div>
    );
}
