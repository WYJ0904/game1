/**
 * Shared pure-engine entry point bundled into dist-douyin/detail/assets/engine.js.
 * Reuses 100% of the formal Case 001 data pack, deduction engine, workbench state
 * machine, timeline/relationship/notes/closing-report/guidance modules, and i18n
 * dictionaries. Zero React, zero DOM, zero localStorage, zero external network.
 */
export {
  CASE_001_CEO_INTERVIEW_NODES,
  CASE_001_CONTENT_PACK,
  CASE_001_LAWYER_INTERVIEW_NODES,
  CASE_001_PARTNER_INTERVIEW_NODES,
  versionKey,
} from '@/content';
export {
  DEDUCTION_PROPOSITIONS,
  deriveEpistemicBoard,
  evaluateEndgameFactChain,
} from '@/modules/deduction';
export { TUTORIAL_STEPS, getEligibleHintTargets } from '@/modules/guidance';
export { enUS } from '@/modules/i18n/messages/en-US';
export { zhCN } from '@/modules/i18n/messages/zh-CN';
export {
  MAX_PINNED_EVIDENCE,
  applyCaseProgressUpdate,
  clearDeductionFeedback,
  clearPinnedEvidence,
  clearTimelineCompareEvents,
  completeWorkbenchTutorial,
  createInitialWorkbenchState,
  dismissOpening,
  goToWorkbenchTutorialStep,
  locatePinnedEvidence,
  removePinnedEvidence,
  replayWorkbenchTutorial,
  replacePinnedVersion,
  requestDeathTimingReview,
  requestNextWorkbenchHintTier,
  resetArchiveFilters,
  restartWorkbenchCase,
  selectCeoInterviewTopic,
  selectCharacter,
  selectEvidenceItem,
  selectEvidenceVersion,
  selectLawyerInterviewTopic,
  selectPartnerInterviewTopic,
  selectRelationship,
  selectTimelineEvent,
  selectWorkbenchHintTarget,
  setCategoryFilter,
  setCharacterSubView,
  setCompareVersion,
  setDeductionProposition,
  setOpeningBeat,
  setPackageFilter,
  setPartnerPortraitVariant,
  setTimelineFilters,
  setViewMode,
  setWorkbenchHintsEnabled,
  setWorkbenchHintsPanelOpen,
  skipWorkbenchTutorial,
  submitWorkbenchDeduction,
  togglePinEvidence,
  toggleTimelineCompareEvent,
  toggleTimelineHistoryEvent,
} from '@/modules/workbench/state';
export {
  filterVisibleEvidencePackages,
  getCurrentStage,
  getVisibleCategories,
  getVisibleCeoInterviewNodes,
  getVisibleCharacterRelationships,
  getVisibleCharacters,
  getVisibleEvidenceItemDetail,
  getVisibleEvidenceItems,
  getVisibleEvidencePackages,
  getVisibleLawyerInterviewNodes,
  getVisiblePartnerInterviewNodes,
  getVisibleStages,
  isAlexAlternatePortraitUnlocked,
  isRobinAlternatePortraitUnlocked,
  sanitizePlayerText,
} from '@/modules/workbench/selectors';
export {
  addDeductionNote,
  deleteDeductionNote,
  filterDeductionNotes,
  resetNotesFilters,
  selectNote,
  setNotesFilters,
} from '@/modules/workbench/notes';
export {
  addReportCitation,
  checkReportDraftStructure,
  clearClosingReportInsufficientNotice,
  clearReportCitations,
  openClosingReport,
  removeReportCitation,
  returnToPreSubmissionSnapshot,
  setReportDeathNature,
  setReportPersonField,
  setReportStep,
  submitClosingReport,
} from '@/modules/workbench/closingReport';
export {
  compareTimelineEvents,
  projectTimelineEvents,
} from '@/modules/workbench/timeline';
export {
  getCharacterInterviewItemId,
  projectRelationshipGraph,
} from '@/modules/workbench/relationships';
export {
  CCTV_NEUTRAL_CLUE_OPTIONS,
  addExtractedClue,
  archiveMatchedDeduction,
  buildStageMissionBrief,
  createCctvFrameMarkClue,
  createExtractedClueFromOption,
  deriveInvestigationCue,
  getExtractedCluesForVersion,
  getNeutralClueOptionsForVersion,
  hasExtractedClueForVersion,
  isCctvEvidenceItem,
  removeExtractedClue,
  validateExtractedCluesForTrigger,
} from '@/modules/investigation';
export {
  DOUYIN_CCTV_SPECS,
  DOUYIN_CHARACTER_MEDIA,
  DOUYIN_CORRIDOR_MEDIA,
  DOUYIN_DESK_MEDIA,
  DOUYIN_HERO_MEDIA,
  DOUYIN_STREET_MEDIA,
  getDouyinRecordMedia,
  isCctvItem,
} from './mediaMap';
export { DOUYIN_NOTE_KIND_LABELS, DOUYIN_PRESET_NOTE_TEMPLATES } from './notePresets';
export { createDetailController } from './detailView';
export { createGameController } from './game/controller';
