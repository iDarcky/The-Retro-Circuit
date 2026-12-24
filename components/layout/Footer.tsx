'use client';

import { type FC, useEffect, useState } from 'react';
import Link from '../ui/HoverPrefetchLink';
import { siteConfig } from '../../config/site';
import { retroAuth } from '../../lib/auth';
import { COLUMN, READ } from '../look/styles';
import { FaceButtons } from './DesktopHeader';

interface FooterProps {
  version: string;
}

/* The footer in the site's look (components/look): the colour bar stays as it was; links are
 * grouped in sentence case; the small print and the version / online / Loc: Mars status
 * share one quiet bottom line, with Loc: Mars at the bottom right. */

const EXPLORE = [
  { label: 'Consoles', href: '/consoles' },
  { label: 'VS Mode', href: '/arena' },
  { label: 'News & Guides', href: '/news' },
  { label: 'Fabricators', href: '/fabricators' },
  { label: 'Find my handheld', href: '/finder' },
];

const SITE = [
  { label: 'About', href: '/about' },
  { label: 'Credits', href: '/credits' },
];

const LEGAL = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
];

const linkCls = 'inline-block py-[7px] text-fg hover:underline underline-offset-4 decoration-1';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="text-fg-secondary">{title}</h2>
      <ul className="mt-1.5">{children}</ul>
    </div>
  );
}

const Footer: FC<FooterProps> = ({ version }) => {
  const currentYear = new Date().getFullYear();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const admin = await retroAuth.isAdmin();
      setIsAdmin(admin);
    };
    checkAdmin();
  }, []);

  return (
    <footer data-look="footer" className={`w-full bg-surface-page text-fg shrink-0 z-10 relative ${READ}`}>
      {/* The colour bar, kept from the old footer */}
      <div className="w-full h-[2px] bg-gradient-to-r from-[#ff4f00] via-pink-500 via-violet-500 via-cyan-500 to-[#10b981]" />

      <div className={`${COLUMN} pt-10 lg:pt-12 pb-8`}>
        <div className="grid grid-cols-2 md:grid-cols-[1.5fr_1fr_1fr_1fr] gap-x-6 gap-y-7">
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="group inline-flex items-center gap-3 min-h-[44px] text-[20px] font-bold text-fg hover:underline underline-offset-4 decoration-1">
              <FaceButtons />
              Retro Circuit
            </Link>
            <p className="mt-1 max-w-[26ch] text-fg-secondary">Every handheld. Every spec. Compared side by side.</p>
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
          </Group>
        </div>

        <div className="mt-8 pt-6 border-t border-line text-[16px] leading-[1.5] text-fg-secondary flex flex-col lg:flex-row lg:items-end lg:justify-between gap-x-10 gap-y-5">
          <div className="space-y-1.5 max-w-[64ch]">
            <p>© {currentYear} The Retro Circuit.</p>
            {/* Amazon specifies this sentence verbatim. The second one covers the other
                retailers, which Amazon's wording does not. */}
            <p>As an Amazon Associate I earn from qualifying purchases.</p>
            <p>We also earn from qualifying purchases through the AliExpress affiliate programme. It never affects what we list, how devices rank, or the specs we publish.</p>
          </div>
          <div className="shrink-0 flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>Ver {version}</span>
            <span className="flex items-center gap-2 text-status-success">
              <span className="w-2 h-2 rounded-full bg-status-success motion-safe:animate-pulse" aria-hidden="true" />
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
