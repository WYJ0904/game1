import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { appRoutes } from '@/app/routes';
import {
  CASE_001_CONTENT_PACK,
  createInitialCaseProgress,
  evaluateCaseReport,
} from '@/content';
import type { CaseEnding, EvidenceCitation } from '@/content';
import { submitFormalDeduction } from '@/modules/deduction';
import { I18nProvider } from '@/modules/i18n';
import {
  addDeductionNote,
  buildDynamicFalseEndingFeedback,
  createInitialWorkbenchState,
  deleteDeductionNote,
  filterDeductionNotes,
  getCharacterInterviewItemId,
  getTimelineAxisBounds,
  getTimelineMetrics,
  getTimelineTimeRangeOptions,
  getVisibleCharacters,
  projectRelationshipGraph,
  projectTimelineEvents,
  returnToPreSubmissionSnapshot,
  selectEvidenceItem,
  selectEvidenceVersion,
  setCompareVersion,
  setReportDeathNature,
  setReportPersonField,
  submitClosingReport,
  updateDeductionNote,
  addReportCitation,
  applyCaseProgressUpdate,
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

function buildProgressT02() {
  return resolveTrigger(
    createInitialCaseProgress(CASE_001_CONTENT_PACK),
    [
      { itemId: 'E03-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v1' },
    ],
    'testimony_contradiction',
  );
}

function buildProgressT05() {
  let p = buildProgressT02();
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
  return p;
}

function buildProgressT06() {
  return resolveTrigger(
    buildProgressT02(),
    [
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E08-B', versionId: 'v1' },
    ],
    'motive_or_contact',
  );
}

function buildFullProgress(includeConfession: boolean) {
  let p = buildProgressT05();
  p = resolveTrigger(
    p,
    [
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E08-B', versionId: 'v1' },
    ],
    'motive_or_contact',
  ); // T06
  if (includeConfession) {
    p = resolveTrigger(
      p,
      [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
      ],
      'motive_or_contact',
    ); // T07
  }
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

describe('Fix A — Dynamic timeline bounds & no premature timestamps (zh-CN & en-US)', () => {
  it('masks TL-01 (20:40) before E05-A unlocks and emits zero hardcoded future bounds in filter labels', () => {
    const initial = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    const events = projectTimelineEvents(CASE_001_CONTENT_PACK, initial);
    const tl01 = events.find((e) => e.id === 'TL-01')!;

    expect(tl01.isTimeRevealed).toBe(false);
    expect(tl01.timeKind).toBe('pending');
    expect(tl01.startMinute).toBeNull();
    expect(tl01.displayTime['zh-CN']).toBe('待核实时间');
    expect(tl01.displayTime['en-US']).toBe('Time Pending Verification');

    const rangeOpts = getTimelineTimeRangeOptions(events);
    expect(rangeOpts.map((o) => o.bucket)).toEqual(['post_incident', 'pending_review']);
    const serializedOpts = JSON.stringify(rangeOpts);
    expect(serializedOpts).not.toContain('20:40');
    expect(serializedOpts).not.toContain('20:51');
    expect(serializedOpts).not.toContain('20:52');
    expect(serializedOpts).not.toContain('21:00');
    expect(serializedOpts).toContain('21:10');
    expect(serializedOpts).toContain('21:20');

    const axis = getTimelineAxisBounds(events)!;
    expect(axis.minMinute).toBe(21 * 60 + 10);
    expect(axis.maxMinute).toBe(21 * 60 + 20);
    expect(axis.ticks.map((t) => t.label)).toEqual(['21:10', '21:12', '21:20']);
  });

  it('dynamically updates bounds at partial unlock (T02 unlocks E05-A) and full unlock', () => {
    const t02 = buildProgressT02();
    const midEvents = projectTimelineEvents(CASE_001_CONTENT_PACK, t02);
    const tl01Mid = midEvents.find((e) => e.id === 'TL-01')!;
    expect(tl01Mid.isTimeRevealed).toBe(true);
    expect(tl01Mid.displayTime['zh-CN']).toBe('20:40');

    const midOpts = getTimelineTimeRangeOptions(midEvents);
    expect(midOpts.map((o) => o.bucket)).toEqual([
      'pre_incident',
      'core_window',
      'post_incident',
      'pending_review',
    ]);
    expect(midOpts.find((o) => o.bucket === 'core_window')?.label['zh-CN']).toContain(
      '20:52',
    );
    expect(midOpts.find((o) => o.bucket === 'core_window')?.label['en-US']).toContain(
      '20:52',
    );
    expect(midOpts.find((o) => o.bucket === 'core_window')?.label['zh-CN']).not.toContain(
      '21:00',
    );

    const full = buildFullProgress(true);
    const fullEvents = projectTimelineEvents(CASE_001_CONTENT_PACK, full);
    const fullOpts = getTimelineTimeRangeOptions(fullEvents);
    expect(fullOpts.map((o) => o.bucket)).toEqual([
      'pre_incident',
      'core_window',
      'post_incident',
    ]);
    expect(fullOpts.find((o) => o.bucket === 'core_window')?.label['zh-CN']).toContain(
      '20:52—21:00',
    );
    expect(fullOpts.find((o) => o.bucket === 'core_window')?.label['en-US']).toContain(
      '20:52–21:00',
    );
  });
});

describe('Fix B — Version-granular reading state (itemId + versionId)', () => {
  it('reading v1 never marks newly unlocked v2 or v3 as read; switching & side-by-side compare mark actual displayed versions', () => {
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    // Open E04-B v1
    state = selectEvidenceItem(CASE_001_CONTENT_PACK, state, 'E04-B', 'v1');
    expect(state.readVersionKeys).toContain('E04-B@v1');
    expect(state.readVersionKeys).not.toContain('E04-B@v2');

    // Unlock T02 -> E04-B@v2 unlocks, MUST stay unread!
    const t02 = buildProgressT02();
    state = applyCaseProgressUpdate(CASE_001_CONTENT_PACK, state, t02);
    expect(state.readItemIds).toContain('E04-B');
    expect(state.readVersionKeys).toContain('E04-B@v1');
    expect(state.readVersionKeys).not.toContain('E04-B@v2');

    // Dynamic END-B feedback: reading E07-B@v1 must NOT mark E07-B@v2 read!
    const t06 = buildProgressT06();
    state = applyCaseProgressUpdate(CASE_001_CONTENT_PACK, state, t06);
    state = selectEvidenceItem(CASE_001_CONTENT_PACK, state, 'E07-B', 'v1');
    expect(state.readVersionKeys).toContain('E07-B@v1');
    expect(state.readVersionKeys).not.toContain('E07-B@v2');

    const endB = getEnding('END-B');
    const fbUnreadV2 = buildDynamicFalseEndingFeedback(
      CASE_001_CONTENT_PACK,
      state.progress,
      state.readVersionKeys,
      endB,
      { ...endB.expectedVerdict, citations: [] },
    );
    expect(fbUnreadV2.tracks.find((t) => t.id === 'lawyer-boundary')?.status).toBe(
      'unread',
    );
    expect(
      fbUnreadV2.tracks.find((t) => t.id === 'lawyer-boundary')?.message['zh-CN'],
    ).toContain('v1');

    // Side-by-side compare marks BOTH displayed versions read!
    state = setCompareVersion(CASE_001_CONTENT_PACK, state, 'E07-B', 'v2');
    expect(state.readVersionKeys).toContain('E07-B@v1');
    expect(state.readVersionKeys).toContain('E07-B@v2');

    const fbReadV2 = buildDynamicFalseEndingFeedback(
      CASE_001_CONTENT_PACK,
      state.progress,
      state.readVersionKeys,
      endB,
      { ...endB.expectedVerdict, citations: [] },
    );
    expect(fbReadV2.tracks.find((t) => t.id === 'lawyer-boundary')?.status).toBe(
      'verified_contradiction',
    );

    // Switching directly to E04-B@v2 marks v2 read without marking v3
    state = selectEvidenceVersion(CASE_001_CONTENT_PACK, state, 'E04-B', 'v2');
    expect(state.readVersionKeys).toContain('E04-B@v2');
    expect(state.readVersionKeys).not.toContain('E04-B@v3');
  });

  it('END-A flags E02-A@v2 as unread when only E02-A@v1 was read', () => {
    const t05 = buildProgressT05();
    const endA = getEnding('END-A');
    const fb = buildDynamicFalseEndingFeedback(
      CASE_001_CONTENT_PACK,
      t05,
      ['E02-A@v1', 'E03-C@v1', 'E04-B@v1'],
      endA,
      { ...endA.expectedVerdict, citations: [] },
    );
    const deathTrack = fb.tracks.find((t) => t.id === 'death-timing');
    expect(deathTrack?.status).toBe('unread');
    expect(deathTrack?.message['en-US']).toContain('v2');
  });
});

describe('Fix C — Witness testimony excluded from verified facts & both true-ending paths intact', () => {
  it('separates verified facts, testimonies, and pending hypotheses; TL-09 death precedence stays pending until T11', () => {
    const t05 = buildProgressT05();
    const eventsT05 = projectTimelineEvents(CASE_001_CONTENT_PACK, t05);
    const tl09T05 = eventsT05.find((e) => e.id === 'TL-09')!;

    expect(tl09T05.epistemicStatus).toBe('witness_testimony');
    expect(tl09T05.isTrueEventVerified).toBe(false);
    expect(tl09T05.isDeathPrecedenceVerified).toBe(false);
    expect(tl09T05.currentInterpretation['zh-CN']).toContain('不能仅凭该证词确认');
    expect(tl09T05.currentInterpretation['en-US']).toContain(
      'cannot prove death preceded arrival',
    );

    const metricsT05 = getTimelineMetrics(eventsT05);
    expect(metricsT05.testimonyCount).toBe(3); // TL-08, TL-09, TL-10
    expect(metricsT05.verifiedFactCount).toBe(2); // TL-01, TL-02 only!
    expect(
      metricsT05.verifiedFactCount + metricsT05.testimonyCount + metricsT05.pendingCount,
    ).toBe(metricsT05.visibleCount);

    // After full progress (with T11): TL-09 records independent death-precedence corroboration
    // while keeping Robin's testimony strictly labeled as witness_testimony (isTrueEventVerified = false)
    const full = buildFullProgress(false);
    const eventsFull = projectTimelineEvents(CASE_001_CONTENT_PACK, full);
    const tl09Full = eventsFull.find((e) => e.id === 'TL-09')!;
    expect(tl09Full.isDeathPrecedenceVerified).toBe(true);
    expect(tl09Full.epistemicStatus).toBe('witness_testimony');
    expect(tl09Full.isTrueEventVerified).toBe(false);

    const metricsFull = getTimelineMetrics(eventsFull);
    expect(metricsFull.verifiedFactCount).toBe(7); // TL-01..TL-07
    expect(metricsFull.testimonyCount).toBe(3); // TL-08..TL-10
    expect(metricsFull.pendingCount).toBe(0);
  });

  it('keeps both END-D true ending paths (objective_pre_confession and post_confession) reachable', () => {
    const endD = getEnding('END-D');
    const objectiveCitations: readonly EvidenceCitation[] = [
      { itemId: 'E02-A', versionId: 'v2' },
      { itemId: 'E02-B', versionId: 'v2' },
      { itemId: 'E03-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v3' },
      { itemId: 'E05-A', versionId: 'v1' },
      { itemId: 'E05-B', versionId: 'v1' },
      { itemId: 'E06-A', versionId: 'v1' },
      { itemId: 'E06-B', versionId: 'v1' },
      { itemId: 'E06-C', versionId: 'v1' },
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E07-B', versionId: 'v2' },
      { itemId: 'E08-A', versionId: 'v1' },
      { itemId: 'E08-B', versionId: 'v1' },
      { itemId: 'E09-A', versionId: 'v1' },
      { itemId: 'E09-B', versionId: 'v1' },
      { itemId: 'E10-A', versionId: 'v1' },
      { itemId: 'E10-B', versionId: 'v1' },
      { itemId: 'E10-C', versionId: 'v1' },
    ];

    const resObj = evaluateCaseReport(CASE_001_CONTENT_PACK, buildFullProgress(false), {
      ...endD.expectedVerdict,
      citations: objectiveCitations,
    });
    expect(resObj.status).toBe('ending_reached');
    if (resObj.status === 'ending_reached') {
      expect(resObj.ending.id).toBe('END-D');
      expect(resObj.matchedPathId).toBe('objective_pre_confession');
    }

    const resConf = evaluateCaseReport(CASE_001_CONTENT_PACK, buildFullProgress(true), {
      ...endD.expectedVerdict,
      citations: objectiveCitations.map((c) =>
        c.itemId === 'E10-C' ? { itemId: 'E10-C', versionId: 'v2' } : c,
      ),
    });
    expect(resConf.status).toBe('ending_reached');
    if (resConf.status === 'ending_reached') {
      expect(resConf.ending.id).toBe('END-D');
      expect(resConf.matchedPathId).toBe('post_confession');
    }
  });
});

describe('Task 15 — Dynamic Relationship Graph & Deduction Notes', () => {
  it('hides locked relationships initially, preserves genuine CEO marriage, and unlocks progressively via T05/T06', () => {
    const initial = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    const initialChars = getVisibleCharacters(CASE_001_CONTENT_PACK, initial);
    const initialGraph = projectRelationshipGraph(
      CASE_001_CONTENT_PACK,
      initial,
      initialChars,
      [],
    );

    const initialEdgeIds = initialGraph.confirmedEdges.map((e) => e.id);
    expect(initialEdgeIds).toContain('REL-ALEX-DANIEL-COFOUNDER');
    expect(initialEdgeIds).toContain('REL-ALEX-ROBIN-PARTNER');
    expect(initialEdgeIds).toContain('REL-ALEX-ELLIOT-COUNSEL');
    expect(initialEdgeIds).toContain('REL-DANIEL-CLAIRE-MARRIAGE');
    expect(initialEdgeIds).not.toContain('REL-ELLIOT-DANIEL-TRUST');
    expect(initialEdgeIds).not.toContain('REL-ALEX-DANIEL-CONFLICT');
    expect(initialEdgeIds).not.toContain('REL-ALEX-ROBIN-SHARED-SECRET');

    const serializedInitial = JSON.stringify(initialGraph);
    expect(serializedInitial).not.toContain('旧冤案');
    expect(serializedInitial).not.toContain('CF-RX-07');
    const marriageEdge = initialGraph.confirmedEdges.find(
      (e) => e.id === 'REL-DANIEL-CLAIRE-MARRIAGE',
    );
    expect(marriageEdge?.label['zh-CN']).toBe('真实婚姻');
    expect(marriageEdge?.label['en-US']).toBe('Genuine Marriage');
    expect(marriageEdge?.boundaryNote?.['zh-CN']).not.toContain('协议婚姻');
    expect(marriageEdge?.boundaryNote?.['en-US']).not.toContain('sham');
    expect(serializedInitial).toContain('真实婚姻');
    expect(getCharacterInterviewItemId(initial, 'CHAR-ELLIOT')).toBeNull();
    expect(getCharacterInterviewItemId(initial, 'CHAR-DANIEL')).toBeNull();
    expect(getCharacterInterviewItemId(initial, 'CHAR-ROBIN')).toBe('E04-B');

    // After T06: Elliot-Daniel trust & Alex-Daniel conflict unlock with exact boundary note
    const t06 = buildProgressT06();
    const t06Chars = getVisibleCharacters(CASE_001_CONTENT_PACK, t06);
    const t06Graph = projectRelationshipGraph(CASE_001_CONTENT_PACK, t06, t06Chars, []);
    const trustEdge = t06Graph.confirmedEdges.find(
      (e) => e.id === 'REL-ELLIOT-DANIEL-TRUST',
    );
    expect(trustEdge).toBeDefined();
    expect(trustEdge?.sources.map((s) => `${s.itemId}@${s.versionId}`)).toEqual([
      'E07-A@v1',
      'E07-B@v2',
      'E08-B@v1',
    ]);
    expect(trustEdge?.boundaryNote?.['zh-CN']).toContain('不等同于知晓犯罪意图');
    expect(getCharacterInterviewItemId(t06, 'CHAR-ELLIOT')).toBe('E07-B');
    expect(getCharacterInterviewItemId(t06, 'CHAR-DANIEL')).toBe('E10-C');
  });

  it('supports note CRUD, filtering, player hypothesis edges, snapshot restore, and never auto-promotes', () => {
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    state = addDeductionNote(CASE_001_CONTENT_PACK, state, {
      title: 'Check Elliot & Daniel link',
      body: '<b>Plain text only</b> — no HTML execution.',
      kind: 'relationship_hypothesis',
      citations: [
        { itemId: 'E01-A', versionId: 'v1' },
        { itemId: 'E10-B', versionId: 'v1' },
      ],
      characterIds: ['CHAR-ELLIOT', 'CHAR-DANIEL'],
      timelineEventIds: ['TL-01', 'TL-05'],
    });
    expect(state.notes.items).toHaveLength(1);
    const note = state.notes.items[0]!;
    // Locked citations & locked timeline events MUST be stripped!
    expect(note.citations).toEqual([{ itemId: 'E01-A', versionId: 'v1' }]);
    expect(note.timelineEventIds).toEqual(['TL-01']);

    // Graph shows player hypothesis strictly separated from confirmed edges
    const chars = getVisibleCharacters(CASE_001_CONTENT_PACK, state.progress);
    const graph = projectRelationshipGraph(
      CASE_001_CONTENT_PACK,
      state.progress,
      chars,
      state.notes.items,
    );
    expect(graph.hypothesisEdges).toHaveLength(1);
    expect(graph.hypothesisEdges[0]?.kind).toBe('player_hypothesis');
    expect(graph.confirmedEdges.some((e) => e.id === 'REL-ELLIOT-DANIEL-TRUST')).toBe(
      false,
    );

    // Edit & filter
    state = updateDeductionNote(CASE_001_CONTENT_PACK, state, note.id, {
      title: 'Updated hypothesis',
      body: 'Still unverified',
      kind: 'relationship_hypothesis',
      citations: note.citations,
      characterIds: note.characterIds,
      timelineEventIds: note.timelineEventIds,
    });
    expect(
      filterDeductionNotes(
        state.notes.items,
        { kind: 'observation', characterId: 'all', searchQuery: '' },
        CASE_001_CONTENT_PACK,
        'en-US',
      ),
    ).toHaveLength(0);
    expect(
      filterDeductionNotes(
        state.notes.items,
        { kind: 'relationship_hypothesis', characterId: 'CHAR-ELLIOT', searchQuery: '' },
        CASE_001_CONTENT_PACK,
        'en-US',
      ),
    ).toHaveLength(1);

    // Submit insufficient report to capture snapshot, then mutate note, then restore snapshot!
    state = setReportDeathNature(state, 'intentional_homicide');
    state = setReportPersonField(state, 'ceo', 'hasIntent', true);
    state = setReportPersonField(state, 'ceo', 'committedAttempt', false);
    state = setReportPersonField(state, 'ceo', 'causedDeath', false);
    state = setReportPersonField(state, 'partner', 'isFirstResponder', true);
    state = setReportPersonField(state, 'partner', 'concealedOrAlteredScene', false);
    state = setReportPersonField(state, 'partner', 'causedDeath', false);
    state = setReportPersonField(state, 'lawyer', 'leakedInfo', false);
    state = setReportPersonField(state, 'lawyer', 'knewCriminalIntent', false);
    state = setReportPersonField(state, 'lawyer', 'causedDeath', false);
    state = addReportCitation(CASE_001_CONTENT_PACK, state, {
      itemId: 'E01-A',
      versionId: 'v1',
    });
    state = submitClosingReport(CASE_001_CONTENT_PACK, state);
    const snapId = state.closingReport.history[0]!.snapshotId;

    // Delete note after snapshot, then restore snapshot -> note MUST come back!
    state = deleteDeductionNote(state, note.id);
    expect(state.notes.items).toHaveLength(0);

    state = returnToPreSubmissionSnapshot(state, snapId, 'evidence');
    expect(state.notes.items).toHaveLength(1);
    expect(state.notes.items[0]?.title).toBe('Updated hypothesis');
    expect(state.readVersionKeys).toContain('E01-A@v1');
  });

  it('renders interactive relationship map & notes CRUD end-to-end with i18n persistence and zero fetch/localStorage', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    window.localStorage.clear();
    const user = userEvent.setup();

    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    // Open Notes and create a relationship hypothesis linking Elliot + Daniel with XSS test payload
    await user.click(screen.getByTestId('nav-notes-btn'));
    expect(screen.getByTestId('notes-panel')).toBeInTheDocument();
    await user.click(screen.getByTestId('notes-new-btn'));
    await user.type(screen.getByTestId('notes-input-title'), '怀疑私下联系');
    await user.selectOptions(
      screen.getByTestId('notes-input-kind'),
      'relationship_hypothesis',
    );
    await user.type(
      screen.getByTestId('notes-input-body'),
      '<img src=x onerror=alert(1)> 待验证线索',
    );
    await user.click(screen.getByTestId('notes-char-toggle-CHAR-ELLIOT'));
    await user.click(screen.getByTestId('notes-char-toggle-CHAR-DANIEL'));
    await user.click(screen.getByTestId('notes-cite-add-btn'));
    await user.click(screen.getByTestId('notes-save-btn'));

    expect(screen.getByTestId('note-item-NOTE-1')).toBeInTheDocument();
    expect(screen.getByTestId('note-item-NOTE-1').textContent).toContain(
      '<img src=x onerror=alert(1)>',
    );
    // Must render strictly as escaped text (no injected <img> inside note item!)
    expect(within(screen.getByTestId('note-item-NOTE-1')).queryByRole('img')).toBeNull();

    // Switch to Characters -> Relationship Graph displays our dashed player hypothesis edge!
    await user.click(screen.getByTestId('note-graph-btn-NOTE-1'));
    expect(screen.getByTestId('relationship-graph-view')).toBeInTheDocument();
    expect(screen.getByTestId('rel-edge-btn-HYP-NOTE-NOTE-1')).toBeInTheDocument();
    await user.click(screen.getByTestId('rel-edge-btn-HYP-NOTE-NOTE-1'));
    expect(screen.getByTestId('relationship-detail-drawer')).toHaveAttribute(
      'data-relationship-kind',
      'player_hypothesis',
    );

    // Toggle language to English — note & selected relationship preserved!
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('relationship-detail-drawer')).toBeInTheDocument();

    // Return to Notes -> edit -> delete with confirmation
    await user.click(screen.getByTestId('rel-open-note-btn-NOTE-1'));
    expect(screen.getByTestId('notes-panel')).toBeInTheDocument();
    await user.click(screen.getByTestId('note-delete-btn-NOTE-1'));
    await user.click(screen.getByTestId('note-delete-confirm-NOTE-1'));
    expect(screen.queryByTestId('note-item-NOTE-1')).toBeNull();

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    fetchSpy.mockRestore();
  }, 20000);
});
