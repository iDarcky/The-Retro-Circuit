'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import { atkinson, geist, geistMono, pressStart } from './fonts';
import './globals.css';
import '../components/look/look.css';
import ErrorScreen from '../components/errors/ErrorScreen';
import { button } from '../components/look/styles';

// This boundary replaces the root layout, so it loads its own fonts and styles.

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en" className={`${pressStart.variable} ${geist.variable} ${geistMono.variable} ${atkinson.variable}`}>
      <body className="bg-surface-page text-fg font-sans min-h-screen flex flex-col">
        <title>Something went wrong | The Retro Circuit</title>
        <ErrorScreen
          alert
          code="Something went wrong"
          title="System halted"
          message="The whole site tripped over something. Try again, and if it keeps happening, reload the page in a minute."
          actions={
            <>
              <button type="button" onClick={() => reset()} className={button.band}>Try again</button>
              {/* A full reload on purpose: the app shell itself failed. */}
              {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
              <button type="button" onClick={() => window.location.assign('/')} className={button.bandLine}>Back to home</button>
            </>
          }
          footnote={error.digest ? `Reference ${error.digest}` : undefined}
          showLinks={false}
        />
      </body>
    </html>
  );
}
