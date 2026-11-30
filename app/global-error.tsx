'use client';

import { useEffect } from 'react';
import { Press_Start_2P, Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import ErrorScreen from '../components/errors/ErrorScreen';
import { Button } from '../components/ds';

// This boundary replaces the root layout, so it loads its own fonts and styles.
const pressStart = Press_Start_2P({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--font-press-start' });
const geist = Geist({ subsets: ['latin'], display: 'swap', variable: '--font-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], display: 'swap', variable: '--font-mono' });

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" className={`${pressStart.variable} ${geist.variable} ${geistMono.variable}`}>
      <body className="bg-surface-page text-fg font-sans min-h-screen flex flex-col justify-center">
        <title>Something went wrong | The Retro Circuit</title>
        <ErrorScreen
          alert
          code="Something went wrong"
          lead="System"
          accent="halted"
          message="The whole site tripped over something. Try again, and if it keeps happening, reload the page in a minute."
          actions={
            <>
              <Button onClick={() => reset()}>Try again</Button>
              <Button kind="outline" onClick={() => window.location.assign('/')}>Back to home</Button>
            </>
          }
          footnote={error.digest ? `Reference ${error.digest}` : undefined}
          showLinks={false}
        />
      </body>
    </html>
  );
}
