import { type FC, type ChangeEvent } from 'react';
import { adminInputClass, adminLabelClass, adminNoteClass, adminErrorClass, adminTextareaClass } from './shell/ui';

interface RenderInputProps {
    field: {
        label: string,
        key: string,
        type?: string,
        required?: boolean,
        step?: string,
        note?: string,
        options?: string[],
        visualStyle?: 'computed' | 'standard',
        placeholder?: string,
    };
    value: any;
    onChange: (key: string, val: any) => void;
    error?: string;
}

/* Password managers try to fill spec boxes ("Model No." looks like a username). */
const noAutofill = {
    autoComplete: 'off',
    'data-form-type': 'other',
    'data-lpignore': 'true',
    'data-1p-ignore': true,
    'data-bwignore': true,
} as const;

/** One admin field: label, control, note, error. Shared by every admin form. */
export const AdminInput: FC<RenderInputProps> = ({ field, value, onChange, error }) => {
    const type = field.type || 'text';
    const val = value !== undefined && value !== null ? value : (type === 'checkbox' ? false : '');
    const errorBorder = error ? '!border-status-error' : '';
    const isComputed = field.visualStyle === 'computed';

    const label = <label htmlFor={field.key} className={`${adminLabelClass} ${error ? '!text-status-error' : ''}`}>{field.label}</label>;
    const footer = (
        <>
            {field.note && <div className={adminNoteClass}>{field.note}</div>}
            {error && <div className={adminErrorClass}>{error}</div>}
        </>
    );

    if (type === 'color') {
        return (
            <div>
                {label}
                <div className="flex gap-2">
                    <span className="relative w-10 h-10 shrink-0 border border-line-strong" style={{ backgroundColor: val || '#000000' }}>
                        <input type="color" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            value={val || '#000000'} onChange={(e) => onChange(field.key, e.target.value)} tabIndex={-1} aria-hidden="true" />
                    </span>
                    <input id={field.key} name={field.key} type="text" {...noAutofill}
                        className={`${adminInputClass} ${errorBorder} font-mono`} value={val} placeholder="#RRGGBB" maxLength={7}
                        onChange={(e) => onChange(field.key, e.target.value)} />
                </div>
                {footer}
            </div>
        );
    }

    if (type === 'textarea') {
        return (
            <div className="col-span-full">
                {label}
                <textarea id={field.key} name={field.key} {...noAutofill}
                    className={`${adminTextareaClass} ${errorBorder}`} value={val}
                    onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(field.key, e.target.value)}
                    placeholder={field.placeholder || ''} />
                {footer}
            </div>
        );
    }

    if (type === 'checkbox') {
        // Stored values arrive as booleans or as "true"/"false" strings.
        const isChecked = String(val) === 'true';
        return (
            <div>
                <span className={adminLabelClass} aria-hidden="true">&nbsp;</span>
                <label className={`flex items-center gap-3 h-10 px-3 border border-line-strong cursor-pointer hover:border-fg-muted ${errorBorder}`}>
                    <input id={field.key} type="checkbox" checked={isChecked} onChange={() => onChange(field.key, !isChecked)}
                        className="w-4 h-4 accent-violet-500 cursor-pointer" />
                    <span className="text-ds-label font-normal text-fg">{field.label}</span>
                </label>
                {footer}
            </div>
        );
    }

    if (type === 'select') {
        const current = val === undefined || val === null ? '' : String(val);
        const options = field.options || [];
        return (
            <div>
                {label}
                <select id={field.key} name={field.key} value={current}
                    onChange={(e) => onChange(field.key, e.target.value)}
                    className={`${adminInputClass} ${errorBorder} ${current ? '' : 'text-fg-muted'}`}>
                    <option value="">Not set</option>
                    {/* A stored value outside the list stays visible rather than silently blank. */}
                    {current && !options.includes(current) && <option value={current}>{current}</option>}
                    {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
                {footer}
            </div>
        );
    }

    return (
        <div>
            {label}
            <input id={field.key} name={field.key} type={type} {...noAutofill}
                className={`${adminInputClass} ${errorBorder} ${isComputed ? 'bg-surface-raised text-fg-muted cursor-not-allowed' : ''}`}
                value={val}
                onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(field.key, e.target.value)}
                required={field.required}
                step={field.step}
                readOnly={isComputed}
                placeholder={field.placeholder || ''} />
            {footer}
        </div>
    );
};
