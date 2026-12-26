#!/usr/bin/env node
/**
 * Reproducible dual-orientation Douyin Canvas 2D runtime builder for 《裂痕档案》 / Case Fracture.
 *
 * Usage:
 *   node scripts/build-douyin.mjs                     # portrait -> dist-douyin/
 *   node scripts/build-douyin.mjs --edition portrait  # portrait -> dist-douyin/
 *   node scripts/build-douyin.mjs --edition landscape # landscape -> dist-douyin-landscape/
 *
 * Both editions share 100% of the pure Case 001 data pack, deduction engine,
 * First-Half acts, and Forensics chapter (detail/assets/engine.js).
 */
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const editionIdx = args.indexOf('--edition');
const rawEdition = editionIdx >= 0 ? args[editionIdx + 1] : 'portrait';
if (rawEdition !== 'portrait' && rawEdition !== 'landscape') {
  console.error(`Invalid --edition "${rawEdition}". Expected "portrait" or "landscape".`);
  process.exit(2);
}
const EDITION = rawEdition;
const IS_LANDSCAPE = EDITION === 'landscape';
const OUT_DIR_NAME = IS_LANDSCAPE ? 'dist-douyin-landscape' : 'dist-douyin';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DOUYIN_SRC = path.join(REPO_ROOT, 'douyin');
const VENDOR_DIR = path.join(DOUYIN_SRC, 'vendor');
const ORIGINALS_DIR = path.join(REPO_ROOT, 'assets-originals');
const CCTV_SRC_DIR = path.join(REPO_ROOT, 'public', 'assets', 'cctv');
const OUT_DIR = path.join(REPO_ROOT, OUT_DIR_NAME);

function copyFile(src, dest) {
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required source file: ${src}`);
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

function sha256(filePath) {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
}

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

// 1. Clean output directory
fs.rmSync(OUT_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT_DIR, 'assets'), { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, 'detail', 'assets', 'characters'), { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, 'detail', 'assets', 'cctv'), { recursive: true });
fs.mkdirSync(path.join(OUT_DIR, 'scenes'), { recursive: true });

// 2. Bundle shared pure engine (no React, no DOM, no localStorage)
console.log(
  `[build-douyin:${EDITION}] Bundling shared pure engine into ${OUT_DIR_NAME}/detail/assets/engine.js...`,
);
execSync('npx vite build --config vite.douyin.config.ts', {
  cwd: REPO_ROOT,
  stdio: 'inherit',
  env: { ...process.env, DOUYIN_OUT_DIR: OUT_DIR_NAME },
});

// 3. Copy container entry & scene files
for (const rel of ['main.js', 'scenes/feed.js', 'scenes/detail.js']) {
  copyFile(path.join(DOUYIN_SRC, rel), path.join(OUT_DIR, rel));
}

// Write edition-specific config files
fs.writeFileSync(
  path.join(OUT_DIR, 'edition.js'),
  `export const EDITION = ${JSON.stringify(EDITION)};\n`,
  'utf8',
);

const openplayConfig = {
  detailEntry: 'scenes/detail.js',
  orientation: EDITION,
  feedOrientation: 'portrait',
  customDetailEntryButton: true,
};
fs.writeFileSync(
  path.join(OUT_DIR, 'openplay.json'),
  JSON.stringify(openplayConfig, null, 2) + '\n',
  'utf8',
);

const baseHtml = fs.readFileSync(path.join(DOUYIN_SRC, 'index.html'), 'utf8');
const title = IS_LANDSCAPE ? '裂痕档案（横屏版）' : '裂痕档案';
const editionHtml = baseHtml
  .replace(
    /<meta name="openplay-orientation" content="[^"]*"\s*\/>/,
    `<meta name="openplay-orientation" content="${EDITION}" />`,
  )
  .replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`);
fs.writeFileSync(path.join(OUT_DIR, 'index.html'), editionHtml, 'utf8');

// 4. Copy official Douyin SDK runtime files
for (const rel of [
  'douyin-interact-bridge-sdk.js',
  'layer-cache.js',
  'pointer-coordinates.js',
  'safe-layout.js',
  '.dy/dy.d.ts',
  'fonts/NotoSansSC-Subset.ttf',
  'fonts/OFL-NotoSansSC.txt',
]) {
  copyFile(path.join(VENDOR_DIR, rel), path.join(OUT_DIR, rel));
}

// 5. Copy all 11 archived untouched original JPEGs (zero .webp, zero regeneration)
const ORIGINAL_MAPPING = [
  ['hero-opening.jpg', 'assets/hero-opening.jpg'],
  ['record-control-street.jpg', 'detail/assets/record-control-street.jpg'],
  ['record-entry-corridor.jpg', 'detail/assets/record-entry-corridor.jpg'],
  ['record-receipt-desk.jpg', 'detail/assets/record-receipt-desk.jpg'],
  ['characters/alex_private.jpg', 'detail/assets/characters/alex_private.jpg'],
  ['characters/alex_public.jpg', 'detail/assets/characters/alex_public.jpg'],
  ['characters/claire_reed.jpg', 'detail/assets/characters/claire_reed.jpg'],
  ['characters/daniel_reed.jpg', 'detail/assets/characters/daniel_reed.jpg'],
  ['characters/elliot_shaw.jpg', 'detail/assets/characters/elliot_shaw.jpg'],
  ['characters/robin_private.jpg', 'detail/assets/characters/robin_private.jpg'],
  ['characters/robin_public.jpg', 'detail/assets/characters/robin_public.jpg'],
];

for (const [srcRel, dstRel] of ORIGINAL_MAPPING) {
  copyFile(path.join(ORIGINALS_DIR, srcRel), path.join(OUT_DIR, dstRel));
}

// 6. Copy all 8 accepted CCTV keyframes (zero .mp4 / h5.video)
const CCTV_KEYFRAMES = [
  'e03a-frame-01.jpg',
  'e03a-frame-02.jpg',
  'e03a-frame-03.jpg',
  'e03a-frame-04.jpg',
  'e03b-frame-01.jpg',
  'e03b-frame-02.jpg',
  'e03b-frame-03.jpg',
  'e03b-frame-04.jpg',
];

for (const name of CCTV_KEYFRAMES) {
  copyFile(
    path.join(CCTV_SRC_DIR, name),
    path.join(OUT_DIR, 'detail', 'assets', 'cctv', name),
  );
}

// 7. Strict output compliance audit
const allFiles = walkFiles(OUT_DIR);
let totalBytes = 0;
const forbiddenExts = new Set(['.webp', '.woff2', '.ogg', '.mp4', '.webm']);
const errors = [];

for (const file of allFiles) {
  const rel = path.relative(OUT_DIR, file).split(path.sep).join('/');
  const ext = path.extname(file).toLowerCase();
  const stat = fs.statSync(file);
  totalBytes += stat.size;
  if (forbiddenExts.has(ext)) {
    errors.push(`Forbidden asset extension in Douyin build: ${rel}`);
  }
  if (
    /\.(js|mjs|html|json)$/i.test(file) &&
    !rel.startsWith('douyin-interact-bridge-sdk.js')
  ) {
    const content = fs.readFileSync(file, 'utf8');
    if (/(?:localStorage|sessionStorage)\s*\./.test(content)) {
      errors.push(`Forbidden web storage access in ${rel}`);
    }
    if (
      /https?:\/\/(?:fonts\.googleapis|fonts\.gstatic|cdn\.|unpkg\.com|jsdelivr\.net)/i.test(
        content,
      )
    ) {
      errors.push(`Forbidden external CDN URL in ${rel}`);
    }
    if (/assets\/[^"'`\s)]+\.webp\b/i.test(content)) {
      errors.push(`Residual .webp asset path in ${rel}`);
    }
    if (/shadowBlur\s*=\s*[1-9]/.test(content)) {
      errors.push(`Non-zero shadowBlur detected in ${rel}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`[build-douyin:${EDITION}] AUDIT FAILED (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const engineJsPath = path.join(OUT_DIR, 'detail', 'assets', 'engine.js');
console.log(
  `[build-douyin:${EDITION}] OK — dir=${OUT_DIR_NAME} files=${allFiles.length} totalBytes=${totalBytes} (${(totalBytes / 1024 / 1024).toFixed(2)} MiB) originals=${ORIGINAL_MAPPING.length} cctvKeyframes=${CCTV_KEYFRAMES.length} engineSha256=${sha256(engineJsPath).slice(0, 16)}`,
);
