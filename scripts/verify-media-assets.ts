import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { CASE_001_CONTENT_PACK } from '../src/content/case001/index.ts';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(REPO_ROOT, 'public');
const ORIGINALS_DIR = path.join(REPO_ROOT, 'assets-originals');

interface FileIntegritySpec {
  readonly relPath: string;
  readonly bytes: number;
  readonly sha256: string;
  readonly magic?: 'jpeg' | 'mp4';
}

const ACCEPTED_CCTV_SPECS: readonly FileIntegritySpec[] = [
  {
    relPath: 'assets/cctv/e03a-incident.mp4',
    bytes: 609847,
    sha256: 'CB535FA821FE56F4D630DBBEBC8D4B527FE6EA9624AE51C33E1325000D776E8A',
    magic: 'mp4',
  },
  {
    relPath: 'assets/cctv/e03a-frame-01.jpg',
    bytes: 70206,
    sha256: '600D38B5CC34ECBA96C9162CBBF183BE77AD9105B5760E137C5D57BEC2E3C29A',
    magic: 'jpeg',
  },
  {
    relPath: 'assets/cctv/e03a-frame-02.jpg',
    bytes: 71453,
    sha256: 'F5EF673C8A8DB6935792DF7FCA8FA3F5581250F8F20C1D1E95096AA47C7DCE41',
    magic: 'jpeg',
  },
  {
    relPath: 'assets/cctv/e03a-frame-03.jpg',
    bytes: 71684,
    sha256: '8364A67544A746EF10A6C527E141973B0F4FD5C4F447C6F3F5FD34DDBCD944B7',
    magic: 'jpeg',
  },
  {
    relPath: 'assets/cctv/e03a-frame-04.jpg',
    bytes: 71420,
    sha256: 'E53A9E38D240BFC81E9D27D351A872DADFB2AFAAD60A9B4C1710726A2F98A4FF',
    magic: 'jpeg',
  },
  {
    relPath: 'assets/cctv/e03b-frame-01.jpg',
    bytes: 78579,
    sha256: '97B2E500B8AC00BC754DB6EE255826BCDBA112E11F4991E2964AED02D65406C9',
    magic: 'jpeg',
  },
  {
    relPath: 'assets/cctv/e03b-frame-02.jpg',
    bytes: 79917,
    sha256: '345A3FADFAB680A0CB71DC12C5527276CD3A08132B5BD9DF10EFF310267CE3F7',
    magic: 'jpeg',
  },
  {
    relPath: 'assets/cctv/e03b-frame-03.jpg',
    bytes: 78298,
    sha256: 'BC5BE1796C0D567893F0E88E1F9AAAF335B1935A7D96D3DB8B14E3AF24DDA4F5',
    magic: 'jpeg',
  },
  {
    relPath: 'assets/cctv/e03b-frame-04.jpg',
    bytes: 80880,
    sha256: 'BE1E2D4ADC1A8976E1893612028499B30F0614C6D90904139C96C657EBE09302',
    magic: 'jpeg',
  },
];

const ARCHIVED_ORIGINAL_SPECS: readonly FileIntegritySpec[] = [
  {
    relPath: 'hero-opening.jpg',
    bytes: 520666,
    sha256: 'D6854EF3277515DEABF988B53646F039481B88547E54C80596E43BDD21DE5262',
    magic: 'jpeg',
  },
  {
    relPath: 'record-control-street.jpg',
    bytes: 599300,
    sha256: 'E9EB1CC42FAB0E6E10936F129DF5AA861A85C4C33C687549FEFC362564678B7F',
    magic: 'jpeg',
  },
  {
    relPath: 'record-entry-corridor.jpg',
    bytes: 584535,
    sha256: 'FF6A9ECC9A2872B34F7CF8558553E84B0369F5B5C6CE4C3649681C6717D62F86',
    magic: 'jpeg',
  },
  {
    relPath: 'record-receipt-desk.jpg',
    bytes: 585274,
    sha256: 'ED8F2C203097D04712E080C60F41069E3E98C84CD0D928D1AB134E108435265F',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/alex_private.jpg',
    bytes: 563386,
    sha256: 'EB3B185C583C9805B80D8A086E5B1D9B4AFD3E13797C96D8A35FF79F377D8DC7',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/alex_public.jpg',
    bytes: 537176,
    sha256: 'D50C10AF24638875A5D063CF23A28441DED60C4FC8DD746B947368BA51E05C06',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/claire_reed.jpg',
    bytes: 663761,
    sha256: '14F75C372B1DC406CCF4C6FEAC45236240DB883066FF083D1A766B18F8548D5C',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/daniel_reed.jpg',
    bytes: 589058,
    sha256: '60DBDEC002EB04A37A80AD9B4586974FD2B554B724D00E0B7C603674452F2ABE',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/elliot_shaw.jpg',
    bytes: 625181,
    sha256: 'AB5CC1C7330B5D98EA0BCB8FBB3292D441D6FAD64DE46BAC07F9526DBC298EC7',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/robin_private.jpg',
    bytes: 607393,
    sha256: '343A1CC5E33D951840CD1205C35F237EEAD990C324D81DF2B0AC745BF1CBA4D1',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/robin_public.jpg',
    bytes: 628782,
    sha256: 'E40745DCB1DF618D87ADF289D98CD57DEBB92398B6E08B563CAC16090CD3972A',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/alex_private_sheet.jpg',
    bytes: 659007,
    sha256: '968A67F569E105BB1E1D34D6DF26DBE08E4A491D061492624569866D164DFCEF',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/alex_public_sheet.jpg',
    bytes: 668238,
    sha256: '5112A6EFB6B745F88B8690336C3B97D36235BA7455446A29D4B8CC3F72CD9786',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/claire_reed_sheet.jpg',
    bytes: 660737,
    sha256: 'F041057EEC611A37499C3EFCE09C91300A655F9CF4B1CF730710422AE9C9B3AA',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/daniel_reed_sheet.jpg',
    bytes: 660166,
    sha256: '736DF9D956A82E68FF5BC68C46D2F276740BE3D378107E93E29FBF90113FA115',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/elliot_shaw_sheet.jpg',
    bytes: 663977,
    sha256: '31A4363CB710B9A299DBAEE15CA1F29B2242F6CC2AD834F202EEEC1B68F580C6',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/robin_private_sheet.jpg',
    bytes: 703548,
    sha256: 'C5A72B5F8010F8105FF74BAA3260494BA4B5F0E01186E0A72FB545A8030FB621',
    magic: 'jpeg',
  },
  {
    relPath: 'characters/robin_public_sheet.jpg',
    bytes: 677795,
    sha256: 'F4BD198C059E8A7D00EBC5AFB36A54E50DC2F5B77CE681307A65F5BD5B4B3F9F',
    magic: 'jpeg',
  },
];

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

function sha256Buffer(buf: Buffer): string {
  return crypto.createHash('sha256').update(buf).digest('hex').toUpperCase();
}

function checkMagic(buf: Buffer, magic: 'jpeg' | 'mp4'): boolean {
  if (magic === 'jpeg') {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  return buf.length >= 8 && buf.subarray(4, 8).toString('ascii') === 'ftyp';
}

function extractReferencedUrls(): Set<string> {
  const urls = new Set<string>();
  const registryFiles = [
    'src/app/cctvMedia.ts',
    'src/app/characterMedia.ts',
    'src/app/recordMedia.ts',
    'src/components/HeaderBar.tsx',
    'index.html',
  ];
  for (const rel of registryFiles) {
    const filePath = path.join(REPO_ROOT, rel);
    if (!fs.existsSync(filePath)) continue;
    const text = fs.readFileSync(filePath, 'utf8');
    // Match both leading-slash /assets/... and ./assets/... or assets/... (favicon.svg too)
    for (const m of text.matchAll(/['"](\.?\/?(?:assets\/[^'"]+|favicon\.svg))['"]/g)) {
      if (m[1]) {
        const normalized = '/' + m[1].replace(/^\.?\//, '');
        urls.add(normalized);
      }
    }
  }
  return urls;
}

function checkNoExternalMediaDependencies(errors: string[]): void {
  const mediaRegistryFiles = [
    'src/app/cctvMedia.ts',
    'src/app/characterMedia.ts',
    'src/app/recordMedia.ts',
    'index.html',
  ];
  for (const rel of mediaRegistryFiles) {
    const text = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    if (/https?:\/\//i.test(text)) {
      errors.push(`External URL found in media registry or HTML: ${rel}`);
    }
  }

  const scanTargets = [
    ...collectFilesRecursive(path.join(REPO_ROOT, 'src')).filter((f) =>
      /\.(ts|tsx|css)$/i.test(f),
    ),
    path.join(REPO_ROOT, 'index.html'),
  ];
  for (const file of scanTargets) {
    const text = fs.readFileSync(file, 'utf8');
    const rel = path.relative(REPO_ROOT, file).split(path.sep).join('/');
    // Forbid external media references (images, videos, audio, fonts, CDNs)
    if (
      /url\(\s*['"]?https?:\/\//i.test(text) ||
      /(?:src|href|poster)\s*=\s*['"]https?:\/\/[^'"]+\.(?:mp4|webm|jpg|jpeg|png|webp|svg|woff2?|ttf|mp3|wav)/i.test(
        text,
      ) ||
      /https?:\/\/(?:fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.|unpkg\.com|jsdelivr\.net)/i.test(
        text,
      )
    ) {
      errors.push(`External media/font/CDN dependency detected in ${rel}`);
    }
  }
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

// 2. Check no external media/font/CDN dependencies
checkNoExternalMediaDependencies(errors);

// 3. Every file under public/assets must be referenced, non-duplicate, and not a reference sheet
const publicAssetFiles = collectFilesRecursive(path.join(PUBLIC_DIR, 'assets'));
const hashMap = new Map<string, string>();
let totalPublicAssetBytes = 0;

for (const file of publicAssetFiles) {
  const buf = fs.readFileSync(file);
  totalPublicAssetBytes += buf.length;
  const relUrl = '/' + path.relative(PUBLIC_DIR, file).split(path.sep).join('/');
  if (relUrl.includes('_sheet.')) {
    errors.push(`Reference sheet leaked into public/: ${relUrl}`);
  }
  if (!referencedUrls.has(relUrl)) {
    errors.push(`Unreferenced file inside public/assets: ${relUrl}`);
  }
  const digest = sha256Buffer(buf);
  if (hashMap.has(digest)) {
    errors.push(
      `Duplicate asset bytes in public/assets: ${relUrl} matches ${hashMap.get(digest)}`,
    );
  }
  hashMap.set(digest, relUrl);
}

// 4. Duplicate e03a-poster.jpg removed; accepted E03-A MP4 + all 8 CCTV keyframes intact
if (fs.existsSync(path.join(PUBLIC_DIR, 'assets/cctv/e03a-poster.jpg'))) {
  errors.push('Duplicate public/assets/cctv/e03a-poster.jpg should be removed.');
}

function verifyIntegrityList(
  baseDir: string,
  specs: readonly FileIntegritySpec[],
  labelPrefix: string,
): void {
  for (const spec of specs) {
    const fullPath = path.join(baseDir, spec.relPath);
    if (!fs.existsSync(fullPath)) {
      errors.push(`Missing ${labelPrefix}: ${spec.relPath}`);
      continue;
    }
    const buf = fs.readFileSync(fullPath);
    if (spec.magic && !checkMagic(buf, spec.magic)) {
      errors.push(
        `Invalid ${spec.magic.toUpperCase()} header in ${labelPrefix}: ${spec.relPath}`,
      );
    }
    const digest = sha256Buffer(buf);
    if (buf.length !== spec.bytes || digest !== spec.sha256) {
      errors.push(
        `Integrity mismatch for ${labelPrefix} ${spec.relPath}: expected ${spec.bytes}B/${spec.sha256}, got ${buf.length}B/${digest}`,
      );
    }
  }
}

verifyIntegrityList(PUBLIC_DIR, ACCEPTED_CCTV_SPECS, 'accepted CCTV asset');

// 5. All 18 untouched original JPEGs remain archived and unaltered outside public/
verifyIntegrityList(ORIGINALS_DIR, ARCHIVED_ORIGINAL_SPECS, 'archived original');

// 6. All 14 character assets accounted for; 7 sheets verified & excluded from runtime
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
  `[verify-media] PASS — referenced=${referencedUrls.size} publicAssetFiles=${publicAssetFiles.length} totalPublicAssetBytes=${totalPublicAssetBytes} cctvVerified=${ACCEPTED_CCTV_SPECS.length} archivedOriginals=${ARCHIVED_ORIGINAL_SPECS.length}`,
);
