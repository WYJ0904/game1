export type Locale = 'zh-CN' | 'en-US';

export type LocalizedText = Readonly<Record<Locale, string>>;

export interface MessageDictionary {
  readonly brandTitle: string;
  readonly brandSubtitle: string;
  readonly skipToMain: string;
  readonly navHome: string;
  readonly navWorkbench: string;
  readonly localeToggleLabel: string;
  readonly localeSwitchTo: string;
  readonly authGuestLabel: string;
  readonly footerNotice: string;

  // Home page (public, spoiler-free)
  readonly homeKicker: string;
  readonly homeTitle: string;
  readonly homeStartAction: string;
  readonly homeGuestNote: string;
  readonly homePlatesHeading: string;
  readonly homeEnterArchive: string;
  readonly homeBoundaryHeading: string;
  readonly homeBoundaryGuest: string;
  readonly homeBoundaryI18n: string;
  readonly homeBoundaryFiction: string;
  readonly homeBoundaryVersioned: string;

  // Workbench header & view navigation
  readonly workbenchTitleFallback: string;
  readonly workbenchCurrentStageLabel: string;
  readonly workbenchObjectivesHeading: string;
  readonly workbenchGuestSessionNote: string;
  readonly workbenchViewEvidence: string;
  readonly workbenchViewCharacters: string;
  readonly tabRecords: string;
  readonly tabReader: string;
  readonly tabCharacters: string;
  readonly tabComparison: string;

  // Archive library rail
  readonly recordListHeading: string;
  readonly filterAllLabel: string;
  readonly filterPackageLabel: string;
  readonly filterCategoryLabel: string;
  readonly filterResetAction: string;
  readonly filterEmptyTitle: string;
  readonly filterEmptyBody: string;
  readonly lockedArchiveNotice: string;
  readonly recordReadTag: string;
  readonly recordUnreadTag: string;
  readonly recordPinnedTag: string;
  readonly recordVersionCountSuffix: string;
  readonly catDossier: string;
  readonly catForensic: string;
  readonly catCctv: string;
  readonly catStatement: string;
  readonly catReservation: string;
  readonly catTelemetry: string;
  readonly catResearch: string;
  readonly catCommunication: string;
  readonly catLegal: string;
  readonly catMaintenance: string;
  readonly catAudit: string;

  // Evidence reader
  readonly readerBackToList: string;
  readonly readerEmpty: string;
  readonly readerSourceLabel: string;
  readonly readerTimeLabel: string;
  readonly readerCodeLabel: string;
  readonly readerPackageLabel: string;
  readonly readerEpistemicLabel: string;
  readonly readerRequestGuideLabel: string;
  readonly readerVersionLabel: string;
  readonly readerCompareToggle: string;
  readonly readerCompareExit: string;
  readonly readerCompareWithLabel: string;
  readonly readerCompareCurrentLabel: string;
  readonly readerCompareChangeReasonLabel: string;
  readonly readerCompareSupersedesLabel: string;
  readonly readerFieldsHeading: string;
  readonly readerAuditHeading: string;
  readonly readerAuditColTime: string;
  readonly readerAuditColSource: string;
  readonly readerAuditColEvent: string;
  readonly readerAuditColStatus: string;
  readonly readerAuditScrollHint: string;
  readonly readerAttachmentsHeading: string;
  readonly readerAttachmentPendingNote: string;
  readonly readerAttachmentKindScene: string;
  readonly readerAttachmentKindCctv: string;
  readonly readerAttachmentKindAudio: string;
  readonly readerAttachmentKindDefault: string;
  readonly readerPinAction: string;
  readonly readerUnpinAction: string;
  readonly readerReplacePinAction: string;
  readonly readerLocatePinnedVersionAction: string;
  readonly readerPinFullHint: string;
  readonly readerPinLockedHint: string;
  readonly readerPinSameItemHint: string;

  // Epistemic statuses (Runway x Ferrari neutral wording)
  readonly epistemicObjectiveFact: string;
  readonly epistemicWitnessTestimony: string;
  readonly epistemicHypothesis: string;
  readonly epistemicFinalConclusion: string;

  // Comparison / deduction rail (Task 05 formal engine)
  readonly comparisonHeading: string;
  readonly comparisonSlotEmpty: string;
  readonly comparisonSlotLabel: string;
  readonly comparisonLocateAction: string;
  readonly comparisonRemoveAction: string;
  readonly comparisonClearAction: string;
  readonly comparisonSubmitAction: string;
  readonly comparisonPendingNotice: string;
  readonly comparisonReadyCountPrefix: string;
  readonly comparisonCitationVersionLabel: string;
  readonly comparisonGuestBoundaryNote: string;
  readonly comparisonEmptyHint: string;
  readonly deductionPropositionHeading: string;
  readonly deductionPropositionHint: string;
  readonly deductionReadyHint: string;
  readonly deductionFeedbackMatchedTitle: string;
  readonly deductionFeedbackHypothesisTitle: string;
  readonly deductionFeedbackAlreadyResolvedTitle: string;
  readonly deductionFeedbackAlreadyResolvedBody: string;
  readonly deductionFeedbackInsufficientTitle: string;
  readonly deductionFeedbackInsufficientBody: string;
  readonly deductionFeedbackPropositionMismatchTitle: string;
  readonly deductionFeedbackPropositionMismatchBody: string;
  readonly deductionFeedbackVersionMismatchTitle: string;
  readonly deductionFeedbackVersionMismatchBody: string;
  readonly deductionFeedbackPrerequisiteTitle: string;
  readonly deductionFeedbackPrerequisiteBody: string;
  readonly deductionFeedbackLockedTitle: string;
  readonly deductionFeedbackLockedBody: string;
  readonly deductionFeedbackNeedTwoTitle: string;
  readonly deductionFeedbackNeedTwoBody: string;
  readonly deductionFeedbackNeedPropositionTitle: string;
  readonly deductionFeedbackNeedPropositionBody: string;
  readonly deductionFeedbackInvalidTitle: string;
  readonly deductionFeedbackInvalidBody: string;
  readonly deductionUnlockedStagesLabel: string;
  readonly deductionUnlockedItemsLabel: string;
  readonly deductionUnlockedVersionsLabel: string;
  readonly deductionUnlockedFactsLabel: string;
  readonly deductionUnlockedRelationshipsLabel: string;
  readonly deductionRetryNote: string;
  readonly deductionBoardHeading: string;
  readonly deductionBoardFactsHeading: string;
  readonly deductionBoardTestimonyHeading: string;
  readonly deductionBoardHypothesesHeading: string;
  readonly deductionBoardConclusionsHeading: string;
  readonly deductionHypothesisPendingTag: string;
  readonly deductionHypothesisCorroboratedTag: string;
  readonly deductionOpenUnlockedItemAction: string;
  readonly deductionFollowUpHeading: string;

  // Character archive panel (strictly filtered via getVisibleCharacterState)
  readonly charactersHeading: string;
  readonly charactersBackToReader: string;
  readonly charactersAgeSuffix: string;
  readonly charactersPlayerTag: string;
  readonly charactersPortraitPlaceholderTitle: string;
  readonly charactersPortraitPlaceholderNote: string;
  readonly charactersIdentityLabel: string;
  readonly charactersBackgroundLabel: string;
  readonly charactersPublicNotesLabel: string;
  readonly charactersConfirmedNotesHeading: string;
  readonly charactersNoConfirmedNotes: string;
  readonly charactersRelationshipsHeading: string;
  readonly charactersNoRelationships: string;
  readonly charactersEmpty: string;

  // Fallbacks
  readonly notFoundTitle: string;
  readonly notFoundBody: string;
  readonly notFoundBack: string;
  readonly errorBoundaryTitle: string;
  readonly errorBoundaryBody: string;
  readonly errorBoundaryRetry: string;

  // Chapter 1 — Case Opening Sequence (non-spoiler, skippable & replayable)
  readonly openingAriaLabel: string;
  readonly openingReplayAction: string;
  readonly openingSkipAction: string;
  readonly openingPrevAction: string;
  readonly openingNextAction: string;
  readonly openingEnterSceneAction: string;
  readonly openingMoodPlateTag: string;
  readonly openingBeatCounterLabel: string;
  readonly openingBeat1Kicker: string;
  readonly openingBeat1Title: string;
  readonly openingBeat1Body: string;
  readonly openingBeat2Kicker: string;
  readonly openingBeat2Title: string;
  readonly openingBeat2Body: string;
  readonly openingBeat3Kicker: string;
  readonly openingBeat3Title: string;
  readonly openingBeat3Body: string;
  readonly openingObjective1: string;
  readonly openingObjective2: string;
  readonly openingObjective3: string;

  // Chapter 1 — Crime Scene Floor Plan & Visual Clarity
  readonly sceneDiagramHeading: string;
  readonly sceneDiagramTag: string;
  readonly sceneDiagramDisclaimer: string;
  readonly sceneDiagramLegendSchematic: string;
  readonly sceneDiagramLegendFact: string;
  readonly sceneDiagramLegendHypothesis: string;
  readonly sceneDiagramLegendPending: string;
  readonly sceneZoneDeskTitle: string;
  readonly sceneZoneDeskMeta: string;
  readonly sceneZoneGlassTitle: string;
  readonly sceneZoneGlassMeta: string;
  readonly sceneZonePositionTitle: string;
  readonly sceneZonePositionMeta: string;
  readonly sceneZoneElevatorTitle: string;
  readonly sceneZoneElevatorMeta: string;
  readonly sceneZoneVictimAction: string;
  readonly sceneAtmosphericTag: string;

  // Chapter 1 — E01 Facts vs Hypotheses, E02 Preliminary Review, E03 CCTV Entry
  readonly e01SplitHeading: string;
  readonly e01FactsHeading: string;
  readonly e01Fact1: string;
  readonly e01Fact2: string;
  readonly e01Fact3: string;
  readonly e01HypothesesHeading: string;
  readonly e01Hypothesis1: string;
  readonly e01Hypothesis2: string;
  readonly e01Hypothesis3: string;
  readonly e01CctvLeadText: string;
  readonly e01OpenCctvAction: string;
  readonly e01OpenFloorPlanAction: string;
  readonly e01OpenVictimAction: string;

  readonly e02NoticeHeading: string;
  readonly e02TimeWindowNote: string;
  readonly e02AnomalyNote: string;
  readonly e02FictionNote: string;
  readonly e02CrossCheckLinksLabel: string;
  readonly e02OpenOtherItemA: string;
  readonly e02OpenOtherItemB: string;

  readonly e03ArchiveNoticeHeading: string;
  readonly e03ArchiveNoticeBody: string;
  readonly e03OpenSceneAction: string;

  // Task 07 — Elevator CCTV player & dual comparison
  readonly cctvOpenCompareAction: string;
  readonly cctvExitCompareAction: string;
  readonly cctvCompareSwitchToA: string;
  readonly cctvCompareSwitchToB: string;
  readonly cctvOpenLogAction: string;
  readonly cctvReturnToPlayerAction: string;
  readonly cctvPlayAction: string;
  readonly cctvPauseAction: string;
  readonly cctvReplayAction: string;
  readonly cctvSeekLabel: string;
  readonly cctvClipDurationLabel: string;
  readonly cctvKeyframesHeading: string;
  readonly cctvKeyframePrefix: string;
  readonly cctvTranscriptShowAction: string;
  readonly cctvTranscriptHideAction: string;
  readonly cctvTranscriptNotice: string;
  readonly cctvFallbackNotice: string;
  readonly cctvKeyframeErrorNotice: string;
  readonly cctvModeVideoLabel: string;
  readonly cctvModeKeyframesLabel: string;
  readonly cctvPrevFrameAction: string;
  readonly cctvNextFrameAction: string;
  readonly cctvZoomInAction: string;
  readonly cctvZoomOutAction: string;
  readonly cctvZoomResetAction: string;
  readonly cctvZoomHint: string;
  readonly cctvExitZoomInspectAction: string;
  readonly cctvFrameCounterLabel: string;
  readonly cctvDurationDisclaimerIncident: string;
  readonly cctvDurationDisclaimerHistorical: string;
  readonly cctvFeedLabelIncident: string;
  readonly cctvFeedLabelHistorical: string;
  readonly cctvTimestampIncident: string;
  readonly cctvTimestampHistorical: string;
  readonly cctvPinFeedAction: string;
  readonly cctvUnpinFeedAction: string;

  // Task 08 — Partner Interview, Dinner Reservation Scope & Official Portraits
  readonly partnerInterviewHeading: string;
  readonly partnerInterviewSubtitle: string;
  readonly partnerInterviewPhaseInitial: string;
  readonly partnerInterviewPhaseT01: string;
  readonly partnerInterviewPhaseT02: string;
  readonly partnerInterviewSpeakerInvestigator: string;
  readonly partnerInterviewSpeakerRobin: string;
  readonly partnerInterviewDemeanorLabel: string;
  readonly partnerInterviewScopeNoteLabel: string;
  readonly partnerInterviewTopicsHeading: string;
  readonly partnerInterviewTopicFollowUpTag: string;
  readonly partnerInterviewTopicNewTag: string;
  readonly partnerInterviewTopicAskedTag: string;
  readonly partnerInterviewPortraitPublicTab: string;
  readonly partnerInterviewPortraitPrivateTab: string;
  readonly partnerInterviewPortraitUnlockedNote: string;
  readonly partnerInterviewT01Banner: string;
  readonly partnerInterviewT02Banner: string;
  readonly partnerInterviewCompareVersionsAction: string;
  readonly partnerInterviewPinnedVersionTag: string;
  readonly partnerInterviewOpenProfileAction: string;
  readonly e04ReservationScopeHeading: string;
  readonly e04ReservationProvesLabel: string;
  readonly e04ReservationProvesBody: string;
  readonly e04ReservationCannotProveLabel: string;
  readonly e04ReservationCannotProveBody: string;
  readonly e04OpenInterviewAction: string;
  readonly e04OpenElevatorLogAction: string;
  readonly charactersPortraitVariantLabel: string;
  readonly charactersPortraitFallbackError: string;
  readonly charactersOpenPartnerInterviewAction: string;
  readonly deductionUnlockedPortraitsLabel: string;
  readonly deductionOpenPartnerSupplementalAction: string;
}
