import type { MessageDictionary } from '../types';

export const enUS: MessageDictionary = {
  brandTitle: 'Case Fracture',
  brandSubtitle: '裂痕档案',
  skipToMain: 'Skip to main content',
  navHome: 'Home',
  navWorkbench: 'Workbench',
  localeToggleLabel: 'Switch language',
  localeSwitchTo: '中文',
  authGuestLabel: 'Guest Session',
  footerNotice:
    'Case Fracture · Case 001 · Fictional Mystery Archive · Guest progress stays in this session only',

  homeKicker: 'Case 001 · 2045 · External Technical Consultant Dossier',
  homeTitle: 'Case Fracture',
  homeStartAction: 'Enter Investigation',
  homeGuestNote:
    'Guests can enter directly without signing in. Reading and pinned state remain in this session only.',
  homePlatesHeading: 'Initially Accessible Files',
  homeEnterArchive: 'Open All Accessible Files',
  homeBoundaryHeading: 'Investigation Notes',
  homeBoundaryGuest: 'Direct guest access to unlocked dossiers and surveillance notes',
  homeBoundaryI18n:
    'Live Chinese and English switching preserves reading and pinned state',
  homeBoundaryFiction:
    'All characters, technologies, and logs are fictional and unbound to real institutions',
  homeBoundaryVersioned:
    'All supplemental statements and reviews keep full version history for side-by-side comparison',

  workbenchTitleFallback: 'Case 001 · The Final Command',
  workbenchCurrentStageLabel: 'Current Stage',
  workbenchObjectivesHeading: 'Current Objectives',
  workbenchGuestSessionNote: 'Guest session · state stays in memory for this visit',
  workbenchViewEvidence: 'Evidence Archive',
  workbenchViewCharacters: 'Characters',
  tabRecords: 'Archive',
  tabReader: 'Reader',
  tabCharacters: 'Characters',
  tabComparison: 'Compare',

  recordListHeading: 'Accessible Evidence',
  filterAllLabel: 'All',
  filterPackageLabel: 'Package',
  filterCategoryLabel: 'Category',
  filterResetAction: 'Reset Filters',
  filterEmptyTitle: 'No Matching Files',
  filterEmptyBody: 'No accessible evidence items match the current filter.',
  lockedArchiveNotice: 'Unacquired files open as the investigation advances.',
  recordReadTag: 'Read',
  recordUnreadTag: 'Unread',
  recordPinnedTag: 'Pinned',
  recordVersionCountSuffix: 'versions',
  catDossier: 'Dossier',
  catForensic: 'Forensic',
  catCctv: 'CCTV',
  catStatement: 'Statement',
  catReservation: 'Booking',
  catTelemetry: 'Telemetry',
  catResearch: 'Research',
  catCommunication: 'Comms',
  catLegal: 'Legal',
  catMaintenance: 'Maint.',
  catAudit: 'Audit',

  readerBackToList: 'Back to Archive List',
  readerEmpty: 'Select an accessible evidence item from the archive list to inspect.',
  readerSourceLabel: 'Source',
  readerTimeLabel: 'Recorded',
  readerCodeLabel: 'File Code',
  readerPackageLabel: 'Package',
  readerEpistemicLabel: 'Classification',
  readerRequestGuideLabel: 'Access Note',
  readerVersionLabel: 'Version History',
  readerCompareToggle: 'Compare Versions',
  readerCompareExit: 'Exit Compare',
  readerCompareWithLabel: 'Reference Version',
  readerCompareCurrentLabel: 'Active Version',
  readerCompareChangeReasonLabel: 'Revision Note',
  readerCompareSupersedesLabel: 'Follows',
  readerFieldsHeading: 'Structured Fields',
  readerAuditHeading: 'Audit Log Entries',
  readerAuditColTime: 'Time',
  readerAuditColSource: 'Source',
  readerAuditColEvent: 'Event',
  readerAuditColStatus: 'Status',
  readerAuditScrollHint: 'Scroll horizontally on narrow screens to view full log rows',
  readerAttachmentsHeading: 'Linked Attachments',
  readerAttachmentPendingNote:
    'Visual media pending archive · equivalent text description provided',
  readerAttachmentKindScene: 'Scene Diagram',
  readerAttachmentKindCctv: 'CCTV Clip',
  readerAttachmentKindAudio: 'Audio Log',
  readerAttachmentKindDefault: 'Attachment',
  readerPinAction: 'Pin This Version',
  readerUnpinAction: 'Remove from Tray',
  readerReplacePinAction: 'Switch Pin to This Version',
  readerLocatePinnedVersionAction: 'Jump to Pinned Version',
  readerPinFullHint: 'Up to 2 evidence items can be pinned. Remove one to add another.',
  readerPinLockedHint: 'Locked evidence items or versions cannot be pinned.',
  readerPinSameItemHint:
    'A different version of this file is already pinned. Switching versions does not alter your saved reference.',

  epistemicObjectiveFact: 'Objective Fact',
  epistemicWitnessTestimony: 'Witness Testimony',
  epistemicHypothesis: 'Working Hypothesis',
  epistemicFinalConclusion: 'Verified Conclusion',

  comparisonHeading: 'Comparison & Deduction',
  comparisonSlotEmpty: 'Empty slot · pin a specific version from the reader',
  comparisonSlotLabel: 'Slot',
  comparisonLocateAction: 'Locate Source',
  comparisonRemoveAction: 'Remove',
  comparisonClearAction: 'Clear All',
  comparisonSubmitAction: 'Submit Deduction',
  comparisonPendingNotice:
    'Two distinct citations are pinned. Select a claim to test before submitting.',
  comparisonReadyCountPrefix: 'Pinned refs',
  comparisonCitationVersionLabel: 'Pinned Version',
  comparisonGuestBoundaryNote:
    'Pins lock both item ID and version ID. Switching reader versions or language never mutates pinned citations. Guest progress lives in this session only.',
  comparisonEmptyHint:
    'Pin 2 distinct accessible evidence records and select a claim to test before submitting.',
  deductionPropositionHeading: 'Claim to Test',
  deductionPropositionHint:
    'Choose a claim type to verify. Options stay fixed regardless of selected evidence.',
  deductionReadyHint: 'Evidence and claim are ready. Submit to verify.',
  deductionFeedbackMatchedTitle: 'Deduction Established',
  deductionFeedbackHypothesisTitle: 'Working Hypothesis Recorded',
  deductionFeedbackAlreadyResolvedTitle: 'Already Established',
  deductionFeedbackAlreadyResolvedBody:
    'Resubmitting does not unlock duplicate items or write duplicate records.',
  deductionFeedbackInsufficientTitle: 'Insufficient Evidence',
  deductionFeedbackInsufficientBody:
    'This pair does not establish a valid contradiction or link yet. Review other accessible files and retry.',
  deductionFeedbackPropositionMismatchTitle: 'Claim Mismatch',
  deductionFeedbackPropositionMismatchBody:
    'The selected pair does not support this claim type. Reconsider what you are trying to prove.',
  deductionFeedbackVersionMismatchTitle: 'Citation Version Mismatch',
  deductionFeedbackVersionMismatchBody:
    'The pinned version does not satisfy this check. Verify whether an original or supplemental version applies.',
  deductionFeedbackPrerequisiteTitle: 'Prerequisites Incomplete',
  deductionFeedbackPrerequisiteBody:
    'Earlier related links still need verification before this comparison can hold. Return to the archive to investigate further.',
  deductionFeedbackLockedTitle: 'Reference Locked',
  deductionFeedbackLockedBody:
    'Unacquired evidence items or versions cannot be cited in a deduction.',
  deductionFeedbackNeedTwoTitle: 'Two Distinct Records Required',
  deductionFeedbackNeedTwoBody:
    'Select two distinct accessible evidence records before submitting.',
  deductionFeedbackNeedPropositionTitle: 'Select a Claim Type',
  deductionFeedbackNeedPropositionBody:
    'Choose the claim you want to test before submitting your deduction.',
  deductionFeedbackInvalidTitle: 'Invalid Citation',
  deductionFeedbackInvalidBody:
    'The submitted evidence item or version does not exist and was rejected.',
  deductionUnlockedStagesLabel: 'Stages Opened',
  deductionUnlockedItemsLabel: 'New Files',
  deductionUnlockedVersionsLabel: 'New Versions',
  deductionUnlockedFactsLabel: 'New Character Notes',
  deductionUnlockedRelationshipsLabel: 'New Relationships',
  deductionRetryNote: 'You may adjust evidence or claims and retry with no penalty.',
  deductionBoardHeading: 'Case Findings',
  deductionBoardFactsHeading: 'Established Facts',
  deductionBoardTestimonyHeading: 'Verified Testimonies',
  deductionBoardHypothesesHeading: 'Working Hypotheses',
  deductionBoardConclusionsHeading: 'Verified Conclusions',
  deductionHypothesisPendingTag: 'Pending Corroboration',
  deductionHypothesisCorroboratedTag: 'Later Corroborated',
  deductionOpenUnlockedItemAction: 'Open',
  deductionFollowUpHeading: 'Follow-Up Requests',

  charactersHeading: 'Character Dossiers',
  charactersBackToReader: 'Back to Reader',
  charactersAgeSuffix: 'yrs',
  charactersPlayerTag: 'Investigator View',
  charactersPortraitPlaceholderTitle: 'Portrait Pending Verification',
  charactersPortraitPlaceholderNote:
    'Official portraits will be mounted after asset verification; no substitute artwork is rendered.',
  charactersIdentityLabel: 'Public Identity',
  charactersBackgroundLabel: 'Background',
  charactersPublicNotesLabel: 'File Notes',
  charactersConfirmedNotesHeading: 'Verified Supplemental Notes',
  charactersNoConfirmedNotes:
    'No verified supplemental notes at the current investigation stage.',
  charactersRelationshipsHeading: 'Known Relationships',
  charactersNoRelationships: 'No public relationship entries at the current stage.',
  charactersEmpty: 'Select a character to inspect their currently visible dossier.',

  notFoundTitle: 'Page Not Found',
  notFoundBody:
    'This address does not exist. Return home or re-open the investigation workbench.',
  notFoundBack: 'Back to Home',
  errorBoundaryTitle: 'View Error',
  errorBoundaryBody:
    'An unexpected error occurred in this view. Return home to reopen the investigation.',
  errorBoundaryRetry: 'Back to Home',

  openingAriaLabel: 'Case 001 Opening Briefing',
  openingReplayAction: 'Replay Opening',
  openingSkipAction: 'Skip Opening',
  openingPrevAction: 'Previous',
  openingNextAction: 'Continue',
  openingEnterSceneAction: 'Enter Crime Scene',
  openingMoodPlateTag: 'Mood Plate · Not Actual Crime Scene',
  openingBeatCounterLabel: 'Opening Sequence',
  openingBeat1Kicker: '2045 · Incident Night · External Technical Investigator',
  openingBeat1Title: 'You Have Been Retained',
  openingBeat1Body:
    'Police have invited you as an external technical consultant to independently review an unusual fatality inside Veyl Systems. Conclusions must rest on verifiable files, imagery, and records.',
  openingBeat2Kicker: '~21:20 · Anonymous Call · Veyl Systems CTO Office',
  openingBeat2Title: 'Surface Facts & Open Hypotheses',
  openingBeat2Body:
    'Officers discovered co-founder Alex Morgan deceased in the CTO office amid shattered glass, disorder, and attire differing from public expectations. All current police theories remain unproven.',
  openingBeat3Kicker: 'Initial Direction · Independent Review',
  openingBeat3Title: 'Begin With Verifiable Facts',
  openingBeat3Body:
    'There is no mandatory reading order. Start with the floor schematic and dispatch file, inspect the preliminary autopsy and Alex Morgan’s public dossier, and follow leads into the elevator CCTV archive.',
  openingObjective1: 'Separate observed scene facts from unproven initial theories',
  openingObjective2: 'Read preliminary autopsy notes and flag unexplained findings',
  openingObjective3: 'Follow scene leads into the elevator CCTV archive',

  sceneDiagramHeading: 'CTO Office Floor Schematic',
  sceneDiagramTag: 'Original Schematic · Non-Graphic · Not a Scene Photograph',
  sceneDiagramDisclaimer:
    'Illustrative layout based on preliminary notes. Unconfirmed room dimensions, furniture orientation, and door placement are not decisive evidence.',
  sceneDiagramLegendSchematic: 'Schematic',
  sceneDiagramLegendFact: 'Observed Fact',
  sceneDiagramLegendHypothesis: 'Unproven Theory',
  sceneDiagramLegendPending: 'Follow-Up Area',
  sceneZoneDeskTitle: 'Desk · Dispatch & Case Summary',
  sceneZoneDeskMeta: 'Objective Fact · Preliminary Log',
  sceneZoneGlassTitle: 'Smart-Glass Partition & Scatter Zone',
  sceneZoneGlassMeta: 'Fact / Initial Theory Pending',
  sceneZonePositionTitle: 'Position Marker (Non-Graphic)',
  sceneZonePositionMeta: 'Preliminary Autopsy Summary',
  sceneZoneElevatorTitle: 'Corridor & Elevator Camera Direction',
  sceneZoneElevatorMeta: 'Proceed to CCTV Review',
  sceneZoneVictimAction: 'Open Alex Morgan Public Dossier',
  sceneAtmosphericTag: 'Mood Plate · Not Actual Scene or Footage',

  e01SplitHeading: 'Observed Facts vs. Initial Hypotheses',
  e01FactsHeading: 'Observed Facts',
  e01Fact1: 'Glass fragments were observed near the office smart-glass partition.',
  e01Fact2: 'Office items were displaced with clear signs of disorder.',
  e01Fact3: 'External attire and makeup differed from the victim’s public image.',
  e01HypothesesHeading: 'Initial Police Hypotheses (Unproven — NOT Conclusions)',
  e01Hypothesis1: 'Homicide involving a struggle (requires objective verification).',
  e01Hypothesis2: 'Attire altered for deliberate humiliation (untested).',
  e01Hypothesis3:
    'The post-incident elevator visitor may be directly linked (requires CCTV check).',
  e01CctvLeadText:
    'Preliminary scene notes flag post-incident movement near the floor elevator. Review the elevator CCTV archive to verify.',
  e01OpenCctvAction: 'Open Elevator CCTV Archive (E03)',
  e01OpenFloorPlanAction: 'Return to Floor Schematic (E01)',
  e01OpenVictimAction: 'Open Alex Morgan Public Dossier',

  e02NoticeHeading: 'Preliminary Forensic Scope',
  e02TimeWindowNote:
    'Time of death is currently expressed only as a forensic estimate interval (20:52–21:00). Signal loss is never proof of instant death.',
  e02AnomalyNote:
    'Unexplained findings and pending reviews remain open. Causes cannot be inferred from attire or summary text alone.',
  e02FictionNote:
    'All medical and lab records in this case are fictional narrative elements and do not represent real-world medical facts.',
  e02CrossCheckLinksLabel: 'Related Entries',
  e02OpenOtherItemA: 'View Injuries & Death Window (E02-A)',
  e02OpenOtherItemB: 'View Unexplained Findings Addendum (E02-B)',

  e03ArchiveNoticeHeading: 'CCTV Archive Note',
  e03ArchiveNoticeBody:
    'E03-A is a continuous incident-night video clip, while E03-B preserves 4 historical keyframes (not continuous video). Both come from the same fixed camera and can be pinned independently alongside the calibrated clock log (E03-C). Short clip length does not equal total visit duration.',
  e03OpenSceneAction: 'Return to Crime Scene (E01)',

  cctvOpenCompareAction: 'Compare Feeds (E03-A / E03-B)',
  cctvExitCompareAction: 'Single Feed View',
  cctvCompareSwitchToA: 'E03-A Video',
  cctvCompareSwitchToB: 'E03-B Frames',
  cctvOpenLogAction: 'View Calibrated Clock Log (E03-C)',
  cctvReturnToPlayerAction: 'Back to CCTV Comparison (E03-A / E03-B)',
  cctvPlayAction: 'Play',
  cctvPauseAction: 'Pause',
  cctvReplayAction: 'Replay',
  cctvSeekLabel: 'Scrub clip playback position',
  cctvClipDurationLabel: 'Clip',
  cctvKeyframesHeading: 'Keyframes',
  cctvKeyframePrefix: 'Frame',
  cctvTranscriptShowAction: 'Show Text Equivalent (Accessibility)',
  cctvTranscriptHideAction: 'Hide Text Equivalent',
  cctvTranscriptNotice:
    'Archived written description provided strictly as an optional reading and accessibility equivalent.',
  cctvFallbackNotice:
    'Video playback is unavailable. Switched to sequential keyframes and text equivalent so investigation can continue.',
  cctvKeyframeErrorNotice:
    'Keyframe image failed to load. Expanded text equivalent so investigation can continue.',
  cctvModeVideoLabel: 'Continuous Video',
  cctvModeKeyframesLabel: 'Historical Keyframes',
  cctvPrevFrameAction: 'Prev Frame',
  cctvNextFrameAction: 'Next Frame',
  cctvZoomInAction: 'Zoom In',
  cctvZoomOutAction: 'Zoom Out',
  cctvZoomResetAction: 'Reset',
  cctvZoomHint: 'Drag or scroll when zoomed to inspect details.',
  cctvExitZoomInspectAction: 'Back to Video',
  cctvFrameCounterLabel: 'Keyframe',
  cctvDurationDisclaimerIncident:
    'Short entry excerpt around ~21:10. Clip duration does not equal total stay (see E03-C for 21:10–21:17).',
  cctvDurationDisclaimerHistorical:
    'Archive retains 4 historical keyframes only—not continuous video, with no exact recorded timestamp.',
  cctvFeedLabelIncident: 'Incident-Night Feed',
  cctvFeedLabelHistorical: 'Historical Reference Feed',
  cctvTimestampIncident: 'Incident Day · ~21:10',
  cctvTimestampHistorical: 'Two Weeks Prior · Time Unrecorded',
  cctvPinFeedAction: 'Pin This Clip',
  cctvUnpinFeedAction: 'Pinned (Remove)',

  partnerInterviewHeading: 'Partner Interview · Robin Hale',
  partnerInterviewSubtitle:
    'Branching structured interview · all prior testimony versions preserved',
  partnerInterviewPhaseInitial: 'Initial Inquiry',
  partnerInterviewPhaseT01: 'Supplemental · Identity Hypothesis',
  partnerInterviewPhaseT02: 'Post-Confrontation · Reversal',
  partnerInterviewSpeakerInvestigator: 'Investigator',
  partnerInterviewSpeakerRobin: 'Robin Hale',
  partnerInterviewDemeanorLabel: 'Observed Demeanor',
  partnerInterviewScopeNoteLabel: 'Verification Note',
  partnerInterviewTopicsHeading: 'Interview Lines',
  partnerInterviewTopicFollowUpTag: 'Follow-Up',
  partnerInterviewTopicNewTag: 'New',
  partnerInterviewTopicAskedTag: 'Asked',
  partnerInterviewPortraitPublicTab: 'Public Appearance',
  partnerInterviewPortraitPrivateTab: 'Alternate Appearance',
  partnerInterviewPortraitUnlockedNote:
    'Alternate-appearance official portrait unlocked after confrontation',
  partnerInterviewT01Banner:
    'Identity-link working hypothesis is active: you may question the shared wrist gesture, though a single habit cannot confirm identity without independent objective records.',
  partnerInterviewT02Banner:
    'Arrival contradiction verified: Robin admits being the first finder and concealing the visit. Original statement v1 remains preserved alongside v2.',
  partnerInterviewCompareVersionsAction: 'Compare v1 vs. v2 Statements',
  partnerInterviewPinnedVersionTag: 'Pinned in Tray',
  partnerInterviewOpenProfileAction: 'Open Robin Hale Dossier',
  e04ReservationScopeHeading: 'Evidentiary Scope of Dinner Reservation',
  e04ReservationProvesLabel: 'What It Proves',
  e04ReservationProvesBody:
    'Alex Morgan and Robin Hale held an active, uncancelled dinner booking for that evening.',
  e04ReservationCannotProveLabel: 'What It Cannot Prove',
  e04ReservationCannotProveBody:
    'The reservation proves only that a plan existed—never where the partner physically stayed, and never an alibi at home.',
  e04OpenInterviewAction: 'Open Partner Interview & Statements (E04-B)',
  e04OpenElevatorLogAction: 'Check Calibrated Elevator Log (E03-C)',
  charactersPortraitVariantLabel: 'Appearance Record',
  charactersPortraitFallbackError:
    'Portrait image unavailable; character dossier text remains accessible.',
  charactersOpenPartnerInterviewAction: 'Open Partner Interview & Statements (E04-B)',
  deductionUnlockedPortraitsLabel: 'Unlocked Portraits',
  deductionOpenPartnerSupplementalAction: 'Open Partner Supplemental Inquiry (E04-B)',

  // Task 09
  partnerInterviewPhaseT05: 'Final Statement · Agent & Scene Conduct',
  partnerInterviewT05Banner:
    'Final supplemental statement (v3) archived: Robin admits concealing the agent and altering the body’s physical appearance upon discovery; v1 and v2 remain intact. Witness self-report alone cannot clear causation—verify via the independent death-timing review.',
  partnerInterviewCompareV2V3Action: 'Compare v2 vs. v3 Statements',
  partnerInterviewOpenDeathReviewAction: 'Open Death-Timing Review (E02-A)',
  characterAlexPortraitPrivateTab: 'Alternate Physical State',
  characterAlexPortraitUnlockedNote:
    'Official alternate physical-state portrait unlocked via research cross-check',
  deductionOpenAlexProfileAction: 'Open Alex Morgan Dossier',
  deductionOpenDeathReviewAction: 'Open Death-Timing Review Entry (E02-A)',
  deductionOpenPartnerFinalAction: 'Open Partner Final Statement (E04-B v3)',

  e05TelemetryHeading: 'Physiological Telemetry Trace Archive',
  e05TelemetrySubtitle:
    'Office health telemetry cache · calibrated local clock · objective sensor feed',
  e05TelemetryClockTag: 'Calibrated Clock · 20:40–20:54',
  e05TelemetrySignalWarningTitle: 'Evidentiary Boundary: Signal Loss ≠ Death',
  e05TelemetrySignalWarningBody:
    'Telemetry signal dropout after 20:52 records sensor disconnection only and is never proof of medical time of death. Time of death must be expressed via independent forensic interval.',
  e05TelemetryAxisStart: '20:40 Baseline',
  e05TelemetryAxisMid: '20:43 Steady',
  e05TelemetryAxisSpike: '20:47 Abrupt Spike',
  e05TelemetryAxisDropout: '20:52+ Signal Lost',
  e05TelemetryLegendHr: 'Heart-Rate Index (Solid)',
  e05TelemetryLegendPerspiration: 'Perspiration Index (Muted)',
  e05TelemetryLegendDropout: 'Sensor Disconnection (Dashed · Not Death)',
  e05TelemetryCheckpointsLabel: 'Select timestamp checkpoint to inspect raw readout',
  e05TelemetryReadoutTimeLabel: 'Timestamp',
  e05TelemetryReadoutSourceLabel: 'Record Source',
  e05TelemetryReadoutChannelLabel: 'Sensor Channel',
  e05TelemetryReadoutHrLabel: 'Heart-Rate Reading',
  e05TelemetryReadoutPerspirationLabel: 'Perspiration Index',
  e05TelemetryReadoutStatusLabel: 'Objective Status',
  e05TelemetryOpenEnvLogAction: 'Switch to Environmental Event Log (E05-B)',
  e05TelemetryOpenForensicsAction: 'Review Forensic Records (E02)',

  e05EnvHeading: 'Local Environmental Controller Event Archive',
  e05EnvSubtitle:
    'Local smart-environment controller export · preserves raw timestamps and states',
  e05EnvFilterAll: 'All Events',
  e05EnvFilterSensor: 'Env Sensor',
  e05EnvFilterController: 'Local Controller',
  e05EnvDetailSourceLabel: 'Record Source',
  e05EnvDetailStatusLabel: 'Logged State',
  e05EnvDetailScopeLabel: 'Archival Note',
  e05EnvBoundaryNote:
    'Preserves raw local sensor and controller timestamps, sources, and exclusive-control state for subsequent system auditing without prematurely determining final accident causation.',
  e05EnvOpenTelemetryAction: 'Switch to Physiological Telemetry (E05-A)',

  e06DossierHeading: 'Secret Research Dossier · CF-RX-07',
  e06DossierClassification: 'Alex Morgan Private R&D Archive · Staged Access',
  e06DossierFictionBanner:
    'Fictional Worldbuilding Notice: All CF-RX-07 rules are strictly fictional sci-fi mechanics and provide no real-world pharmaceutical formulas or procedures.',
  e06IndexLabel: 'Dossier Index (Unlocked Sections Only)',
  e06IndexRulesTab: 'E06-A · Rules & Live Reactions',
  e06IndexFertilityTab: 'E06-B · Irreversible Fertility Annex',
  e06IndexPostMortemTab: 'E06-C · Post-Mortem Clause',
  e06IndexSealedClauseNote:
    '1 additional special clause remains sealed pending archival cross-verification with existing medical findings.',
  e06RulesHeading: 'CF-RX-07 Formal Fictional Rules',
  e06Rule1Title: 'Rule 01 · Persistent Physical Conversion',
  e06Rule1Body:
    'Alters physical sex characteristics; the converted physical state persists continuously until the agent is used again.',
  e06Rule2Title: 'Rule 02 · Irreversible Fertility Loss',
  e06Rule2Body:
    'Repeated use cannot reverse prior fertility loss, even after shifting back to the original physical state.',
  e06Rule3Title: 'Rule 03 · Live Physiological Side Effects',
  e06Rule3Body:
    'Living use can trigger abrupt heart-rate anomalies, physiological telemetry spikes, and heavy perspiration.',
  e06Rule4SealedTitle: 'Rule 04 · Special Clause (Sealed Pending Verification)',
  e06Rule4SealedBody:
    'This clause remains restricted until existing research annexes are corroborated against objective medical records.',
  e06Rule4UnlockedTitle: 'Rule 04 · Post-Mortem Effect (Unlocked · See E06-C)',
  e06Rule4UnlockedBody:
    'Within a brief post-mortem window, use can still alter certain physical sex characteristics, without revival or living physiological reactions.',
  e06Rule5Title: 'Rule 05 · Non-Fatal Boundary',
  e06Rule5Body:
    'CF-RX-07 itself is not the direct cause of death; its side-effect fluctuations must be assessed separately from actual cause of death.',
  e06FertilityHeading: 'Irreversible Fertility Impact · Verification Points',
  e06FertilityCycleLabel: 'Repeated Conversion Cycles',
  e06FertilityCycleBody:
    'Across repeated applications, external physical sex characteristics shift persistently with each use.',
  e06FertilityIrreversibleLabel: 'Irreversible Biological Marker',
  e06FertilityIrreversibleBody:
    'Fertility loss already incurred never reverses; this cannot be inferred from attire or external appearance alone and requires corroboration with objective medical records.',
  e06FertilityBoundaryNote:
    'Scope note: fertility loss documents a long-term side effect of the fictional agent only and never establishes cause of death or criminal guilt.',
  e06PostMortemHeading: 'Post-Mortem Effect Clause · Scope vs. Limits',
  e06PostMortemChangesLabel: 'What Can Shift Post-Mortem',
  e06PostMortemChangesBody:
    'Applying CF-RX-07 within a brief post-mortem window can alter certain physical sex characteristics, leaving the body in a different physical state than at the moment of death.',
  e06PostMortemNoLiveLabel: 'What Never Occurs',
  e06PostMortemNoLiveBody:
    'It never revives the deceased and produces zero living physiological responses (no heart-rate spike or perspiration); it cannot explain living telemetry anomalies.',
  e06PostMortemBoundaryNote:
    'Investigative scope: fairly discloses post-mortem physical alteration while requiring separate verification of first-finder conduct and independent death timing.',
  e06OpenLabRecordAction: 'Cross-Check Forensic Lab Addendum (E02-B)',
  e06OpenPartnerInterviewAction: 'Open Partner Interview & Statements (E04-B)',
  e06OpenAlexProfileAction: 'Open Alex Morgan Dossier',

  e02ResearchLinkHeading: 'Research Archive Cross-Link',
  e02ResearchLinkPendingBody:
    'Partial sections of the secret research archive (E06) are now accessible; review these unexplained reproductive findings alongside the research records.',
  e02ResearchLinkConfirmedHeading: 'Corroborated Against CF-RX-07 Research Archive',
  e02ResearchLinkConfirmedBody:
    'Observed reproductive lab findings align with CF-RX-07’s irreversible fertility loss (see v2). The agent itself is not the direct cause of death, and Alex Morgan’s alternate physical-state portrait is now archived.',
  e02ResearchCompareV1V2Action: 'Compare E02-B v1 vs. v2',
  e02OpenResearchArchiveAction: 'Open Secret Research Dossier (E06)',
  e02OpenPostMortemClauseAction: 'Open Post-Mortem Clause (E06-C)',
  e02DeathReviewHeading: 'Independent Death-Timing Review Request',
  e02DeathReviewPendingStatus: 'Awaiting Verification Basis',
  e02DeathReviewPendingBody:
    'This entry requests an independent forensic review of whether death occurred prior to post-incident visitor arrival. It opens once a concrete gap regarding post-incident scene changes is established.',
  e02DeathReviewReadyStatus: 'Review Basis Met · Ready to Request',
  e02DeathReviewReadyBody:
    'The partner’s final statement involves post-discovery conduct at the scene, yet witness self-report alone can never rule out causation. Submit below to open the independent death-timing forensic review (E02-A v2).',
  e02DeathReviewRequestAction: 'Request & Open Independent Death-Timing Review',
  e02DeathReviewArchivedStatus: 'Independent Death-Timing Review Archived (v2)',
  e02DeathReviewArchivedSummary:
    'Independent physical and forensic review places death within 20:52–21:00—objectively preceding the ~21:10 elevator arrival rather than relying on witness claim; preliminary summary v1 remains intact for comparison.',
  e02DeathReviewBoundaryNote:
    'Review scope: addresses whether death preceded partner arrival without preempting full technical auditing of equipment logs and final accident causation.',
  e02DeathReviewCompareAction: 'Compare v1 vs. v2 Forensics',
  e02DeathReviewOpenPartnerAction: 'Inspect Partner Statement Archive (E04-B)',
  e02DeathReviewOpenTelemetryAction: 'Inspect Physiological Telemetry (E05-A)',
};
