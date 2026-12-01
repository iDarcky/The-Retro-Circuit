import type { InputHTMLAttributes, SelectHTMLAttributes, ReactNode } from 'react';

const field = 'h-10 w-full bg-surface-raised border border-line px-3 text-ds-body text-fg placeholder:text-fg-muted ' +
    'focus:outline-none focus:border-fg-secondary transition-colors duration-150';

function Label({ label, children }: { label: string; children: ReactNode }) {
    return (
        <label className="flex flex-col gap-1.5">
            <span className="font-mono text-ds-caption text-fg-muted">{label}</span>
            {children}
        </label>
    );
}

export function Input({ label, ...rest }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
    return <Label label={label}><input className={field} autoComplete="off" data-form-type="other" data-lpignore="true" data-1p-ignore="" {...rest} /></Label>;
}

type Option = string | { value: string; label: string };

export function Select({ label, options, ...rest }: { label: string; options: Option[] } & SelectHTMLAttributes<HTMLSelectElement>) {
    return (
        <Label label={label}>
            <select className={`${field} appearance-none bg-[length:12px] bg-[right_12px_center] bg-no-repeat pr-9`} style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 12 8%27%3E%3Cpath d=%27M1 1l5 5 5-5%27 stroke=%27%23a1a1aa%27 stroke-width=%271.5%27 fill=%27none%27/%3E%3C/svg%3E")' }} {...rest}>
                {options.map((o) => typeof o === 'string'
                    ? <option key={o}>{o}</option>
                    : <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
        </Label>
    );
}
