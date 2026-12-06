import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from './lib/sentry-options';

Sentry.init({ ...sentryOptions, denyUrls: [/extensions\//i, /^chrome:\/\//i, /^moz-extension:\/\//i, /^safari-extension:\/\//i] });

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
