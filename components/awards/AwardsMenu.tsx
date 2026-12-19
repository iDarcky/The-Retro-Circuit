"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronRight, Menu, X } from "lucide-react";
import { JumpLink } from "./JumpLink";

export interface MenuItem {
  to: string;
  label: string;
}

/**
 * Phones: the top bar's section links don't fit, so they sit behind a menu button, like the
 * site's own phone header (owner, 18 Dec). The list drops down under the bar; picking a section
 * scrolls there and closes it. Sections missing from this page (no handhelds listed) are left out.
 */
export function AwardsMenu({ items }: { items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(items);
  const first = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => first.current?.querySelector("a")?.focus());
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggle = () => {
    if (!open) setShown(items.filter((i) => document.getElementById(i.to)));
    setOpen(!open);
  };

  return (
    <div className="md:hidden flex items-stretch">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-controls="awards-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className={`flex items-center justify-center w-12 border-l border-line-strong ${open ? "bg-fg text-surface-page" : "text-fg-secondary hover:text-fg"}`}
      >
        {open ? <X className="w-5 h-5" aria-hidden /> : <Menu className="w-5 h-5" aria-hidden />}
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close menu"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="fixed inset-x-0 bottom-0 top-12 z-40 bg-[rgba(10,10,12,0.8)] cursor-default"
          />
          <nav
            id="awards-menu"
            aria-label="Awards sections"
            className="fixed inset-x-0 top-12 z-50 max-h-[calc(100svh-48px)] overflow-y-auto bg-surface-page border-b border-line-strong"
          >
            <div ref={first} onClick={() => setOpen(false)}>
              {shown.map((i) => (
                <JumpLink
                  key={i.to}
                  to={i.to}
                  className="flex items-center justify-between gap-3 h-14 px-4 border-b border-line last:border-b-0 text-ds-body-lg font-semibold text-fg hover:bg-surface-raised"
                >
                  {i.label}
                  <ChevronRight className="w-4 h-4 text-fg-muted" aria-hidden />
                </JumpLink>
              ))}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
