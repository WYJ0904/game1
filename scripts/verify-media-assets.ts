import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CASE_001_CONTENT_PACK } from '../src/content/case001/index.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(REPO_ROOT, 'public');
const ORIGINALS_DIR = path.join(REPO_ROOT, 'assets-originals');

function collectFilesRecursive(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFilesRecursive(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

function sha256File(filePath: string): string {
  return crypto
    .createHash('sha256')
    .update(fs.readFileSync(filePath))
    .digest('hex')
    .toUpperCase();
}

function extractReferencedUrls(): Set<string> {
  const urls = new Set<string>(['/favicon.svg']);
  const registryFiles = [
    'src/app/cctvMedia.ts',
    'src/app/characterMedia.ts',
    'src/app/recordMedia.ts',
  ];
  for (const rel of registryFiles) {
    const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    const matches = text.matchAll(/['"](\/assets\/[^'"]+)['"]/g);
    for (const m of matches) {
      if (m[1]) urls.add(m[1]);
    }
  }
  return urls;
}

const errors: string[] = [];
const referencedUrls = extractReferencedUrls();

// 1. Every referenced URL must be local and exist under public/
for (const url of referencedUrls) {
  if (!url.startsWith('/') || /^https?:\/\//i.test(url)) {
    errors.push(`Non-local asset URL: ${url}`);
    continue;
  }
  const diskPath = path.join(PUBLIC_DIR, url.replace(/^\//, ''));
  if (!fs.existsSync(diskPath)) {
    errors.push(`Missing referenced public asset: ${url}`);
  }
}

// 2. Every file under public/assets must be referenced, non-duplicate, and not a reference sheet
const publicAssetFiles = collectFilesRecursive(path.join(PUBLIC_DIR, 'assets'));
const hashMap = new Map<string, string>();
let totalPublicAssetBytes = 0;

for (const file of publicAssetFiles) {
  const size = fs.statSync(file).size;
  totalPublicAssetBytes += size;
  const relUrl = '/' + path.relative(PUBLIC_DIR, file).split(path.sep).join('/');
  if (relUrl.includes('_sheet.')) {
    errors.push(`Reference sheet leaked into public/: ${relUrl}`);
  }
  if (!referencedUrls.has(relUrl)) {
    errors.push(`Unreferenced file inside public/assets: ${relUrl}`);
  }
  const digest = sha256File(file);
  if (hashMap.has(digest)) {
    errors.push(
      `Duplicate asset bytes in public/assets: ${relUrl} matches ${hashMap.get(digest)}`,
    );
  }
  hashMap.set(digest, relUrl);
}

// 3. Duplicate e03a-poster.jpg removed; accepted e03a-incident.mp4 kept untouched
if (fs.existsSync(path.join(PUBLIC_DIR, 'assets/cctv/e03a-poster.jpg'))) {
  errors.push('Duplicate public/assets/cctv/e03a-poster.jpg should be removed.');
}
const mp4Path = path.join(PUBLIC_DIR, 'assets/cctv/e03a-incident.mp4');
const mp4Hash = sha256File(mp4Path);
const mp4Bytes = fs.statSync(mp4Path).size;
if (
  mp4Hash !== 'CB535FA821FE56F4D630DBBEBC8D4B527FE6EA9624AE51C33E1325000D776E8A' ||
  mp4Bytes !== 609847
) {
  errors.push(
    `e03a-incident.mp4 checksum/size changed: ${mp4Bytes} bytes, SHA-256 ${mp4Hash}`,
  );
}

// 4. All 11 untouched original JPEGs remain archived outside public/
const expectedOriginals = [
  'hero-opening.jpg',
  'record-control-street.jpg',
  'record-entry-corridor.jpg',
  'record-receipt-desk.jpg',
  'characters/alex_private.jpg',
  'characters/alex_public.jpg',
  'characters/claire_reed.jpg',
  'characters/daniel_reed.jpg',
  'characters/elliot_shaw.jpg',
  'characters/robin_private.jpg',
  'characters/robin_public.jpg',
];
for (const rel of expectedOriginals) {
  if (!fs.existsSync(path.join(ORIGINALS_DIR, rel))) {
    errors.push(`Missing archived original: assets-originals/${rel}`);
  }
}

// 5. All 14 character assets accounted for; 7 sheets verified & excluded from runtime
const charAssets = CASE_001_CONTENT_PACK.assets.filter(
  (a) => a.kind === 'character_portrait' || a.kind === 'character_reference_sheet',
);
if (charAssets.length !== 14) {
  errors.push(`Expected 14 character assets, got ${charAssets.length}`);
}
for (const sheet of charAssets.filter((a) => a.kind === 'character_reference_sheet')) {
  if (!sheet.referenceOnly || sheet.runtimeVisible) {
    errors.push(`Reference sheet runtime flag invalid: ${sheet.id}`);
  }
  if (!sheet.verificationMeta.physicallyInspectedThisSession) {
    errors.push(`Reference sheet not marked inspected: ${sheet.id}`);
  }
}

if (errors.length > 0) {
  console.error(`[verify-media] FAILED (${errors.length} error(s)):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `[verify-media] PASS — referenced=${referencedUrls.size} publicAssetFiles=${publicAssetFiles.length} totalPublicAssetBytes=${totalPublicAssetBytes} archivedOriginals=${expectedOriginals.length} e03aMp4Bytes=${mp4Bytes}`,
);
