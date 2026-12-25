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
  buildStageMissionBrief,
  createInitialInvestigationUxState,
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
  const opts = extractor.querySelectorAll<HTMLButtonElement>(
    '[data-testid^="clue-opt-"]',
  );
  if (opts.length > 0 && opts[0]?.getAttribute('aria-pressed') === 'false') {
    fireEvent.click(opts[0]);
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

    // Desk opens on neutral Stage 1 question
    expect(screen.getByText('当前需要解决的问题')).toBeInTheDocument();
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
    fireEvent.click(screen.getByRole('button', { name: '返回调查台' }));
    expect(screen.getByTestId('inv-archived-findings')).toBeInTheDocument();
    expect(screen.getByText(/T01/)).toBeInTheDocument();
    expect(screen.queryByText(/1\/6/)).not.toBeInTheDocument();

    // Switch locale EN <-> ZH keeps archived deductions intact
    fireEvent.click(screen.getByTestId('toggle-locale'));
    expect(screen.getByText('QUESTION TO SOLVE')).toBeInTheDocument();
    expect(screen.getByTestId('inv-archived-findings')).toHaveTextContent('T01');
    fireEvent.click(screen.getByTestId('toggle-locale'));
    expect(screen.getByText('当前需要解决的问题')).toBeInTheDocument();

    // Optional progressive hints drawer remains available on demand
    fireEvent.click(screen.getByTestId('hints-toggle-btn'));
    expect(screen.getByTestId('hints-panel')).toBeInTheDocument();
  });
});
