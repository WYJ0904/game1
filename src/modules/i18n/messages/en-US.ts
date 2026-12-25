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
  codeLicense: 'Code and license',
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
  cctvKeyframeThumbUnavailable: 'Unavailable',
  cctvVideoControlsDisabledNote:
    'Video playback unavailable. Playback controls disabled; use keyframes to review.',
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

  deductionOpenLawyerDisclosureAction: 'Open Lawyer Supplemental Statement (E07-B v2)',
  deductionOpenElliotProfileAction: 'Open Elliot Shaw Dossier',
  charactersOpenLawyerInterviewAction: 'Open Lawyer Interview & Statements (E07-B)',

  e07ContactHeading: 'Lawyer–CEO Private Contact & Visitor Log Extract',
  e07ContactSubtitle:
    'Pulled from private call records and off-site visitor logs · All 8 contacts bypassed standard corporate legal logging',
  e07ContactWindowTag: '30 Days Pre-Incident · 6 Calls / 2 Meetings',
  e07ContactFilterAll: 'All Records (8)',
  e07ContactFilterCalls: 'Private Calls (6)',
  e07ContactFilterMeetings: 'Off-Site Meetings & Visits (2)',
  e07ContactOverlapHeading: 'Timeline Alignment with Alex’s Departure & Draft Will',
  e07ContactOverlapSummary:
    'Multiple unlogged calls and private meetings closely follow Alex’s resignation planning, the drafting of the revised will (14 days pre-incident), and subsequent draft edits.',
  e07ContactDetailTimeLabel: 'Logged Time',
  e07ContactDetailChannelLabel: 'Channel & Venue',
  e07ContactDetailDurationLabel: 'Duration',
  e07ContactDetailLoggingLabel: 'Legal System Record',
  e07ContactDetailMilestoneLabel: 'Parallel Departure / Draft Milestone',
  e07ContactDetailNotesLabel: 'Verification Note',
  e07ContactBoundaryNote:
    'Investigative boundary: frequent private contact and timeline overlap serve strictly as leads for scrutiny—they do not establish a shared murder plot.',
  e07ContactPinAction: 'Pin Contact Log (E07-A) to Comparison',
  e07ContactPinnedTag: 'Contact Log Pinned (E07-A)',
  e07ContactOpenInterviewAction: 'Open Elliot Shaw Interview (E07-B)',
  e07ContactOpenDraftAction: 'Cross-Check Unenacted Draft Will (E08-B)',

  lawyerInterviewHeading: 'Lawyer Interview · Elliot Shaw',
  lawyerInterviewSubtitle:
    'Fixed-script branching interview · Advances strictly through verified records while preserving every statement version',
  lawyerInterviewPhaseInitial: 'Initial Inquiry (v1)',
  lawyerInterviewPhaseT06: 'Supplemental Disclosure (v2 Filed)',
  lawyerInterviewTopicsHeading: 'Available Topics',
  lawyerInterviewSpeakerElliot: 'Lawyer · Elliot Shaw',
  lawyerInterviewPortraitTag: 'Official Portrait',
  lawyerInterviewT06Banner:
    'Supplemental statement (v2) filed separately: Elliot admits the past wrongful-conviction gratitude bond and disclosing departure/draft plans while confirming zero knowledge of criminal intent. Initial statement v1 remains intact.',
  lawyerInterviewCompareV1V2Action: 'Compare v1 vs. v2 Statements',
  lawyerInterviewOpenElliotProfileAction: 'Open Elliot Shaw Dossier',
  lawyerInterviewOpenDanielProfileAction: 'Open Daniel Reed Dossier',
  lawyerInterviewPinnedVersionTag: 'Statement Version Pinned',

  e08ActiveHeading: 'Enacted Legal File · Active Core IP Rights & Will',
  e08ActiveSubtitle:
    'Corporate charter extract & active notarized will copy · Legally in force on the night of the incident',
  e08ActiveStatusTag: 'LEGALLY ACTIVE · EXECUTED & NOTARIZED',
  e08ActiveBannerTitle:
    'Binding Status: Sole Legally Active Arrangement at Time of Death',
  e08ActiveBannerBody:
    'Veyl Systems relies heavily on core technical IP personally held by Alex Morgan. Under this active will, if Alex dies before formal amendment, those core rights transfer to Veyl Systems.',
  e08ActiveClausesLabel: 'Inspect Active Legal Clauses',
  e08ActiveImpactHeading: 'Why Existing Terms Favor Veyl Systems',
  e08ActiveImpactActiveLabel: 'Under Active Terms (Favorable to Company)',
  e08ActiveImpactActiveBody:
    'As long as the active terms stand, Veyl Systems retains business continuity over its core technical roadmap—and receives those rights if Alex passes before amending the will.',
  e08ActiveImpactExitLabel: 'If the CTO Leaves to Found a Venture (Severe Conflict)',
  e08ActiveImpactExitBody:
    'Core technical rights belong personally to Alex rather than the company. Leaving to launch an independent venture would strip Veyl Systems of its technical foundation and threaten business survival.',
  e08ActiveBoundaryNote:
    'Scope boundary: fictional worldbuilding terms documenting business reliance and commercial motive only—not real-world legal advice and never proof that the CEO caused the death.',
  e08ActiveOpenDraftAction: 'Compare Unenacted Draft Will (E08-B)',
  e08ActiveOpenDanielProfileAction: 'Open Daniel Reed Dossier',

  e08DraftHeading: 'Unenacted Legal Draft · Revised Will & Independent Venture Plan',
  e08DraftSubtitle:
    'Extracted from Alex’s private files and legal draft folder · Unsigned, unnotarized, and legally ineffective on incident night',
  e08DraftStatusTag: 'NOT ENACTED · UNSIGNED DRAFT',
  e08DraftBannerTitle:
    'Effectiveness Notice: Unsigned Draft — Never Replaced the Active Will',
  e08DraftBannerBody:
    'Alex planned to resign next quarter for an independent startup and had Elliot draft a revised will redirecting core IP away from Veyl Systems, yet the draft remained unsigned at the time of death.',
  e08DraftExecutionHeading: 'Execution & Legal-Force Verification',
  e08DraftCounselLabel: 'Drafting Counsel',
  e08DraftClientSigLabel: 'Client Signature Line',
  e08DraftClientSigValue: 'Blank (Unsigned)',
  e08DraftNotaryLabel: 'Witness & Notarization',
  e08DraftNotaryValue: 'Incomplete (Draft Folder Only)',
  e08DraftLegalForceLabel: 'Status on Incident Night',
  e08DraftLegalForceValue: 'Not Enacted · E08-A Still Governs',
  e08DraftWhyMattersHeading: 'Draft Legal Status & Commercial Rights Relationship',
  e08DraftWhyIneffectiveLabel: 'Why the New Draft Carried Zero Legal Force',
  e08DraftWhyIneffectiveBody:
    'Without formal client signature, witnesses, and notarized filing, the amendment never took legal effect—leaving the company-favorable active will (E08-A) binding on incident night.',
  e08DraftWhyLeakMattersLabel: 'Objective Commercial Stakes Comparison',
  e08DraftWhyLeakMattersBody:
    'The active will transfers core IP to Veyl Systems upon death, whereas the unsigned draft redirects those rights toward an independent venture. The two instruments represent directly conflicting commercial stakes; any contact or knowledge boundary involving drafting counsel Elliot Shaw must be verified independently via communication logs and testimony.',
  e08DraftPostT06Heading: 'Verified Disclosure & Commercial Impact',
  e08DraftPostT06LeakLabel: 'Disclosure Confirmed Through Confrontation',
  e08DraftPostT06LeakBody:
    'Cross-checked against E07-A contact logs and E07-B v2, Elliot disclosed the departure and unsigned draft plans to the CEO out of past-case gratitude and concern for the company—while remaining unaware of any criminal intent.',
  e08DraftPostT06BoundaryNote:
    'Scope boundary: the unsigned draft carried zero legal force; verified disclosure and its knowledge limit must be recorded separately, and neither conflict nor disclosure proves causation of death.',
  e08DraftBoundaryNote:
    'Scope boundary: the departure plan and unsigned draft are established facts, yet an unenacted draft must never be treated as binding law—nor does commercial conflict alone prove anyone caused the death.',
  e08DraftOpenActiveAction: 'Compare Legally Active Will (E08-A)',
  e08DraftOpenContactsAction: 'Cross-Check Private Contact Log (E07-A)',
  e08DraftOpenInterviewAction: 'Open Elliot Shaw Interview (E07-B)',

  // Task 11 — E09 Maintenance & Accident Forensics, E10-C CEO Interview & Confession, Non-Linear Audit Links
  deductionOpenCeoConfessionAction: 'Inspect CEO Confession (E10-C v2)',
  deductionOpenDanielProfileAction: 'Open Daniel Reed Dossier',
  deductionOpenE10AAction: 'Inspect Management Audit (E10-A)',
  deductionOpenE10BAction: 'Inspect Device-Tier Audit (E10-B)',
  deductionOpenE05BAction: 'Inspect Automated Task Log (E05-B)',
  deductionOpenE09BAction: 'Inspect Engineering Forensics (E09-B)',
  charactersOpenCeoInterviewAction: 'Open Daniel Reed Interview (E10-C)',

  e09MaintenanceHeading: 'Facility Maintenance History & Risk Sign-Off Archive',
  e09MaintenanceSubtitle:
    'Prior smart-glass assembly inspections, high-risk warnings, and executive receipts (fictional facility records)',
  e09MaintenanceRiskStamp: 'HIGH RISK · PENDING REPLACEMENT',
  e09MaintenanceFilterAll: 'All Work Orders',
  e09MaintenanceFilterRisk: 'Risk Warnings',
  e09MaintenanceFilterReceipt: 'Executive Receipt',
  e09MaintenanceDetailDateLabel: 'Logged Date',
  e09MaintenanceDetailSeverityLabel: 'Risk Rating',
  e09MaintenanceDetailOwnerLabel: 'Assigned Team / Status',
  e09MaintenanceDetailReceiptLabel: 'Distribution & Receipt',
  e09MaintenanceDetailNotesLabel: 'Inspection Summary & Notes',
  e09MaintenanceSafetyNote:
    'Safety & scope boundary: strictly fictional facility records containing zero real hardware models, wiring diagrams, or hazardous parameters. Executive sign-off proves prior awareness only and must be cross-checked with engineering forensics and system logs.',
  e09MaintenancePinAction: 'Pin Work Order (E09-A v1) to Comparison',
  e09MaintenancePinnedTag: 'Pinned (E09-A v1)',
  e09MaintenanceOpenForensicsAction: 'Inspect Engineering Forensics (E09-B)',
  e09MaintenanceOpenActiveWillAction: 'Compare Active IP & Will (E08-A)',
  e09MaintenanceOpenCeoInterviewAction: 'Open CEO Interview (E10-C)',
  e09MaintenanceOpenDanielProfileAction: 'Open Daniel Reed Dossier',

  e09ForensicsHeading: 'Independent Engineering Safety Review Summary',
  e09ForensicsSubtitle:
    'Independent review of physical traces, component faults, and prior risk tickets (directly accessible)',
  e09ForensicsStatusTag: 'OBJECTIVE TRACE · PENDING CROSS-CHECK',
  e09ForensicsStatusVerifiedTag: 'INDEPENDENT CHAIN · CORROBORATED',
  e09ForensicsMechanismLabel: 'Component Failure Signature',
  e09ForensicsMechanismValue:
    'Internal electrical fault + panel fracture failure signatures',
  e09ForensicsTimestampLabel: 'Physical Damage Window',
  e09ForensicsTimestampValue: '20:52 (cross-check against system runtime logs)',
  e09ForensicsExternalRoleLabel: 'External Request Verification',
  e09ForensicsExternalRoleValue:
    'Undetermined from this single report; cross-check runtime & dual-tier audit logs',
  e09ForensicsExternalRoleVerifiedValue:
    'Cross-verified: failure occurred in the independent auto-task chain, unrelated to unexecuted R-8841',
  e09ForensicsConsistencyLabel: 'Ticket & Injury Alignment',
  e09ForensicsConsistencyValue:
    'Failure signatures match prior high-risk ticket E09-A and injury pattern',
  e09ForensicsVerifiedBannerTitle: 'Independent Accident Chain Corroborated',
  e09ForensicsVerifiedBannerBody:
    'Cross-checking E05-B / E10-B runtime logs with E10-A/E10-B dual-tier audits confirms the 20:52 electrical fault and panel fracture occurred during the independent automated task, with no causal contribution from unexecuted request R-8841.',
  e09ForensicsPendingNotice:
    'Verification notice: this report records objective component traces, timing window, and injury alignment only—it does not independently rule on external requests. Cross-check against automated task logs and both audit tiers.',
  e09ForensicsSafetyNote:
    'Safety & scope boundary: summarizes fictional physical traces and failure signatures only, with zero real-world hazard parameters, wiring diagrams, or operational instructions.',
  e09ForensicsPinAction: 'Pin Engineering Forensics (E09-B v1) to Comparison',
  e09ForensicsPinnedTag: 'Pinned (E09-B v1)',
  e09ForensicsOpenWorkOrderAction: 'Cross-Check Prior Risk Ticket (E09-A)',
  e09ForensicsOpenAutoTaskAction: 'Inspect Automated Task Log (E05-B)',
  e09ForensicsOpenDeviceAuditAction: 'Inspect Local Device Audit (E10-B)',
  e09ForensicsOpenMgmtAuditAction: 'Inspect Management Audit (E10-A)',

  // Task 12 — Dual-Layer Digital Forensics Audit Module (E10-A / E10-B) & Endgame Fact Chain
  forensicsAuditHeading: 'Dual-Layer Digital Forensics Audit Bench',
  forensicsAuditSubtitle:
    'Management-tier view (E10-A) vs. local device-tier raw log (E10-B) · Calibrated clock · Accessible prior to confession',
  forensicsAuditClockTag: 'Calibrated Clock · 20:49–20:52',
  forensicsAuditSearchLabel: 'Search time, source, event ID, or status',
  forensicsAuditSearchPlaceholder: 'Search R-8841, 20:51, Accepted, Not Executed…',
  forensicsAuditTierFilterLabel: 'Filter by record source',
  forensicsAuditTierAll: 'All Sources',
  forensicsAuditTierMgmt: 'Management (E10-A)',
  forensicsAuditTierDevice: 'Local Device (E10-B)',
  forensicsAuditEventFilterLabel: 'Filter by event ID',
  forensicsAuditEventAll: 'All Events',
  forensicsAuditEventAutoEnv: 'Auto Env Task',
  forensicsAuditEventOccupancy: 'Occupancy Check',
  forensicsAuditTimeFilterLabel: 'Filter by timestamp',
  forensicsAuditTimeAll: 'All Times',
  forensicsAuditViewUnified: 'Unified Log Table',
  forensicsAuditViewSideBySide: 'R-8841 Side-by-Side',
  forensicsAuditColTime: 'Time',
  forensicsAuditColSource: 'Source',
  forensicsAuditColEventId: 'Event ID',
  forensicsAuditColEvent: 'Event',
  forensicsAuditColStatus: 'Status',
  forensicsAuditColDelayed: 'Delayed Exec',
  forensicsAuditEmpty: 'No audit records match the current search or filters.',
  forensicsAuditSideBySideHeading:
    'Shared Event R-8841 · Management vs. Device Inspection',
  forensicsAuditSideBySideHint:
    'Compare the exact same event ID, timestamp, source tier, and status wording directly to judge whether Accepted equals Executed.',
  forensicsAuditMgmtColumnHeading: 'Management Audit (E10-A)',
  forensicsAuditDeviceColumnHeading: 'Local Device Audit (E10-B)',
  forensicsAuditVerifyHeading: 'Key Field Verification Check',
  forensicsAuditVerifyMgmtStatusLabel: 'Management-tier status',
  forensicsAuditVerifyDeviceStatusLabel: 'Device-tier execution status',
  forensicsAuditVerifyDelayedLabel: 'Device delayed execution',
  forensicsAuditVerifySourceLabel: 'Matched source tiers',
  forensicsAuditVerifyClockLabel: 'Clock basis',
  forensicsAuditVerifyPrompt:
    'Verification prompt: if the same event ID shows conflicting states across tiers, pin both audit records to the comparison rail and submit your judgment manually.',
  forensicsAuditVerifiedTitle: 'Core Digital Forensics Discrepancy Verified (R-8841)',
  forensicsAuditVerifiedBody:
    'Management logged only “Accepted,” while the device confirmed R-8841 was “Not Executed / Terminated” under exclusive automated-task control with zero delayed execution. Intent, attempt, and actual outcome remain distinct—independent engineering forensics are still required for cause of death.',
  forensicsAuditPinMgmtAction: 'Pin Management Audit (E10-A v1)',
  forensicsAuditPinMgmtDone: 'Pinned (E10-A v1)',
  forensicsAuditPinDeviceAction: 'Pin Device Audit (E10-B v1)',
  forensicsAuditPinDeviceDone: 'Pinned (E10-B v1)',
  forensicsAuditOpenAutoTaskAction: 'Inspect Automated Task Log (E05-B)',
  forensicsAuditOpenForensicsAction: 'Inspect Engineering Forensics (E09-B)',
  forensicsAuditFictionNote:
    'Safety note: all logs and event IDs are strictly fictional client-side data—no real device interfaces, hardware commands, or hazard parameters are connected or represented.',
  forensicsAuditDelayedNone: 'None (0)',
  forensicsAuditDelayedNA: '—',

  endgameHeading: 'Endgame Fact-Chain Readiness',
  endgameProgressLabel: 'Verified Chains',
  endgameReadyTitle: 'Full True-Ending Report Criteria Met',
  endgameReadyBody:
    'All four required fact chains and cited evidence versions are established. Proceed to the closing report to record your conclusions and attach citations.',
  endgameIncompleteTitle: 'True-Ending Report Criteria Not Yet Complete',
  endgameIncompleteBody:
    'Resolving a single deduction advances only its corresponding pillar; remaining fact chains and required evidence versions must still be verified.',
  endgamePillarDoneTag: 'Verified',
  endgamePillarPendingTag: 'Pending',

  e10CompanionBarLabel: 'E10 Package Quick Switch',
  e10CompanionMgmtTab: 'E10-A · Management Audit',
  e10CompanionDeviceTab: 'E10-B · Local Device Audit',
  e10CompanionInterviewTab: 'E10-C · CEO Interview',
  e10CompanionScopeHint:
    'Both management-tier and local device-tier logs remain directly accessible at this stage without waiting for later transcripts.',

  ceoInterviewHeading: 'CEO Daniel Reed Interview Room',
  ceoInterviewSubtitle:
    'Fixed-script branching inquiry · Examine the 20:50 lookup, prior risk receipt, and subsequent statements (100% client-side)',
  ceoInterviewPhaseInitial: 'Initial Interview · v1',
  ceoInterviewPhaseT07: 'Confrontation & Confession · v2',
  ceoInterviewTopicsHeading: 'Inquiry Topics & Follow-Ups',
  ceoInterviewSpeakerDaniel: 'Daniel Reed · Co-Founder & CEO',
  ceoInterviewPortraitTag: 'Official Portrait',
  ceoInterviewT07Banner:
    'Confession statement (v2) filed separately: Daniel admits submitting unauthorized hazardous request R-8841 at 20:51 amid core IP conflict and prior risk awareness, believing he caused the death. Initial interview v1 remains intact.',
  ceoInterviewT07Caution:
    'Verification caution: a sincere confession proves motive, intent, attempt, and subjective belief — never objective causation. Stage 5 is now open; keep checking management (E10-A), local device (E10-B), and engineering forensics (E09-B).',
  ceoInterviewCompareV1V2Action: 'Compare v1 vs. v2 Statements',
  ceoInterviewOpenMgmtAuditAction: 'Inspect Management Audit (E10-A)',
  ceoInterviewOpenDeviceAuditAction: 'Verify Device-Tier Audit (E10-B)',
  ceoInterviewOpenForensicsAction: 'Inspect Engineering Forensics (E09-B)',
  ceoInterviewOpenDanielProfileAction: 'Open Daniel Reed Dossier',
  ceoInterviewPinnedVersionTag: 'Statement Version Pinned',

  // Task 13 — Structured Closing Report, Citations, Four Endings & History
  workbenchViewReport: 'Closing Report',
  tabReport: 'Report',
  endgameOpenReportAction: 'Open Closing Report',
  endgameCitationsReadyTag: 'Report citations ready',
  endgameCitationsPendingTag: 'Report citations pending',
  endgameFactReadyLabel: 'Investigation Facts',
  endgameCitationStatusLabel: 'Report Citations',

  reportHeading: 'Structured Closing Report',
  reportSubtitle:
    'Record independent conclusions on the nature of death and each person’s conduct, and actively cite specific unlocked archive versions.',
  reportBoundaryNote:
    'All selections start blank. Unlocked records are never cited automatically. Report evaluation and version history stay strictly in-memory for this session.',
  reportStepFill: 'Fill',
  reportStepCheck: 'Check',
  reportStepPreview: 'Preview',
  reportBackToInvestigationAction: 'Return to Investigation (Keep Draft)',
  reportBackToEditAction: 'Back to Edit',
  reportGoToCheckAction: 'Check Completeness',
  reportGoToPreviewAction: 'Proceed to Preview',
  reportSubmitAction: 'Confirm & Submit Report',
  reportVersionPrefix: 'Report Version',
  reportUnselectedTag: 'Unselected',
  reportChoiceYes: 'Yes',
  reportChoiceNo: 'No',

  reportDeathNatureHeading: '1. Nature of Death',
  reportDeathNatureHint:
    'Select the conclusion that best matches the evidence you have verified.',
  reportDeathNatureHomicide: 'Intentional Homicide',
  reportDeathNatureAccident: 'Accidental Death',
  reportDeathNatureInsufficient: 'Insufficient Evidence',

  reportCeoHeading: '2. CEO Daniel Reed',
  reportCeoHasIntentLabel: 'Had criminal intent',
  reportCeoCommittedAttemptLabel: 'Committed a criminal attempt',
  reportCeoCausedDeathLabel: 'Actually caused the death',

  reportPartnerHeading: '3. Partner Robin Hale',
  reportPartnerIsFirstResponderLabel: 'Was the first finder on scene',
  reportPartnerConcealedLabel: 'Concealed the visit or altered the scene',
  reportPartnerCausedDeathLabel: 'Caused the death',

  reportLawyerHeading: '4. Lawyer Elliot Shaw',
  reportLawyerLeakedLabel: 'Disclosed private information',
  reportLawyerKnewIntentLabel: 'Knew of any criminal intent',
  reportLawyerCausedDeathLabel: 'Caused the death',

  reportCitationsHeading: '5. Evidence Citations',
  reportCitationsSubtitle:
    'Cite specific unlocked records and historical versions. Check both the record code and version ID before adding.',
  reportUnlockedCountLabel: 'Unlocked Records',
  reportCitedCountLabel: 'Actively Cited',
  reportSelectItemLabel: 'Unlocked Record',
  reportSelectVersionLabel: 'Unlocked Version',
  reportAddCitationAction: 'Add Citation',
  reportClearCitationsAction: 'Clear Citations',
  reportLocateCitationAction: 'Locate Source',
  reportRemoveCitationAction: 'Remove',
  reportCitationsEmpty:
    'No citations added yet. Unlocked evidence is not automatically attached to the report.',
  reportCitationAddedNotice: 'Added the selected record version to your citations.',
  reportCitationRemovedNotice: 'Removed the citation from your report draft.',
  reportCitationDuplicateNotice: 'That record and version are already cited.',
  reportCitationInvalidNotice:
    'Only existing, currently unlocked records and versions can be cited.',

  reportCheckHeading: 'Pre-Submission Structural Check',
  reportCheckCompleteTitle: 'Report Structure Complete',
  reportCheckCompleteBody:
    'Every conclusion field has been selected and valid unlocked citations are attached. This check confirms completeness only—it does not grade correctness.',
  reportCheckIncompleteTitle: 'Incomplete Structural Fields',
  reportCheckIncompleteBody:
    'Complete all unselected fields and attach at least one valid unlocked citation before previewing and submitting.',
  reportCheckMissingFieldsLabel: 'Unselected Fields',
  reportCheckNoCitationsWarning: 'No evidence citations are attached yet.',
  reportCheckInvalidCitationWarning:
    'One or more cited entries are invalid or locked. Remove them to proceed.',
  reportCheckDisclaimerNote:
    'Note: structural checking verifies form completeness only and never reveals case answers or required citation lists.',

  reportPreviewHeading: 'Closing Report Preview',
  reportPreviewSubtitle:
    'Review your ten selected conclusions and attached citations before submitting.',
  reportPreviewConclusionsHeading: 'Proposed Conclusions',
  reportPreviewCitationsHeading: 'Attached Evidence Citations',
  reportPreviewSubmitCaution:
    'An immutable session snapshot is captured before submission. If evidence is insufficient or an ending is flawed, you may return prior to submission and investigate further.',

  reportInsufficientHeading:
    'Insufficient Evidence — Continue Investigation (Not a Formal Ending)',
  reportInsufficientReasonDeathMarked:
    'You marked the nature of death as Insufficient Evidence.',
  reportInsufficientReasonNoCitations: 'No evidence versions were cited in the report.',
  reportInsufficientReasonInvalidCitation:
    'The report contains an invalid or locked evidence citation.',
  reportInsufficientReasonVerdictUnmatched:
    'This combination of conclusions does not match any verifiable closing direction.',
  reportInsufficientReasonMissingDeductions:
    'Key deduction steps required to support this conclusion have not yet been completed.',
  reportInsufficientReasonMissingEvidence:
    'Required records or versions needed for this conclusion are not yet unlocked.',
  reportInsufficientReasonMissingCitations:
    'One or more unlocked key records are missing from this report’s active citations.',
  reportInsufficientReasonVersionMismatch:
    'A cited record uses a historical version that does not match what this conclusion requires.',

  reportHistoryHeading: 'Report Version History',
  reportHistoryEmpty: 'No closing reports have been submitted in this session yet.',
  reportHistoryStatusInsufficient: 'Insufficient (Unclosed)',
  reportHistoryStatusFalseEnding: 'False Closing Direction',
  reportHistoryStatusTrueEnding: 'Truth Verified',
  reportHistoryCitationsSuffix: 'citations',
  reportHistoryViewSnapshotNote:
    'All report versions and pre-submission snapshots remain in memory for this session only.',

  reportRestartAction: 'Restart Case',
  reportRestartConfirmTitle: 'Reset current session progress?',
  reportRestartConfirmBody:
    'Restarting clears unlocked archives, deduction progress, your personal deduction notes, your closing report draft, and all report history for this session. This cannot be undone.',
  reportRestartConfirmAction: 'Confirm Restart',
  reportRestartCancelAction: 'Cancel',

  endingFalseKicker: 'Closing Report Review · Reasoning Warning',
  endingTrueKicker: 'Truth Verified · Formal Closing Record',
  endingTruePathConfessionLabel:
    'Path: Continued investigation after confession and verified objective evidence',
  endingTruePathObjectiveLabel:
    'Path: Verified strictly via objective evidence without a confession statement',
  endingSubmittedVerdictHeading: 'Submitted Conclusions',
  endingSubmittedCitationsHeading: 'Cited Evidence Versions',
  endingTimelineHeading: 'Verified Event Timeline',
  endingGuidanceHeading: 'Review Guidance',
  endingReturnToSnapshotAction: 'Return Before Submission',
  endingReturnToReportAction: 'Return to Report Draft',
  endingViewHistoryAction: 'View Report History',
  endingShareCardHeading: 'Spoiler-Free Summary',
  endingShareCardNote:
    'This summary excludes the true cause of death, hidden personal details, and twist answers.',
  endingDynamicTracksHeading: 'Progress-Aware Verification Breakdown',
  endingTrackStatusLocked: 'Locked',
  endingTrackStatusUnread: 'Unread',
  endingTrackStatusPendingDeduction: 'Read · Cross-Check Pending',
  endingTrackStatusContradiction: 'Contradicts Verified Facts',

  // Task 14 — Interactive Timeline (spoiler-safe, unified data source)
  workbenchViewTimeline: 'Timeline',
  tabTimeline: 'Timeline',
  timelineHeading: 'Interactive Case Timeline',
  timelineSubtitle:
    'Displays only unlocked events and evolving interpretations. Filter, compare two events, and jump directly to specific evidence versions.',
  timelineClockNote: 'Clock basis: Incident-Day Local Time (Calibrated Clock)',
  timelineVisibleCountLabel: 'Visible Events',
  timelineVerifiedCountLabel: 'Verified Facts / Conclusions',
  timelineTestimonyCountLabel: 'Testimonies Received',
  timelinePendingCountLabel: 'Pending / Hypotheses',
  timelineFilterHeading: 'Filter Timeline',
  timelineFilterCharacterLabel: 'Character',
  timelineFilterTypeLabel: 'Event Type',
  timelineFilterSourceLabel: 'Evidence Source',
  timelineFilterTimeLabel: 'Time Window',
  timelineFilterSearchLabel: 'Search Visible Records',
  timelineFilterSearchPlaceholder: 'Search time, source, or known notes',
  timelineFilterAllLabel: 'All',
  timelineFilterResetAction: 'Reset Filters',
  timelineTypeForensicEstimate: 'Forensic Estimate',
  timelineTimeRangePending: 'Time Pending Verification',
  timelineTimeExactLabel: 'Exact Time',
  timelineTimeApproxLabel: 'Approximate Time',
  timelineTimeIntervalLabel: 'Time Interval',
  timelineTimeForensicEstimateLabel: 'Forensic Estimate Interval',
  timelineTimePendingLabel: 'Time Pending Verification',
  timelineTimePendingShortLabel: 'Pending',
  timelineUpdatedTag: 'Updated (original preserved)',
  timelineDeathPrecedenceVerifiedTag: 'Independently Verified: Death Preceded Arrival',
  timelineDeathPrecedencePendingTag: 'Death Precedence Pending Verification',
  timelineHistoryShowAction: 'View Original & Evolution',
  timelineHistoryHideAction: 'Hide Evolution',
  timelineHistoryHeading: 'Original Record & Interpretation History',
  timelineSupportingHeading: 'Unlocked Evidence Versions (Click to Locate)',
  timelineOpenEvidenceAction: 'Open',
  timelineRecordNoteAction: 'Record in Notes',
  timelineCompareAddAction: 'Compare',
  timelineCompareSelectedAction: 'Selected',
  timelineCompareClearAction: 'Clear Comparison',
  timelineCompareHeading: 'Two-Event Comparison',
  timelineComparePromptEmpty:
    'Select any two visible events to inspect chronological order, precision limits, and source contrasts.',
  timelineComparePromptOne: '1 event selected. Choose 1 more visible event to compare.',
  timelineCompareRelationBefore: 'Event A precedes Event B',
  timelineCompareRelationAfter: 'Event A follows Event B',
  timelineCompareRelationSame: 'Simultaneous timestamps',
  timelineCompareRelationOverlap: 'Overlapping time intervals',
  timelineCompareRelationPending: 'Includes unverified time — strict order unavailable',
  timelineCompareMinuteDeltaLabel: 'Gap Reference',
  timelineCompareMinutesUnit: 'min',
  timelineComparePrecisionWarning:
    'Precision caution: at least one event uses an approximate time or estimated interval—do not treat it as an exact log timestamp.',
  timelineCompareEpistemicContrastWarning:
    'Source caution: comparing witness testimony against non-testimony records—verify alignment independently.',
  timelineCompareSharedEvidenceLabel: 'Shared Evidence',
  timelineCompareSharedCharactersLabel: 'Shared Characters',
  timelineCompareNoneTag: 'None',
  timelineCompareBoundaryNote:
    'Boundary: event comparison only displays timing and source relationships. It never triggers T01–T11 automatically or makes judgments for you. Jump to evidence versions to submit formal deductions manually.',
  timelineEmptyTitle: 'No visible events match your current filters',
  timelineEmptyBody: 'Try resetting one or more filters or clearing your search query.',
  timelineBackToEvidenceAction: 'Return to Evidence',
  timelineOpenReportAction: 'Open Closing Report',
  timelineAxisLabel: 'Calibrated Horizontal Timeline Overview',
  timelineAxisPendingLabel: 'Pending Timestamp Events',
  timelineTestimonyCaution:
    'Caution: this entry relies on witness testimony rather than standalone objective proof; obtaining a statement does not prove every claim.',
  timelineForensicCaution:
    'Caution: a forensic estimate interval represents a possible window, not an exact minute timestamp.',
  timelinePendingCaution:
    'Caution: unlocked records do not yet establish a precise time for this event; no premature time is inferred.',

  // Fix B — Version-granular read status labels
  recordNewVersionUnreadTag: 'New version unread',
  versionReadTag: 'Read',
  versionUnreadTag: 'Unread',

  // Task 15 — Dynamic Character Relationships & Deduction Notes
  workbenchViewNotes: 'Notes',
  tabNotes: 'Notes',
  charactersSubViewGraph: 'Relationship Map',
  charactersSubViewDossier: 'Character Dossier',
  relGraphHeading: 'Case Relationship Board',
  relGraphSubtitle:
    'Shows only public or evidence-unlocked links. Select a person for their dossier or a line for source versions. Player-authored relationship hypotheses appear separately as dashed lines.',
  relLegendConfirmedFact: 'Objective Evidence Link',
  relLegendTestimony: 'Witness Testimony Link',
  relLegendHypothesis: 'Player Hypothesis (Dashed)',
  relEdgeSelectPrompt:
    'Select any character or link to inspect profiles, supporting versions, and knowledge boundaries.',
  relListHeading: 'Visible Relationships',
  relEmptyList: 'No further relationships currently visible.',
  relDetailHeading: 'Selected Relationship',
  relDetailSourcesHeading: 'Supporting Evidence Versions',
  relDetailPublicBaselineNote:
    'Public dossier baseline (no additional unlocked evidence versions linked yet).',
  relDetailOpenNoteAction: 'View Source Note',
  relDetailOpenCharacterAction: 'Open Dossier',
  relDetailOpenInterviewAction: 'Open Interview',
  relCreateHypothesisForCharAction: 'Add Deduction Note',
  relPublicStatusTag: 'Public Info',
  relUnlockedPrivateStatusTag: 'Unlocked Private State',
  relPlayerHypothesisTag: 'Player Hypothesis (Unverified)',
  relKnowledgeLimitsLabel: 'Knowledge Boundaries',
  relGenuineMarriageNote:
    'Genuine marriage; not involved in company operations or technical matters.',
  relNoHoverNote:
    'Tap or click characters and relationship rows directly on mobile or keyboard — no hover required.',

  notesHeading: 'Deduction Notes & Verified Facts',
  notesSubtitle:
    'Record observations, open questions, and relationship hypotheses. Your personal notes are strictly separated from system-verified facts.',
  notesLocalBoundaryNote:
    'Privacy & deduction boundary: free text stays strictly in-memory as plain text for this session. No AI, no uploads, no permanent storage, and no automatic promotion to formal conclusions.',
  notesPlayerSectionHeading: '1. Player Notes (Personal / Unverified)',
  notesSystemSectionHeading: '2. System Records (Read-Only, Formal Deductions)',
  notesSystemSectionNote:
    'Unlocked solely via formal evidence cross-checks; never auto-filled into your personal notes.',
  notesNewAction: 'New Note',
  notesEditAction: 'Edit',
  notesDeleteAction: 'Delete',
  notesDeleteConfirmAction: 'Confirm Delete',
  notesSaveAction: 'Save Note',
  notesCancelAction: 'Cancel',
  notesFormHeadingNew: 'New Deduction Note',
  notesFormHeadingEdit: 'Edit Deduction Note',
  notesTitleLabel: 'Title',
  notesTitlePlaceholder: 'e.g. Timing discrepancy or possible link to verify',
  notesKindLabel: 'Note Type',
  notesBodyLabel: 'Content (Plain Text)',
  notesBodyPlaceholder: 'Write your observation, question, or hypothesis…',
  notesCitationsLabel: 'Cite Unlocked Evidence Versions',
  notesCitationsAddAction: 'Add Citation',
  notesCitationsEmpty: 'No evidence versions cited yet.',
  notesCharactersLabel: 'Link Known Characters',
  notesTimelineLabel: 'Link Visible Timeline Events',
  notesKindHypothesis: 'Hypothesis',
  notesKindRelationshipHypothesis: 'Relationship Hypothesis',
  notesKindObservation: 'Observation',
  notesKindOpenQuestion: 'Open Question',
  notesRelHypothesisHint:
    'Note: explicitly pick two distinct endpoints for the dashed line on the Relationship Board. Any additional linked characters stay as note references without auto-connecting or being ignored.',
  notesFilterHeading: 'Filter Notes',
  notesFilterKindLabel: 'Type',
  notesFilterCharacterLabel: 'Character',
  notesFilterSearchLabel: 'Search Notes',
  notesFilterSearchPlaceholder: 'Search title, body, record code, or event ID',
  notesFilterResetAction: 'Reset Filters',
  notesEmptyTitle: 'No matching personal notes',
  notesEmptyBody:
    'Select “New Note” to record observations or unverified relationship hypotheses.',
  notesPlayerTag: 'Player Note',
  notesViewOnGraphAction: 'View on Relationship Map',
  notesViewOnTimelineAction: 'View on Timeline',
  notesViewEvidenceAction: 'Open Version',
  notesSystemFactsHeading: 'Verified Objective Facts',
  notesSystemConclusionsHeading: 'Established Final Conclusions',
  notesSystemTestimoniesHeading: 'Testimonies Received (Not Objective Facts)',
  notesSystemHypothesesHeading: 'Pending System Hypotheses',
  notesSystemEmptyGroup: 'None recorded yet.',
  notesBackToEvidenceAction: 'Return to Evidence',
  notesOpenCharactersAction: 'Open Relationships',
  notesOpenReportAction: 'Open Closing Report',

  // Task 15 legacy fixes — unsaved draft prompts & explicit relationship endpoints
  notesUnsavedDiscardTitle: 'Unsaved note changes',
  notesUnsavedDiscardBody:
    'Your current draft has unsaved changes. Discard and proceed, or keep editing your draft.',
  notesUnsavedDiscardConfirm: 'Discard & Proceed',
  notesUnsavedKeepEditing: 'Keep Draft',
  notesRelEndpointFromLabel: 'Line Endpoint A',
  notesRelEndpointToLabel: 'Line Endpoint B',
  notesRelEndpointUnselected: 'Select character',
  notesRelEndpointSameError:
    'Both relationship endpoints must be distinct characters. Please choose another.',
  notesRelEndpointSummaryLabel: 'Hypothesis Line Endpoints',
  notesRelEndpointMissingWarning:
    'Multiple characters are linked without explicit endpoints, so the graph will not guess which two to connect. Edit the note to select both endpoints.',
  notesRelEndpointBadge: 'Endpoint',
  notesRelRefCharactersLabel: 'Additional References',
  notesRelRefCharactersHint: '(Note references only — not auto-connected)',

  // Task 17 — Onboarding Tutorial & Three-Tier Progressive Hints
  tutorialReplayAction: 'Tutorial',
  tutorialAriaLabel: 'Investigation Tutorial Guide',
  tutorialStepPrefix: 'Step',
  tutorialObservedTag: 'Tried',
  tutorialPrevAction: 'Previous',
  tutorialNextAction: 'Next',
  tutorialFinishAction: 'Done',
  tutorialSkipAction: 'Skip Tutorial',
  tutorialReplayNote:
    'Reopening the tutorial never resets case progress; replaying does not force it again.',

  hintsToggleOpenAction: 'Hints',
  hintsToggleCloseAction: 'Hide Hints',
  hintsAriaLabel: 'Progressive Three-Tier Hints',
  hintsHeading: 'Optional Hints (Collapsed by Default)',
  hintsSubtitle:
    'Hints expand tier by tier only when requested. No limits, no timers, no penalties, and never submits answers for you.',
  hintsBoundaryNote:
    'Generated dynamically from unlocked records and local rules only. Never reveals locked IDs, secrets, or future endings.',
  hintsDirectionsLabel: 'Available Investigation Directions',
  hintsIndependentTag: 'Independent',
  hintsRevealTier1Action: 'Reveal Tier 1 (Direction)',
  hintsRevealTier2Action: 'Reveal Tier 2 (Fields & Timing)',
  hintsRevealTier3Action: 'Reveal Tier 3 (Pair to Try)',
  hintsAllTiersShownNote:
    'All three tiers are shown for this direction. Choose a claim and submit manually in the Comparison Rail.',
  hintsEmptyTitle: 'No further unresolved hint directions right now',
  hintsEmptyBody:
    'All contradictions available from currently unlocked evidence are resolved. Check new files, the timeline, or the closing report.',
  hintsDisableAction: 'Disable Hints',
  hintsDisabledNotice:
    'Hints are disabled. No story guidance is shown. You can re-enable them anytime.',
  hintsReenableAction: 'Enable Hints',
  hintsNoLimitNote:
    'Unlimited requests · No cooldown · Hints never count as evidence or ending proof',
};
