'use client';

import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';
import ErrorScreen from '../errors/ErrorScreen';
import { button } from '../look/styles';
import Link from './HoverPrefetchLink';

/**
 * Shared route-level error boundary UI. Each public route's error.tsx renders this so a thrown
 * error is isolated to that segment (header and nav stay usable) instead of bubbling to the
 * global boundary. `page` keeps the section's colour (vault, vs, news...).
 */
export default function RouteError({
  error,
  reset,
  label = 'this page',
  page = 'home',
}: {
  error: Error & { digest?: string };
  reset: () => void;
  label?: string;
  page?: string;
}) {
  useEffect(() => {
    console.error(error);
    Sentry.captureException(error);
  }, [error]);

  return (
    <ErrorScreen
      alert
      page={page}
      code="Something went wrong"
      title="Signal dropped"
      message={`We could not load ${label}. It is usually a hiccup on our side, so trying again often works.`}
      actions={
        <>
          <button type="button" onClick={() => reset()} className={button.band}>Try again</button>
          <Link href="/" className={button.bandLine}>Back to home</Link>
        </>
      }
      footnote={error.digest ? `Reference ${error.digest}` : undefined}
    />
  );
}
