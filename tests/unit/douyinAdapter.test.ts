import { describe, expect, it } from 'vitest';
import { CASE_001_CONTENT_PACK } from '@/content';
import {
  DOUYIN_CCTV_SPECS,
  DOUYIN_CHARACTER_MEDIA,
  DOUYIN_CORRIDOR_MEDIA,
  DOUYIN_DESK_MEDIA,
  DOUYIN_HERO_MEDIA,
  DOUYIN_STREET_MEDIA,
} from '../../douyin/core/mediaMap';
import { DOUYIN_PRESET_NOTE_TEMPLATES } from '../../douyin/core/notePresets';
import {
  createDetailController,
  type DetailController,
  type DetailHostApp,
} from '../../douyin/core/detailView';

function createMockCanvasContext() {
  const drawnText: string[] = [];
  const ctx: Record<string, unknown> = {
    canvas: { width: 720, height: 1560 },
    fillStyle: '#000000',
    strokeStyle: '#ffffff',
    lineWidth: 1,
    font: '16px sans-serif',
    textAlign: 'left',
    textBaseline: 'top',
    globalAlpha: 1,
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    closePath: () => {},
    clip: () => {},
    rect: () => {},
    moveTo: () => {},
    lineTo: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    fillText: (text: string) => {
      drawnText.push(String(text));
    },
    stroke: () => {},
    fill: () => {},
    setTransform: () => {},
    setLineDash: () => {},
    drawImage: () => {},
    measureText: (text: string) => ({ width: text.length * 10 }),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, drawnText };
}

function createHarness() {
  const { ctx, drawnText } = createMockCanvasContext();
  const host: DetailHostApp = {
    W: 720,
    H: 1560,
    font: 'sans-serif',
    safe: { left: 24, top: 80, right: 696, bottom: 1480 },
    box: { left: 24, top: 80, right: 696, bottom: 1480 },
    applyDesignTransform: () => {},
    invalidate: () => {},
  };
  const ctrl = createDetailController(CASE_001_CONTENT_PACK);
  ctrl.mount(host);
  const frame = () => {
    drawnText.length = 0;
    ctrl.render(ctx);
  };
  const tap = (id: string) => {
    frame();
    const ok = ctrl.tapHit(id);
    expect(ok, `Expected hit "${id}" to exist on tab "${ctrl.getActiveTab()}"`).toBe(
      true,
    );
    frame();
  };
  const dismissBriefing = () => {
    frame();
    if (!ctrl.getState().openingDismissed) {
      tap('opening:skip');
    }
  };
  const pinAndSubmit = (
    itemA: string,
    verA: string,
    itemB: string,
    verB: string,
    propositionId: string,
  ) => {
    tap('tab:comparison');
    if (ctrl.getState().pinnedItems.length > 0) {
      tap('cmp:clear');
    }
    for (const [itemId, verId] of [
      [itemA, verA],
      [itemB, verB],
    ] as const) {
      tap('tab:records');
      if (ctrl.getState().activePackageId !== 'all') {
        tap('filter:pkg:all');
      }
      tap(`record:${itemId}`);
      const verHit = `ver:${itemId}:${verId}`;
      if (ctrl.getHitIds().includes(verHit)) {
        tap(verHit);
      }
      // Active clue extraction gate: extract a relevant clue (accessible neutral hand/wrist for CCTV, excerpt for docs)
      const existingClues = ctrl.getExtractedClues()[`${itemId}@${verId}`] ?? [];
      const archived = ctrl
        .getArchivedDeductions()
        .some((e) =>
          e.citations.some((c) => c.itemId === itemId && c.versionId === verId),
        );
      if (existingClues.length === 0 && !archived) {
        const preferredHit =
          itemId === 'E03-A' || itemId === 'E03-B'
            ? `clue:opt:${itemId}:${verId}:cctv-obs-hand-wrist`
            : `clue:opt:${itemId}:${verId}:excerpt:${itemId}:${verId}`;
        const hitToTap = ctrl.getHitIds().includes(preferredHit)
          ? preferredHit
          : ctrl.getHitIds().find((id) => id.startsWith(`clue:opt:${itemId}:${verId}:`));
        expect(
          hitToTap,
          `Expected at least one clue extraction hit for ${itemId}@${verId}`,
        ).toBeTruthy();
        tap(hitToTap!);
      }
      tap(`pin:toggle:${itemId}:${verId}`);
    }
    tap('tab:comparison');
    tap(`prop:${propositionId}`);
    tap('cmp:submit');
    return ctrl.getState().deductionFeedback;
  };
  const fillAndSubmitReport = (opts: {
    deathNature: 'intentional_homicide' | 'accident' | 'insufficient_evidence';
    ceo: [boolean, boolean, boolean];
    partner: [boolean, boolean, boolean];
    lawyer: [boolean, boolean, boolean];
    citations: readonly string[];
  }) => {
    tap('tab:report');
    if (ctrl.getState().closingReport.activeEnding) {
      tap('ending:return');
      tap('tab:report');
    }
    tap(`report:dn:${opts.deathNature}`);
    tap(`rep:ceo:intent:${opts.ceo[0] ? 'yes' : 'no'}`);
    tap(`rep:ceo:attempt:${opts.ceo[1] ? 'yes' : 'no'}`);
    tap(`rep:ceo:death:${opts.ceo[2] ? 'yes' : 'no'}`);
    tap(`rep:partner:first:${opts.partner[0] ? 'yes' : 'no'}`);
    tap(`rep:partner:alter:${opts.partner[1] ? 'yes' : 'no'}`);
    tap(`rep:partner:death:${opts.partner[2] ? 'yes' : 'no'}`);
    tap(`rep:lawyer:leak:${opts.lawyer[0] ? 'yes' : 'no'}`);
    tap(`rep:lawyer:knew:${opts.lawyer[1] ? 'yes' : 'no'}`);
    tap(`rep:lawyer:death:${opts.lawyer[2] ? 'yes' : 'no'}`);

    if (ctrl.getState().closingReport.draft.citations.length > 0) {
      tap('report:clear-cit');
    }
    if (!ctrl.getHitIds().some((id) => id.startsWith('report:cit-opt:'))) {
      tap('report:picker-toggle');
    }
    for (const key of opts.citations) {
      const hitId = `report:cit-opt:${key}`;
      if (ctrl.getHitIds().includes(hitId)) {
        tap(hitId);
      }
    }
    tap('report:submit');
    return ctrl.getState().closingReport.activeEnding;
  };
  return {
    ctrl,
    frame,
    tap,
    dismissBriefing,
    pinAndSubmit,
    fillAndSubmitReport,
    drawnText,
  };
}

function resolveAllUpToPreConfession(
  pinAndSubmit: ReturnType<typeof createHarness>['pinAndSubmit'],
  tap: ReturnType<typeof createHarness>['tap'],
) {
  expect(pinAndSubmit('E03-A', 'v1', 'E03-B', 'v1', 'identity_link')?.status).toBe(
    'matched',
  ); // T01
  expect(
    pinAndSubmit('E03-C', 'v1', 'E04-B', 'v1', 'testimony_contradiction')?.status,
  ).toBe('matched'); // T02
  expect(pinAndSubmit('E05-A', 'v1', 'E02-B', 'v1', 'anomaly_correlation')?.status).toBe(
    'matched',
  ); // T03
  expect(pinAndSubmit('E06-B', 'v1', 'E02-B', 'v1', 'anomaly_correlation')?.status).toBe(
    'matched',
  ); // T04
  expect(
    pinAndSubmit('E06-C', 'v1', 'E04-B', 'v2', 'testimony_contradiction')?.status,
  ).toBe('matched'); // T05
  // Request independent death timing review (E02-A v2)
  tap('tab:records');
  tap('record:E02-A');
  expect(pinAndSubmit('E07-A', 'v1', 'E08-B', 'v1', 'motive_or_contact')?.status).toBe(
    'matched',
  ); // T06
  expect(
    pinAndSubmit('E05-B', 'v1', 'E10-A', 'v1', 'timeline_or_causation')?.status,
  ).toBe('matched'); // T08
  expect(
    pinAndSubmit('E10-A', 'v1', 'E10-B', 'v1', 'timeline_or_causation')?.status,
  ).toBe('matched'); // T09
  expect(
    pinAndSubmit('E09-B', 'v1', 'E10-B', 'v1', 'timeline_or_causation')?.status,
  ).toBe('matched'); // T10
  expect(
    pinAndSubmit('E02-A', 'v2', 'E03-C', 'v1', 'timeline_or_causation')?.status,
  ).toBe('matched'); // T11
}

const ALL_TRUE_CITATIONS_PRE_CONFESSION = [
  'E02-A@v2',
  'E02-B@v2',
  'E03-C@v1',
  'E04-B@v3',
  'E05-A@v1',
  'E05-B@v1',
  'E06-A@v1',
  'E06-B@v1',
  'E06-C@v1',
  'E07-A@v1',
  'E07-B@v2',
  'E08-A@v1',
  'E08-B@v1',
  'E09-A@v1',
  'E09-B@v1',
  'E10-A@v1',
  'E10-B@v1',
  'E10-C@v1',
] as const;

const ALL_TRUE_CITATIONS_POST_CONFESSION = [
  ...ALL_TRUE_CITATIONS_PRE_CONFESSION.filter((c) => c !== 'E10-C@v1'),
  'E10-C@v2',
] as const;

describe('Douyin Canvas 2D runtime adapter (shared Case 001 engine)', () => {
  it('uses only compatible JPG/keyframe assets with zero .webp or .mp4 references', () => {
    const allAssets = [
      DOUYIN_HERO_MEDIA,
      DOUYIN_CORRIDOR_MEDIA,
      DOUYIN_DESK_MEDIA,
      DOUYIN_STREET_MEDIA,
      ...Object.values(DOUYIN_CHARACTER_MEDIA).filter(Boolean),
      ...DOUYIN_CCTV_SPECS['E03-A'].keyframes,
      ...DOUYIN_CCTV_SPECS['E03-B'].keyframes,
    ];
    expect(allAssets.length).toBeGreaterThanOrEqual(19);
    for (const asset of allAssets) {
      expect(asset!.src).toMatch(/\.jpg$/i);
      expect(asset!.src).not.toMatch(/\.(webp|mp4|webm|ogg|woff2)$/i);
    }
    expect(DOUYIN_PRESET_NOTE_TEMPLATES.length).toBeGreaterThanOrEqual(8);
  });

  it('resolves all 11 triggers and reaches all 4 endings plus both true-ending paths via UI actions', () => {
    const {
      ctrl,
      frame,
      dismissBriefing,
      pinAndSubmit,
      tap,
      fillAndSubmitReport,
      drawnText,
    } = createHarness();
    dismissBriefing();

    // Lands on neutral mission desk with zero spoiled "建议优先" cues
    expect(ctrl.getActiveTab()).toBe('desk');
    frame();
    const deskText = drawnText.join('\n');
    expect(deskText).toContain('当前需要解决的问题');
    expect(deskText).not.toContain('建议优先');

    // Extraction gate blocks blind docking of fresh evidence versions
    tap('desk:lead:E03-A');
    tap('pin:toggle:E03-A:v1');
    expect(ctrl.getState().pinnedItems.length).toBe(0);
    expect(drawnText.join('\n')).toContain('请先在上方提取至少 1 处具体观察线索');

    // Wrong accusation / locked-evidence blocking before resolving T02
    expect(ctrl.getState().progress.unlockedItemIds).not.toContain('E07-A');
    expect(pinAndSubmit('E01-A', 'v1', 'E01-B', 'v1', 'identity_link')?.status).toBe(
      'insufficient',
    );
    // Error MUST preserve current dock pair & proposition for adjustment
    expect(ctrl.getState().pinnedItems.length).toBe(2);
    expect(ctrl.getState().selectedPropositionId).toBe('identity_link');

    expect(pinAndSubmit('E03-A', 'v1', 'E03-B', 'v1', 'motive_or_contact')?.status).toBe(
      'proposition_mismatch',
    );
    expect(ctrl.getState().pinnedItems.length).toBe(2);

    // Negative & frame-bound CCTV marking test on a fresh harness (zero prior hand/wrist clues)
    const fresh = createHarness();
    fresh.dismissBriefing();
    fresh.tap('tab:records');
    fresh.tap('record:E03-A');
    fresh.tap('clue:opt:E03-A:v1:cctv-obs-cabin-time');
    fresh.tap('pin:toggle:E03-A:v1');
    fresh.tap('tab:records');
    fresh.tap('record:E03-B');
    fresh.tap('clue:opt:E03-B:v1:cctv-obs-face-attire');
    fresh.tap('pin:toggle:E03-B:v1');
    fresh.tap('tab:comparison');
    fresh.tap('prop:identity_link');
    fresh.tap('cmp:submit');
    expect(fresh.ctrl.getState().progress.resolvedTriggerIds).not.toContain('T01');
    expect(fresh.ctrl.getState().pinnedItems.length).toBe(2);
    expect(fresh.drawnText.join('\n')).toContain('已提取线索不足以支撑判断');

    // Positive: frame-bound CCTV marking on E03-A frame 03 + E03-B frame 02 (no fabricated timestamp)
    fresh.tap('tab:records');
    fresh.tap('record:E03-A');
    fresh.tap('cctv:frame:E03-A:2');
    fresh.tap('cctv:mark-mode:E03-A');
    fresh.ctrl.onPointer('pointerdown', { x: 360, y: 590 }, { pointerId: 9 });
    fresh.ctrl.onPointer('pointerup', { x: 360, y: 590 }, { pointerId: 9 });
    fresh.frame();
    const e03aMarks = (fresh.ctrl.getExtractedClues()['E03-A@v1'] ?? []).filter(
      (c) => c.sourceKind === 'cctv_frame_mark',
    );
    expect(
      e03aMarks.some(
        (m) => m.framePoint?.frameIndex === 2 && m.framePoint.timeSeconds === 5,
      ),
    ).toBe(true);
    fresh.tap('tab:records');
    fresh.tap('record:E03-B');
    fresh.tap('cctv:frame:E03-B:1');
    fresh.tap('cctv:mark-mode:E03-B');
    fresh.ctrl.onPointer('pointerdown', { x: 360, y: 590 }, { pointerId: 10 });
    fresh.ctrl.onPointer('pointerup', { x: 360, y: 590 }, { pointerId: 10 });
    fresh.frame();
    const e03bMarks = (fresh.ctrl.getExtractedClues()['E03-B@v1'] ?? []).filter(
      (c) => c.sourceKind === 'cctv_frame_mark',
    );
    expect(
      e03bMarks.some(
        (m) => m.framePoint?.frameIndex === 1 && m.framePoint.timeSeconds === null,
      ),
    ).toBe(true);

    // Resubmit T01 on fresh harness -> SUCCEEDS purely from wrist-zone marks on frames 03 & 02!
    fresh.tap('tab:comparison');
    fresh.tap('cmp:submit');
    expect(fresh.ctrl.getState().progress.resolvedTriggerIds).toContain('T01');
    expect(fresh.ctrl.getState().pinnedItems.length).toBe(0);

    // T01 + T02 -> auto-archives findings & clears dock!
    expect(pinAndSubmit('E03-A', 'v1', 'E03-B', 'v1', 'identity_link')?.status).toBe(
      'matched',
    );
    expect(ctrl.getState().pinnedItems.length).toBe(0);
    expect(ctrl.getState().selectedPropositionId).toBeNull();
    expect(ctrl.getArchivedDeductions().map((d) => d.triggerId)).toContain('T01');

    // Historical archived citation can be revisited directly from Desk
    tap('tab:desk');
    tap('desk:revisit:T01:E03-A:v1');
    expect(ctrl.getActiveTab()).toBe('reader');

    expect(
      pinAndSubmit('E03-C', 'v1', 'E04-B', 'v1', 'testimony_contradiction')?.status,
    ).toBe('matched');
    expect(ctrl.getArchivedDeductions().map((d) => d.triggerId)).toContain('T02');
    const endA = fillAndSubmitReport({
      deathNature: 'intentional_homicide',
      ceo: [false, false, false],
      partner: [true, true, true],
      lawyer: [false, false, false],
      citations: ['E03-C@v1', 'E04-B@v2'],
    });
    expect(endA?.endingId).toBe('END-A');

    // Return to snapshot preserves T01/T02 progress & history!
    tap('ending:return');
    expect(ctrl.getState().progress.resolvedTriggerIds).toEqual(
      expect.arrayContaining(['T01', 'T02']),
    );
    expect(ctrl.getState().closingReport.history.length).toBe(1);

    // T06 -> test END-B (false ending)
    expect(pinAndSubmit('E07-A', 'v1', 'E08-B', 'v1', 'motive_or_contact')?.status).toBe(
      'matched',
    );
    const endB = fillAndSubmitReport({
      deathNature: 'intentional_homicide',
      ceo: [false, false, false],
      partner: [true, true, false],
      lawyer: [true, true, true],
      citations: ['E07-A@v1', 'E07-B@v2', 'E08-B@v1'],
    });
    expect(endB?.endingId).toBe('END-B');
    tap('ending:return');

    // Resolve T03, T04, T05, T08, T09, T10, T11 -> objective_pre_confession END-D!
    expect(
      pinAndSubmit('E05-A', 'v1', 'E02-B', 'v1', 'anomaly_correlation')?.status,
    ).toBe('matched');
    expect(
      pinAndSubmit('E06-B', 'v1', 'E02-B', 'v1', 'anomaly_correlation')?.status,
    ).toBe('matched');
    expect(
      pinAndSubmit('E06-C', 'v1', 'E04-B', 'v2', 'testimony_contradiction')?.status,
    ).toBe('matched');
    expect(
      pinAndSubmit('E05-B', 'v1', 'E10-A', 'v1', 'timeline_or_causation')?.status,
    ).toBe('matched');
    expect(
      pinAndSubmit('E10-A', 'v1', 'E10-B', 'v1', 'timeline_or_causation')?.status,
    ).toBe('matched');
    expect(
      pinAndSubmit('E09-B', 'v1', 'E10-B', 'v1', 'timeline_or_causation')?.status,
    ).toBe('matched');
    expect(
      pinAndSubmit('E02-A', 'v2', 'E03-C', 'v1', 'timeline_or_causation')?.status,
    ).toBe('matched');

    const endDPre = fillAndSubmitReport({
      deathNature: 'accident',
      ceo: [true, true, false],
      partner: [true, true, false],
      lawyer: [true, false, false],
      citations: ALL_TRUE_CITATIONS_PRE_CONFESSION,
    });
    expect(endDPre?.endingId).toBe('END-D');
    expect(endDPre?.matchedPathId).toBe('objective_pre_confession');
    tap('ending:return');

    // Now resolve T07 (CEO confession) -> END-C, then post_confession END-D!
    expect(pinAndSubmit('E08-A', 'v1', 'E09-A', 'v1', 'motive_or_contact')?.status).toBe(
      'matched',
    );
    expect(ctrl.getState().progress.resolvedTriggerIds.length).toBe(11);

    const endC = fillAndSubmitReport({
      deathNature: 'intentional_homicide',
      ceo: [true, true, true],
      partner: [true, true, false],
      lawyer: [true, false, false],
      citations: ['E08-A@v1', 'E09-A@v1', 'E10-A@v1', 'E10-C@v2'],
    });
    expect(endC?.endingId).toBe('END-C');
    tap('ending:return');

    const endDPost = fillAndSubmitReport({
      deathNature: 'accident',
      ceo: [true, true, false],
      partner: [true, true, false],
      lawyer: [true, false, false],
      citations: ALL_TRUE_CITATIONS_POST_CONFESSION,
    });
    expect(endDPost?.endingId).toBe('END-D');
    expect(endDPost?.matchedPathId).toBe('post_confession');

    // Two-step restart clears all progress cleanly
    tap('ending:restart');
    expect(ctrl.getState().closingReport.activeEnding).not.toBeNull();
    tap('ending:restart');
    expect(ctrl.getState().progress.resolvedTriggerIds.length).toBe(0);
    expect(ctrl.getState().closingReport.activeEnding).toBeNull();
  });

  it('supports honest CCTV keyframe sequences, default-collapsed fair clues, no E03-B autoplay, and error auto-fallback', () => {
    const { ctrl, frame, tap, dismissBriefing, drawnText } = createHarness();
    dismissBriefing();

    // --- E03-A ---
    tap('tab:records');
    tap('record:E03-A');
    expect(ctrl.getActiveTab()).toBe('reader');
    const e03aInitText = drawnText.join('\n');
    expect(e03aInitText).toContain('案发监控关键帧序列');
    expect(e03aInitText).not.toContain('连续监控录像');
    // Clue-revealing summary/body/keyFields MUST be collapsed by default
    expect(e03aInitText).not.toContain('抬腕轻触');
    expect(e03aInitText).not.toContain('动作特征');
    expect(ctrl.getHitIds()).toContain('cctv:step:E03-A');
    expect(ctrl.getHitIds()).not.toContain('cctv:play:E03-A');

    // Auto-step (honest keyframe stepping) advances E03-A
    tap('cctv:step:E03-A');
    expect(ctrl.update(1.7)).toBe(true);
    frame();

    // Direct frame switch, zoom cycle, dual compare
    tap('cctv:frame:E03-A:2');
    tap('cctv:zoom:E03-A');
    tap('cctv:compare:E03-A');

    // Force media error while transcript is STILL collapsed -> MUST auto-expand full equivalent evidence
    const srcA = DOUYIN_CCTV_SPECS['E03-A'].keyframes[2]!.src;
    ctrl.forceMediaError(srcA);
    frame();
    expect(ctrl.getHitIds().some((id) => id.endsWith(':retry'))).toBe(true);
    expect(drawnText.join('\n')).toContain('抬腕轻触');
    expect(drawnText.join('\n')).toContain('动作特征');

    // Retry clears error and returns to collapsed default since user hadn't manually toggled open
    ctrl.retryMedia(srcA);
    frame();
    expect(drawnText.join('\n')).not.toContain('动作特征');

    // Player can actively expand & collapse E03-A transcript
    tap('cctv:transcript:E03-A');
    expect(drawnText.join('\n')).toContain('动作特征');
    tap('cctv:transcript:E03-A');
    expect(drawnText.join('\n')).not.toContain('动作特征');

    // --- E03-B ---
    tap('tab:records');
    tap('record:E03-B');
    const e03bInitText = drawnText.join('\n');
    expect(e03bInitText).toContain('历史监控关键帧序列');
    expect(e03bInitText).toContain('未记录精确时刻');
    expect(e03bInitText).not.toContain('反戴手表');
    expect(e03bInitText).not.toContain('动作特征');
    // E03-B MUST have NO play, pause, or autoplay control
    expect(ctrl.getHitIds()).not.toContain('cctv:play:E03-B');
    expect(ctrl.getHitIds()).not.toContain('cctv:step:E03-B');
    expect(ctrl.update(5.0)).toBe(false);

    // Frame-by-frame review works on E03-B
    tap('cctv:next:E03-B');
    tap('cctv:prev:E03-B');
    tap('cctv:frame:E03-B:3');
    tap('cctv:zoom:E03-B');
    tap('cctv:compare:E03-B');

    // Error auto-expands E03-B equivalent evidence
    const srcB = DOUYIN_CCTV_SPECS['E03-B'].keyframes[3]!.src;
    ctrl.forceMediaError(srcB);
    frame();
    expect(drawnText.join('\n')).toContain('反戴手表');
    expect(ctrl.getHitIds().some((id) => id.endsWith(':retry'))).toBe(true);
  });

  it('synchronizes scrollY and hitboxes in the same frame when content height shrinks', () => {
    const { ctrl, frame, tap, dismissBriefing, drawnText } = createHarness();
    dismissBriefing();
    tap('tab:report');
    // Expand full evidence picker to make content tall
    tap('report:picker-toggle');
    // Real pointer drag to scroll deep down
    ctrl.onPointer('pointerdown', { x: 360, y: 1200 }, { pointerId: 1 });
    ctrl.onPointer('pointermove', { x: 360, y: 200 }, { pointerId: 1 });
    ctrl.onPointer('pointerup', { x: 360, y: 200 }, { pointerId: 1 });
    frame();
    // Collapse picker via chrome tab toggle / report picker — content shrinks abruptly!
    tap('tab:report');
    // Re-open report and confirm submit hit is cleanly reachable after re-render
    tap('report:picker-toggle');
    expect(ctrl.getHitIds()).toContain('report:submit');
    // Switching back to records and reader stays synchronized
    tap('tab:records');
    expect(drawnText.length).toBeGreaterThan(0);
    expect(ctrl.getHitIds()).toContain('record:E01-A');
  });

  it('supports preset notes without free text, locale switch without state loss, and progressive hints', () => {
    const { ctrl, tap, dismissBriefing, pinAndSubmit } = createHarness();
    dismissBriefing();

    // Preset note creation + delete
    tap('tab:notes');
    tap('note:tpl:PRESET-REL-LINK');
    tap('note:char:CHAR-ALEX');
    tap('note:char:CHAR-ROBIN');
    tap('note:save');
    expect(ctrl.getState().notes.items.length).toBe(1);
    const noteId = ctrl.getState().notes.items[0]!.id;

    // Locale switch preserves notes & state
    tap('chrome:locale');
    expect(ctrl.getLocale()).toBe('en-US');
    expect(ctrl.getState().notes.items.length).toBe(1);
    tap('chrome:locale');
    expect(ctrl.getLocale()).toBe('zh-CN');

    tap(`note:del:${noteId}`);
    expect(ctrl.getState().notes.items.length).toBe(0);

    // Progressive hints
    tap('chrome:hints');
    expect(ctrl.getHitIds()).toContain('hint:next:T01');
    tap('hint:next:T01');
    expect(ctrl.getState().guidance.hints.revealedTierByTrigger.T01).toBe(1);
    tap('hint:close');

    // Resolve T01..T11 quickly via helper verifies clean independent run
    const h2 = createHarness();
    h2.dismissBriefing();
    resolveAllUpToPreConfession(h2.pinAndSubmit, h2.tap);
    expect(h2.ctrl.getState().progress.resolvedTriggerIds.length).toBe(10);

    // Silence unused pinAndSubmit lint
    expect(pinAndSubmit).toBeTypeOf('function');
  });
});

// Keep explicit import check so unused type error never leaks
export type { DetailController };
