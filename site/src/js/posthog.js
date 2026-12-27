/* PostHog consent-gated init point. scripts/build.mjs bundles this file with
 * esbuild into dist/js/posthog.js (self-hosted, no CDN) and injects the two
 * constants below from POSTHOG_PROJECT_TOKEN and POSTHOG_HOST. When either is
 * unset the build emits an empty stub, so no analytics banner or SDK loads.
 * Other scripts reach the client through window.posthog after consent. */

import posthog from 'posthog-js';

/* global __POSTHOG_PROJECT_TOKEN__, __POSTHOG_HOST__ */
const projectKey = __POSTHOG_PROJECT_TOKEN__;
const host = __POSTHOG_HOST__;

const CONSENT_KEY = 'coh-analytics-consent';
const PRIVACY_URL = new URL('../privacy/#analytics-settings', import.meta.url).href;

let currentConsent = readConsent();
let initialized = false;
let optedOut = false;
let banner = null;

function readConsent() {
  try {
    const stored = window.localStorage.getItem(CONSENT_KEY);
    return stored === 'accepted' || stored === 'declined' ? stored : null;
  } catch (_) {
    return null;
  }
}

function saveConsent(value) {
  currentConsent = value;
  try {
    window.localStorage.setItem(CONSENT_KEY, value);
  } catch (_) {
    // Storage may be unavailable (private mode or blocked). The choice still
    // applies for this page view; analytics runs only after an explicit accept.
  }
}

function initAnalytics() {
  if (!projectKey || !host) return;
  if (!initialized) {
    try {
      posthog.init(projectKey, {
        api_host: host,
        defaults: '2026-08-30',
        // Privacy-preserving defaults for visitors who opt in explicitly:
        // memory-only persistence (no cookies or localStorage identifiers),
        // Do Not Track respected, no autocapture, no session recording, no
        // exception capture, and person profiles limited to identified users.
        persistence: 'memory',
        opt_out_capturing_by_default: false,
        respect_dnt: true,
        autocapture: false,
        disable_session_recording: true,
        capture_exceptions: false,
        person_profiles: 'identified_only',
        // Structured logs via posthog.logger only; console capture stays off so
        // the app's existing console output is not exported.
        logs: {
          serviceName: 'coherence-lattice-site',
          environment: ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
            ? 'development'
            : 'production',
        },
      });
      initialized = true;
    } catch (_) {
      return;
    }
  } else if (optedOut) {
    posthog.opt_in_capturing();
  }
  optedOut = false;
  window.posthog = posthog;
}

function stopAnalytics() {
  if (initialized) {
    try {
      posthog.opt_out_capturing();
    } catch (_) {}
    optedOut = true;
  }
  if (typeof window.posthog !== 'undefined') {
    try {
      delete window.posthog;
    } catch (_) {
      window.posthog = undefined;
    }
  }
}

function syncUi() {
  const labels = {
    accepted: 'Analytics is currently enabled for this browser.',
    declined: 'Analytics is currently declined for this browser.',
    null: 'No analytics preference has been saved yet.',
  };
  document.querySelectorAll('[data-consent-status]').forEach((el) => {
    el.textContent = labels[currentConsent] || labels.null;
  });
  document.querySelectorAll('[data-consent-accept]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(currentConsent === 'accepted'));
  });
  document.querySelectorAll('[data-consent-decline]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(currentConsent === 'declined'));
  });
}

function bindControls(root) {
  root.querySelectorAll('[data-consent-accept]').forEach((button) => {
    if (button.dataset.consentBound) return;
    button.dataset.consentBound = '1';
    button.addEventListener('click', () => choose('accepted'));
  });
  root.querySelectorAll('[data-consent-decline]').forEach((button) => {
    if (button.dataset.consentBound) return;
    button.dataset.consentBound = '1';
    button.addEventListener('click', () => choose('declined'));
  });
  root.querySelectorAll('[data-consent-reopen]').forEach((button) => {
    if (button.dataset.consentBound) return;
    button.dataset.consentBound = '1';
    button.addEventListener('click', () => showBanner(true));
  });
}

function ensureBanner() {
  if (banner) return banner;
  banner = document.createElement('div');
  banner.className = 'consent-banner';
  banner.id = 'coh-consent-banner';
  banner.hidden = true;
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-labelledby', 'coh-consent-title');
  banner.setAttribute('aria-describedby', 'coh-consent-desc');

  const copy = document.createElement('div');
  copy.className = 'consent-banner-copy';
  const heading = document.createElement('h2');
  heading.id = 'coh-consent-title';
  heading.textContent = 'Analytics choice';
  const description = document.createElement('p');
  description.id = 'coh-consent-desc';
  description.append(
    'Optional analytics helps us understand which pages and studies are useful. Nothing is sent unless you choose Accept. You can change your choice at any time from the footer or the '
  );
  const privacy = document.createElement('a');
  privacy.href = PRIVACY_URL;
  privacy.textContent = 'privacy and analytics page';
  description.append(privacy, '.');
  copy.append(heading, description);

  const actions = document.createElement('div');
  actions.className = 'consent-banner-actions';
  const accept = document.createElement('button');
  accept.type = 'button';
  accept.className = 'btn primary';
  accept.dataset.consentAccept = '';
  accept.textContent = 'Accept analytics';
  const decline = document.createElement('button');
  decline.type = 'button';
  decline.className = 'btn';
  decline.dataset.consentDecline = '';
  decline.textContent = 'Decline';
  actions.append(accept, decline);

  banner.append(copy, actions);
  document.body.append(banner);
  bindControls(banner);
  return banner;
}

function showBanner(focusActions) {
  if (!document.body) return;
  ensureBanner();
  banner.hidden = false;
  syncUi();
  if (focusActions) {
    const target = banner.querySelector('[data-consent-accept]');
    if (target) target.focus();
  }
}

function hideBanner() {
  if (banner) banner.hidden = true;
}

function choose(value) {
  saveConsent(value);
  if (value === 'accepted') {
    initAnalytics();
  } else {
    stopAnalytics();
  }
  hideBanner();
  syncUi();
}

function boot() {
  if (!projectKey || !host || !document.body) return;
  document.querySelectorAll('[data-consent-controls]').forEach((el) => {
    el.hidden = false;
  });
  document.querySelectorAll('[data-consent-unavailable]').forEach((el) => {
    el.hidden = true;
  });
  document.querySelectorAll('[data-consent-reopen]').forEach((el) => {
    el.hidden = false;
  });
  bindControls(document);
  syncUi();
  if (currentConsent === 'accepted') {
    initAnalytics();
  } else if (currentConsent === null) {
    showBanner(false);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
