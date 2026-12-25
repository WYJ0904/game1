/**
 * DESIGN.md-strict Canvas 2D UI primitives for 《裂痕档案》 / Case Fracture.
 * Enforces:
 * - 0px border radius everywhere
 * - Zero shadows (zero shadowBlur!)
 * - Runway monochrome palette + Ferrari Rosso Corsa #da291c strictly for primary CTAs
 * - No HTML tags rendered onto canvas (plain-text sanitizer)
 * - Bounded in-memory image cache with graceful failure state (for media fallback)
 * - Non-graphic architectural floorplan renderer for E01-B (replaces SVG cleanly)
 */

export const PALETTE = {
  bgCanvas: '#000000',
  bgDeep: '#030303',
  bgSurface: '#1a1a1a',
  borderHairline: '#27272a',
  inkPrimary: '#ffffff',
  inkSecondary: '#767d88',
  inkTertiary: '#7d848e',
  inkMuted: '#a7a7a7',
  ruleActive: '#c9ccd1',
  accentRed: '#da291c',
  accentRedActive: '#b01e0a',
  accentRedHover: '#9d2211',
  onAccent: '#ffffff',
} as const;

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface HitEntry {
  readonly id: string;
  readonly rect: Rect;
  readonly onTap: () => void;
  readonly sticky?: boolean;
}

export interface ImageRecord {
  readonly src: string;
  status: 'loading' | 'loaded' | 'error';
  image: HTMLImageElement | null;
}

export function stripMarkup(input: unknown): string {
  return String(input ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function makeFont(
  sizePx: number,
  weight: number | string,
  family: string,
): string {
  return `${weight} ${Math.max(10, Math.round(sizePx))}px ${family}`;
}

export function createImageCache(onUpdate: () => void, maxEntries = 32) {
  const map = new Map<string, ImageRecord>();
  const forcedErrorSrcs = new Set<string>();

  function get(src: string): ImageRecord {
    const existing = map.get(src);
    if (existing) {
      if (forcedErrorSrcs.has(src) && existing.status !== 'error') {
        existing.status = 'error';
        existing.image = null;
      }
      return existing;
    }

    if (map.size >= maxEntries) {
      const oldestKey = map.keys().next().value;
      if (oldestKey) map.delete(oldestKey);
    }

    const rec: ImageRecord = {
      src,
      status: forcedErrorSrcs.has(src) ? 'error' : 'loading',
      image: null,
    };
    map.set(src, rec);

    if (rec.status === 'error') {
      return rec;
    }

    try {
      const dyGlobal = (globalThis as { dy?: { createImage?: () => HTMLImageElement } })
        .dy;
      const img =
        dyGlobal && typeof dyGlobal.createImage === 'function'
          ? dyGlobal.createImage()
          : new Image();
      img.onload = () => {
        if (!forcedErrorSrcs.has(src)) {
          rec.status = 'loaded';
          rec.image = img;
          onUpdate();
        }
      };
      img.onerror = () => {
        rec.status = 'error';
        rec.image = null;
        onUpdate();
      };
      img.src = src;
    } catch {
      rec.status = 'error';
      rec.image = null;
    }

    return rec;
  }

  function retry(src: string): void {
    forcedErrorSrcs.delete(src);
    map.delete(src);
    get(src);
    onUpdate();
  }

  function forceError(src: string): void {
    forcedErrorSrcs.add(src);
    const existing = map.get(src);
    if (existing) {
      existing.status = 'error';
      existing.image = null;
    }
    onUpdate();
  }

  return { get, retry, forceError };
}

/**
 * Nine-argument source-crop cover draw (no ctx.clip() and no naturalWidth/naturalHeight,
 * strictly within the Douyin Canvas 2D SDK contract).
 */
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource & { width?: number; height?: number },
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  zoom = 1,
  panX = 0,
  panY = 0,
): void {
  const iw = img.width || 0;
  const ih = img.height || 0;
  if (!(iw > 0 && ih > 0 && rw > 0 && rh > 0)) return;

  const imgAspect = iw / ih;
  const boxAspect = rw / rh;
  const baseSW = imgAspect > boxAspect ? ih * boxAspect : iw;
  const baseSH = imgAspect > boxAspect ? ih : iw / boxAspect;

  const z = Math.max(1, zoom);
  const sw = baseSW / z;
  const sh = baseSH / z;
  const maxSrcX = Math.max(0, iw - sw);
  const maxSrcY = Math.max(0, ih - sh);
  const scaleToSrc = sw / rw;
  const rawSX = (iw - sw) / 2 - panX * scaleToSrc;
  const rawSY = (ih - sh) / 2 - panY * scaleToSrc;
  const sx = Math.max(0, Math.min(maxSrcX, rawSX));
  const sy = Math.max(0, Math.min(maxSrcY, rawSY));

  ctx.drawImage(img, sx, sy, sw, sh, rx, ry, rw, rh);
}

/**
 * Nine-argument source-crop contain draw (no ctx.clip() and no naturalWidth/naturalHeight,
 * strictly within the Douyin Canvas 2D SDK contract).
 */
export function drawImageContain(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource & { width?: number; height?: number },
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  zoom = 1,
  panX = 0,
  panY = 0,
): void {
  const iw = img.width || 0;
  const ih = img.height || 0;
  if (!(iw > 0 && ih > 0 && rw > 0 && rh > 0)) return;

  ctx.fillStyle = PALETTE.bgSurface;
  ctx.fillRect(rx, ry, rw, rh);

  const z = Math.max(1, zoom);
  const imgAspect = iw / ih;
  const boxAspect = rw / rh;

  if (z <= 1.001) {
    const drawW = imgAspect > boxAspect ? rw : rh * imgAspect;
    const drawH = imgAspect > boxAspect ? rw / imgAspect : rh;
    ctx.drawImage(
      img,
      0,
      0,
      iw,
      ih,
      rx + (rw - drawW) / 2,
      ry + (rh - drawH) / 2,
      drawW,
      drawH,
    );
    return;
  }

  // When zoomed > 1x, crop in source space cleanly without needing ctx.clip()
  const baseSW = imgAspect > boxAspect ? iw : iw;
  const baseSH = imgAspect > boxAspect ? ih : ih;
  const fitScale = Math.min(rw / iw, rh / ih);
  const visibleW = Math.min(iw, rw / (fitScale * z));
  const visibleH = Math.min(ih, rh / (fitScale * z));
  const drawW = visibleW * fitScale * z;
  const drawH = visibleH * fitScale * z;
  const maxSrcX = Math.max(0, baseSW - visibleW);
  const maxSrcY = Math.max(0, baseSH - visibleH);
  const sx = Math.max(0, Math.min(maxSrcX, (iw - visibleW) / 2 - panX / (fitScale * z)));
  const sy = Math.max(0, Math.min(maxSrcY, (ih - visibleH) / 2 - panY / (fitScale * z)));
  ctx.drawImage(
    img,
    sx,
    sy,
    visibleW,
    visibleH,
    rx + (rw - drawW) / 2,
    ry + (rh - drawH) / 2,
    drawW,
    drawH,
  );
}

const wrapCache = new Map<string, string[]>();

export function wrapText(
  ctx: CanvasRenderingContext2D,
  raw: string,
  maxWidth: number,
  font: string,
): string[] {
  const text = stripMarkup(raw);
  if (!text) return [];
  const safeW = Math.max(40, Math.floor(maxWidth));
  const cacheKey = `${font}|${safeW}|${text}`;
  const cached = wrapCache.get(cacheKey);
  if (cached) return cached;

  ctx.font = font;
  const lines: string[] = [];
  const paragraphs = text.split('\n');
  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) {
      lines.push('');
      continue;
    }
    let line = '';
    for (let i = 0; i < trimmed.length; i += 1) {
      const ch = trimmed[i]!;
      const next = line + ch;
      if (ctx.measureText(next).width > safeW && line.length > 0) {
        // Prefer breaking at spaces for English words
        const lastSpace = line.lastIndexOf(' ');
        if (
          ch !== ' ' &&
          /[A-Za-z0-9]/.test(ch) &&
          lastSpace > Math.floor(line.length * 0.55)
        ) {
          lines.push(line.slice(0, lastSpace));
          line = line.slice(lastSpace + 1) + ch;
        } else {
          lines.push(line);
          line = ch === ' ' ? '' : ch;
        }
      } else {
        line = next;
      }
    }
    if (line.length > 0) lines.push(line);
  }

  if (wrapCache.size > 400) wrapCache.clear();
  wrapCache.set(cacheKey, lines);
  return lines;
}

export function drawTextLines(
  ctx: CanvasRenderingContext2D,
  lines: readonly string[],
  x: number,
  y: number,
  lineHeight: number,
  color: string,
  font: string,
  align: CanvasTextAlign = 'left',
): number {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  let cursor = y;
  for (const line of lines) {
    if (line) ctx.fillText(line, x, cursor);
    cursor += lineHeight;
  }
  ctx.restore();
  return cursor;
}

export function drawHairline(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  color: string = PALETTE.borderHairline,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, Math.round(y), w, 1);
}

/**
 * Primary solid 0px button (Ferrari Rosso Corsa #da291c).
 * Reserved strictly for major decision CTAs per DESIGN.md.
 */
export function drawPrimaryButton(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  label: string,
  fontFamily: string,
  opts?: { disabled?: boolean; pressed?: boolean; fontSize?: number },
): void {
  const disabled = opts?.disabled === true;
  const pressed = opts?.pressed === true;
  ctx.save();
  ctx.fillStyle = disabled
    ? PALETTE.bgSurface
    : pressed
      ? PALETTE.accentRedActive
      : PALETTE.accentRed;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  if (disabled) {
    ctx.strokeStyle = PALETTE.borderHairline;
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
  }
  ctx.font = makeFont(opts?.fontSize ?? 24, 600, fontFamily);
  ctx.fillStyle = disabled ? PALETTE.inkSecondary : PALETTE.onAccent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stripMarkup(label), rect.x + rect.w / 2, rect.y + rect.h / 2);
  ctx.restore();
}

/**
 * Unboxed flat text-link / tab button using ONLY brightness, weight, and 1px hairline.
 * Strictly obeys DESIGN.md (zero cards, zero pills, zero shadows).
 */
export function drawTextAction(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  label: string,
  fontFamily: string,
  opts?: {
    active?: boolean;
    bright?: boolean;
    accent?: boolean;
    align?: CanvasTextAlign;
    fontSize?: number;
    underline?: boolean;
    underlineColor?: string;
    paddingX?: number;
  },
): void {
  const active = opts?.active === true;
  const align = opts?.align ?? 'center';
  const size = opts?.fontSize ?? 21;
  const color = opts?.accent
    ? PALETTE.accentRed
    : active || opts?.bright
      ? PALETTE.inkPrimary
      : PALETTE.inkSecondary;

  ctx.save();
  ctx.font = makeFont(size, active ? 600 : 450, fontFamily);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const tx =
    align === 'left'
      ? rect.x + (opts?.paddingX ?? 0)
      : align === 'right'
        ? rect.x + rect.w - (opts?.paddingX ?? 0)
        : rect.x + rect.w / 2;
  ctx.fillText(stripMarkup(label), tx, rect.y + rect.h / 2);

  if (opts?.underline && active) {
    ctx.fillStyle = opts.underlineColor ?? PALETTE.accentRed;
    ctx.fillRect(rect.x, rect.y + rect.h - 2, rect.w, 2);
  }
  ctx.restore();
}

/**
 * Non-graphic architectural floor schematic for E01-B rendered directly in Canvas 2D
 * (avoids SVG decoding differences in mobile Douyin runtimes while preserving 100% fidelity).
 */
export function drawFloorplanSchematic(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  activeItemId: string,
  fontFamily: string,
  locale: 'zh-CN' | 'en-US',
): Array<{
  readonly itemId: 'E01-A' | 'E01-B' | 'E02-A' | 'E03-A';
  readonly rect: Rect;
}> {
  const x = rect.x;
  const y = rect.y;
  const w = rect.w;
  const h = rect.h;

  ctx.save();
  ctx.fillStyle = PALETTE.bgDeep;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.borderHairline;
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

  // Outer CTO office walls
  const ox = x + w * 0.08;
  const oy = y + h * 0.14;
  const ow = w * 0.62;
  const oh = h * 0.72;
  ctx.strokeStyle = PALETTE.ruleActive;
  ctx.lineWidth = 2;
  ctx.strokeRect(ox, oy, ow, oh);

  // Smart glass partition (right edge of office, dashed to indicate fractured zone)
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = PALETTE.accentRed;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ox + ow, oy + oh * 0.12);
  ctx.lineTo(ox + ow, oy + oh * 0.72);
  ctx.stroke();
  ctx.restore();

  // Desk block (non-graphic schematic)
  ctx.fillStyle = PALETTE.bgSurface;
  ctx.fillRect(ox + ow * 0.14, oy + oh * 0.18, ow * 0.34, oh * 0.22);
  ctx.strokeStyle = PALETTE.inkSecondary;
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + ow * 0.14, oy + oh * 0.18, ow * 0.34, oh * 0.22);

  // Corridor & elevator shaft (right side)
  const cx = ox + ow + w * 0.04;
  const cw = w * 0.18;
  ctx.fillStyle = PALETTE.bgSurface;
  ctx.fillRect(cx, oy + oh * 0.26, cw, oh * 0.44);
  ctx.strokeStyle = PALETTE.inkSecondary;
  ctx.strokeRect(cx, oy + oh * 0.26, cw, oh * 0.44);

  // Labels
  ctx.font = makeFont(14, 450, fontFamily);
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    locale === 'zh-CN' ? 'CTO 办公室（平面示意）' : 'CTO OFFICE (SCHEMATIC)',
    ox + 8,
    y + 10,
  );
  ctx.fillText(locale === 'zh-CN' ? '电梯厅' : 'ELEV', cx + 4, oy + oh * 0.18);

  const zones: Array<{
    itemId: 'E01-A' | 'E01-B' | 'E02-A' | 'E03-A';
    code: string;
    px: number;
    py: number;
  }> = [
    { itemId: 'E01-A', code: '01', px: ox + ow * 0.31, py: oy + oh * 0.29 },
    { itemId: 'E01-B', code: '02', px: ox + ow, py: oy + oh * 0.42 },
    { itemId: 'E02-A', code: '03', px: ox + ow * 0.56, py: oy + oh * 0.68 },
    { itemId: 'E03-A', code: '04', px: cx + cw * 0.5, py: oy + oh * 0.48 },
  ];

  const hotspots: Array<{
    itemId: 'E01-A' | 'E01-B' | 'E02-A' | 'E03-A';
    rect: Rect;
  }> = [];

  for (const z of zones) {
    const size = 44;
    const hr: Rect = { x: z.px - size / 2, y: z.py - size / 2, w: size, h: size };
    const active = activeItemId === z.itemId;
    ctx.fillStyle = active ? PALETTE.accentRed : PALETTE.bgCanvas;
    ctx.fillRect(hr.x, hr.y, hr.w, hr.h);
    ctx.strokeStyle = active ? PALETTE.accentRed : PALETTE.inkPrimary;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hr.x, hr.y, hr.w, hr.h);
    ctx.font = makeFont(16, 600, fontFamily);
    ctx.fillStyle = PALETTE.inkPrimary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(z.code, hr.x + hr.w / 2, hr.y + hr.h / 2);
    hotspots.push({ itemId: z.itemId, rect: hr });
  }

  ctx.restore();
  return hotspots;
}
