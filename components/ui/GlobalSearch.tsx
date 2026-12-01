
'use client';

import { useState, useEffect, useRef, type FC, type ChangeEvent } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useSearch } from './SearchContext';
import { searchDatabase } from '../../app/actions';
import { SearchResult } from '../../lib/types';
import { ArrowRight, Search, X } from 'lucide-react';

const GlobalSearch: FC = () => {
    const { isOpen, closeSearch } = useSearch();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    /* "Nothing matched" and "the search broke" used to render the same NO RECORDS FOUND,
     * which is why a broken search was impossible to diagnose from the outside. */
    const [failed, setFailed] = useState(false);

    const inputRef = useRef<HTMLInputElement>(null);
    const router = useRouter();

    // Debounce Timer
    const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Focus input on mount/open
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => inputRef.current?.focus(), 50);
            setSelectedIndex(0);
        } else {
            // Clear query on close? Optional, but feels cleaner
            setQuery('');
            setResults([]);
        }
    }, [isOpen]);

    // Handle Search Logic
    useEffect(() => {
        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        if (!query || query.length < 2) {
            setResults([]);
            setFailed(false);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);

        timeoutRef.current = setTimeout(async () => {
            try {
                const data = await searchDatabase(query);
                setResults(data);
                setFailed(false);
                setSelectedIndex(0);
            } catch (err) {
                console.error('[search] request failed', err);
                setResults([]);
                setFailed(true);
            } finally {
                setIsLoading(false);
            }
        }, 300); // 300ms debounce

        return () => {
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, [query]);

    const handleSelect = (result: SearchResult) => {
        let path = '/';

        switch (result.type) {
            case 'CONSOLE':
                path = `/consoles/${result.slug}`;
                break;
            case 'FABRICATOR':
                path = `/fabricators/${result.slug}`;
                break;
        }

        router.push(path);
        closeSearch();
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        // Stop propagation to prevent double-firing if attached to multiple elements
        e.stopPropagation();

        if (e.key === 'Escape') {
            closeSearch();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => (prev < results.length - 1 ? prev + 1 : prev));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => (prev > 0 ? prev - 1 : 0));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (results.length > 0 && selectedIndex >= 0 && selectedIndex < results.length) {
                handleSelect(results[selectedIndex]);
            }
        }
    };

    if (!isOpen) return null;

    const KIND: Record<SearchResult['type'], { label: string; cls: string }> = {
        CONSOLE: { label: 'Handheld', cls: 'text-cyan-400' },
        FABRICATOR: { label: 'Brand', cls: 'text-emerald-400' },
        GAME: { label: 'Game', cls: 'text-fg-muted' },
    };
    const note = 'px-5 py-8 text-center font-mono text-ds-caption';

    /* The search panel in the design system (2026-11-30): square, flat, dark, sentence case.
     * Same behaviour as before: type two letters, arrows move, Enter opens, Esc closes. */
    return (
        <div
            className="fixed inset-0 z-[100] bg-black/80 flex items-start justify-center pt-16 md:pt-24 px-4"
            onClick={closeSearch}
        >
            <div
                role="dialog"
                aria-label="Search"
                className="w-full max-w-2xl bg-surface-card border border-line-strong flex flex-col max-h-[75vh]"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center gap-3 px-4 md:px-5 h-14 border-b border-line">
                    <Search size={18} strokeWidth={1.5} aria-hidden="true" className={`shrink-0 ${isLoading ? 'text-fg motion-safe:animate-pulse' : 'text-fg-muted'}`} />
                    <input
                        ref={inputRef}
                        type="search"
                        aria-label="Search handhelds and brands"
                        autoComplete="off"
                        data-form-type="other"
                        data-lpignore="true"
                        data-1p-ignore=""
                        className="flex-1 min-w-0 h-full bg-transparent border-none outline-none text-ds-body-lg text-fg placeholder:text-fg-muted"
                        placeholder="Search handhelds and brands"
                        value={query}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                    />
                    <button
                        type="button"
                        onClick={closeSearch}
                        className="shrink-0 px-2 py-1 border border-line font-mono text-ds-caption text-fg-muted hover:text-fg hover:border-fg-muted transition-colors"
                    >
                        <span className="hidden md:inline">Esc</span>
                        <X size={14} strokeWidth={1.5} className="md:hidden" aria-hidden="true" />
                        <span className="sr-only md:hidden">Close search</span>
                    </button>
                </div>

                <div className="overflow-y-auto flex-1">
                    {query.length < 2 && !failed && (
                        <p className={`${note} text-fg-muted`}>{query.length === 0 ? 'Type a handheld or brand name.' : 'Keep typing, two letters or more.'}</p>
                    )}
                    {failed && query.length >= 2 && !isLoading && (
                        <p className={`${note} text-status-error`}>Search is not working right now. Try again in a moment.</p>
                    )}
                    {!failed && results.length === 0 && query.length >= 2 && !isLoading && (
                        <p className={`${note} text-fg-muted`}>Nothing matches “{query}”.</p>
                    )}

                    {results.length > 0 && (
                        <ul className="py-1">
                            {results.map((res, idx) => {
                                const sel = idx === selectedIndex;
                                const kind = KIND[res.type] ?? KIND.GAME;
                                return (
                                    <li key={`${res.type}-${res.id}`}>
                                        <button
                                            type="button"
                                            onClick={() => handleSelect(res)}
                                            onMouseEnter={() => setSelectedIndex(idx)}
                                            className={`w-full text-left flex items-center gap-4 px-4 md:px-5 py-3 border-l-2 transition-colors ${
                                                sel ? 'bg-surface-raised border-violet-500' : 'border-transparent hover:bg-surface-raised'
                                            }`}
                                        >
                                            <span className="relative w-12 h-12 shrink-0 bg-surface-raised border border-line flex items-center justify-center overflow-hidden">
                                                {res.image
                                                    ? <Image src={res.image} alt="" fill sizes="48px" className="object-contain p-1" />
                                                    : <span className="font-mono text-ds-caption text-fg-muted">{res.title.slice(0, 1)}</span>}
                                            </span>
                                            <span className="flex-1 min-w-0">
                                                <span className={`block text-ds-body truncate ${sel ? 'text-fg' : 'text-fg-secondary'}`}>{res.title}</span>
                                                <span className="mt-0.5 flex items-center gap-2 font-mono text-ds-caption truncate">
                                                    <span className={kind.cls}>{kind.label}</span>
                                                    {res.subtitle && res.subtitle !== 'Manufacturer' && <span className="text-fg-muted truncate">{res.subtitle}</span>}
                                                </span>
                                            </span>
                                            <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" className={`shrink-0 transition-opacity ${sel ? 'text-fg opacity-100' : 'opacity-0'}`} />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};

export default GlobalSearch;
