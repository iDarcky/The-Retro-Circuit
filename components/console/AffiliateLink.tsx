'use client';

import { track } from '@vercel/analytics';
import type { ReactNode } from 'react';

interface AffiliateLinkProps {
    href: string;
    productName: string;
    /** 'product' = direct ASIN link, 'search' = Amazon search fallback. */
    linkType: 'product' | 'search';
    /** Where the click happened, so we can compare converting surfaces. */
    placement: 'console_detail' | 'finder_winner' | 'finder_alternative' | 'best_of' | 'arena_a' | 'arena_b' | 'article';
    /** Launch price shown next to the button, saved with the buy click. */
    price?: number | null;
    className?: string;
    children: ReactNode;
}

/**
 * Affiliate outbound link with click tracking.
 *
 * Without this we have no idea which surfaces actually convert — previously there
 * were zero custom analytics events anywhere in the app. Events go to Vercel
 * Analytics (cookieless, loads for every visitor).
 */
export default function AffiliateLink({
    href,
    productName,
    linkType,
    placement,
    price,
    className,
    children,
}: AffiliateLinkProps) {
    return (
        <a
            href={href}
            data-placement={placement}
            data-product={productName}
            data-price={price ?? undefined}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={className}
            onClick={() => {
                try {
                    track('affiliate_click', { product: productName, type: linkType, placement });
                } catch {
                    // Never let analytics break the outbound click.
                }
            }}
        >
            {children}
        </a>
    );
}
