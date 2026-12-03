import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

export const DEFAULT_CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const KNOWN_BAD_CHROMIUM = '/opt/homebrew/bin/chromium';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function resolveChromePath(explicitPath) {
  const override = explicitPath || process.env.CHROME_PATH || '';
  if (override) {
    if (!fs.existsSync(override)) {
      throw new Error(`Specified browser binary not found: ${override}`);
    }
    if (override.includes('chromium') && override === KNOWN_BAD_CHROMIUM) {
      console.warn(`[qa/browser] Warning: ${override} (Chromium 101) is known to hang in headless mode.`);
    }
    return override;
  }

  const candidates = [
    DEFAULT_CHROME_PATH,
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return p;
    }
  }

  throw new Error(
    `Google Chrome not found at ${DEFAULT_CHROME_PATH}. Refusing silent fallback to ${KNOWN_BAD_CHROMIUM} (known headless hang). Pass --browser-path=<path> or set CHROME_PATH to override.`
  );
}

export async function launchBrowser({ browserPath, timeoutMs = 30000 } = {}) {
  const executablePath = resolveChromePath(browserPath);
  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    timeout: timeoutMs,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--force-device-scale-factor=1',
      '--window-size=1280,800',
    ],
  });
  return { browser, executablePath };
}

export async function launchWebGLBrowser({ browserPath, timeoutMs = 30000 } = {}) {
  const executablePath = resolveChromePath(browserPath);
  const browser = await puppeteer.launch({
    executablePath,
    headless: 'new',
    timeout: timeoutMs,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--enable-webgl',
      '--force-device-scale-factor=1',
      '--window-size=1280,800',
    ],
  });
  return { browser, executablePath };
}

export function attachCollectors(page, baseOrigin) {
  const state = {
    consoleErrors: [],
    pageErrors: [],
    requestFailed: [],
    httpErrors: [],
    externalRequests: [],
  };

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      state.consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    state.pageErrors.push(err?.message || String(err));
  });

  page.on('requestfailed', (req) => {
    state.requestFailed.push({
      url: req.url(),
      method: req.method(),
      errorText: req.failure()?.errorText || 'failed',
    });
  });

  page.on('response', (res) => {
    const status = res.status();
    if (status >= 400) {
      state.httpErrors.push({
        url: res.url(),
        status,
        resourceType: res.request().resourceType(),
      });
    }
  });

  page.on('request', (req) => {
    const url = req.url();
    if (
      url.startsWith('data:') ||
      url.startsWith('blob:') ||
      url.startsWith('about:') ||
      url.startsWith('javascript:')
    ) {
      return;
    }
    try {
      const origin = new URL(url).origin;
      if (origin !== baseOrigin) {
        state.externalRequests.push({
          url,
          origin,
          resourceType: req.resourceType(),
        });
      }
    } catch {
      // ignore unparseable URL
    }
  });

  return {
    get state() {
      return state;
    },
    reset() {
      state.consoleErrors.length = 0;
      state.pageErrors.length = 0;
      state.requestFailed.length = 0;
      state.httpErrors.length = 0;
      state.externalRequests.length = 0;
    },
  };
}

/**
 * Scroll down in 500px steps to trigger IntersectionObserver / runWhenVisible
 * callbacks across all figures, then scroll back to top and settle.
 */
export async function scrollToBoot(page, { step = 500, delayMs = 110, settleMs = 350 } = {}) {
  const height = await page.evaluate(() => Math.max(document.body?.scrollHeight || 0, document.documentElement?.scrollHeight || 0));
  for (let y = 0; y < height; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await sleep(delayMs);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(settleMs);
}
