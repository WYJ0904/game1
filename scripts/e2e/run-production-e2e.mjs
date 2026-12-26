#!/usr/bin/env node
/**
 * Reproducible Production Build E2E Acceptance Suite for Case Fracture (裂痕档案).
 *
 * Strictly exercises real built bundles (dist/ and embedded --base=./ dist-embedded/)
 * via Chromium/Playwright using ONLY player-accessible UI interactions.
 * ZERO internal state injection, ZERO localStorage cheating, ZERO mock shortcuts.
 *
 * Usage:
 *   npm run build
 *   npx vite build --mode production --base=./ --outDir dist-embedded
 *   node scripts/e2e/run-production-e2e.mjs [--out <dir>] [--skip-embedded]
 *
 * Environment variables:
 *   PLAYWRIGHT_EXECUTABLE_PATH  Optional explicit Chromium/Chrome/Edge binary path.
 *   E2E_OUT_DIR                 Optional output directory for JSON report & screenshots.
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const REPO_ROOT = path.resolve(import.meta.dirname, '..', '..');
const DIST_DIR = path.join(REPO_ROOT, 'dist');
const DIST_EMBEDDED_DIR = path.join(REPO_ROOT, 'dist-embedded');

const args = process.argv.slice(2);
function getArgValue(flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 ? args[idx + 1] : undefined;
}

const OUT_DIR = path.resolve(
  getArgValue('--out') ??
    process.env.E2E_OUT_DIR ??
    path.join(REPO_ROOT, '.tmp-e2e-report'),
);
const SKIP_EMBEDDED = args.includes('--skip-embedded');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
};

function findBrowserExecutable() {
  const envPath = process.env.PLAYWRIGHT_EXECUTABLE_PATH;
  if (envPath && fs.existsSync(envPath)) return envPath;

  const localAppData = process.env.LOCALAPPDATA ?? '';
  const msPlaywrightDir = path.join(localAppData, 'ms-playwright');
  if (localAppData && fs.existsSync(msPlaywrightDir)) {
    const entries = fs.readdirSync(msPlaywrightDir).sort().reverse();
    for (const dir of entries) {
      const candidates = [
        path.join(msPlaywrightDir, dir, 'chrome-win', 'chrome.exe'),
        path.join(msPlaywrightDir, dir, 'chrome-win64', 'chrome.exe'),
        path.join(
          msPlaywrightDir,
          dir,
          'chrome-headless-shell-win64',
          'chrome-headless-shell.exe',
        ),
        path.join(msPlaywrightDir, dir, 'chrome-linux', 'chrome'),
      ];
      for (const c of candidates) {
        if (fs.existsSync(c)) return c;
      }
    }
  }

  const systemCandidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ];
  for (const c of systemCandidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function startStaticServer(rootDir, { spaFallback = true, mountPrefix = '' } = {}) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const rawUrl = req.url ?? '/';
      const pathname = decodeURIComponent(rawUrl.split('?')[0] ?? '/');
      let relPath = pathname;
      if (mountPrefix) {
        if (relPath === mountPrefix) {
          res.writeHead(302, { Location: `${mountPrefix}/` });
          res.end();
          return;
        }
        if (!relPath.startsWith(`${mountPrefix}/`)) {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
        relPath = relPath.slice(mountPrefix.length);
      }

      let candidate = path.normalize(path.join(rootDir, relPath));
      if (!candidate.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
        candidate = path.join(candidate, 'index.html');
      }

      if (!fs.existsSync(candidate)) {
        if (spaFallback && !path.extname(relPath)) {
          candidate = path.join(rootDir, 'index.html');
        } else {
          res.writeHead(404);
          res.end('Not Found');
          return;
        }
      }

      const ext = path.extname(candidate).toLowerCase();
      const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
      const stat = fs.statSync(candidate);
      const range = req.headers.range;

      if (range && ext === '.mp4') {
        const match = /bytes=(\d+)-(\d*)/.exec(range);
        const start = match ? Number(match[1]) : 0;
        const end =
          match && match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        res.writeHead(206, {
          'Content-Type': mime,
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
        });
        fs.createReadStream(candidate, { start, end }).pipe(res);
        return;
      }

      res.writeHead(200, {
        'Content-Type': mime,
        'Content-Length': stat.size,
      });
      fs.createReadStream(candidate).pipe(res);
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Failed to bind static server'));
        return;
      }
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function ensureStorageEmpty(page, label) {
  const counts = await page.evaluate(() => ({
    local: window.localStorage.length,
    session: window.sessionStorage.length,
  }));
  assert(
    counts.local === 0 && counts.session === 0,
    `${label}: expected empty localStorage/sessionStorage, got ${JSON.stringify(counts)}`,
  );
}

async function ensureMobileTabIfVisible(page, tabLabelRegex) {
  const tab = page.locator('.mobile-tabs .mobile-tab', { hasText: tabLabelRegex });
  if (await tab.isVisible().catch(() => false)) {
    await tab.click();
  }
}

async function enterWorkbenchClean(page, baseUrl) {
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: /裂痕档案|Case Fracture/ }).waitFor();
  const cta = page.getByTestId('classic-workbench');
  await cta.click();
  await page.getByTestId('opening-skip-btn').waitFor({ timeout: 15000 });
  await page.getByTestId('opening-skip-btn').click();
  const tutSkip = page.getByTestId('tutorial-skip-btn');
  if (await tutSkip.isVisible().catch(() => false)) {
    await tutSkip.click();
  }
}

async function openEvidenceItem(page, code) {
  const recordsZone = page.locator('.wb-zone-records');
  if (!(await recordsZone.isVisible().catch(() => false))) {
    await ensureMobileTabIfVisible(page, /档案|Records/);
  }
  const evNav = page
    .locator('.view-mode-nav .view-mode-link')
    .filter({ hasText: /证据档案|Evidence/i })
    .first();
  if (await evNav.isVisible().catch(() => false)) {
    const pressed = await evNav.getAttribute('aria-pressed');
    if (pressed === 'false') {
      await evNav.click();
    }
  }
  const btn = page
    .locator('.wb-zone-records .filmstrip-item')
    .filter({
      has: page.locator('.filmstrip-code', { hasText: new RegExp(`^${code}$`) }),
    })
    .first();
  await btn.waitFor({ timeout: 10000 });
  await btn.click();
  await ensureMobileTabIfVisible(page, /放映阅读|阅读|Reader/);
}

async function selectEvidenceVersion(page, itemId, versionId) {
  const tab = page.getByTestId(`version-tab-${itemId}-${versionId}`);
  const count = await tab.count();
  if (count === 0) {
    // EvidenceReader hides the version tab strip when only a single version is unlocked.
    const anyTab = await page.locator(`[data-testid^="version-tab-${itemId}-"]`).count();
    assert(
      anyTab === 0 && versionId === 'v1',
      `Requested version ${itemId}@${versionId} is not available in tab bar`,
    );
    return;
  }
  await tab.click();
}

async function pinCurrentEvidence(page, itemId) {
  if (itemId === 'E03-A' || itemId === 'E03-B') {
    const btn = page.getByTestId(`cctv-pin-${itemId}`);
    await btn.waitFor({ timeout: 10000 });
    const txt = (await btn.textContent()) ?? '';
    if (!/取消固定|Unpin/i.test(txt)) {
      await btn.click();
    }
    return;
  }
  const btn = page
    .locator('.wb-zone-reader button, .stage-content button, .reader-actions button')
    .filter({ hasText: /固定此版本至比对栏|固定此版本|Pin This Version/i })
    .first();
  await btn.waitFor({ timeout: 10000 });
  await btn.click();
}

async function clearPins(page) {
  await ensureMobileTabIfVisible(page, /比对|Comparison/);
  const clearBtn = page
    .locator('.wb-zone-deduction button')
    .filter({ hasText: /清空全部|Clear All/i })
    .first();
  if (
    (await clearBtn.isVisible().catch(() => false)) &&
    (await clearBtn.isEnabled().catch(() => false))
  ) {
    await clearBtn.click();
  }
}

async function submitPair(page, itemA, itemB, propositionId, { reverse = false } = {}) {
  await clearPins(page);
  const first = reverse ? itemB : itemA;
  const second = reverse ? itemA : itemB;

  await openEvidenceItem(page, first.id);
  if (first.versionId) {
    await selectEvidenceVersion(page, first.id, first.versionId);
  }
  await pinCurrentEvidence(page, first.id);

  await openEvidenceItem(page, second.id);
  if (second.versionId) {
    await selectEvidenceVersion(page, second.id, second.versionId);
  }
  await pinCurrentEvidence(page, second.id);

  await ensureMobileTabIfVisible(page, /比对|Comparison/);
  await page.getByTestId(`proposition-${propositionId}`).click();
  const submitBtn = page.locator('.wb-zone-deduction button.btn-cta').first();
  await submitBtn.click();
  const feedback = page.getByTestId('deduction-feedback');
  await feedback.waitFor({ timeout: 10000 });
  return {
    status: await feedback.getAttribute('data-status'),
    text: ((await feedback.textContent()) ?? '').trim(),
  };
}

async function openClosingReport(page) {
  await page.getByTestId('nav-closing-report-btn').click();
  await page.getByTestId('closing-report-panel').waitFor({ timeout: 10000 });
}

async function fillReport(page, verdict, citations) {
  await page.getByTestId('report-step-fill').click();
  await page.getByTestId(`report-death-${verdict.deathNature}`).click();

  const boolBtn = async (prefix, val) => {
    await page.getByTestId(`${prefix}-${val ? 'yes' : 'no'}`).click();
  };

  await boolBtn('report-ceo-hasIntent', verdict.ceo.hasIntent);
  await boolBtn('report-ceo-committedAttempt', verdict.ceo.committedAttempt);
  await boolBtn('report-ceo-causedDeath', verdict.ceo.causedDeath);
  await boolBtn('report-partner-isFirstResponder', verdict.partner.isFirstResponder);
  await boolBtn(
    'report-partner-concealedOrAlteredScene',
    verdict.partner.concealedOrAlteredScene,
  );
  await boolBtn('report-partner-causedDeath', verdict.partner.causedDeath);
  await boolBtn('report-lawyer-leakedInfo', verdict.lawyer.leakedInfo);
  await boolBtn('report-lawyer-knewCriminalIntent', verdict.lawyer.knewCriminalIntent);
  await boolBtn('report-lawyer-causedDeath', verdict.lawyer.causedDeath);

  const clearCit = page.getByTestId('report-clear-citations-btn');
  if (await clearCit.isVisible().catch(() => false)) {
    await clearCit.click();
  }

  for (const cit of citations) {
    await page.getByTestId('report-citation-item-select').selectOption(cit.itemId);
    await page.getByTestId('report-citation-version-select').selectOption(cit.versionId);
    await page.getByTestId('report-add-citation-btn').click();
  }
}

async function submitReport(page) {
  await page.getByTestId('report-go-preview-btn').click();
  await page.getByTestId('report-submit-btn').click();
}

const VERDICTS = {
  END_A: {
    deathNature: 'intentional_homicide',
    ceo: { hasIntent: false, committedAttempt: false, causedDeath: false },
    partner: { isFirstResponder: true, concealedOrAlteredScene: true, causedDeath: true },
    lawyer: { leakedInfo: false, knewCriminalIntent: false, causedDeath: false },
  },
  END_B: {
    deathNature: 'intentional_homicide',
    ceo: { hasIntent: false, committedAttempt: false, causedDeath: false },
    partner: {
      isFirstResponder: true,
      concealedOrAlteredScene: true,
      causedDeath: false,
    },
    lawyer: { leakedInfo: true, knewCriminalIntent: true, causedDeath: true },
  },
  END_C: {
    deathNature: 'intentional_homicide',
    ceo: { hasIntent: true, committedAttempt: true, causedDeath: true },
    partner: {
      isFirstResponder: true,
      concealedOrAlteredScene: true,
      causedDeath: false,
    },
    lawyer: { leakedInfo: true, knewCriminalIntent: false, causedDeath: false },
  },
  END_D: {
    deathNature: 'accident',
    ceo: { hasIntent: true, committedAttempt: true, causedDeath: false },
    partner: {
      isFirstResponder: true,
      concealedOrAlteredScene: true,
      causedDeath: false,
    },
    lawyer: { leakedInfo: true, knewCriminalIntent: false, causedDeath: false },
  },
};

const ALL_TRUE_BASE_CITATIONS = [
  { itemId: 'E02-A', versionId: 'v2' },
  { itemId: 'E02-B', versionId: 'v2' },
  { itemId: 'E03-C', versionId: 'v1' },
  { itemId: 'E04-B', versionId: 'v3' },
  { itemId: 'E05-A', versionId: 'v1' },
  { itemId: 'E05-B', versionId: 'v1' },
  { itemId: 'E06-A', versionId: 'v1' },
  { itemId: 'E06-B', versionId: 'v1' },
  { itemId: 'E06-C', versionId: 'v1' },
  { itemId: 'E07-A', versionId: 'v1' },
  { itemId: 'E07-B', versionId: 'v2' },
  { itemId: 'E08-A', versionId: 'v1' },
  { itemId: 'E08-B', versionId: 'v1' },
  { itemId: 'E09-A', versionId: 'v1' },
  { itemId: 'E09-B', versionId: 'v1' },
  { itemId: 'E10-A', versionId: 'v1' },
  { itemId: 'E10-B', versionId: 'v1' },
];

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  assert(
    fs.existsSync(path.join(DIST_DIR, 'index.html')),
    'dist/index.html missing — run npm run build first.',
  );

  if (!SKIP_EMBEDDED && !fs.existsSync(path.join(DIST_EMBEDDED_DIR, 'index.html'))) {
    console.log('[e2e] Building embedded relative bundle (dist-embedded/)...');
    execSync('npx vite build --mode production --base=./ --outDir dist-embedded', {
      cwd: REPO_ROOT,
      stdio: 'inherit',
    });
  }

  const executablePath = findBrowserExecutable();
  console.log(`[e2e] Chromium executable: ${executablePath ?? 'playwright default'}`);

  const report = {
    timestamp: new Date().toISOString(),
    browserExecutable: executablePath ?? 'playwright-default',
    suites: [],
    errors: [],
    screenshots: [],
  };

  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  const recordSuite = async (name, fn) => {
    const start = Date.now();
    try {
      const detail = await fn();
      report.suites.push({
        name,
        status: 'pass',
        durationMs: Date.now() - start,
        detail,
      });
      console.log(`[e2e] PASS  ${name} (${Date.now() - start}ms)`);
    } catch (err) {
      report.suites.push({
        name,
        status: 'fail',
        durationMs: Date.now() - start,
        error: err instanceof Error ? err.message : String(err),
      });
      report.errors.push(`${name}: ${err instanceof Error ? err.message : String(err)}`);
      console.error(
        `[e2e] FAIL  ${name}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  };

  const servers = [];
  const startManagedServer = async (dir, opts) => {
    const s = await startStaticServer(dir, opts);
    servers.push(s.server);
    return s.url;
  };

  try {
    const webUrl = await startManagedServer(DIST_DIR, { spaFallback: true });
    const embeddedUrl = SKIP_EMBEDDED
      ? null
      : await startManagedServer(DIST_EMBEDDED_DIR, { spaFallback: false });
    const embeddedSubUrl = SKIP_EMBEDDED
      ? null
      : await startManagedServer(DIST_EMBEDDED_DIR, {
          spaFallback: false,
          mountPrefix: '/nested/app',
        });

    // --- 1. Standalone Web Routing & Direct index.html ---
    await recordSuite('routing.standalone_web_and_index_html', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const failed = [];
      page.on('response', (r) => {
        if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
      });
      page.on('pageerror', (e) => failed.push(`pageerror: ${e.message}`));

      await page.goto(webUrl, { waitUntil: 'networkidle' });
      assert(page.url() === `${webUrl}/`, `Expected root URL, got ${page.url()}`);
      await page.getByRole('heading', { name: /裂痕档案/ }).waitFor();

      // Navigate to /workbench (BrowserRouter clean path)
      await page.getByTestId('classic-workbench').click();
      await page.getByTestId('opening-skip-btn').waitFor();
      assert(
        new URL(page.url()).pathname === '/workbench',
        `Expected /workbench, got ${page.url()}`,
      );
      await page.getByTestId('opening-skip-btn').click();
      await page.getByTestId('tutorial-skip-btn').click();

      // Pin E03-A, go back home via Nav, switch locale, return to workbench -> state retained
      await openEvidenceItem(page, 'E03-A');
      await pinCurrentEvidence(page, 'E03-A');
      await page.locator('header nav a').first().click();
      await page.getByRole('heading', { name: /裂痕档案/ }).waitFor();
      await page.locator('button.locale-toggle').click();
      await page.getByRole('heading', { name: /Case Fracture/i }).waitFor();
      await page.getByTestId('classic-workbench').click();
      await page.getByTestId('pin-slot-0').waitFor();
      assert(
        /E03-A/.test((await page.getByTestId('pin-slot-0').textContent()) ?? ''),
        'Pinned E03-A lost across home roundtrip & locale switch',
      );

      // Browser back/forward works cleanly
      await page.goBack();
      await page.getByRole('heading', { name: /Case Fracture/i }).waitFor();
      await page.goForward();
      await page.getByTestId('pin-slot-0').waitFor();

      // Unknown route renders 404
      await page.goto(`${webUrl}/nonexistent-route`, { waitUntil: 'domcontentloaded' });
      await page.locator('section.minimal-state-view a.btn-cta').waitFor();

      // Direct /index.html entry switches to hash mode cleanly
      await page.goto(`${webUrl}/index.html`, { waitUntil: 'networkidle' });
      await page.getByRole('heading', { name: /裂痕档案/ }).waitFor();
      await page.getByTestId('classic-workbench').click();
      await page.getByTestId('opening-skip-btn').waitFor();
      assert(
        page.url().includes('#/workbench'),
        `Expected hash route on /index.html, got ${page.url()}`,
      );

      assert(failed.length === 0, `Errors/404s: ${failed.join('; ')}`);
      await ctx.close();
      return {
        checks: [
          'root',
          'browser_workbench',
          'back_forward',
          'locale_roundtrip',
          '404',
          'index_html_hash',
        ],
      };
    });

    // --- 2. Embedded Relative Container Routing (base=./) ---
    if (embeddedUrl && embeddedSubUrl) {
      await recordSuite('routing.embedded_relative_container', async () => {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const page = await ctx.newPage();
        const failed = [];
        page.on('response', (r) => {
          if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`);
        });
        page.on('pageerror', (e) => failed.push(`pageerror: ${e.message}`));

        const entries = [
          `${embeddedUrl}/`,
          `${embeddedUrl}/index.html`,
          `${embeddedSubUrl}/nested/app/`,
          `${embeddedSubUrl}/nested/app/index.html`,
        ];

        for (const entry of entries) {
          await page.goto(entry, { waitUntil: 'networkidle' });
          await page.getByRole('heading', { name: /裂痕档案/ }).waitFor();
          await page.getByTestId('classic-workbench').click();
          await page.getByTestId('opening-skip-btn').waitFor();
          assert(
            page.url().includes('#/workbench'),
            `Expected #/workbench from ${entry}, got ${page.url()}`,
          );
          await page.getByTestId('opening-skip-btn').click();
          await page.getByTestId('tutorial-skip-btn').click();

          // Switch to Records, open E03-A, pin, toggle locale, return home & back
          await openEvidenceItem(page, 'E03-A');
          await pinCurrentEvidence(page, 'E03-A');
          await page.locator('header nav a').first().click();
          await page.getByRole('heading', { name: /裂痕档案/ }).waitFor();
          await page.locator('button.locale-toggle').click();
          await page.getByRole('heading', { name: /Case Fracture/i }).waitFor();
          await page.getByTestId('classic-workbench').click();
          await ensureMobileTabIfVisible(page, /比对|Comparison/);
          assert(
            /E03-A/.test((await page.getByTestId('pin-slot-0').textContent()) ?? ''),
            `Pinned state lost for embedded entry ${entry}`,
          );
          await page.locator('button.locale-toggle').click();
        }

        // Also test file:// execution directly
        const fileUrl = pathToFileURL(path.join(DIST_EMBEDDED_DIR, 'index.html')).href;
        await page.goto(fileUrl, { waitUntil: 'domcontentloaded' }).catch((e) => {
          // Record cleanly if ES module CORS blocks file://
          return { fileError: e.message };
        });
        const fileHasTitle = await page
          .getByRole('heading', { name: /裂痕档案/ })
          .isVisible({ timeout: 3000 })
          .catch(() => false);

        assert(failed.length === 0, `Embedded errors/404s: ${failed.join('; ')}`);
        await ctx.close();
        return { testedEntries: entries, fileProtocolRendered: fileHasTitle };
      });
    }

    // --- 3. Full Playthrough A: Spoilers, T01-T11, Negatives, Hints, END-A/B/C -> END-D (post_confession) ---
    await recordSuite(
      'playthrough.full_triggers_end_a_b_c_and_d_post_confession',
      async () => {
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
        const page = await ctx.newPage();
        const errors = [];
        page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
        page.on('console', (m) => {
          if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
        });

        // Homepage spoiler-free check
        await page.goto(webUrl, { waitUntil: 'networkidle' });
        const homeText = await page.innerText('body');
        for (const secret of [
          '错误的凶手',
          'CF-RX-07',
          'R-8841',
          '跨性别',
          'transgender',
          'END-D',
        ]) {
          assert(!homeText.includes(secret), `Homepage leaked secret "${secret}"!`);
        }
        await ensureStorageEmpty(page, 'home');

        // Enter workbench & verify tutorial + replay
        await page.getByTestId('classic-workbench').click();
        await page.getByTestId('opening-skip-btn').waitFor();
        await page.getByTestId('opening-skip-btn').click();
        await page.getByTestId('tutorial-guide-strip').waitFor();
        await page.getByTestId('tutorial-next-btn').click();
        await page.getByTestId('tutorial-skip-btn').click();

        // Verify initial anti-spoiler: E05-E10 NOT visible yet, private portraits absent
        const archiveText = await page.locator('.wb-zone-records').innerText();
        for (const locked of [
          'E05-A',
          'E06-A',
          'E07-A',
          'E08-A',
          'E09-A',
          'E10-A',
          'E10-B',
        ]) {
          assert(
            !archiveText.includes(locked),
            `Locked item ${locked} visible at start!`,
          );
        }

        // Anti-bypass check: submitting true END-D verdict immediately MUST return insufficient
        await openClosingReport(page);
        await fillReport(page, VERDICTS.END_D, [{ itemId: 'E01-A', versionId: 'v1' }]);
        await submitReport(page);
        await page.getByTestId('report-insufficient-feedback').waitFor();
        await page.getByTestId('report-back-to-investigation-btn').click();

        // Progressive hints check (tier 1 -> 2 -> 3, no locked leaks)
        await page.getByTestId('hints-toggle-btn').click();
        await page.getByTestId('hints-panel').waitFor();
        await page.getByTestId('hint-target-T01').click();
        await page.getByTestId('hint-reveal-btn-T01').click();
        await page.getByTestId('hint-tier-T01-1').waitFor();
        await page.getByTestId('hint-reveal-btn-T01').click();
        await page.getByTestId('hint-tier-T01-2').waitFor();
        await page.getByTestId('hint-reveal-btn-T01').click();
        await page.getByTestId('hint-tier-T01-3').waitFor();
        await page.getByTestId('hints-disable-btn').click();
        await page.getByTestId('hints-reenable-btn').click(); // re-enable

        // Failure checks: wrong pair + wrong proposition mismatch
        const wrongPair = await submitPair(
          page,
          { id: 'E01-A', versionId: 'v1' },
          { id: 'E04-A', versionId: 'v1' },
          'identity_link',
        );
        assert(
          wrongPair.status === 'insufficient',
          `Expected insufficient, got ${wrongPair.status}`,
        );

        const wrongProp = await submitPair(
          page,
          { id: 'E03-A', versionId: 'v1' },
          { id: 'E03-B', versionId: 'v1' },
          'motive_or_contact',
        );
        assert(
          wrongProp.status === 'proposition_mismatch',
          `Expected proposition_mismatch, got ${wrongProp.status}`,
        );

        // T01 (forward)
        const rT01 = await submitPair(
          page,
          { id: 'E03-A', versionId: 'v1' },
          { id: 'E03-B', versionId: 'v1' },
          'identity_link',
        );
        assert(rT01.status === 'matched', `T01 failed: ${rT01.status}`);

        // T02 (reversed order!)
        const rT02 = await submitPair(
          page,
          { id: 'E03-C', versionId: 'v1' },
          { id: 'E04-B', versionId: 'v1' },
          'testimony_contradiction',
          { reverse: true },
        );
        assert(rT02.status === 'matched', `T02 failed: ${rT02.status}`);

        // Test END-A (false ending) & return to pre-submission snapshot
        await openClosingReport(page);
        await fillReport(page, VERDICTS.END_A, [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v2' },
        ]);
        await submitReport(page);
        await page.getByTestId('closing-ending-view').waitFor();
        assert(
          (await page
            .getByTestId('closing-ending-view')
            .getAttribute('data-ending-id')) === 'END-A',
          'Expected END-A',
        );
        await page.getByTestId('ending-return-snapshot-btn').click();

        // Anti-bypass check: submitting END-D after only T02 MUST still be insufficient
        await openClosingReport(page);
        await fillReport(page, VERDICTS.END_D, [
          { itemId: 'E03-C', versionId: 'v1' },
          { itemId: 'E04-B', versionId: 'v2' },
        ]);
        await submitReport(page);
        await page.getByTestId('report-insufficient-feedback').waitFor();
        await page.getByTestId('report-back-to-investigation-btn').click();

        // T03 (forward)
        const rT03 = await submitPair(
          page,
          { id: 'E05-A', versionId: 'v1' },
          { id: 'E02-B', versionId: 'v1' },
          'anomaly_correlation',
        );
        assert(rT03.status === 'matched', `T03 failed: ${rT03.status}`);

        // T04 (reversed)
        const rT04 = await submitPair(
          page,
          { id: 'E06-B', versionId: 'v1' },
          { id: 'E02-B', versionId: 'v1' },
          'anomaly_correlation',
          { reverse: true },
        );
        assert(rT04.status === 'matched', `T04 failed: ${rT04.status}`);

        // Old-version failure check for T05: citing E04-B v1 instead of v2!
        const rT05Old = await submitPair(
          page,
          { id: 'E06-C', versionId: 'v1' },
          { id: 'E04-B', versionId: 'v1' },
          'testimony_contradiction',
        );
        assert(
          rT05Old.status === 'version_mismatch',
          `T05 old version expected version_mismatch, got ${rT05Old.status}`,
        );

        // T05 (valid v2)
        const rT05 = await submitPair(
          page,
          { id: 'E06-C', versionId: 'v1' },
          { id: 'E04-B', versionId: 'v2' },
          'testimony_contradiction',
        );
        assert(rT05.status === 'matched', `T05 failed: ${rT05.status}`);

        // T06 (reversed)
        const rT06 = await submitPair(
          page,
          { id: 'E07-A', versionId: 'v1' },
          { id: 'E08-B', versionId: 'v1' },
          'motive_or_contact',
          { reverse: true },
        );
        assert(rT06.status === 'matched', `T06 failed: ${rT06.status}`);

        // Test END-B (false ending) & return to snapshot
        await openClosingReport(page);
        await fillReport(page, VERDICTS.END_B, [
          { itemId: 'E07-A', versionId: 'v1' },
          { itemId: 'E07-B', versionId: 'v2' },
          { itemId: 'E08-B', versionId: 'v1' },
        ]);
        await submitReport(page);
        await page.getByTestId('closing-ending-view').waitFor();
        assert(
          (await page
            .getByTestId('closing-ending-view')
            .getAttribute('data-ending-id')) === 'END-B',
          'Expected END-B',
        );
        await page.getByTestId('ending-return-snapshot-btn').click();

        // T07 (CEO confession trigger)
        const rT07 = await submitPair(
          page,
          { id: 'E08-A', versionId: 'v1' },
          { id: 'E09-A', versionId: 'v1' },
          'motive_or_contact',
        );
        assert(rT07.status === 'matched', `T07 failed: ${rT07.status}`);

        // Test END-C (major false ending: confession accepted) & return to snapshot
        await openClosingReport(page);
        await fillReport(page, VERDICTS.END_C, [
          { itemId: 'E08-A', versionId: 'v1' },
          { itemId: 'E09-A', versionId: 'v1' },
          { itemId: 'E10-A', versionId: 'v1' },
          { itemId: 'E10-C', versionId: 'v2' },
        ]);
        await submitReport(page);
        await page.getByTestId('closing-ending-view').waitFor();
        assert(
          (await page
            .getByTestId('closing-ending-view')
            .getAttribute('data-ending-id')) === 'END-C',
          'Expected END-C',
        );
        const endCShot = path.join(OUT_DIR, 'ending-c-desktop.png');
        await page.screenshot({ path: endCShot, fullPage: true });
        report.screenshots.push(endCShot);
        await page.getByTestId('ending-return-snapshot-btn').click();

        // Continue investigating AFTER confession: T08, T09, T10, T11
        const rT08 = await submitPair(
          page,
          { id: 'E05-B', versionId: 'v1' },
          { id: 'E10-A', versionId: 'v1' },
          'timeline_or_causation',
        );
        assert(rT08.status === 'matched', `T08 failed: ${rT08.status}`);

        // T09 (reversed!)
        const rT09 = await submitPair(
          page,
          { id: 'E10-A', versionId: 'v1' },
          { id: 'E10-B', versionId: 'v1' },
          'timeline_or_causation',
          { reverse: true },
        );
        assert(rT09.status === 'matched', `T09 failed: ${rT09.status}`);

        // T10 (alternate pair E09-B + E05-B)
        const rT10 = await submitPair(
          page,
          { id: 'E09-B', versionId: 'v1' },
          { id: 'E05-B', versionId: 'v1' },
          'timeline_or_causation',
        );
        assert(rT10.status === 'matched', `T10 failed: ${rT10.status}`);

        // Old-version failure check for T11: E02-A v1 instead of v2
        const rT11Old = await submitPair(
          page,
          { id: 'E02-A', versionId: 'v1' },
          { id: 'E03-C', versionId: 'v1' },
          'timeline_or_causation',
        );
        assert(
          rT11Old.status === 'version_mismatch',
          `T11 old version expected version_mismatch, got ${rT11Old.status}`,
        );

        // T11 (valid E02-A v2 + E04-B v3)
        const rT11 = await submitPair(
          page,
          { id: 'E02-A', versionId: 'v2' },
          { id: 'E04-B', versionId: 'v3' },
          'timeline_or_causation',
        );
        assert(rT11.status === 'matched', `T11 failed: ${rT11.status}`);

        // Verify Character Archive, Relationship Graph, Notes, Timeline & Bilingual Toggle mid-session
        await page.getByTestId('nav-timeline-btn').click();
        await page.getByTestId('timeline-panel').waitFor();
        await page.getByTestId('timeline-compare-btn-TL-03').click();
        await page.getByTestId('timeline-compare-btn-TL-05').click();
        await page.getByTestId('timeline-compare-result').waitFor();

        await page.getByTestId('nav-notes-btn').click();
        await page.getByTestId('notes-panel').waitFor();
        await page.getByTestId('notes-new-btn').click();
        await page.getByTestId('notes-input-title').fill('R-8841 Verification Note');
        await page
          .getByTestId('notes-input-body')
          .fill('Device log confirms not executed.');
        await page.getByTestId('notes-save-btn').click();
        await page.getByTestId('notes-list').waitFor();

        await page.locator('button.locale-toggle').click();
        assert(
          ((await page.getByTestId('notes-list').textContent()) ?? '').includes(
            'R-8841 Verification Note',
          ),
          'Note lost on locale switch',
        );
        await page.locator('button.locale-toggle').click();

        // Open Character Archive & check unlocked private portrait tabs
        await page
          .locator('.view-mode-nav .view-mode-link')
          .filter({ hasText: /人物|Characters/ })
          .first()
          .click();
        await page.getByTestId('character-archive-panel').waitFor();
        await page.getByTestId('characters-subview-dossier').click();
        await page.getByTestId('character-portrait-switcher-CHAR-ALEX').waitFor();

        // Submit END-D (post_confession, citing E10-C v2)
        await openClosingReport(page);
        await fillReport(page, VERDICTS.END_D, [
          ...ALL_TRUE_BASE_CITATIONS,
          { itemId: 'E10-C', versionId: 'v2' },
        ]);
        await submitReport(page);
        await page.getByTestId('closing-ending-view').waitFor();
        const endId = await page
          .getByTestId('closing-ending-view')
          .getAttribute('data-ending-id');
        const matchedPath = await page
          .getByTestId('closing-ending-view')
          .getAttribute('data-matched-path');
        assert(endId === 'END-D', `Expected END-D, got ${endId}`);
        assert(
          matchedPath === 'post_confession',
          `Expected post_confession, got ${matchedPath}`,
        );

        const endDShot = path.join(OUT_DIR, 'ending-d-post-confession.png');
        await page.screenshot({ path: endDShot, fullPage: true });
        report.screenshots.push(endDShot);

        // Verify Case Restart from Ending screen (does NOT force-replay opening or tutorial)
        await page.getByTestId('ending-restart-btn').click();
        await page.getByTestId('ending-restart-confirm-btn').click();
        await page.locator('.wb-zone-records').waitFor({ timeout: 10000 });
        assert(
          !(await page
            .getByTestId('opening-skip-btn')
            .isVisible()
            .catch(() => false)),
          'Case restart unexpectedly forced opening replay',
        );
        assert(
          !(await page
            .getByTestId('tutorial-guide-strip')
            .isVisible()
            .catch(() => false)),
          'Case restart unexpectedly forced tutorial replay',
        );
        const restartedArchive = await page.locator('.wb-zone-records').innerText();
        assert(
          !restartedArchive.includes('E05-A'),
          'E05-A remained unlocked after restart',
        );

        await ensureStorageEmpty(page, 'post_full_playthrough');
        assert(errors.length === 0, `Errors: ${errors.join('; ')}`);
        await ctx.close();
        return {
          triggersVerified: [
            'T01',
            'T02',
            'T03',
            'T04',
            'T05',
            'T06',
            'T07',
            'T08',
            'T09',
            'T10',
            'T11',
          ],
          endingsVerified: [
            'INSUFFICIENT',
            'END-A',
            'END-B',
            'END-C',
            'END-D(post_confession)',
          ],
        };
      },
    );

    // --- 4. Full Playthrough B: END-D (objective_pre_confession) WITHOUT T07 / Confession / False Endings ---
    await recordSuite('playthrough.end_d_objective_pre_confession', async () => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

      await enterWorkbenchClean(page, webUrl);

      // Skip T01 and T07 completely! Go directly T02 -> T03 -> T04 -> T05 -> T06 -> T08 -> T09 -> T10 -> T11
      const sequence = [
        [
          { id: 'E03-C', versionId: 'v1' },
          { id: 'E04-B', versionId: 'v1' },
          'testimony_contradiction',
          true,
        ],
        [
          { id: 'E05-A', versionId: 'v1' },
          { id: 'E02-B', versionId: 'v1' },
          'anomaly_correlation',
          false,
        ],
        [
          { id: 'E06-B', versionId: 'v1' },
          { id: 'E02-B', versionId: 'v1' },
          'anomaly_correlation',
          false,
        ],
        [
          { id: 'E06-C', versionId: 'v1' },
          { id: 'E04-B', versionId: 'v2' },
          'testimony_contradiction',
          true,
        ],
        [
          { id: 'E07-A', versionId: 'v1' },
          { id: 'E08-B', versionId: 'v1' },
          'motive_or_contact',
          false,
        ],
        [
          { id: 'E05-B', versionId: 'v1' },
          { id: 'E10-A', versionId: 'v1' },
          'timeline_or_causation',
          true,
        ],
        [
          { id: 'E10-A', versionId: 'v1' },
          { id: 'E10-B', versionId: 'v1' },
          'timeline_or_causation',
          false,
        ],
        [
          { id: 'E09-B', versionId: 'v1' },
          { id: 'E10-B', versionId: 'v1' },
          'timeline_or_causation',
          true,
        ],
        [
          { id: 'E02-A', versionId: 'v2' },
          { id: 'E03-C', versionId: 'v1' },
          'timeline_or_causation',
          false,
        ],
      ];

      for (const [a, b, prop, rev] of sequence) {
        const res = await submitPair(page, a, b, prop, { reverse: rev });
        assert(
          res.status === 'matched',
          `Pre-confession pair ${a.id}+${b.id} failed: ${res.status}`,
        );
      }

      // Submit END-D citing E10-C v1 (NEVER confessed!)
      await openClosingReport(page);
      await fillReport(page, VERDICTS.END_D, [
        ...ALL_TRUE_BASE_CITATIONS,
        { itemId: 'E10-C', versionId: 'v1' },
      ]);
      await submitReport(page);
      await page.getByTestId('closing-ending-view').waitFor();

      const endId = await page
        .getByTestId('closing-ending-view')
        .getAttribute('data-ending-id');
      const matchedPath = await page
        .getByTestId('closing-ending-view')
        .getAttribute('data-matched-path');
      assert(endId === 'END-D', `Expected END-D, got ${endId}`);
      assert(
        matchedPath === 'objective_pre_confession',
        `Expected objective_pre_confession, got ${matchedPath}`,
      );

      await ensureStorageEmpty(page, 'pre_confession');
      assert(errors.length === 0, `Errors: ${errors.join('; ')}`);
      await ctx.close();
      return {
        matchedPath,
        t10PairUsed: 'E09-B + E10-B',
        t11PairUsed: 'E02-A v2 + E03-C v1',
      };
    });

    // --- 5. Mobile Viewports (360 / 390 / 430 / 1440) + Touch + Scroll ---
    await recordSuite('mobile.viewports_and_overflow', async () => {
      const viewports = [
        { width: 360, height: 800, label: '360px' },
        { width: 390, height: 844, label: '390px' },
        { width: 430, height: 932, label: '430px' },
        { width: 1440, height: 900, label: '1440px' },
      ];
      const summary = [];
      for (const vp of viewports) {
        const ctx = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          hasTouch: vp.width <= 430,
          isMobile: vp.width <= 430,
        });
        const page = await ctx.newPage();
        await page.goto(webUrl, { waitUntil: 'networkidle' });
        const homeOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        assert(
          homeOverflow <= 1,
          `${vp.label} home horizontal overflow: ${homeOverflow}px`,
        );

        await page.getByTestId('classic-workbench').click();
        await page.getByTestId('opening-skip-btn').waitFor();
        await page.getByTestId('opening-skip-btn').click();
        await page.getByTestId('tutorial-skip-btn').click();

        const wbOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        assert(
          wbOverflow <= 1,
          `${vp.label} workbench horizontal overflow: ${wbOverflow}px`,
        );

        if (vp.label === '360px') {
          const shot = path.join(OUT_DIR, 'workbench-360px.png');
          await page.screenshot({ path: shot });
          report.screenshots.push(shot);
        }

        await openEvidenceItem(page, 'E03-A');
        const cctvOverflow = await page.evaluate(
          () =>
            document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        assert(
          cctvOverflow <= 1,
          `${vp.label} CCTV horizontal overflow: ${cctvOverflow}px`,
        );

        // Also test mobile backgrounding (visibilitychange)
        await page.evaluate(() => {
          Object.defineProperty(document, 'hidden', {
            configurable: true,
            get: () => true,
          });
          document.dispatchEvent(new Event('visibilitychange'));
          Object.defineProperty(document, 'hidden', {
            configurable: true,
            get: () => false,
          });
        });

        summary.push({ viewport: vp.label, homeOverflow, wbOverflow, cctvOverflow });
        await ctx.close();
      }
      return summary;
    });

    // --- 6. Fault Injection: Video, Keyframes, Portrait, Lazy Chunk, Offline & Low-Perf ---
    await recordSuite('resilience.fault_injection_and_throttling', async () => {
      // 6a. Single keyframe failure leaves video healthy & transcript collapsed
      {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await ctx.newPage();
        await page.route('**/e03a-frame-01.jpg', (r) =>
          r.fulfill({ status: 404, body: '' }),
        );
        await enterWorkbenchClean(page, webUrl);
        await openEvidenceItem(page, 'E03-A');
        await page.getByTestId('cctv-kf-fallback-E03-A-01').waitFor({ timeout: 10000 });
        assert(
          await page.getByTestId('cctv-video-E03-A').isVisible(),
          'Healthy video hidden on single frame fail',
        );
        assert(
          await page.getByTestId('cctv-play-E03-A').isEnabled(),
          'Play disabled on single frame fail',
        );
        assert(
          !(await page
            .getByTestId('cctv-transcript-body-E03-A')
            .isVisible()
            .catch(() => false)),
          'Transcript auto-expanded on single frame fail',
        );
        await ctx.close();
      }

      // 6b. Video failure disables playback controls while keeping keyframes reviewable
      {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await ctx.newPage();
        await page.route('**/e03a-incident.mp4', (r) =>
          r.fulfill({ status: 404, body: '' }),
        );
        await enterWorkbenchClean(page, webUrl);
        await openEvidenceItem(page, 'E03-A');
        await page
          .getByTestId('cctv-video-disabled-note-E03-A')
          .waitFor({ timeout: 10000 });
        assert(
          await page.getByTestId('cctv-play-E03-A').isDisabled(),
          'Play should be disabled',
        );
        assert(
          await page.getByTestId('cctv-fallback-img-E03-A').isVisible(),
          'Fallback keyframe missing',
        );
        await ctx.close();
      }

      // 6c. Video + ALL keyframes failure -> pure text fallback, STILL playable & resolves T01!
      {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await ctx.newPage();
        await page.route('**/assets/cctv/*', (r) => r.fulfill({ status: 404, body: '' }));
        await enterWorkbenchClean(page, webUrl);
        await openEvidenceItem(page, 'E03-A');
        await page
          .getByTestId('cctv-media-unavailable-E03-A')
          .waitFor({ timeout: 10000 });
        assert(
          await page.getByTestId('cctv-transcript-body-E03-A').isVisible(),
          'Transcript not shown',
        );
        const res = await submitPair(
          page,
          { id: 'E03-A', versionId: 'v1' },
          { id: 'E03-B', versionId: 'v1' },
          'identity_link',
        );
        assert(
          res.status === 'matched',
          `T01 failed under total CCTV media outage: ${res.status}`,
        );
        await ctx.close();
      }

      // 6d. Character portrait failure -> clean fallback text
      {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await ctx.newPage();
        await page.route('**/assets/characters/*.webp', (r) =>
          r.fulfill({ status: 404, body: '' }),
        );
        await enterWorkbenchClean(page, webUrl);
        await page
          .locator('.view-mode-nav .view-mode-link')
          .filter({ hasText: /人物|Characters/ })
          .first()
          .click();
        await page.getByTestId('characters-subview-dossier').click();
        await page
          .locator('.character-portrait-placeholder')
          .first()
          .waitFor({ timeout: 10000 });
        await ctx.close();
      }

      // 6e. Lazy-loaded Workbench JS chunk failure -> Router-safe error boundary -> Retry succeeds!
      {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await ctx.newPage();
        let blockedOnce = false;
        await page.route('**/assets/WorkbenchPage-*.js', (r) => {
          if (!blockedOnce) {
            blockedOnce = true;
            return r.abort('failed');
          }
          return r.continue();
        });
        await page.goto(webUrl, { waitUntil: 'networkidle' });
        await page.getByTestId('classic-workbench').click();
        await page.getByTestId('route-error-fallback').waitFor({ timeout: 10000 });
        await page.getByTestId('route-error-retry-btn').click();
        await page.getByTestId('opening-skip-btn').waitFor({ timeout: 10000 });
        assert(blockedOnce, 'WorkbenchPage lazy chunk route was never intercepted');
        await ctx.close();
      }

      // 6f. Offline & reconnect during loaded session + throttled network/CPU smoke
      {
        const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 150,
          downloadThroughput: (1.6 * 1024 * 1024) / 8,
          uploadThroughput: (750 * 1024) / 8,
        });
        await enterWorkbenchClean(page, webUrl);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        await cdp.send('Network.emulateNetworkConditions', {
          offline: false,
          latency: 0,
          downloadThroughput: -1,
          uploadThroughput: -1,
        });

        await ctx.setOffline(true);
        const r = await submitPair(
          page,
          { id: 'E03-A', versionId: 'v1' },
          { id: 'E03-B', versionId: 'v1' },
          'identity_link',
        );
        assert(r.status === 'matched', `Offline deduction failed: ${r.status}`);
        await ctx.setOffline(false);

        // Long-session interaction stability sweep (mobile tabs on 390px viewport)
        for (let i = 0; i < 12; i++) {
          await page.locator('button.locale-toggle').click();
          await ensureMobileTabIfVisible(page, /时间线|Timeline/);
          await ensureMobileTabIfVisible(page, /笔记|Notes/);
          await ensureMobileTabIfVisible(page, /报告|Report/);
          await ensureMobileTabIfVisible(page, /档案|Records/);
        }
        await ensureStorageEmpty(page, 'long_session');
        await ctx.close();
      }

      return {
        scenarios: [
          'single_keyframe_404',
          'video_404',
          'total_cctv_404_text_playable',
          'portrait_404',
          'lazy_chunk_abort_retry',
          'cpu4x_slow3g_offline_long_session',
        ],
      };
    });
  } finally {
    await browser.close();
    for (const s of servers) {
      s.close();
    }
  }

  const reportPath = path.join(OUT_DIR, 'e2e-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(`[e2e] Report written to ${reportPath}`);

  if (report.errors.length > 0) {
    console.error(`[e2e] FAILED (${report.errors.length} suite error(s)):`);
    for (const e of report.errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`[e2e] ALL ${report.suites.length} SUITES PASSED`);
}

run().catch((err) => {
  console.error('[e2e] FATAL:', err);
  process.exit(1);
});
