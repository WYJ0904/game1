import { useCallback, useEffect, useMemo, useState } from 'react';
import { CASE_001_CONTENT_PACK } from '@/content';
import type { CaseContentPack, CaseProgressState, EvidenceItemId } from '@/content';
import { deriveEpistemicBoard, evaluateEndgameFactChain } from '@/modules/deduction';
import { getEligibleHintTargets } from '@/modules/guidance';
import { useI18n } from '@/modules/i18n';
import {
  addDeductionNote,
  addReportCitation,
  applyCaseProgressUpdate,
  buildTask05Bridge,
  clearPinnedEvidence,
  clearReportCitations,
  clearTimelineCompareEvents,
  completeWorkbenchTutorial,
  createComposerFromNote,
  createComposerFromPreset,
  createEmptyNoteComposerState,
  createInitialWorkbenchState,
  deleteDeductionNote,
  dismissOpening,
  filterVisibleEvidencePackages,
  getCharacterInterviewItemId,
  getCurrentStage,
  getVisibleCategories,
  getVisibleCeoInterviewNodes,
  getVisibleCharacterRelationships,
  getVisibleCharacters,
  getVisibleEvidenceItemDetail,
  getVisibleEvidencePackages,
  getVisibleItemAttachments,
  getVisibleLawyerInterviewNodes,
  getVisiblePartnerInterviewNodes,
  goToWorkbenchTutorialStep,
  isAlexAlternatePortraitUnlocked,
  isRobinAlternatePortraitUnlocked,
  isVersionUnlocked,
  locatePinnedEvidence,
  openClosingReport,
  removePinnedEvidence,
  removeReportCitation,
  replayOpening,
  replayWorkbenchTutorial,
  replacePinnedVersion,
  requestDeathTimingReview,
  requestNextWorkbenchHintTier,
  resetArchiveFilters,
  resetNotesFilters,
  resetTimelineFilters,
  resolvePinnedItemView,
  restartWorkbenchCase,
  returnToArchiveList,
  returnToPreSubmissionSnapshot,
  saveReaderScrollPosition,
  selectCeoInterviewTopic,
  selectCharacter,
  selectEvidenceItem,
  selectEvidenceVersion,
  selectLawyerInterviewTopic,
  selectNote,
  selectPartnerInterviewTopic,
  selectRelationship,
  selectTimelineEvent,
  selectWorkbenchHintTarget,
  setCategoryFilter,
  setCharacterSubView,
  setCompareVersion,
  setDeductionProposition,
  setMobileTab,
  setNotesFilters,
  setOpeningBeat,
  setPackageFilter,
  setPartnerPortraitVariant,
  setReportDeathNature,
  setReportPersonField,
  setReportStep,
  setTimelineFilters,
  setViewMode,
  setWorkbenchHintsEnabled,
  setWorkbenchHintsPanelOpen,
  skipWorkbenchTutorial,
  startEditingNote,
  submitClosingReport,
  submitWorkbenchDeduction,
  togglePinEvidence,
  toggleTimelineCompareEvent,
  toggleTimelineHistoryEvent,
  updateDeductionNote,
  type DeductionNote,
  type DeductionNoteInput,
  type InvestigationWorkbenchState,
  type NoteComposerState,
  type NoteDraftPreset,
  type Task05DeductionBridge,
} from '@/modules/workbench';
import type { TimelineEventId } from '@/content';
import type { CharacterId } from '@/content/schema';
import { ArchiveLibraryRail } from './ArchiveLibraryRail';
import { CaseOpeningSequence } from './CaseOpeningSequence';
import { CharacterArchivePanel } from './CharacterArchivePanel';
import { ClosingEndingView } from './ClosingEndingView';
import { ClosingReportPanel } from './ClosingReportPanel';
import { ComparisonRail, type UnlockedDeltaDisplay } from './ComparisonRail';
import { EvidenceReader } from './EvidenceReader';
import { InvestigationHeader } from './InvestigationHeader';
import { NotesPanel } from './NotesPanel';
import { ProgressiveHintsDrawer } from './ProgressiveHintsDrawer';
import { TimelinePanel } from './TimelinePanel';
import { TutorialGuideStrip } from './TutorialGuideStrip';

export interface InvestigationWorkbenchProps {
  readonly pack?: CaseContentPack;
  readonly initialProgress?: CaseProgressState;
  readonly initialSelectedItemId?: EvidenceItemId;
  /** Controlled state override (used by WorkbenchProvider in live app). */
  readonly state?: InvestigationWorkbenchState;
  readonly onStateChange?: React.Dispatch<
    React.SetStateAction<InvestigationWorkbenchState>
  >;
  /** Optional external deduction observer/override. Defaults to formal Task 05 engine. */
  readonly onSubmitDeduction?: (bridge: Task05DeductionBridge) => void;
}

export function InvestigationWorkbench({
  pack = CASE_001_CONTENT_PACK,
  initialProgress,
  initialSelectedItemId,
  state: controlledState,
  onStateChange,
  onSubmitDeduction,
}: InvestigationWorkbenchProps) {
  const { messages, pick } = useI18n();

  const [internalState, setInternalState] = useState<InvestigationWorkbenchState>(() =>
    createInitialWorkbenchState(pack, initialProgress),
  );

  const state = controlledState ?? internalState;
  const updateState = onStateChange ?? setInternalState;

  useEffect(() => {
    if (!initialSelectedItemId) return;
    updateState((prev) => selectEvidenceItem(pack, prev, initialSelectedItemId));
  }, [initialSelectedItemId, pack, updateState]);

  const currentStage = useMemo(
    () => getCurrentStage(pack, state.progress),
    [pack, state.progress],
  );

  const allVisiblePackages = useMemo(
    () => getVisibleEvidencePackages(pack, state.progress),
    [pack, state.progress],
  );

  const availableCategories = useMemo(
    () => getVisibleCategories(pack, state.progress),
    [pack, state.progress],
  );

  const filteredPackages = useMemo(
    () =>
      filterVisibleEvidencePackages(
        allVisiblePackages,
        state.activePackageId,
        state.categoryFilter,
      ),
    [allVisiblePackages, state.activePackageId, state.categoryFilter],
  );

  const visibleItemCount = useMemo(
    () => allVisiblePackages.reduce((sum, entry) => sum + entry.items.length, 0),
    [allVisiblePackages],
  );

  const visibleVersionCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const entry of allVisiblePackages) {
      for (const item of entry.items) {
        const detail = getVisibleEvidenceItemDetail(pack, state.progress, item.id);
        map[item.id] = detail?.versions.length ?? 0;
      }
    }
    return map;
  }, [allVisiblePackages, pack, state.progress]);

  const activeDetail = useMemo(
    () => getVisibleEvidenceItemDetail(pack, state.progress, state.selectedItemId),
    [pack, state.progress, state.selectedItemId],
  );

  const activeVersion = useMemo(() => {
    if (!activeDetail) return null;
    const chosenId = state.selectedVersionByItem[activeDetail.item.id];
    return (
      activeDetail.versions.find((v) => v.versionId === chosenId) ??
      activeDetail.versions[0] ??
      null
    );
  }, [activeDetail, state.selectedVersionByItem]);

  const compareVersion = useMemo(() => {
    if (!activeDetail || !activeVersion) return null;
    const compareId = state.compareVersionByItem[activeDetail.item.id];
    if (!compareId || compareId === activeVersion.versionId) return null;
    return activeDetail.versions.find((v) => v.versionId === compareId) ?? null;
  }, [activeDetail, activeVersion, state.compareVersionByItem]);

  const activeAttachments = useMemo(
    () =>
      activeDetail
        ? getVisibleItemAttachments(pack, state.progress, activeDetail.item)
        : [],
    [activeDetail, pack, state.progress],
  );

  const cctvPair = useMemo(() => {
    const detailA = getVisibleEvidenceItemDetail(pack, state.progress, 'E03-A');
    const detailB = getVisibleEvidenceItemDetail(pack, state.progress, 'E03-B');
    return {
      detailA,
      versionA: detailA?.versions[0] ?? null,
      detailB,
      versionB: detailB?.versions[0] ?? null,
    };
  }, [pack, state.progress]);

  const visibleCharacters = useMemo(
    () => getVisibleCharacters(pack, state.progress),
    [pack, state.progress],
  );

  const activeCharacterRelationships = useMemo(() => {
    const activeCharId = state.selectedCharacterId ?? visibleCharacters[0]?.id;
    if (!activeCharId) return [];
    return getVisibleCharacterRelationships(pack, state.progress, activeCharId);
  }, [pack, state.progress, state.selectedCharacterId, visibleCharacters]);

  const resolvedPins = useMemo(
    () =>
      [0, 1].map((idx) => {
        const pin = state.pinnedItems[idx];
        return pin
          ? (resolvePinnedItemView(pack, state.progress, pin) ?? undefined)
          : undefined;
      }),
    [pack, state.pinnedItems, state.progress],
  );

  const applyProgressUpdateSafe = useCallback(
    (nextProgress: CaseProgressState) => {
      updateState((prev) => applyCaseProgressUpdate(pack, prev, nextProgress));
    },
    [pack, updateState],
  );

  const runFormalDeduction = useCallback(() => {
    updateState((prev) => submitWorkbenchDeduction(pack, prev));
  }, [pack, updateState]);

  const task05Bridge = useMemo(
    () => buildTask05Bridge(pack, state, applyProgressUpdateSafe, runFormalDeduction),
    [pack, state, applyProgressUpdateSafe, runFormalDeduction],
  );

  const epistemicBoard = useMemo(
    () => deriveEpistemicBoard(pack, state.progress),
    [pack, state.progress],
  );

  const eligibleHintTargets = useMemo(
    () => getEligibleHintTargets(pack, state.progress, state.guidance),
    [pack, state.progress, state.guidance],
  );

  const endgameReadiness = useMemo(
    () =>
      evaluateEndgameFactChain(pack, state.progress, state.closingReport.draft.citations),
    [pack, state.closingReport.draft.citations, state.progress],
  );

  const unlockedDeltaDisplay = useMemo<UnlockedDeltaDisplay | null>(() => {
    if (state.deductionFeedback?.status !== 'matched') return null;
    const delta = state.deductionFeedback.unlockedDelta;
    const visibleItemSet = new Set(delta.evidenceItemIds);
    const stageById = new Map(pack.stages.map((s) => [s.id, s]));

    const stageTitles = delta.stageIds
      .filter((id) => state.progress.unlockedStageIds.includes(id))
      .map((id) => stageById.get(id))
      .filter((s): s is NonNullable<typeof s> => s !== undefined)
      .map((s) => pick(s.title));

    const items = delta.evidenceItemIds
      .map((itemId) => getVisibleEvidenceItemDetail(pack, state.progress, itemId))
      .filter((detail): detail is NonNullable<typeof detail> => detail !== null)
      .map((detail) => ({
        itemId: detail.item.id,
        code: detail.item.code,
        title: pick(detail.item.title),
        versionId: detail.versions[0]?.versionId ?? 'v1',
      }));

    const versions = delta.evidenceVersions
      .filter((v) => !visibleItemSet.has(v.itemId))
      .map((v) => {
        const detail = getVisibleEvidenceItemDetail(pack, state.progress, v.itemId);
        const version = detail?.versions.find((entry) => entry.versionId === v.versionId);
        if (!detail || !version) return null;
        return {
          itemId: detail.item.id,
          code: detail.item.code,
          versionId: version.versionId,
          versionLabel: pick(version.versionLabel),
        };
      })
      .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

    return {
      stageTitles,
      items,
      versions,
      hiddenFactCount: delta.hiddenFactIds.length,
      relationshipCount: delta.relationshipIds.length,
      portraitCount: delta.portraitAssetIds.length,
    };
  }, [pack, pick, state.deductionFeedback, state.progress]);

  const visiblePartnerInterviewNodes = useMemo(
    () =>
      getVisiblePartnerInterviewNodes(
        state.progress,
        state.partnerInterview.askedTopicIds,
      ),
    [state.progress, state.partnerInterview.askedTopicIds],
  );

  const visibleLawyerInterviewNodes = useMemo(
    () =>
      getVisibleLawyerInterviewNodes(state.progress, state.lawyerInterview.askedTopicIds),
    [state.progress, state.lawyerInterview.askedTopicIds],
  );

  const visibleCeoInterviewNodes = useMemo(
    () => getVisibleCeoInterviewNodes(state.progress, state.ceoInterview.askedTopicIds),
    [state.progress, state.ceoInterview.askedTopicIds],
  );

  const hasT01Hypothesis = state.progress.resolvedTriggerIds.includes('T01');
  const hasT02Reversal = state.progress.resolvedTriggerIds.includes('T02');
  const hasT05FinalStatement = state.progress.resolvedTriggerIds.includes('T05');
  const hasT06Disclosure = state.progress.resolvedTriggerIds.includes('T06');
  const hasT07Confession = state.progress.resolvedTriggerIds.includes('T07');
  const hasT09Resolved = state.progress.resolvedTriggerIds.includes('T09');
  const hasT10Resolved = state.progress.resolvedTriggerIds.includes('T10');
  const showEndgameReadiness =
    state.progress.unlockedStageIds.includes('S5') ||
    state.progress.unlockedStageIds.includes('S6') ||
    state.progress.resolvedTriggerIds.some(
      (id) => id === 'T08' || id === 'T09' || id === 'T10' || id === 'T11',
    );
  const hasE07BUnlocked = state.progress.unlockedItemIds.includes('E07-B');
  const hasE10CUnlocked = state.progress.unlockedItemIds.includes('E10-C');
  const canShowRobinAlternatePortrait = isRobinAlternatePortraitUnlocked(state.progress);
  const canShowAlexAlternatePortrait = isAlexAlternatePortraitUnlocked(state.progress);
  const hasE05Unlocked = state.progress.unlockedItemIds.includes('E05-A');
  const hasE06Unlocked = state.progress.unlockedItemIds.includes('E06-A');
  const hasE06CUnlocked = state.progress.unlockedItemIds.includes('E06-C');
  const hasE02BV2Unlocked = isVersionUnlocked(pack, state.progress, 'E02-B', 'v2');
  const hasT05DeathReviewOpen =
    hasT05FinalStatement && isVersionUnlocked(pack, state.progress, 'E02-A', 'v2');

  const caseTitle = pick(pack.metadata.publicTitle) || messages.workbenchTitleFallback;

  const isCharactersMode = state.viewMode === 'characters';
  const isTimelineMode = state.viewMode === 'timeline';
  const isNotesMode = state.viewMode === 'notes';
  const isReportMode = state.viewMode === 'report';

  const [noteComposer, setNoteComposer] = useState<NoteComposerState>(() =>
    createEmptyNoteComposerState(),
  );

  const scrollWorkbenchTop = useCallback(() => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenVictimProfile = useCallback(() => {
    updateState((prev) => selectCharacter(prev, 'CHAR-ALEX'));
  }, [updateState]);

  const handleOpenRobinProfile = useCallback(() => {
    updateState((prev) => selectCharacter(prev, 'CHAR-ROBIN'));
  }, [updateState]);

  const handleOpenElliotProfile = useCallback(() => {
    updateState((prev) => selectCharacter(prev, 'CHAR-ELLIOT'));
  }, [updateState]);

  const handleOpenDanielProfile = useCallback(() => {
    updateState((prev) => selectCharacter(prev, 'CHAR-DANIEL'));
  }, [updateState]);

  const handleOpenPartnerInterview = useCallback(() => {
    updateState((prev) => selectEvidenceItem(pack, prev, 'E04-B'));
  }, [pack, updateState]);

  const handleOpenLawyerInterview = useCallback(() => {
    updateState((prev) => selectEvidenceItem(pack, prev, 'E07-B'));
  }, [pack, updateState]);

  const handleOpenCeoInterview = useCallback(() => {
    updateState((prev) => selectEvidenceItem(pack, prev, 'E10-C'));
  }, [pack, updateState]);

  const handleCompareE07V1V2 = useCallback(() => {
    updateState((prev) => {
      const withV2 = selectEvidenceVersion(pack, prev, 'E07-B', 'v2');
      return setCompareVersion(pack, withV2, 'E07-B', 'v1');
    });
  }, [pack, updateState]);

  const handleCompareE10V1V2 = useCallback(() => {
    updateState((prev) => {
      const withV2 = selectEvidenceVersion(pack, prev, 'E10-C', 'v2');
      return setCompareVersion(pack, withV2, 'E10-C', 'v1');
    });
  }, [pack, updateState]);

  const handleCompareE04V1V2 = useCallback(() => {
    updateState((prev) => {
      const withV2 = selectEvidenceVersion(pack, prev, 'E04-B', 'v2');
      return setCompareVersion(pack, withV2, 'E04-B', 'v1');
    });
  }, [pack, updateState]);

  const handleCompareE04V2V3 = useCallback(() => {
    updateState((prev) => {
      const withV3 = selectEvidenceVersion(pack, prev, 'E04-B', 'v3');
      return setCompareVersion(pack, withV3, 'E04-B', 'v2');
    });
  }, [pack, updateState]);

  const handleCompareE02Versions = useCallback(
    (itemId: 'E02-A' | 'E02-B', primaryVersionId: 'v2', referenceVersionId: 'v1') => {
      updateState((prev) => {
        const withPrimary = selectEvidenceItem(pack, prev, itemId, primaryVersionId);
        return setCompareVersion(pack, withPrimary, itemId, referenceVersionId);
      });
    },
    [pack, updateState],
  );

  const handleOpenDeathTimingReview = useCallback(() => {
    updateState((prev) => selectEvidenceItem(pack, prev, 'E02-A'));
  }, [pack, updateState]);

  const handleRequestDeathTimingReview = useCallback(() => {
    updateState((prev) => requestDeathTimingReview(pack, prev));
  }, [pack, updateState]);

  const handleCompleteOpening = useCallback(() => {
    updateState((prev) => selectEvidenceItem(pack, dismissOpening(prev), 'E01-B', 'v1'));
    scrollWorkbenchTop();
  }, [pack, scrollWorkbenchTop, updateState]);

  const handleSkipOpening = useCallback(() => {
    updateState((prev) => dismissOpening(prev));
    scrollWorkbenchTop();
  }, [scrollWorkbenchTop, updateState]);

  const handleReplayOpening = useCallback(() => {
    updateState((prev) => replayOpening(prev));
    scrollWorkbenchTop();
  }, [scrollWorkbenchTop, updateState]);

  const handleOpenClosingReport = useCallback(() => {
    updateState((prev) => openClosingReport(prev));
    scrollWorkbenchTop();
  }, [scrollWorkbenchTop, updateState]);

  const openNewFromPreset = useCallback(
    (preset: NoteDraftPreset) => {
      const hasDirtyDraft = noteComposer.open && noteComposer.dirty;
      if (hasDirtyDraft) {
        setNoteComposer((prev) => ({
          ...prev,
          pendingDiscardAction: { kind: 'preset', preset },
        }));
        updateState((prev) => setViewMode(prev, 'notes'));
      } else {
        setNoteComposer(createComposerFromPreset(preset));
        updateState((prev) => setViewMode(startEditingNote(prev, null), 'notes'));
      }
      scrollWorkbenchTop();
    },
    [noteComposer.dirty, noteComposer.open, scrollWorkbenchTop, updateState],
  );

  const handleCreateNoteForCharacter = useCallback(
    (charId: CharacterId) => {
      openNewFromPreset({
        kind: 'relationship_hypothesis',
        characterIds: [charId],
        relationshipFromId: charId,
      });
    },
    [openNewFromPreset],
  );

  const handleRecordNoteForEvent = useCallback(
    (eventId: TimelineEventId) => {
      openNewFromPreset({
        kind: 'observation',
        timelineEventIds: [eventId],
      });
    },
    [openNewFromPreset],
  );

  const handleRequestNewNoteComposer = useCallback(() => {
    if (noteComposer.open && noteComposer.dirty) {
      setNoteComposer((prev) => ({
        ...prev,
        pendingDiscardAction: { kind: 'new' },
      }));
      return;
    }
    setNoteComposer({
      ...createEmptyNoteComposerState(),
      open: true,
    });
    updateState((prev) => startEditingNote(prev, null));
  }, [noteComposer.dirty, noteComposer.open, updateState]);

  const handleRequestEditNoteComposer = useCallback(
    (note: DeductionNote) => {
      if (
        noteComposer.open &&
        noteComposer.dirty &&
        noteComposer.editingNoteId !== note.id
      ) {
        setNoteComposer((prev) => ({
          ...prev,
          pendingDiscardAction: { kind: 'edit', note },
        }));
        return;
      }
      if (noteComposer.open && noteComposer.editingNoteId === note.id) {
        setNoteComposer((prev) => ({ ...prev, pendingDiscardAction: null }));
        return;
      }
      setNoteComposer(createComposerFromNote(note));
      updateState((prev) => startEditingNote(prev, note.id));
    },
    [noteComposer.dirty, noteComposer.editingNoteId, noteComposer.open, updateState],
  );

  const handleRequestCloseNoteComposer = useCallback(() => {
    if (noteComposer.open && noteComposer.dirty) {
      setNoteComposer((prev) => ({
        ...prev,
        pendingDiscardAction: { kind: 'close' },
      }));
      return;
    }
    setNoteComposer(createEmptyNoteComposerState());
    updateState((prev) => startEditingNote(prev, null));
  }, [noteComposer.dirty, noteComposer.open, updateState]);

  const handleConfirmDiscardNoteDraft = useCallback(() => {
    const action = noteComposer.pendingDiscardAction;
    if (!action) return;
    if (action.kind === 'new') {
      setNoteComposer({ ...createEmptyNoteComposerState(), open: true });
      updateState((prev) => startEditingNote(prev, null));
    } else if (action.kind === 'edit') {
      setNoteComposer(createComposerFromNote(action.note));
      updateState((prev) => startEditingNote(prev, action.note.id));
    } else if (action.kind === 'preset') {
      setNoteComposer(createComposerFromPreset(action.preset));
      updateState((prev) => startEditingNote(prev, null));
    } else {
      setNoteComposer(createEmptyNoteComposerState());
      updateState((prev) => startEditingNote(prev, null));
    }
  }, [noteComposer.pendingDiscardAction, updateState]);

  const handleKeepEditingNoteDraft = useCallback(() => {
    setNoteComposer((prev) => ({
      ...prev,
      pendingDiscardAction: null,
    }));
  }, []);

  const handleSaveNote = useCallback(
    (editingNoteId: string | null, input: DeductionNoteInput) => {
      updateState((prev) =>
        editingNoteId
          ? updateDeductionNote(pack, prev, editingNoteId, input)
          : addDeductionNote(pack, prev, input),
      );
      setNoteComposer(createEmptyNoteComposerState());
    },
    [pack, updateState],
  );

  const handleDeleteNote = useCallback(
    (noteId: string) => {
      updateState((prev) => deleteDeductionNote(prev, noteId));
      setNoteComposer((prev) =>
        prev.editingNoteId === noteId ? createEmptyNoteComposerState() : prev,
      );
    },
    [updateState],
  );

  const handleOpenNoteById = useCallback(
    (noteId: string) => {
      updateState((prev) => setViewMode(selectNote(prev, noteId), 'notes'));
      scrollWorkbenchTop();
    },
    [scrollWorkbenchTop, updateState],
  );

  const handleOpenInterviewByChar = useCallback(
    (charId: CharacterId) => {
      updateState((prev) => {
        const target = getCharacterInterviewItemId(prev.progress, charId);
        if (!target) return prev;
        return selectEvidenceItem(pack, prev, target);
      });
      scrollWorkbenchTop();
    },
    [pack, scrollWorkbenchTop, updateState],
  );

  const handleRestartCase = useCallback(() => {
    setNoteComposer(createEmptyNoteComposerState());
    updateState((prev) => restartWorkbenchCase(pack, prev));
    scrollWorkbenchTop();
  }, [pack, scrollWorkbenchTop, updateState]);

  const handleReturnToSnapshot = useCallback(
    (targetView: 'evidence' | 'report') => {
      setNoteComposer(createEmptyNoteComposerState());
      updateState((prev) => returnToPreSubmissionSnapshot(prev, undefined, targetView));
      scrollWorkbenchTop();
    },
    [scrollWorkbenchTop, updateState],
  );

  if (state.closingReport.activeEnding) {
    const activeSnap =
      state.closingReport.snapshots[state.closingReport.activeEnding.snapshotId];
    return (
      <ClosingEndingView
        pack={pack}
        activeEnding={state.closingReport.activeEnding}
        history={state.closingReport.history}
        preSubmissionProgress={activeSnap?.progress ?? state.progress}
        onReturnToInvestigation={() => handleReturnToSnapshot('evidence')}
        onReturnToReport={() => handleReturnToSnapshot('report')}
        onRestartCase={handleRestartCase}
      />
    );
  }

  return (
    <>
      {!state.openingDismissed ? (
        <CaseOpeningSequence
          activeBeat={state.openingBeat}
          onChangeBeat={(beat) => updateState((prev) => setOpeningBeat(prev, beat))}
          onComplete={handleCompleteOpening}
          onSkip={handleSkipOpening}
        />
      ) : null}

      <section className="workbench-container" aria-labelledby="workbench-title">
        <InvestigationHeader
          caseTitle={caseTitle}
          currentStage={currentStage}
          resolvedTriggerIds={state.progress.resolvedTriggerIds}
          viewMode={state.viewMode}
          onChangeViewMode={(mode) => updateState((prev) => setViewMode(prev, mode))}
          onReplayOpening={handleReplayOpening}
          onReplayTutorial={() => {
            updateState((prev) => replayWorkbenchTutorial(prev));
            scrollWorkbenchTop();
          }}
        />

        {state.openingDismissed ? (
          <TutorialGuideStrip
            tutorial={state.guidance.tutorial}
            onChangeStep={(idx) =>
              updateState((prev) => goToWorkbenchTutorialStep(prev, idx))
            }
            onComplete={() => updateState((prev) => completeWorkbenchTutorial(prev))}
            onSkip={() => updateState((prev) => skipWorkbenchTutorial(prev))}
          />
        ) : null}

        <div className="mobile-tabs" role="tablist" aria-label={caseTitle}>
          <button
            type="button"
            role="tab"
            aria-selected={state.mobileTab === 'records'}
            className={`mobile-tab${state.mobileTab === 'records' ? ' active' : ''}`}
            onClick={() => updateState((prev) => setMobileTab(prev, 'records'))}
          >
            {messages.tabRecords} ({visibleItemCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.mobileTab === 'reader'}
            className={`mobile-tab${state.mobileTab === 'reader' ? ' active' : ''}`}
            onClick={() => updateState((prev) => setMobileTab(prev, 'reader'))}
          >
            {messages.tabReader}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.mobileTab === 'characters'}
            className={`mobile-tab${state.mobileTab === 'characters' ? ' active' : ''}`}
            onClick={() => updateState((prev) => setMobileTab(prev, 'characters'))}
          >
            {messages.tabCharacters}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.mobileTab === 'timeline'}
            className={`mobile-tab${state.mobileTab === 'timeline' ? ' active' : ''}`}
            data-testid="mobile-tab-timeline"
            onClick={() => updateState((prev) => setMobileTab(prev, 'timeline'))}
          >
            {messages.tabTimeline}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.mobileTab === 'notes'}
            className={`mobile-tab${state.mobileTab === 'notes' ? ' active' : ''}`}
            data-testid="mobile-tab-notes"
            onClick={() => updateState((prev) => setMobileTab(prev, 'notes'))}
          >
            {messages.tabNotes}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.mobileTab === 'comparison'}
            className={`mobile-tab${state.mobileTab === 'comparison' ? ' active' : ''}`}
            onClick={() => updateState((prev) => setMobileTab(prev, 'comparison'))}
          >
            {messages.tabComparison} ({state.pinnedItems.length}/2)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={state.mobileTab === 'report'}
            className={`mobile-tab${state.mobileTab === 'report' ? ' active' : ''}`}
            data-testid="mobile-tab-report"
            onClick={() => updateState((prev) => setMobileTab(prev, 'report'))}
          >
            {messages.tabReport}
          </button>
        </div>

        <div
          className={`workbench-layout${isCharactersMode ? ' is-characters-mode' : ''}${isTimelineMode ? ' is-timeline-mode' : ''}${isNotesMode ? ' is-notes-mode' : ''}${isReportMode ? ' is-report-mode' : ''}`}
          data-active-tab={state.mobileTab}
        >
          <ArchiveLibraryRail
            allVisiblePackages={allVisiblePackages}
            filteredPackages={filteredPackages}
            availableCategories={availableCategories}
            activePackageId={state.activePackageId}
            categoryFilter={state.categoryFilter}
            selectedItemId={state.selectedItemId}
            readItemIds={state.readItemIds}
            readVersionKeys={state.readVersionKeys}
            pinnedItems={state.pinnedItems}
            visibleVersionCounts={visibleVersionCounts}
            deferMedia={!state.openingDismissed}
            onSelectPackage={(pkgId) =>
              updateState((prev) => setPackageFilter(prev, pkgId))
            }
            onSelectCategory={(cat) =>
              updateState((prev) => setCategoryFilter(prev, cat))
            }
            onResetFilters={() => updateState((prev) => resetArchiveFilters(prev))}
            onSelectItem={(itemId) =>
              updateState((prev) => selectEvidenceItem(pack, prev, itemId))
            }
          />

          {isCharactersMode ? (
            <CharacterArchivePanel
              pack={pack}
              progress={state.progress}
              characters={visibleCharacters}
              selectedCharacterId={state.selectedCharacterId}
              relationships={activeCharacterRelationships}
              relationshipUi={state.relationshipUi}
              playerNotes={state.notes.items}
              onSelectCharacter={(charId) =>
                updateState((prev) => selectCharacter(prev, charId))
              }
              onChangeSubView={(subView) =>
                updateState((prev) => setCharacterSubView(prev, subView))
              }
              onSelectRelationship={(relId) =>
                updateState((prev) => selectRelationship(prev, relId))
              }
              onOpenEvidenceVersion={(cit) => {
                updateState((prev) => locatePinnedEvidence(pack, prev, cit));
                scrollWorkbenchTop();
              }}
              onOpenInterviewByChar={handleOpenInterviewByChar}
              onOpenNoteById={handleOpenNoteById}
              onCreateNoteForCharacter={handleCreateNoteForCharacter}
              onOpenPartnerInterview={handleOpenPartnerInterview}
              onOpenLawyerInterview={
                hasE07BUnlocked ? handleOpenLawyerInterview : undefined
              }
              onOpenCeoInterview={hasE10CUnlocked ? handleOpenCeoInterview : undefined}
              onBackToReader={() => updateState((prev) => setViewMode(prev, 'evidence'))}
            />
          ) : isTimelineMode ? (
            <TimelinePanel
              pack={pack}
              progress={state.progress}
              timelineUi={state.timelineUi}
              onUpdateFilters={(patch) =>
                updateState((prev) => setTimelineFilters(prev, patch))
              }
              onResetFilters={() => updateState((prev) => resetTimelineFilters(prev))}
              onSelectEvent={(eventId) =>
                updateState((prev) => selectTimelineEvent(prev, eventId))
              }
              onToggleHistory={(eventId) =>
                updateState((prev) => toggleTimelineHistoryEvent(prev, eventId))
              }
              onToggleCompare={(eventId) =>
                updateState((prev) => toggleTimelineCompareEvent(prev, eventId))
              }
              onClearCompare={() =>
                updateState((prev) => clearTimelineCompareEvents(prev))
              }
              onOpenEvidenceVersion={(cit) => {
                updateState((prev) => locatePinnedEvidence(pack, prev, cit));
                scrollWorkbenchTop();
              }}
              onRecordNoteForEvent={handleRecordNoteForEvent}
              onBackToEvidence={() =>
                updateState((prev) => setViewMode(prev, 'evidence'))
              }
              onOpenReport={handleOpenClosingReport}
            />
          ) : isNotesMode ? (
            <NotesPanel
              pack={pack}
              progress={state.progress}
              notesState={state.notes}
              epistemicBoard={epistemicBoard}
              composer={noteComposer}
              onUpdateComposer={setNoteComposer}
              onRequestNewComposer={handleRequestNewNoteComposer}
              onRequestEditComposer={handleRequestEditNoteComposer}
              onRequestCloseComposer={handleRequestCloseNoteComposer}
              onConfirmDiscard={handleConfirmDiscardNoteDraft}
              onKeepEditing={handleKeepEditingNoteDraft}
              onSaveNote={handleSaveNote}
              onDeleteNote={handleDeleteNote}
              onUpdateFilters={(patch) =>
                updateState((prev) => setNotesFilters(prev, patch))
              }
              onResetFilters={() => updateState((prev) => resetNotesFilters(prev))}
              onOpenEvidenceVersion={(cit) => {
                updateState((prev) => locatePinnedEvidence(pack, prev, cit));
                scrollWorkbenchTop();
              }}
              onOpenTimelineEvent={(eventId) => {
                updateState((prev) =>
                  setViewMode(selectTimelineEvent(prev, eventId), 'timeline'),
                );
                scrollWorkbenchTop();
              }}
              onOpenRelationshipGraph={(charIds) => {
                updateState((prev) => {
                  const firstChar = charIds[0];
                  const next = firstChar ? selectCharacter(prev, firstChar) : prev;
                  return setCharacterSubView(setViewMode(next, 'characters'), 'graph');
                });
                scrollWorkbenchTop();
              }}
              onBackToEvidence={() =>
                updateState((prev) => setViewMode(prev, 'evidence'))
              }
              onOpenCharacters={() => {
                updateState((prev) =>
                  setCharacterSubView(setViewMode(prev, 'characters'), 'graph'),
                );
                scrollWorkbenchTop();
              }}
              onOpenReport={handleOpenClosingReport}
            />
          ) : isReportMode ? (
            <ClosingReportPanel
              pack={pack}
              state={state}
              progress={state.progress}
              closingReport={state.closingReport}
              endgameReadiness={endgameReadiness}
              onSetStep={(step) => updateState((prev) => setReportStep(prev, step))}
              onSetDeathNature={(value) =>
                updateState((prev) => setReportDeathNature(prev, value))
              }
              onSetPersonField={(person, field, value) =>
                updateState((prev) => setReportPersonField(prev, person, field, value))
              }
              onAddCitation={(cit) =>
                updateState((prev) => addReportCitation(pack, prev, cit))
              }
              onRemoveCitation={(cit) =>
                updateState((prev) => removeReportCitation(prev, cit))
              }
              onClearCitations={() => updateState((prev) => clearReportCitations(prev))}
              onLocateCitation={(cit) =>
                updateState((prev) => locatePinnedEvidence(pack, prev, cit))
              }
              onSubmitReport={() => {
                updateState((prev) => submitClosingReport(pack, prev));
                scrollWorkbenchTop();
              }}
              onReturnToInvestigation={() =>
                updateState((prev) => setViewMode(prev, 'evidence'))
              }
              onRestartCase={handleRestartCase}
            />
          ) : (
            <EvidenceReader
              detail={activeDetail}
              activeVersion={activeVersion}
              compareVersion={compareVersion}
              cctvPair={cctvPair}
              partnerInterview={{
                visibleNodes: visiblePartnerInterviewNodes,
                activeTopicId: state.partnerInterview.activeTopicId,
                askedTopicIds: state.partnerInterview.askedTopicIds,
                hasT01Hypothesis,
                hasT02Reversal,
                hasT05FinalStatement,
                canShowAlternatePortrait: canShowRobinAlternatePortrait,
                portraitVariant: state.partnerInterview.portraitVariant,
                unlockedItemIds: state.progress.unlockedItemIds,
                onSelectTopic: (topicId) =>
                  updateState((prev) => selectPartnerInterviewTopic(prev, topicId)),
                onSelectPortraitVariant: (variant) =>
                  updateState((prev) => setPartnerPortraitVariant(prev, variant)),
                onCompareV1AndV2: handleCompareE04V1V2,
                onCompareV2AndV3: handleCompareE04V2V3,
                onOpenDeathTimingReview: handleOpenDeathTimingReview,
                onOpenRobinProfile: handleOpenRobinProfile,
              }}
              medicalResearch={{
                unlockedItemIds: state.progress.unlockedItemIds,
                hasE05Unlocked,
                hasE06Unlocked,
                hasE06CUnlocked,
                hasE02BV2Unlocked,
                hasT05DeathReviewOpen,
                hasAlexAlternatePortrait: canShowAlexAlternatePortrait,
                deathTimingReviewRequested: state.deathTimingReviewRequested,
                onRequestDeathTimingReview: handleRequestDeathTimingReview,
                onCompareE02Versions: handleCompareE02Versions,
              }}
              lawyerMotive={{
                visibleNodes: visibleLawyerInterviewNodes,
                activeTopicId: state.lawyerInterview.activeTopicId,
                askedTopicIds: state.lawyerInterview.askedTopicIds,
                hasT06Disclosure,
                unlockedItemIds: state.progress.unlockedItemIds,
                onSelectTopic: (topicId) =>
                  updateState((prev) => selectLawyerInterviewTopic(prev, topicId)),
                onCompareV1AndV2: handleCompareE07V1V2,
                onOpenElliotProfile: handleOpenElliotProfile,
                onOpenDanielProfile: handleOpenDanielProfile,
              }}
              ceoInvestigation={{
                visibleNodes: visibleCeoInterviewNodes,
                activeTopicId: state.ceoInterview.activeTopicId,
                askedTopicIds: state.ceoInterview.askedTopicIds,
                hasT07Confession,
                hasT09Resolved,
                hasT10Resolved,
                unlockedItemIds: state.progress.unlockedItemIds,
                onSelectTopic: (topicId) =>
                  updateState((prev) => selectCeoInterviewTopic(prev, topicId)),
                onCompareV1AndV2: handleCompareE10V1V2,
                onOpenDanielProfile: handleOpenDanielProfile,
              }}
              attachments={activeAttachments}
              pinnedItems={state.pinnedItems}
              readVersionKeys={state.readVersionKeys}
              pinNotice={state.pinNotice}
              savedScrollTop={
                activeDetail ? (state.readerScrollByItem[activeDetail.item.id] ?? 0) : 0
              }
              deferMedia={!state.openingDismissed}
              onBackToList={() => updateState((prev) => returnToArchiveList(prev))}
              onSelectItem={(itemId, versionId) =>
                updateState((prev) => selectEvidenceItem(pack, prev, itemId, versionId))
              }
              onOpenVictimProfile={handleOpenVictimProfile}
              onSelectVersion={(itemId, versionId) =>
                updateState((prev) =>
                  selectEvidenceVersion(pack, prev, itemId, versionId),
                )
              }
              onSetCompareVersion={(itemId, compareId) =>
                updateState((prev) => setCompareVersion(pack, prev, itemId, compareId))
              }
              onTogglePin={(itemId, versionId) =>
                updateState(
                  (prev) => togglePinEvidence(pack, prev, itemId, versionId).state,
                )
              }
              onReplacePin={(itemId, versionId) =>
                updateState(
                  (prev) => replacePinnedVersion(pack, prev, itemId, versionId).state,
                )
              }
              onLocatePinned={(citation) =>
                updateState((prev) => locatePinnedEvidence(pack, prev, citation))
              }
              onSaveScroll={(itemId, scrollTop) =>
                updateState((prev) => saveReaderScrollPosition(prev, itemId, scrollTop))
              }
            />
          )}

          <ComparisonRail
            resolvedPins={resolvedPins}
            selectedPropositionId={state.selectedPropositionId}
            canSubmitPair={task05Bridge.canSubmitPair}
            canSubmitDeduction={task05Bridge.canSubmitDeduction}
            feedback={state.deductionFeedback}
            unlockedDeltaDisplay={unlockedDeltaDisplay}
            epistemicBoard={epistemicBoard}
            endgameReadiness={endgameReadiness}
            showEndgameReadiness={showEndgameReadiness}
            onSelectProposition={(propId) =>
              updateState((prev) => setDeductionProposition(prev, propId))
            }
            onLocate={(citation) =>
              updateState((prev) => locatePinnedEvidence(pack, prev, citation))
            }
            onRemove={(citation) =>
              updateState((prev) =>
                removePinnedEvidence(prev, citation.itemId, citation.versionId),
              )
            }
            onClear={() => updateState((prev) => clearPinnedEvidence(prev))}
            onSubmit={
              onSubmitDeduction
                ? () => onSubmitDeduction(task05Bridge)
                : runFormalDeduction
            }
            onOpenAlexProfile={handleOpenVictimProfile}
            onOpenElliotProfile={handleOpenElliotProfile}
            onOpenDanielProfile={handleOpenDanielProfile}
            onOpenClosingReport={handleOpenClosingReport}
          />
        </div>

        <ProgressiveHintsDrawer
          hintsState={state.guidance.hints}
          targets={eligibleHintTargets}
          onToggleOpen={(open) =>
            updateState((prev) => setWorkbenchHintsPanelOpen(prev, open))
          }
          onSelectTarget={(triggerId) =>
            updateState((prev) => selectWorkbenchHintTarget(pack, prev, triggerId))
          }
          onRevealNextTier={(triggerId) =>
            updateState((prev) => requestNextWorkbenchHintTier(pack, prev, triggerId))
          }
          onSetEnabled={(enabled) =>
            updateState((prev) => setWorkbenchHintsEnabled(prev, enabled))
          }
        />
      </section>
    </>
  );
}
