import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CASE_001_CONTENT_PACK } from '@/content';
import { I18nProvider, useI18n } from '@/modules/i18n';
import {
  createInitialWorkbenchState,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';
import { InvestigationExperience } from '@/components/investigation/InvestigationExperience';
import {
  CCTV_NEUTRAL_CLUE_OPTIONS,
  addExtractedClue,
  buildStageMissionBrief,
  createCctvFrameMarkClue,
  createExtractedClueFromOption,
  createInitialInvestigationUxState,
  validateExtractedCluesForTrigger,
  type InvestigationUxState,
} from '@/modules/investigation';

function TestHost({ initialState }: { initialState?: InvestigationWorkbenchState }) {
  const [state, setState] = useState<InvestigationWorkbenchState>(
    () => initialState ?? createInitialWorkbenchState(CASE_001_CONTENT_PACK),
  );
  const [uxState, setUxState] = useState<InvestigationUxState>(() =>
    createInitialInvestigationUxState(),
  );
  const { setLocale, locale } = useI18n();
  return (
    <div>
      <button
        type="button"
        data-testid="toggle-locale"
        onClick={() => setLocale(locale === 'zh-CN' ? 'en-US' : 'zh-CN')}
      >
        {locale}
      </button>
      <InvestigationExperience
        pack={CASE_001_CONTENT_PACK}
        state={state}
        onStateChange={setState}
        uxState={uxState}
        onUxStateChange={setUxState}
      />
    </div>
  );
}

function renderExperience(initialState?: InvestigationWorkbenchState) {
  return render(
    <I18nProvider>
      <TestHost initialState={initialState} />
    </I18nProvider>,
  );
}

function skipOpeningIfVisible() {
  const skip = screen.queryByTestId('opening-skip-btn');
  if (skip) {
    fireEvent.click(skip);
  }
  const tutSkip = screen.queryByTestId('tutorial-skip-btn');
  if (tutSkip) {
    fireEvent.click(tutSkip);
  }
}

function extractAndDockViaFocus(itemId: string, versionId?: string) {
  // Open via Library so any unlocked item is directly reachable
  fireEvent.click(screen.getByTestId('inv-nav-archive'));
  const itemBtn = screen.getByRole('button', { name: new RegExp(`^${itemId}\\b`) });
  fireEvent.click(itemBtn);
  if (versionId) {
    const vBtn = screen.queryByTestId(`version-tab-${versionId}`);
    if (vBtn) fireEvent.click(vBtn);
  }
  const extractor = screen.getByTestId(`clue-extractor-${itemId}`);
  // Use accessible neutral observation (Hand & Wrist) for CCTV, or core excerpt for docs
  const preferredId =
    itemId === 'E03-A' || itemId === 'E03-B'
      ? 'clue-opt-cctv-obs-hand-wrist'
      : `clue-opt-excerpt:${itemId}:${versionId ?? 'v1'}`;
  const preferredBtn = extractor.querySelector<HTMLButtonElement>(
    `[data-testid="${preferredId}"]`,
  );
  const target =
    preferredBtn ??
    extractor.querySelector<HTMLButtonElement>('[data-testid^="clue-opt-"]');
  if (target && target.getAttribute('aria-pressed') === 'false') {
    fireEvent.click(target);
  }
  fireEvent.click(screen.getByTestId(`extractor-dock-btn-${itemId}`));
}

describe('InvestigationExperience (Task 21-A unified 6-stage UX)', () => {
  it('provides neutral, spoiler-free mission briefs across all 6 stages with zero priority leaks', () => {
    const base = createInitialWorkbenchState(CASE_001_CONTENT_PACK).progress;
    const stages: Array<Parameters<typeof buildStageMissionBrief>[0]> = [
      base,
      {
        ...base,
        unlockedStageIds: [...base.unlockedStageIds, 'S2'],
        resolvedTriggerIds: ['T01'],
        unlockedItemIds: [...base.unlockedItemIds, 'E04-A', 'E04-B'],
      },
      {
        ...base,
        unlockedStageIds: [...base.unlockedStageIds, 'S2', 'S3'],
        resolvedTriggerIds: ['T01', 'T02', 'T03'],
        unlockedItemIds: [...base.unlockedItemIds, 'E05-A', 'E06-A', 'E06-B', 'E06-C'],
      },
      {
        ...base,
        unlockedStageIds: [...base.unlockedStageIds, 'S2', 'S4'],
        resolvedTriggerIds: ['T01', 'T02'],
        unlockedItemIds: [...base.unlockedItemIds, 'E07-A', 'E07-B', 'E08-A', 'E08-B'],
      },
      {
        ...base,
        unlockedStageIds: [...base.unlockedStageIds, 'S2', 'S5'],
        resolvedTriggerIds: ['T01', 'T02', 'T06'],
        unlockedItemIds: [...base.unlockedItemIds, 'E09-A', 'E10-C', 'E05-B'],
      },
      {
        ...base,
        unlockedStageIds: [...base.unlockedStageIds, 'S2', 'S6'],
        resolvedTriggerIds: ['T01', 'T02', 'T06', 'T08'],
        unlockedItemIds: [...base.unlockedItemIds, 'E10-A', 'E10-B', 'E09-B'],
      },
    ];

    const seenStages = new Set<string>();
    for (const p of stages) {
      const brief = buildStageMissionBrief(p, []);
      seenStages.add(brief.stageId);
      expect(brief.question['zh-CN']).not.toContain('建议优先');
      expect(brief.question['en-US']).not.toMatch(/recommended/i);
      expect(brief.context['zh-CN']).not.toContain('建议优先');
      expect(brief.leads.length).toBeGreaterThanOrEqual(1);
      expect(brief.leads.length).toBeLessThanOrEqual(3);
      for (const lead of brief.leads) {
        expect(lead.title['zh-CN']).not.toContain('建议优先');
        expect(lead.desc['zh-CN']).not.toContain('建议优先');
      }
    }
    expect([...seenStages]).toEqual(['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);

    // CCTV neutral observation options never reveal the decisive action
    const cctvLabels = CCTV_NEUTRAL_CLUE_OPTIONS.map((o) => o.label['zh-CN']).join(' ');
    expect(cctvLabels).not.toContain('抬腕轻触');
    expect(cctvLabels).not.toContain('反戴手表');
  });

  it('enforces active clue extraction (spatial frame mark OR neutral text) before docking fresh evidence', () => {
    renderExperience();
    skipOpeningIfVisible();

    // Desk opens on neutral Stage 1 goal (low text, zero spoilers)
    expect(screen.getByText('当前目标')).toBeInTheDocument();
    expect(screen.queryByText('建议优先')).not.toBeInTheDocument();

    // Open E03-A from desk lead
    fireEvent.click(screen.getByTestId('inv-lead-E03-A'));
    expect(screen.getByTestId('clue-extractor-E03-A')).toBeInTheDocument();

    // Attempt blind dock -> blocked!
    fireEvent.click(screen.getByTestId('extractor-dock-btn-E03-A'));
    expect(screen.getByTestId('inv-pin-blocked-notice')).toBeInTheDocument();
    expect(screen.getByText('检验台 0/2')).toBeInTheDocument();

    // Spatial frame mark toggle -> click frame -> clue extracted!
    fireEvent.click(screen.getByTestId('frame-mark-toggle-E03-A'));
    const frameCanvas = screen.getByTestId('frame-mark-canvas-E03-A');
    frameCanvas.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 320,
        height: 180,
        right: 320,
        bottom: 180,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;
    fireEvent.click(frameCanvas, { clientX: 80, clientY: 60 });
    expect(screen.getByTestId('clue-count-E03-A')).toHaveTextContent('已提取 1');

    // Now docking succeeds!
    fireEvent.click(screen.getByTestId('extractor-dock-btn-E03-A'));
    expect(screen.getAllByText('检验台 1/2').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByTestId('inv-pin-blocked-notice')).not.toBeInTheDocument();
  });

  it('preserves dock pair on wrong deduction, auto-archives and clears dock on match, and keeps locale toggle state intact', () => {
    renderExperience();
    skipOpeningIfVisible();

    extractAndDockViaFocus('E03-A', 'v1');
    extractAndDockViaFocus('E03-B', 'v1');
    expect(screen.getAllByText('检验台 2/2').length).toBeGreaterThanOrEqual(1);

    // Wrong proposition -> dock preserved!
    fireEvent.click(screen.getByTestId('inv-open-deduce-btn'));
    fireEvent.click(screen.getByTestId('inv-prop-motive_or_contact'));
    fireEvent.click(screen.getByTestId('inv-submit-deduction-btn'));
    expect(screen.getByTestId('inv-deduction-feedback')).toBeInTheDocument();
    expect(screen.getAllByText('检验台 2/2').length).toBeGreaterThanOrEqual(1);

    // Correct proposition -> auto-archived & dock cleared!
    fireEvent.click(screen.getByTestId('inv-prop-identity_link'));
    fireEvent.click(screen.getByTestId('inv-submit-deduction-btn'));
    expect(screen.getByTestId('inv-deduction-feedback')).toHaveTextContent('自动归档');
    expect(screen.getByText('检验台 0/2')).toBeInTheDocument();

    // Return to Desk shows archived finding with revisit links & live Stage 2 update (never stuck 1/6)
    expect(screen.getByTestId('inv-discovery-beat')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('inv-discovery-next-btn'));
    expect(screen.getByTestId('inv-archived-findings')).toBeInTheDocument();
    expect(screen.getByText(/T01/)).toBeInTheDocument();
    expect(screen.queryByText(/1\/6/)).not.toBeInTheDocument();

    // Switch locale EN <-> ZH keeps archived deductions intact
    fireEvent.click(screen.getByTestId('toggle-locale'));
    expect(screen.getByText('CURRENT GOAL')).toBeInTheDocument();
    expect(screen.getByTestId('inv-archived-findings')).toHaveTextContent('T01');
    fireEvent.click(screen.getByTestId('toggle-locale'));
    expect(screen.getByText('当前目标')).toBeInTheDocument();

    // Optional progressive hints drawer remains available on demand
    fireEvent.click(screen.getByTestId('hints-toggle-btn'));
    expect(screen.getByTestId('hints-panel')).toBeInTheDocument();
  });

  it('binds CCTV frame marks to the actual selected keyframe (not frame 01) and rejects irrelevant clues for deductions', () => {
    renderExperience();
    skipOpeningIfVisible();

    // Open E03-A, switch to keyframe 03 (00:05)
    fireEvent.click(screen.getByTestId('inv-lead-E03-A'));
    fireEvent.click(screen.getByTestId('cctv-kf-E03-A-03'));
    expect(screen.getByTestId('frame-mark-status-E03-A')).toHaveTextContent('帧 03');
    expect(screen.getByTestId('frame-mark-status-E03-A')).toHaveTextContent('00:05');

    fireEvent.click(screen.getByTestId('frame-mark-toggle-E03-A'));
    const canvasA = screen.getByTestId('frame-mark-canvas-E03-A');
    expect(canvasA.getAttribute('data-frame-index')).toBe('2');
    expect(canvasA.getAttribute('data-frame-src')).toContain('e03a-frame-03.jpg');
    expect(canvasA.getAttribute('data-frame-src')).not.toContain('e03a-frame-01.jpg');

    canvasA.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 320,
        height: 180,
        right: 320,
        bottom: 180,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;
    // Mark elevator door (irrelevant spot!) on frame 03
    fireEvent.click(canvasA, { clientX: 48, clientY: 81 });
    expect(screen.getByTestId('frame-marks-list-E03-A')).toHaveTextContent('帧 03');
    fireEvent.click(screen.getByTestId('extractor-dock-btn-E03-A'));

    // Switch sibling E03-B, select keyframe 02 (no fabricated timestamp!)
    fireEvent.click(screen.getByRole('button', { name: 'E03-B' }));
    fireEvent.click(screen.getByTestId('cctv-kf-E03-B-02'));
    expect(screen.getByTestId('frame-mark-status-E03-B')).toHaveTextContent('帧 02');
    expect(screen.getByTestId('frame-mark-status-E03-B')).toHaveTextContent('未记录时刻');
    fireEvent.click(screen.getByTestId('frame-mark-toggle-E03-B'));
    const canvasB = screen.getByTestId('frame-mark-canvas-E03-B');
    expect(canvasB.getAttribute('data-frame-index')).toBe('1');
    expect(canvasB.getAttribute('data-frame-src')).toContain('e03b-frame-02.jpg');

    // Pick irrelevant neutral clue (Cabin & Timing Marker) on E03-B
    fireEvent.click(screen.getByTestId('clue-opt-cctv-obs-cabin-time'));
    fireEvent.click(screen.getByTestId('extractor-dock-btn-E03-B'));

    // Submit T01 with irrelevant door mark + cabin marker -> REJECTED!
    fireEvent.click(screen.getByTestId('inv-open-deduce-btn'));
    fireEvent.click(screen.getByTestId('inv-prop-identity_link'));
    fireEvent.click(screen.getByTestId('inv-submit-deduction-btn'));
    expect(screen.getByTestId('inv-clue-relevance-error')).toBeInTheDocument();
    expect(screen.getAllByText('检验台 2/2').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByTestId('inv-archived-findings')).not.toBeInTheDocument();

    // Now return to E03-A & mark wrist area on frame 03, and E03-B wrist area on frame 02
    fireEvent.click(screen.getByRole('button', { name: '关闭' }));
    fireEvent.click(screen.getByRole('button', { name: 'E03-A' }));
    fireEvent.click(screen.getByTestId('cctv-kf-E03-A-03'));
    fireEvent.click(screen.getByTestId('frame-mark-toggle-E03-A'));
    const canvasA2 = screen.getByTestId('frame-mark-canvas-E03-A');
    canvasA2.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 320,
        height: 180,
        right: 320,
        bottom: 180,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;
    fireEvent.click(canvasA2, { clientX: 160, clientY: 100 }); // (0.50, 0.556) on frame 03

    fireEvent.click(screen.getByRole('button', { name: 'E03-B' }));
    fireEvent.click(screen.getByTestId('cctv-kf-E03-B-02'));
    fireEvent.click(screen.getByTestId('frame-mark-toggle-E03-B'));
    const canvasB2 = screen.getByTestId('frame-mark-canvas-E03-B');
    canvasB2.getBoundingClientRect = () =>
      ({
        left: 0,
        top: 0,
        width: 320,
        height: 180,
        right: 320,
        bottom: 180,
        x: 0,
        y: 0,
        toJSON: () => {},
      }) as DOMRect;
    fireEvent.click(canvasB2, { clientX: 160, clientY: 99 }); // (0.50, 0.55) on frame 02

    // Resubmit T01 -> SUCCEEDS, auto-archives, clears dock!
    fireEvent.click(screen.getByTestId('inv-open-deduce-btn'));
    fireEvent.click(screen.getByTestId('inv-prop-identity_link'));
    fireEvent.click(screen.getByTestId('inv-submit-deduction-btn'));
    expect(screen.getByTestId('inv-deduction-feedback')).toHaveTextContent('自动归档');
    expect(screen.getByText('检验台 0/2')).toBeInTheDocument();
  });

  it('validates clue relevance strictly across CCTV and document/log triggers (positive & negative)', () => {
    const faceOpt = CCTV_NEUTRAL_CLUE_OPTIONS.find(
      (o) => o.id === 'cctv-obs-face-attire',
    )!;
    const handOpt = CCTV_NEUTRAL_CLUE_OPTIONS.find(
      (o) => o.id === 'cctv-obs-hand-wrist',
    )!;
    const t01Pair = [
      { itemId: 'E03-A', versionId: 'v1' },
      { itemId: 'E03-B', versionId: 'v1' },
    ] as const;

    // Negative: irrelevant neutral options rejected
    let map = addExtractedClue({}, createExtractedClueFromOption('E03-A', 'v1', faceOpt));
    map = addExtractedClue(map, createExtractedClueFromOption('E03-B', 'v1', faceOpt));
    expect(validateExtractedCluesForTrigger('T01', t01Pair, map).ok).toBe(false);

    // Negative: wrist coords on frame 01 (hands down, no gesture) rejected
    let badFrame = addExtractedClue(
      {},
      createCctvFrameMarkClue('E03-A', 'v1', 'E03-A', 0.5, 0.55, {
        frameIndex: 0,
        frameId: 'e03a-f1',
        indexLabel: '01',
        timeSeconds: 0.6,
      }),
    );
    badFrame = addExtractedClue(
      badFrame,
      createCctvFrameMarkClue('E03-B', 'v1', 'E03-B', 0.5, 0.55, {
        frameIndex: 2,
        frameId: 'e03b-f3',
        indexLabel: '03',
        timeSeconds: null,
      }),
    );
    expect(validateExtractedCluesForTrigger('T01', t01Pair, badFrame).ok).toBe(false);

    // Positive: accessible neutral text option accepted
    let accessible = addExtractedClue(
      {},
      createExtractedClueFromOption('E03-A', 'v1', handOpt),
    );
    accessible = addExtractedClue(
      accessible,
      createExtractedClueFromOption('E03-B', 'v1', handOpt),
    );
    expect(validateExtractedCluesForTrigger('T01', t01Pair, accessible).ok).toBe(true);

    // Negative -> Positive for T03 (E05-A baseline 20:40 alone vs anomaly 20:47)
    const t03Pair = [
      { itemId: 'E05-A', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ] as const;
    let t03Map = addExtractedClue(
      {},
      {
        id: 'field:E05-A:v1:0',
        itemId: 'E05-A',
        versionId: 'v1',
        sourceKind: 'key_field',
        label: { 'zh-CN': '在场基线', 'en-US': 'Baseline' },
      },
    );
    t03Map = addExtractedClue(t03Map, {
      id: 'field:E02-B:v1:0',
      itemId: 'E02-B',
      versionId: 'v1',
      sourceKind: 'key_field',
      label: { 'zh-CN': '发现类别', 'en-US': 'Category' },
    });
    expect(validateExtractedCluesForTrigger('T03', t03Pair, t03Map).ok).toBe(false);
    t03Map = addExtractedClue(t03Map, {
      id: 'field:E05-A:v1:1',
      itemId: 'E05-A',
      versionId: 'v1',
      sourceKind: 'key_field',
      label: { 'zh-CN': '异常时刻', 'en-US': 'Anomaly' },
    });
    expect(validateExtractedCluesForTrigger('T03', t03Pair, t03Map).ok).toBe(true);

    // Negative -> Positive for T09 (E10-A 20:50 occupancy check alone vs R-8841 row)
    const t09Pair = [
      { itemId: 'E10-A', versionId: 'v1' },
      { itemId: 'E10-B', versionId: 'v1' },
    ] as const;
    let t09Map = addExtractedClue(
      {},
      {
        id: 'audit:E10-A:v1:0',
        itemId: 'E10-A',
        versionId: 'v1',
        sourceKind: 'audit_row',
        label: { 'zh-CN': '20:50 查看办公区占用信息', 'en-US': '20:50 Occupancy check' },
      },
    );
    t09Map = addExtractedClue(t09Map, {
      id: 'audit:E10-B:v1:0',
      itemId: 'E10-B',
      versionId: 'v1',
      sourceKind: 'audit_row',
      label: { 'zh-CN': '20:49 自动环境任务', 'en-US': '20:49 Auto task' },
    });
    expect(validateExtractedCluesForTrigger('T09', t09Pair, t09Map).ok).toBe(false);
    t09Map = addExtractedClue(t09Map, {
      id: 'field:E10-A:v1:0',
      itemId: 'E10-A',
      versionId: 'v1',
      sourceKind: 'key_field',
      label: { 'zh-CN': '统一事件标识', 'en-US': 'Event ID' },
    });
    t09Map = addExtractedClue(t09Map, {
      id: 'field:E10-B:v1:1',
      itemId: 'E10-B',
      versionId: 'v1',
      sourceKind: 'key_field',
      label: { 'zh-CN': '实际执行结果', 'en-US': 'Execution result' },
    });
    expect(validateExtractedCluesForTrigger('T09', t09Pair, t09Map).ok).toBe(true);
  });

  it('launches interactive Room 501 practice by default, supports full completion, skip, and replay', () => {
    renderExperience();
    const openSkip = screen.queryByTestId('opening-skip-btn');
    if (openSkip) fireEvent.click(openSkip);

    // Practice starts by default
    expect(screen.getByTestId('interactive-tutorial')).toBeInTheDocument();

    // Step 1: Open desk statement
    fireEvent.click(screen.getByTestId('tut-file-statement'));
    // Step 2: Pick contradicting time sentence
    fireEvent.click(screen.getByTestId('tut-pick-statement-key'));
    // Step 3: Open access log & pick 22:14 row
    fireEvent.click(screen.getByTestId('tut-file-access'));
    fireEvent.click(screen.getByTestId('tut-pick-access-key'));
    // Step 4: Compare -> pick Testimony vs Log -> Submit
    fireEvent.click(screen.getByTestId('tut-open-compare-btn'));
    fireEvent.click(screen.getByTestId('tut-claim-contradiction'));
    fireEvent.click(screen.getByTestId('tut-submit-btn'));

    // Done card -> enter formal case
    expect(screen.getByTestId('tutorial-done-card')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('tutorial-enter-case-btn'));
    expect(screen.getByText('当前目标')).toBeInTheDocument();

    // Full dossier body is collapsed by default inside compact reader mode
    fireEvent.click(screen.getByTestId('inv-lead-E02-A'));
    expect(screen.getByTestId('reader-body-details-E02-A')).not.toHaveAttribute('open');

    // Replay practice from More menu
    fireEvent.click(screen.getByTestId('inv-nav-more'));
    fireEvent.click(screen.getByTestId('inv-replay-tutorial-btn'));
    expect(screen.getByTestId('interactive-tutorial')).toBeInTheDocument();

    // Skip works cleanly too
    fireEvent.click(screen.getByTestId('tutorial-skip-btn'));
    expect(screen.getByText('当前目标')).toBeInTheDocument();
  });
});
