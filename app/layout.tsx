import { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Press_Start_2P, Geist, Geist_Mono, Share_Tech_Mono } from "next/font/google";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import ClientShell from "../components/layout/ClientShell";
import AuthSync from "../components/auth/AuthSync";
import Footer from "../components/layout/Footer";
import { Analytics } from "@vercel/analytics/next";
import { OutboundClickTracker } from "../components/analytics/OutboundClickTracker";
import { siteConfig } from "../config/site";
import FinderReturnBanner from "../components/finder-v2/FinderReturnBanner";
import { getSystemVersion } from "./actions/roadmap";

// Load fonts via Next.js to prevent Layout Shift. `display: 'swap'` on every family keeps text
// visible during font load (consistent behavior across the pixel/mono/tech faces).
const pressStart = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  display: 'swap',
  variable: '--font-press-start'
});

// Design system fonts: Geist for reading text and numbers, Geist Mono for labels and specs.
const geistMono = Geist_Mono({
  subsets: ["latin"],
  display: 'swap',
  variable: '--font-mono'
});

// Still in use via the `font-tech` utility (SpecField, RetroStatusBar).
const shareTechMono = Share_Tech_Mono({
  weight: "400",
  subsets: ["latin"],
  display: 'swap',
  variable: '--font-share-tech'
});

const geist = Geist({
  subsets: ["latin"],
  variable: '--font-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f0f1b",
  interactiveWidget: "resizes-content",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    // Every page title already ends in "| The Retro Circuit", so the template adds nothing.
    // Appending siteConfig.name here produced "X | The Retro Circuit | The Retro Circuit |
    // Ultimate Retro Console Comparisons & Specs", which Google truncates mid-brand.
    template: '%s',
  },
  description: 'The hub for retro handheld consoles. Compare specs, find your perfect device with The Finder, and go head-to-head in Arena VS.',
  icons: {
    icon: '/favicon-v2.png',
    shortcut: '/favicon-v2.png',
    apple: '/favicon-v2.png',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteConfig.url,
    title: siteConfig.name,
    description: 'The hub for retro handheld consoles. Compare specs, find your perfect device with The Finder, and go head-to-head in Arena VS.',
    siteName: siteConfig.name,
    images: [
      {
        url: '/og-v2.png',
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: siteConfig.name,
    description: 'The hub for retro handheld consoles. Compare specs, find your perfect device with The Finder, and go head-to-head in Arena VS.',
    images: ['/og-v2.png'],
  },
  // No site-wide canonical. Every page that inherited this one told Google it was a copy
  // of the homepage, and Google merged /arena into it. Pages declare their own instead.
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const version = await getSystemVersion();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    alternateName: 'The Retro Circuit',
    url: siteConfig.url,
    description: 'The hub for retro handheld consoles. Compare specs, find your perfect device with The Finder, and go head-to-head in Arena VS.',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${siteConfig.url}/finder?q={search_term_string}`,
      'query-input': 'required name=search_term_string'
    }
  };

  const orgLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: "The Retro Circuit",
    url: siteConfig.url,
    logo: `${siteConfig.url}/favicon-v2.png`,
    sameAs: [
      siteConfig.links.linkedin
    ]
  };

  return (
    <html lang="en" className="dark">
      <body className={`${pressStart.variable} ${geistMono.variable} ${shareTechMono.variable} ${geist.variable} font-sans min-h-screen flex flex-col bg-bg-primary text-text-primary antialiased selection:bg-violet-500/30 selection:text-white`}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }}
        />

        <AuthSync />

        {/* Main Application Shell */}
        <ClientShell>
          {/* Flex wrapper to ensure footer sticks to bottom */}
          <div className="flex-1 w-full flex flex-col">
            <FinderReturnBanner />
            {children}
          </div>
          <Footer version={version} />
        </ClientShell>

        {/* Both analytics tools are cookieless and store no personal data, so they load for
            every visitor without a consent banner (see content/legal/privacy.md). */}
        <Analytics />
        <SpeedInsights />
        {/* Counts buy-button and other outbound clicks in Supabase (outbound_clicks). */}
        <OutboundClickTracker />
        {/* GoatCounter counts production only, so visits to preview deployments stay out. */}
        {process.env.VERCEL_ENV === 'production' && (
          <Script
            src="https://gc.zgo.at/count.js"
            data-goatcounter="https://theretrocircuit.goatcounter.com/count"
            strategy="afterInteractive"
          />
        )}
      </body>
    </html>
  );
}
