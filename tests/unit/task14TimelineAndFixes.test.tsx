import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/routes';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  evaluateCaseReport,
  validateCaseContentPack,
} from '@/content';
import type { CaseContentPack, CaseEnding, EvidenceCitation } from '@/content';
import { submitFormalDeduction } from '@/modules/deduction';
import { I18nProvider } from '@/modules/i18n';
import {
  buildDynamicFalseEndingFeedback,
  compareTimelineEvents,
  createInitialTimelineFilters,
  filterTimelineEvents,
  getTimelineFilterCharacters,
  getTimelineFilterSourceCategories,
  getTimelineFilterTimeRanges,
  projectTimelineEvents,
} from '@/modules/workbench';

function getEnding(id: CaseEnding['id']): CaseEnding {
  const ending = CASE_001_CONTENT_PACK.endings.find((e) => e.id === id);
  if (!ending) throw new Error(`Missing ending ${id}`);
  return ending;
}

function resolveTrigger(
  progress: ReturnType<typeof createInitialCaseProgress>,
  citations: readonly [EvidenceCitation, EvidenceCitation],
  propositionId: Parameters<typeof submitFormalDeduction>[2]['propositionId'],
) {
  const out = submitFormalDeduction(
    CASE_001_CONTENT_PACK,
    progress,
    { citations, propositionId },
    1,
  );
  expect(out.feedback.status).toBe('matched');
  return out.nextState;
}

function buildProgressUpToT02() {
  return resolveTrigger(
    createInitialCaseProgress(CASE_001_CONTENT_PACK),
    [
      { itemId: 'E03-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v1' },
    ],
    'testimony_contradiction',
  );
}

function buildProgressUpToT06() {
  return resolveTrigger(
    buildProgressUpToT02(),
    [
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E08-B', versionId: 'v1' },
    ],
    'motive_or_contact',
  );
}

function buildProgressUpToT07() {
  return resolveTrigger(
    buildProgressUpToT06(),
    [
      { itemId: 'E08-A', versionId: 'v1' },
      { itemId: 'E09-A', versionId: 'v1' },
    ],
    'motive_or_contact',
  );
}

function buildPreConfessionFullProgress() {
  let p = buildProgressUpToT06();
  p = resolveTrigger(
    p,
    [
      { itemId: 'E05-A', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ],
    'anomaly_correlation',
  ); // T03
  p = resolveTrigger(
    p,
    [
      { itemId: 'E06-B', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ],
    'anomaly_correlation',
  ); // T04
  p = resolveTrigger(
    p,
    [
      { itemId: 'E06-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v2' },
    ],
    'testimony_contradiction',
  ); // T05
  p = resolveTrigger(
    p,
    [
      { itemId: 'E05-B', versionId: 'v1' },
      { itemId: 'E10-A', versionId: 'v1' },
    ],
    'timeline_or_causation',
  ); // T08
  p = resolveTrigger(
    p,
    [
      { itemId: 'E10-A', versionId: 'v1' },
      { itemId: 'E10-B', versionId: 'v1' },
    ],
    'timeline_or_causation',
  ); // T09
  p = resolveTrigger(
    p,
    [
      { itemId: 'E09-B', versionId: 'v1' },
      { itemId: 'E05-B', versionId: 'v1' },
    ],
    'timeline_or_causation',
  ); // T10
  p = resolveTrigger(
    p,
    [
      { itemId: 'E02-A', versionId: 'v2' },
      { itemId: 'E03-C', versionId: 'v1' },
    ],
    'timeline_or_causation',
  ); // T11
  return p;
}

function renderWorkbench(defaultLocale: 'zh-CN' | 'en-US' = 'zh-CN') {
  const router = createMemoryRouter(appRoutes, {
    initialEntries: ['/workbench'],
  });
  return render(
    <I18nProvider defaultLocale={defaultLocale}>
      <RouterProvider router={router} />
    </I18nProvider>,
  );
}

describe('Task 13 Legacy Fixes — END-B Verdict Consistency & Dynamic Ending Feedback', () => {
  it('END-B preserves verified partner concealment from T02 and rejects contradictory definitions in validator', () => {
    const endA = getEnding('END-A');
    const endB = getEnding('END-B');
    const endC = getEnding('END-C');
    const endD = getEnding('END-D');

    // No ending may require denying verified facts from its prerequisite triggers
    expect(endA.expectedVerdict.partner.isFirstResponder).toBe(true);
    expect(endA.expectedVerdict.partner.concealedOrAlteredScene).toBe(true);

    expect(endB.expectedVerdict.partner.isFirstResponder).toBe(true);
    expect(endB.expectedVerdict.partner.concealedOrAlteredScene).toBe(true);
    expect(endB.expectedVerdict.lawyer.leakedInfo).toBe(true);
    expect(endB.expectedVerdict.lawyer.knewCriminalIntent).toBe(true);
    expect(endB.expectedVerdict.lawyer.causedDeath).toBe(true);

    expect(endC.expectedVerdict.partner.isFirstResponder).toBe(true);
    expect(endC.expectedVerdict.partner.concealedOrAlteredScene).toBe(true);
    expect(endC.expectedVerdict.lawyer.leakedInfo).toBe(true);
    expect(endC.expectedVerdict.ceo.hasIntent).toBe(true);
    expect(endC.expectedVerdict.ceo.committedAttempt).toBe(true);

    // True ending remains strictly unchanged
    expect(endD.expectedVerdict).toEqual({
      deathNature: 'accident',
      ceo: { hasIntent: true, committedAttempt: true, causedDeath: false },
      partner: {
        isFirstResponder: true,
        concealedOrAlteredScene: true,
        causedDeath: false,
      },
      lawyer: { leakedInfo: true, knewCriminalIntent: false, causedDeath: false },
    });

    // Submitting END-B with partner.concealedOrAlteredScene = true succeeds after T02 + T06
    const stateB = buildProgressUpToT06();
    const resB = evaluateCaseReport(CASE_001_CONTENT_PACK, stateB, {
      ...endB.expectedVerdict,
      citations: [
        { itemId: 'E07-A', versionId: 'v1' },
        { itemId: 'E07-B', versionId: 'v2' },
        { itemId: 'E08-B', versionId: 'v1' },
      ],
    });
    expect(resB.status).toBe('ending_reached');
    if (resB.status === 'ending_reached') {
      expect(resB.ending.id).toBe('END-B');
    }

    // Validator MUST catch regression if END-B flips partner.concealedOrAlteredScene back to false
    const brokenPack: CaseContentPack = {
      ...CASE_001_CONTENT_PACK,
      endings: CASE_001_CONTENT_PACK.endings.map((e) =>
        e.id === 'END-B'
          ? {
              ...e,
              expectedVerdict: {
                ...e.expectedVerdict,
                partner: {
                  ...e.expectedVerdict.partner,
                  concealedOrAlteredScene: false,
                },
              },
            }
          : e,
      ),
    };
    const report = validateCaseContentPack(brokenPack);
    expect(report.valid).toBe(false);
    expect(report.errors.some((e) => e.code === 'ENDING_CONTRADICTS_VERIFIED_FACT')).toBe(
      true,
    );
  });

  it('generates progress-aware, spoiler-safe feedback across unread, read-pending, and verified-contradiction states (zh-CN & en-US)', () => {
    // 1. END-C with E10-B@v1 UNREAD -> prompts reading E10-B@v1 without leaking R-8841 unexecuted outcome
    const stateC = buildProgressUpToT07();
    const endC = getEnding('END-C');
    const cUnread = buildDynamicFalseEndingFeedback(
      CASE_001_CONTENT_PACK,
      stateC,
      ['E08-A@v1', 'E09-A@v1', 'E10-A@v1', 'E10-C@v1'],
      endC,
      { ...endC.expectedVerdict, citations: [] },
    );
    const auditUnread = cUnread.tracks.find((t) => t.id === 'dual-tier-audit');
    expect(auditUnread?.status).toBe('unread');
    expect(auditUnread?.message['zh-CN']).toContain('E10-B v1');
    expect(auditUnread?.message['en-US']).toContain('E10-B v1');
    expect(auditUnread?.message['zh-CN']).not.toContain('未执行');
    expect(auditUnread?.message['en-US'].toLowerCase()).not.toContain('never executed');

    // 2. END-C with E10-A@v1 & E10-B@v1 READ but T09 NOT resolved -> prompts cross-checking
    const cReadPending = buildDynamicFalseEndingFeedback(
      CASE_001_CONTENT_PACK,
      stateC,
      [
        'E05-B@v1',
        'E08-A@v1',
        'E09-A@v1',
        'E09-B@v1',
        'E10-A@v1',
        'E10-B@v1',
        'E10-C@v1',
      ],
      endC,
      { ...endC.expectedVerdict, citations: [] },
    );
    const auditPending = cReadPending.tracks.find((t) => t.id === 'dual-tier-audit');
    expect(auditPending?.status).toBe('read_pending_deduction');
    expect(auditPending?.message['zh-CN']).toContain('交叉核验');
    expect(auditPending?.message['en-US']).toContain('cross-verification');
    expect(auditPending?.message['zh-CN']).not.toContain('尚未查阅');

    // 3. END-C AFTER T08 + T09 + T10 resolved -> explicitly points out verified contradiction!
    let stateCAfterChecks = resolveTrigger(
      stateC,
      [
        { itemId: 'E05-B', versionId: 'v1' },
        { itemId: 'E10-A', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
    stateCAfterChecks = resolveTrigger(
      stateCAfterChecks,
      [
        { itemId: 'E10-A', versionId: 'v1' },
        { itemId: 'E10-B', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
    stateCAfterChecks = resolveTrigger(
      stateCAfterChecks,
      [
        { itemId: 'E09-B', versionId: 'v1' },
        { itemId: 'E05-B', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );

    const cContradiction = buildDynamicFalseEndingFeedback(
      CASE_001_CONTENT_PACK,
      stateCAfterChecks,
      [
        'E05-B@v1',
        'E08-A@v1',
        'E09-A@v1',
        'E09-B@v1',
        'E10-A@v1',
        'E10-B@v1',
        'E10-C@v1',
      ],
      endC,
      { ...endC.expectedVerdict, citations: [] },
    );
    expect(cContradiction.hasVerifiedContradiction).toBe(true);
    expect(cContradiction.summary['zh-CN']).toContain('矛盾');
    expect(cContradiction.summary['en-US'].toLowerCase()).toContain('contradict');
    expect(cContradiction.tracks.find((t) => t.id === 'dual-tier-audit')?.status).toBe(
      'verified_contradiction',
    );
    expect(
      cContradiction.tracks.find((t) => t.id === 'independent-forensics')?.status,
    ).toBe('verified_contradiction');
    expect(cContradiction.guidance['zh-CN']).not.toContain('尚未查阅');

    // 4. END-A at initial T02-only state keeps locked research track strictly isolated
    const stateA = buildProgressUpToT02();
    const endA = getEnding('END-A');
    const aFeedback = buildDynamicFalseEndingFeedback(
      CASE_001_CONTENT_PACK,
      stateA,
      ['E03-C@v1', 'E04-B@v1'],
      endA,
      { ...endA.expectedVerdict, citations: [] },
    );
    const serializedA = JSON.stringify(aFeedback);
    expect(serializedA).not.toContain('CF-RX-07');
    expect(serializedA).not.toContain('R-8841');
    expect(serializedA).not.toContain('面板破裂');
    expect(serializedA).not.toContain('panel fracture');
    expect(serializedA).not.toContain('20:52—21:00');
  });
});

describe('Task 14 — Spoiler-Safe Interactive Timeline & Unified Source', () => {
  it('hides locked events, hidden death interval, Robin identity, and R-8841 outcome at Stage 1', () => {
    const initial = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    const events = projectTimelineEvents(CASE_001_CONTENT_PACK, initial);
    const ids = events.map((e) => e.id);

    // Only events backed by unlocked Stage 1 evidence appear
    expect(ids).toEqual(['TL-01', 'TL-07', 'TL-08', 'TL-09', 'TL-10']);

    const serialized = JSON.stringify(events);
    expect(serialized).not.toContain('20:52—21:00');
    expect(serialized).not.toContain('20:52–21:00');
    expect(serialized).not.toContain('CF-RX-07');
    expect(serialized).not.toContain('R-8841');
    expect(serialized).not.toContain('智能玻璃');
    expect(serialized).not.toContain('panel fracture');
    expect(serialized).not.toContain('CHAR-ROBIN');
    expect(serialized).not.toContain('CHAR-DANIEL');
    expect(serialized).not.toContain('改变死者身体外观');

    // TL-01 is strictly masked before E05-A unlocks (E04-B v1 does not prove 20:40)
    const tl01 = events.find((e) => e.id === 'TL-01')!;
    expect(tl01.isTimeRevealed).toBe(false);
    expect(tl01.timeKind).toBe('pending');
    expect(tl01.startMinute).toBeNull();
    expect(tl01.endMinute).toBeNull();
    expect(serialized).not.toContain('20:40');

    // TL-07 is strictly masked as pending review window
    const tl07 = events.find((e) => e.id === 'TL-07')!;
    expect(tl07.isTimeRevealed).toBe(false);
    expect(tl07.timeKind).toBe('pending');
    expect(tl07.startMinute).toBeNull();
    expect(tl07.endMinute).toBeNull();
    expect(tl07.isForensicEstimate).toBe(false);

    // Filters strictly omit locked characters, pre_incident, and locked forensic intervals
    expect(getTimelineFilterCharacters(events)).toEqual(['CHAR-ALEX']);
    expect(getTimelineFilterTimeRanges(events)).toEqual([
      'post_incident',
      'pending_review',
    ]);
    expect(getTimelineFilterSourceCategories(events)).not.toContain('research');
    expect(getTimelineFilterSourceCategories(events)).not.toContain('audit');

    // Search for hidden secrets returns zero hits
    const searchRes = filterTimelineEvents(
      events,
      { ...createInitialTimelineFilters(), searchQuery: 'R-8841' },
      'zh-CN',
    );
    expect(searchRes).toEqual([]);
  });

  it('reveals progressive updates while preserving history, keeps estimates separate, and works pre-confession without T07', () => {
    // After T02 + T03 + T04 + T05 (BEFORE T10!): E02-A@v2 is unlocked -> 20:52-21:00 revealed,
    // marked strictly as forensic estimate, STILL hiding compound accident cause!
    let p = buildProgressUpToT02();
    p = resolveTrigger(
      p,
      [
        { itemId: 'E05-A', versionId: 'v1' },
        { itemId: 'E02-B', versionId: 'v1' },
      ],
      'anomaly_correlation',
    );
    p = resolveTrigger(
      p,
      [
        { itemId: 'E06-B', versionId: 'v1' },
        { itemId: 'E02-B', versionId: 'v1' },
      ],
      'anomaly_correlation',
    );
    p = resolveTrigger(
      p,
      [
        { itemId: 'E06-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v2' },
      ],
      'testimony_contradiction',
    );

    const midEvents = projectTimelineEvents(CASE_001_CONTENT_PACK, p);
    const midTl07 = midEvents.find((e) => e.id === 'TL-07')!;
    expect(midTl07.isTimeRevealed).toBe(true);
    expect(midTl07.timeKind).toBe('interval');
    expect(midTl07.isForensicEstimate).toBe(true);
    expect(midTl07.displayTime['zh-CN']).toBe('20:52—21:00');
    expect(midTl07.currentInterpretation['zh-CN']).not.toContain('复合事故');
    expect(midTl07.interpretationHistory.length).toBeGreaterThanOrEqual(2);

    // TL-09 keeps original record + T02 acknowledgment + T05 testimony (epistemicStatus = witness_testimony!)
    const midTl09 = midEvents.find((e) => e.id === 'TL-09')!;
    expect(midTl09.epistemicStatus).toBe('witness_testimony');
    expect(midTl09.interpretationHistory).toHaveLength(3);

    // Pre-confession full progress (NO T07!) projects ALL 10 events cleanly!
    const preFull = buildPreConfessionFullProgress();
    expect(preFull.resolvedTriggerIds).not.toContain('T07');
    const preEvents = projectTimelineEvents(CASE_001_CONTENT_PACK, preFull);
    expect(preEvents).toHaveLength(10);
    // Fix C: ONLY objectively verified facts & final conclusions set isTrueEventVerified=true
    const verifiedIds = preEvents.filter((e) => e.isTrueEventVerified).map((e) => e.id);
    expect(verifiedIds).toEqual([
      'TL-01',
      'TL-02',
      'TL-03',
      'TL-04',
      'TL-05',
      'TL-06',
      'TL-07',
    ]);
    const testimonyIds = preEvents
      .filter((e) => e.epistemicStatus === 'witness_testimony')
      .map((e) => e.id);
    expect(testimonyIds).toEqual(['TL-08', 'TL-09', 'TL-10']);
    expect(preEvents.find((e) => e.id === 'TL-09')?.isDeathPrecedenceVerified).toBe(true);
    expect(
      preEvents.find((e) => e.id === 'TL-04')?.currentInterpretation['zh-CN'],
    ).toContain('Daniel Reed');
    expect(preEvents.find((e) => e.id === 'TL-07')?.isForensicEstimate).toBe(true);
    expect(preEvents.find((e) => e.id === 'TL-08')?.epistemicStatus).toBe(
      'witness_testimony',
    );

    // Compare exact log (TL-05) vs forensic estimate (TL-07)
    const cmp = compareTimelineEvents(
      preEvents.find((e) => e.id === 'TL-05')!,
      preEvents.find((e) => e.id === 'TL-07')!,
    );
    expect(cmp.relation).toBe('a_before_b');
    expect(cmp.minuteDelta).toBe(1);
    expect(cmp.hasEstimatedOrApproximate).toBe(true);
  });

  it('preserves state across Timeline <-> Archive <-> Closing Report <-> i18n, and makes zero fetch/localStorage calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    window.localStorage.clear();

    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    // Start draft in Closing Report + cite E01-A@v1
    await user.click(screen.getByTestId('nav-closing-report-btn'));
    await user.click(screen.getByTestId('report-death-intentional_homicide'));
    await user.click(screen.getByTestId('report-add-citation-btn'));
    expect(screen.getByTestId('report-cited-count').textContent).toBe('1');

    // Switch to Timeline
    await user.click(screen.getByTestId('nav-timeline-btn'));
    expect(screen.getByTestId('timeline-panel')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-visible-count').textContent).toBe('5');
    expect(screen.getByTestId('timeline-precision-TL-07').textContent).toContain(
      '待核实',
    );
    expect(screen.getByTestId('timeline-panel').textContent).not.toContain('20:52—21:00');
    expect(screen.getByTestId('timeline-panel').textContent).not.toContain('R-8841');

    // Compare TL-08 and TL-09 (both revealed at Stage 1; must NOT trigger any deduction)
    await user.click(screen.getByTestId('timeline-compare-btn-TL-08'));
    await user.click(screen.getByTestId('timeline-compare-btn-TL-09'));
    expect(screen.getByTestId('timeline-compare-result')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-compare-result').textContent).toContain(
      '前者早于后者',
    );

    // Filter by character CHAR-ALEX
    await user.selectOptions(
      screen.getByTestId('timeline-filter-character'),
      'CHAR-ALEX',
    );
    expect(
      within(screen.getByTestId('timeline-list')).getAllByRole('listitem'),
    ).toHaveLength(2);

    // Live switch to English preserves timeline filter, comparison & report draft!
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('timeline-filter-character')).toHaveValue('CHAR-ALEX');
    expect(screen.getByTestId('timeline-compare-result')).toBeInTheDocument();

    // Jump from timeline directly to evidence item E04-B@v1
    await user.click(screen.getByTestId('timeline-jump-TL-01-E04-B-v1'));
    expect(screen.queryByTestId('timeline-panel')).toBeNull();
    expect(document.body.textContent).toContain('E04-B');

    // Return to Closing Report — draft & citation are still intact!
    await user.click(screen.getByTestId('nav-closing-report-btn'));
    expect(screen.getByTestId('report-cited-count').textContent).toBe('1');
    expect(screen.getByTestId('report-death-intentional_homicide')).toHaveAttribute(
      'aria-checked',
      'true',
    );

    // Return to Timeline — filter & compare pair are still intact!
    await user.click(screen.getByTestId('nav-timeline-btn'));
    expect(screen.getByTestId('timeline-filter-character')).toHaveValue('CHAR-ALEX');
    expect(screen.getByTestId('timeline-compare-result')).toBeInTheDocument();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    fetchSpy.mockRestore();
  }, 20000);
});
