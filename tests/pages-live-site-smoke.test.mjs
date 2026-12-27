import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const SITE_URL = process.env.SITE_URL || 'https://kand1ssdexter.github.io/OMNI/';
const EXPECTED_MODE = (process.env.EXPECTED_MODE || 'docs').trim().toLowerCase();
const MAX_ATTEMPTS = 12;
const RETRY_DELAY_MS = 5_000;
const NAVIGATION_TIMEOUT_MS = 30_000;

assert.ok(
  EXPECTED_MODE === 'docs' || EXPECTED_MODE === 'studio',
  `EXPECTED_MODE must be "docs" or "studio", received "${EXPECTED_MODE}"`
);

const delay = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function inspectPublishedPage(browser, attempt) {
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT_MS);

  try {
    const response = await page.goto(SITE_URL, { waitUntil: 'domcontentloaded' });
    if (!response) {
      return { attempt, navigated: false, error: 'Navigation returned no HTTP response.' };
    }

    const headers = response.headers();
    const document = await page.evaluate(() => {
      const body = document.body;
      const title = document.title;
      const text = body?.innerText || '';
      const engineReady =
        typeof engine !== 'undefined' &&
        typeof engine.createMonoMakerCrossover === 'function' &&
        typeof engine.exportWavFile === 'function';

      return {
        title,
        text: text.slice(0, 12_000),
        studioHeading: [...document.querySelectorAll('h1')]
          .some(heading => /OMNIMASTER\s*AI/i.test(heading.innerText)),
        audioFileInputCount: document.querySelectorAll('#audioFileInput').length,
        masterExportCount: document.querySelectorAll('#exportMasterWavBtn').length,
        engineReady
      };
    });

    const common = {
      attempt,
      navigated: true,
      status: response.status(),
      contentType: headers['content-type'] || '',
      finalUrl: page.url(),
      pageErrors,
      title: document.title
    };

    if (response.status() !== 200 || !/^text\/html\b/i.test(headers['content-type'] || '')) {
      return { ...common, contractPassed: false, reason: 'Expected HTTP 200 with an HTML content type.' };
    }

    if (EXPECTED_MODE === 'docs') {
      const hasDocsContract =
        /OMNI/i.test(document.title) &&
        /Production DSP Implementation Contract/i.test(document.text) &&
        /typed signal graph/i.test(document.text);
      const hasNoStudioIdentity =
        !/OmniMaster AI|OMNIMASTER/i.test(document.title + '\n' + document.text);

      return {
        ...common,
        contractPassed: hasDocsContract && hasNoStudioIdentity && pageErrors.length === 0,
        identity: 'docs',
        hasDocsContract,
        hasNoStudioIdentity,
        reason: hasDocsContract && hasNoStudioIdentity
          ? (pageErrors.length ? 'Uncaught browser errors were observed.' : undefined)
          : 'Expected the documentation landing page and no Studio identity markers.'
      };
    }

    const hasStudioContract =
      /OmniMaster AI/i.test(document.title) &&
      /OMNIMASTER\s*AI/i.test(document.text) &&
      document.studioHeading &&
      document.audioFileInputCount === 1 &&
      document.masterExportCount === 1 &&
      document.engineReady;

    return {
      ...common,
      contractPassed: hasStudioContract && pageErrors.length === 0,
      identity: 'studio',
      studioHeading: document.studioHeading,
      audioFileInputCount: document.audioFileInputCount,
      masterExportCount: document.masterExportCount,
      engineReady: document.engineReady,
      reason: hasStudioContract
        ? (pageErrors.length ? 'Uncaught browser errors were observed.' : undefined)
        : 'Expected Studio title/heading, one import input, one mastering export control, and a booted engine.'
    };
  } catch (error) {
    return {
      attempt,
      navigated: false,
      error: error instanceof Error ? error.message : String(error),
      pageErrors
    };
  } finally {
    await page.close();
  }
}

test('published OMNI Pages site matches the explicitly selected deployment mode', async () => {
  const browser = await chromium.launch({ headless: true });
  let lastResult;

  try {
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      lastResult = await inspectPublishedPage(browser, attempt);
      console.log(JSON.stringify({ mode: EXPECTED_MODE, ...lastResult }));

      if (lastResult.contractPassed) {
        assert.deepEqual(
          lastResult.pageErrors,
          [],
          'the published page must boot without uncaught browser JavaScript errors'
        );
        console.log(
          `PASS: ${EXPECTED_MODE} identity is live at ${lastResult.finalUrl} (HTTP 200).`
        );
        return;
      }

      if (attempt < MAX_ATTEMPTS) {
        await delay(RETRY_DELAY_MS);
      }
    }

    assert.fail(
      `Published Pages site did not satisfy the "${EXPECTED_MODE}" contract after ${MAX_ATTEMPTS} attempts. Last result: ${JSON.stringify(lastResult)}`
    );
  } finally {
    await browser.close();
  }
});
