'use client';

import { type FC, useEffect, useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { siteConfig } from '../../config/site';
import { useConsent } from '../privacy/ConsentContext';
import { retroAuth } from '../../lib/auth';
import { FaceButtons } from './DesktopHeader';

interface FooterProps {
  version: string;
}

/* The footer in the design system (2026-11-30): the colour bar stays as it was; links are
 * grouped in sentence case; the small print and the version / online / Loc: Mars status
 * share one quiet bottom line, with Loc: Mars at the bottom right. */

const EXPLORE = [
  { label: 'Consoles', href: '/consoles' },
  { label: 'VS Mode', href: '/arena' },
  { label: 'News & Guides', href: '/news' },
  { label: 'Fabricators', href: '/fabricators' },
  { label: 'Help me pick', href: '/finder' },
];

const SITE = [
  { label: 'About', href: '/about' },
  { label: 'Credits', href: '/credits' },
];

const LEGAL = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
];

const linkCls = 'text-ds-label text-fg-secondary hover:text-fg transition-colors';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="font-mono text-ds-caption text-fg-muted">{title}</h2>
      <ul className="mt-3 space-y-2">{children}</ul>
    </div>
  );
}

const Footer: FC<FooterProps> = ({ version }) => {
  const currentYear = new Date().getFullYear();
  const { reset } = useConsent();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const admin = await retroAuth.isAdmin();
      setIsAdmin(admin);
    };
    checkAdmin();
  }, []);

  return (
    <footer className="w-full bg-surface-page shrink-0 z-10 relative">
      {/* The colour bar, kept from the old footer */}
      <div className="w-full h-[2px] bg-gradient-to-r from-[#ff4f00] via-pink-500 via-violet-500 via-cyan-500 to-[#10b981]" />

      <div className="max-w-[1400px] mx-auto px-5 md:px-12 pt-10 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-6 gap-y-8">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5 text-ds-body font-semibold text-fg hover:text-fg-secondary transition-colors">
              <FaceButtons />
              Retro Circuit
            </Link>
            <p className="mt-3 max-w-[32ch] text-ds-label text-fg-secondary">Every handheld. Every spec. Compared side by side.</p>
          </div>

          <Group title="Explore">
            {EXPLORE.map((l) => <li key={l.href}><Link href={l.href} className={linkCls}>{l.label}</Link></li>)}
          </Group>

          <Group title="The site">
            {SITE.map((l) => <li key={l.href}><Link href={l.href} className={linkCls}>{l.label}</Link></li>)}
            <li><a href={siteConfig.links.email} className={linkCls}>Contact</a></li>
            {isAdmin && <li><Link href="/admin" className={linkCls}>Admin</Link></li>}
          </Group>

          <Group title="Legal">
            {LEGAL.map((l) => <li key={l.href}><Link href={l.href} className={linkCls}>{l.label}</Link></li>)}
            <li><button type="button" onClick={reset} className={`${linkCls} text-left`}>Cookie settings</button></li>
          </Group>
        </div>

        <div className="mt-10 pt-5 border-t border-line flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div className="space-y-1 font-mono text-ds-caption text-fg-muted max-w-[70ch]">
            <p>© {currentYear} The Retro Circuit.</p>
            {/* Amazon specifies this sentence verbatim. The second one covers the other
                retailers, which Amazon's wording does not. */}
            <p>As an Amazon Associate I earn from qualifying purchases.</p>
            <p>Some other retailer links may also earn a commission. It never affects what we list, how devices rank, or the specs we publish.</p>
          </div>
          <div className="shrink-0 flex items-center gap-4 font-mono text-ds-caption text-fg-muted">
            <span>Ver {version}</span>
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 motion-safe:animate-pulse" aria-hidden="true" />
              Online
            </span>
            <span>Loc: Mars</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
