import {
  PALETTE,
  drawHairline,
  drawImageContain,
  drawImageCover,
  drawTextLines,
  makeFont,
  stripMarkup,
  wrapText,
  type Rect,
} from '../canvasUi';
import { DOUYIN_CCTV_SPECS } from '../mediaMap';
import type { CctvViewState, RenderFrameContext } from './types';
import { TELEMETRY_POINTS, type TelemetryCpId } from './sceneData';

export { PALETTE, drawHairline, makeFont, stripMarkup, wrapText, drawTextLines };

export function txt(zh: string, en: string, locale: 'zh-CN' | 'en-US'): string {
  return locale === 'zh-CN' ? zh : en;
}

export function drawFlatButton(
  rc: RenderFrameContext,
  id: string,
  rect: Rect,
  label: string,
  opts?: {
    primary?: boolean;
    active?: boolean;
    disabled?: boolean;
    fontSize?: number;
    accentText?: boolean;
    sticky?: boolean;
  },
): void {
  const { ctx, host } = rc;
  const primary = opts?.primary === true;
  const active = opts?.active === true;
  const disabled = opts?.disabled === true;
  const fs = opts?.fontSize ?? (rc.edition === 'landscape' ? 18 : 20);

  ctx.save();
  if (primary) {
    ctx.fillStyle = disabled ? PALETTE.bgSurface : PALETTE.accentRed;
  } else if (active) {
    ctx.fillStyle = '#202024';
  } else {
    ctx.fillStyle = disabled ? '#0a0a0a' : '#111113';
  }
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

  ctx.strokeStyle = primary
    ? disabled
      ? PALETTE.borderHairline
      : PALETTE.accentRed
    : active
      ? PALETTE.inkPrimary
      : PALETTE.borderHairline;
  ctx.lineWidth = 1;
  ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);

  if (active && !primary) {
    ctx.fillStyle = PALETTE.accentRed;
    ctx.fillRect(rect.x, rect.y + rect.h - 2, rect.w, 2);
  }

  ctx.font = makeFont(fs, primary || active ? 600 : 450, host.font);
  ctx.fillStyle = disabled
    ? PALETTE.inkSecondary
    : opts?.accentText
      ? PALETTE.accentRed
      : PALETTE.inkPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const clean = stripMarkup(label);
  const maxW = Math.max(24, rect.w - 14);
  if (ctx.measureText(clean).width > maxW) {
    const lines = wrapText(ctx, clean, maxW, ctx.font).slice(0, 2);
    const lh = fs * 1.15;
    let cy = rect.y + rect.h / 2 - ((lines.length - 1) * lh) / 2;
    for (const l of lines) {
      ctx.fillText(l, rect.x + rect.w / 2, cy);
      cy += lh;
    }
  } else {
    ctx.fillText(clean, rect.x + rect.w / 2, rect.y + rect.h / 2);
  }
  ctx.restore();

  if (!disabled) {
    rc.addHit(id, rect, () => {}, opts?.sticky);
  }
}

export function drawActionBtn(
  rc: RenderFrameContext,
  id: string,
  rect: Rect,
  label: string,
  onTap: () => void,
  opts?: {
    primary?: boolean;
    active?: boolean;
    disabled?: boolean;
    fontSize?: number;
    accentText?: boolean;
    sticky?: boolean;
  },
): void {
  const { ctx, host } = rc;
  const primary = opts?.primary === true;
  const active = opts?.active === true;
  const disabled = opts?.disabled === true;
  const fs = opts?.fontSize ?? (rc.edition === 'landscape' ? 18 : 20);

  ctx.save();
  ctx.fillStyle = primary
    ? disabled
      ? PALETTE.bgSurface
      : PALETTE.accentRed
    : active
      ? '#202024'
      : disabled
        ? '#0a0a0a'
        : '#111113';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = primary
    ? disabled
      ? PALETTE.borderHairline
      : PALETTE.accentRed
    : active
      ? PALETTE.inkPrimary
      : PALETTE.borderHairline;
  ctx.lineWidth = 1;
  ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
  if (active && !primary) {
    ctx.fillStyle = PALETTE.accentRed;
    ctx.fillRect(rect.x, rect.y + rect.h - 2, rect.w, 2);
  }
  ctx.font = makeFont(fs, primary || active ? 600 : 450, host.font);
  ctx.fillStyle = disabled
    ? PALETTE.inkSecondary
    : opts?.accentText
      ? PALETTE.accentRed
      : PALETTE.inkPrimary;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const clean = stripMarkup(label);
  const maxW = Math.max(24, rect.w - 14);
  if (ctx.measureText(clean).width > maxW) {
    const lines = wrapText(ctx, clean, maxW, ctx.font).slice(0, 2);
    const lh = fs * 1.15;
    let cy = rect.y + rect.h / 2 - ((lines.length - 1) * lh) / 2;
    for (const l of lines) {
      ctx.fillText(l, rect.x + rect.w / 2, cy);
      cy += lh;
    }
  } else {
    ctx.fillText(clean, rect.x + rect.w / 2, rect.y + rect.h / 2);
  }
  ctx.restore();

  if (!disabled) {
    rc.addHit(id, rect, onTap, opts?.sticky);
  }
}

export function drawPanelBox(
  ctx: CanvasRenderingContext2D,
  rect: Rect,
  opts?: { fill?: string; border?: string; accentLeft?: boolean },
): void {
  ctx.save();
  ctx.fillStyle = opts?.fill ?? '#0a0a0c';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = opts?.border ?? PALETTE.borderHairline;
  ctx.lineWidth = 1;
  ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
  if (opts?.accentLeft) {
    ctx.fillStyle = PALETTE.accentRed;
    ctx.fillRect(rect.x, rect.y, 3, rect.h);
  }
  ctx.restore();
}

export function drawParagraph(
  rc: RenderFrameContext,
  text: string,
  x: number,
  y: number,
  w: number,
  size: number,
  color: string,
  weight = 400,
  lhRatio = 1.45,
): number {
  const font = makeFont(size, weight, rc.host.font);
  const lines = wrapText(rc.ctx, text, w, font);
  return drawTextLines(
    rc.ctx,
    lines,
    x,
    y,
    Math.round(size * lhRatio),
    color,
    font,
    'left',
  );
}

export function measureParagraphHeight(
  rc: RenderFrameContext,
  text: string,
  w: number,
  size: number,
  weight = 400,
  lhRatio = 1.45,
): number {
  const font = makeFont(size, weight, rc.host.font);
  const lines = wrapText(rc.ctx, text, w, font);
  return lines.length * Math.round(size * lhRatio);
}

export function drawImagePlate(
  rc: RenderFrameContext,
  src: string,
  rect: Rect,
  opts?: {
    cover?: boolean;
    zoom?: number;
    panX?: number;
    panY?: number;
    label?: string;
    retryId?: string;
  },
): boolean {
  const { ctx, host } = rc;
  const imgRec = rc.getImage(src);

  ctx.save();
  ctx.fillStyle = '#09090b';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

  if (imgRec.status === 'loaded' && imgRec.image) {
    if (opts?.cover === false) {
      drawImageContain(
        ctx,
        imgRec.image,
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        opts?.zoom ?? 1,
        opts?.panX ?? 0,
        opts?.panY ?? 0,
      );
    } else {
      drawImageCover(
        ctx,
        imgRec.image,
        rect.x,
        rect.y,
        rect.w,
        rect.h,
        opts?.zoom ?? 1,
        opts?.panX ?? 0,
        opts?.panY ?? 0,
      );
    }
  } else if (imgRec.status === 'error') {
    ctx.strokeStyle = PALETTE.accentRed;
    ctx.lineWidth = 1;
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
    const isZh = rc.view.locale === 'zh-CN';
    ctx.font = makeFont(18, 500, host.font);
    ctx.fillStyle = PALETTE.inkMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      isZh ? '图像加载失败，已展开文字记录' : 'Image failed; text record expanded',
      rect.x + rect.w / 2,
      rect.y + rect.h / 2 - 20,
    );
    const retryRect: Rect = {
      x: rect.x + rect.w / 2 - 80,
      y: rect.y + rect.h / 2 + 6,
      w: 160,
      h: 44,
    };
    ctx.restore();
    drawActionBtn(
      rc,
      opts?.retryId ?? `media:${src}:retry`,
      retryRect,
      isZh ? '重试加载' : 'Retry image',
      () => rc.retryImage(src),
      { fontSize: 16 },
    );
    return true;
  } else {
    ctx.font = makeFont(16, 400, host.font);
    ctx.fillStyle = PALETTE.inkSecondary;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      rc.view.locale === 'zh-CN' ? '加载画面中…' : 'Loading plate…',
      rect.x + rect.w / 2,
      rect.y + rect.h / 2,
    );
  }

  ctx.strokeStyle = PALETTE.borderHairline;
  ctx.lineWidth = 1;
  ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);

  if (opts?.label) {
    ctx.fillStyle = 'rgba(0,0,0,0.78)';
    ctx.fillRect(rect.x, rect.y, rect.w, 30);
    ctx.font = makeFont(14, 500, host.font);
    ctx.fillStyle = PALETTE.inkPrimary;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(stripMarkup(opts.label), rect.x + 10, rect.y + 15);
  }
  ctx.restore();
  return false;
}

/**
 * Renders an honest CCTV keyframe sequence viewer (ZERO fake continuous video!).
 * - E03-A: clearly marked keyframe sequence (non-continuous), offers Auto-Step toggle
 * - E03-B: historical keyframes, NO play/pause/auto-step, labeled "未记录精确时刻"
 * - Transcript/summary collapsed by default, auto-expanded on media error with retry
 */
export function drawCctvModule(
  rc: RenderFrameContext,
  id: 'E03-A' | 'E03-B',
  x: number,
  y: number,
  w: number,
  imgH: number,
  st: CctvViewState,
): number {
  const { view, actions } = rc;
  const isZh = view.locale === 'zh-CN';
  const spec = DOUYIN_CCTV_SPECS[id];
  const frameIdx = Math.max(0, Math.min(spec.keyframes.length - 1, st.frameIndex));
  const kf = spec.keyframes[frameIdx]!;
  const isHist = spec.isHistorical;
  const item = view.pack.evidenceItems.find((e) => e.id === id)!;
  const ver = item.versions[0]!;

  let cy = y;
  const headLabel = isHist
    ? txt(
        'E03-B · 历史监控关键帧序列（未记录精确时刻）',
        'E03-B · Historical keyframes (no exact time)',
        view.locale,
      )
    : txt(
        'E03-A · 案发监控关键帧序列（非连续录像）',
        'E03-A · Incident keyframes (non-continuous)',
        view.locale,
      );
  cy = drawParagraph(
    rc,
    headLabel,
    x,
    cy,
    w,
    rc.edition === 'landscape' ? 16 : 18,
    PALETTE.inkPrimary,
    600,
    1.3,
  );
  cy += 6;

  const imgRect: Rect = { x, y: cy, w, h: imgH };
  rc.registerCctvRect(id, imgRect);
  const tsText =
    kf.timeSeconds !== null
      ? `${kf.indexLabel}/${spec.keyframes.length} · +${kf.timeSeconds.toFixed(1)}s`
      : `${kf.indexLabel}/${spec.keyframes.length} · ${txt('未记录精确时刻', 'Time unrecorded', view.locale)}`;
  const mediaFailed = drawImagePlate(rc, kf.src, imgRect, {
    cover: false,
    zoom: st.zoom,
    panX: st.panX,
    panY: st.panY,
    label: `${spec.cameraCode} · ${tsText}`,
    retryId: `cctv:${id}:retry`,
  });
  cy += imgH + 8;

  // Frame buttons + controls
  const btnH = rc.edition === 'landscape' ? 40 : 48;
  const gap = 6;
  const frameCount = spec.keyframes.length;
  const fw = Math.floor((w - gap * (frameCount - 1)) / frameCount);
  for (let i = 0; i < frameCount; i += 1) {
    drawActionBtn(
      rc,
      `cctv:frame:${id}:${i}`,
      { x: x + i * (fw + gap), y: cy, w: fw, h: btnH },
      `F${i + 1}`,
      () => actions.setCctvFrame(id, i),
      { active: i === frameIdx, fontSize: rc.edition === 'landscape' ? 15 : 18 },
    );
  }
  cy += btnH + 6;

  // Second control row: prev, next, zoom (+ auto-step ONLY for E03-A!)
  const cols = isHist ? 3 : 4;
  const cw = Math.floor((w - gap * (cols - 1)) / cols);
  drawActionBtn(
    rc,
    `cctv:prev:${id}`,
    { x, y: cy, w: cw, h: btnH },
    txt('上一帧', 'Prev', view.locale),
    () => actions.stepCctvFrame(id, -1),
    { fontSize: rc.edition === 'landscape' ? 15 : 17 },
  );
  drawActionBtn(
    rc,
    `cctv:next:${id}`,
    { x: x + cw + gap, y: cy, w: cw, h: btnH },
    txt('下一帧', 'Next', view.locale),
    () => actions.stepCctvFrame(id, 1),
    { fontSize: rc.edition === 'landscape' ? 15 : 17 },
  );
  drawActionBtn(
    rc,
    `cctv:zoom:${id}`,
    { x: x + 2 * (cw + gap), y: cy, w: cw, h: btnH },
    `${st.zoom}×`,
    () => actions.cycleCctvZoom(id),
    { active: st.zoom > 1, fontSize: rc.edition === 'landscape' ? 15 : 17 },
  );
  if (!isHist) {
    drawActionBtn(
      rc,
      `cctv:step:${id}`,
      { x: x + 3 * (cw + gap), y: cy, w: cw, h: btnH },
      st.autoStep
        ? txt('暂停翻帧', 'Pause step', view.locale)
        : txt('自动翻帧', 'Auto step', view.locale),
      () => actions.toggleCctvAutoStep(),
      { active: st.autoStep, fontSize: rc.edition === 'landscape' ? 14 : 16 },
    );
  }
  cy += btnH + 8;

  // Honest collapsible transcript toggle (auto-expanded when image fails!)
  const expanded = st.transcriptExpanded || mediaFailed;
  drawActionBtn(
    rc,
    `cctv:transcript:${id}`,
    { x, y: cy, w, h: btnH },
    expanded
      ? mediaFailed
        ? txt(
            '图像异常 · 等效文字记录已展开（点击收起）',
            'Image error · Transcript shown',
            view.locale,
          )
        : txt('收起等效文字记录', 'Hide equivalent transcript', view.locale)
      : txt(
          '展开等效文字记录（默认折叠避免剧透）',
          'Expand equivalent transcript',
          view.locale,
        ),
    () => actions.toggleCctvTranscript(id),
    { active: expanded, fontSize: rc.edition === 'landscape' ? 15 : 16 },
  );
  cy += btnH + 6;

  if (expanded) {
    const bodyText = isZh ? ver.body['zh-CN'] : ver.body['en-US'];
    const summaryText = isZh ? ver.summary['zh-CN'] : ver.summary['en-US'];
    const keyLines = ver.keyFields.map(
      (f) =>
        `${isZh ? f.label['zh-CN'] : f.label['en-US']}: ${isZh ? f.value['zh-CN'] : f.value['en-US']}`,
    );
    const fullText = [summaryText, bodyText, ...keyLines].join('\n');
    const pad = 12;
    const textH = measureParagraphHeight(
      rc,
      fullText,
      w - pad * 2,
      rc.edition === 'landscape' ? 14 : 16,
      400,
      1.42,
    );
    drawPanelBox(
      rc.ctx,
      { x, y: cy, w, h: textH + pad * 2 },
      { accentLeft: mediaFailed },
    );
    drawParagraph(
      rc,
      fullText,
      x + pad,
      cy + pad,
      w - pad * 2,
      rc.edition === 'landscape' ? 14 : 16,
      PALETTE.inkMuted,
      400,
      1.42,
    );
    cy += textH + pad * 2 + 8;
  }

  return cy;
}

/**
 * Interactive physiological telemetry oscilloscope chart (E05-A).
 */
export function drawTelemetryChart(
  rc: RenderFrameContext,
  rect: Rect,
  selectedId: TelemetryCpId | null,
): void {
  const { ctx, host, actions, view } = rc;
  drawPanelBox(ctx, rect, { fill: '#050507' });

  // Horizontal grid lines
  ctx.save();
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i += 1) {
    const gy = rect.y + (rect.h * i) / 4;
    ctx.beginPath();
    ctx.moveTo(rect.x + 12, gy);
    ctx.lineTo(rect.x + rect.w - 12, gy);
    ctx.stroke();
  }

  // Curve line
  const pts = TELEMETRY_POINTS.map((p) => ({
    ...p,
    px: rect.x + 28 + p.normX * (rect.w - 56),
    py: rect.y + 24 + p.normY * (rect.h - 68),
  }));
  ctx.strokeStyle = PALETTE.inkPrimary;
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach((p, idx) => {
    if (idx === 0) ctx.moveTo(p.px, p.py);
    else ctx.lineTo(p.px, p.py);
  });
  ctx.stroke();

  // Dropout dashed tail
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = PALETTE.inkSecondary;
  ctx.beginPath();
  ctx.moveTo(pts[2]!.px, pts[2]!.py);
  ctx.lineTo(pts[3]!.px, pts[3]!.py);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Interactive checkpoint nodes
  for (const p of pts) {
    const active = selectedId === p.id;
    const hitSize = rc.edition === 'landscape' ? 42 : 52;
    const nr: Rect = {
      x: p.px - hitSize / 2,
      y: p.py - hitSize / 2,
      w: hitSize,
      h: hitSize,
    };
    ctx.save();
    ctx.fillStyle = p.isAnomaly || active ? PALETTE.accentRed : '#000000';
    ctx.fillRect(p.px - 9, p.py - 9, 18, 18);
    ctx.strokeStyle = active
      ? '#ffffff'
      : p.isAnomaly
        ? PALETTE.accentRed
        : PALETTE.inkPrimary;
    ctx.lineWidth = active ? 2 : 1.5;
    ctx.strokeRect(p.px - 9, p.py - 9, 18, 18);
    ctx.font = makeFont(
      rc.edition === 'landscape' ? 13 : 15,
      active ? 600 : 450,
      host.font,
    );
    ctx.fillStyle = active ? '#ffffff' : PALETTE.inkMuted;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(p.time, p.px, rect.y + rect.h - 28);
    ctx.restore();
    rc.addHit(`med:cp:${p.id}`, nr, () => actions.selectTelemetryPoint(p.id));
  }

  ctx.save();
  ctx.font = makeFont(13, 500, host.font);
  ctx.fillStyle = PALETTE.inkSecondary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(
    view.locale === 'zh-CN'
      ? 'E05-A 生理监测曲线（点选节点查看）'
      : 'E05-A TELEMETRY (TAP NODE)',
    rect.x + 12,
    rect.y + 8,
  );
  ctx.restore();
}
