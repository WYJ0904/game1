import type { EvidenceItemId } from '@/content';
import { versionKey } from '@/content';
import { getEligibleHintTargets } from '@/modules/guidance/hints';
import {
  getVisibleCharacters,
  getVisibleEvidenceItemDetail,
  getVisibleEvidenceItems,
} from '@/modules/workbench/selectors';
import { projectRelationshipGraph } from '@/modules/workbench/relationships';
import { projectTimelineEvents } from '@/modules/workbench/timeline';
import {
  has as fxHas,
  ready as fxReady,
  sourcesForReport as fxSourcesForReport,
} from '@/pages/forensics/caseBridge';
import { theories, type Theory } from '@/pages/forensics/investigation';
import { DOUYIN_CHARACTER_MEDIA, getDouyinRecordMedia } from '../mediaMap';
import { DOUYIN_NOTE_KIND_LABELS, DOUYIN_PRESET_NOTE_TEMPLATES } from '../notePresets';
import {
  PALETTE,
  drawActionBtn,
  drawHairline,
  drawImagePlate,
  drawPanelBox,
  drawParagraph,
  makeFont,
  measureParagraphHeight,
  txt,
} from './drawHelpers';
import type { RenderFrameContext, ToolsTabId } from './types';

export const FIRST_HALF_ACTS: readonly {
  readonly id:
    'opening' | 'scene' | 'cctv' | 'interrogation' | 'medical' | 'lawyer' | 'handoff';
  readonly zh: string;
  readonly en: string;
}[] = [
  { id: 'opening', zh: '序幕', en: 'Brief' },
  { id: 'scene', zh: '现场', en: 'Scene' },
  { id: 'cctv', zh: '监控', en: 'CCTV' },
  { id: 'interrogation', zh: '访谈', en: 'Robin' },
  { id: 'medical', zh: '医学', en: 'Med' },
  { id: 'lawyer', zh: '律师', en: 'Law' },
  { id: 'handoff', zh: '核查', en: 'Audit' },
];

export function renderNoticeBanner(
  rc: RenderFrameContext,
  x: number,
  y: number,
  w: number,
): number {
  const n = rc.view.notice;
  if (!n) return y;
  const fs = rc.edition === 'landscape' ? 15 : 17;
  const pad = 12;
  const titleH = measureParagraphHeight(rc, n.title, w - pad * 2 - 48, fs + 1, 600, 1.3);
  const bodyH = measureParagraphHeight(rc, n.body, w - pad * 2 - 48, fs, 400, 1.38);
  const h = pad * 2 + titleH + 4 + bodyH;
  const accent =
    n.kind === 'error'
      ? PALETTE.accentRed
      : n.kind === 'success'
        ? '#d4d4d8'
        : PALETTE.borderHairline;

  drawPanelBox(
    rc.ctx,
    { x, y, w, h },
    { fill: '#121215', border: accent, accentLeft: true },
  );
  drawParagraph(
    rc,
    n.title,
    x + pad,
    y + pad,
    w - pad * 2 - 48,
    fs + 1,
    PALETTE.inkPrimary,
    600,
    1.3,
  );
  drawParagraph(
    rc,
    n.body,
    x + pad,
    y + pad + titleH + 4,
    w - pad * 2 - 48,
    fs,
    PALETTE.inkMuted,
    400,
    1.38,
  );
  drawActionBtn(
    rc,
    'notice:close',
    { x: x + w - 44, y: y + 8, w: 36, h: 36 },
    '×',
    () => rc.actions.clearNotice(),
    { fontSize: 18 },
  );
  return y + h + 12;
}

export function renderToolsDrawerContent(
  rc: RenderFrameContext,
  x: number,
  y: number,
  w: number,
): number {
  const { view, actions, ctx, host } = rc;
  const isZh = view.locale === 'zh-CN';
  const fs = rc.edition === 'landscape' ? 15 : 17;
  let cy = y;

  const tabs: Array<{ id: ToolsTabId; label: string }> = [
    { id: 'archive', label: txt('卷宗', 'Files', view.locale) },
    { id: 'characters', label: txt('人物', 'People', view.locale) },
    { id: 'timeline', label: txt('时间', 'Time', view.locale) },
    { id: 'notes', label: txt('笔记', 'Notes', view.locale) },
    { id: 'hints', label: txt('提示', 'Hints', view.locale) },
  ];
  const gap = 6;
  const btnH = rc.edition === 'landscape' ? 40 : 48;
  const tw = Math.floor((w - gap * (tabs.length - 1)) / tabs.length);
  tabs.forEach((t, i) => {
    drawActionBtn(
      rc,
      `tool:tab:${t.id}`,
      { x: x + i * (tw + gap), y: cy, w: tw, h: btnH },
      t.label,
      () => actions.setToolsTab(t.id),
      { active: view.toolsTab === t.id, fontSize: fs },
    );
  });
  cy += btnH + 14;

  if (view.toolsTab === 'archive') {
    const items = getVisibleEvidenceItems(view.pack, view.state.progress);
    const cols = rc.edition === 'landscape' ? 3 : 2;
    const cw = Math.floor((w - gap * (cols - 1)) / cols);
    const cardH = rc.edition === 'landscape' ? 60 : 68;
    items.forEach((item, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx = x + col * (cw + gap);
      const by = cy + row * (cardH + gap);
      const active = view.readerItemId === item.id;
      const title = `${item.id} · ${isZh ? item.title['zh-CN'] : item.title['en-US']}`;
      drawActionBtn(
        rc,
        `tool:item:${item.id}`,
        { x: bx, y: by, w: cw, h: cardH },
        title,
        () => actions.selectReaderItem(item.id),
        { active, fontSize: rc.edition === 'landscape' ? 14 : 16 },
      );
    });
    const rows = Math.ceil(items.length / cols);
    cy += rows * (cardH + gap) + 12;

    const detail = getVisibleEvidenceItemDetail(
      view.pack,
      view.state.progress,
      view.readerItemId ?? items[0]?.id ?? null,
    );
    if (detail) {
      drawHairline(ctx, x, cy, w);
      cy += 12;
      const ver =
        detail.versions.find((v) => v.versionId === view.readerVersionId) ??
        detail.versions[detail.versions.length - 1]!;
      if (detail.versions.length > 1) {
        const vw = Math.floor(
          (w - gap * (detail.versions.length - 1)) / detail.versions.length,
        );
        detail.versions.forEach((v, i) => {
          drawActionBtn(
            rc,
            `tool:ver:${detail.item.id}:${v.versionId}`,
            { x: x + i * (vw + gap), y: cy, w: vw, h: 40 },
            `${v.versionId} · ${isZh ? v.versionLabel['zh-CN'] : v.versionLabel['en-US']}`,
            () => actions.selectReaderItem(detail.item.id, v.versionId),
            { active: v.versionId === ver.versionId, fontSize: 14 },
          );
        });
        cy += 48;
      }
      const media = getDouyinRecordMedia(detail.item.id);
      const imgH = rc.edition === 'landscape' ? 180 : 210;
      drawImagePlate(
        rc,
        media.src,
        { x, y: cy, w: Math.min(w, rc.edition === 'landscape' ? 420 : w), h: imgH },
        { cover: true },
      );
      const textX = rc.edition === 'landscape' ? x + 440 : x;
      const textW = rc.edition === 'landscape' ? w - 440 : w;
      let ty = rc.edition === 'landscape' ? cy : cy + imgH + 12;
      ty = drawParagraph(
        rc,
        `${detail.item.id} (${ver.versionId}) — ${isZh ? detail.item.title['zh-CN'] : detail.item.title['en-US']}`,
        textX,
        ty,
        textW,
        fs + 2,
        PALETTE.inkPrimary,
        600,
        1.35,
      );
      ty += 6;
      ty = drawParagraph(
        rc,
        isZh ? ver.summary['zh-CN'] : ver.summary['en-US'],
        textX,
        ty,
        textW,
        fs,
        PALETTE.ruleActive,
        500,
        1.42,
      );
      ty += 8;
      ty = drawParagraph(
        rc,
        isZh ? ver.body['zh-CN'] : ver.body['en-US'],
        textX,
        ty,
        textW,
        fs - 1,
        PALETTE.inkMuted,
        400,
        1.45,
      );
      cy = Math.max(cy + imgH + 12, ty + 16);
    }
    return cy;
  }

  if (view.toolsTab === 'characters') {
    const chars = getVisibleCharacters(view.pack, view.state.progress);
    const cols = rc.edition === 'landscape' ? 3 : 2;
    const cw = Math.floor((w - gap * (cols - 1)) / cols);
    const cardH = rc.edition === 'landscape' ? 148 : 190;
    chars.forEach((c, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const bx = x + col * (cw + gap);
      const by = cy + row * (cardH + gap);
      drawPanelBox(ctx, { x: bx, y: by, w: cw, h: cardH });
      const assetId = c.visiblePortraitIds[0];
      const asset = assetId ? DOUYIN_CHARACTER_MEDIA[assetId] : undefined;
      if (asset) {
        drawImagePlate(
          rc,
          asset.src,
          { x: bx + 8, y: by + 8, w: 72, h: 90 },
          { cover: true },
        );
      }
      drawParagraph(
        rc,
        isZh ? c.name['zh-CN'] : c.name['en-US'],
        bx + 92,
        by + 10,
        cw - 100,
        fs + 1,
        PALETTE.inkPrimary,
        600,
        1.3,
      );
      drawParagraph(
        rc,
        isZh ? c.role['zh-CN'] : c.role['en-US'],
        bx + 92,
        by + 38,
        cw - 100,
        fs - 2,
        PALETTE.inkSecondary,
        400,
        1.3,
      );
      drawParagraph(
        rc,
        isZh ? c.publicProfile.background['zh-CN'] : c.publicProfile.background['en-US'],
        bx + 8,
        by + 104,
        cw - 16,
        fs - 3,
        PALETTE.inkMuted,
        400,
        1.32,
      );
    });
    const rows = Math.ceil(chars.length / cols);
    cy += rows * (cardH + gap) + 12;

    const graph = projectRelationshipGraph(
      view.pack,
      view.state.progress,
      chars,
      view.state.notes.items,
    );
    const charName = (cid: string) => {
      const ch = chars.find((item) => item.id === cid);
      return ch ? (isZh ? ch.name['zh-CN'] : ch.name['en-US']) : cid;
    };
    cy = drawParagraph(
      rc,
      txt('当前已核实公开关系', 'Visible Relationships', view.locale),
      x,
      cy,
      w,
      fs + 1,
      PALETTE.inkPrimary,
      600,
      1.35,
    );
    cy += 6;
    for (const edge of graph.edges) {
      const line = `${charName(edge.fromCharacterId)} — ${charName(edge.toCharacterId)} · ${isZh ? edge.label['zh-CN'] : edge.label['en-US']}`;
      const lh = measureParagraphHeight(rc, line, w - 20, fs - 1, 400, 1.35);
      drawPanelBox(ctx, { x, y: cy, w, h: lh + 16 });
      drawParagraph(
        rc,
        line,
        x + 10,
        cy + 8,
        w - 20,
        fs - 1,
        PALETTE.inkMuted,
        400,
        1.35,
      );
      cy += lh + 22;
    }
    return cy;
  }

  if (view.toolsTab === 'timeline') {
    const events = projectTimelineEvents(view.pack, view.state.progress);
    for (const ev of events) {
      const head = `${isZh ? ev.displayTime['zh-CN'] : ev.displayTime['en-US']} · ${isZh ? ev.sourceLabel['zh-CN'] : ev.sourceLabel['en-US']}`;
      const desc = isZh
        ? ev.currentInterpretation['zh-CN']
        : ev.currentInterpretation['en-US'];
      const h1 = measureParagraphHeight(rc, head, w - 24, fs, 600, 1.3);
      const h2 = measureParagraphHeight(rc, desc, w - 24, fs - 2, 400, 1.38);
      drawPanelBox(
        ctx,
        { x, y: cy, w, h: h1 + h2 + 22 },
        { accentLeft: ev.hasUpdatedInterpretation },
      );
      drawParagraph(rc, head, x + 12, cy + 8, w - 24, fs, PALETTE.inkPrimary, 600, 1.3);
      drawParagraph(
        rc,
        desc,
        x + 12,
        cy + 12 + h1,
        w - 24,
        fs - 2,
        PALETTE.inkMuted,
        400,
        1.38,
      );
      cy += h1 + h2 + 30;
    }
    return cy;
  }

  if (view.toolsTab === 'notes') {
    cy = drawParagraph(
      rc,
      txt(
        '预设调查笔记（符合平台规范，免键盘录入）',
        'Preset Case Notes (No free-text input)',
        view.locale,
      ),
      x,
      cy,
      w,
      fs,
      PALETTE.inkMuted,
      500,
      1.35,
    );
    cy += 8;
    const cols = rc.edition === 'landscape' ? 4 : 2;
    const cw = Math.floor((w - gap * (cols - 1)) / cols);
    DOUYIN_PRESET_NOTE_TEMPLATES.forEach((tpl, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      drawActionBtn(
        rc,
        `note:tpl:${tpl.id}`,
        { x: x + col * (cw + gap), y: cy + row * 52, w: cw, h: 46 },
        isZh ? tpl.title['zh-CN'] : tpl.title['en-US'],
        () => actions.selectNoteTemplate(tpl.id),
        {
          active: view.selectedNoteTemplateId === tpl.id,
          fontSize: rc.edition === 'landscape' ? 13 : 15,
        },
      );
    });
    cy += Math.ceil(DOUYIN_PRESET_NOTE_TEMPLATES.length / cols) * 52 + 10;

    const chars = getVisibleCharacters(view.pack, view.state.progress);
    const chipW = Math.floor((w - gap * 2) / 3);
    chars.forEach((c, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      drawActionBtn(
        rc,
        `note:char:${c.id}`,
        { x: x + col * (chipW + gap), y: cy + row * 46, w: chipW, h: 40 },
        isZh ? c.name['zh-CN'] : c.name['en-US'],
        () => actions.toggleNoteChar(c.id),
        { active: view.selectedNoteChars.includes(c.id), fontSize: 14 },
      );
    });
    cy += Math.ceil(chars.length / 3) * 46 + 10;

    drawActionBtn(
      rc,
      'note:save',
      { x, y: cy, w: Math.min(260, w), h: 48 },
      txt('保存预设笔记', 'Save Preset Note', view.locale),
      () => actions.savePresetNote(),
      { primary: true, fontSize: fs },
    );
    cy += 62;

    if (view.state.notes.items.length === 0) {
      cy = drawParagraph(
        rc,
        txt('暂未保存笔记。', 'No notes saved yet.', view.locale),
        x,
        cy,
        w,
        fs,
        PALETTE.inkSecondary,
      );
    } else {
      for (const n of view.state.notes.items) {
        const kindLabel = DOUYIN_NOTE_KIND_LABELS[n.kind];
        const head = `[${isZh ? kindLabel['zh-CN'] : kindLabel['en-US']}] ${n.title}`;
        const h1 = measureParagraphHeight(rc, head, w - 90, fs, 600, 1.3);
        const h2 = measureParagraphHeight(rc, n.body, w - 90, fs - 2, 400, 1.35);
        const bh = Math.max(60, h1 + h2 + 22);
        drawPanelBox(ctx, { x, y: cy, w, h: bh });
        drawParagraph(rc, head, x + 12, cy + 8, w - 90, fs, PALETTE.inkPrimary, 600, 1.3);
        drawParagraph(
          rc,
          n.body,
          x + 12,
          cy + 12 + h1,
          w - 90,
          fs - 2,
          PALETTE.inkMuted,
          400,
          1.35,
        );
        drawActionBtn(
          rc,
          `note:del:${n.id}`,
          { x: x + w - 72, y: cy + 10, w: 60, h: 40 },
          txt('删除', 'Del', view.locale),
          () => actions.deleteNote(n.id),
          { fontSize: 14 },
        );
        cy += bh + 8;
      }
    }
    return cy;
  }

  // Hints tab (zero spoilers — strictly uses engine's progressive guidance!)
  const targets = getEligibleHintTargets(
    view.pack,
    view.state.progress,
    view.state.guidance,
  );
  if (targets.length === 0) {
    cy = drawParagraph(
      rc,
      txt(
        '当前阶段所有关键方向均已核实完毕。',
        'All key leads at this stage are resolved.',
        view.locale,
      ),
      x,
      cy,
      w,
      fs,
      PALETTE.inkMuted,
    );
    return cy + 20;
  }
  for (const tgt of targets) {
    const revealedTier =
      view.state.guidance.hints.revealedTierByTrigger[tgt.triggerId] ?? 0;
    const label = isZh ? tgt.directionLabel['zh-CN'] : tgt.directionLabel['en-US'];
    drawPanelBox(ctx, { x, y: cy, w, h: 66 + revealedTier * 48 });
    drawParagraph(rc, label, x + 12, cy + 12, w - 180, fs, PALETTE.inkPrimary, 600, 1.3);
    drawActionBtn(
      rc,
      `hint:next:${tgt.triggerId}`,
      { x: x + w - 156, y: cy + 10, w: 144, h: 42 },
      revealedTier >= 3
        ? txt('已展开全部', 'All shown', view.locale)
        : txt(`展开提示 (${revealedTier}/3)`, `Hint (${revealedTier}/3)`, view.locale),
      () => actions.revealNextHint(tgt.triggerId),
      { disabled: revealedTier >= 3, fontSize: 14 },
    );
    let hy = cy + 56;
    for (let i = 0; i < tgt.unlockedTiers.length; i += 1) {
      const tier = tgt.unlockedTiers[i]!;
      const body = isZh ? tier.text['zh-CN'] : tier.text['en-US'];
      drawParagraph(
        rc,
        `${tier.tier}. ${body}`,
        x + 12,
        hy,
        w - 24,
        fs - 2,
        PALETTE.inkMuted,
        400,
        1.35,
      );
      hy += 44;
    }
    cy += 76 + revealedTier * 48;
  }
  ctx.font = makeFont(13, 400, host.font);
  return cy;
}

export function renderReportSurface(
  rc: RenderFrameContext,
  x: number,
  y: number,
  w: number,
): number {
  const { view, actions, ctx } = rc;
  const isZh = view.locale === 'zh-CN';
  const fs = rc.edition === 'landscape' ? 16 : 18;
  let cy = y;

  const activeEnding = view.state.closingReport.activeEnding;
  if (activeEnding) {
    const endingDef = view.pack.endings.find((e) => e.id === activeEnding.endingId);
    const endingTitle = endingDef
      ? isZh
        ? endingDef.title['zh-CN']
        : endingDef.title['en-US']
      : activeEnding.endingId;
    cy = drawParagraph(
      rc,
      txt('结案报告已签署 · 最终结果', 'CLOSING REPORT FILED · OUTCOME', view.locale),
      x,
      cy,
      w,
      fs - 1,
      PALETTE.accentRed,
      600,
      1.3,
    );
    cy += 6;
    cy = drawParagraph(
      rc,
      endingTitle,
      x,
      cy,
      w,
      rc.edition === 'landscape' ? 30 : 32,
      PALETTE.inkPrimary,
      500,
      1.25,
    );
    cy += 12;
    const summaryText = isZh
      ? activeEnding.resolvedSummary['zh-CN']
      : activeEnding.resolvedSummary['en-US'];
    const narrativeText = isZh
      ? activeEnding.resolvedNarrative['zh-CN']
      : activeEnding.resolvedNarrative['en-US'];
    const sH = measureParagraphHeight(rc, summaryText, w - 28, fs, 500, 1.45);
    const nH = measureParagraphHeight(rc, narrativeText, w - 28, fs - 1, 400, 1.48);
    drawPanelBox(ctx, { x, y: cy, w, h: sH + nH + 40 }, { accentLeft: true });
    drawParagraph(
      rc,
      summaryText,
      x + 14,
      cy + 12,
      w - 28,
      fs,
      PALETTE.inkPrimary,
      500,
      1.45,
    );
    drawParagraph(
      rc,
      narrativeText,
      x + 14,
      cy + 24 + sH,
      w - 28,
      fs - 1,
      PALETTE.inkMuted,
      400,
      1.48,
    );
    cy += sH + nH + 56;

    const btnW = Math.min(260, Math.floor((w - 12) / 2));
    drawActionBtn(
      rc,
      'ending:return',
      { x, y: cy, w: btnW, h: 52 },
      txt('撤回并继续调查', 'Return & Revise', view.locale),
      () => actions.rollbackEnding(),
      { primary: true, fontSize: fs },
    );
    drawActionBtn(
      rc,
      'ending:restart',
      { x: x + btnW + 12, y: cy, w: btnW, h: 52 },
      view.confirmRestart
        ? txt('确认清空重玩', 'Confirm Restart', view.locale)
        : txt('重新开始本案', 'Restart Case', view.locale),
      () => actions.restartCase(),
      { fontSize: fs },
    );
    return cy + 72;
  }

  // Verdict selection + exact citation toggles
  cy = drawParagraph(
    rc,
    txt('最终结案陈述与责任判定', 'Final Closing Report & Verdict', view.locale),
    x,
    cy,
    w,
    rc.edition === 'landscape' ? 24 : 26,
    PALETTE.inkPrimary,
    500,
    1.3,
  );
  cy += 8;

  const verdicts: Array<{
    id: 'ceo' | 'partner' | 'lawyer' | 'accident' | 'open';
    zh: string;
    en: string;
  }> = [
    {
      id: 'accident',
      zh: '意外事故（系统隐患与过失）',
      en: 'Accident (system defect & negligence)',
    },
    {
      id: 'ceo',
      zh: 'Daniel Reed 故意杀人致死',
      en: 'Daniel Reed — intentional homicide',
    },
    {
      id: 'partner',
      zh: 'Robin Hale 隐瞒到访行凶',
      en: 'Robin Hale — concealed homicide',
    },
    {
      id: 'lawyer',
      zh: 'Elliot Shaw 泄密共谋谋杀',
      en: 'Elliot Shaw — conspiracy murder',
    },
    { id: 'open', zh: '暂不定罪 · 证据不足', en: 'Unresolved · insufficient evidence' },
  ];

  const cols = rc.edition === 'landscape' ? 3 : 1;
  const gap = 8;
  const vw = Math.floor((w - gap * (cols - 1)) / cols);
  verdicts.forEach((v, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    drawActionBtn(
      rc,
      `report:verdict:${v.id}`,
      { x: x + col * (vw + gap), y: cy + row * 56, w: vw, h: 48 },
      txt(v.zh, v.en, view.locale),
      () => actions.openReport(v.id),
      {
        active: (view.draftVerdict ?? 'open') === v.id,
        fontSize: rc.edition === 'landscape' ? 15 : 17,
      },
    );
  });
  cy += Math.ceil(verdicts.length / cols) * 56 + 14;

  const citations = fxSourcesForReport(view.state);
  cy = drawParagraph(
    rc,
    txt(
      `随案提交的精确版本证据（点击排除/恢复，已选 ${citations.filter((c) => !view.excludedCitations[versionKey(c.itemId, c.versionId)]).length}/${citations.length}）`,
      `Cited Evidence Editions (tap to toggle)`,
      view.locale,
    ),
    x,
    cy,
    w,
    fs - 1,
    PALETTE.inkMuted,
    500,
    1.35,
  );
  cy += 8;
  const citCols = rc.edition === 'landscape' ? 4 : 2;
  const cw = Math.floor((w - gap * (citCols - 1)) / citCols);
  citations.forEach((c, idx) => {
    const key = versionKey(c.itemId, c.versionId);
    const excluded = Boolean(view.excludedCitations[key]);
    const col = idx % citCols;
    const row = Math.floor(idx / citCols);
    drawActionBtn(
      rc,
      `report:cit:${key}`,
      { x: x + col * (cw + gap), y: cy + row * 48, w: cw, h: 42 },
      excluded ? `[已排除] ${key}` : key,
      () => actions.toggleCitationExcluded(key),
      { active: !excluded, fontSize: 15 },
    );
  });
  cy += Math.ceil(citations.length / citCols) * 48 + 18;

  const submitW = Math.min(280, Math.floor((w - 12) / 2));
  drawActionBtn(
    rc,
    'report:submit',
    { x, y: cy, w: submitW, h: 56 },
    txt('正式签署结案报告', 'Sign & File Report', view.locale),
    () => actions.submitReport(),
    { primary: true, fontSize: fs },
  );
  drawActionBtn(
    rc,
    'report:back',
    { x: x + submitW + 12, y: cy, w: Math.min(220, w - submitW - 12), h: 56 },
    txt('返回继续核查', 'Back to Audit', view.locale),
    () => actions.closeReport(),
    { fontSize: fs },
  );
  cy += 76;

  // Helpful context showing available status without spoiling exact answer
  if (!fxReady(view.state)) {
    drawParagraph(
      rc,
      txt(
        '提示：部分前段调查线索尚未完成，仍可按现有材料尝试提交或返回补查。',
        'Note: Some earlier leads remain open; you may submit now or return to investigate.',
        view.locale,
      ),
      x,
      cy,
      w,
      fs - 2,
      PALETTE.inkSecondary,
    );
    cy += 36;
  }
  return cy;
}

export function getLeadLabel(id: Theory, locale: 'zh-CN' | 'en-US'): string {
  const t = theories[id];
  return `${locale === 'zh-CN' ? t.role['zh-CN'] : t.role['en-US']} · ${t.name}`;
}

export function isEvidenceAvailable(rc: RenderFrameContext, id: EvidenceItemId): boolean {
  return rc.view.state.progress.unlockedItemIds.includes(id);
}

export function getStageProgressSummary(rc: RenderFrameContext): string {
  const count = [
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
  ].filter((id) => fxHas(rc.view.state, id as never)).length;
  return rc.view.locale === 'zh-CN' ? `已核实 ${count}/11` : `${count}/11 verified`;
}
