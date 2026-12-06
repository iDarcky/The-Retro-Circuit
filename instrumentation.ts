import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from './lib/sentry-options';

// Server and edge errors (pages that fail to render, server actions that throw).
export async function register() {
    if (process.env.NEXT_RUNTIME === 'nodejs' || process.env.NEXT_RUNTIME === 'edge') {
        Sentry.init(sentryOptions);
    }
}

export const onRequestError = Sentry.captureRequestError;
