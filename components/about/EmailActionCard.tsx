"use client";

import { Mail, ArrowUpRight, Check } from "lucide-react";
import { useState } from "react";

const EMAIL = "hello@theretrocircuit.com";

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
            className="group flex items-center gap-4 min-h-[72px] py-3 border-b border-line"
        >
            {copied
                ? <Check size={26} aria-hidden="true" className="shrink-0 text-status-success" />
                : <Mail size={26} aria-hidden="true" className="shrink-0 text-link" />}
            <span className="grow min-w-0 leading-[1.35]">
                <span className="block font-bold group-hover:underline underline-offset-4" aria-live="polite">{copied ? "Email copied" : "Email"}</span>
                <span className="block text-[17px] text-fg-secondary break-words">{EMAIL}</span>
            </span>
            {!copied && <ArrowUpRight size={22} aria-hidden="true" className="shrink-0 text-fg-secondary group-hover:text-fg" />}
        </a>
    );
}
