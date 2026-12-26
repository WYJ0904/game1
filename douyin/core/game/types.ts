import type {
  AssetId,
  CaseContentPack,
  CeoInterviewTopicId,
  EvidenceItemId,
  LawyerInterviewTopicId,
  PartnerInterviewTopicId,
} from '@/content';
import type {
  FirstHalfActId,
  FirstHalfSceneFindings,
} from '@/modules/firstHalf/handoffContract';
import type { InvestigationWorkbenchState } from '@/modules/workbench/types';
import type { Locale } from '@/modules/i18n/types';
import type { Board, Findings, Theory } from '@/pages/forensics/investigation';
import type { Verdict } from '@/pages/forensics/caseBridge';
import type { Rect } from '../canvasUi';

export type EditionMode = 'portrait' | 'landscape';
export type ForensicsViewId =
  'opening' | 'interview' | 'timeline' | 'audit' | 'chain' | 'truth';
export type ToolsTabId = 'archive' | 'characters' | 'timeline' | 'notes' | 'hints';
export type ActiveSurface = 'first_half' | 'forensics' | 'report';

export interface HostSafeRect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface GameHostApp {
  readonly W: number;
  readonly H: number;
  readonly font: string;
  readonly edition?: EditionMode;
  readonly safe: HostSafeRect;
  readonly box: HostSafeRect | null;
  applyDesignTransform: (ctx: CanvasRenderingContext2D) => void;
  invalidate: () => void;
}

export interface HitRegion {
  readonly id: string;
  readonly rect: Rect;
  readonly onTap: () => void;
  readonly sticky?: boolean;
}

export interface ToastNotice {
  readonly kind: 'neutral' | 'success' | 'error';
  readonly title: string;
  readonly body: string;
}

export interface CctvViewState {
  frameIndex: number;
  zoom: 1 | 2 | 3;
  panX: number;
  panY: number;
  autoStep: boolean;
  transcriptExpanded: boolean;
  markArmed: boolean;
}

export interface GameSessionView {
  surface: ActiveSurface;
  act: FirstHalfActId;
  forensicsView: ForensicsViewId;
  locale: Locale;
  // First-half scene states
  openingBeat: number;
  selectedZone: 'desk' | 'glass' | 'position' | 'elevator';
  sortAnswers: Record<string, 'fact' | 'hypothesis'>;
  sortSubmitted: boolean;
  cctvCompareMode: boolean;
  cctvActiveSide: 'E03-A' | 'E03-B';
  cctvA: CctvViewState;
  cctvB: CctvViewState;
  robinAsked: PartnerInterviewTopicId[];
  robinTopic: PartnerInterviewTopicId;
  robinPortrait: 'public' | 'private';
  robinPresentItem: EvidenceItemId | null;
  robinTrayOpen: boolean;
  elliotAsked: LawyerInterviewTopicId[];
  elliotTopic: LawyerInterviewTopicId;
  elliotPresentOpen: boolean;
  danielAsked: CeoInterviewTopicId[];
  danielTopic: CeoInterviewTopicId;
  medicalRuleSelected: string | null;
  // Second-half forensics states
  theory: Theory | 'open' | null;
  presetTheoryNoteId: string;
  board: Board;
  selectedFragment: string | null;
  auditQuery: string;
  auditEarlyView: boolean;
  auditFrom: string | null;
  auditTo: string | null;
  findings: Findings;
  draftVerdict: Verdict | null;
  excludedCitations: Record<string, boolean>;
  confirmRestart: boolean;
  // Auxiliary tools drawer
  toolsOpen: boolean;
  toolsTab: ToolsTabId;
  readerItemId: EvidenceItemId | null;
  readerVersionId: string | null;
  selectedNoteTemplateId: string;
  selectedNoteChars: string[];
  // Transient banner
  notice: ToastNotice | null;
  // Scene findings persisted with first-half handoff contract
  sceneFindings: FirstHalfSceneFindings;
  // Real Case 001 workbench state
  state: InvestigationWorkbenchState;
  // Media cache helpers
  pack: CaseContentPack;
}

export interface RenderFrameContext {
  readonly ctx: CanvasRenderingContext2D;
  readonly view: GameSessionView;
  readonly host: GameHostApp;
  readonly edition: EditionMode;
  readonly viewport: Rect;
  readonly scrollY: number;
  readonly addHit: (id: string, rect: Rect, onTap: () => void, sticky?: boolean) => void;
  readonly getImage: (src: string) => {
    status: 'loading' | 'loaded' | 'error';
    image: HTMLImageElement | null;
  };
  readonly retryImage: (src: string) => void;
  readonly actions: GameActions;
  readonly registerCctvRect: (id: 'E03-A' | 'E03-B', rect: Rect) => void;
  readonly getPortraitSrc: (assetId: AssetId) => string | null;
}

export interface GameActions {
  setAct: (act: FirstHalfActId) => void;
  setOpeningBeat: (index: number) => void;
  enterCrimeScene: () => void;
  selectZone: (zone: 'desk' | 'glass' | 'position' | 'elevator') => void;
  answerSort: (statementId: string, kind: 'fact' | 'hypothesis') => void;
  submitSortCheck: () => void;
  setCctvFrame: (id: 'E03-A' | 'E03-B', idx: number) => void;
  stepCctvFrame: (id: 'E03-A' | 'E03-B', delta: number) => void;
  cycleCctvZoom: (id: 'E03-A' | 'E03-B') => void;
  toggleCctvAutoStep: () => void;
  toggleCctvTranscript: (id: 'E03-A' | 'E03-B') => void;
  toggleCctvCompare: () => void;
  setCctvActiveSide: (id: 'E03-A' | 'E03-B') => void;
  markCctvIdentityHypothesis: () => void;
  syncCctvLog: () => void;
  selectRobinTopic: (id: PartnerInterviewTopicId) => void;
  toggleRobinPortrait: () => void;
  toggleRobinTray: () => void;
  selectRobinEvidence: (id: EvidenceItemId) => void;
  presentRobinEvidence: () => void;
  selectTelemetryPoint: (id: 'CP-2040' | 'CP-2043' | 'CP-2047' | 'CP-2052') => void;
  linkTelemetrySpike: () => void;
  matchMedicalRule: (ruleId: string) => void;
  requestDeathReview: () => void;
  toggleLegalOverlap: () => void;
  selectElliotTopic: (id: LawyerInterviewTopicId) => void;
  confrontElliot: () => void;
  toggleMaintenanceReceipt: () => void;
  fileMotiveAndConfession: () => void;
  enterForensics: (early?: boolean) => void;
  exitForensicsToFirstHalf: () => void;
  setForensicsView: (view: ForensicsViewId) => void;
  chooseTheory: (lead: Theory | 'open') => void;
  choosePresetTheoryNote: (presetId: string) => void;
  selectBoardFragment: (fragId: string | null) => void;
  placeBoardFragment: (slot: string) => void;
  setBoardTiming: (val: 'signal' | 'v1' | 'v2') => void;
  setBoardArrival: (val: 'reservation' | 'testimony' | 'elevator') => void;
  verifyBoard: () => void;
  selectDanielTopic: (id: CeoInterviewTopicId) => void;
  confrontDaniel: () => void;
  setAuditQuery: (q: string) => void;
  inspectAuditEntry: (key: string) => void;
  markAuditTime: (time: string) => void;
  toggleEarlyAuditView: () => void;
  openReport: (verdict: Verdict) => void;
  closeReport: () => void;
  toggleCitationExcluded: (key: string) => void;
  submitReport: () => void;
  rollbackEnding: () => void;
  restartCase: () => void;
  toggleTools: (tab?: ToolsTabId) => void;
  setToolsTab: (tab: ToolsTabId) => void;
  selectReaderItem: (itemId: EvidenceItemId, versionId?: string) => void;
  selectNoteTemplate: (id: string) => void;
  toggleNoteChar: (charId: string) => void;
  savePresetNote: () => void;
  deleteNote: (noteId: string) => void;
  revealNextHint: (triggerId: string) => void;
  toggleLocale: () => void;
  clearNotice: () => void;
}
