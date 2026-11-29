"use client";

import { Mail, ArrowUpRight, Check } from "lucide-react";
import { useState } from "react";

const EMAIL = "contact@theretrocircuit.com";

/** Email row on the About page. On desktop a click copies the address; on phones it opens the mail app. */
export default function EmailActionCard() {
    const [copied, setCopied] = useState(false);

    const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        if (typeof window !== "undefined" && window.innerWidth >= 768 && navigator.clipboard) {
            e.preventDefault();
            navigator.clipboard.writeText(EMAIL).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            });
        }
    };

    return (
        <a
            href={`mailto:${EMAIL}`}
            onClick={handleClick}
            className="group flex items-center justify-between gap-4 border border-line bg-surface-card p-4 transition-colors hover:bg-surface-raised"
        >
            <span className="flex items-center gap-4 min-w-0">
                <span className="w-10 h-10 shrink-0 border border-line bg-surface-raised flex items-center justify-center text-fg-secondary group-hover:text-fg">
                    {copied ? <Check size={18} className="text-status-success" /> : <Mail size={18} />}
                </span>
                <span className="min-w-0">
                    <span className="block text-ds-body text-fg">{copied ? "Email copied" : "Email"}</span>
                    <span className="block font-mono text-ds-caption text-fg-muted truncate">{EMAIL}</span>
                </span>
            </span>
            {copied
                ? <span className="font-mono text-ds-caption text-status-success">Copied</span>
                : <ArrowUpRight size={16} className="shrink-0 text-fg-muted group-hover:text-fg" />}
        </a>
    );
}
