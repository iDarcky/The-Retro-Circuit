import { MetadataRoute } from 'next';

/* Web app manifest: what a phone uses when someone adds the site to their home screen.
 * Colours match the design system's page background (#0a0a0c). The icons are the current
 * logo; swap the files in public/icons when the new logo lands. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'The Retro Circuit',
    short_name: 'Retro Circuit',
    description: 'Retro handheld specs, comparisons and The Finder, in one tap.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0a0a0c',
    theme_color: '#0a0a0c',
    categories: ['games', 'shopping', 'reference'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'The Finder', url: '/finder', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Consoles', url: '/consoles', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'VS mode', url: '/arena', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
