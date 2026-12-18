/* PostHog init point. scripts/build.mjs bundles this file with esbuild into
 * dist/js/posthog.js (self-hosted, no CDN) and injects the two constants below
 * from POSTHOG_PROJECT_TOKEN and POSTHOG_HOST. Other scripts reach the client
 * through window.posthog. */

import posthog from 'posthog-js';

/* global __POSTHOG_PROJECT_TOKEN__, __POSTHOG_HOST__ */
const projectKey = __POSTHOG_PROJECT_TOKEN__;
const host = __POSTHOG_HOST__;

if (projectKey && host) {
  posthog.init(projectKey, {
    api_host: host,
    defaults: '2026-08-30',
    // Exception autocapture: hooks window.onerror and unhandledrejection.
    capture_exceptions: true,
    // Structured logs via posthog.logger only; console capture stays off so
    // the app's existing console output is not exported.
    logs: {
      serviceName: 'coherence-lattice-site',
      environment: ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
        ? 'development'
        : 'production',
    },
  });
  window.posthog = posthog;
}
