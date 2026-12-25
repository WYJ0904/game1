#!/usr/bin/env node
/**
 * Reproducible Douyin Canvas 2D runtime builder for 《裂痕档案》 / Case Fracture.
 *
 * 1. Cleans dist-douyin/
 * 2. Bundles the shared pure TS engine into dist-douyin/detail/assets/engine.js
 * 3. Copies official Douyin container files & SDK runtime from douyin/
 * 4. Copies all 11 archived untouched original JPEGs from assets-originals/
 *    (hero-opening.jpg into assets/ for Feed cold-start; 10 remaining JPGs into detail/assets/)
 * 5. Copies all 8 accepted CCTV keyframes from public/assets/cctv/ (zero .mp4!)
 * 6. Audits output for zero .webp, zero .woff2, zero .ogg, zero .mp4, zero external URLs
 *    and prints SHA-256 summary of all copied media assets.
 */
import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const DOUYIN_SRC = path.join(REPO_ROOT, 'douyin');
const VENDOR_DIR = path.join(DOUYIN_SRC, 'vendor');
const ORIGINALS_DIR = path.join(REPO_ROOT, 'assets-originals');
const CCTV_SRC_DIR = path.join(REPO_ROOT, 'public', 'assets', 'cctv');
const OUT_DIR = path.join(REPO_ROOT, 'dist-douyin');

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
console.log('[build-douyin] Bundling shared pure engine via vite.douyin.config.ts...');
execSync('npx vite build --config vite.douyin.config.ts', {
  cwd: REPO_ROOT,
  stdio: 'inherit',
});

// 3. Copy container entry & scene files
for (const rel of [
  'index.html',
  'openplay.json',
  'main.js',
  'scenes/feed.js',
  'scenes/detail.js',
]) {
  copyFile(path.join(DOUYIN_SRC, rel), path.join(OUT_DIR, rel));
}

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

// 6. Copy all 8 accepted CCTV keyframes (skipping e03a-incident.mp4 to avoid h5.video issues)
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
  console.error(`[build-douyin] AUDIT FAILED (${errors.length}):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const engineJsPath = path.join(OUT_DIR, 'detail', 'assets', 'engine.js');
console.log(
  `[build-douyin] OK — files=${allFiles.length} totalBytes=${totalBytes} (${(totalBytes / 1024 / 1024).toFixed(2)} MiB) originals=${ORIGINAL_MAPPING.length} cctvKeyframes=${CCTV_KEYFRAMES.length} engineSha256=${sha256(engineJsPath).slice(0, 16)}`,
);
