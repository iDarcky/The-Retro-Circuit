'use client';

/* "Beaten on this handheld" on a console page: the games public players finished on it. The page is
 * static, so the browser asks the database itself, without a session, once the section is near.
 * With nothing to show it takes no room at all (owner, Dec 2026: nothing empty on day one). */

import { useEffect, useRef, useState } from 'react';
import { supabaseAnon } from '../../lib/supabase/anon';
import Link from '../ui/HoverPrefetchLink';
import { inlineLink } from '../look/styles';
import { Note, Section } from '../look/Look';

interface Row { title: string; system: string; achievements_got: number | null; achievements_total: number | null; player: { name: string; slug: string } | null }
const SHOWN = 8;

export default function BeatenHere({ consoleId }: { consoleId: string }) {
    const mark = useRef<HTMLDivElement>(null);
    const [rows, setRows] = useState<Row[]>([]);

    useEffect(() => {
        const el = mark.current;
        if (!el) return;
        const watch = new IntersectionObserver(async ([e]) => {
            if (!e.isIntersecting) return;
            watch.disconnect();
            const { data } = await supabaseAnon
                .from('player_games')
                .select('title, system, achievements_got, achievements_total, player:players!inner(name, slug)')
                .eq('console_id', consoleId)
                .order('created_at', { ascending: false })
                .limit(200);
            if (data) setRows(data as unknown as Row[]);
        }, { root: el.closest('[data-scroll-root]'), rootMargin: '600px 0px' });
        watch.observe(el);
        return () => watch.disconnect();
    }, [consoleId]);

    const games = new Map<string, { title: string; system: string; who: Set<string> }>();
    for (const r of rows) {
        const key = `${r.title.toLowerCase()}|${r.system}`;
        const g = games.get(key);
        const who = r.player?.slug ?? '';
        // Someone who beat it twice is still one player.
        if (g) g.who.add(who); else games.set(key, { title: r.title, system: r.system, who: new Set([who]) });
    }
    const list = [...games.values()].sort((a, b) => b.who.size - a.who.size).slice(0, SHOWN);
    const last = rows[0];

    return (
        <>
            <div ref={mark} aria-hidden="true" />
            {last && (
                <Section id="beaten" title="Beaten on this handheld">
                    <ul className="border-b border-line">
                        {list.map((g) => (
                            <li key={`${g.title}|${g.system}`} className="flex items-baseline justify-between gap-5 py-[15px] border-t border-line leading-[1.35]">
                                <span className="min-w-0 break-words"><span className="text-[19px] lg:text-[21px] font-bold">{g.title}</span> <span className="text-fg-secondary whitespace-nowrap">{g.system}</span></span>
                                <span className="shrink-0 text-fg-secondary">{g.who.size} {g.who.size === 1 ? 'player' : 'players'}</span>
                            </li>
                        ))}
                    </ul>
                    {last.player && (
                        <Note>
                            Latest: <Link href={`/u/${last.player.slug}`} className={inlineLink}>{last.player.name}</Link> beat {last.title}
                            {last.achievements_total ? ` with ${last.achievements_got} of ${last.achievements_total} achievements` : ''}.
                        </Note>
                    )}
                </Section>
            )}
        </>
    );
}
