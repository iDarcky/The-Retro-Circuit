'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import { pressStart, geist, geistMono } from './fonts';
import './globals.css';
import ErrorScreen from '../components/errors/ErrorScreen';
import { Button } from '../components/ds';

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
              {/* A full reload on purpose: the app shell itself failed. */}
              {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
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
