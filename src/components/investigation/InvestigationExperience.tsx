import { useCallback, useMemo, useState } from 'react';
import { getRecordMedia } from '@/app/recordMedia';
import {
  CASE_001_CONTENT_PACK,
  versionKey,
  type CaseContentPack,
  type EvidenceItemId,
} from '@/content';
import {
  DEDUCTION_PROPOSITIONS,
  deriveEpistemicBoard,
  evaluateEndgameFactChain,
} from '@/modules/deduction';
import { getEligibleHintTargets } from '@/modules/guidance';
import { useI18n } from '@/modules/i18n';
import {
  addExtractedClue,
  archiveMatchedDeduction,
  buildStageMissionBrief,
  createInitialInvestigationUxState,
  deriveInvestigationCue,
  getExtractedCluesForVersion,
  hasExtractedClueForVersion,
  removeExtractedClue,
  validateExtractedCluesForTrigger,
  type CctvActiveFrameSnapshot,
  type InvestigationUxState,
} from '@/modules/investigation';
import {
  addDeductionNote,
  addReportCitation,
  clearDeductionFeedback,
  clearPinnedEvidence,
  clearReportCitations,
  clearTimelineCompareEvents,
  createComposerFromNote,
  createComposerFromPreset,
  createEmptyNoteComposerState,
  deleteDeductionNote,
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
  isAlexAlternatePortraitUnlocked,
  isRobinAlternatePortraitUnlocked,
  isVersionUnlocked,
  locatePinnedEvidence,
  removePinnedEvidence,
  removeReportCitation,
  replacePinnedVersion,
  replayOpening,
  requestDeathTimingReview,
  requestNextWorkbenchHintTier,
  resetArchiveFilters,
  resetNotesFilters,
  resetTimelineFilters,
  resolvePinnedItemView,
  restartWorkbenchCase,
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
  setNotesFilters,
  setPackageFilter,
  setPartnerPortraitVariant,
  setReportDeathNature,
  setReportPersonField,
  setReportStep,
  setTimelineFilters,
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
  type InvestigationWorkbenchState,
  type NoteComposerState,
} from '@/modules/workbench';
import { ArchiveLibraryRail } from '@/components/workbench/ArchiveLibraryRail';
import { CaseOpeningSequence } from '@/components/workbench/CaseOpeningSequence';
import { CharacterArchivePanel } from '@/components/workbench/CharacterArchivePanel';
import { ClosingEndingView } from '@/components/workbench/ClosingEndingView';
import { ClosingReportPanel } from '@/components/workbench/ClosingReportPanel';
import { EvidenceReader } from '@/components/workbench/EvidenceReader';
import { NotesPanel } from '@/components/workbench/NotesPanel';
import { ProgressiveHintsDrawer } from '@/components/workbench/ProgressiveHintsDrawer';
import { TimelinePanel } from '@/components/workbench/TimelinePanel';
import { ClueExtractorPanel } from './ClueExtractorPanel';
import { InteractiveTutorial } from './InteractiveTutorial';

type ExperienceSurface =
  'desk' | 'focus' | 'archive' | 'characters' | 'timeline' | 'notes' | 'report';

export interface InvestigationExperienceProps {
  readonly pack?: CaseContentPack;
  readonly state: InvestigationWorkbenchState;
  readonly onStateChange: React.Dispatch<
    React.SetStateAction<InvestigationWorkbenchState>
  >;
  readonly initialSelectedItemId?: EvidenceItemId;
  readonly uxState?: InvestigationUxState;
  readonly onUxStateChange?: React.Dispatch<React.SetStateAction<InvestigationUxState>>;
}

/**
 * Unified Task 21-A Task-Driven Investigation Experience across ALL 6 stages (S1–S6).
 * - Semi-linear task desk + non-linear free deduction & Library archive
 * - Active clue extraction before fresh items enter the deduction dock
 * - Auto-archives completed deductions & clears dock on match; keeps dock on error
 * - Neutral, non-leading mission guidance (zero spoiled "建议优先" cues, zero stuck 1/6 tutorial)
 * - Strictly preserves DESIGN.md tokens, font sizes, zero radius, zero shadows, and all Case 001 rules.
 */
export function InvestigationExperience({
  pack = CASE_001_CONTENT_PACK,
  state,
  onStateChange: updateState,
  initialSelectedItemId,
  uxState: controlledUx,
  onUxStateChange,
}: InvestigationExperienceProps) {
  const { locale, messages, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const [surface, setSurface] = useState<ExperienceSurface>(
    initialSelectedItemId ? 'focus' : 'desk',
  );
  const [moreOpen, setMoreOpen] = useState(false);
  const [deduceOpen, setDeduceOpen] = useState(false);
  const [internalUx, setInternalUx] = useState<InvestigationUxState>(() =>
    createInitialInvestigationUxState(),
  );
  const ux = controlledUx ?? internalUx;
  const updateUx = onUxStateChange ?? setInternalUx;
  const extractedByVersion = ux.extractedByVersion;
  const archivedDeductions = ux.archivedDeductions;
  const [pinBlockedNotice, setPinBlockedNotice] = useState<string | null>(null);
  const [clueRelevanceError, setClueRelevanceError] = useState<string | null>(null);
  const [activeCctvFrameByItem, setActiveCctvFrameByItem] = useState<
    Partial<Record<'E03-A' | 'E03-B', CctvActiveFrameSnapshot>>
  >({});
  const [recentStageAdvanced, setRecentStageAdvanced] = useState(false);
  const [noteComposer, setNoteComposer] = useState<NoteComposerState>(() =>
    createEmptyNoteComposerState(),
  );

  const currentStage = useMemo(
    () => getCurrentStage(pack, state.progress),
    [pack, state.progress],
  );
  const missionBrief = useMemo(
    () => buildStageMissionBrief(state.progress, state.readItemIds),
    [state.progress, state.readItemIds],
  );

  const allVisiblePackages = useMemo(
    () => getVisibleEvidencePackages(pack, state.progress),
    [pack, state.progress],
  );
  const visibleItemCount = useMemo(
    () => allVisiblePackages.reduce((sum, entry) => sum + entry.items.length, 0),
    [allVisiblePackages],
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
  const pinnedCount = resolvedPins.filter(Boolean).length;
  const canSubmit = pinnedCount === 2 && state.selectedPropositionId !== null;

  const archivedCitationKeys = useMemo(() => {
    const set = new Set<string>();
    for (const entry of archivedDeductions) {
      for (const cit of entry.citations) {
        set.add(versionKey(cit.itemId, cit.versionId));
      }
    }
    return set;
  }, [archivedDeductions]);

  const activeExtractedClues = useMemo(() => {
    if (!activeDetail || !activeVersion) return [];
    return getExtractedCluesForVersion(
      extractedByVersion,
      activeDetail.item.id,
      activeVersion.versionId,
    );
  }, [activeDetail, activeVersion, extractedByVersion]);

  const activeItemIsExtracted = useMemo(() => {
    if (!activeDetail || !activeVersion) return false;
    return (
      activeExtractedClues.length > 0 ||
      archivedCitationKeys.has(versionKey(activeDetail.item.id, activeVersion.versionId))
    );
  }, [activeDetail, activeExtractedClues.length, activeVersion, archivedCitationKeys]);

  const totalExtractedCount = useMemo(
    () => Object.values(extractedByVersion).reduce((sum, list) => sum + list.length, 0),
    [extractedByVersion],
  );

  const liveCue = useMemo(
    () =>
      deriveInvestigationCue({
        pinnedCount,
        extractedCount: totalExtractedCount,
        activeItemIsExtracted,
        isInspectingEvidence: surface === 'focus' || surface === 'archive',
        archivedCount: archivedDeductions.length,
        deductionOpen: deduceOpen,
        recentStageAdvanced,
      }),
    [
      activeItemIsExtracted,
      archivedDeductions.length,
      deduceOpen,
      pinnedCount,
      recentStageAdvanced,
      surface,
      totalExtractedCount,
    ],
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
  const visibleCharacters = useMemo(
    () => getVisibleCharacters(pack, state.progress),
    [pack, state.progress],
  );
  const activeCharacterRelationships = useMemo(() => {
    const activeCharId = state.selectedCharacterId ?? visibleCharacters[0]?.id;
    if (!activeCharId) return [];
    return getVisibleCharacterRelationships(pack, state.progress, activeCharId);
  }, [pack, state.progress, state.selectedCharacterId, visibleCharacters]);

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

  const hasT01 = state.progress.resolvedTriggerIds.includes('T01');
  const hasT02 = state.progress.resolvedTriggerIds.includes('T02');
  const hasT05 = state.progress.resolvedTriggerIds.includes('T05');
  const hasT06 = state.progress.resolvedTriggerIds.includes('T06');
  const hasT07 = state.progress.resolvedTriggerIds.includes('T07');
  const hasT09 = state.progress.resolvedTriggerIds.includes('T09');
  const hasT10 = state.progress.resolvedTriggerIds.includes('T10');

  const openLead = useCallback(
    (itemId: EvidenceItemId, versionId?: string) => {
      setPinBlockedNotice(null);
      setRecentStageAdvanced(false);
      updateState((prev) => selectEvidenceItem(pack, prev, itemId, versionId));
      setSurface('focus');
      setMoreOpen(false);
    },
    [pack, updateState],
  );

  const tryTogglePinWithExtractionGate = useCallback(
    (itemId: EvidenceItemId, versionId: string) => {
      const alreadyPinned = state.pinnedItems.some(
        (p) => p.itemId === itemId && p.versionId === versionId,
      );
      if (alreadyPinned) {
        setPinBlockedNotice(null);
        updateState((prev) => togglePinEvidence(pack, prev, itemId, versionId).state);
        return;
      }
      const isReusable = archivedCitationKeys.has(versionKey(itemId, versionId));
      const hasExtracted = hasExtractedClueForVersion(
        extractedByVersion,
        itemId,
        versionId,
      );
      if (!hasExtracted && !isReusable) {
        setPinBlockedNotice(
          isZh
            ? '请先在下方提取至少 1 处具体观察线索，再将此版本放入检验台。'
            : 'Extract at least 1 concrete observation clue below before adding this version to your dock.',
        );
        return;
      }
      setPinBlockedNotice(null);
      setRecentStageAdvanced(false);
      updateState((prev) => togglePinEvidence(pack, prev, itemId, versionId).state);
    },
    [
      archivedCitationKeys,
      extractedByVersion,
      isZh,
      pack,
      state.pinnedItems,
      updateState,
    ],
  );

  const handleActiveCctvFrameChange = useCallback((snapshot: CctvActiveFrameSnapshot) => {
    setActiveCctvFrameByItem((prev) => {
      const existing = prev[snapshot.feedId];
      if (
        existing &&
        existing.frameIndex === snapshot.frameIndex &&
        existing.frameId === snapshot.frameId &&
        existing.timeSeconds === snapshot.timeSeconds
      ) {
        return prev;
      }
      return { ...prev, [snapshot.feedId]: snapshot };
    });
  }, []);

  const handleSubmitDeduction = useCallback(() => {
    const submittedProp = state.selectedPropositionId;
    const submittedPins = state.pinnedItems.map((p) => ({
      itemId: p.itemId,
      versionId: p.versionId,
    }));
    const nextState = submitWorkbenchDeduction(pack, state);
    const fb = nextState.deductionFeedback;
    if (
      fb &&
      fb.status === 'matched' &&
      submittedProp !== null &&
      submittedPins.length === 2
    ) {
      const citationPair: readonly [
        (typeof submittedPins)[0],
        (typeof submittedPins)[0],
      ] = [submittedPins[0]!, submittedPins[1]!];

      // Enforce clue-to-deduction relevance before resolving trigger or archiving.
      const relevance = validateExtractedCluesForTrigger(
        fb.triggerId,
        citationPair,
        extractedByVersion,
      );
      if (!relevance.ok) {
        setClueRelevanceError(pick(relevance.reason));
        return;
      }

      setClueRelevanceError(null);
      updateUx((prev) => {
        const nextSeq = prev.archiveSeq + 1;
        return {
          ...prev,
          archiveSeq: nextSeq,
          archivedDeductions: archiveMatchedDeduction(
            prev.archivedDeductions,
            fb,
            submittedProp,
            citationPair,
            nextSeq,
          ),
        };
      });
      setRecentStageAdvanced(true);
      // Auto-archive & clear current Evidence Dock + claim selection so the next investigation starts clean.
      updateState(() => ({
        ...clearPinnedEvidence(nextState),
        selectedPropositionId: null,
      }));
    } else {
      setClueRelevanceError(null);
      // Keep current pair & proposition intact on error for effortless adjustment.
      updateState(() => nextState);
    }
  }, [extractedByVersion, pack, pick, state, updateState, updateUx]);

  const handleRestartCase = useCallback(() => {
    setNoteComposer(createEmptyNoteComposerState());
    updateUx(createInitialInvestigationUxState());
    setPinBlockedNotice(null);
    setClueRelevanceError(null);
    setActiveCctvFrameByItem({});
    setRecentStageAdvanced(false);
    setDeduceOpen(false);
    setSurface('desk');
    updateState((prev) => skipWorkbenchTutorial(restartWorkbenchCase(pack, prev)));
  }, [pack, updateState, updateUx]);

  const handleReturnToSnapshot = useCallback(
    (targetView: 'evidence' | 'report') => {
      setNoteComposer(createEmptyNoteComposerState());
      setDeduceOpen(false);
      setSurface(targetView === 'report' ? 'report' : 'desk');
      updateState((prev) => returnToPreSubmissionSnapshot(prev, undefined, targetView));
    },
    [updateState],
  );

  if (!state.openingDismissed) {
    return (
      <CaseOpeningSequence
        activeBeat={state.openingBeat}
        onChangeBeat={(beat) => updateState((prev) => ({ ...prev, openingBeat: beat }))}
        onComplete={() => {
          updateState((prev) =>
            skipWorkbenchTutorial({ ...prev, openingDismissed: true }),
          );
          setSurface('desk');
        }}
        onSkip={() => {
          updateState((prev) =>
            skipWorkbenchTutorial({ ...prev, openingDismissed: true }),
          );
          setSurface('desk');
        }}
      />
    );
  }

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

  const readerProps = {
    detail: activeDetail,
    activeVersion,
    compareVersion,
    cctvPair,
    partnerInterview: {
      visibleNodes: visiblePartnerInterviewNodes,
      activeTopicId: state.partnerInterview.activeTopicId,
      askedTopicIds: state.partnerInterview.askedTopicIds,
      hasT01Hypothesis: hasT01,
      hasT02Reversal: hasT02,
      hasT05FinalStatement: hasT05,
      canShowAlternatePortrait: isRobinAlternatePortraitUnlocked(state.progress),
      portraitVariant: state.partnerInterview.portraitVariant,
      unlockedItemIds: state.progress.unlockedItemIds,
      onSelectTopic: (topicId: Parameters<typeof selectPartnerInterviewTopic>[1]) =>
        updateState((prev) => selectPartnerInterviewTopic(prev, topicId)),
      onSelectPortraitVariant: (
        variant: Parameters<typeof setPartnerPortraitVariant>[1],
      ) => updateState((prev) => setPartnerPortraitVariant(prev, variant)),
      onCompareV1AndV2: () =>
        updateState((prev) =>
          setCompareVersion(
            pack,
            selectEvidenceVersion(pack, prev, 'E04-B', 'v2'),
            'E04-B',
            'v1',
          ),
        ),
      onCompareV2AndV3: () =>
        updateState((prev) =>
          setCompareVersion(
            pack,
            selectEvidenceVersion(pack, prev, 'E04-B', 'v3'),
            'E04-B',
            'v2',
          ),
        ),
      onOpenDeathTimingReview: () => openLead('E02-A'),
      onOpenRobinProfile: () => {
        updateState((prev) => selectCharacter(prev, 'CHAR-ROBIN'));
        setSurface('characters');
      },
    },
    medicalResearch: {
      unlockedItemIds: state.progress.unlockedItemIds,
      hasE05Unlocked: state.progress.unlockedItemIds.includes('E05-A'),
      hasE06Unlocked: state.progress.unlockedItemIds.includes('E06-A'),
      hasE06CUnlocked: state.progress.unlockedItemIds.includes('E06-C'),
      hasE02BV2Unlocked: isVersionUnlocked(pack, state.progress, 'E02-B', 'v2'),
      hasT05DeathReviewOpen:
        hasT05 && isVersionUnlocked(pack, state.progress, 'E02-A', 'v2'),
      hasAlexAlternatePortrait: isAlexAlternatePortraitUnlocked(state.progress),
      deathTimingReviewRequested: state.deathTimingReviewRequested,
      onRequestDeathTimingReview: () =>
        updateState((prev) => requestDeathTimingReview(pack, prev)),
      onCompareE02Versions: (
        itemId: 'E02-A' | 'E02-B',
        primaryVersionId: 'v2',
        referenceVersionId: 'v1',
      ) =>
        updateState((prev) =>
          setCompareVersion(
            pack,
            selectEvidenceItem(pack, prev, itemId, primaryVersionId),
            itemId,
            referenceVersionId,
          ),
        ),
    },
    lawyerMotive: {
      visibleNodes: visibleLawyerInterviewNodes,
      activeTopicId: state.lawyerInterview.activeTopicId,
      askedTopicIds: state.lawyerInterview.askedTopicIds,
      hasT06Disclosure: hasT06,
      unlockedItemIds: state.progress.unlockedItemIds,
      onSelectTopic: (topicId: Parameters<typeof selectLawyerInterviewTopic>[1]) =>
        updateState((prev) => selectLawyerInterviewTopic(prev, topicId)),
      onCompareV1AndV2: () =>
        updateState((prev) =>
          setCompareVersion(
            pack,
            selectEvidenceVersion(pack, prev, 'E07-B', 'v2'),
            'E07-B',
            'v1',
          ),
        ),
      onOpenElliotProfile: () => {
        updateState((prev) => selectCharacter(prev, 'CHAR-ELLIOT'));
        setSurface('characters');
      },
      onOpenDanielProfile: () => {
        updateState((prev) => selectCharacter(prev, 'CHAR-DANIEL'));
        setSurface('characters');
      },
    },
    ceoInvestigation: {
      visibleNodes: visibleCeoInterviewNodes,
      activeTopicId: state.ceoInterview.activeTopicId,
      askedTopicIds: state.ceoInterview.askedTopicIds,
      hasT07Confession: hasT07,
      hasT09Resolved: hasT09,
      hasT10Resolved: hasT10,
      unlockedItemIds: state.progress.unlockedItemIds,
      onSelectTopic: (topicId: Parameters<typeof selectCeoInterviewTopic>[1]) =>
        updateState((prev) => selectCeoInterviewTopic(prev, topicId)),
      onCompareV1AndV2: () =>
        updateState((prev) =>
          setCompareVersion(
            pack,
            selectEvidenceVersion(pack, prev, 'E10-C', 'v2'),
            'E10-C',
            'v1',
          ),
        ),
      onOpenDanielProfile: () => {
        updateState((prev) => selectCharacter(prev, 'CHAR-DANIEL'));
        setSurface('characters');
      },
    },
    attachments: activeAttachments,
    pinnedItems: state.pinnedItems,
    readVersionKeys: state.readVersionKeys,
    pinNotice: state.pinNotice,
    savedScrollTop: activeDetail
      ? (state.readerScrollByItem[activeDetail.item.id] ?? 0)
      : 0,
    onBackToList: () => setSurface(surface === 'archive' ? 'archive' : 'desk'),
    onSelectItem: (itemId: EvidenceItemId, versionId?: string) =>
      openLead(itemId, versionId),
    onOpenVictimProfile: () => {
      updateState((prev) => selectCharacter(prev, 'CHAR-ALEX'));
      setSurface('characters');
    },
    onSelectVersion: (itemId: EvidenceItemId, versionId: string) => {
      setPinBlockedNotice(null);
      updateState((prev) => selectEvidenceVersion(pack, prev, itemId, versionId));
    },
    onSetCompareVersion: (itemId: EvidenceItemId, compareId: string | null) =>
      updateState((prev) => setCompareVersion(pack, prev, itemId, compareId)),
    onTogglePin: tryTogglePinWithExtractionGate,
    onReplacePin: (itemId: EvidenceItemId, versionId: string) => {
      const hasExtracted = hasExtractedClueForVersion(
        extractedByVersion,
        itemId,
        versionId,
      );
      const isReusable = archivedCitationKeys.has(versionKey(itemId, versionId));
      if (!hasExtracted && !isReusable) {
        setPinBlockedNotice(
          isZh
            ? '请先在下方提取此版本的至少 1 处观察线索，再替换检验台引用。'
            : 'Extract at least 1 clue from this version before replacing the docked citation.',
        );
        return;
      }
      setPinBlockedNotice(null);
      updateState((prev) => replacePinnedVersion(pack, prev, itemId, versionId).state);
    },
    onLocatePinned: (citation: { itemId: string; versionId: string }) => {
      updateState((prev) => locatePinnedEvidence(pack, prev, citation));
      setSurface('focus');
      setDeduceOpen(false);
    },
    onSaveScroll: (itemId: EvidenceItemId, scrollTop: number) =>
      updateState((prev) => saveReaderScrollPosition(prev, itemId, scrollTop)),
    onActiveCctvFrameChange: handleActiveCctvFrameChange,
    compactReading: true,
  };

  const renderExtractor = () => {
    if (!activeDetail || !activeVersion) return null;
    const isPinned = state.pinnedItems.some(
      (p) => p.itemId === activeDetail.item.id && p.versionId === activeVersion.versionId,
    );
    const isHistoricalReusable = archivedCitationKeys.has(
      versionKey(activeDetail.item.id, activeVersion.versionId),
    );
    const activeCctvFrame =
      activeDetail.item.id === 'E03-A' || activeDetail.item.id === 'E03-B'
        ? (activeCctvFrameByItem[activeDetail.item.id] ?? null)
        : null;
    return (
      <ClueExtractorPanel
        key={`${activeDetail.item.id}:${activeVersion.versionId}`}
        item={activeDetail.item}
        version={activeVersion}
        extractedClues={activeExtractedClues}
        isPinned={isPinned}
        canDock={isPinned || pinnedCount < 2}
        isHistoricalReusable={isHistoricalReusable}
        pinBlockedNotice={pinBlockedNotice}
        activeCctvFrame={activeCctvFrame}
        onExtractClue={(clue) => {
          setPinBlockedNotice(null);
          setClueRelevanceError(null);
          updateUx((prev) => ({
            ...prev,
            extractedByVersion: addExtractedClue(prev.extractedByVersion, clue),
          }));
        }}
        onRemoveClue={(clueId) => {
          updateUx((prev) => ({
            ...prev,
            extractedByVersion: removeExtractedClue(
              prev.extractedByVersion,
              activeDetail.item.id,
              activeVersion.versionId,
              clueId,
            ),
          }));
        }}
        onDockVersion={() =>
          tryTogglePinWithExtractionGate(activeDetail.item.id, activeVersion.versionId)
        }
      />
    );
  };

  const renderDeduceFeedback = () => {
    if (clueRelevanceError) {
      return (
        <div
          className="inv-deduce-feedback"
          role="status"
          data-testid="inv-clue-relevance-error"
        >
          <h4>{isZh ? '已提取线索不足以支撑判断' : 'Extracted Clues Insufficient'}</h4>
          <p>{clueRelevanceError}</p>
          <p className="inv-extractor-ready">
            {isZh
              ? '当前证据组合与判断已保留在检验台，请补充直接相关的观察细节后重试。'
              : 'Your evidence pair and claim remain in the dock. Add the directly relevant detail and retry.'}
          </p>
        </div>
      );
    }
    const fb = state.deductionFeedback;
    if (!fb) return null;
    if (fb.status === 'matched') {
      const nextBrief = buildStageMissionBrief(state.progress, state.readItemIds);
      const unlockedItems = fb.unlockedDelta.evidenceItemIds;
      const unlockedVersions = fb.unlockedDelta.evidenceVersions;
      return (
        <div
          className="inv-deduce-feedback is-matched inv-discovery-beat"
          role="status"
          data-testid="inv-deduction-feedback"
        >
          <div data-testid="inv-discovery-beat">
            <p className="inv-tut-done-tag">
              {fb.epistemicStatus === 'investigation_hypothesis'
                ? messages.deductionFeedbackHypothesisTitle
                : messages.deductionFeedbackMatchedTitle}
            </p>
            <h4>{pick(fb.resultConclusion)}</h4>
          </div>

          {unlockedItems.length > 0 || unlockedVersions.length > 0 ? (
            <div className="inv-discovery-unlocked">
              <span className="inv-section-label">
                {isZh ? '已解锁新内容' : 'NEWLY UNLOCKED'}
              </span>
              <div className="inv-deduce-slot-actions">
                {unlockedItems.map((newId) => (
                  <button
                    key={newId}
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      setDeduceOpen(false);
                      openLead(newId);
                    }}
                  >
                    {isZh ? `查看 ${newId} →` : `Open ${newId} →`}
                  </button>
                ))}
                {unlockedVersions.map((uv) => (
                  <button
                    key={`${uv.itemId}@${uv.versionId}`}
                    type="button"
                    className="btn-outline"
                    onClick={() => {
                      setDeduceOpen(false);
                      openLead(uv.itemId, uv.versionId);
                    }}
                  >
                    {isZh
                      ? `查看 ${uv.itemId} ${uv.versionId} →`
                      : `Open ${uv.itemId} ${uv.versionId} →`}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="inv-discovery-next">
            <span className="inv-section-label">
              {isZh ? '下一步方向' : 'NEXT QUESTION'}
            </span>
            <p>{pick(nextBrief.question)}</p>
          </div>

          <p className="inv-extractor-ready">
            {isZh
              ? '本组推理及引用版本已自动归档，当前检验台已清空。'
              : 'Archived automatically. Dock cleared.'}
          </p>

          <div className="inv-deduce-slot-actions">
            <button
              type="button"
              className="btn-cta"
              data-testid="inv-discovery-next-btn"
              onClick={() => {
                setDeduceOpen(false);
                setSurface('desk');
                window.scrollTo?.({ top: 0 });
              }}
            >
              {isZh ? '前往下一步 →' : 'Continue →'}
            </button>
          </div>
        </div>
      );
    }
    return (
      <div
        className="inv-deduce-feedback"
        role="status"
        data-testid="inv-deduction-feedback"
      >
        <h4>
          {fb.status === 'already_resolved'
            ? messages.deductionFeedbackAlreadyResolvedTitle
            : fb.status === 'proposition_mismatch'
              ? messages.deductionFeedbackPropositionMismatchTitle
              : fb.status === 'version_mismatch' ||
                  fb.status === 'required_version_locked'
                ? messages.deductionFeedbackVersionMismatchTitle
                : fb.status === 'prerequisite_missing'
                  ? messages.deductionFeedbackPrerequisiteTitle
                  : messages.deductionFeedbackInsufficientTitle}
        </h4>
        <p>
          {fb.status === 'already_resolved'
            ? messages.deductionFeedbackAlreadyResolvedBody
            : fb.status === 'proposition_mismatch'
              ? messages.deductionFeedbackPropositionMismatchBody
              : fb.status === 'version_mismatch' ||
                  fb.status === 'required_version_locked'
                ? messages.deductionFeedbackVersionMismatchBody
                : fb.status === 'prerequisite_missing'
                  ? messages.deductionFeedbackPrerequisiteBody
                  : messages.deductionFeedbackInsufficientBody}
        </p>
        <p className="inv-extractor-ready">
          {isZh
            ? '当前证据组合已保留在检验台，可调整单项或更换判断后重试。'
            : 'Your current evidence pair remains in the dock so you can adjust and retry.'}
        </p>
      </div>
    );
  };

  // Default-ON interactive hands-on practice case for first-time players
  // (can be skipped immediately or replayed anytime from the More menu).
  if (!ux.tutorialCompleted && state.progress.resolvedTriggerIds.length === 0) {
    return (
      <InteractiveTutorial
        onComplete={() => {
          updateUx((prev) => ({ ...prev, tutorialCompleted: true }));
          setSurface('desk');
        }}
        onSkip={() => {
          updateUx((prev) => ({ ...prev, tutorialCompleted: true }));
          setSurface('desk');
        }}
      />
    );
  }

  return (
    <section
      className="inv-shell"
      aria-label={isZh ? '案件调查工作台' : 'Investigation Workbench'}
    >
      {/* 1. Minimal Calm Top Navigation */}
      <header className="inv-topbar">
        <div className="inv-topbar-left">
          {currentStage ? (
            <span className="inv-stage-tag">{pick(currentStage.title)}</span>
          ) : null}
          <span className="inv-case-label">
            {isZh
              ? `已归档 ${archivedDeductions.length} 项推理`
              : `${archivedDeductions.length} Archived`}
          </span>
        </div>

        <nav
          className="inv-nav"
          aria-label={isZh ? '调查主导航' : 'Primary investigation navigation'}
        >
          <button
            type="button"
            className={`inv-nav-btn${surface === 'desk' || surface === 'focus' ? ' active' : ''}`}
            data-testid="inv-nav-desk"
            onClick={() => {
              setSurface('desk');
              setMoreOpen(false);
            }}
          >
            {isZh ? '当前调查' : 'Active Case'}
          </button>
          <button
            type="button"
            className={`inv-nav-btn${surface === 'archive' ? ' active' : ''}`}
            data-testid="inv-nav-archive"
            onClick={() => {
              setSurface('archive');
              setMoreOpen(false);
            }}
          >
            {isZh ? `档案库 (${visibleItemCount})` : `Library (${visibleItemCount})`}
          </button>
          <button
            type="button"
            className={`inv-nav-btn${surface === 'characters' ? ' active' : ''}`}
            data-testid="inv-nav-characters"
            onClick={() => {
              setSurface('characters');
              setMoreOpen(false);
            }}
          >
            {isZh ? '人物' : 'People'}
          </button>
          <button
            type="button"
            className={`inv-nav-btn${state.guidance.hints.panelOpen ? ' active' : ''}`}
            data-testid="inv-nav-hints"
            onClick={() =>
              updateState((prev) =>
                setWorkbenchHintsPanelOpen(prev, !prev.guidance.hints.panelOpen),
              )
            }
          >
            {isZh ? '提示' : 'Hints'}
          </button>
          <div className="inv-more-wrap">
            <button
              type="button"
              className={`inv-nav-btn${surface === 'timeline' || surface === 'notes' || surface === 'report' ? ' active' : ''}`}
              aria-expanded={moreOpen}
              data-testid="inv-nav-more"
              onClick={() => setMoreOpen((v) => !v)}
            >
              {isZh ? '更多 ▾' : 'More ▾'}
            </button>
            {moreOpen ? (
              <div className="inv-more-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className={`inv-more-item${surface === 'timeline' ? ' active' : ''}`}
                  onClick={() => {
                    setSurface('timeline');
                    setMoreOpen(false);
                  }}
                >
                  {isZh ? '时间线' : 'Timeline'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={`inv-more-item${surface === 'notes' ? ' active' : ''}`}
                  onClick={() => {
                    setSurface('notes');
                    setMoreOpen(false);
                  }}
                >
                  {isZh ? '推理笔记' : 'Notes'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={`inv-more-item${surface === 'report' ? ' active' : ''}`}
                  data-testid="inv-nav-report"
                  onClick={() => {
                    setSurface('report');
                    setMoreOpen(false);
                  }}
                >
                  {isZh ? '结案报告' : 'Closing Report'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="inv-more-item"
                  data-testid="inv-replay-tutorial-btn"
                  onClick={() => {
                    setMoreOpen(false);
                    updateUx((prev) => ({ ...prev, tutorialCompleted: false }));
                  }}
                >
                  {isZh ? '重玩操作练习' : 'Replay Practice'}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="inv-more-item"
                  onClick={() => {
                    setMoreOpen(false);
                    updateState((prev) => replayOpening(prev));
                  }}
                >
                  {messages.openingReplayAction}
                </button>
              </div>
            ) : null}
          </div>
        </nav>
      </header>

      {/* 2. Single-Line Status Cue (only shown when actively inspecting or docking, keeping Desk calm & low-text) */}
      {surface !== 'desk' || pinnedCount > 0 || recentStageAdvanced ? (
        <div
          className={`inv-live-cue${liveCue.isTransition ? ' is-transition' : ''}`}
          role="status"
          aria-live="polite"
          data-testid="inv-live-cue"
        >
          <div className="inv-live-cue-text">
            <span className="inv-live-cue-prefix">{pick(liveCue.prefix)}</span>
            <span>{pick(liveCue.text)}</span>
          </div>
          {liveCue.ctaLabel ? (
            <button
              type="button"
              className="btn-text is-bright"
              onClick={() => setDeduceOpen(true)}
            >
              {pick(liveCue.ctaLabel)}
            </button>
          ) : null}
        </div>
      ) : null}

      {/* 3. Main Active Surface */}
      {surface === 'desk' ? (
        <div className="inv-desk">
          <div className="inv-mission-hero">
            <p className="inv-mission-kicker">{isZh ? '当前目标' : 'CURRENT GOAL'}</p>
            <h1 className="inv-mission-question">{pick(missionBrief.question)}</h1>
            <p className="inv-mission-context">{pick(missionBrief.context)}</p>
          </div>

          <section
            className="inv-leads-section"
            aria-label={isZh ? '可选行动' : 'Actions'}
          >
            <div className="inv-leads-head">
              <h2 className="inv-section-label">{isZh ? '可选行动' : 'ACTIONS'}</h2>
              <button
                type="button"
                className="btn-text"
                onClick={() => setSurface('archive')}
              >
                {isZh
                  ? `全部档案 (${visibleItemCount}) →`
                  : `Library (${visibleItemCount}) →`}
              </button>
            </div>

            <div className="inv-leads-grid">
              {missionBrief.leads.map((lead) => {
                const media = getRecordMedia(lead.itemId);
                return (
                  <button
                    key={lead.id}
                    type="button"
                    className="inv-lead-tile"
                    data-testid={`inv-lead-${lead.itemId}`}
                    onClick={() => openLead(lead.itemId)}
                  >
                    <div className="inv-lead-media-wrap">
                      <img
                        src={media.src}
                        alt=""
                        className="inv-lead-media"
                        loading="eager"
                      />
                    </div>
                    <div className="inv-lead-body">
                      <div className="inv-lead-meta-row">
                        <span>{lead.indexLabel}</span>
                        <span
                          className={`inv-lead-status${lead.isDone ? ' is-done' : ''}`}
                        >
                          {lead.isDone
                            ? isZh
                              ? '已查阅'
                              : 'Reviewed'
                            : isZh
                              ? '待查阅'
                              : 'Open'}
                        </span>
                      </div>
                      <h3 className="inv-lead-title">{pick(lead.title)}</h3>
                      <p className="inv-lead-desc">{pick(lead.desc)}</p>
                      <span className="inv-lead-cta">{pick(lead.ctaLabel)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {archivedDeductions.length > 0 ? (
            <section
              className="inv-archive-findings"
              aria-label={isZh ? '已归档推理' : 'Archived Findings'}
              data-testid="inv-archived-findings"
            >
              <h2 className="inv-section-label">
                {isZh
                  ? `已归档推理 (${archivedDeductions.length})`
                  : `ARCHIVED FINDINGS (${archivedDeductions.length})`}
              </h2>
              <ul className="inv-findings-list">
                {archivedDeductions.map((entry) => (
                  <li key={entry.id} className="inv-finding-row">
                    <div className="inv-finding-meta">
                      <span>{entry.triggerId}</span>
                      <span>
                        {entry.citations
                          .map((c) => `${c.itemId}@${c.versionId}`)
                          .join(' + ')}
                      </span>
                    </div>
                    <p className="inv-finding-conclusion">{pick(entry.conclusion)}</p>
                    <div className="inv-finding-cits">
                      {entry.citations.map((cit) => (
                        <button
                          key={`${entry.id}-${cit.itemId}-${cit.versionId}`}
                          type="button"
                          className="btn-text is-bright"
                          onClick={() => openLead(cit.itemId, cit.versionId)}
                        >
                          {isZh
                            ? `回查 ${cit.itemId} ${cit.versionId}`
                            : `Revisit ${cit.itemId} ${cit.versionId}`}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="inv-desk-footer">
            <span>
              {isZh
                ? `已确立发现 ${epistemicBoard.allEntries.length} 项`
                : `${epistemicBoard.allEntries.length} Findings`}
            </span>
            <div className="inv-desk-footer-links">
              <button
                type="button"
                className="btn-text"
                onClick={() => setSurface('timeline')}
              >
                {isZh ? '已解锁时间线' : 'Timeline'}
              </button>
              <button
                type="button"
                className="btn-text"
                onClick={() => setSurface('notes')}
              >
                {isZh ? '推理笔记' : 'Notes'}
              </button>
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => setSurface('report')}
              >
                {isZh ? '提交结案报告 →' : 'Closing Report →'}
              </button>
            </div>
          </div>
        </div>
      ) : surface === 'focus' ? (
        <div className="inv-focus-stage">
          <div className="inv-stage-nav">
            <button
              type="button"
              className="btn-text is-bright"
              onClick={() => setSurface('desk')}
            >
              ← {isZh ? '返回调查台' : 'Back to Desk'}
            </button>
            <div className="inv-stage-siblings">
              {activeDetail?.item.id.startsWith('E03') ? (
                <>
                  <button
                    type="button"
                    className={`inv-sibling-link${activeDetail.item.id === 'E03-A' ? ' active' : ''}`}
                    onClick={() => openLead('E03-A')}
                  >
                    E03-A
                  </button>
                  <button
                    type="button"
                    className={`inv-sibling-link${activeDetail.item.id === 'E03-B' ? ' active' : ''}`}
                    onClick={() => openLead('E03-B')}
                  >
                    E03-B
                  </button>
                  <button
                    type="button"
                    className={`inv-sibling-link${activeDetail.item.id === 'E03-C' ? ' active' : ''}`}
                    onClick={() => openLead('E03-C')}
                  >
                    E03-C
                  </button>
                </>
              ) : null}
              <button
                type="button"
                className="btn-text"
                onClick={() => setSurface('archive')}
              >
                {isZh ? '档案库' : 'Library'}
              </button>
            </div>
          </div>
          <div className="inv-reader-wrap">
            {pinBlockedNotice ? (
              <div
                className="inv-deduce-feedback"
                role="status"
                data-testid="inv-pin-blocked-notice"
              >
                <p>{pinBlockedNotice}</p>
              </div>
            ) : null}
            <EvidenceReader {...readerProps} />
          </div>
          {renderExtractor()}
        </div>
      ) : surface === 'archive' ? (
        <div className="inv-archive-grid">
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
            onSelectPackage={(pkgId) =>
              updateState((prev) => setPackageFilter(prev, pkgId))
            }
            onSelectCategory={(cat) =>
              updateState((prev) => setCategoryFilter(prev, cat))
            }
            onResetFilters={() => updateState((prev) => resetArchiveFilters(prev))}
            onSelectItem={(itemId) => {
              setPinBlockedNotice(null);
              updateState((prev) => selectEvidenceItem(pack, prev, itemId));
            }}
          />
          <div className="inv-archive-main">
            {pinBlockedNotice ? (
              <div
                className="inv-deduce-feedback"
                role="status"
                data-testid="inv-pin-blocked-notice"
              >
                <p>{pinBlockedNotice}</p>
              </div>
            ) : null}
            <EvidenceReader {...readerProps} />
            {renderExtractor()}
          </div>
        </div>
      ) : surface === 'characters' ? (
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
            setSurface('focus');
          }}
          onOpenInterviewByChar={(charId) => {
            const target = getCharacterInterviewItemId(state.progress, charId);
            if (target) openLead(target);
          }}
          onOpenNoteById={(noteId) => {
            updateState((prev) => selectNote(prev, noteId));
            setSurface('notes');
          }}
          onCreateNoteForCharacter={(charId) => {
            setNoteComposer(
              createComposerFromPreset({
                kind: 'relationship_hypothesis',
                characterIds: [charId],
                relationshipFromId: charId,
              }),
            );
            setSurface('notes');
          }}
          onOpenPartnerInterview={() => openLead('E04-B')}
          onOpenLawyerInterview={
            state.progress.unlockedItemIds.includes('E07-B')
              ? () => openLead('E07-B')
              : undefined
          }
          onOpenCeoInterview={
            state.progress.unlockedItemIds.includes('E10-C')
              ? () => openLead('E10-C')
              : undefined
          }
          onBackToReader={() => setSurface('desk')}
        />
      ) : surface === 'timeline' ? (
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
          onClearCompare={() => updateState((prev) => clearTimelineCompareEvents(prev))}
          onOpenEvidenceVersion={(cit) => {
            updateState((prev) => locatePinnedEvidence(pack, prev, cit));
            setSurface('focus');
          }}
          onRecordNoteForEvent={(eventId) => {
            setNoteComposer(
              createComposerFromPreset({
                kind: 'observation',
                timelineEventIds: [eventId],
              }),
            );
            setSurface('notes');
          }}
          onBackToEvidence={() => setSurface('desk')}
          onOpenReport={() => setSurface('report')}
        />
      ) : surface === 'notes' ? (
        <NotesPanel
          pack={pack}
          progress={state.progress}
          notesState={state.notes}
          epistemicBoard={epistemicBoard}
          composer={noteComposer}
          onUpdateComposer={setNoteComposer}
          onRequestNewComposer={() => {
            setNoteComposer({ ...createEmptyNoteComposerState(), open: true });
            updateState((prev) => startEditingNote(prev, null));
          }}
          onRequestEditComposer={(note) => {
            setNoteComposer(createComposerFromNote(note));
            updateState((prev) => startEditingNote(prev, note.id));
          }}
          onRequestCloseComposer={() => {
            setNoteComposer(createEmptyNoteComposerState());
            updateState((prev) => startEditingNote(prev, null));
          }}
          onConfirmDiscard={() => {
            setNoteComposer(createEmptyNoteComposerState());
            updateState((prev) => startEditingNote(prev, null));
          }}
          onKeepEditing={() =>
            setNoteComposer((prev) => ({ ...prev, pendingDiscardAction: null }))
          }
          onSaveNote={(editingNoteId, input) => {
            updateState((prev) =>
              editingNoteId
                ? updateDeductionNote(pack, prev, editingNoteId, input)
                : addDeductionNote(pack, prev, input),
            );
            setNoteComposer(createEmptyNoteComposerState());
          }}
          onDeleteNote={(noteId) =>
            updateState((prev) => deleteDeductionNote(prev, noteId))
          }
          onUpdateFilters={(patch) => updateState((prev) => setNotesFilters(prev, patch))}
          onResetFilters={() => updateState((prev) => resetNotesFilters(prev))}
          onOpenEvidenceVersion={(cit) => {
            updateState((prev) => locatePinnedEvidence(pack, prev, cit));
            setSurface('focus');
          }}
          onOpenTimelineEvent={(eventId) => {
            updateState((prev) => selectTimelineEvent(prev, eventId));
            setSurface('timeline');
          }}
          onOpenRelationshipGraph={(charIds) => {
            if (charIds[0]) {
              updateState((prev) =>
                setCharacterSubView(selectCharacter(prev, charIds[0]!), 'graph'),
              );
            }
            setSurface('characters');
          }}
          onBackToEvidence={() => setSurface('desk')}
          onOpenCharacters={() => setSurface('characters')}
          onOpenReport={() => setSurface('report')}
        />
      ) : (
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
          onLocateCitation={(cit) => {
            updateState((prev) => locatePinnedEvidence(pack, prev, cit));
            setSurface('focus');
          }}
          onSubmitReport={() => updateState((prev) => submitClosingReport(pack, prev))}
          onReturnToInvestigation={() => setSurface('desk')}
          onRestartCase={handleRestartCase}
        />
      )}

      {/* 4. Slim Bottom Evidence Dock */}
      <div className="inv-dock" role="region" aria-label={messages.comparisonHeading}>
        <div className="inv-dock-inner">
          <div className="inv-dock-slots">
            <span className="inv-dock-label">
              {isZh ? `检验台 ${pinnedCount}/2` : `Dock ${pinnedCount}/2`}
            </span>
            {[0, 1].map((idx) => {
              const entry = resolvedPins[idx];
              return (
                <div key={idx} className={`inv-dock-slot${entry ? ' is-filled' : ''}`}>
                  <span className="inv-dock-slot-text">
                    {entry
                      ? `${entry.item.code} ${entry.pin.versionId} · ${pick(entry.item.title)}`
                      : isZh
                        ? `槽位 0${idx + 1} · 空`
                        : `Slot 0${idx + 1} · Empty`}
                  </span>
                  {entry ? (
                    <button
                      type="button"
                      className="inv-dock-remove"
                      aria-label={`${messages.comparisonRemoveAction} ${entry.item.code}`}
                      onClick={() =>
                        updateState((prev) =>
                          removePinnedEvidence(
                            prev,
                            entry.pin.itemId,
                            entry.pin.versionId,
                          ),
                        )
                      }
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>

          <div className="inv-dock-actions">
            {pinnedCount > 0 ? (
              <button
                type="button"
                className="btn-text"
                onClick={() => updateState((prev) => clearPinnedEvidence(prev))}
              >
                {messages.comparisonClearAction}
              </button>
            ) : null}
            <button
              type="button"
              className={`inv-dock-submit-btn${pinnedCount === 2 ? ' is-ready' : ''}`}
              data-testid="inv-open-deduce-btn"
              onClick={() => {
                setClueRelevanceError(null);
                updateState((prev) => clearDeductionFeedback(prev));
                setDeduceOpen(true);
              }}
            >
              {isZh ? '发起比对 →' : 'Compare →'}
            </button>
          </div>
        </div>
      </div>

      {/* 5. Focused Deduction Panel Overlay */}
      {deduceOpen ? (
        <div
          className="inv-overlay-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={messages.comparisonHeading}
        >
          <div className="inv-deduce-panel">
            <div className="inv-deduce-head">
              <h2 className="inv-deduce-title">
                {state.deductionFeedback?.status === 'matched'
                  ? isZh
                    ? '推理成立 · 新发现'
                    : 'Discovery Unlocked'
                  : messages.comparisonHeading}
              </h2>
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => setDeduceOpen(false)}
              >
                {isZh ? '关闭' : 'Close'}
              </button>
            </div>

            {state.deductionFeedback?.status !== 'matched' ? (
              <>
                <div className="inv-deduce-pair">
                  {[0, 1].map((idx) => {
                    const entry = resolvedPins[idx];
                    const slotClues = entry
                      ? getExtractedCluesForVersion(
                          extractedByVersion,
                          entry.pin.itemId,
                          entry.pin.versionId,
                        )
                      : [];
                    return (
                      <div
                        key={idx}
                        className={`inv-deduce-slot${entry ? ' is-filled' : ''}`}
                      >
                        <span className="inv-deduce-slot-code">
                          {entry
                            ? `${entry.item.code} · ${entry.pin.versionId}`
                            : `0${idx + 1} · ${isZh ? '空槽位' : 'Empty'}`}
                        </span>
                        <p className="inv-deduce-slot-title">
                          {entry ? pick(entry.item.title) : messages.comparisonSlotEmpty}
                        </p>
                        {entry && slotClues.length > 0 ? (
                          <p className="inv-deduce-slot-clues">
                            {isZh ? '已提取：' : 'Clues: '}
                            {slotClues.map((c) => pick(c.label)).join('、')}
                          </p>
                        ) : null}
                        {entry ? (
                          <div className="inv-deduce-slot-actions">
                            <button
                              type="button"
                              className="btn-text is-bright"
                              onClick={() => {
                                updateState((prev) =>
                                  locatePinnedEvidence(pack, prev, {
                                    itemId: entry.pin.itemId,
                                    versionId: entry.pin.versionId,
                                  }),
                                );
                                setDeduceOpen(false);
                                setSurface('focus');
                              }}
                            >
                              {messages.comparisonLocateAction}
                            </button>
                            <button
                              type="button"
                              className="btn-text"
                              onClick={() =>
                                updateState((prev) =>
                                  removePinnedEvidence(
                                    prev,
                                    entry.pin.itemId,
                                    entry.pin.versionId,
                                  ),
                                )
                              }
                            >
                              {messages.comparisonRemoveAction}
                            </button>
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                <fieldset className="proposition-fieldset">
                  <legend className="proposition-legend">
                    {messages.deductionPropositionHeading}
                  </legend>
                  <div
                    className="proposition-list"
                    role="radiogroup"
                    aria-label={messages.deductionPropositionHeading}
                  >
                    {DEDUCTION_PROPOSITIONS.map((option) => {
                      const active = state.selectedPropositionId === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          className={`proposition-option${active ? ' active' : ''}`}
                          data-testid={`inv-prop-${option.id}`}
                          onClick={() => {
                            setClueRelevanceError(null);
                            updateState((prev) =>
                              setDeductionProposition(prev, option.id),
                            );
                          }}
                        >
                          <span className="proposition-option-label">
                            {pick(option.label)}
                          </span>
                          <span className="proposition-option-desc">
                            {pick(option.shortDesc)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              </>
            ) : null}

            {renderDeduceFeedback()}

            {state.deductionFeedback?.status !== 'matched' ? (
              <div className="inv-deduce-footer">
                <button
                  type="button"
                  className="btn-text"
                  onClick={() => updateState((prev) => clearPinnedEvidence(prev))}
                  disabled={pinnedCount === 0}
                >
                  {messages.comparisonClearAction}
                </button>
                <button
                  type="button"
                  className="btn-cta"
                  disabled={!canSubmit}
                  data-testid="inv-submit-deduction-btn"
                  onClick={handleSubmitDeduction}
                >
                  {messages.comparisonSubmitAction}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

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
  );
}
