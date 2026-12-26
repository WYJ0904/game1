// 《裂痕档案》/ Case Fracture — 推荐流 Feed 场景
// 严格遵守抖音容器规范与 DESIGN.md：
//   - 仅支持独立单击（禁止双击、快速连击、拖动、滑动、长按）
//   - 全部可点区域 >= 88×88 设计尺寸，遵守 safeArea 与 avoidAreas
//   - 零圆角（0px）、零阴影（无 shadowBlur）、纯黑背景 + 冷灰 + Rosso Corsa #da291c 主按钮
//   - 公开无剧透：仅展示第001案标题、钩子与初始 3 份开放档案预览

import { EDITION } from '../edition.js';

const IS_LANDSCAPE_DETAIL = EDITION === 'landscape';
const TAP_SLOP = 22;
const TAP_TIME = 750;
const MIN_HIT = 88;

const PREVIEW_DOSSIERS = [
  {
    code: 'E01-A',
    title: '接警记录与案情摘要',
    meta: '警方接警中心与初查档案 · 约 21:20',
  },
  {
    code: 'E02-A',
    title: '伤情与死亡时间区间鉴定',
    meta: '法医鉴定中心 · 次日 02:10',
  },
  {
    code: 'E03-A',
    title: '案发当晚电梯监控关键帧序列',
    meta: '大楼物业电梯监控系统 · 约 21:10（非连续录像）',
  },
];

export function createScene() {
  let app = null;
  let heroImg = null;
  let heroLoaded = false;
  let heroError = false;
  let press = null;
  let pulse = 0;

  function loadHero() {
    if (heroImg || heroError) return;
    try {
      const img =
        typeof dy !== 'undefined' && typeof dy.createImage === 'function'
          ? dy.createImage()
          : new Image();
      img.onload = function () {
        heroLoaded = true;
        heroImg = img;
        app?.invalidate();
      };
      img.onerror = function () {
        heroError = true;
        app?.invalidate();
      };
      img.src = 'assets/hero-opening.jpg';
      heroImg = img;
    } catch {
      heroError = true;
    }
  }

  function layoutMetrics() {
    const safe = app.safe || app.box;
    const safeW = safe.right - safe.left;
    const safeH = safe.bottom - safe.top;
    const placeHit = (opts) => app.placeCenteredHitbox(opts);

    const entryBox = placeHit({
      width: Math.min(360, safeW - 12),
      height: 88,
      preferredY: safe.bottom - 44 - 38,
      hardMinWidth: 168,
      minHeight: MIN_HIT,
      bottomGap: 36,
    });

    const cardBox = placeHit({
      width: Math.min(460, safeW - 12),
      height: 118,
      preferredY: entryBox.y - 84,
      hardMinWidth: 200,
      minHeight: MIN_HIT,
      bottomGap: Math.max(24, safe.bottom - entryBox.y + 18),
    });

    const titleBand = app.centeredBand(safe.top + safeH * 0.08, cardBox.y - 24);
    return {
      safe,
      titleBand,
      cardBox,
      entryBox,
      kickerY: safe.top + safeH * 0.14,
      titleY: safe.top + safeH * 0.25,
      hookY: safe.top + safeH * 0.39,
    };
  }

  function inRect(p, r) {
    return p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height;
  }

  function drawCover(ctx, img, cw, ch) {
    const iw = img.width || 0;
    const ih = img.height || 0;
    if (!(iw > 0 && ih > 0)) return;
    const ia = iw / ih;
    const ca = cw / ch;
    let sw = iw;
    let sh = ih;
    if (ia > ca) {
      sh = ih;
      sw = ih * ca;
    } else {
      sw = iw;
      sh = iw / ca;
    }
    ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, cw, ch);
  }

  return {
    mount(host) {
      app = host;
      loadHero();
      host.invalidate();
    },
    unmount() {
      press = null;
      app = null;
    },
    cancelPress() {
      press = null;
    },
    onLayout() {
      app?.invalidate();
    },
    update(dt) {
      if (pulse > 0) {
        pulse = Math.max(0, pulse - dt * 3.5);
        return true;
      }
      return false;
    },
    onPointer(type, p, e) {
      if (!app || !app.box) return null;
      const m = layoutMetrics();
      if (type === 'pointerdown') {
        const hit = inRect(p, m.entryBox)
          ? 'entry'
          : inRect(p, m.cardBox)
            ? 'preview'
            : null;
        if (hit) {
          press = { id: e.pointerId, x: p.x, y: p.y, t: performance.now(), hit };
          app.invalidate();
        }
        return null;
      }
      if (!press || e.pointerId !== press.id) return null;
      if (type === 'pointercancel') {
        press = null;
        app.invalidate();
        return null;
      }
      if (type === 'pointermove') {
        if (Math.hypot(p.x - press.x, p.y - press.y) > TAP_SLOP) {
          press = null;
          app.invalidate();
        }
        return null;
      }
      if (type === 'pointerup') {
        const held = performance.now() - press.t;
        const hit = press.hit;
        const moved = Math.hypot(p.x - press.x, p.y - press.y);
        press = null;
        if (held > TAP_TIME || moved > TAP_SLOP) return null;
        if (hit === 'preview' && inRect(p, m.cardBox)) {
          app.store.previewIndex = (app.store.previewIndex + 1) % PREVIEW_DOSSIERS.length;
          pulse = 1;
          app.vibrate?.();
          app.invalidate();
          return null;
        }
        if (hit === 'entry' && inRect(p, m.entryBox)) {
          app.vibrate?.();
          return 'enter-detail';
        }
      }
      return null;
    },
    render(ctx) {
      if (!app) return;
      const cw = ctx.canvas.width;
      const ch = ctx.canvas.height;
      const font = app.font;

      // Full-bleed pure black canvas + hero plate
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, cw, ch);

      if (heroLoaded && heroImg && !heroError) {
        drawCover(ctx, heroImg, cw, ch);
        // Dark cinema reading scrim (zero shadows/blur, pure legibility)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
        ctx.fillRect(0, 0, cw, ch);
      }

      if (!app.box) return;
      app.applyDesignTransform(ctx);
      const m = layoutMetrics();
      const bandW = Math.max(220, m.titleBand.width - 12);
      const cx = m.titleBand.cx;

      // Kicker
      ctx.fillStyle = '#a7a7a7';
      app.drawFittedText(
        ctx,
        IS_LANDSCAPE_DETAIL ? '第001案 · 横屏电影版（建议横持）' : '第001案 · 最后的指令',
        cx,
        m.kickerY,
        bandW,
        44,
        {
          fontSize: 22,
          minFontSize: 16,
          fontWeight: 450,
          fontFamily: font,
          maxLines: 1,
        },
      );

      // Display Title (Runway weight 400-500, crisp monochrome)
      ctx.fillStyle = '#ffffff';
      app.drawFittedText(ctx, '裂痕档案', cx, m.titleY, bandW, 120, {
        fontSize: 82,
        minFontSize: 48,
        fontWeight: 400,
        fontFamily: font,
        maxLines: 1,
      });

      // Subtle hairline rule under title
      ctx.fillStyle = '#da291c';
      ctx.fillRect(cx - 28, m.titleY + 56, 56, 2);

      // Spoiler-free hook
      ctx.fillStyle = '#c9ccd1';
      app.drawFittedText(
        ctx,
        '嫌疑人认罪了。证据似乎也全都吻合。你会就此结案吗？',
        cx,
        m.hookY,
        bandW,
        110,
        {
          fontSize: 28,
          minFontSize: 18,
          fontWeight: 400,
          fontFamily: font,
          maxLines: 3,
          lineHeight: 1.4,
        },
      );

      // Single-tap opening dossier preview switcher (0px flat line box, no rounded pills!)
      const activeIdx = app.store.previewIndex % PREVIEW_DOSSIERS.length;
      const dossier = PREVIEW_DOSSIERS[activeIdx];
      const c = m.cardBox;
      ctx.fillStyle =
        press?.hit === 'preview' ? 'rgba(26, 26, 26, 0.96)' : 'rgba(10, 10, 10, 0.84)';
      ctx.fillRect(c.x, c.y, c.width, c.height);
      ctx.strokeStyle = pulse > 0.1 ? '#ffffff' : '#27272a';
      ctx.lineWidth = 1;
      ctx.strokeRect(c.x + 0.5, c.y + 0.5, c.width - 1, c.height - 1);
      ctx.fillStyle = '#c9ccd1';
      ctx.fillRect(c.x, c.y, 3, c.height);

      ctx.fillStyle = '#767d88';
      app.drawFittedText(
        ctx,
        `初始开放档案 ${activeIdx + 1}/3 · ${dossier.code}（点按切换）`,
        c.cx,
        c.y + 28,
        c.width - 28,
        28,
        { fontSize: 17, minFontSize: 12, fontWeight: 500, fontFamily: font, maxLines: 1 },
      );
      ctx.fillStyle = '#ffffff';
      app.drawFittedText(ctx, dossier.title, c.cx, c.y + 62, c.width - 28, 34, {
        fontSize: 24,
        minFontSize: 16,
        fontWeight: 450,
        fontFamily: font,
        maxLines: 1,
      });
      ctx.fillStyle = '#a7a7a7';
      app.drawFittedText(ctx, dossier.meta, c.cx, c.y + 94, c.width - 28, 24, {
        fontSize: 15,
        minFontSize: 11,
        fontWeight: 400,
        fontFamily: font,
        maxLines: 1,
      });

      // Single primary solid 0px Rosso Corsa CTA button -> dy.enterDetail()
      const e = m.entryBox;
      ctx.fillStyle = press?.hit === 'entry' ? '#b01e0a' : '#da291c';
      ctx.fillRect(e.x, e.y, e.width, e.height);
      ctx.fillStyle = '#ffffff';
      app.drawFittedText(
        ctx,
        IS_LANDSCAPE_DETAIL ? '进入横屏调查' : '进入调查',
        e.cx,
        e.cy,
        e.width - 24,
        e.height - 16,
        {
          fontSize: 32,
          minFontSize: 22,
          fontWeight: 600,
          fontFamily: font,
          maxLines: 1,
        },
      );
    },
  };
}
