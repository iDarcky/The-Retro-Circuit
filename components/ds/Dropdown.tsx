'use client';
import { useId } from 'react';
import * as Select from '@radix-ui/react-select';
import { ChevronDown, Check } from 'lucide-react';

export interface DropdownOption { value: string; label: string }

/* Radix Select reserves the empty string for "no value", so an option whose value is ''
 * (like "All brands") travels under this stand-in and is mapped back on change. */
const EMPTY = '__all__';
const toRadix = (v: string) => (v === '' ? EMPTY : v);
const fromRadix = (v: string) => (v === EMPTY ? '' : v);

/** The system's select, built on Radix Select: a labelled button that opens a list.
 *  Radix handles keyboard, focus, typeahead, screen readers and placement. */
export function Dropdown({ label, value, options, onChange, className = '', inline = false }: {
    label: string;
    value: string;
    options: DropdownOption[];
    onChange: (value: string) => void;
    className?: string;
    /** Label beside a shorter button, for toolbars and tab rows. */
    inline?: boolean;
}) {
    const id = useId();
    const current = options.find((o) => o.value === value) ?? options[0];
    return (
        <div className={`flex ${inline ? 'items-center gap-3' : 'flex-col gap-1.5'} ${className}`}>
            <span id={`${id}-l`} className="shrink-0 font-mono text-ds-caption text-fg-muted">{label}</span>
            <Select.Root value={toRadix(value)} onValueChange={(v) => { onChange(fromRadix(v)); }}>
                <Select.Trigger
                    aria-labelledby={`${id}-l`}
                    className={`group ${inline ? 'h-9 text-ds-label' : 'h-10 text-ds-body'} w-full min-w-0 flex items-center justify-between gap-2 bg-surface-raised border border-line px-3 text-left text-fg transition-colors duration-150 hover:border-fg-muted focus:outline-none focus-visible:border-fg-secondary data-[state=open]:border-fg-secondary`}
                >
                    {/* Label passed in so it renders on the server too; Radix only learns the options once the list mounts. */}
                    <span className="truncate"><Select.Value>{current?.label}</Select.Value></span>
                    <Select.Icon asChild>
                        <ChevronDown size={16} strokeWidth={1.5} className="shrink-0 text-fg-muted transition-transform duration-150 group-data-[state=open]:rotate-180" />
                    </Select.Icon>
                </Select.Trigger>
                <Select.Portal>
                    <Select.Content
                        position="popper"
                        sideOffset={4}
                        className="z-[100] w-[var(--radix-select-trigger-width)] max-h-[min(18rem,var(--radix-select-content-available-height))] overflow-hidden bg-surface-card border border-line-strong"
                    >
                        <Select.Viewport className="py-1">
                            {options.map((o) => (
                                <Select.Item
                                    key={o.value}
                                    value={toRadix(o.value)}
                                    className="flex items-center justify-between gap-2 px-3 h-9 cursor-pointer select-none text-ds-body text-fg-secondary outline-none data-[highlighted]:bg-surface-raised data-[highlighted]:text-fg data-[state=checked]:text-fg"
                                >
                                    <Select.ItemText>{o.label}</Select.ItemText>
                                    <Select.ItemIndicator><Check size={14} strokeWidth={1.5} className="shrink-0 text-fg" /></Select.ItemIndicator>
                                </Select.Item>
                            ))}
                        </Select.Viewport>
                    </Select.Content>
                </Select.Portal>
            </Select.Root>
        </div>
    );
}
