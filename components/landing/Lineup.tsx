'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { CroppedPhoto } from '../console-v2/Photo';
import { money } from '../../lib/utils/money';
import { LINEUP_SPECS, type LineupDevice, type LineupSpec } from './home-types';
import './home.css';

const show: Record<LineupSpec, (n: number) => ReactNode> = {
    price: money,
    screenIn: (n) => `${n}"`,
    // The unit would push the number onto a second line on a phone.
    batteryMah: (n) => <>{n.toLocaleString('en-US')}<span className="max-md:sr-only"> mAh</span></>,
    weightG: (n) => `${n} g`,
};

/**
 * Well-known handhelds standing in a row, lowest on the left. Pick a spec and they walk to their new
 * place while their towers grow or shrink. Towers start at zero, so twice the price is twice as tall.
 */
export default function Lineup({ devices }: { devices: LineupDevice[] }) {
    const [spec, setSpec] = useState<LineupSpec>('price');
    const items = useRef(new Map<string, { item: HTMLLIElement; tower: HTMLElement }>());
    const before = useRef<Map<string, { x: number; tower: string }> | null>(null);

    const max = Math.max(...devices.map((d) => d[spec]));
    const row = [...devices].sort((a, b) => a[spec] - b[spec] || a.price - b.price);

    const pick = (next: LineupSpec) => {
        if (next === spec) return;
        before.current = new Map([...items.current].map(([slug, { item, tower }]) => [slug, { x: item.offsetLeft, tower: tower.style.transform }]));
        setSpec(next);
    };

    // The row is already in its new order here: start every handheld from where it stood.
    useLayoutEffect(() => {
        const old = before.current;
        before.current = null;
        if (!old || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        for (const [slug, { item, tower }] of items.current) {
            const from = old.get(slug);
            if (!from) continue;
            item.animate([{ transform: `translateX(${from.x - item.offsetLeft}px)` }, { transform: 'none' }], { duration: 640, easing: 'cubic-bezier(.65,0,.25,1)' });
            tower.animate([{ transform: from.tower }, { transform: tower.style.transform }], { duration: 640, easing: 'steps(16)' });
        }
    }, [spec]);

    return (
        <div className="lu">
            <ol className="grid grid-cols-4 md:grid-cols-6 gap-x-2 lg:gap-x-2.5" aria-label={`Handhelds by ${LINEUP_SPECS.find((s) => s.key === spec)!.label.toLowerCase()}, lowest first`}>
                {row.map((d, i) => {
                    const share = d[spec] / max;
                    const slabs = Math.max(1, Math.round(share * 8));
                    return (
                        <li
                            key={d.slug}
                            data-kind={d.kind ?? undefined}
                            className={d.phone ? undefined : 'hidden md:block'}
                            ref={(item) => {
                                const tower = item?.querySelector<HTMLElement>('[data-tower]');
                                if (item && tower) items.current.set(d.slug, { item, tower });
                                else items.current.delete(d.slug);
                            }}
                        >
                            <Link href={`/consoles/${d.slug}`} className="group block">
                                <span className="lu-shaft relative block">
                                    <span data-tower className="absolute inset-0" style={{ transform: `translateY(calc(var(--rise) * ${(1 - share).toFixed(4)}))` }}>
                                        <span className="lu-up absolute inset-0 flex flex-col" style={{ animationDelay: `${i * 70}ms` }}>
                                            <span className="shrink-0 h-[var(--photo)] flex items-end justify-center">
                                                <span className="lu-photo relative block overflow-hidden" style={{ '--ratio': d.meta?.ratio ?? 1 } as CSSProperties}>
                                                    <CroppedPhoto url={d.image} meta={d.meta} alt="" eager />
                                                </span>
                                            </span>
                                            <span className="lu-slabs grow" style={{ '--slab': `calc(var(--rise) * ${(share / slabs).toFixed(4)})` } as CSSProperties} />
                                        </span>
                                    </span>
                                </span>
                                <span className="block pt-2.5 leading-[1.25]">
                                    <span className="block text-[18px] lg:text-[20px] font-extrabold tracking-[-0.01em] tabular-nums">{show[spec](d[spec])}</span>
                                    <span className="block text-[16px] lg:text-[17px] text-fg-secondary group-hover:text-fg group-hover:underline underline-offset-4">
                                        <span aria-hidden="true">{d.short}</span>
                                        <span className="sr-only">{d.label}</span>
                                    </span>
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ol>
            <div role="group" aria-label="Line them up by" className="mt-4 lg:mt-5 flex items-center gap-5">
                <span aria-hidden="true" className="hidden md:block shrink-0 text-[17px] text-fg-secondary">Line them up by</span>
                <span className="grow grid grid-cols-4 gap-x-2 lg:gap-x-2.5">
                    {LINEUP_SPECS.map((s) => (
                        <button
                            key={s.key}
                            type="button"
                            aria-pressed={spec === s.key}
                            onClick={() => pick(s.key)}
                            className={`min-h-[48px] text-[17px] lg:text-[18px] font-bold transition-colors ${spec === s.key ? 'bg-fg text-surface-page' : 'bg-surface-raised text-fg hover:bg-line'}`}
                        >
                            {s.label}
                        </button>
                    ))}
                </span>
            </div>
        </div>
    );
}
