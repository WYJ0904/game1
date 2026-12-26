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

function drawPortraitChrome(rc: RenderFrameContext): number {
  const { ctx, host, view, actions, viewport } = rc;
  const x = viewport.x;
  const y = viewport.y;
  const w = viewport.w;
  const topH = 60;
  const railH = 52;

  // Solid opaque top bar so scrolled content never bleeds behind chrome
  ctx.save();
  ctx.fillStyle = PALETTE.bgCanvas;
  ctx.fillRect(0, 0, host.W, y + topH + railH + 8);
  ctx.restore();

  ctx.save();
  ctx.font = makeFont(24, 500, host.font);
  ctx.fillStyle = PALETTE.inkPrimary;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(txt('裂痕档案', 'CASE FRACTURE', view.locale), x, y + topH / 2 - 4);
  ctx.font = makeFont(13, 400, host.font);
  ctx.fillStyle = PALETTE.inkSecondary;
  ctx.fillText(getStageProgressSummary(rc), x, y + topH - 12);
  ctx.restore();

  drawActionBtn(
    rc,
    'chrome:tools',
    { x: x + w - 186, y: y + 8, w: 96, h: 42 },
    view.toolsOpen
      ? txt('收起工具', 'Close', view.locale)
      : txt('卷宗工具', 'Tools', view.locale),
    () => actions.toggleTools(),
    { active: view.toolsOpen, fontSize: 16, sticky: true },
  );
  drawActionBtn(
    rc,
    'chrome:locale',
    { x: x + w - 82, y: y + 8, w: 82, h: 42 },
    view.locale === 'zh-CN' ? 'EN' : '中文',
    () => actions.toggleLocale(),
    { fontSize: 16, sticky: true },
  );
  drawHairline(ctx, x, y + topH, w);

  // Act / Forensics navigation strip
  const ry = y + topH + 6;
  const gap = 4;
  if (view.surface === 'forensics') {
    const items: Array<{ id: ForensicsViewId; label: string }> = [
      { id: 'opening', label: txt('假说', 'Lead', view.locale) },
      { id: 'timeline', label: txt('时间线', 'Order', view.locale) },
      { id: 'interview', label: txt('Daniel', 'Daniel', view.locale) },
      { id: 'audit', label: txt('审计', 'Audit', view.locale) },
      { id: 'chain', label: txt('因果', 'Chain', view.locale) },
      { id: 'truth', label: txt('结案', 'File', view.locale) },
    ];
    const iw = Math.floor((w - gap * (items.length - 1)) / items.length);
    items.forEach((it, i) => {
      drawActionBtn(
        rc,
        `fx:nav:${it.id}`,
        { x: x + i * (iw + gap), y: ry, w: iw, h: 42 },
        it.label,
        () => actions.setForensicsView(it.id),
        { active: view.forensicsView === it.id, fontSize: 15, sticky: true },
      );
    });
  } else if (view.surface === 'report') {
    drawActionBtn(
      rc,
      'report:nav-back',
      { x, y: ry, w: 180, h: 42 },
      txt('← 返回调查', '← Back', view.locale),
      () => actions.closeReport(),
      { fontSize: 16, sticky: true },
    );
  } else {
    const iw = Math.floor(
      (w - gap * (FIRST_HALF_ACTS.length - 1)) / FIRST_HALF_ACTS.length,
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
        { x: x + i * (iw + gap), y: ry, w: iw, h: 42 },
        txt(a.zh, a.en, view.locale),
        () => actions.setAct(a.id),
        { active: view.act === a.id, disabled: !unlocked, fontSize: 15, sticky: true },
      );
    });
  }
  drawHairline(ctx, x, ry + 48, w);
  return topH + railH + 14;
}

export function renderPortraitFrame(rc: RenderFrameContext): number {
  const { viewport, view, scrollY, ctx, actions } = rc;
  const headerH = 126;
  const x = viewport.x;
  const w = viewport.w;
  const isZh = view.locale === 'zh-CN';
  let cy = viewport.y + headerH - scrollY;

  // Render notice banner in content flow
  cy = renderNoticeBanner(rc, x, cy, w);

  if (view.toolsOpen) {
    cy = renderToolsDrawerContent(rc, x, cy, w);
  } else if (view.surface === 'report') {
    cy = renderReportSurface(rc, x, cy, w);
  } else if (view.surface === 'forensics') {
    cy = renderPortraitForensics(rc, x, cy, w);
  } else {
    switch (view.act) {
      case 'opening': {
        const beat = OPENING_BEATS[view.openingBeat] ?? OPENING_BEATS[0]!;
        drawImagePlate(
          rc,
          DOUYIN_HERO_MEDIA.src,
          { x, y: cy, w, h: 280 },
          { cover: true },
        );
        cy += 296;
        cy = drawParagraph(
          rc,
          `${beat.index} · ${isZh ? beat.kicker['zh-CN'] : beat.kicker['en-US']}`,
          x,
          cy,
          w,
          15,
          PALETTE.accentRed,
          600,
          1.3,
        );
        cy += 6;
        cy = drawParagraph(
          rc,
          isZh ? beat.title['zh-CN'] : beat.title['en-US'],
          x,
          cy,
          w,
          30,
          PALETTE.inkPrimary,
          500,
          1.28,
        );
        cy += 10;
        cy = drawParagraph(
          rc,
          isZh ? beat.body['zh-CN'] : beat.body['en-US'],
          x,
          cy,
          w,
          20,
          PALETTE.inkMuted,
          400,
          1.5,
        );
        cy += 24;
        if (view.openingBeat === 0) {
          drawActionBtn(
            rc,
            'opening:next',
            { x, y: cy, w, h: 58 },
            txt('继续阅读委托说明', 'Continue Briefing', view.locale),
            () => actions.setOpeningBeat(1),
            { primary: true, fontSize: 21 },
          );
          cy += 68;
        }
        drawActionBtn(
          rc,
          'opening:enter',
          { x, y: cy, w, h: 58 },
          txt('进入 CTO 办公室现场', 'Enter CTO Office', view.locale),
          () => actions.enterCrimeScene(),
          { primary: view.openingBeat === 1, fontSize: 21 },
        );
        cy += 76;
        break;
      }

      case 'scene': {
        cy = drawParagraph(
          rc,
          txt(
            '01 · 现场勘查与事实区分',
            '01 · Crime Scene & Epistemic Sort',
            view.locale,
          ),
          x,
          cy,
          w,
          25,
          PALETTE.inkPrimary,
          500,
          1.3,
        );
        cy += 10;
        const fpRect: Rect = { x, y: cy, w, h: 270 };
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
        const zoneMap = {
          'E01-A': 'desk',
          'E01-B': 'glass',
          'E02-A': 'position',
          'E03-A': 'elevator',
        } as const;
        for (const hs of hotspots) {
          rc.addHit(`scene:zone:${zoneMap[hs.itemId]}`, hs.rect, () =>
            actions.selectZone(zoneMap[hs.itemId]),
          );
        }
        cy += 284;

        const activeSpot =
          SCENE_HOTSPOTS.find((s) => s.id === view.selectedZone) ?? SCENE_HOTSPOTS[0]!;
        const sH = measureParagraphHeight(
          rc,
          isZh ? activeSpot.observation['zh-CN'] : activeSpot.observation['en-US'],
          w - 24,
          18,
          400,
          1.45,
        );
        drawPanelBox(ctx, { x, y: cy, w, h: sH + 60 }, { accentLeft: true });
        drawParagraph(
          rc,
          `${activeSpot.indexLabel} · ${isZh ? activeSpot.title['zh-CN'] : activeSpot.title['en-US']}`,
          x + 12,
          cy + 10,
          w - 24,
          19,
          PALETTE.inkPrimary,
          600,
          1.3,
        );
        drawParagraph(
          rc,
          isZh ? activeSpot.observation['zh-CN'] : activeSpot.observation['en-US'],
          x + 12,
          cy + 42,
          w - 24,
          18,
          PALETTE.inkMuted,
          400,
          1.45,
        );
        cy += sH + 74;

        cy = drawParagraph(
          rc,
          txt(
            '区分客观现场事实与警方未证实推测',
            'Sort Observed Facts vs Police Theories',
            view.locale,
          ),
          x,
          cy,
          w,
          20,
          PALETTE.inkPrimary,
          600,
          1.3,
        );
        cy += 8;
        for (const st of SCENE_SORT_STATEMENTS) {
          const text = isZh ? st.text['zh-CN'] : st.text['en-US'];
          const ans = view.sortAnswers[st.id];
          const wrong = view.sortSubmitted && ans !== st.correctKind;
          const th = measureParagraphHeight(rc, text, w - 24, 18, 400, 1.4);
          const cardH = th + 76 + (wrong ? 44 : 0);
          drawPanelBox(
            ctx,
            { x, y: cy, w, h: cardH },
            { border: wrong ? PALETTE.accentRed : PALETTE.borderHairline },
          );
          drawParagraph(
            rc,
            `[${st.sourceRef}] ${text}`,
            x + 12,
            cy + 10,
            w - 24,
            18,
            PALETTE.inkPrimary,
            400,
            1.4,
          );
          const bw = Math.floor((w - 34) / 2);
          drawActionBtn(
            rc,
            `sort:${st.id}:fact`,
            { x: x + 12, y: cy + th + 20, w: bw, h: 46 },
            txt('客观事实', 'Fact', view.locale),
            () => actions.answerSort(st.id, 'fact'),
            { active: ans === 'fact', fontSize: 17 },
          );
          drawActionBtn(
            rc,
            `sort:${st.id}:hypothesis`,
            { x: x + 22 + bw, y: cy + th + 20, w: bw, h: 46 },
            txt('待检推测', 'Theory', view.locale),
            () => actions.answerSort(st.id, 'hypothesis'),
            { active: ans === 'hypothesis', fontSize: 17 },
          );
          if (wrong) {
            drawParagraph(
              rc,
              isZh ? st.correctionNote['zh-CN'] : st.correctionNote['en-US'],
              x + 12,
              cy + th + 74,
              w - 24,
              15,
              PALETTE.accentRed,
              400,
              1.35,
            );
          }
          cy += cardH + 10;
        }
        const half = Math.floor((w - 10) / 2);
        drawActionBtn(
          rc,
          'sort:submit',
          { x, y: cy, w: half, h: 54 },
          txt('核验分类', 'Verify Sort', view.locale),
          () => actions.submitSortCheck(),
          { primary: !view.sceneFindings.sceneReviewComplete, fontSize: 19 },
        );
        drawActionBtn(
          rc,
          'scene:go-cctv',
          { x: x + half + 10, y: cy, w: half, h: 54 },
          txt('前往电梯监控 →', 'Go to CCTV →', view.locale),
          () => actions.setAct('cctv'),
          { primary: view.sceneFindings.sceneReviewComplete, fontSize: 19 },
        );
        cy += 72;
        break;
      }

      case 'cctv': {
        cy = drawParagraph(
          rc,
          txt('02 · 电梯监控关键帧对照', '02 · Elevator CCTV Keyframes', view.locale),
          x,
          cy,
          w,
          25,
          PALETTE.inkPrimary,
          500,
          1.3,
        );
        cy += 8;
        const bw = Math.floor((w - 12) / 3);
        drawActionBtn(
          rc,
          'cctv:side:E03-A',
          { x, y: cy, w: bw, h: 46 },
          'E03-A',
          () => {
            if (view.cctvCompareMode) actions.toggleCctvCompare();
            actions.setCctvActiveSide('E03-A');
          },
          {
            active: !view.cctvCompareMode && view.cctvActiveSide === 'E03-A',
            fontSize: 17,
          },
        );
        drawActionBtn(
          rc,
          'cctv:side:E03-B',
          { x: x + bw + 6, y: cy, w: bw, h: 46 },
          'E03-B',
          () => {
            if (view.cctvCompareMode) actions.toggleCctvCompare();
            actions.setCctvActiveSide('E03-B');
          },
          {
            active: !view.cctvCompareMode && view.cctvActiveSide === 'E03-B',
            fontSize: 17,
          },
        );
        drawActionBtn(
          rc,
          'cctv:compare',
          { x: x + 2 * (bw + 6), y: cy, w: bw, h: 46 },
          txt('双路对照', 'Compare', view.locale),
          () => actions.toggleCctvCompare(),
          { active: view.cctvCompareMode, fontSize: 17 },
        );
        cy += 58;

        if (view.cctvCompareMode) {
          cy = drawCctvModule(rc, 'E03-A', x, cy, w, 230, view.cctvA);
          drawHairline(ctx, x, cy, w);
          cy += 12;
          cy = drawCctvModule(rc, 'E03-B', x, cy, w, 230, view.cctvB);
        } else if (view.cctvActiveSide === 'E03-A') {
          cy = drawCctvModule(rc, 'E03-A', x, cy, w, 310, view.cctvA);
        } else {
          cy = drawCctvModule(rc, 'E03-B', x, cy, w, 310, view.cctvB);
        }

        const hasT01 = view.state.progress.resolvedTriggerIds.includes('T01');
        drawActionBtn(
          rc,
          'cctv:mark-t01',
          { x, y: cy, w, h: 54 },
          hasT01
            ? txt('✓ 已建立身份联系假说', '✓ Working Link Logged', view.locale)
            : txt('建立动作相似联系假说', 'Mark Gesture Link Hypothesis', view.locale),
          () => actions.markCctvIdentityHypothesis(),
          { active: hasT01, primary: !hasT01, fontSize: 19 },
        );
        cy += 64;
        const hw = Math.floor((w - 10) / 2);
        drawActionBtn(
          rc,
          'cctv:sync-log',
          { x, y: cy, w: hw, h: 54 },
          view.sceneFindings.cctvLogSynced
            ? txt('✓ 时钟已校对', '✓ Clock Synced', view.locale)
            : txt('同步校对时钟日志', 'Sync Clock Log', view.locale),
          () => actions.syncCctvLog(),
          { active: view.sceneFindings.cctvLogSynced, fontSize: 17 },
        );
        drawActionBtn(
          rc,
          'cctv:go-robin',
          { x: x + hw + 10, y: cy, w: hw, h: 54 },
          txt('询问 Robin →', 'Ask Robin →', view.locale),
          () => actions.setAct('interrogation'),
          { primary: hasT01 && view.sceneFindings.cctvLogSynced, fontSize: 18 },
        );
        cy += 72;
        break;
      }

      case 'interrogation': {
        const hasT02 = view.state.progress.resolvedTriggerIds.includes('T02');
        const hasT05 = view.state.progress.resolvedTriggerIds.includes('T05');
        const canAlt = view.state.progress.unlockedPortraitAssetIds.includes(
          'ASSET-CHAR-ROBIN-PRIVATE',
        );
        const portraitSrc = rc.getPortraitSrc(
          view.robinPortrait === 'private' && canAlt
            ? 'ASSET-CHAR-ROBIN-PRIVATE'
            : 'ASSET-CHAR-ROBIN-PUBLIC',
        );
        cy = drawParagraph(
          rc,
          txt(
            '03 · 伴侣访谈 · Robin Hale',
            '03 · Partner Interview · Robin Hale',
            view.locale,
          ),
          x,
          cy,
          w,
          24,
          PALETTE.inkPrimary,
          500,
          1.3,
        );
        cy += 8;
        if (portraitSrc) {
          drawImagePlate(rc, portraitSrc, { x, y: cy, w: 180, h: 220 }, { cover: true });
        }
        drawParagraph(
          rc,
          hasT05
            ? txt(
                '状态：最终补充供述已记录',
                'Status: Final statement logged',
                view.locale,
              )
            : hasT02
              ? txt(
                  '状态：已承认当晚到访（可切换外观档案）',
                  'Status: Visit admitted',
                  view.locale,
                )
              : txt(
                  '状态：坚称案发当晚未曾返回办公室',
                  'Status: Denies visiting that night',
                  view.locale,
                ),
          x + 196,
          cy + 8,
          w - 196,
          17,
          PALETTE.inkMuted,
          500,
          1.4,
        );
        if (canAlt) {
          drawActionBtn(
            rc,
            'robin:portrait',
            { x: x + 196, y: cy + 88, w: w - 196, h: 48 },
            view.robinPortrait === 'private'
              ? txt('切回公开外观', 'Show public look', view.locale)
              : txt('切换补充外观', 'Show alternate look', view.locale),
            () => actions.toggleRobinPortrait(),
            { fontSize: 16 },
          );
        }
        drawActionBtn(
          rc,
          'robin:tray-toggle',
          { x: x + 196, y: cy + 150, w: w - 196, h: 52 },
          txt('呈递证据质证', 'Present Evidence', view.locale),
          () => actions.toggleRobinTray(),
          { primary: !view.robinTrayOpen && !hasT05, fontSize: 18 },
        );
        cy += 234;

        const nodes = getVisiblePartnerInterviewNodes(
          view.state.progress,
          view.robinAsked,
        );
        const currentNode = nodes.find((n) => n.id === view.robinTopic) ?? nodes[0]!;
        const reply = isZh
          ? currentNode.partnerReply['zh-CN']
          : currentNode.partnerReply['en-US'];
        const rh = measureParagraphHeight(rc, reply, w - 28, 19, 400, 1.48);
        drawPanelBox(ctx, { x, y: cy, w, h: rh + 54 }, { accentLeft: true });
        drawParagraph(
          rc,
          isZh ? currentNode.topicLabel['zh-CN'] : currentNode.topicLabel['en-US'],
          x + 14,
          cy + 10,
          w - 28,
          16,
          PALETTE.inkSecondary,
          600,
          1.3,
        );
        drawParagraph(
          rc,
          reply,
          x + 14,
          cy + 38,
          w - 28,
          19,
          PALETTE.inkPrimary,
          400,
          1.48,
        );
        cy += rh + 68;

        for (const n of nodes) {
          drawActionBtn(
            rc,
            `robin:topic:${n.id}`,
            { x, y: cy, w, h: 48 },
            isZh ? n.topicLabel['zh-CN'] : n.topicLabel['en-US'],
            () => actions.selectRobinTopic(n.id),
            { active: n.id === currentNode.id, fontSize: 17 },
          );
          cy += 54;
        }

        if (view.robinTrayOpen) {
          cy += 8;
          cy = drawParagraph(
            rc,
            txt(
              '选择一份客观记录呈递给 Robin：',
              'Select a record to present:',
              view.locale,
            ),
            x,
            cy,
            w,
            17,
            PALETTE.ruleActive,
            600,
          );
          cy += 6;
          for (const card of ROBIN_PRESENT_CARDS) {
            const unlocked =
              (!card.requiresLogSync || view.sceneFindings.cctvLogSynced) &&
              (!card.requiresItem ||
                view.state.progress.unlockedItemIds.includes(card.requiresItem));
            drawActionBtn(
              rc,
              `robin:card:${card.itemId}`,
              { x, y: cy, w, h: 52 },
              `${card.code} · ${isZh ? card.title['zh-CN'] : card.title['en-US']}${unlocked ? '' : ' (未就绪)'}`,
              () => actions.selectRobinEvidence(card.itemId),
              {
                active: view.robinPresentItem === card.itemId,
                disabled: !unlocked,
                fontSize: 16,
              },
            );
            cy += 58;
          }
          drawActionBtn(
            rc,
            'robin:present',
            { x, y: cy, w, h: 54 },
            txt('确认呈递并质证', 'Present & Confront', view.locale),
            () => actions.presentRobinEvidence(),
            { primary: true, fontSize: 19 },
          );
          cy += 66;
        }

        if (hasT02) {
          const hw = Math.floor((w - 10) / 2);
          drawActionBtn(
            rc,
            'robin:go-med',
            { x, y: cy, w: hw, h: 52 },
            txt('医学研究线 →', 'Medical Line →', view.locale),
            () => actions.setAct('medical'),
            { primary: !hasT05, fontSize: 18 },
          );
          drawActionBtn(
            rc,
            'robin:go-law',
            { x: x + hw + 10, y: cy, w: hw, h: 52 },
            txt('律师动机线 →', 'Lawyer Line →', view.locale),
            () => actions.setAct('lawyer'),
            { fontSize: 18 },
          );
          cy += 62;
          drawActionBtn(
            rc,
            'robin:go-early',
            { x, y: cy, w, h: 48 },
            txt('提前查阅底层系统审计记录', 'Open Early System Audit', view.locale),
            () => actions.enterForensics(true),
            { fontSize: 16 },
          );
          cy += 64;
        }
        break;
      }

      case 'medical': {
        const hasT03 = view.state.progress.resolvedTriggerIds.includes('T03');
        const hasT04 = view.state.progress.resolvedTriggerIds.includes('T04');
        const selectedCp = (view.sceneFindings.selectedTelemetryCheckpointId ??
          'CP-2040') as TelemetryCpId;
        cy = drawParagraph(
          rc,
          txt(
            '04 · 生理监测与研究档案',
            '04 · Telemetry & Research Dossier',
            view.locale,
          ),
          x,
          cy,
          w,
          24,
          PALETTE.inkPrimary,
          500,
          1.3,
        );
        cy += 8;
        drawTelemetryChart(rc, { x, y: cy, w, h: 220 }, selectedCp);
        cy += 232;
        const cp =
          TELEMETRY_POINTS.find((p) => p.id === selectedCp) ?? TELEMETRY_POINTS[0]!;
        const cpNote = isZh ? cp.note['zh-CN'] : cp.note['en-US'];
        const cph = measureParagraphHeight(rc, cpNote, w - 24, 17, 400, 1.42);
        drawPanelBox(ctx, { x, y: cy, w, h: cph + 50 }, { accentLeft: cp.isAnomaly });
        drawParagraph(
          rc,
          isZh ? cp.label['zh-CN'] : cp.label['en-US'],
          x + 12,
          cy + 10,
          w - 24,
          18,
          PALETTE.inkPrimary,
          600,
        );
        drawParagraph(
          rc,
          cpNote,
          x + 12,
          cy + 38,
          w - 24,
          17,
          PALETTE.inkMuted,
          400,
          1.42,
        );
        cy += cph + 62;

        drawActionBtn(
          rc,
          'med:link-t03',
          { x, y: cy, w, h: 52 },
          hasT03
            ? txt('✓ 已关联 20:47 异常与 E02-B', '✓ 20:47 Linked with E02-B', view.locale)
            : txt('将选中节点与法医附注 E02-B 关联', 'Link Node to E02-B', view.locale),
          () => actions.linkTelemetrySpike(),
          { primary: !hasT03, active: hasT03, fontSize: 18 },
        );
        cy += 66;

        cy = drawParagraph(
          rc,
          txt(
            'CF-RX-07 规则核对（匹配 E02-B 生殖检验异常）',
            'CF-RX-07 Clauses (match E02-B)',
            view.locale,
          ),
          x,
          cy,
          w,
          19,
          PALETTE.inkPrimary,
          600,
        );
        cy += 8;
        for (const r of MEDICAL_RULES) {
          const rh = 68;
          drawActionBtn(
            rc,
            `med:rule:${r.id}`,
            { x, y: cy, w, h: rh },
            `${r.index} · ${isZh ? r.title['zh-CN'] : r.title['en-US']}`,
            () => actions.matchMedicalRule(r.id),
            {
              active: view.medicalRuleSelected === r.id || (hasT04 && r.id === 'rule-02'),
              disabled: !hasT03,
              fontSize: 17,
            },
          );
          cy += rh + 8;
        }
        const hw = Math.floor((w - 10) / 2);
        drawActionBtn(
          rc,
          'med:death-review',
          { x, y: cy, w: hw, h: 52 },
          view.state.deathTimingReviewRequested
            ? txt('✓ 复核 E02-A v2 已签发', '✓ E02-A v2 Issued', view.locale)
            : txt('申请死亡时间复核', 'Request Death Review', view.locale),
          () => actions.requestDeathReview(),
          { active: view.state.deathTimingReviewRequested, fontSize: 16 },
        );
        drawActionBtn(
          rc,
          'med:go-robin',
          { x: x + hw + 10, y: cy, w: hw, h: 52 },
          txt('返场质证 Robin', 'Confront Robin', view.locale),
          () => actions.setAct('interrogation'),
          {
            primary: hasT04 && !view.state.progress.resolvedTriggerIds.includes('T05'),
            fontSize: 17,
          },
        );
        cy += 64;
        drawActionBtn(
          rc,
          'med:go-law',
          { x, y: cy, w, h: 48 },
          txt('前往律师与商业动机线 →', 'Go to Lawyer & Motive →', view.locale),
          () => actions.setAct('lawyer'),
          { fontSize: 17 },
        );
        cy += 64;
        break;
      }

      case 'lawyer': {
        const hasT06 = view.state.progress.resolvedTriggerIds.includes('T06');
        const hasT07 = view.state.progress.resolvedTriggerIds.includes('T07');
        const elliotSrc = rc.getPortraitSrc('ASSET-CHAR-ELLIOT');
        cy = drawParagraph(
          rc,
          txt('05 · 律师往来与商业动机', '05 · Lawyer Contacts & Motive', view.locale),
          x,
          cy,
          w,
          24,
          PALETTE.inkPrimary,
          500,
          1.3,
        );
        cy += 8;
        if (elliotSrc) {
          drawImagePlate(rc, elliotSrc, { x, y: cy, w: 140, h: 172 }, { cover: true });
        }
        drawActionBtn(
          rc,
          'law:overlap',
          { x: x + 156, y: cy + 8, w: w - 156, h: 46 },
          view.sceneFindings.inspectedLegalOverlap
            ? txt('✓ 已叠加草案窗口', '✓ Draft Window Shown', view.locale)
            : txt('叠加遗产草案窗口', 'Overlay Draft Window', view.locale),
          () => actions.toggleLegalOverlap(),
          { active: view.sceneFindings.inspectedLegalOverlap, fontSize: 16 },
        );
        drawActionBtn(
          rc,
          'law:confront-t06',
          { x: x + 156, y: cy + 66, w: w - 156, h: 52 },
          hasT06
            ? txt('✓ 律师泄密已核清', '✓ Disclosure Verified', view.locale)
            : txt('质证律师联络窗口', 'Confront Elliot', view.locale),
          () => actions.confrontElliot(),
          { primary: !hasT06, active: hasT06, fontSize: 17 },
        );
        cy += 186;

        for (const c of LAWYER_CONTACTS) {
          drawPanelBox(
            ctx,
            { x, y: cy, w, h: 54 },
            { accentLeft: view.sceneFindings.inspectedLegalOverlap && c.overlapsDraft },
          );
          drawParagraph(
            rc,
            `${c.day} ${c.time} · ${isZh ? c.summary['zh-CN'] : c.summary['en-US']} — ${isZh ? c.milestone['zh-CN'] : c.milestone['en-US']}`,
            x + 12,
            cy + 14,
            w - 24,
            16,
            PALETTE.inkMuted,
            400,
            1.35,
          );
          cy += 60;
        }

        const lNodes = getVisibleLawyerInterviewNodes(
          view.state.progress,
          view.elliotAsked,
        );
        const lCur = lNodes.find((n) => n.id === view.elliotTopic) ?? lNodes[0]!;
        const lReply = isZh ? lCur.lawyerReply['zh-CN'] : lCur.lawyerReply['en-US'];
        const lH = measureParagraphHeight(rc, lReply, w - 24, 17, 400, 1.42);
        drawPanelBox(ctx, { x, y: cy, w, h: lH + 24 }, { accentLeft: true });
        drawParagraph(
          rc,
          lReply,
          x + 12,
          cy + 12,
          w - 24,
          17,
          PALETTE.inkPrimary,
          400,
          1.42,
        );
        cy += lH + 34;

        for (const n of lNodes.slice(0, 4)) {
          drawActionBtn(
            rc,
            `law:topic:${n.id}`,
            { x, y: cy, w, h: 44 },
            isZh ? n.topicLabel['zh-CN'] : n.topicLabel['en-US'],
            () => actions.selectElliotTopic(n.id),
            { active: n.id === lCur.id, fontSize: 15 },
          );
          cy += 50;
        }

        cy += 8;
        cy = drawParagraph(
          rc,
          txt(
            '维修工单与风险知情记录（E09-A）',
            'Maintenance Work Orders (E09-A)',
            view.locale,
          ),
          x,
          cy,
          w,
          19,
          PALETTE.inkPrimary,
          600,
        );
        cy += 6;
        for (const wo of MAINTENANCE_ORDERS) {
          const text = `${wo.code} · ${isZh ? wo.title['zh-CN'] : wo.title['en-US']} — ${isZh ? wo.detail['zh-CN'] : wo.detail['en-US']}`;
          const wh = measureParagraphHeight(rc, text, w - 24, 16, 400, 1.4);
          drawPanelBox(ctx, { x, y: cy, w, h: wh + 20 }, { accentLeft: wo.isReceipt });
          drawParagraph(
            rc,
            text,
            x + 12,
            cy + 10,
            w - 24,
            16,
            PALETTE.inkMuted,
            400,
            1.4,
          );
          cy += wh + 26;
        }

        drawActionBtn(
          rc,
          'law:file-t07',
          { x, y: cy, w, h: 54 },
          hasT07
            ? txt('✓ 已合卷并记录 Daniel 认罪', '✓ Confession Recorded', view.locale)
            : txt('合卷现行遗嘱与高风险签收单', 'File Will & Risk Receipt', view.locale),
          () => actions.fileMotiveAndConfession(),
          { primary: hasT06 && !hasT07, active: hasT07, fontSize: 18 },
        );
        cy += 64;
        drawActionBtn(
          rc,
          'law:go-handoff',
          { x, y: cy, w, h: 54 },
          txt('进入下一章：底层核查 →', 'Next Chapter: Audit →', view.locale),
          () => actions.setAct('handoff'),
          { primary: hasT07, fontSize: 19 },
        );
        cy += 72;
        break;
      }

      case 'handoff': {
        const confessed = view.state.progress.resolvedTriggerIds.includes('T07');
        drawImagePlate(
          rc,
          confessed ? DOUYIN_HERO_MEDIA.src : DOUYIN_DESK_MEDIA.src,
          { x, y: cy, w, h: 200 },
          { cover: true },
        );
        cy += 216;
        cy = drawParagraph(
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
          cy,
          w,
          15,
          PALETTE.accentRed,
          600,
        );
        cy += 6;
        cy = drawParagraph(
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
          cy,
          w,
          26,
          PALETTE.inkPrimary,
          500,
          1.3,
        );
        cy += 10;
        cy = drawParagraph(
          rc,
          txt(
            '动机与认罪仍不能替代对设备实际执行结果的独立核验。带着已核实的档案继续进入时间线重建与数字取证。',
            'Motive and confession never substitute for verifying actual execution. Proceed into timeline reconstruction and digital forensics.',
            view.locale,
          ),
          x,
          cy,
          w,
          19,
          PALETTE.inkMuted,
          400,
          1.48,
        );
        cy += 20;
        drawActionBtn(
          rc,
          'handoff:continue',
          { x, y: cy, w, h: 58 },
          txt('继续调查：进入取证复核 →', 'Continue Investigation →', view.locale),
          () => actions.enterForensics(!fxReady(view.state)),
          { primary: true, fontSize: 20 },
        );
        cy += 70;
        drawActionBtn(
          rc,
          'handoff:return',
          { x, y: cy, w, h: 48 },
          txt('返回继续追查前序线索', 'Return to Open Leads', view.locale),
          () => actions.setAct('medical'),
          { fontSize: 17 },
        );
        cy += 64;
        break;
      }
    }
  }

  // Draw sticky chrome on top last so it always wins hit order and stays crisp
  drawPortraitChrome(rc);
  return cy - (viewport.y - scrollY) + 48;
}

function renderPortraitForensics(
  rc: RenderFrameContext,
  x: number,
  startY: number,
  w: number,
): number {
  const { view, actions, ctx } = rc;
  const isZh = view.locale === 'zh-CN';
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
      24,
      PALETTE.inkPrimary,
      500,
    );
    cy += 8;
    cy = renderPortraitAuditBlock(rc, x, cy, w);
    drawActionBtn(
      rc,
      'fx:early-exit',
      { x, y: cy, w, h: 50 },
      txt('返回前段补查线索', 'Return for Earlier Leads', view.locale),
      () => actions.exitForensicsToFirstHalf(),
      { fontSize: 18 },
    );
    return cy + 68;
  }

  if (!valid) {
    cy = drawParagraph(
      rc,
      txt('还需前段调查材料', 'Earlier findings needed', view.locale),
      x,
      cy,
      w,
      24,
      PALETTE.inkPrimary,
      500,
    );
    cy += 8;
    cy = drawParagraph(
      rc,
      txt(
        '可返回前段完成伴侣、医学与律师核实，或按现有材料提前进入结案草稿。',
        'Return to finish earlier leads, or review the closing report with current findings.',
        view.locale,
      ),
      x,
      cy,
      w,
      18,
      PALETTE.inkMuted,
      400,
      1.45,
    );
    cy += 16;
    drawActionBtn(
      rc,
      'fx:back-first',
      { x, y: cy, w, h: 52 },
      txt('返回前段调查', 'Return', view.locale),
      () => actions.exitForensicsToFirstHalf(),
      { primary: true, fontSize: 19 },
    );
    cy += 62;
    drawActionBtn(
      rc,
      'fx:open-report-early',
      { x, y: cy, w, h: 48 },
      txt('按现有材料查看结案报告', 'View Report Draft', view.locale),
      () => actions.openReport('open'),
      { fontSize: 17 },
    );
    return cy + 68;
  }

  if (view.forensicsView === 'opening') {
    drawImagePlate(
      rc,
      DOUYIN_CORRIDOR_MEDIA.src,
      { x, y: cy, w, h: 170 },
      { cover: true },
    );
    cy += 184;
    cy = drawParagraph(
      rc,
      txt('碎玻璃旁，谁来过？', 'Who was there?', view.locale),
      x,
      cy,
      w,
      28,
      PALETTE.inkPrimary,
      500,
    );
    cy += 8;
    cy = drawParagraph(
      rc,
      txt(
        '先选定一个可被推翻的初始假说，再用时间线与系统审计去检验它。',
        'Choose a testable working theory before checking chronology and audit logs.',
        view.locale,
      ),
      x,
      cy,
      w,
      18,
      PALETTE.inkMuted,
      400,
      1.45,
    );
    cy += 14;
    (['ceo', 'partner', 'lawyer', 'open'] as const).forEach((id) => {
      drawActionBtn(
        rc,
        `fx:theory:${id}`,
        { x, y: cy, w, h: 50 },
        id === 'open'
          ? txt('暂不指认 · 自选核查方向', 'Suspend blame · Open audit', view.locale)
          : getLeadLabel(id as Theory, view.locale),
        () => actions.chooseTheory(id),
        { active: view.theory === id, fontSize: 18 },
      );
      cy += 56;
    });
    cy += 6;
    cy = drawParagraph(
      rc,
      txt('预设疑点备忘（免键盘录入）', 'Preset doubt note', view.locale),
      x,
      cy,
      w,
      16,
      PALETTE.inkSecondary,
      600,
    );
    cy += 6;
    for (const p of PRESET_THEORY_NOTES) {
      drawActionBtn(
        rc,
        `fx:note:${p.id}`,
        { x, y: cy, w, h: 44 },
        isZh ? p.label['zh-CN'] : p.label['en-US'],
        () => actions.choosePresetTheoryNote(p.id),
        { active: view.presetTheoryNoteId === p.id, fontSize: 15 },
      );
      cy += 50;
    }
    cy += 8;
    drawActionBtn(
      rc,
      'fx:start-timeline',
      { x, y: cy, w, h: 56 },
      fxHas(view.state, 'T11')
        ? txt('继续底层审计 →', 'Resume Audit →', view.locale)
        : txt('重建客观时间线 →', 'Reconstruct Timeline →', view.locale),
      () => actions.setForensicsView(fxHas(view.state, 'T11') ? 'audit' : 'timeline'),
      { primary: true, fontSize: 20 },
    );
    cy += 66;
    drawActionBtn(
      rc,
      'fx:go-daniel',
      { x, y: cy, w, h: 48 },
      txt('先访谈 Daniel Reed', 'Interview Daniel Reed', view.locale),
      () => actions.setForensicsView('interview'),
      { fontSize: 17 },
    );
    return cy + 66;
  }

  if (view.forensicsView === 'timeline') {
    cy = drawParagraph(
      rc,
      txt('客观时间线重建', 'Chronology Reconstruction', view.locale),
      x,
      cy,
      w,
      24,
      PALETTE.inkPrimary,
      500,
    );
    cy += 6;
    cy = drawParagraph(
      rc,
      txt(
        '先点选一条记录，再点选目标位置（客观记录按时间排序，推测放入待核区）。',
        'Tap a fragment, then tap its target slot.',
        view.locale,
      ),
      x,
      cy,
      w,
      16,
      PALETTE.inkMuted,
      400,
      1.4,
    );
    cy += 10;
    for (const id of fragmentIds) {
      const f = fragments[id];
      const placed = view.board[id];
      const slotTxt = placed
        ? isZh
          ? SLOT_LABELS[placed]!['zh-CN']
          : SLOT_LABELS[placed]!['en-US']
        : txt('未归位', 'Unplaced', view.locale);
      drawActionBtn(
        rc,
        `board:frag:${id}`,
        { x, y: cy, w, h: 48 },
        `[${f.source}] ${isZh ? f.title['zh-CN'] : f.title['en-US']} — ${slotTxt}`,
        () => actions.selectBoardFragment(id),
        { active: view.selectedFragment === id, fontSize: 16 },
      );
      cy += 54;
    }
    cy += 8;
    const targetSlots = [...slots, 'pending'] as const;
    const bw = Math.floor((w - 10) / 3);
    targetSlots.forEach((s, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      drawActionBtn(
        rc,
        `board:slot:${s}`,
        { x: x + col * (bw + 5), y: cy + row * 48, w: bw, h: 42 },
        isZh ? SLOT_LABELS[s]!['zh-CN'] : SLOT_LABELS[s]!['en-US'],
        () => actions.placeBoardFragment(s),
        { disabled: !view.selectedFragment, fontSize: 15 },
      );
    });
    cy += 108;

    cy = drawParagraph(
      rc,
      txt('死亡时间依据：', 'Death window source:', view.locale),
      x,
      cy,
      w,
      17,
      PALETTE.inkPrimary,
      600,
    );
    cy += 4;
    const tw = Math.floor((w - 10) / 3);
    (['signal', 'v1', 'v2'] as const).forEach((t, i) => {
      drawActionBtn(
        rc,
        `board:timing:${t}`,
        { x: x + i * (tw + 5), y: cy, w: tw, h: 44 },
        t === 'signal'
          ? txt('传感器失联', 'Signal loss', view.locale)
          : t === 'v1'
            ? txt('初检估计', 'E02-A v1', view.locale)
            : txt('独立复核', 'E02-A v2', view.locale),
        () => actions.setBoardTiming(t),
        { active: view.board.timing === t, fontSize: 15 },
      );
    });
    cy += 54;

    cy = drawParagraph(
      rc,
      txt('到访时间依据：', 'Arrival source:', view.locale),
      x,
      cy,
      w,
      17,
      PALETTE.inkPrimary,
      600,
    );
    cy += 4;
    (['reservation', 'testimony', 'elevator'] as const).forEach((a, i) => {
      drawActionBtn(
        rc,
        `board:arrival:${a}`,
        { x: x + i * (tw + 5), y: cy, w: tw, h: 44 },
        a === 'reservation'
          ? txt('晚餐预约', 'Booking', view.locale)
          : a === 'testimony'
            ? txt('口头陈述', 'Testimony', view.locale)
            : txt('电梯日志', 'E03-C Log', view.locale),
        () => actions.setBoardArrival(a),
        { active: view.board.arrival === a, fontSize: 15 },
      );
    });
    cy += 60;
    drawActionBtn(
      rc,
      'board:verify',
      { x, y: cy, w, h: 56 },
      txt('核验客观时间线并进入审计', 'Verify Chronology & Audit', view.locale),
      () => actions.verifyBoard(),
      { primary: true, fontSize: 19 },
    );
    return cy + 72;
  }

  if (view.forensicsView === 'interview') {
    const src = rc.getPortraitSrc('ASSET-CHAR-DANIEL');
    if (src) drawImagePlate(rc, src, { x, y: cy, w: 160, h: 196 }, { cover: true });
    drawParagraph(
      rc,
      'Daniel Reed · CEO',
      x + 176,
      cy + 12,
      w - 176,
      22,
      PALETTE.inkPrimary,
      600,
    );
    drawActionBtn(
      rc,
      'daniel:confront',
      { x: x + 176, y: cy + 88, w: w - 176, h: 52 },
      fxHas(view.state, 'T07')
        ? txt('✓ 已核录补充陈述', '✓ Logged', view.locale)
        : txt('出示 E09-A 签收单质证', 'Present E09-A', view.locale),
      () => actions.confrontDaniel(),
      { primary: !fxHas(view.state, 'T07'), fontSize: 16 },
    );
    cy += 210;
    const nodes = getVisibleCeoInterviewNodes(view.state.progress, view.danielAsked);
    const cur = nodes.find((n) => n.id === view.danielTopic) ?? nodes[0]!;
    const reply = isZh ? cur.ceoReply['zh-CN'] : cur.ceoReply['en-US'];
    const rh = measureParagraphHeight(rc, reply, w - 24, 18, 400, 1.45);
    drawPanelBox(ctx, { x, y: cy, w, h: rh + 24 }, { accentLeft: true });
    drawParagraph(rc, reply, x + 12, cy + 12, w - 24, 18, PALETTE.inkPrimary, 400, 1.45);
    cy += rh + 34;
    for (const n of nodes.slice(0, 6)) {
      drawActionBtn(
        rc,
        `daniel:topic:${n.id}`,
        { x, y: cy, w, h: 46 },
        isZh ? n.topicLabel['zh-CN'] : n.topicLabel['en-US'],
        () => actions.selectDanielTopic(n.id),
        { active: n.id === cur.id, fontSize: 16 },
      );
      cy += 52;
    }
    return cy + 20;
  }

  if (view.forensicsView === 'audit') {
    cy = drawParagraph(
      rc,
      txt('底层系统与设备审计', 'System & Device Audit', view.locale),
      x,
      cy,
      w,
      24,
      PALETTE.inkPrimary,
      500,
    );
    cy += 8;
    return renderPortraitAuditBlock(rc, x, cy, w);
  }

  if (view.forensicsView === 'chain') {
    drawImagePlate(rc, DOUYIN_STREET_MEDIA.src, { x, y: cy, w, h: 170 }, { cover: true });
    cy += 184;
    cy = drawParagraph(
      rc,
      txt('因果复演总览', 'Causal Chain Synthesis', view.locale),
      x,
      cy,
      w,
      24,
      PALETTE.inkPrimary,
      500,
    );
    cy += 10;
    const steps = [
      {
        ok: fxHas(view.state, 'T11'),
        zh: '独立时间线：Robin 到访晚于死亡时间区间上限',
        en: 'Chronology: Robin arrived after death window',
      },
      {
        ok: fxHas(view.state, 'T08'),
        zh: '控制权：自动任务在告警期间持有设备控制权',
        en: 'Control: automated task held device control',
      },
      {
        ok: fxHas(view.state, 'T09'),
        zh: '终端执行：管理端受理未在设备端完成实际执行',
        en: 'Execution: console receipt unexecuted on device',
      },
      {
        ok: fxHas(view.state, 'T10'),
        zh: '物理致因：已知组件脆弱风险导致复合损伤事故',
        en: 'Physical cause: known assembly hazard caused accident',
      },
    ];
    for (const s of steps) {
      drawPanelBox(ctx, { x, y: cy, w, h: 58 }, { accentLeft: s.ok });
      drawParagraph(
        rc,
        `${s.ok ? '✓' : '○'} ${txt(s.zh, s.en, view.locale)}`,
        x + 12,
        cy + 16,
        w - 24,
        17,
        s.ok ? PALETTE.inkPrimary : PALETTE.inkSecondary,
        500,
        1.35,
      );
      cy += 66;
    }
    cy += 8;
    drawActionBtn(
      rc,
      'chain:to-report',
      { x, y: cy, w, h: 56 },
      txt('前往签署最终结案报告 →', 'Proceed to Final Report →', view.locale),
      () => actions.openReport(reconstructed(view.findings) ? 'accident' : 'open'),
      { primary: true, fontSize: 19 },
    );
    return cy + 76;
  }

  // Truth / Closing quick entry
  return renderReportSurface(rc, x, cy, w);
}

function renderPortraitAuditBlock(
  rc: RenderFrameContext,
  x: number,
  startY: number,
  w: number,
): number {
  const { view, actions, ctx } = rc;
  const isZh = view.locale === 'zh-CN';
  let cy = startY;

  // Preset filter chips (zero free text per Douyin container rule!)
  const gap = 6;
  const cw = Math.floor((w - gap * 2) / 3);
  AUDIT_FILTER_CHIPS.forEach((chip, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    drawActionBtn(
      rc,
      `audit:filter:${i}`,
      { x: x + col * (cw + gap), y: cy + row * 44, w: cw, h: 38 },
      isZh ? chip.label['zh-CN'] : chip.label['en-US'],
      () => actions.setAuditQuery(chip.query),
      { active: view.auditQuery === chip.query, fontSize: 14 },
    );
  });
  cy += Math.ceil(AUDIT_FILTER_CHIPS.length / 3) * 44 + 8;

  // Time range marker row
  cy = drawParagraph(
    rc,
    txt(
      `标记控制权占用区间（已选：${view.auditFrom ?? '--'} → ${view.auditTo ?? '--'}）`,
      `Mark control window (${view.auditFrom ?? '--'} → ${view.auditTo ?? '--'})`,
      view.locale,
    ),
    x,
    cy,
    w,
    15,
    PALETTE.inkMuted,
    600,
  );
  cy += 6;
  const tw = Math.floor((w - gap * 2) / 3);
  auditTimes.forEach((t, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const active = view.auditFrom === t || view.auditTo === t;
    drawActionBtn(
      rc,
      `audit:time:${t}`,
      { x: x + col * (tw + gap), y: cy + row * 44, w: tw, h: 38 },
      t,
      () => actions.markAuditTime(t),
      { active, fontSize: 14 },
    );
  });
  cy += Math.ceil(auditTimes.length / 3) * 44 + 10;

  const keys = queryRecords(view.auditQuery);
  for (const k of keys) {
    const e = auditEntries[k]!;
    const label = `${e.file} · ${e.time} · ${isZh ? e.label['zh-CN'] : e.label['en-US']}`;
    const sub = `${isZh ? e.source['zh-CN'] : e.source['en-US']} — ${isZh ? e.status['zh-CN'] : e.status['en-US']}`;
    const sh = measureParagraphHeight(rc, sub, w - 24, 15, 400, 1.35);
    const bh = sh + 46;
    drawPanelBox(ctx, { x, y: cy, w, h: bh });
    drawParagraph(rc, label, x + 12, cy + 8, w - 120, 16, PALETTE.inkPrimary, 600);
    drawParagraph(rc, sub, x + 12, cy + 32, w - 24, 15, PALETTE.inkMuted, 400, 1.35);
    drawActionBtn(
      rc,
      `audit:row:${k}`,
      { x: x + w - 96, y: cy + 6, w: 84, h: 34 },
      txt('核查', 'Trace', view.locale),
      () => actions.inspectAuditEntry(k),
      { fontSize: 14 },
    );
    cy += bh + 8;
  }

  drawActionBtn(
    rc,
    'audit:to-chain',
    { x, y: cy, w, h: 52 },
    txt('查看因果复演 →', 'View Causality →', view.locale),
    () => actions.setForensicsView('chain'),
    { primary: reconstructed(view.findings), fontSize: 18 },
  );
  cy += 62;
  drawActionBtn(
    rc,
    'audit:to-report',
    { x, y: cy, w, h: 48 },
    txt('前往结案报告', 'Go to Report', view.locale),
    () => actions.openReport(reconstructed(view.findings) ? 'accident' : 'open'),
    { fontSize: 17 },
  );
  return cy + 64;
}
