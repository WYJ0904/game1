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
}
