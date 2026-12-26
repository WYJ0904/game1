import {
  getVisibleCeoInterviewNodes,
  getVisibleLawyerInterviewNodes,
  getVisiblePartnerInterviewNodes,
} from '@/modules/workbench/selectors';
import {
  available as fxAvailable,
  has as fxHas,
  ready as fxReady,
} from '@/pages/forensics/caseBridge';
import {
  fragmentIds,
  fragments,
  reconstructed,
  slots,
  type Theory,
} from '@/pages/forensics/investigation';
import {
  entries as auditEntries,
  queryRecords,
  times as auditTimes,
} from '@/pages/forensics/records';
import { drawFloorplanSchematic, type Rect } from '../canvasUi';
import {
  DOUYIN_CORRIDOR_MEDIA,
  DOUYIN_DESK_MEDIA,
  DOUYIN_HERO_MEDIA,
  DOUYIN_STREET_MEDIA,
} from '../mediaMap';
import {
  PALETTE,
  drawActionBtn,
  drawCctvModule,
  drawHairline,
  drawImagePlate,
  drawPanelBox,
  drawParagraph,
  drawTelemetryChart,
  makeFont,
  measureParagraphHeight,
  txt,
} from './drawHelpers';
import {
  FIRST_HALF_ACTS,
  getLeadLabel,
  getStageProgressSummary,
  renderNoticeBanner,
  renderReportSurface,
  renderToolsDrawerContent,
} from './renderShared';
import {
  AUDIT_FILTER_CHIPS,
  LAWYER_CONTACTS,
  MAINTENANCE_ORDERS,
  MEDICAL_RULES,
  OPENING_BEATS,
  PRESET_THEORY_NOTES,
  ROBIN_PRESENT_CARDS,
  SCENE_HOTSPOTS,
  SCENE_SORT_STATEMENTS,
  SLOT_LABELS,
  TELEMETRY_POINTS,
  type TelemetryCpId,
} from './sceneData';
import type { ForensicsViewId, RenderFrameContext } from './types';

function drawLandscapeChrome(rc: RenderFrameContext): number {
  const { ctx, host, view, actions, viewport } = rc;
  const x = viewport.x;
  const y = viewport.y;
  const w = viewport.w;
  const barH = 54;

  ctx.save();
  ctx.fillStyle = PALETTE.bgCanvas;
  ctx.fillRect(0, 0, host.W, y + barH + 2);
  ctx.restore();

  ctx.save();
  ctx.font = makeFont(22, 500, host.font);
  ctx.fillStyle = PALETTE.inkPrimary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt('裂痕档案', 'CASE FRACTURE', view.locale), x, y + barH / 2);
  ctx.font = makeFont(13, 400, host.font);
  ctx.fillStyle = PALETTE.inkSecondary;
  ctx.fillText(getStageProgressSummary(rc), x + 116, y + barH / 2 + 1);
  ctx.restore();

  // Center inline navigation rail
  const navX = x + 230;
  const navRight = x + w - 210;
  const navW = Math.max(300, navRight - navX);
  const gap = 4;

  if (view.surface === 'forensics') {
    const items: Array<{ id: ForensicsViewId; label: string }> = [
      { id: 'opening', label: txt('初始假说', 'Theory', view.locale) },
      { id: 'timeline', label: txt('时间线重建', 'Chronology', view.locale) },
      { id: 'interview', label: txt('访谈 Daniel', 'Daniel', view.locale) },
      { id: 'audit', label: txt('系统审计', 'Audit', view.locale) },
      { id: 'chain', label: txt('因果复演', 'Causality', view.locale) },
      { id: 'truth', label: txt('结案报告', 'Report', view.locale) },
    ];
    const iw = Math.floor((navW - gap * (items.length - 1)) / items.length);
    items.forEach((it, i) => {
      drawActionBtn(
        rc,
        `fx:nav:${it.id}`,
        { x: navX + i * (iw + gap), y: y + 8, w: iw, h: 38 },
        it.label,
        () => actions.setForensicsView(it.id),
        { active: view.forensicsView === it.id, fontSize: 15, sticky: true },
      );
    });
  } else if (view.surface === 'report') {
    drawActionBtn(
      rc,
      'report:nav-back',
      { x: navX, y: y + 8, w: 180, h: 38 },
      txt('← 返回调查', '← Back', view.locale),
      () => actions.closeReport(),
      { fontSize: 15, sticky: true },
    );
  } else {
    const iw = Math.floor(
      (navW - gap * (FIRST_HALF_ACTS.length - 1)) / FIRST_HALF_ACTS.length,
    );
    FIRST_HALF_ACTS.forEach((a, i) => {
      const unlocked =
        a.id === 'opening' ||
        a.id === 'scene' ||
        a.id === 'cctv' ||
        a.id === 'interrogation' ||
        ((a.id === 'medical' || a.id === 'lawyer') &&
          view.state.progress.resolvedTriggerIds.includes('T02')) ||
        (a.id === 'handoff' &&
          (view.state.progress.resolvedTriggerIds.includes('T02') ||
            view.state.progress.resolvedTriggerIds.includes('T07')));
      drawActionBtn(
        rc,
        `act:${a.id}`,
        { x: navX + i * (iw + gap), y: y + 8, w: iw, h: 38 },
        txt(a.zh, a.en, view.locale),
        () => actions.setAct(a.id),
        { active: view.act === a.id, disabled: !unlocked, fontSize: 15, sticky: true },
      );
    });
  }

  drawActionBtn(
    rc,
    'chrome:tools',
    { x: x + w - 190, y: y + 8, w: 102, h: 38 },
    view.toolsOpen
      ? txt('收起工具', 'Close', view.locale)
      : txt('卷宗工具', 'Tools', view.locale),
    () => actions.toggleTools(),
    { active: view.toolsOpen, fontSize: 15, sticky: true },
  );
  drawActionBtn(
    rc,
    'chrome:locale',
    { x: x + w - 80, y: y + 8, w: 80, h: 38 },
    view.locale === 'zh-CN' ? 'EN' : '中文',
    () => actions.toggleLocale(),
    { fontSize: 15, sticky: true },
  );
  drawHairline(ctx, x, y + barH, w);
  return barH + 14;
}

export function renderLandscapeFrame(rc: RenderFrameContext): number {
  const { viewport, view, scrollY, ctx, actions } = rc;
  const headerH = 68;
  const x = viewport.x;
  const w = viewport.w;
  const isZh = view.locale === 'zh-CN';
  const colGap = 24;
  let cy = viewport.y + headerH - scrollY;

  cy = renderNoticeBanner(rc, x, cy, w);

  if (view.toolsOpen) {
    cy = renderToolsDrawerContent(rc, x, cy, w);
  } else if (view.surface === 'report') {
    cy = renderReportSurface(rc, x, cy, w);
  } else if (view.surface === 'forensics') {
    cy = renderLandscapeForensics(rc, x, cy, w);
  } else {
    switch (view.act) {
      case 'opening': {
        const beat = OPENING_BEATS[view.openingBeat] ?? OPENING_BEATS[0]!;
        const leftW = Math.floor(w * 0.48);
        const rightX = x + leftW + colGap;
        const rightW = w - leftW - colGap;
        let ly = cy + 28;
        ly = drawParagraph(
          rc,
          `${beat.index} · ${isZh ? beat.kicker['zh-CN'] : beat.kicker['en-US']}`,
          x,
          ly,
          leftW,
          15,
          PALETTE.accentRed,
          600,
        );
        ly += 12;
        ly = drawParagraph(
          rc,
          isZh ? beat.title['zh-CN'] : beat.title['en-US'],
          x,
          ly,
          leftW,
          38,
          PALETTE.inkPrimary,
          450,
          1.25,
        );
        ly += 16;
        ly = drawParagraph(
          rc,
          isZh ? beat.body['zh-CN'] : beat.body['en-US'],
          x,
          ly,
          leftW,
          19,
          PALETTE.inkMuted,
          400,
          1.55,
        );
        ly += 34;
        const bw = Math.floor((leftW - 12) / 2);
        if (view.openingBeat === 0) {
          drawActionBtn(
            rc,
            'opening:next',
            { x, y: ly, w: bw, h: 52 },
            txt('继续简报', 'Next Beat', view.locale),
            () => actions.setOpeningBeat(1),
            { primary: true, fontSize: 18 },
          );
          drawActionBtn(
            rc,
            'opening:enter',
            { x: x + bw + 12, y: ly, w: bw, h: 52 },
            txt('直接进入现场', 'Enter Office', view.locale),
            () => actions.enterCrimeScene(),
            { fontSize: 18 },
          );
        } else {
          drawActionBtn(
            rc,
            'opening:enter',
            { x, y: ly, w: leftW, h: 54 },
            txt('进入 CTO 办公室现场 →', 'Enter CTO Office →', view.locale),
            () => actions.enterCrimeScene(),
            { primary: true, fontSize: 19 },
          );
        }
        drawImagePlate(
          rc,
          DOUYIN_HERO_MEDIA.src,
          { x: rightX, y: cy, w: rightW, h: 520 },
          { cover: true },
        );
        cy = Math.max(ly + 72, cy + 540);
        break;
      }

      case 'scene': {
        const leftW = Math.floor(w * 0.48);
        const rightX = x + leftW + colGap;
        const rightW = w - leftW - colGap;
        let ly = cy;
        ly = drawParagraph(
          rc,
          txt(
            '01 · CTO 办公室平面勘查（非血腥示意）',
            '01 · CTO Office Schematic',
            view.locale,
          ),
          x,
          ly,
          leftW,
          20,
          PALETTE.inkPrimary,
          500,
        );
        ly += 10;
        const fpRect: Rect = { x, y: ly, w: leftW, h: 256 };
        const hotspots = drawFloorplanSchematic(
          ctx,
          fpRect,
          view.selectedZone === 'desk'
            ? 'E01-A'
            : view.selectedZone === 'glass'
              ? 'E01-B'
              : view.selectedZone === 'position'
                ? 'E02-A'
                : 'E03-A',
          rc.host.font,
          view.locale,
        );
        const zMap = {
          'E01-A': 'desk',
          'E01-B': 'glass',
          'E02-A': 'position',
          'E03-A': 'elevator',
        } as const;
        for (const hs of hotspots) {
          rc.addHit(`scene:zone:${zMap[hs.itemId]}`, hs.rect, () =>
            actions.selectZone(zMap[hs.itemId]),
          );
        }
        ly += 268;
        const spot =
          SCENE_HOTSPOTS.find((s) => s.id === view.selectedZone) ?? SCENE_HOTSPOTS[0]!;
        const sH = measureParagraphHeight(
          rc,
          isZh ? spot.observation['zh-CN'] : spot.observation['en-US'],
          leftW - 24,
          16,
          400,
          1.42,
        );
        drawPanelBox(ctx, { x, y: ly, w: leftW, h: sH + 54 }, { accentLeft: true });
        drawParagraph(
          rc,
          `${spot.indexLabel} · ${isZh ? spot.title['zh-CN'] : spot.title['en-US']}`,
          x + 12,
          ly + 10,
          leftW - 24,
          17,
          PALETTE.inkPrimary,
          600,
        );
        drawParagraph(
          rc,
          isZh ? spot.observation['zh-CN'] : spot.observation['en-US'],
          x + 12,
          ly + 38,
          leftW - 24,
          16,
          PALETTE.inkMuted,
          400,
          1.42,
        );
        ly += sH + 70;

        let ry = cy;
        ry = drawParagraph(
          rc,
          txt(
            '区分客观事实与警方未证实推测',
            'Sort Observed Facts vs Theories',
            view.locale,
          ),
          rightX,
          ry,
          rightW,
          20,
          PALETTE.inkPrimary,
          500,
        );
        ry += 10;
        for (const st of SCENE_SORT_STATEMENTS) {
          const text = isZh ? st.text['zh-CN'] : st.text['en-US'];
          const ans = view.sortAnswers[st.id];
          const wrong = view.sortSubmitted && ans !== st.correctKind;
          const th = measureParagraphHeight(rc, text, rightW - 24, 16, 400, 1.38);
          const cardH = th + 64 + (wrong ? 36 : 0);
          drawPanelBox(
            ctx,
            { x: rightX, y: ry, w: rightW, h: cardH },
            { border: wrong ? PALETTE.accentRed : PALETTE.borderHairline },
          );
          drawParagraph(
            rc,
            `[${st.sourceRef}] ${text}`,
            rightX + 12,
            ry + 8,
            rightW - 24,
            16,
            PALETTE.inkPrimary,
            400,
            1.38,
          );
          const bw = Math.floor((rightW - 34) / 2);
          drawActionBtn(
            rc,
            `sort:${st.id}:fact`,
            { x: rightX + 12, y: ry + th + 16, w: bw, h: 38 },
            txt('客观事实', 'Fact', view.locale),
            () => actions.answerSort(st.id, 'fact'),
            { active: ans === 'fact', fontSize: 15 },
          );
          drawActionBtn(
            rc,
            `sort:${st.id}:hypothesis`,
            { x: rightX + 22 + bw, y: ry + th + 16, w: bw, h: 38 },
            txt('待检推测', 'Theory', view.locale),
            () => actions.answerSort(st.id, 'hypothesis'),
            { active: ans === 'hypothesis', fontSize: 15 },
          );
          if (wrong) {
            drawParagraph(
              rc,
              isZh ? st.correctionNote['zh-CN'] : st.correctionNote['en-US'],
              rightX + 12,
              ry + th + 60,
              rightW - 24,
              13,
              PALETTE.accentRed,
              400,
              1.3,
            );
          }
          ry += cardH + 8;
        }
        const half = Math.floor((rightW - 10) / 2);
        drawActionBtn(
          rc,
          'sort:submit',
          { x: rightX, y: ry, w: half, h: 48 },
          txt('核验分类', 'Verify Sort', view.locale),
          () => actions.submitSortCheck(),
          { primary: !view.sceneFindings.sceneReviewComplete, fontSize: 17 },
        );
        drawActionBtn(
          rc,
          'scene:go-cctv',
          { x: rightX + half + 10, y: ry, w: half, h: 48 },
          txt('前往电梯监控 →', 'Go to CCTV →', view.locale),
          () => actions.setAct('cctv'),
          { primary: view.sceneFindings.sceneReviewComplete, fontSize: 17 },
        );
        cy = Math.max(ly, ry + 64);
        break;
      }

      case 'cctv': {
        // Landscape shines with TRUE SIDE-BY-SIDE dual monitor comparison!
        const halfW = Math.floor((w - colGap) / 2);
        const yA = drawCctvModule(rc, 'E03-A', x, cy, halfW, 210, view.cctvA);
        const yB = drawCctvModule(
          rc,
          'E03-B',
          x + halfW + colGap,
          cy,
          halfW,
          210,
          view.cctvB,
        );
        cy = Math.max(yA, yB) + 8;
        const hasT01 = view.state.progress.resolvedTriggerIds.includes('T01');
        const bw = Math.floor((w - 20) / 3);
        drawActionBtn(
          rc,
          'cctv:mark-t01',
          { x, y: cy, w: bw, h: 50 },
          hasT01
            ? txt('✓ 已建立身份联系假说', '✓ Link Logged', view.locale)
            : txt('建立动作相似联系假说', 'Mark Gesture Hypothesis', view.locale),
          () => actions.markCctvIdentityHypothesis(),
          { active: hasT01, primary: !hasT01, fontSize: 17 },
        );
        drawActionBtn(
          rc,
          'cctv:sync-log',
          { x: x + bw + 10, y: cy, w: bw, h: 50 },
          view.sceneFindings.cctvLogSynced
            ? txt('✓ 时钟日志已校对', '✓ Clock Synced', view.locale)
            : txt('同步校对时钟日志 (E03-C)', 'Sync Clock Log (E03-C)', view.locale),
          () => actions.syncCctvLog(),
          { active: view.sceneFindings.cctvLogSynced, fontSize: 16 },
        );
        drawActionBtn(
          rc,
          'cctv:go-robin',
          { x: x + 2 * (bw + 10), y: cy, w: bw, h: 50 },
          txt('前往询问伴侣 Robin →', 'Interview Robin →', view.locale),
          () => actions.setAct('interrogation'),
          { primary: hasT01 && view.sceneFindings.cctvLogSynced, fontSize: 17 },
        );
        cy += 68;
        break;
      }

      case 'interrogation': {
        const hasT02 = view.state.progress.resolvedTriggerIds.includes('T02');
        const hasT05 = view.state.progress.resolvedTriggerIds.includes('T05');
        const canAlt = view.state.progress.unlockedPortraitAssetIds.includes(
          'ASSET-CHAR-ROBIN-PRIVATE',
        );
        const leftW = 360;
        const rightX = x + leftW + colGap;
        const rightW = w - leftW - colGap;

        const portraitSrc = rc.getPortraitSrc(
          view.robinPortrait === 'private' && canAlt
            ? 'ASSET-CHAR-ROBIN-PRIVATE'
            : 'ASSET-CHAR-ROBIN-PUBLIC',
        );
        if (portraitSrc) {
          drawImagePlate(
            rc,
            portraitSrc,
            { x, y: cy, w: leftW, h: 410 },
            { cover: true },
          );
        }
        let ly = cy + 422;
        if (canAlt) {
          drawActionBtn(
            rc,
            'robin:portrait',
            { x, y: ly, w: leftW, h: 42 },
            view.robinPortrait === 'private'
              ? txt('切回公开外观', 'Public look', view.locale)
              : txt('切换补充外观', 'Alternate look', view.locale),
            () => actions.toggleRobinPortrait(),
            { fontSize: 15 },
          );
          ly += 50;
        }
        drawActionBtn(
          rc,
          'robin:tray-toggle',
          { x, y: ly, w: leftW, h: 48 },
          txt('呈递证据质证', 'Present Evidence', view.locale),
          () => actions.toggleRobinTray(),
          { primary: !view.robinTrayOpen && !hasT05, fontSize: 17 },
        );
        ly += 60;

        let ry = cy;
        ry = drawParagraph(
          rc,
          txt(
            '03 · 伴侣访谈 · Robin Hale',
            '03 · Partner Interview · Robin Hale',
            view.locale,
          ),
          rightX,
          ry,
          rightW,
          22,
          PALETTE.inkPrimary,
          500,
        );
        ry += 8;
        const nodes = getVisiblePartnerInterviewNodes(
          view.state.progress,
          view.robinAsked,
        );
        const cur = nodes.find((n) => n.id === view.robinTopic) ?? nodes[0]!;
        const reply = isZh ? cur.partnerReply['zh-CN'] : cur.partnerReply['en-US'];
        const rh = measureParagraphHeight(rc, reply, rightW - 28, 17, 400, 1.48);
        drawPanelBox(
          ctx,
          { x: rightX, y: ry, w: rightW, h: rh + 50 },
          { accentLeft: true },
        );
        drawParagraph(
          rc,
          isZh ? cur.topicLabel['zh-CN'] : cur.topicLabel['en-US'],
          rightX + 14,
          ry + 8,
          rightW - 28,
          14,
          PALETTE.inkSecondary,
          600,
        );
        drawParagraph(
          rc,
          reply,
          rightX + 14,
          ry + 32,
          rightW - 28,
          17,
          PALETTE.inkPrimary,
          400,
          1.48,
        );
        ry += rh + 62;

        const tCols = 2;
        const tw = Math.floor((rightW - 10) / tCols);
        nodes.forEach((n, i) => {
          const col = i % tCols;
          const row = Math.floor(i / tCols);
          drawActionBtn(
            rc,
            `robin:topic:${n.id}`,
            { x: rightX + col * (tw + 10), y: ry + row * 48, w: tw, h: 42 },
            isZh ? n.topicLabel['zh-CN'] : n.topicLabel['en-US'],
            () => actions.selectRobinTopic(n.id),
            { active: n.id === cur.id, fontSize: 15 },
          );
        });
        ry += Math.ceil(nodes.length / tCols) * 48 + 10;

        if (view.robinTrayOpen) {
          ROBIN_PRESENT_CARDS.forEach((card, i) => {
            const unlocked =
              (!card.requiresLogSync || view.sceneFindings.cctvLogSynced) &&
              (!card.requiresItem ||
                view.state.progress.unlockedItemIds.includes(card.requiresItem));
            const col = i % 2;
            const row = Math.floor(i / 2);
            drawActionBtn(
              rc,
              `robin:card:${card.itemId}`,
              { x: rightX + col * (tw + 10), y: ry + row * 46, w: tw, h: 40 },
              `${card.code} · ${isZh ? card.title['zh-CN'] : card.title['en-US']}${unlocked ? '' : ' (待解锁)'}`,
              () => actions.selectRobinEvidence(card.itemId),
              {
                active: view.robinPresentItem === card.itemId,
                disabled: !unlocked,
                fontSize: 14,
              },
            );
          });
          ry += Math.ceil(ROBIN_PRESENT_CARDS.length / 2) * 46 + 8;
          drawActionBtn(
            rc,
            'robin:present',
            { x: rightX, y: ry, w: 260, h: 46 },
            txt('确认呈递并质证', 'Present & Confront', view.locale),
            () => actions.presentRobinEvidence(),
            { primary: true, fontSize: 16 },
          );
          ry += 58;
        }

        if (hasT02) {
          const bw = Math.floor((rightW - 16) / 3);
          drawActionBtn(
            rc,
            'robin:go-med',
            { x: rightX, y: ry, w: bw, h: 46 },
            txt('医学研究线 →', 'Medical →', view.locale),
            () => actions.setAct('medical'),
            { primary: !hasT05, fontSize: 15 },
          );
          drawActionBtn(
            rc,
            'robin:go-law',
            { x: rightX + bw + 8, y: ry, w: bw, h: 46 },
            txt('律师动机线 →', 'Lawyer →', view.locale),
            () => actions.setAct('lawyer'),
            { fontSize: 15 },
          );
          drawActionBtn(
            rc,
            'robin:go-early',
            { x: rightX + 2 * (bw + 8), y: ry, w: bw, h: 46 },
            txt('提前系统审计', 'Early Audit', view.locale),
            () => actions.enterForensics(true),
            { fontSize: 15 },
          );
          ry += 60;
        }
        cy = Math.max(ly, ry);
        break;
      }

      case 'medical': {
        const hasT03 = view.state.progress.resolvedTriggerIds.includes('T03');
        const hasT04 = view.state.progress.resolvedTriggerIds.includes('T04');
        const leftW = Math.floor(w * 0.48);
        const rightX = x + leftW + colGap;
        const rightW = w - leftW - colGap;
        const selectedCp = (view.sceneFindings.selectedTelemetryCheckpointId ??
          'CP-2040') as TelemetryCpId;

        let ly = cy;
        ly = drawParagraph(
          rc,
          txt(
            '04 · 生理监测曲线与法医复核',
            '04 · Telemetry & Timing Review',
            view.locale,
          ),
          x,
          ly,
          leftW,
          20,
          PALETTE.inkPrimary,
          500,
        );
        ly += 10;
        drawTelemetryChart(rc, { x, y: ly, w: leftW, h: 250 }, selectedCp);
        ly += 262;
        const cp =
          TELEMETRY_POINTS.find((p) => p.id === selectedCp) ?? TELEMETRY_POINTS[0]!;
        const cpNote = isZh ? cp.note['zh-CN'] : cp.note['en-US'];
        const ch = measureParagraphHeight(rc, cpNote, leftW - 24, 15, 400, 1.4);
        drawPanelBox(
          ctx,
          { x, y: ly, w: leftW, h: ch + 46 },
          { accentLeft: cp.isAnomaly },
        );
        drawParagraph(
          rc,
          isZh ? cp.label['zh-CN'] : cp.label['en-US'],
          x + 12,
          ly + 8,
          leftW - 24,
          16,
          PALETTE.inkPrimary,
          600,
        );
        drawParagraph(
          rc,
          cpNote,
          x + 12,
          ly + 32,
          leftW - 24,
          15,
          PALETTE.inkMuted,
          400,
          1.4,
        );
        ly += ch + 58;
        const hw = Math.floor((leftW - 10) / 2);
        drawActionBtn(
          rc,
          'med:link-t03',
          { x, y: ly, w: hw, h: 48 },
          hasT03
            ? txt('✓ 20:47 已关联', '✓ Linked', view.locale)
            : txt('关联 E02-B 附注', 'Link E02-B', view.locale),
          () => actions.linkTelemetrySpike(),
          { primary: !hasT03, active: hasT03, fontSize: 16 },
        );
        drawActionBtn(
          rc,
          'med:death-review',
          { x: x + hw + 10, y: ly, w: hw, h: 48 },
          view.state.deathTimingReviewRequested
            ? txt('✓ E02-A v2 已签发', '✓ Issued', view.locale)
            : txt('申请独立时间复核', 'Death Review', view.locale),
          () => actions.requestDeathReview(),
          { active: view.state.deathTimingReviewRequested, fontSize: 15 },
        );
        ly += 62;

        let ry = cy;
        ry = drawParagraph(
          rc,
          txt(
            'CF-RX-07 研究档案条项核对（匹配 E02-B）',
            'CF-RX-07 Clauses (match E02-B)',
            view.locale,
          ),
          rightX,
          ry,
          rightW,
          20,
          PALETTE.inkPrimary,
          500,
        );
        ry += 10;
        for (const r of MEDICAL_RULES) {
          drawActionBtn(
            rc,
            `med:rule:${r.id}`,
            { x: rightX, y: ry, w: rightW, h: 64 },
            `${r.index} · ${isZh ? r.title['zh-CN'] : r.title['en-US']}`,
            () => actions.matchMedicalRule(r.id),
            {
              active: view.medicalRuleSelected === r.id || (hasT04 && r.id === 'rule-02'),
              disabled: !hasT03,
              fontSize: 16,
            },
          );
          ry += 72;
        }
        const rw = Math.floor((rightW - 10) / 2);
        drawActionBtn(
          rc,
          'med:go-robin',
          { x: rightX, y: ry + 8, w: rw, h: 48 },
          txt('返场质证 Robin', 'Confront Robin', view.locale),
          () => actions.setAct('interrogation'),
          {
            primary: hasT04 && !view.state.progress.resolvedTriggerIds.includes('T05'),
            fontSize: 16,
          },
        );
        drawActionBtn(
          rc,
          'med:go-law',
          { x: rightX + rw + 10, y: ry + 8, w: rw, h: 48 },
          txt('前往律师动机线 →', 'Lawyer & Motive →', view.locale),
          () => actions.setAct('lawyer'),
          { fontSize: 16 },
        );
        cy = Math.max(ly, ry + 70);
        break;
      }

      case 'lawyer': {
        const hasT06 = view.state.progress.resolvedTriggerIds.includes('T06');
        const hasT07 = view.state.progress.resolvedTriggerIds.includes('T07');
        const leftW = Math.floor(w * 0.48);
        const rightX = x + leftW + colGap;
        const rightW = w - leftW - colGap;

        let ly = cy;
        ly = drawParagraph(
          rc,
          txt(
            '05 · 联络时间重叠与律师质证',
            '05 · Contact Overlap & Elliot',
            view.locale,
          ),
          x,
          ly,
          leftW,
          20,
          PALETTE.inkPrimary,
          500,
        );
        ly += 8;
        const elliotSrc = rc.getPortraitSrc('ASSET-CHAR-ELLIOT');
        if (elliotSrc)
          drawImagePlate(rc, elliotSrc, { x, y: ly, w: 120, h: 148 }, { cover: true });
        drawActionBtn(
          rc,
          'law:overlap',
          { x: x + 136, y: ly + 8, w: leftW - 136, h: 42 },
          view.sceneFindings.inspectedLegalOverlap
            ? txt('✓ 已叠加草案窗口', '✓ Window Shown', view.locale)
            : txt('叠加草案窗口', 'Overlay Draft Window', view.locale),
          () => actions.toggleLegalOverlap(),
          { active: view.sceneFindings.inspectedLegalOverlap, fontSize: 15 },
        );
        drawActionBtn(
          rc,
          'law:confront-t06',
          { x: x + 136, y: ly + 62, w: leftW - 136, h: 46 },
          hasT06
            ? txt('✓ 泄密已核清', '✓ Verified', view.locale)
            : txt('质证律师泄密', 'Confront Elliot', view.locale),
          () => actions.confrontElliot(),
          { primary: !hasT06, active: hasT06, fontSize: 16 },
        );
        ly += 160;
        for (const c of LAWYER_CONTACTS) {
          drawPanelBox(
            ctx,
            { x, y: ly, w: leftW, h: 48 },
            { accentLeft: view.sceneFindings.inspectedLegalOverlap && c.overlapsDraft },
          );
          drawParagraph(
            rc,
            `${c.day} ${c.time} · ${isZh ? c.summary['zh-CN'] : c.summary['en-US']} — ${isZh ? c.milestone['zh-CN'] : c.milestone['en-US']}`,
            x + 10,
            ly + 12,
            leftW - 20,
            14,
            PALETTE.inkMuted,
            400,
            1.3,
          );
          ly += 54;
        }
        const lNodes = getVisibleLawyerInterviewNodes(
          view.state.progress,
          view.elliotAsked,
        );
        const lCur = lNodes.find((n) => n.id === view.elliotTopic) ?? lNodes[0]!;
        const lReply = isZh ? lCur.lawyerReply['zh-CN'] : lCur.lawyerReply['en-US'];
        const lH = measureParagraphHeight(rc, lReply, leftW - 20, 15, 400, 1.4);
        drawPanelBox(ctx, { x, y: ly, w: leftW, h: lH + 20 }, { accentLeft: true });
        drawParagraph(
          rc,
          lReply,
          x + 10,
          ly + 10,
          leftW - 20,
          15,
          PALETTE.inkPrimary,
          400,
          1.4,
        );
        ly += lH + 34;

        let ry = cy;
        ry = drawParagraph(
          rc,
          txt(
            '维修工单与风险签收（E09-A）',
            'Work Orders & Receipt (E09-A)',
            view.locale,
          ),
          rightX,
          ry,
          rightW,
          20,
          PALETTE.inkPrimary,
          500,
        );
        ry += 8;
        for (const wo of MAINTENANCE_ORDERS) {
          const text = `${wo.code} · ${isZh ? wo.title['zh-CN'] : wo.title['en-US']}\n${isZh ? wo.detail['zh-CN'] : wo.detail['en-US']}`;
          const wh = measureParagraphHeight(rc, text, rightW - 24, 15, 400, 1.4);
          drawPanelBox(
            ctx,
            { x: rightX, y: ry, w: rightW, h: wh + 22 },
            { accentLeft: wo.isReceipt },
          );
          drawParagraph(
            rc,
            text,
            rightX + 12,
            ry + 11,
            rightW - 24,
            15,
            PALETTE.inkMuted,
            400,
            1.4,
          );
          ry += wh + 30;
        }
        lNodes.slice(0, 4).forEach((n, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const nw = Math.floor((rightW - 10) / 2);
          drawActionBtn(
            rc,
            `law:topic:${n.id}`,
            { x: rightX + col * (nw + 10), y: ry + row * 46, w: nw, h: 40 },
            isZh ? n.topicLabel['zh-CN'] : n.topicLabel['en-US'],
            () => actions.selectElliotTopic(n.id),
            { active: n.id === lCur.id, fontSize: 14 },
          );
        });
        ry += 104;
        drawActionBtn(
          rc,
          'law:file-t07',
          { x: rightX, y: ry, w: rightW, h: 48 },
          hasT07
            ? txt('✓ 已合卷并记录 Daniel 认罪', '✓ Confession Logged', view.locale)
            : txt('合卷现行遗嘱与高风险签收单', 'File Will & Risk Receipt', view.locale),
          () => actions.fileMotiveAndConfession(),
          { primary: hasT06 && !hasT07, active: hasT07, fontSize: 16 },
        );
        ry += 58;
        drawActionBtn(
          rc,
          'law:go-handoff',
          { x: rightX, y: ry, w: rightW, h: 48 },
          txt('进入下一章：底层核查 →', 'Next Chapter: Audit →', view.locale),
          () => actions.setAct('handoff'),
          { primary: hasT07, fontSize: 17 },
        );
        cy = Math.max(ly, ry + 64);
        break;
      }

      case 'handoff': {
        const confessed = view.state.progress.resolvedTriggerIds.includes('T07');
        const leftW = Math.floor(w * 0.54);
        const rightX = x + leftW + colGap;
        const rightW = w - leftW - colGap;
        let ly = cy + 30;
        ly = drawParagraph(
          rc,
          confessed
            ? txt(
                '章节转场 · 认罪之后',
                'NEXT CHAPTER · AFTER THE CONFESSION',
                view.locale,
              )
            : txt(
                '提前核查 · 底层系统记录',
                'EARLY AUDIT · SYSTEM RECORDS OPEN',
                view.locale,
              ),
          x,
          ly,
          leftW,
          15,
          PALETTE.accentRed,
          600,
        );
        ly += 10;
        ly = drawParagraph(
          rc,
          confessed
            ? txt(
                '他承认了意图，但真相仍在底层记录里',
                'He admitted intent — the truth sits in the logs',
                view.locale,
              )
            : txt(
                '你已获准提前查阅系统审计记录',
                'System audit records are now open',
                view.locale,
              ),
          x,
          ly,
          leftW,
          34,
          PALETTE.inkPrimary,
          450,
          1.28,
        );
        ly += 14;
        ly = drawParagraph(
          rc,
          txt(
            '商业利益冲突、高风险签收与主动认罪，仍不足以替代对设备实际执行结果的独立核验。带着你亲手查出的全部档案，进入下一章核查真相。',
            'Motive, signed notices, and confession never substitute for verifying actual execution. Continue into chronology reconstruction and digital forensics.',
            view.locale,
          ),
          x,
          ly,
          leftW,
          18,
          PALETTE.inkMuted,
          400,
          1.5,
        );
        ly += 28;
        drawActionBtn(
          rc,
          'handoff:continue',
          { x, y: ly, w: 320, h: 52 },
          txt('继续调查：进入取证复核 →', 'Continue Investigation →', view.locale),
          () => actions.enterForensics(!fxReady(view.state)),
          { primary: true, fontSize: 18 },
        );
        drawActionBtn(
          rc,
          'handoff:return',
          { x: x + 334, y: ly, w: 220, h: 52 },
          txt('返回补查线索', 'Open Leads', view.locale),
          () => actions.setAct('medical'),
          { fontSize: 16 },
        );
        drawImagePlate(
          rc,
          confessed ? DOUYIN_HERO_MEDIA.src : DOUYIN_DESK_MEDIA.src,
          { x: rightX, y: cy, w: rightW, h: 470 },
          { cover: true },
        );
        cy = Math.max(ly + 72, cy + 490);
        break;
      }
    }
  }

  drawLandscapeChrome(rc);
  return cy - (viewport.y - scrollY) + 32;
}

function renderLandscapeForensics(
  rc: RenderFrameContext,
  x: number,
  startY: number,
  w: number,
): number {
  const { view, actions, ctx } = rc;
  const isZh = view.locale === 'zh-CN';
  const colGap = 24;
  let cy = startY;

  const valid = fxReady(view.state);
  const earlyAllowed =
    !valid &&
    fxHas(view.state, 'T02') &&
    ['E05-A', 'E05-B', 'E09-A', 'E09-B', 'E10-A', 'E10-B', 'E10-C'].every((item) =>
      fxAvailable(view.state, item),
    );

  if (earlyAllowed && view.auditEarlyView) {
    cy = drawParagraph(
      rc,
      txt('提前审计 · 有限系统记录核查', 'Early System Audit', view.locale),
      x,
      cy,
      w,
      22,
      PALETTE.inkPrimary,
      500,
    );
    cy += 8;
    cy = renderLandscapeAuditTable(rc, x, cy, w);
    drawActionBtn(
      rc,
      'fx:early-exit',
      { x, y: cy, w: 240, h: 46 },
      txt('返回前段补查线索', 'Return for Earlier Leads', view.locale),
      () => actions.exitForensicsToFirstHalf(),
      { fontSize: 16 },
    );
    return cy + 62;
  }

  if (!valid) {
    cy = drawParagraph(
      rc,
      txt('还需前段调查材料', 'Earlier findings needed', view.locale),
      x,
      cy,
      w,
      26,
      PALETTE.inkPrimary,
      500,
    );
    cy += 10;
    cy = drawParagraph(
      rc,
      txt(
        '请返回前段核实伴侣、医学与律师线索，或按现有材料提前查看结案报告草稿。',
        'Return to complete earlier leads, or submit existing findings.',
        view.locale,
      ),
      x,
      cy,
      w,
      18,
      PALETTE.inkMuted,
    );
    cy += 20;
    drawActionBtn(
      rc,
      'fx:back-first',
      { x, y: cy, w: 220, h: 50 },
      txt('返回前段调查', 'Return', view.locale),
      () => actions.exitForensicsToFirstHalf(),
      { primary: true, fontSize: 17 },
    );
    drawActionBtn(
      rc,
      'fx:open-report-early',
      { x: x + 236, y: cy, w: 260, h: 50 },
      txt('查看结案报告草稿', 'View Report Draft', view.locale),
      () => actions.openReport('open'),
      { fontSize: 16 },
    );
    return cy + 72;
  }

  if (view.forensicsView === 'opening') {
    const leftW = Math.floor(w * 0.56);
    const rightX = x + leftW + colGap;
    const rightW = w - leftW - colGap;
    let ly = cy + 16;
    ly = drawParagraph(
      rc,
      txt('碎玻璃旁，谁来过？', 'Who was there?', view.locale),
      x,
      ly,
      leftW,
      34,
      PALETTE.inkPrimary,
      450,
    );
    ly += 10;
    ly = drawParagraph(
      rc,
      txt(
        '先选定一个可以被推翻的初始假说，再通过客观时间线与底层审计逐一核验。',
        'Form a falsifiable working theory before checking chronology and audits.',
        view.locale,
      ),
      x,
      ly,
      leftW,
      18,
      PALETTE.inkMuted,
      400,
      1.48,
    );
    ly += 16;
    const bw = Math.floor((leftW - 10) / 2);
    (['ceo', 'partner', 'lawyer', 'open'] as const).forEach((id, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      drawActionBtn(
        rc,
        `fx:theory:${id}`,
        { x: x + col * (bw + 10), y: ly + row * 54, w: bw, h: 46 },
        id === 'open'
          ? txt('暂不指认 · 开放核查', 'Suspend blame', view.locale)
          : getLeadLabel(id as Theory, view.locale),
        () => actions.chooseTheory(id),
        { active: view.theory === id, fontSize: 16 },
      );
    });
    ly += 118;
    PRESET_THEORY_NOTES.forEach((p, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      drawActionBtn(
        rc,
        `fx:note:${p.id}`,
        { x: x + col * (bw + 10), y: ly + row * 48, w: bw, h: 42 },
        isZh ? p.label['zh-CN'] : p.label['en-US'],
        () => actions.choosePresetTheoryNote(p.id),
        { active: view.presetTheoryNoteId === p.id, fontSize: 13 },
      );
    });
    ly += 110;
    drawActionBtn(
      rc,
      'fx:start-timeline',
      { x, y: ly, w: 280, h: 52 },
      fxHas(view.state, 'T11')
        ? txt('继续底层审计 →', 'Resume Audit →', view.locale)
        : txt('重建客观时间线 →', 'Reconstruct Timeline →', view.locale),
      () => actions.setForensicsView(fxHas(view.state, 'T11') ? 'audit' : 'timeline'),
      { primary: true, fontSize: 18 },
    );
    drawActionBtn(
      rc,
      'fx:go-daniel',
      { x: x + 294, y: ly, w: 220, h: 52 },
      txt('访谈 Daniel Reed', 'Interview Daniel', view.locale),
      () => actions.setForensicsView('interview'),
      { fontSize: 16 },
    );
    drawImagePlate(
      rc,
      DOUYIN_CORRIDOR_MEDIA.src,
      { x: rightX, y: cy, w: rightW, h: 470 },
      { cover: true },
    );
    return Math.max(ly + 72, cy + 490);
  }

  if (view.forensicsView === 'timeline') {
    // Wide horizontal 5-slot + pending shelf chronology board!
    cy = drawParagraph(
      rc,
      txt(
        '客观时间线重建（先选片段，再点目标位置；未经核实的推测放入待核区）',
        'Chronology Board (select a fragment, then click a slot)',
        view.locale,
      ),
      x,
      cy,
      w,
      19,
      PALETTE.inkPrimary,
      500,
    );
    cy += 10;

    const targetSlots = [...slots, 'pending'] as const;
    const gap = 8;
    const sw = Math.floor((w - gap * (targetSlots.length - 1)) / targetSlots.length);
    targetSlots.forEach((s, i) => {
      const sx = x + i * (sw + gap);
      const occupant = fragmentIds.filter((fid) => view.board[fid] === s);
      const occText = occupant
        .map(
          (fid) =>
            `[${fragments[fid].source}] ${isZh ? fragments[fid].title['zh-CN'] : fragments[fid].title['en-US']}`,
        )
        .join('\n');
      drawPanelBox(
        ctx,
        { x: sx, y: cy, w: sw, h: 120 },
        { fill: '#0b0b0e', accentLeft: s === 'pending' },
      );
      drawParagraph(
        rc,
        isZh ? SLOT_LABELS[s]!['zh-CN'] : SLOT_LABELS[s]!['en-US'],
        sx + 8,
        cy + 8,
        sw - 16,
        14,
        PALETTE.inkSecondary,
        600,
      );
      drawParagraph(
        rc,
        occText || txt('空位', 'Empty', view.locale),
        sx + 8,
        cy + 32,
        sw - 16,
        13,
        occupant.length ? PALETTE.inkPrimary : '#52525b',
        400,
        1.3,
      );
      drawActionBtn(
        rc,
        `board:slot:${s}`,
        { x: sx + 8, y: cy + 84, w: sw - 16, h: 28 },
        txt('放置至此', 'Place here', view.locale),
        () => actions.placeBoardFragment(s),
        { disabled: !view.selectedFragment, fontSize: 13 },
      );
    });
    cy += 134;

    // Fragment chips strip (4 columns x 2 rows)
    const fw = Math.floor((w - gap * 3) / 4);
    fragmentIds.forEach((id, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const f = fragments[id];
      drawActionBtn(
        rc,
        `board:frag:${id}`,
        { x: x + col * (fw + gap), y: cy + row * 50, w: fw, h: 44 },
        `[${f.source}] ${isZh ? f.title['zh-CN'] : f.title['en-US']}`,
        () => actions.selectBoardFragment(id),
        { active: view.selectedFragment === id, fontSize: 14 },
      );
    });
    cy += 114;

    const halfW = Math.floor((w - colGap) / 2);
    const bw = Math.floor((halfW - 12) / 3);
    drawParagraph(
      rc,
      txt('死亡时间依据', 'Death window source', view.locale),
      x,
      cy,
      halfW,
      15,
      PALETTE.inkSecondary,
      600,
    );
    (['signal', 'v1', 'v2'] as const).forEach((t, i) => {
      drawActionBtn(
        rc,
        `board:timing:${t}`,
        { x: x + i * (bw + 6), y: cy + 26, w: bw, h: 42 },
        t === 'signal'
          ? txt('传感器失联', 'Signal loss', view.locale)
          : t === 'v1'
            ? 'E02-A v1'
            : txt('E02-A v2 复核', 'E02-A v2', view.locale),
        () => actions.setBoardTiming(t),
        { active: view.board.timing === t, fontSize: 14 },
      );
    });
    const rx = x + halfW + colGap;
    drawParagraph(
      rc,
      txt('到访时间依据', 'Arrival source', view.locale),
      rx,
      cy,
      halfW,
      15,
      PALETTE.inkSecondary,
      600,
    );
    (['reservation', 'testimony', 'elevator'] as const).forEach((a, i) => {
      drawActionBtn(
        rc,
        `board:arrival:${a}`,
        { x: rx + i * (bw + 6), y: cy + 26, w: bw, h: 42 },
        a === 'reservation'
          ? txt('晚餐预约', 'Booking', view.locale)
          : a === 'testimony'
            ? txt('口头陈述', 'Testimony', view.locale)
            : txt('E03-C 电梯日志', 'E03-C Log', view.locale),
        () => actions.setBoardArrival(a),
        { active: view.board.arrival === a, fontSize: 14 },
      );
    });
    cy += 84;
    drawActionBtn(
      rc,
      'board:verify',
      { x, y: cy, w: 320, h: 52 },
      txt('核验客观时间线并进入审计 →', 'Verify & Enter Audit →', view.locale),
      () => actions.verifyBoard(),
      { primary: true, fontSize: 17 },
    );
    return cy + 72;
  }

  if (view.forensicsView === 'interview') {
    const leftW = 360;
    const rightX = x + leftW + colGap;
    const rightW = w - leftW - colGap;
    const src = rc.getPortraitSrc('ASSET-CHAR-DANIEL');
    if (src) drawImagePlate(rc, src, { x, y: cy, w: leftW, h: 410 }, { cover: true });
    drawActionBtn(
      rc,
      'daniel:confront',
      { x, y: cy + 424, w: leftW, h: 48 },
      fxHas(view.state, 'T07')
        ? txt('✓ 已核录补充陈述', '✓ Logged', view.locale)
        : txt('出示 E09-A 高风险签收单', 'Present E09-A Receipt', view.locale),
      () => actions.confrontDaniel(),
      { primary: !fxHas(view.state, 'T07'), fontSize: 16 },
    );
    const nodes = getVisibleCeoInterviewNodes(view.state.progress, view.danielAsked);
    const cur = nodes.find((n) => n.id === view.danielTopic) ?? nodes[0]!;
    let ry = cy;
    ry = drawParagraph(
      rc,
      'Daniel Reed · CEO',
      rightX,
      ry,
      rightW,
      24,
      PALETTE.inkPrimary,
      500,
    );
    ry += 10;
    const reply = isZh ? cur.ceoReply['zh-CN'] : cur.ceoReply['en-US'];
    const rh = measureParagraphHeight(rc, reply, rightW - 28, 17, 400, 1.48);
    drawPanelBox(ctx, { x: rightX, y: ry, w: rightW, h: rh + 28 }, { accentLeft: true });
    drawParagraph(
      rc,
      reply,
      rightX + 14,
      ry + 14,
      rightW - 28,
      17,
      PALETTE.inkPrimary,
      400,
      1.48,
    );
    ry += rh + 42;
    const nw = Math.floor((rightW - 10) / 2);
    nodes.slice(0, 6).forEach((n, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      drawActionBtn(
        rc,
        `daniel:topic:${n.id}`,
        { x: rightX + col * (nw + 10), y: ry + row * 48, w: nw, h: 42 },
        isZh ? n.topicLabel['zh-CN'] : n.topicLabel['en-US'],
        () => actions.selectDanielTopic(n.id),
        { active: n.id === cur.id, fontSize: 15 },
      );
    });
    return Math.max(cy + 490, ry + 160);
  }

  if (view.forensicsView === 'audit') {
    cy = drawParagraph(
      rc,
      txt(
        '底层系统与设备审计（管理端受理 ≠ 设备端执行）',
        'System & Device Audit',
        view.locale,
      ),
      x,
      cy,
      w,
      20,
      PALETTE.inkPrimary,
      500,
    );
    cy += 8;
    return renderLandscapeAuditTable(rc, x, cy, w);
  }

  if (view.forensicsView === 'chain') {
    const leftW = Math.floor(w * 0.56);
    const rightX = x + leftW + colGap;
    const rightW = w - leftW - colGap;
    let ly = cy;
    ly = drawParagraph(
      rc,
      txt('因果复演总览', 'Causal Chain Synthesis', view.locale),
      x,
      ly,
      leftW,
      24,
      PALETTE.inkPrimary,
      500,
    );
    ly += 12;
    const steps = [
      {
        ok: fxHas(view.state, 'T11'),
        zh: '独立时间线：Robin 到访晚于死亡时间区间上限',
        en: 'Chronology: Robin arrived after death window',
      },
      {
        ok: fxHas(view.state, 'T08'),
        zh: '控制权：自动任务在告警期间持续持有控制权',
        en: 'Control: automated task held control through alarm',
      },
      {
        ok: fxHas(view.state, 'T09'),
        zh: '终端执行：管理端受理未在设备端实际完成执行',
        en: 'Execution: console receipt unexecuted on device',
      },
      {
        ok: fxHas(view.state, 'T10'),
        zh: '物理致因：已知组件脆弱风险导致复合损伤事故',
        en: 'Physical cause: known assembly hazard caused accident',
      },
    ];
    for (const s of steps) {
      drawPanelBox(ctx, { x, y: ly, w: leftW, h: 64 }, { accentLeft: s.ok });
      drawParagraph(
        rc,
        `${s.ok ? '✓' : '○'} ${txt(s.zh, s.en, view.locale)}`,
        x + 14,
        ly + 20,
        leftW - 28,
        17,
        s.ok ? PALETTE.inkPrimary : PALETTE.inkSecondary,
        500,
      );
      ly += 74;
    }
    drawActionBtn(
      rc,
      'chain:to-report',
      { x, y: ly + 10, w: 320, h: 52 },
      txt('前往签署最终结案报告 →', 'Proceed to Final Report →', view.locale),
      () => actions.openReport(reconstructed(view.findings) ? 'accident' : 'open'),
      { primary: true, fontSize: 18 },
    );
    drawImagePlate(
      rc,
      DOUYIN_STREET_MEDIA.src,
      { x: rightX, y: cy, w: rightW, h: 430 },
      { cover: true },
    );
    return Math.max(ly + 80, cy + 450);
  }

  return renderReportSurface(rc, x, cy, w);
}

function renderLandscapeAuditTable(
  rc: RenderFrameContext,
  x: number,
  startY: number,
  w: number,
): number {
  const { view, actions, ctx } = rc;
  const isZh = view.locale === 'zh-CN';
  let cy = startY;

  // Preset filter chips inline
  const gap = 6;
  const cw = Math.floor(
    (w - gap * (AUDIT_FILTER_CHIPS.length - 1)) / AUDIT_FILTER_CHIPS.length,
  );
  AUDIT_FILTER_CHIPS.forEach((chip, i) => {
    drawActionBtn(
      rc,
      `audit:filter:${i}`,
      { x: x + i * (cw + gap), y: cy, w: cw, h: 34 },
      isZh ? chip.label['zh-CN'] : chip.label['en-US'],
      () => actions.setAuditQuery(chip.query),
      { active: view.auditQuery === chip.query, fontSize: 13 },
    );
  });
  cy += 42;

  // Header time-range selector bar
  const tw = Math.floor((w - 220 - gap * (auditTimes.length - 1)) / auditTimes.length);
  drawParagraph(
    rc,
    txt(
      `区间: ${view.auditFrom ?? '--'} → ${view.auditTo ?? '--'}`,
      `Range: ${view.auditFrom ?? '--'} → ${view.auditTo ?? '--'}`,
      view.locale,
    ),
    x,
    cy + 8,
    210,
    14,
    PALETTE.inkMuted,
    600,
  );
  auditTimes.forEach((t, i) => {
    const active = view.auditFrom === t || view.auditTo === t;
    drawActionBtn(
      rc,
      `audit:time:${t}`,
      { x: x + 220 + i * (tw + gap), y: cy, w: tw, h: 34 },
      t,
      () => actions.markAuditTime(t),
      { active, fontSize: 13 },
    );
  });
  cy += 42;

  // Authentic wide audit table columns
  const cols = [100, 96, 150, 150, w - 600, 104];
  const headers = [
    txt('档案', 'File', view.locale),
    txt('时间', 'Time', view.locale),
    txt('事件', 'Event', view.locale),
    txt('来源', 'Source', view.locale),
    txt('状态摘要', 'Status', view.locale),
    txt('操作', 'Action', view.locale),
  ];
  ctx.save();
  ctx.fillStyle = '#141418';
  ctx.fillRect(x, cy, w, 34);
  ctx.restore();
  let hx = x + 8;
  headers.forEach((h, i) => {
    drawParagraph(rc, h, hx, cy + 8, cols[i]! - 8, 13, PALETTE.inkSecondary, 600);
    hx += cols[i]!;
  });
  cy += 36;

  const keys = queryRecords(view.auditQuery);
  for (const k of keys) {
    const e = auditEntries[k]!;
    const statusText = isZh ? e.status['zh-CN'] : e.status['en-US'];
    const rowH = Math.max(
      40,
      measureParagraphHeight(rc, statusText, cols[4]! - 12, 13, 400, 1.32) + 16,
    );
    drawPanelBox(ctx, { x, y: cy, w, h: rowH }, { fill: '#08080a' });
    let rx = x + 8;
    drawParagraph(rc, e.file, rx, cy + 10, cols[0]! - 8, 13, PALETTE.inkPrimary, 600);
    rx += cols[0]!;
    drawParagraph(rc, e.time, rx, cy + 10, cols[1]! - 8, 13, PALETTE.inkMuted, 400);
    rx += cols[1]!;
    drawParagraph(
      rc,
      isZh ? e.label['zh-CN'] : e.label['en-US'],
      rx,
      cy + 10,
      cols[2]! - 8,
      13,
      PALETTE.inkPrimary,
      500,
    );
    rx += cols[2]!;
    drawParagraph(
      rc,
      isZh ? e.source['zh-CN'] : e.source['en-US'],
      rx,
      cy + 10,
      cols[3]! - 8,
      13,
      PALETTE.inkMuted,
      400,
    );
    rx += cols[3]!;
    drawParagraph(
      rc,
      statusText,
      rx,
      cy + 10,
      cols[4]! - 12,
      13,
      PALETTE.inkMuted,
      400,
      1.32,
    );
    drawActionBtn(
      rc,
      `audit:row:${k}`,
      { x: x + w - 94, y: cy + 5, w: 84, h: 30 },
      txt('核查', 'Trace', view.locale),
      () => actions.inspectAuditEntry(k),
      { fontSize: 13 },
    );
    cy += rowH + 4;
  }

  cy += 8;
  drawActionBtn(
    rc,
    'audit:to-chain',
    { x, y: cy, w: 260, h: 46 },
    txt('查看因果复演 →', 'View Causality →', view.locale),
    () => actions.setForensicsView('chain'),
    { primary: reconstructed(view.findings), fontSize: 16 },
  );
  drawActionBtn(
    rc,
    'audit:to-report',
    { x: x + 276, y: cy, w: 240, h: 46 },
    txt('前往结案报告', 'Go to Report', view.locale),
    () => actions.openReport(reconstructed(view.findings) ? 'accident' : 'open'),
    { fontSize: 16 },
  );
  return cy + 62;
}
