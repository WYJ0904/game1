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
import type { CaseEnding, EvidenceCitation, TriggerId } from '@/content';
import { submitFormalDeduction } from '@/modules/deduction';
import { TUTORIAL_STEP_COUNT, getEligibleHintTargets } from '@/modules/guidance';
import { I18nProvider } from '@/modules/i18n';
import {
  addDeductionNote,
  addReportCitation,
  applyCaseProgressUpdate,
  completeWorkbenchTutorial,
  createInitialWorkbenchState,
  dismissOpening,
  getVisibleCharacters,
  projectRelationshipGraph,
  replayWorkbenchTutorial,
  requestNextWorkbenchHintTier,
  restartWorkbenchCase,
  returnToPreSubmissionSnapshot,
  selectEvidenceItem,
  setDeductionProposition,
  setReportDeathNature,
  setReportPersonField,
  setWorkbenchHintsEnabled,
  setWorkbenchHintsPanelOpen,
  skipWorkbenchTutorial,
  submitClosingReport,
  submitWorkbenchDeduction,
  togglePinEvidence,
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

function buildProgressThrough(
  target: 'T03' | 'T04' | 'T05' | 'T06' | 'T07' | 'T09' | 'FULL_PRE' | 'FULL_CONF',
) {
  let p = buildProgressT02();
  if (target === 'T06') {
    return resolveTrigger(
      p,
      [
        { itemId: 'E07-A', versionId: 'v1' },
        { itemId: 'E08-B', versionId: 'v1' },
      ],
      'motive_or_contact',
    );
  }
  if (target === 'T07') {
    p = resolveTrigger(
      p,
      [
        { itemId: 'E07-A', versionId: 'v1' },
        { itemId: 'E08-B', versionId: 'v1' },
      ],
      'motive_or_contact',
    );
    return resolveTrigger(
      p,
      [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
      ],
      'motive_or_contact',
    );
  }
  if (target === 'T09') {
    return resolveTrigger(
      p,
      [
        { itemId: 'E10-A', versionId: 'v1' },
        { itemId: 'E10-B', versionId: 'v1' },
      ],
      'timeline_or_causation',
    );
  }

  // T03 -> T04 -> T05
  p = resolveTrigger(
    p,
    [
      { itemId: 'E05-A', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ],
    'anomaly_correlation',
  );
  if (target === 'T03') return p;

  p = resolveTrigger(
    p,
    [
      { itemId: 'E06-B', versionId: 'v1' },
      { itemId: 'E02-B', versionId: 'v1' },
    ],
    'anomaly_correlation',
  );
  if (target === 'T04') return p;

  p = resolveTrigger(
    p,
    [
      { itemId: 'E06-C', versionId: 'v1' },
      { itemId: 'E04-B', versionId: 'v2' },
    ],
    'testimony_contradiction',
  );
  if (target === 'T05') return p;

  // T06
  p = resolveTrigger(
    p,
    [
      { itemId: 'E07-A', versionId: 'v1' },
      { itemId: 'E08-B', versionId: 'v1' },
    ],
    'motive_or_contact',
  );
  if (target === 'FULL_CONF') {
    p = resolveTrigger(
      p,
      [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
      ],
      'motive_or_contact',
    );
  }
  p = resolveTrigger(
    p,
    [
      { itemId: 'E05-B', versionId: 'v1' },
      { itemId: 'E10-A', versionId: 'v1' },
    ],
    'timeline_or_causation',
  );
  p = resolveTrigger(
    p,
    [
      { itemId: 'E10-A', versionId: 'v1' },
      { itemId: 'E10-B', versionId: 'v1' },
    ],
    'timeline_or_causation',
  );
  p = resolveTrigger(
    p,
    [
      { itemId: 'E09-B', versionId: 'v1' },
      { itemId: 'E05-B', versionId: 'v1' },
    ],
    'timeline_or_causation',
  );
  p = resolveTrigger(
    p,
    [
      { itemId: 'E02-A', versionId: 'v2' },
      { itemId: 'E03-C', versionId: 'v1' },
    ],
    'timeline_or_causation',
  );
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

describe('Task 15 Legacy Fix A — Notes editing, creation preset, unsaved guard, no render setState', () => {
  it('handles cross-view switches, consecutive creates, cancel discard confirmation, and never overwrites existing notes', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    renderWorkbench('zh-CN');

    // Skip opening & tutorial strip so focus is on Notes flow
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));

    // 1. Create NOTE-1 from Notes panel
    await user.click(screen.getByTestId('nav-notes-btn'));
    await user.click(screen.getByTestId('notes-new-btn'));
    await user.type(screen.getByTestId('notes-input-title'), '第一条笔记');
    await user.type(screen.getByTestId('notes-input-body'), '原始内容');
    await user.click(screen.getByTestId('notes-save-btn'));
    expect(screen.getByTestId('note-item-NOTE-1')).toBeInTheDocument();

    // 2. Start editing NOTE-1 and type unsaved modification
    await user.click(screen.getByTestId('note-edit-btn-NOTE-1'));
    const titleInput = screen.getByTestId('notes-input-title');
    expect(titleInput).toHaveValue('第一条笔记');
    await user.type(titleInput, '（未保存改动）');

    // 3. Cancel MUST prompt discard confirmation, NOT silently lose changes!
    await user.click(screen.getByTestId('notes-cancel-btn'));
    expect(screen.getByTestId('notes-unsaved-confirm')).toBeInTheDocument();
    await user.click(screen.getByTestId('notes-keep-editing-btn'));
    expect(screen.getByTestId('notes-input-title')).toHaveValue(
      '第一条笔记（未保存改动）',
    );

    // 4. Switch to Evidence and back to Notes — unsaved draft stays intact, no preset leak!
    await user.click(screen.getByRole('button', { name: '证据档案' }));
    await user.click(screen.getByTestId('nav-notes-btn'));
    expect(screen.getByTestId('notes-composer-form')).toBeInTheDocument();
    expect(screen.getByTestId('notes-input-title')).toHaveValue(
      '第一条笔记（未保存改动）',
    );

    // 5. Switch to Characters Relationship Board -> click "Create Note" while editing dirty NOTE-1
    await user.click(screen.getByRole('button', { name: '人物档案' }));
    await user.click(screen.getByTestId('rel-create-note-btn'));
    expect(screen.getByTestId('notes-unsaved-confirm')).toBeInTheDocument();
    await user.click(screen.getByTestId('notes-discard-confirm-btn'));

    // Now composer MUST be in NEW mode (editingNoteId empty) and old edit state cleared!
    const composer = screen.getByTestId('notes-composer-form');
    expect(composer).toHaveAttribute('data-mode', 'new');
    expect(composer).toHaveAttribute('data-editing-note-id', '');
    expect(screen.getByTestId('notes-input-title')).toHaveValue('');

    // Save as NOTE-2 — MUST NOT overwrite NOTE-1!
    await user.type(screen.getByTestId('notes-input-title'), '第二条新笔记');
    await user.click(screen.getByTestId('notes-save-btn'));
    expect(screen.getByTestId('note-item-NOTE-1')).toHaveTextContent('第一条笔记');
    expect(screen.getByTestId('note-item-NOTE-1')).not.toHaveTextContent('未保存改动');
    expect(screen.getByTestId('note-item-NOTE-2')).toHaveTextContent('第二条新笔记');

    // 6. Create from Timeline -> save -> leave -> return: preset MUST NOT reopen!
    await user.click(screen.getByTestId('nav-timeline-btn'));
    const recordBtn = screen.getAllByRole('button', { name: /记入推理笔记/ })[0]!;
    await user.click(recordBtn);
    expect(screen.getByTestId('notes-composer-form')).toHaveAttribute('data-mode', 'new');
    await user.type(screen.getByTestId('notes-input-title'), '时间线观察笔记');
    await user.click(screen.getByTestId('notes-save-btn'));
    expect(screen.queryByTestId('notes-composer-form')).toBeNull();

    // Leave to Timeline and return to Notes -> composer MUST stay closed (one-shot preset!)
    await user.click(screen.getByTestId('nav-timeline-btn'));
    await user.click(screen.getByTestId('nav-notes-btn'));
    expect(screen.queryByTestId('notes-composer-form')).toBeNull();

    // 7. Zero React render-time setState warnings!
    const joinedErrors = consoleErrorSpy.mock.calls.map((c) => c.join(' ')).join('\n');
    expect(joinedErrors).not.toContain('Cannot update a component');
    consoleErrorSpy.mockRestore();
  }, 20000);
});

describe('Task 15 Legacy Fix B — Multi-person relationship hypotheses with explicit endpoints', () => {
  it('never silently connects first two of 3+ characters without explicit endpoints and supports explicit endpoints + extra references', () => {
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);

    // Case 1: 3 characters without explicit endpoints -> NO auto-edge created!
    state = addDeductionNote(CASE_001_CONTENT_PACK, state, {
      title: 'Three people ambiguous',
      body: 'No explicit pair yet',
      kind: 'relationship_hypothesis',
      characterIds: ['CHAR-ALEX', 'CHAR-ELLIOT', 'CHAR-DANIEL'],
    });
    const chars = getVisibleCharacters(CASE_001_CONTENT_PACK, state.progress);
    const graphAmbiguous = projectRelationshipGraph(
      CASE_001_CONTENT_PACK,
      state.progress,
      chars,
      state.notes.items,
    );
    expect(graphAmbiguous.hypothesisEdges).toHaveLength(0);

    // Case 2: 3 characters WITH explicit endpoints -> connects ONLY specified endpoints, keeps 3rd as reference!
    state = addDeductionNote(CASE_001_CONTENT_PACK, state, {
      title: 'Elliot-Daniel guess',
      body: 'Mentioning Alex as context only',
      kind: 'relationship_hypothesis',
      characterIds: ['CHAR-ALEX', 'CHAR-ELLIOT', 'CHAR-DANIEL'],
      relationshipEndpoints: {
        fromCharacterId: 'CHAR-ELLIOT',
        toCharacterId: 'CHAR-DANIEL',
      },
    });
    const graphExplicit = projectRelationshipGraph(
      CASE_001_CONTENT_PACK,
      state.progress,
      chars,
      state.notes.items,
    );
    expect(graphExplicit.hypothesisEdges).toHaveLength(1);
    const edge = graphExplicit.hypothesisEdges[0]!;
    expect(edge.fromCharacterId).toBe('CHAR-ELLIOT');
    expect(edge.toCharacterId).toBe('CHAR-DANIEL');
    expect(edge.referenceCharacterIds).toEqual(['CHAR-ALEX']);
    expect(edge.kind).toBe('player_hypothesis');
    // Guessing a hidden relationship MUST NEVER confirm or unlock story triggers!
    expect(state.progress.resolvedTriggerIds).toEqual([]);
    expect(
      graphExplicit.confirmedEdges.some((e) => e.id === 'REL-ELLIOT-DANIEL-TRUST'),
    ).toBe(false);
  });

  it('allows creating 3+ character hypothesis in UI, switching endpoints on edit, and deleting cleanly', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));

    await user.click(screen.getByTestId('nav-notes-btn'));
    await user.click(screen.getByTestId('notes-new-btn'));
    await user.selectOptions(
      screen.getByTestId('notes-input-kind'),
      'relationship_hypothesis',
    );
    await user.type(screen.getByTestId('notes-input-title'), '三人关系假说');

    // Same-endpoint validation blocks save
    await user.selectOptions(
      screen.getByTestId('notes-rel-endpoint-from'),
      'CHAR-ELLIOT',
    );
    await user.selectOptions(screen.getByTestId('notes-rel-endpoint-to'), 'CHAR-ELLIOT');
    expect(screen.getByTestId('notes-rel-endpoint-error')).toBeInTheDocument();
    expect(screen.getByTestId('notes-save-btn')).toBeDisabled();

    // Pick distinct endpoints + add 3rd character as reference
    await user.selectOptions(screen.getByTestId('notes-rel-endpoint-to'), 'CHAR-DANIEL');
    await user.click(screen.getByTestId('notes-char-toggle-CHAR-ROBIN'));
    await user.click(screen.getByTestId('notes-save-btn'));

    expect(screen.getByTestId('note-endpoints-NOTE-1')).toHaveTextContent('Elliot');
    expect(screen.getByTestId('note-endpoints-NOTE-1')).toHaveTextContent('Daniel');
    expect(screen.getByTestId('note-endpoints-NOTE-1')).toHaveTextContent('Robin');

    // Verify graph dashed edge connects Elliot — Daniel with Robin as reference
    await user.click(screen.getByTestId('note-graph-btn-NOTE-1'));
    await user.click(screen.getByTestId('rel-edge-btn-HYP-NOTE-NOTE-1'));
    expect(screen.getByTestId('relationship-detail-drawer')).toHaveAttribute(
      'data-relationship-kind',
      'player_hypothesis',
    );
    expect(screen.getByTestId('relationship-detail-ref-characters')).toHaveTextContent(
      'Robin',
    );

    // Edit and switch endpoint B from Daniel to Robin
    await user.click(screen.getByTestId('rel-open-note-btn-NOTE-1'));
    await user.click(screen.getByTestId('note-edit-btn-NOTE-1'));
    await user.selectOptions(screen.getByTestId('notes-rel-endpoint-to'), 'CHAR-ROBIN');
    await user.click(screen.getByTestId('notes-save-btn'));

    await user.click(screen.getByTestId('note-graph-btn-NOTE-1'));
    expect(screen.getByTestId('relationship-detail-drawer')).toHaveTextContent('Elliot');
    expect(screen.getByTestId('relationship-detail-drawer')).toHaveTextContent('Robin');
    expect(screen.getByTestId('relationship-detail-ref-characters')).toHaveTextContent(
      'Daniel',
    );

    // Delete cleanly
    await user.click(screen.getByTestId('rel-open-note-btn-NOTE-1'));
    await user.click(screen.getByTestId('note-delete-btn-NOTE-1'));
    await user.click(screen.getByTestId('note-delete-confirm-NOTE-1'));
    expect(screen.queryByTestId('note-item-NOTE-1')).toBeNull();
  }, 20000);
});

describe('Task 17 — Tutorial onboarding lifecycle & non-auto-solving guarantee', () => {
  it('starts once on first entry, can be stepped/completed/skipped/replayed, and never forces repeat after case restart', () => {
    let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK);
    expect(state.guidance.tutorial.active).toBe(false);

    // Dismiss opening -> tutorial starts automatically ONLY once
    state = dismissOpening(state);
    expect(state.guidance.tutorial.active).toBe(true);
    expect(state.guidance.tutorial.currentStepIndex).toBe(0);
    // MUST NOT auto-solve T01 or auto-pin any evidence!
    expect(state.progress.resolvedTriggerIds).toEqual([]);
    expect(state.pinnedItems).toEqual([]);
    expect(state.selectedPropositionId).toBeNull();

    // Completing marks dismissed in session
    state = completeWorkbenchTutorial(state);
    expect(state.guidance.tutorial.active).toBe(false);
    expect(state.guidance.tutorial.hasDismissedInSession).toBe(true);
    expect(state.guidance.stats.tutorialCompletedCount).toBe(1);

    // Reopen tutorial manually -> does NOT reset progress!
    const progressed = applyCaseProgressUpdate(
      CASE_001_CONTENT_PACK,
      state,
      buildProgressT02(),
    );
    const replayed = replayWorkbenchTutorial(progressed);
    expect(replayed.guidance.tutorial.active).toBe(true);
    expect(replayed.progress.resolvedTriggerIds).toEqual(['T02']);
    expect(replayed.guidance.stats.tutorialReplayedCount).toBe(1);

    // Skip tutorial -> same session restart MUST NOT force tutorial again!
    const skipped = skipWorkbenchTutorial(replayed);
    const restarted = restartWorkbenchCase(CASE_001_CONTENT_PACK, skipped);
    expect(restarted.progress.resolvedTriggerIds).toEqual([]);
    expect(restarted.guidance.tutorial.active).toBe(false);
    expect(restarted.guidance.tutorial.hasDismissedInSession).toBe(true);
    expect(restarted.guidance.hints.revealedTierByTrigger).toEqual({});
  });

  it('observes player actions naturally without auto-completing T01', () => {
    let state = dismissOpening(createInitialWorkbenchState(CASE_001_CONTENT_PACK));
    state = selectEvidenceItem(CASE_001_CONTENT_PACK, state, 'E03-A', 'v1');
    expect(state.guidance.tutorial.observedStepIds).toContain('inspect_cctv');
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E03-A', 'v1').state;
    expect(state.guidance.tutorial.observedStepIds).toContain('pin_version');
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E03-B', 'v1').state;
    expect(state.guidance.tutorial.observedStepIds).toContain('compare_two');
    state = setDeductionProposition(state, 'identity_link');
    expect(state.guidance.tutorial.observedStepIds).toContain(
      'select_proposition_submit',
    );
    // Still NOT solved until player clicks Submit!
    expect(state.progress.resolvedTriggerIds).toEqual([]);
  });

  it('walks through all tutorial steps in UI, switches locale without losing state, and checks zero network/localStorage', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    window.localStorage.clear();
    const user = userEvent.setup();

    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));

    expect(screen.getByTestId('tutorial-guide-strip')).toBeInTheDocument();
    expect(screen.getByTestId('tutorial-guide-strip')).toHaveAttribute(
      'data-step-index',
      '0',
    );

    // Step through 1..TUTORIAL_STEP_COUNT - 1
    for (let i = 1; i < TUTORIAL_STEP_COUNT; i++) {
      await user.click(screen.getByTestId('tutorial-next-btn'));
      expect(screen.getByTestId('tutorial-guide-strip')).toHaveAttribute(
        'data-step-index',
        String(i),
      );
    }

    // Switch locale mid-tutorial -> preserves step index!
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(document.documentElement.lang).toBe('en-US');
    expect(screen.getByTestId('tutorial-guide-strip')).toHaveAttribute(
      'data-step-index',
      String(TUTORIAL_STEP_COUNT - 1),
    );

    // Finish tutorial
    await user.click(screen.getByTestId('tutorial-finish-btn'));
    expect(screen.queryByTestId('tutorial-guide-strip')).toBeNull();

    // Reopen manually from header
    await user.click(screen.getByTestId('replay-tutorial-btn'));
    expect(screen.getByTestId('tutorial-guide-strip')).toHaveAttribute(
      'data-step-index',
      '0',
    );

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(window.localStorage.length).toBe(0);
    fetchSpy.mockRestore();
  });
});

describe('Task 17 — Three-tier progressive hints (T01–T11), anti-spoiler, nonlinear paths & endings', () => {
  it('covers all T01–T11 triggers with progressive 1->2->3 reveal, never leaks locked items, and never requires CEO confession for T08–T11', () => {
    const verifyFullThreeTiers = (
      progress: ReturnType<typeof createInitialCaseProgress>,
      expectedIds: readonly TriggerId[],
      forbiddenIds: readonly TriggerId[],
    ) => {
      let state = createInitialWorkbenchState(CASE_001_CONTENT_PACK, progress);
      const targets = getEligibleHintTargets(
        CASE_001_CONTENT_PACK,
        state.progress,
        state.guidance,
      );
      const ids = targets.map((t) => t.triggerId);
      for (const expected of expectedIds) {
        expect(ids).toContain(expected);
      }
      for (const forbidden of forbiddenIds) {
        expect(ids).not.toContain(forbidden);
      }

      for (const triggerId of expectedIds) {
        // Default collapsed: 0 tiers shown
        const initialTarget = getEligibleHintTargets(
          CASE_001_CONTENT_PACK,
          state.progress,
          state.guidance,
        ).find((t) => t.triggerId === triggerId)!;
        expect(initialTarget.revealedTier).toBe(0);
        expect(initialTarget.unlockedTiers).toHaveLength(0);

        // Reveal Tier 1 -> Tier 2 -> Tier 3 strictly sequentially
        for (const tier of [1, 2, 3] as const) {
          state = requestNextWorkbenchHintTier(CASE_001_CONTENT_PACK, state, triggerId);
          const updated = getEligibleHintTargets(
            CASE_001_CONTENT_PACK,
            state.progress,
            state.guidance,
          ).find((t) => t.triggerId === triggerId)!;
          expect(updated.revealedTier).toBe(tier);
          expect(updated.unlockedTiers).toHaveLength(tier);
          expect(updated.unlockedTiers[tier - 1]?.text['zh-CN'].length).toBeGreaterThan(
            5,
          );
          expect(updated.unlockedTiers[tier - 1]?.text['en-US'].length).toBeGreaterThan(
            5,
          );
        }
        // Extra request after tier 3 is a no-op (still never solves or auto-submits!)
        state = requestNextWorkbenchHintTier(CASE_001_CONTENT_PACK, state, triggerId);
        expect(state.progress.resolvedTriggerIds).toEqual(progress.resolvedTriggerIds);
      }
    };

    // Initial state: ONLY T01 and T02 eligible (no E05-E10 leaks!)
    const initial = createInitialCaseProgress(CASE_001_CONTENT_PACK);
    verifyFullThreeTiers(
      initial,
      ['T01', 'T02'],
      ['T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11'],
    );
    const initialSerialized = JSON.stringify(
      getEligibleHintTargets(
        CASE_001_CONTENT_PACK,
        initial,
        createInitialWorkbenchState(CASE_001_CONTENT_PACK, initial).guidance,
      ),
    );
    expect(initialSerialized).not.toContain('R-8841');
    expect(initialSerialized).not.toContain('CF-RX-07');
    expect(initialSerialized).not.toContain('E06-C');

    // After T02 (WITHOUT T07 confession!): T03, T06, T08, T09 ALL eligible!
    const t02 = buildProgressT02();
    verifyFullThreeTiers(
      t02,
      ['T03', 'T06', 'T08', 'T09'],
      ['T02', 'T04', 'T05', 'T07', 'T10', 'T11'],
    );

    // After T03: T04 eligible
    verifyFullThreeTiers(buildProgressThrough('T03'), ['T04'], ['T02', 'T03', 'T05']);

    // After T04: T05 eligible
    verifyFullThreeTiers(
      buildProgressThrough('T04'),
      ['T05'],
      ['T02', 'T03', 'T04', 'T11'],
    );

    // After T05 (WITHOUT T07 confession!): T11 eligible!
    verifyFullThreeTiers(
      buildProgressThrough('T05'),
      ['T11'],
      ['T02', 'T03', 'T04', 'T05'],
    );

    // After T06: T07 eligible
    verifyFullThreeTiers(buildProgressThrough('T06'), ['T07'], ['T02', 'T06']);

    // After T09 (WITHOUT T07 confession!): T10 eligible!
    verifyFullThreeTiers(buildProgressThrough('T09'), ['T10'], ['T02', 'T07', 'T09']);

    // Full pre-confession: T07 still eligible (optional), T08–T11 resolved & hidden!
    verifyFullThreeTiers(
      buildProgressThrough('FULL_PRE'),
      ['T07'],
      ['T02', 'T03', 'T04', 'T05', 'T06', 'T08', 'T09', 'T10', 'T11'],
    );
  });

  it('supports disabling/re-enabling hints, unlimited retries without auto-popup, snapshot restore, and restart cleanup', () => {
    let state = dismissOpening(createInitialWorkbenchState(CASE_001_CONTENT_PACK));
    expect(state.guidance.hints.panelOpen).toBe(false);

    // Wrong deduction repeatedly -> NEVER auto-opens hints, zero permanent penalty!
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E01-A', 'v1').state;
    state = togglePinEvidence(CASE_001_CONTENT_PACK, state, 'E04-A', 'v1').state;
    state = setDeductionProposition(state, 'identity_link');
    for (let i = 0; i < 4; i++) {
      state = submitWorkbenchDeduction(CASE_001_CONTENT_PACK, state);
      expect(state.deductionFeedback?.status).toBe('insufficient');
      expect(state.guidance.hints.panelOpen).toBe(false);
    }

    // Disable & re-enable hints
    state = setWorkbenchHintsPanelOpen(state, true);
    state = requestNextWorkbenchHintTier(CASE_001_CONTENT_PACK, state, 'T01');
    expect(state.guidance.hints.revealedTierByTrigger.T01).toBe(1);
    state = setWorkbenchHintsEnabled(state, false);
    expect(state.guidance.hints.enabled).toBe(false);
    expect(state.guidance.hints.panelOpen).toBe(false);
    state = setWorkbenchHintsEnabled(state, true);
    expect(state.guidance.hints.enabled).toBe(true);

    // Submit false/insufficient report snapshot, then advance hints, then restore snapshot!
    state = setReportDeathNature(state, 'intentional_homicide');
    state = setReportPersonField(state, 'ceo', 'hasIntent', true);
    state = setReportPersonField(state, 'ceo', 'committedAttempt', true);
    state = setReportPersonField(state, 'ceo', 'causedDeath', true);
    state = setReportPersonField(state, 'partner', 'isFirstResponder', true);
    state = setReportPersonField(state, 'partner', 'concealedOrAlteredScene', true);
    state = setReportPersonField(state, 'partner', 'causedDeath', false);
    state = setReportPersonField(state, 'lawyer', 'leakedInfo', true);
    state = setReportPersonField(state, 'lawyer', 'knewCriminalIntent', false);
    state = setReportPersonField(state, 'lawyer', 'causedDeath', false);
    state = addReportCitation(CASE_001_CONTENT_PACK, state, {
      itemId: 'E01-A',
      versionId: 'v1',
    });
    state = submitClosingReport(CASE_001_CONTENT_PACK, state);
    const snapId = state.closingReport.history[0]!.snapshotId;

    // Reveal tier 2 & 3 after snapshot
    state = requestNextWorkbenchHintTier(CASE_001_CONTENT_PACK, state, 'T01');
    state = requestNextWorkbenchHintTier(CASE_001_CONTENT_PACK, state, 'T01');
    expect(state.guidance.hints.revealedTierByTrigger.T01).toBe(3);

    // Restore snapshot -> revealed hint tier rolls back to 1 (exact snapshot state)!
    state = returnToPreSubmissionSnapshot(state, snapId, 'evidence');
    expect(state.guidance.hints.revealedTierByTrigger.T01).toBe(1);
    expect(state.guidance.hints.panelOpen).toBe(false);

    // Restart case -> clears old revealed hints while keeping tutorial dismissed in session
    state = skipWorkbenchTutorial(state);
    state = restartWorkbenchCase(CASE_001_CONTENT_PACK, state);
    expect(state.guidance.hints.revealedTierByTrigger).toEqual({});
    expect(state.guidance.tutorial.hasDismissedInSession).toBe(true);
    expect(state.guidance.tutorial.active).toBe(false);
  });

  it('preserves all 3 false endings (END-A/B/C) and both true ending paths (END-D) untouched', () => {
    const endA = getEnding('END-A');
    const endB = getEnding('END-B');
    const endC = getEnding('END-C');
    const endD = getEnding('END-D');

    const resA = evaluateCaseReport(CASE_001_CONTENT_PACK, buildProgressThrough('T05'), {
      ...endA.expectedVerdict,
      citations: [
        { itemId: 'E03-C', versionId: 'v1' },
        { itemId: 'E04-B', versionId: 'v2' },
      ],
    });
    expect(resA.status === 'ending_reached' && resA.ending.id).toBe('END-A');

    const resB = evaluateCaseReport(CASE_001_CONTENT_PACK, buildProgressThrough('T06'), {
      ...endB.expectedVerdict,
      citations: [
        { itemId: 'E07-A', versionId: 'v1' },
        { itemId: 'E07-B', versionId: 'v2' },
        { itemId: 'E08-B', versionId: 'v1' },
      ],
    });
    expect(resB.status === 'ending_reached' && resB.ending.id).toBe('END-B');

    const resC = evaluateCaseReport(CASE_001_CONTENT_PACK, buildProgressThrough('T07'), {
      ...endC.expectedVerdict,
      citations: [
        { itemId: 'E08-A', versionId: 'v1' },
        { itemId: 'E09-A', versionId: 'v1' },
        { itemId: 'E10-A', versionId: 'v1' },
        { itemId: 'E10-C', versionId: 'v2' },
      ],
    });
    expect(resC.status === 'ending_reached' && resC.ending.id).toBe('END-C');

    const baseCitations: readonly EvidenceCitation[] = [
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

    const resDPre = evaluateCaseReport(
      CASE_001_CONTENT_PACK,
      buildProgressThrough('FULL_PRE'),
      { ...endD.expectedVerdict, citations: baseCitations },
    );
    expect(
      resDPre.status === 'ending_reached' &&
        resDPre.ending.id === 'END-D' &&
        resDPre.matchedPathId === 'objective_pre_confession',
    ).toBe(true);

    const resDConf = evaluateCaseReport(
      CASE_001_CONTENT_PACK,
      buildProgressThrough('FULL_CONF'),
      {
        ...endD.expectedVerdict,
        citations: baseCitations.map((c) =>
          c.itemId === 'E10-C' ? { itemId: 'E10-C', versionId: 'v2' } : c,
        ),
      },
    );
    expect(
      resDConf.status === 'ending_reached' &&
        resDConf.ending.id === 'END-D' &&
        resDConf.matchedPathId === 'post_confession',
    ).toBe(true);
  });

  it('keeps hints collapsed by default in UI, expands 1->2->3 on demand, disables/re-enables, and supports bilingual toggle', async () => {
    const user = userEvent.setup();
    renderWorkbench('zh-CN');
    await user.click(screen.getByTestId('opening-skip-btn'));
    await user.click(screen.getByTestId('tutorial-skip-btn'));

    // Collapsed by default!
    expect(screen.queryByTestId('hints-panel')).toBeNull();

    // Open hints drawer -> still 0 tiers revealed!
    await user.click(screen.getByTestId('hints-toggle-btn'));
    expect(screen.getByTestId('hints-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('hint-tier-T01-1')).toBeNull();

    // Click reveal 3 times: 1 -> 2 -> 3
    await user.click(screen.getByTestId('hint-reveal-btn-T01'));
    expect(screen.getByTestId('hint-tier-T01-1')).toBeInTheDocument();
    expect(screen.queryByTestId('hint-tier-T01-2')).toBeNull();

    await user.click(screen.getByTestId('hint-reveal-btn-T01'));
    expect(screen.getByTestId('hint-tier-T01-2')).toBeInTheDocument();
    expect(screen.queryByTestId('hint-tier-T01-3')).toBeNull();

    await user.click(screen.getByTestId('hint-reveal-btn-T01'));
    expect(screen.getByTestId('hint-tier-T01-3')).toBeInTheDocument();
    expect(
      within(screen.getByTestId('hint-tier-T01-3')).getByText(/E03-A/),
    ).toBeInTheDocument();

    // Toggle locale to English -> keeps all 3 revealed tiers!
    await user.click(screen.getByRole('button', { name: '切换语言' }));
    expect(screen.getByTestId('hint-tier-T01-3')).toBeInTheDocument();
    expect(screen.getByTestId('hint-tier-T01-3').textContent).toContain('E03-A');

    // Disable & re-enable
    await user.click(screen.getByTestId('hints-disable-btn'));
    expect(screen.getByTestId('hints-disabled-bar')).toBeInTheDocument();
    await user.click(screen.getByTestId('hints-reenable-btn'));
    expect(screen.getByTestId('hints-bar')).toBeInTheDocument();
  });
});
