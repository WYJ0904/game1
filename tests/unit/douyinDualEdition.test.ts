import { describe, expect, it } from 'vitest';
import { CASE_001_CONTENT_PACK } from '@/content';
import { createGameController } from '../../douyin/core/game/controller';
import type { EditionMode, GameHostApp } from '../../douyin/core/game/types';
import { DOUYIN_CCTV_SPECS } from '../../douyin/core/mediaMap';

function makeMockCtx(width: number, height: number) {
  const drawnText: string[] = [];
  const ctx: Record<string, unknown> = {
    canvas: { width, height },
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
    measureText: (text: string) => ({ width: text.length * 9 }),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, drawnText };
}

function createHarness(edition: EditionMode) {
  const W = edition === 'landscape' ? 1560 : 720;
  const H = edition === 'landscape' ? 720 : 1560;
  const { ctx, drawnText } = makeMockCtx(W, H);
  const host: GameHostApp = {
    W,
    H,
    font: 'sans-serif',
    edition,
    safe: { left: 24, top: 24, right: W - 24, bottom: H - 24 },
    box: { left: 24, top: 24, right: W - 24, bottom: H - 24 },
    applyDesignTransform: () => {},
    invalidate: () => {},
  };
  const ctrl = createGameController(CASE_001_CONTENT_PACK, edition);
  ctrl.mount(host);
  const frame = () => {
    drawnText.length = 0;
    ctrl.render(ctx);
  };
  const tap = (id: string) => {
    frame();
    const ok = ctrl.tapHit(id);
    expect(ok, `[${edition}] Expected hit "${id}" to exist`).toBe(true);
    frame();
  };
  return { ctrl, frame, tap, drawnText };
}

const FORBIDDEN_DEV_JARGON = [
  /\bT0[1-9]\b/,
  /\bT1[01]\b/,
  /\bS[56]\b/,
  /Schema/i,
  /Codex/i,
  /测试起点/,
  /独立试玩/,
  /连续监控录像/,
];

function completeTimelineBoard(tap: (id: string) => void) {
  const placements: Array<[string, string]> = [
    ['spike', 'first'],
    ['lookup', 'second'],
    ['receipt', 'third'],
    ['alarm', 'fourth'],
    ['visit', 'after'],
    ['assault', 'pending'],
    ['execution', 'pending'],
  ];
  for (const [frag, slot] of placements) {
    tap(`board:frag:${frag}`);
    tap(`board:slot:${slot}`);
  }
  tap('board:timing:v2');
  tap('board:arrival:elevator');
  tap('board:verify');
}

function completeAudit(tap: (id: string) => void) {
  tap('audit:row:alarm');
  tap('audit:row:start');
  tap('audit:time:20:49');
  tap('audit:time:20:52');
  tap('audit:row:receipt');
  tap('audit:row:local');
  tap('audit:row:local');
  tap('audit:row:damage');
  tap('audit:row:risk');
}

describe('Douyin dual-orientation integrated 《裂痕档案》 game', () => {
  it.each<EditionMode>(['portrait', 'landscape'])(
    '[%s] runs full integrated flow, all 4 endings, non-linear early audit, and zero dev jargon',
    (edition) => {
      const { ctrl, frame, tap, drawnText } = createHarness(edition);
      frame();
      const assertNoJargon = () => {
        const text = drawnText.join('\n');
        for (const pat of FORBIDDEN_DEV_JARGON) {
          expect(text, `[${edition}] Forbidden text matched ${pat}`).not.toMatch(pat);
        }
      };
      assertNoJargon();

      // Opening -> Crime Scene -> Epistemic sort
      tap('opening:next');
      tap('opening:enter');
      assertNoJargon();
      tap('scene:zone:glass');
      tap('sort:ST-GLASS:fact');
      tap('sort:ST-HUMILIATION:hypothesis');
      tap('sort:ST-DEFENSE-WOUNDS:fact');
      tap('sort:ST-STRUGGLE:hypothesis');
      tap('sort:submit');
      expect(ctrl.getView().sceneFindings.sceneReviewComplete).toBe(true);

      // CCTV honesty & T01 + clock sync
      tap('scene:go-cctv');
      assertNoJargon();
      expect(ctrl.getHitIds()).toContain('cctv:step:E03-A');
      expect(ctrl.getHitIds()).not.toContain('cctv:play:E03-A');
      // Portrait defaults to E03-A single view, switch to E03-B to verify no autoplay
      if (edition === 'portrait') tap('cctv:side:E03-B');
      expect(ctrl.getHitIds()).not.toContain('cctv:play:E03-B');
      expect(ctrl.getHitIds()).not.toContain('cctv:step:E03-B');
      expect(drawnText.join('\n')).toContain('未记录精确时刻');
      // Transcript MUST be collapsed by default
      expect(drawnText.join('\n')).not.toContain('动作特征');

      // Media error auto-expands E03-B equivalent evidence
      const srcB = DOUYIN_CCTV_SPECS['E03-B'].keyframes[0]!.src;
      ctrl.forceMediaError(srcB);
      frame();
      expect(drawnText.join('\n')).toContain('动作特征');
      ctrl.retryMedia(srcB);
      frame();
      expect(drawnText.join('\n')).not.toContain('动作特征');

      if (edition === 'portrait') tap('cctv:side:E03-A');
      tap('cctv:step:E03-A');
      expect(ctrl.update(1.7)).toBe(true);
      tap('cctv:mark-t01');
      tap('cctv:sync-log');
      expect(ctrl.getState().progress.resolvedTriggerIds).toContain('T01');

      // Partner interrogation (T02) + unlock non-linear early audit
      tap('cctv:go-robin');
      tap('robin:tray-toggle');
      tap('robin:card:E03-C');
      tap('robin:present');
      expect(ctrl.getState().progress.resolvedTriggerIds).toContain('T02');
      assertNoJargon();

      // END-A check (early partner accusation)
      ctrl.getView().surface = 'report';
      ctrl.getView().draftVerdict = 'partner';
      tap('report:submit');
      expect(ctrl.getState().closingReport.activeEnding?.endingId).toBe('END-A');
      tap('ending:return');

      // Non-linear early audit right after T02 (before T07 confession!)
      if (ctrl.getView().surface === 'forensics') {
        ctrl.getView().surface = 'first_half';
      }
      tap('act:interrogation');
      tap('robin:go-early');
      expect(ctrl.getView().surface).toBe('forensics');
      expect(ctrl.getView().auditEarlyView).toBe(true);
      assertNoJargon();
      tap('fx:early-exit');

      // Medical research line (T03, T04, death timing review)
      tap('act:medical');
      tap('med:cp:CP-2047');
      tap('med:link-t03');
      expect(ctrl.getState().progress.resolvedTriggerIds).toContain('T03');
      tap('med:rule:rule-02');
      expect(ctrl.getState().progress.resolvedTriggerIds).toContain('T04');

      // Return confrontation Robin (T05)
      tap('med:go-robin');
      tap('robin:tray-toggle');
      tap('robin:card:E06-C');
      tap('robin:present');
      expect(ctrl.getState().progress.resolvedTriggerIds).toContain('T05');

      // Now request independent death timing review (requires T05!)
      tap('act:medical');
      tap('med:death-review');
      expect(ctrl.getState().deathTimingReviewRequested).toBe(true);

      // Lawyer line (T06) -> END-B test!
      tap('med:go-law');
      tap('law:overlap');
      tap('law:confront-t06');
      expect(ctrl.getState().progress.resolvedTriggerIds).toContain('T06');
      ctrl.getView().surface = 'report';
      ctrl.getView().draftVerdict = 'lawyer';
      tap('report:submit');
      expect(ctrl.getState().closingReport.activeEnding?.endingId).toBe('END-B');
      tap('ending:return');

      // Enter full Forensics BEFORE T07 confession -> verify objective_pre_confession END-D!
      if (ctrl.getView().surface === 'forensics') {
        ctrl.getView().surface = 'first_half';
      }
      tap('act:handoff');
      tap('handoff:continue');
      expect(ctrl.getView().surface).toBe('forensics');
      tap('fx:theory:open');
      tap('fx:start-timeline');
      completeTimelineBoard(tap);
      expect(ctrl.getState().progress.resolvedTriggerIds).toContain('T11');
      completeAudit(tap);
      expect(ctrl.getState().progress.resolvedTriggerIds).toEqual(
        expect.arrayContaining(['T08', 'T09', 'T10']),
      );
      tap('audit:to-chain');
      tap('chain:to-report');
      tap('report:submit');
      expect(ctrl.getState().closingReport.activeEnding?.endingId).toBe('END-D');
      expect(ctrl.getState().closingReport.activeEnding?.matchedPathId).toBe(
        'objective_pre_confession',
      );
      tap('ending:return');

      // Now confront Daniel (T07 confession) -> test END-C then post_confession END-D!
      tap('fx:nav:interview');
      tap('daniel:confront');
      expect(ctrl.getState().progress.resolvedTriggerIds).toContain('T07');
      assertNoJargon();

      ctrl.getView().surface = 'report';
      ctrl.getView().draftVerdict = 'ceo';
      tap('report:submit');
      expect(ctrl.getState().closingReport.activeEnding?.endingId).toBe('END-C');
      tap('ending:return');

      ctrl.getView().surface = 'report';
      ctrl.getView().draftVerdict = 'accident';
      tap('report:submit');
      expect(ctrl.getState().closingReport.activeEnding?.endingId).toBe('END-D');
      expect(ctrl.getState().closingReport.activeEnding?.matchedPathId).toBe(
        'post_confession',
      );

      // Tools drawer: preset notes + hints + locale switch
      tap('ending:return');
      tap('chrome:tools');
      tap('tool:tab:notes');
      tap('note:save');
      expect(ctrl.getState().notes.items.length).toBe(1);
      tap('chrome:locale');
      expect(ctrl.getLocale()).toBe('en-US');
      expect(ctrl.getState().notes.items.length).toBe(1);
      tap('chrome:locale');
      tap('chrome:tools');

      // Two-step restart resets everything cleanly
      ctrl.getView().surface = 'report';
      ctrl.getView().draftVerdict = 'accident';
      tap('report:submit');
      tap('ending:restart');
      expect(ctrl.getState().closingReport.activeEnding).not.toBeNull();
      tap('ending:restart');
      expect(ctrl.getState().progress.resolvedTriggerIds.length).toBe(0);
    },
  );
});
