import {
  CASE_001_CONTENT_PACK,
  versionKey,
  type CaseContentPack,
  type DeathNatureChoice,
  type EvidenceCitation,
} from '@/content';
import type { CharacterId, EndingId } from '@/content/schema';
import {
  DEDUCTION_PROPOSITIONS,
  deriveEpistemicBoard,
  evaluateEndgameFactChain,
} from '@/modules/deduction';
import { TUTORIAL_STEPS, getEligibleHintTargets } from '@/modules/guidance';
import { enUS } from '@/modules/i18n/messages/en-US';
import { zhCN } from '@/modules/i18n/messages/zh-CN';
import type { LocalizedText, Locale } from '@/modules/i18n/types';
import {
  MAX_PINNED_EVIDENCE,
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
  setMobileTab,
  setOpeningBeat,
  setPackageFilter,
  setPartnerPortraitVariant,
  setTimelineFilters,
  setWorkbenchHintsEnabled,
  setWorkbenchHintsPanelOpen,
  skipWorkbenchTutorial,
  submitWorkbenchDeduction,
  togglePinEvidence,
  toggleTimelineCompareEvent,
  toggleTimelineHistoryEvent,
} from '@/modules/workbench/state';
import {
  filterVisibleEvidencePackages,
  getCurrentStage,
  getVisibleCeoInterviewNodes,
  getVisibleCharacters,
  getVisibleEvidenceItemDetail,
  getVisibleEvidenceItems,
  getVisibleEvidencePackages,
  getVisibleLawyerInterviewNodes,
  getVisiblePartnerInterviewNodes,
  isAlexAlternatePortraitUnlocked,
  isRobinAlternatePortraitUnlocked,
  sanitizePlayerText,
} from '@/modules/workbench/selectors';
import {
  addDeductionNote,
  deleteDeductionNote,
  filterDeductionNotes,
  setNotesFilters,
} from '@/modules/workbench/notes';
import {
  addReportCitation,
  checkReportDraftStructure,
  clearReportCitations,
  openClosingReport,
  removeReportCitation,
  returnToPreSubmissionSnapshot,
  setReportDeathNature,
  setReportPersonField,
  setReportStep,
  submitClosingReport,
} from '@/modules/workbench/closingReport';
import {
  compareTimelineEvents,
  projectTimelineEvents,
} from '@/modules/workbench/timeline';
import {
  getCharacterInterviewItemId,
  projectRelationshipGraph,
} from '@/modules/workbench/relationships';
import {
  addExtractedClue,
  archiveMatchedDeduction,
  buildStageMissionBrief,
  createCctvFrameMarkClue,
  createExtractedClueFromOption,
  deriveInvestigationCue,
  getExtractedCluesForVersion,
  getNeutralClueOptionsForVersion,
  hasExtractedClueForVersion,
  removeExtractedClue,
  validateExtractedCluesForTrigger,
  type ArchivedDeduction,
  type ExtractedClue,
} from '@/modules/investigation';
import type {
  DeductionNoteKind,
  InvestigationWorkbenchState,
  WorkbenchMobileTab,
} from '@/modules/workbench/types';
import {
  PALETTE,
  createImageCache,
  drawFloorplanSchematic,
  drawHairline,
  drawImageContain,
  drawImageCover,
  drawPrimaryButton,
  drawTextAction,
  drawTextLines,
  makeFont,
  stripMarkup,
  wrapText,
  type HitEntry,
  type Rect,
} from './canvasUi';
import {
  DOUYIN_CCTV_SPECS,
  DOUYIN_CHARACTER_MEDIA,
  getDouyinRecordMedia,
  isCctvItem,
} from './mediaMap';
import { DOUYIN_NOTE_KIND_LABELS, DOUYIN_PRESET_NOTE_TEMPLATES } from './notePresets';

type DouyinSurface = 'desk' | WorkbenchMobileTab;

const CCTV_INTERVAL_SEC = 1.6;
const TAP_SLOP_DESIGN = 18;
const TAB_ORDER: readonly DouyinSurface[] = [
  'desk',
  'records',
  'reader',
  'comparison',
  'characters',
  'timeline',
  'notes',
  'report',
];

export interface SafeBounds {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface DetailHostApp {
  readonly W: number;
  readonly H: number;
  readonly font: string;
  readonly safe: SafeBounds;
  readonly box: SafeBounds | null;
  applyDesignTransform(ctx: CanvasRenderingContext2D): void;
  invalidate(): void;
  vibrate?(): void;
}

interface CctvUiState {
  autoStepping: boolean;
  timer: number;
  frameIdx: number;
  zoom: 1 | 2 | 3;
  panX: number;
  panY: number;
  compareMode: boolean;
  transcriptOpen: boolean;
}

interface NoteDraftUiState {
  presetId: string;
  selectedCharIds: CharacterId[];
  attachPinned: boolean;
}

interface DragState {
  id: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  startScroll: number;
  moved: boolean;
  panningCctv: boolean;
  startPanX: number;
  startPanY: number;
}

interface PortraitVariantUiState {
  alex: 'public' | 'private';
}

export interface DetailController {
  mount(app: DetailHostApp): void;
  unmount(): void;
  onLayout(): void;
  cancelPress(): void;
  update(dt: number): boolean;
  onPointer(type: string, p: { x: number; y: number }, e: { pointerId?: number }): void;
  render(ctx: CanvasRenderingContext2D): void;
  getState(): InvestigationWorkbenchState;
  getLocale(): Locale;
  getActiveTab(): DouyinSurface;
  getExtractedClues(): Readonly<Record<string, readonly ExtractedClue[]>>;
  getArchivedDeductions(): readonly ArchivedDeduction[];
  getHitIds(): readonly string[];
  tapHit(id: string): boolean;
  forceMediaError(src: string): void;
  retryMedia(src: string): void;
}

export function createDetailController(
  pack: CaseContentPack = CASE_001_CONTENT_PACK,
): DetailController {
  let app: DetailHostApp | null = null;
  let state: InvestigationWorkbenchState = createInitialWorkbenchState(pack);
  let locale: Locale = 'zh-CN';
  let scrollY = 0;
  let maxScrollY = 0;
  let hits: HitEntry[] = [];
  let stickyHits: HitEntry[] = [];
  let viewportRect: Rect = { x: 0, y: 0, w: 720, h: 1200 };
  let cctvViewportRect: Rect | null = null;
  let drag: DragState | null = null;
  let pressedHitId: string | null = null;
  let hintsOpen = false;
  let tutorialOpen = false;
  let reportPickerOpen = false;
  let endingConfirmRestart = false;
  let lastNotice: string | null = null;
  let noticeTimer = 0;
  let portraitVariant: PortraitVariantUiState = { alex: 'public' };
  let activeSurface: DouyinSurface = 'desk';
  let extractedByVersion: Record<string, readonly ExtractedClue[]> = {};
  let archivedDeductions: readonly ArchivedDeduction[] = [];
  let archiveSeq = 0;
  let recentStageAdvanced = false;
  let pinBlockedNotice: string | null = null;
  let clueRelevanceError: string | null = null;
  const frameMarkMode: Record<'E03-A' | 'E03-B', boolean> = {
    'E03-A': false,
    'E03-B': false,
  };
  const scrollByTab: Partial<Record<DouyinSurface, number>> = {};

  const cctvState: Record<'E03-A' | 'E03-B', CctvUiState> = {
    'E03-A': {
      autoStepping: false,
      timer: 0,
      frameIdx: 0,
      zoom: 1,
      panX: 0,
      panY: 0,
      compareMode: false,
      transcriptOpen: false,
    },
    'E03-B': {
      autoStepping: false,
      timer: 0,
      frameIdx: 0,
      zoom: 1,
      panX: 0,
      panY: 0,
      compareMode: false,
      transcriptOpen: false,
    },
  };

  const noteDraft: NoteDraftUiState = {
    presetId: DOUYIN_PRESET_NOTE_TEMPLATES[0]!.id,
    selectedCharIds: [],
    attachPinned: true,
  };

  const imageCache = createImageCache(() => {
    app?.invalidate();
  }, 40);

  function pick(text: LocalizedText): string {
    return stripMarkup(text[locale]);
  }

  function msg() {
    return locale === 'zh-CN' ? zhCN : enUS;
  }

  function fontFamily(): string {
    return app?.font || "'PingFang SC', 'Microsoft YaHei', sans-serif";
  }

  function showNotice(text: string): void {
    lastNotice = text;
    noticeTimer = 3.2;
    app?.invalidate();
  }

  function switchTab(tab: DouyinSurface): void {
    scrollByTab[activeSurface] = scrollY;
    activeSurface = tab;
    if (tab !== 'desk') {
      state = setMobileTab(state, tab);
    }
    if (tab === 'desk' || tab === 'reader' || tab === 'records') {
      recentStageAdvanced = false;
    }
    pinBlockedNotice = null;
    scrollY = scrollByTab[tab] ?? 0;
    app?.invalidate();
  }

  function openEvidenceItem(itemId: string, versionId?: string): void {
    scrollByTab[activeSurface] = scrollY;
    state = selectEvidenceItem(
      pack,
      state,
      itemId as Parameters<typeof selectEvidenceItem>[2],
      versionId,
    );
    activeSurface = 'reader';
    recentStageAdvanced = false;
    pinBlockedNotice = null;
    scrollY = 0;
    app?.invalidate();
  }

  function isCitationArchivedReusable(itemId: string, versionId: string): boolean {
    const key = versionKey(itemId, versionId);
    return archivedDeductions.some((entry) =>
      entry.citations.some((c) => versionKey(c.itemId, c.versionId) === key),
    );
  }

  function isVersionExtractedOrReusable(itemId: string, versionId: string): boolean {
    return (
      hasExtractedClueForVersion(extractedByVersion, itemId, versionId) ||
      isCitationArchivedReusable(itemId, versionId)
    );
  }

  function totalExtractedClueCount(): number {
    return Object.values(extractedByVersion).reduce((sum, list) => sum + list.length, 0);
  }

  function addHit(
    target: HitEntry[],
    id: string,
    rect: Rect,
    onTap: () => void,
    sticky = false,
  ): void {
    if (rect.w <= 0 || rect.h <= 0) return;
    target.push({ id, rect, onTap, sticky });
  }

  function hitContains(r: Rect, x: number, y: number): boolean {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function activeCctvKey(): 'E03-A' | 'E03-B' | null {
    if (activeSurface !== 'reader' || !state.selectedItemId) return null;
    return isCctvItem(state.selectedItemId) ? state.selectedItemId : null;
  }

  function getTabLabel(tab: DouyinSurface): string {
    const isZh = locale === 'zh-CN';
    switch (tab) {
      case 'desk':
        return isZh ? '调查' : 'Desk';
      case 'records':
        return isZh ? '档案' : 'Files';
      case 'reader':
        return isZh ? '阅卷' : 'Read';
      case 'comparison':
        return isZh ? '比对' : 'Pair';
      case 'characters':
        return isZh ? '人物' : 'Cast';
      case 'timeline':
        return isZh ? '时间' : 'Time';
      case 'notes':
        return isZh ? '笔记' : 'Note';
      case 'report':
        return isZh ? '结案' : 'End';
    }
  }

  function getEpistemicText(status: string): string {
    const m = msg();
    switch (status) {
      case 'objective_fact':
        return m.epistemicObjectiveFact;
      case 'witness_testimony':
        return m.epistemicWitnessTestimony;
      case 'investigation_hypothesis':
        return m.epistemicHypothesis;
      case 'final_conclusion':
        return m.epistemicFinalConclusion;
      case 'player_hypothesis':
        return locale === 'zh-CN' ? '玩家假说' : 'Player Hyp.';
      default:
        return status;
    }
  }

  function drawMediaPlate(
    ctx: CanvasRenderingContext2D,
    rect: Rect,
    src: string,
    caption: string,
    hitPrefix: string,
    cover = false,
    zoom = 1,
    panX = 0,
    panY = 0,
  ): void {
    const rec = imageCache.get(src);
    ctx.fillStyle = PALETTE.bgSurface;
    ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

    if (rec.status === 'loaded' && rec.image) {
      if (cover) {
        drawImageCover(ctx, rec.image, rect.x, rect.y, rect.w, rect.h, zoom, panX, panY);
      } else {
        drawImageContain(
          ctx,
          rec.image,
          rect.x,
          rect.y,
          rect.w,
          rect.h,
          zoom,
          panX,
          panY,
        );
      }
    } else if (rec.status === 'error') {
      ctx.strokeStyle = PALETTE.borderHairline;
      ctx.lineWidth = 1;
      ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.w - 1, rect.h - 1);
      const errText =
        locale === 'zh-CN'
          ? '影像暂不可用 · 已保留等效文字说明'
          : 'Media unavailable · text record preserved';
      drawTextLines(
        ctx,
        [errText],
        rect.x + rect.w / 2,
        rect.y + rect.h / 2 - 28,
        24,
        PALETTE.inkMuted,
        makeFont(18, 450, fontFamily()),
        'center',
      );
      const retryRect: Rect = {
        x: rect.x + rect.w / 2 - 72,
        y: rect.y + rect.h / 2 + 8,
        w: 144,
        h: 44,
      };
      ctx.fillStyle = PALETTE.bgCanvas;
      ctx.fillRect(retryRect.x, retryRect.y, retryRect.w, retryRect.h);
      ctx.strokeStyle = PALETTE.ruleActive;
      ctx.strokeRect(
        retryRect.x + 0.5,
        retryRect.y + 0.5,
        retryRect.w - 1,
        retryRect.h - 1,
      );
      drawTextAction(
        ctx,
        retryRect,
        locale === 'zh-CN' ? '重试加载' : 'Retry',
        fontFamily(),
        { bright: true, fontSize: 18 },
      );
      addHit(hits, `${hitPrefix}:retry`, retryRect, () => imageCache.retry(src));
    } else {
      drawTextLines(
        ctx,
        [locale === 'zh-CN' ? '影像读取中…' : 'Loading plate…'],
        rect.x + rect.w / 2,
        rect.y + rect.h / 2 - 10,
        22,
        PALETTE.inkSecondary,
        makeFont(17, 450, fontFamily()),
        'center',
      );
    }

    if (caption) {
      const capY = rect.y + rect.h - 32;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
      ctx.fillRect(rect.x, capY, rect.w, 32);
      ctx.font = makeFont(14, 450, fontFamily());
      ctx.fillStyle = PALETTE.inkMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(stripMarkup(caption), rect.x + 12, capY + 16);
    }
  }

  function renderTopChrome(
    ctx: CanvasRenderingContext2D,
    left: number,
    top: number,
    width: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const stage = getCurrentStage(pack, state.progress);
    const barH = 54;

    ctx.fillStyle = PALETTE.bgCanvas;
    ctx.fillRect(left, top, width, barH + 56);

    // Brand wordmark
    ctx.font = makeFont(24, 500, ff);
    const brandText = isZh ? '裂痕档案' : 'CASE FRACTURE';
    ctx.fillStyle = PALETTE.inkPrimary;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(brandText, left, top + barH / 2);
    const brandW = ctx.measureText(brandText).width;

    // Right inline text actions: 提示 | 指引 | 中/EN
    const btnW = 68;
    const langR: Rect = { x: left + width - btnW, y: top + 5, w: btnW, h: 44 };
    const guideR: Rect = { x: langR.x - btnW - 4, y: top + 5, w: btnW, h: 44 };
    const hintR: Rect = { x: guideR.x - btnW - 4, y: top + 5, w: btnW, h: 44 };

    // Stage meta (only render when space permits without overlapping buttons)
    if (stage) {
      const stageX = left + brandW + 14;
      if (stageX + 48 < hintR.x) {
        ctx.font = makeFont(15, 450, ff);
        ctx.fillStyle = PALETTE.inkSecondary;
        ctx.fillText(`${isZh ? '阶段' : 'S'} ${stage.order}`, stageX, top + barH / 2 + 1);
      }
    }
    drawTextAction(ctx, hintR, isZh ? '提示' : 'Hint', ff, {
      active: hintsOpen,
      fontSize: 18,
      underline: hintsOpen,
    });
    drawTextAction(ctx, guideR, isZh ? '指引' : 'Guide', ff, {
      active: tutorialOpen,
      fontSize: 18,
      underline: tutorialOpen,
    });
    drawTextAction(ctx, langR, isZh ? 'EN' : '中', ff, {
      bright: true,
      fontSize: 18,
    });
    addHit(
      stickyHits,
      'chrome:hints',
      hintR,
      () => {
        hintsOpen = !hintsOpen;
        if (hintsOpen) tutorialOpen = false;
        state = setWorkbenchHintsPanelOpen(state, hintsOpen);
        app?.invalidate();
      },
      true,
    );
    addHit(
      stickyHits,
      'chrome:guide',
      guideR,
      () => {
        tutorialOpen = !tutorialOpen;
        if (tutorialOpen) hintsOpen = false;
        app?.invalidate();
      },
      true,
    );
    addHit(
      stickyHits,
      'chrome:locale',
      langR,
      () => {
        locale = locale === 'zh-CN' ? 'en-US' : 'zh-CN';
        app?.invalidate();
      },
      true,
    );

    drawHairline(ctx, left, top + barH, width, PALETTE.borderHairline);

    // 8 underline nav tabs
    const tabY = top + barH + 2;
    const tabH = 52;
    const tabW = width / TAB_ORDER.length;
    TAB_ORDER.forEach((tab, idx) => {
      const r: Rect = { x: left + idx * tabW, y: tabY, w: tabW, h: tabH };
      const active = activeSurface === tab;
      const badge =
        tab === 'comparison' && state.pinnedItems.length > 0
          ? `${state.pinnedItems.length}`
          : tab === 'report' && state.closingReport.activeEnding
            ? '●'
            : '';
      drawTextAction(ctx, r, `${getTabLabel(tab)}${badge}`, ff, {
        active,
        fontSize: 15,
        underline: true,
        underlineColor: PALETTE.accentRed,
        paddingX: 2,
      });
      addHit(stickyHits, `tab:${tab}`, r, () => switchTab(tab), true);
    });

    drawHairline(ctx, left, tabY + tabH, width, PALETTE.borderHairline);
    return tabY + tabH + 1;
  }

  function renderDrawerPanel(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    let curY = y;

    if (hintsOpen) {
      const targets = getEligibleHintTargets(pack, state.progress, state.guidance);
      ctx.fillStyle = PALETTE.bgDeep;
      const startY = curY;
      curY += 16;
      const head = isZh
        ? '渐进提示（逐级展开 · 不代交推理）'
        : 'Progressive Hints (step-by-step · never auto-submits)';
      curY = drawTextLines(
        ctx,
        [head],
        x + 12,
        curY,
        24,
        PALETTE.inkPrimary,
        makeFont(18, 500, ff),
      );
      if (targets.length === 0) {
        curY = drawTextLines(
          ctx,
          [
            isZh
              ? '当前暂无可用提示方向，请继续查阅档案。'
              : 'No eligible hints right now.',
          ],
          x + 12,
          curY + 8,
          24,
          PALETTE.inkSecondary,
          makeFont(16, 450, ff),
        );
      } else {
        for (const t of targets) {
          curY += 10;
          const label = `${pick(t.directionLabel)} (${t.revealedTier}/3)`;
          curY = drawTextLines(
            ctx,
            [label],
            x + 12,
            curY,
            24,
            PALETTE.inkPrimary,
            makeFont(17, 500, ff),
          );
          for (const tierView of t.unlockedTiers) {
            const tLines = wrapText(
              ctx,
              `L${tierView.tier}: ${pick(tierView.text)}`,
              w - 28,
              makeFont(15, 450, ff),
            );
            curY = drawTextLines(
              ctx,
              tLines,
              x + 16,
              curY + 4,
              21,
              PALETTE.inkMuted,
              makeFont(15, 450, ff),
            );
          }
          if (t.nextTier !== null) {
            const btnR: Rect = { x: x + 12, y: curY + 6, w: 180, h: 44 };
            drawTextAction(
              ctx,
              btnR,
              isZh ? `展开第 ${t.nextTier} 级提示 →` : `Reveal Tier ${t.nextTier} →`,
              ff,
              { bright: true, align: 'left', fontSize: 16 },
            );
            addHit(hits, `hint:next:${t.triggerId}`, btnR, () => {
              state = setWorkbenchHintsEnabled(state, true);
              state = selectWorkbenchHintTarget(pack, state, t.triggerId);
              state = requestNextWorkbenchHintTier(pack, state, t.triggerId);
              app?.invalidate();
            });
            curY += 50;
          }
        }
      }
      const closeR: Rect = { x: x + w - 96, y: startY + 6, w: 84, h: 40 };
      drawTextAction(ctx, closeR, isZh ? '收起' : 'Close', ff, {
        align: 'right',
        fontSize: 16,
        paddingX: 6,
      });
      addHit(hits, 'hint:close', closeR, () => {
        hintsOpen = false;
        state = setWorkbenchHintsPanelOpen(state, false);
        app?.invalidate();
      });
      curY += 12;
      ctx.strokeStyle = PALETTE.borderHairline;
      ctx.strokeRect(x + 0.5, startY + 0.5, w - 1, curY - startY - 1);
      return curY + 14;
    }

    if (tutorialOpen) {
      const idx = state.guidance.tutorial.currentStepIndex;
      const step = TUTORIAL_STEPS[idx] ?? TUTORIAL_STEPS[0]!;
      const startY = curY;
      curY += 14;
      curY = drawTextLines(
        ctx,
        [
          `${isZh ? '操作指引' : 'Guide'} ${idx + 1}/${TUTORIAL_STEPS.length} · ${pick(step.title)}`,
        ],
        x + 12,
        curY,
        24,
        PALETTE.inkPrimary,
        makeFont(18, 500, ff),
      );
      const bodyLines = wrapText(ctx, pick(step.body), w - 24, makeFont(15, 450, ff));
      curY = drawTextLines(
        ctx,
        bodyLines,
        x + 12,
        curY + 4,
        22,
        PALETTE.inkMuted,
        makeFont(15, 450, ff),
      );
      const prevR: Rect = { x: x + 12, y: curY + 8, w: 88, h: 44 };
      const nextR: Rect = { x: x + 108, y: curY + 8, w: 88, h: 44 };
      const skipR: Rect = { x: x + w - 108, y: curY + 8, w: 96, h: 44 };
      drawTextAction(ctx, prevR, isZh ? '上一步' : 'Prev', ff, {
        bright: idx > 0,
        align: 'left',
        fontSize: 16,
      });
      drawTextAction(
        ctx,
        nextR,
        idx + 1 >= TUTORIAL_STEPS.length
          ? isZh
            ? '完成'
            : 'Done'
          : isZh
            ? '下一步'
            : 'Next',
        ff,
        { bright: true, align: 'left', fontSize: 16 },
      );
      drawTextAction(ctx, skipR, isZh ? '关闭' : 'Close', ff, {
        align: 'right',
        fontSize: 16,
      });
      addHit(hits, 'guide:prev', prevR, () => {
        state = goToWorkbenchTutorialStep(state, Math.max(0, idx - 1));
        app?.invalidate();
      });
      addHit(hits, 'guide:next', nextR, () => {
        if (idx + 1 >= TUTORIAL_STEPS.length) {
          state = completeWorkbenchTutorial(state);
          tutorialOpen = false;
        } else {
          state = goToWorkbenchTutorialStep(state, idx + 1);
        }
        app?.invalidate();
      });
      addHit(hits, 'guide:skip', skipR, () => {
        state = skipWorkbenchTutorial(state);
        tutorialOpen = false;
        app?.invalidate();
      });
      curY += 60;
      ctx.strokeStyle = PALETTE.borderHairline;
      ctx.strokeRect(x + 0.5, startY + 0.5, w - 1, curY - startY - 1);
      return curY + 14;
    }

    return curY;
  }

  function renderOpeningBriefing(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const m = msg();
    const beat = state.openingBeat;
    const kickers = [m.openingBeat1Kicker, m.openingBeat2Kicker, m.openingBeat3Kicker];
    const titles = [m.openingBeat1Title, m.openingBeat2Title, m.openingBeat3Title];
    const bodies = [m.openingBeat1Body, m.openingBeat2Body, m.openingBeat3Body];

    let curY = y + 20;
    const heroR: Rect = { x, y: curY, w, h: Math.round(w * 0.52) };
    drawMediaPlate(
      ctx,
      heroR,
      'assets/hero-opening.jpg',
      m.openingMoodPlateTag,
      'opening:hero',
      true,
    );
    curY += heroR.h + 24;

    curY = drawTextLines(
      ctx,
      [kickers[beat] ?? ''],
      x,
      curY,
      22,
      PALETTE.inkSecondary,
      makeFont(15, 450, ff),
    );
    curY = drawTextLines(
      ctx,
      wrapText(ctx, titles[beat] ?? '', w, makeFont(32, 400, ff)),
      x,
      curY + 8,
      40,
      PALETTE.inkPrimary,
      makeFont(32, 400, ff),
    );
    curY = drawTextLines(
      ctx,
      wrapText(ctx, bodies[beat] ?? '', w, makeFont(19, 400, ff)),
      x,
      curY + 14,
      30,
      PALETTE.inkMuted,
      makeFont(19, 400, ff),
    );

    if (beat === 2) {
      const objs = [m.openingObjective1, m.openingObjective2, m.openingObjective3];
      curY += 16;
      for (const o of objs) {
        curY = drawTextLines(
          ctx,
          wrapText(ctx, `· ${o}`, w, makeFont(17, 450, ff)),
          x,
          curY + 6,
          26,
          PALETTE.inkPrimary,
          makeFont(17, 450, ff),
        );
      }
    }

    curY += 28;
    const ctaRect: Rect = { x, y: curY, w, h: 64 };
    const isLast = beat >= 2;
    drawPrimaryButton(
      ctx,
      ctaRect,
      isLast ? m.openingEnterSceneAction : m.openingNextAction,
      ff,
      { pressed: pressedHitId === 'opening:next' },
    );
    addHit(hits, 'opening:next', ctaRect, () => {
      if (isLast) {
        state = skipWorkbenchTutorial(dismissOpening(state));
        activeSurface = 'desk';
      } else {
        state = setOpeningBeat(state, beat + 1);
      }
      scrollY = 0;
      app?.invalidate();
    });
    curY += 76;

    const skipR: Rect = { x, y: curY, w: 180, h: 48 };
    drawTextAction(ctx, skipR, m.openingSkipAction, ff, {
      align: 'left',
      fontSize: 18,
    });
    addHit(hits, 'opening:skip', skipR, () => {
      state = skipWorkbenchTutorial(dismissOpening(state));
      activeSurface = 'desk';
      scrollY = 0;
      app?.invalidate();
    });

    if (beat > 0) {
      const prevR: Rect = { x: x + w - 140, y: curY, w: 140, h: 48 };
      drawTextAction(ctx, prevR, isZh ? '上一步' : 'Back', ff, {
        align: 'right',
        fontSize: 18,
      });
      addHit(hits, 'opening:prev', prevR, () => {
        state = setOpeningBeat(state, beat - 1);
        app?.invalidate();
      });
    }

    return curY + 72;
  }

  function drawLiveCue(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    activeItemIsExtracted: boolean,
  ): number {
    const ff = fontFamily();
    const cue = deriveInvestigationCue({
      pinnedCount: state.pinnedItems.length,
      extractedCount: totalExtractedClueCount(),
      activeItemIsExtracted,
      isInspectingEvidence: activeSurface === 'reader' || activeSurface === 'records',
      archivedCount: archivedDeductions.length,
      deductionOpen: activeSurface === 'comparison',
      recentStageAdvanced,
    });
    const fullLine = `${pick(cue.prefix)} · ${pick(cue.text)}`;
    const lines = wrapText(ctx, fullLine, w - 24, makeFont(15, 450, ff));
    const h = Math.max(44, lines.length * 22 + 16);
    ctx.fillStyle = cue.isTransition ? PALETTE.bgSurface : PALETTE.bgDeep;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = cue.isTransition ? PALETTE.accentRed : PALETTE.ruleActive;
    ctx.fillRect(x, y, 2, h);
    drawTextLines(
      ctx,
      lines,
      x + 12,
      y + 8,
      22,
      cue.isTransition ? PALETTE.inkPrimary : PALETTE.inkMuted,
      makeFont(15, 450, ff),
    );
    return y + h + 12;
  }

  function renderDeskTab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const stage = getCurrentStage(pack, state.progress);
    const brief = buildStageMissionBrief(state.progress, state.readItemIds);
    const allPkgs = getVisibleEvidencePackages(pack, state.progress);
    const totalVisible = allPkgs.reduce((sum, entry) => sum + entry.items.length, 0);

    let curY = y + 12;
    curY = drawLiveCue(ctx, x, curY, w, false);

    // Stage mission brief (neutral, zero spoiled priority badges)
    curY = drawTextLines(
      ctx,
      [
        `${stage ? pick(stage.title) : brief.stageId} · ${isZh ? '当前需要解决的问题' : 'QUESTION TO SOLVE'}`,
      ],
      x,
      curY,
      22,
      PALETTE.inkSecondary,
      makeFont(14, 500, ff),
    );
    curY = drawTextLines(
      ctx,
      wrapText(ctx, pick(brief.question), w, makeFont(26, 400, ff)),
      x,
      curY + 6,
      34,
      PALETTE.inkPrimary,
      makeFont(26, 400, ff),
    );
    curY = drawTextLines(
      ctx,
      wrapText(ctx, pick(brief.context), w, makeFont(16, 400, ff)),
      x,
      curY + 8,
      24,
      PALETTE.inkMuted,
      makeFont(16, 400, ff),
    );
    curY += 14;
    drawHairline(ctx, x, curY, w);
    curY += 14;

    // Leads header + Library link
    curY = drawTextLines(
      ctx,
      [isZh ? '可执行调查行动' : 'AVAILABLE ACTIONS'],
      x,
      curY,
      22,
      PALETTE.inkSecondary,
      makeFont(14, 500, ff),
    );
    const libR: Rect = { x: x + w - 220, y: curY - 26, w: 220, h: 42 };
    drawTextAction(
      ctx,
      libR,
      isZh ? `全部档案 (${totalVisible}) →` : `Full Library (${totalVisible}) →`,
      ff,
      { align: 'right', bright: true, fontSize: 15 },
    );
    addHit(hits, 'desk:open-library', libR, () => switchTab('records'));
    curY += 10;

    for (const lead of brief.leads) {
      const startY = curY;
      const media = getDouyinRecordMedia(lead.itemId);
      const descLines = wrapText(ctx, pick(lead.desc), w - 138, makeFont(15, 400, ff));
      const rowH = Math.max(108, 66 + descLines.length * 21);
      ctx.fillStyle = PALETTE.bgDeep;
      ctx.fillRect(x, startY, w, rowH);
      ctx.strokeStyle = PALETTE.borderHairline;
      ctx.strokeRect(x + 0.5, startY + 0.5, w - 1, rowH - 1);

      const thumbR: Rect = { x: x + 10, y: startY + 14, w: 108, h: 66 };
      drawMediaPlate(ctx, thumbR, media.src, '', `desk-thumb:${lead.itemId}`, true);

      const tx = thumbR.x + thumbR.w + 14;
      const tw = w - (tx - x) - 10;
      ctx.font = makeFont(13, 500, ff);
      ctx.fillStyle = lead.isDone ? PALETTE.inkMuted : PALETTE.inkSecondary;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `${lead.indexLabel} · ${lead.itemId} · ${lead.isDone ? (isZh ? '已查阅' : 'Reviewed') : isZh ? '待查阅' : 'Open'}`,
        tx,
        startY + 12,
      );
      drawTextLines(
        ctx,
        wrapText(ctx, pick(lead.title), tw, makeFont(19, 500, ff)).slice(0, 1),
        tx,
        startY + 32,
        24,
        PALETTE.inkPrimary,
        makeFont(19, 500, ff),
      );
      drawTextLines(
        ctx,
        descLines,
        tx,
        startY + 58,
        21,
        PALETTE.inkMuted,
        makeFont(15, 400, ff),
      );
      addHit(hits, `desk:lead:${lead.itemId}`, { x, y: startY, w, h: rowH }, () =>
        openEvidenceItem(lead.itemId),
      );
      curY += rowH + 10;
    }

    // Archived Findings section
    if (archivedDeductions.length > 0) {
      curY += 10;
      drawHairline(ctx, x, curY, w);
      curY += 12;
      curY = drawTextLines(
        ctx,
        [
          isZh
            ? `已归档推理 (${archivedDeductions.length})`
            : `ARCHIVED FINDINGS (${archivedDeductions.length})`,
        ],
        x,
        curY,
        24,
        PALETTE.inkSecondary,
        makeFont(15, 500, ff),
      );
      curY += 6;
      for (const entry of archivedDeductions) {
        const cardStart = curY;
        curY = drawTextLines(
          ctx,
          [
            `${entry.triggerId} · ${entry.citations.map((c) => `${c.itemId}@${c.versionId}`).join(' + ')}`,
          ],
          x + 12,
          curY + 10,
          20,
          PALETTE.inkSecondary,
          makeFont(14, 500, ff),
        );
        curY = drawTextLines(
          ctx,
          wrapText(ctx, pick(entry.conclusion), w - 24, makeFont(16, 400, ff)),
          x + 12,
          curY + 4,
          23,
          PALETTE.inkPrimary,
          makeFont(16, 400, ff),
        );
        let bx = x + 12;
        for (const cit of entry.citations) {
          const cr: Rect = { x: bx, y: curY + 6, w: 152, h: 40 };
          drawTextAction(
            ctx,
            cr,
            isZh
              ? `回查 ${cit.itemId} ${cit.versionId}`
              : `Revisit ${cit.itemId} ${cit.versionId}`,
            ff,
            { align: 'left', bright: true, fontSize: 15 },
          );
          addHit(
            hits,
            `desk:revisit:${entry.triggerId}:${cit.itemId}:${cit.versionId}`,
            cr,
            () => openEvidenceItem(cit.itemId, cit.versionId),
          );
          bx += 160;
        }
        curY += 52;
        ctx.strokeStyle = PALETTE.borderHairline;
        ctx.strokeRect(x + 0.5, cardStart + 0.5, w - 1, curY - cardStart - 1);
        ctx.fillStyle = PALETTE.ruleActive;
        ctx.fillRect(x, cardStart, 2, curY - cardStart);
        curY += 10;
      }
    }

    // Bottom quick status & links
    curY += 10;
    drawHairline(ctx, x, curY, w);
    curY += 12;
    const goPairR: Rect = { x, y: curY, w: Math.floor((w - 16) / 3), h: 48 };
    const goTimeR: Rect = { x: goPairR.x + goPairR.w + 8, y: curY, w: goPairR.w, h: 48 };
    const goEndR: Rect = { x: goTimeR.x + goTimeR.w + 8, y: curY, w: goPairR.w, h: 48 };
    drawTextAction(
      ctx,
      goPairR,
      `${isZh ? '检验台' : 'Dock'} ${state.pinnedItems.length}/2`,
      ff,
      { bright: state.pinnedItems.length === 2, fontSize: 16 },
    );
    drawTextAction(ctx, goTimeR, isZh ? '时间线' : 'Timeline', ff, { fontSize: 16 });
    drawTextAction(ctx, goEndR, isZh ? '结案报告 →' : 'Report →', ff, {
      bright: true,
      fontSize: 16,
    });
    addHit(hits, 'desk:go-compare', goPairR, () => switchTab('comparison'));
    addHit(hits, 'desk:go-timeline', goTimeR, () => switchTab('timeline'));
    addHit(hits, 'desk:go-report', goEndR, () => switchTab('report'));

    return curY + 72;
  }

  function renderRecordsTab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const m = msg();
    const allPkgs = getVisibleEvidencePackages(pack, state.progress);
    const filtered = filterVisibleEvidencePackages(
      allPkgs,
      state.activePackageId,
      state.categoryFilter,
    );

    let curY = y + 14;
    curY = drawTextLines(
      ctx,
      [m.recordListHeading],
      x,
      curY,
      28,
      PALETTE.inkPrimary,
      makeFont(22, 400, ff),
    );
    curY += 10;

    // Package filter strip (flat text links, unlocked only!)
    let px = x;
    const chipH = 44;
    const pkgOptions: Array<{ id: string; label: string }> = [
      { id: 'all', label: isZh ? '全部' : 'All' },
      ...allPkgs.map((entry) => ({ id: entry.pkg.id, label: entry.pkg.id })),
    ];
    for (const opt of pkgOptions) {
      const tw = Math.max(58, opt.label.length * 14 + 20);
      if (px + tw > x + w) {
        px = x;
        curY += chipH + 4;
      }
      const r: Rect = { x: px, y: curY, w: tw, h: chipH };
      drawTextAction(ctx, r, opt.label, ff, {
        active: state.activePackageId === opt.id,
        fontSize: 17,
        underline: true,
        underlineColor: PALETTE.ruleActive,
      });
      addHit(hits, `filter:pkg:${opt.id}`, r, () => {
        state = setPackageFilter(state, opt.id as typeof state.activePackageId);
        scrollY = 0;
        app?.invalidate();
      });
      px += tw + 6;
    }
    curY += chipH + 14;
    drawHairline(ctx, x, curY, w);
    curY += 12;

    if (filtered.length === 0) {
      curY = drawTextLines(
        ctx,
        [m.filterEmptyBody],
        x,
        curY,
        26,
        PALETTE.inkSecondary,
        makeFont(18, 450, ff),
      );
      const resetR: Rect = { x, y: curY + 10, w: 160, h: 48 };
      drawTextAction(ctx, resetR, m.filterResetAction, ff, {
        bright: true,
        align: 'left',
        fontSize: 18,
      });
      addHit(hits, 'filter:reset', resetR, () => {
        state = resetArchiveFilters(state);
        state = setCategoryFilter(state, 'all');
        app?.invalidate();
      });
      return curY + 72;
    }

    for (const entry of filtered) {
      const pkgTitle = pick(entry.pkg.title);
      const pkgHeading = pkgTitle.startsWith(entry.pkg.id)
        ? pkgTitle
        : `${entry.pkg.id} · ${pkgTitle}`;
      curY = drawTextLines(
        ctx,
        [pkgHeading],
        x,
        curY,
        24,
        PALETTE.inkSecondary,
        makeFont(15, 500, ff),
      );
      curY += 6;

      for (const item of entry.items) {
        const isSelected = state.selectedItemId === item.id;
        const isPinned = state.pinnedItems.some((p) => p.itemId === item.id);
        const isRead = state.readItemIds.includes(item.id);
        const rowH = 92;
        const rowR: Rect = { x, y: curY, w, h: rowH };

        if (isSelected) {
          ctx.fillStyle = PALETTE.bgSurface;
          ctx.fillRect(x, curY, w, rowH);
          ctx.fillStyle = PALETTE.accentRed;
          ctx.fillRect(x, curY, 3, rowH);
        }

        const media = getDouyinRecordMedia(item.id);
        const thumbR: Rect = { x: x + 8, y: curY + 10, w: 112, h: 68 };
        drawMediaPlate(ctx, thumbR, media.src, '', `rec-thumb:${item.id}`, true);

        const tx = thumbR.x + thumbR.w + 14;
        const tw = w - (tx - x) - 10;
        const statusTag = isPinned
          ? isZh
            ? ' [已固定]'
            : ' [PIN]'
          : isRead
            ? ''
            : isZh
              ? ' [新]'
              : ' [NEW]';
        ctx.font = makeFont(14, 500, ff);
        ctx.fillStyle = isPinned ? PALETTE.accentRed : PALETTE.inkSecondary;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(
          `${item.code} · ${item.versions.length}v${statusTag}`,
          tx,
          curY + 12,
        );

        const titleLines = wrapText(
          ctx,
          pick(item.title),
          tw,
          makeFont(19, isSelected ? 500 : 400, ff),
        ).slice(0, 2);
        drawTextLines(
          ctx,
          titleLines,
          tx,
          curY + 34,
          24,
          isSelected ? PALETTE.inkPrimary : PALETTE.inkMuted,
          makeFont(19, isSelected ? 500 : 400, ff),
        );

        addHit(hits, `record:${item.id}`, rowR, () => openEvidenceItem(item.id));

        curY += rowH;
        drawHairline(ctx, x, curY, w);
        curY += 6;
      }
      curY += 12;
    }

    curY = drawTextLines(
      ctx,
      wrapText(ctx, m.lockedArchiveNotice, w, makeFont(15, 450, ff)),
      x,
      curY + 8,
      22,
      PALETTE.inkSecondary,
      makeFont(15, 450, ff),
    );
    return curY + 32;
  }

  function renderCctvBlock(
    ctx: CanvasRenderingContext2D,
    feedId: 'E03-A' | 'E03-B',
    x: number,
    y: number,
    w: number,
  ): { endY: number; hasLoadError: boolean } {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const m = msg();
    const ui = cctvState[feedId];
    const spec = DOUYIN_CCTV_SPECS[feedId];
    const frame = spec.keyframes[ui.frameIdx] ?? spec.keyframes[0]!;
    const otherId: 'E03-A' | 'E03-B' = feedId === 'E03-A' ? 'E03-B' : 'E03-A';
    const otherUnlocked = state.progress.unlockedItemIds.includes(otherId);
    const otherSpec = DOUYIN_CCTV_SPECS[otherId];
    const otherFrame =
      otherSpec.keyframes[cctvState[otherId].frameIdx] ?? otherSpec.keyframes[0]!;

    const mainFailed = imageCache.get(frame.src).status === 'error';
    const compareOtherFailed =
      ui.compareMode &&
      otherUnlocked &&
      imageCache.get(otherFrame.src).status === 'error';
    const hasLoadError = mainFailed || compareOtherFailed;

    let curY = y;
    const modeLabel = spec.isHistorical
      ? isZh
        ? '历史监控关键帧序列（非连续录像）'
        : 'Historical Keyframes (Still Sequence)'
      : isZh
        ? '案发监控关键帧序列（非连续录像）'
        : 'Incident Keyframes (Still Sequence)';
    curY = drawTextLines(
      ctx,
      wrapText(
        ctx,
        `${spec.cameraCode} · ${modeLabel} · ${frame.indexLabel}/0${spec.keyframes.length}`,
        w,
        makeFont(15, 500, ff),
      ),
      x,
      curY,
      22,
      PALETTE.inkMuted,
      makeFont(15, 500, ff),
    );
    curY += 6;

    if (ui.compareMode && otherUnlocked) {
      const colW = Math.floor((w - 8) / 2);
      const colH = Math.round(colW * 0.62);
      const r1: Rect = { x, y: curY, w: colW, h: colH };
      const r2: Rect = { x: x + colW + 8, y: curY, w: colW, h: colH };
      cctvViewportRect = null;
      const cap1 = spec.isHistorical
        ? `${feedId} · ${isZh ? '未记录时刻' : 'Unrecorded'} #${frame.indexLabel}`
        : `${feedId} · ${isZh ? '关键帧' : 'Frame'} #${frame.indexLabel}`;
      const cap2 = otherSpec.isHistorical
        ? `${otherId} · ${isZh ? '未记录时刻' : 'Unrecorded'} #${otherFrame.indexLabel}`
        : `${otherId} · ${isZh ? '关键帧' : 'Frame'} #${otherFrame.indexLabel}`;
      drawMediaPlate(
        ctx,
        r1,
        frame.src,
        cap1,
        `cctv:${feedId}:cmp1`,
        false,
        ui.zoom,
        ui.panX,
        ui.panY,
      );
      drawMediaPlate(
        ctx,
        r2,
        otherFrame.src,
        cap2,
        `cctv:${otherId}:cmp2`,
        false,
        1,
        0,
        0,
      );
      curY += colH + 10;
    } else {
      const vh = Math.round(w * 0.5625);
      const vr: Rect = { x, y: curY, w, h: vh };
      cctvViewportRect = vr;
      const cap = spec.isHistorical
        ? `${m.cctvTimestampHistorical} · #${frame.indexLabel} · ${ui.zoom}×`
        : `${m.cctvTimestampIncident} · ${isZh ? '关键帧' : 'Frame'} #${frame.indexLabel} · ${ui.zoom}×`;
      drawMediaPlate(
        ctx,
        vr,
        frame.src,
        cap,
        `cctv:${feedId}:main`,
        false,
        ui.zoom,
        ui.panX,
        ui.panY,
      );
      // Draw spatial frame-mark reticles ONLY for the currently active keyframe!
      const activeVerId =
        state.selectedVersionByItem[feedId] ??
        pack.evidenceItems.find((e) => e.id === feedId)?.versions[0]?.versionId ??
        'v1';
      const clues = getExtractedCluesForVersion(extractedByVersion, feedId, activeVerId);
      for (const c of clues) {
        if (
          c.sourceKind === 'cctv_frame_mark' &&
          c.framePoint &&
          (c.framePoint.frameIndex === ui.frameIdx || c.framePoint.frameId === frame.id)
        ) {
          const mx = vr.x + c.framePoint.x * vr.w;
          const my = vr.y + c.framePoint.y * vr.h;
          ctx.strokeStyle = PALETTE.accentRed;
          ctx.lineWidth = 2;
          ctx.strokeRect(mx - 10, my - 10, 20, 20);
        }
      }
      if (frameMarkMode[feedId]) {
        ctx.strokeStyle = PALETTE.accentRed;
        ctx.lineWidth = 2;
        ctx.strokeRect(vr.x + 1, vr.y + 1, vr.w - 2, vr.h - 2);
      }
      curY += vh + 10;
    }

    // E03-B MUST have NO play/pause/autoplay (frame-by-frame only).
    // E03-A clearly labels stepping as Auto Step (not continuous video playback).
    const controls: Array<{
      id: string;
      label: string;
      active?: boolean;
      onTap: () => void;
    }> = [];
    if (!spec.isHistorical) {
      controls.push({
        id: `cctv:step:${feedId}`,
        label: ui.autoStepping
          ? isZh
            ? '暂停翻帧'
            : 'Pause'
          : isZh
            ? '自动翻帧'
            : 'Auto Step',
        active: ui.autoStepping,
        onTap: () => {
          ui.autoStepping = !ui.autoStepping;
          ui.timer = 0;
          app?.invalidate();
        },
      });
    }
    controls.push(
      {
        id: `cctv:prev:${feedId}`,
        label: m.cctvPrevFrameAction,
        onTap: () => {
          ui.autoStepping = false;
          ui.frameIdx = (ui.frameIdx - 1 + spec.keyframes.length) % spec.keyframes.length;
          app?.invalidate();
        },
      },
      {
        id: `cctv:next:${feedId}`,
        label: m.cctvNextFrameAction,
        onTap: () => {
          ui.autoStepping = false;
          ui.frameIdx = (ui.frameIdx + 1) % spec.keyframes.length;
          app?.invalidate();
        },
      },
      {
        id: `cctv:zoom:${feedId}`,
        label: `${ui.zoom === 3 ? '1×' : `${ui.zoom + 1}×`}`,
        active: ui.zoom > 1,
        onTap: () => {
          ui.zoom = ui.zoom === 1 ? 2 : ui.zoom === 2 ? 3 : 1;
          ui.panX = 0;
          ui.panY = 0;
          app?.invalidate();
        },
      },
    );
    if (otherUnlocked) {
      controls.push({
        id: `cctv:compare:${feedId}`,
        label: ui.compareMode
          ? isZh
            ? '单画面'
            : 'Single'
          : isZh
            ? '双对照'
            : 'Compare',
        active: ui.compareMode,
        onTap: () => {
          ui.compareMode = !ui.compareMode;
          app?.invalidate();
        },
      });
    }

    const ctrlW = Math.floor((w - (controls.length - 1) * 6) / controls.length);
    controls.forEach((c, i) => {
      const cr: Rect = { x: x + i * (ctrlW + 6), y: curY, w: ctrlW, h: 48 };
      ctx.fillStyle = c.active ? PALETTE.bgSurface : PALETTE.bgCanvas;
      ctx.fillRect(cr.x, cr.y, cr.w, cr.h);
      ctx.strokeStyle = c.active ? PALETTE.ruleActive : PALETTE.borderHairline;
      ctx.strokeRect(cr.x + 0.5, cr.y + 0.5, cr.w - 1, cr.h - 1);
      drawTextAction(ctx, cr, c.label, ff, {
        active: c.active,
        bright: true,
        fontSize: 16,
      });
      addHit(hits, c.id, cr, c.onTap);
    });
    curY += 56;

    // Direct frame tabs 01..04
    const fw = Math.floor((w - 18) / 4);
    spec.keyframes.forEach((kf, i) => {
      const fr: Rect = { x: x + i * (fw + 6), y: curY, w: fw, h: 44 };
      const act = ui.frameIdx === i;
      drawTextAction(ctx, fr, `${m.cctvKeyframePrefix} ${kf.indexLabel}`, ff, {
        active: act,
        fontSize: 16,
        underline: true,
        underlineColor: PALETTE.accentRed,
      });
      addHit(hits, `cctv:frame:${feedId}:${i}`, fr, () => {
        ui.autoStepping = false;
        ui.frameIdx = i;
        app?.invalidate();
      });
    });
    curY += 52;

    // Honest non-spoiler disclaimer (zero video pretense, zero fabricated historical timestamps)
    const disc = spec.isHistorical
      ? isZh
        ? '归档仅留存 4 张历史关键帧，非连续录像，未记录精确时刻，仅支持逐帧查阅。放大后可拖动查看局部细节。'
        : 'Archive retains 4 historical keyframes only—not continuous video, with no exact recorded timestamp. Frame-by-frame review only. Drag when zoomed.'
      : isZh
        ? '抖音版以 4 张案发当晚监控关键帧序列呈现（非连续录像），截取自约 21:10；访客全程停留时间（21:10—21:17）见校对时间日志 E03-C。放大后可拖动查看细节。'
        : 'Douyin edition presents 4 incident-night CCTV keyframes (still sequence, not continuous video) excerpted around ~21:10; see E03-C for total stay (21:10–21:17). Drag when zoomed.';
    curY = drawTextLines(
      ctx,
      wrapText(ctx, disc, w, makeFont(15, 450, ff)),
      x,
      curY,
      22,
      PALETTE.inkSecondary,
      makeFont(15, 450, ff),
    );

    if (hasLoadError) {
      curY += 8;
      const errStartY = curY;
      curY = drawTextLines(
        ctx,
        wrapText(
          ctx,
          isZh
            ? '关键帧图像加载失败，已自动展开完整等效证据，仍可在上方点击「重试加载」。'
            : 'Keyframe image failed to load. Full equivalent evidence is expanded automatically; retry remains available above.',
          w - 24,
          makeFont(16, 500, ff),
        ),
        x + 12,
        curY + 10,
        24,
        PALETTE.accentRed,
        makeFont(16, 500, ff),
      );
      curY += 10;
      ctx.strokeStyle = PALETTE.accentRed;
      ctx.strokeRect(x + 0.5, errStartY + 0.5, w - 1, curY - errStartY - 1);
    }

    return { endY: curY + 12, hasLoadError };
  }

  function renderInterviewSection(
    ctx: CanvasRenderingContext2D,
    itemId: 'E04-B' | 'E07-B' | 'E10-C',
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    let curY = y + 6;
    drawHairline(ctx, x, curY, w);
    curY += 14;

    if (itemId === 'E04-B') {
      const hasPrivate = isRobinAlternatePortraitUnlocked(state.progress);
      if (hasPrivate) {
        const pubR: Rect = { x, y: curY, w: 140, h: 44 };
        const priR: Rect = { x: x + 150, y: curY, w: 140, h: 44 };
        drawTextAction(ctx, pubR, isZh ? '公开外观' : 'Public', ff, {
          active: state.partnerInterview.portraitVariant === 'public',
          underline: true,
          fontSize: 16,
        });
        drawTextAction(ctx, priR, isZh ? '另一外观' : 'Alternate', ff, {
          active: state.partnerInterview.portraitVariant === 'private',
          underline: true,
          fontSize: 16,
        });
        addHit(hits, 'int:robin:public', pubR, () => {
          state = setPartnerPortraitVariant(state, 'public');
          app?.invalidate();
        });
        addHit(hits, 'int:robin:private', priR, () => {
          state = setPartnerPortraitVariant(state, 'private');
          app?.invalidate();
        });
        curY += 50;
      }

      const nodes = getVisiblePartnerInterviewNodes(
        state.progress,
        state.partnerInterview.askedTopicIds,
      );
      const activeNode =
        nodes.find((n) => n.id === state.partnerInterview.activeTopicId) ?? nodes[0];
      curY = drawTextLines(
        ctx,
        [isZh ? '伴侣访谈 · 可追问议题' : 'Partner Interview · Topics'],
        x,
        curY,
        22,
        PALETTE.inkSecondary,
        makeFont(15, 500, ff),
      );
      curY += 6;
      for (const node of nodes) {
        const nr: Rect = { x, y: curY, w, h: 48 };
        const active = activeNode?.id === node.id;
        drawTextAction(ctx, nr, `· ${pick(node.topicLabel)}`, ff, {
          active,
          align: 'left',
          fontSize: 17,
          underline: active,
        });
        addHit(hits, `int:robin:topic:${node.id}`, nr, () => {
          state = selectPartnerInterviewTopic(state, node.id);
          app?.invalidate();
        });
        curY += 50;
      }
      if (activeNode) {
        curY += 8;
        curY = drawTextLines(
          ctx,
          wrapText(
            ctx,
            `Q: ${pick(activeNode.playerQuestion)}`,
            w,
            makeFont(16, 500, ff),
          ),
          x,
          curY,
          24,
          PALETTE.inkPrimary,
          makeFont(16, 500, ff),
        );
        curY = drawTextLines(
          ctx,
          wrapText(ctx, `A: ${pick(activeNode.partnerReply)}`, w, makeFont(17, 400, ff)),
          x,
          curY + 8,
          26,
          PALETTE.inkMuted,
          makeFont(17, 400, ff),
        );
      }
    } else if (itemId === 'E07-B') {
      const nodes = getVisibleLawyerInterviewNodes(
        state.progress,
        state.lawyerInterview.askedTopicIds,
      );
      const activeNode =
        nodes.find((n) => n.id === state.lawyerInterview.activeTopicId) ?? nodes[0];
      curY = drawTextLines(
        ctx,
        [isZh ? '律师问询 · 可追问议题' : 'Lawyer Interview · Topics'],
        x,
        curY,
        22,
        PALETTE.inkSecondary,
        makeFont(15, 500, ff),
      );
      curY += 6;
      for (const node of nodes) {
        const nr: Rect = { x, y: curY, w, h: 48 };
        const active = activeNode?.id === node.id;
        drawTextAction(ctx, nr, `· ${pick(node.topicLabel)}`, ff, {
          active,
          align: 'left',
          fontSize: 17,
          underline: active,
        });
        addHit(hits, `int:lawyer:topic:${node.id}`, nr, () => {
          state = selectLawyerInterviewTopic(state, node.id);
          app?.invalidate();
        });
        curY += 50;
      }
      if (activeNode) {
        curY += 8;
        curY = drawTextLines(
          ctx,
          wrapText(
            ctx,
            `Q: ${pick(activeNode.playerQuestion)}`,
            w,
            makeFont(16, 500, ff),
          ),
          x,
          curY,
          24,
          PALETTE.inkPrimary,
          makeFont(16, 500, ff),
        );
        curY = drawTextLines(
          ctx,
          wrapText(ctx, `A: ${pick(activeNode.lawyerReply)}`, w, makeFont(17, 400, ff)),
          x,
          curY + 8,
          26,
          PALETTE.inkMuted,
          makeFont(17, 400, ff),
        );
      }
    } else {
      const nodes = getVisibleCeoInterviewNodes(
        state.progress,
        state.ceoInterview.askedTopicIds,
      );
      const activeNode =
        nodes.find((n) => n.id === state.ceoInterview.activeTopicId) ?? nodes[0];
      curY = drawTextLines(
        ctx,
        [isZh ? 'CEO 访谈 · 可追问议题' : 'CEO Interview · Topics'],
        x,
        curY,
        22,
        PALETTE.inkSecondary,
        makeFont(15, 500, ff),
      );
      curY += 6;
      for (const node of nodes) {
        const nr: Rect = { x, y: curY, w, h: 48 };
        const active = activeNode?.id === node.id;
        drawTextAction(ctx, nr, `· ${pick(node.topicLabel)}`, ff, {
          active,
          align: 'left',
          fontSize: 17,
          underline: active,
        });
        addHit(hits, `int:ceo:topic:${node.id}`, nr, () => {
          state = selectCeoInterviewTopic(state, node.id);
          app?.invalidate();
        });
        curY += 50;
      }
      if (activeNode) {
        curY += 8;
        curY = drawTextLines(
          ctx,
          wrapText(
            ctx,
            `Q: ${pick(activeNode.playerQuestion)}`,
            w,
            makeFont(16, 500, ff),
          ),
          x,
          curY,
          24,
          PALETTE.inkPrimary,
          makeFont(16, 500, ff),
        );
        curY = drawTextLines(
          ctx,
          wrapText(ctx, `A: ${pick(activeNode.ceoReply)}`, w, makeFont(17, 400, ff)),
          x,
          curY + 8,
          26,
          PALETTE.inkMuted,
          makeFont(17, 400, ff),
        );
      }
    }

    return curY + 18;
  }

  function renderReaderTab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const m = msg();
    const detail = getVisibleEvidenceItemDetail(
      pack,
      state.progress,
      state.selectedItemId,
    );
    if (!detail) {
      return drawTextLines(
        ctx,
        wrapText(ctx, m.readerEmpty, w, makeFont(18, 450, ff)),
        x,
        y + 24,
        28,
        PALETTE.inkSecondary,
        makeFont(18, 450, ff),
      );
    }

    const activeVerId =
      state.selectedVersionByItem[detail.item.id] ?? detail.versions[0]!.versionId;
    const version =
      detail.versions.find((v) => v.versionId === activeVerId) ?? detail.versions[0]!;
    const compareVerId = state.compareVersionByItem[detail.item.id] ?? null;
    const compareVer = compareVerId
      ? (detail.versions.find((v) => v.versionId === compareVerId) ?? null)
      : null;

    let curY = y + 14;
    const isItemExtracted = isVersionExtractedOrReusable(
      detail.item.id,
      version.versionId,
    );
    curY = drawLiveCue(ctx, x, curY, w, isItemExtracted);

    const backR: Rect = { x, y: curY, w: 156, h: 42 };
    drawTextAction(ctx, backR, isZh ? '← 返回调查台' : '← Back to Desk', ff, {
      align: 'left',
      bright: true,
      fontSize: 16,
    });
    addHit(hits, 'reader:back', backR, () => switchTab('desk'));

    if (detail.item.id.startsWith('E03')) {
      const siblings: readonly ('E03-A' | 'E03-B' | 'E03-C')[] = [
        'E03-A',
        'E03-B',
        'E03-C',
      ];
      let sx = x + w - 216;
      for (const sid of siblings) {
        if (!state.progress.unlockedItemIds.includes(sid)) continue;
        const sr: Rect = { x: sx, y: curY, w: 68, h: 42 };
        drawTextAction(ctx, sr, sid, ff, {
          active: detail.item.id === sid,
          underline: detail.item.id === sid,
          fontSize: 14,
          paddingX: 2,
        });
        addHit(hits, `reader:sib:${sid}`, sr, () => openEvidenceItem(sid));
        sx += 72;
      }
    }
    curY += 46;

    // Metadata line
    ctx.font = makeFont(14, 500, ff);
    ctx.fillStyle = PALETTE.inkSecondary;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(
      `${detail.item.code} · ${version.versionId} · ${getEpistemicText(version.epistemicStatus)}`,
      x,
      curY,
    );
    curY += 24;

    curY = drawTextLines(
      ctx,
      wrapText(ctx, pick(detail.item.title), w, makeFont(28, 400, ff)),
      x,
      curY,
      36,
      PALETTE.inkPrimary,
      makeFont(28, 400, ff),
    );
    curY += 8;

    // Media area: CCTV sequence, Floorplan schematic, or Portrait/Atmospheric plate
    const isCctv = isCctvItem(detail.item.id);
    let cctvLoadError = false;
    if (isCctv) {
      const cctvRes = renderCctvBlock(
        ctx,
        detail.item.id as 'E03-A' | 'E03-B',
        x,
        curY,
        w,
      );
      curY = cctvRes.endY;
      cctvLoadError = cctvRes.hasLoadError;
    } else if (detail.item.id === 'E01-B') {
      const fpR: Rect = { x, y: curY, w, h: Math.round(w * 0.56) };
      const hotspots = drawFloorplanSchematic(ctx, fpR, detail.item.id, ff, locale);
      for (const hs of hotspots) {
        addHit(hits, `floorplan:${hs.itemId}`, hs.rect, () => {
          if (state.progress.unlockedItemIds.includes(hs.itemId)) {
            openEvidenceItem(hs.itemId);
          } else {
            showNotice(
              isZh
                ? '该区域对应档案尚未开放。'
                : 'Record for this zone is not unlocked yet.',
            );
          }
        });
      }
      curY += fpR.h + 12;
      curY = drawTextLines(
        ctx,
        wrapText(ctx, m.sceneDiagramDisclaimer, w, makeFont(14, 450, ff)),
        x,
        curY,
        20,
        PALETTE.inkSecondary,
        makeFont(14, 450, ff),
      );
      curY += 12;
    } else {
      const media =
        detail.item.id === 'E04-B' &&
        state.partnerInterview.portraitVariant === 'private' &&
        isRobinAlternatePortraitUnlocked(state.progress)
          ? DOUYIN_CHARACTER_MEDIA['ASSET-CHAR-ROBIN-PRIVATE']!
          : getDouyinRecordMedia(detail.item.id);
      const imgH =
        detail.item.id === 'E04-B' ||
        detail.item.id === 'E07-B' ||
        detail.item.id === 'E10-C'
          ? Math.round(w * 0.72)
          : Math.round(w * 0.52);
      const ir: Rect = { x, y: curY, w, h: imgH };
      drawMediaPlate(
        ctx,
        ir,
        media.src,
        media.isAtmospheric
          ? m.sceneAtmosphericTag
          : isZh
            ? '正式档案影像'
            : 'Official Archive Plate',
        `reader-media:${detail.item.id}`,
        detail.item.id === 'E04-B' ||
          detail.item.id === 'E07-B' ||
          detail.item.id === 'E10-C',
      );
      curY += imgH + 14;
    }

    // Version tabs (if >1 unlocked version)
    if (detail.versions.length > 1) {
      let vx = x;
      detail.versions.forEach((ver) => {
        const label = `${ver.versionId} ${pick(ver.versionLabel).slice(0, 8)}`;
        const vw = Math.max(92, Math.min(200, label.length * 14 + 20));
        if (vx + vw > x + w) {
          vx = x;
          curY += 48;
        }
        const vr: Rect = { x: vx, y: curY, w: vw, h: 44 };
        drawTextAction(ctx, vr, ver.versionId, ff, {
          active: ver.versionId === version.versionId,
          fontSize: 18,
          underline: true,
          underlineColor: PALETTE.accentRed,
        });
        addHit(hits, `ver:${detail.item.id}:${ver.versionId}`, vr, () => {
          state = selectEvidenceVersion(pack, state, detail.item.id, ver.versionId);
          app?.invalidate();
        });
        vx += vw + 8;
      });
      curY += 50;
      const cmpVer = detail.versions.find((v) => v.versionId !== version.versionId);
      if (cmpVer) {
        const cmpR: Rect = { x, y: curY, w: 220, h: 44 };
        drawTextAction(
          ctx,
          cmpR,
          compareVer
            ? m.readerCompareExit
            : `${m.readerCompareToggle} (${cmpVer.versionId})`,
          ff,
          { align: 'left', bright: Boolean(compareVer), fontSize: 17 },
        );
        addHit(hits, `ver:compare:${detail.item.id}`, cmpR, () => {
          state = setCompareVersion(
            pack,
            state,
            detail.item.id,
            compareVer ? null : cmpVer.versionId,
          );
          app?.invalidate();
        });
        curY += 48;
      }
    }

    // Active Observation & Clue Extraction block (must extract >=1 concrete clue before docking fresh versions)
    const activeClues = getExtractedCluesForVersion(
      extractedByVersion,
      detail.item.id,
      version.versionId,
    );
    const neutralOptions = getNeutralClueOptionsForVersion(detail.item, version);
    const isReusable = isCitationArchivedReusable(detail.item.id, version.versionId);
    const canDockNow = activeClues.length > 0 || isReusable;

    const extStartY = curY;
    curY += 12;
    curY = drawTextLines(
      ctx,
      [
        isZh
          ? `线索提取 · ${detail.item.code} ${version.versionId}（已提取 ${activeClues.length}）`
          : `Extract Clues · ${detail.item.code} ${version.versionId} (${activeClues.length})`,
      ],
      x + 12,
      curY,
      24,
      PALETTE.inkPrimary,
      makeFont(17, 500, ff),
    );
    curY = drawTextLines(
      ctx,
      wrapText(
        ctx,
        isCctv
          ? isZh
            ? '可开启画面标记点选关键帧位置，或直接选择下方中性观察项。'
            : 'Enable frame marking to tap a spot, or choose a neutral observation option below.'
          : isZh
            ? '点选具体字段、日志行或核心摘录，提取后即可加入检验台。'
            : 'Select a concrete field, log row, or statement excerpt before docking.',
        w - 24,
        makeFont(14, 450, ff),
      ),
      x + 12,
      curY + 4,
      20,
      PALETTE.inkSecondary,
      makeFont(14, 450, ff),
    );
    curY += 8;

    if (isCctv) {
      const fId = detail.item.id as 'E03-A' | 'E03-B';
      const fSpec = DOUYIN_CCTV_SPECS[fId];
      const fIdx = cctvState[fId].frameIdx;
      const curFrame = fSpec.keyframes[fIdx] ?? fSpec.keyframes[0]!;
      const curTimeNote = fSpec.isHistorical
        ? isZh
          ? `帧 ${curFrame.indexLabel} · 未记录时刻`
          : `#${curFrame.indexLabel} · Time unrecorded`
        : isZh
          ? `帧 ${curFrame.indexLabel} · ${curFrame.timeSeconds !== null ? `约 00:0${Math.floor(curFrame.timeSeconds)}` : ''}`
          : `#${curFrame.indexLabel}`;
      const fmR: Rect = { x: x + 12, y: curY, w: w - 24, h: 42 };
      ctx.fillStyle = frameMarkMode[fId] ? PALETTE.bgSurface : PALETTE.bgCanvas;
      ctx.fillRect(fmR.x, fmR.y, fmR.w, fmR.h);
      ctx.strokeStyle = frameMarkMode[fId] ? PALETTE.accentRed : PALETTE.borderHairline;
      ctx.strokeRect(fmR.x + 0.5, fmR.y + 0.5, fmR.w - 1, fmR.h - 1);
      drawTextAction(
        ctx,
        fmR,
        frameMarkMode[fId]
          ? isZh
            ? `■ 标记中（${curTimeNote} · 轻点上方画面）`
            : `■ Marking (${curTimeNote} · tap frame)`
          : isZh
            ? `□ 在当前画面标记细节（${curTimeNote}）`
            : `□ Mark Active Frame (${curTimeNote})`,
        ff,
        { active: frameMarkMode[fId], bright: true, fontSize: 14 },
      );
      addHit(hits, `cctv:mark-mode:${fId}`, fmR, () => {
        frameMarkMode[fId] = !frameMarkMode[fId];
        app?.invalidate();
      });
      curY += 50;

      // Show removable spatial frame-mark clues bound to their exact keyframes
      const markClues = activeClues.filter((c) => c.sourceKind === 'cctv_frame_mark');
      for (const mc of markClues) {
        const mr: Rect = { x: x + 12, y: curY, w: w - 24, h: 36 };
        drawTextAction(ctx, mr, `× ${pick(mc.label)}`, ff, {
          align: 'left',
          bright: true,
          fontSize: 14,
        });
        addHit(
          hits,
          `clue:del:${detail.item.id}:${version.versionId}:${mc.id}`,
          mr,
          () => {
            clueRelevanceError = null;
            extractedByVersion = removeExtractedClue(
              extractedByVersion,
              detail.item.id,
              version.versionId,
              mc.id,
            );
            app?.invalidate();
          },
        );
        curY += 38;
      }
    }

    for (const opt of neutralOptions) {
      const active = activeClues.some((c) => c.id === opt.id);
      const optLabel = `${active ? '■ ' : '□ '}${pick(opt.label)}`;
      const optLines = wrapText(ctx, optLabel, w - 44, makeFont(15, 500, ff));
      const optH = Math.max(46, optLines.length * 20 + 18);
      const optR: Rect = { x: x + 12, y: curY, w: w - 24, h: optH };
      ctx.fillStyle = active ? PALETTE.bgSurface : PALETTE.bgCanvas;
      ctx.fillRect(optR.x, optR.y, optR.w, optR.h);
      ctx.strokeStyle = active ? PALETTE.ruleActive : PALETTE.borderHairline;
      ctx.strokeRect(optR.x + 0.5, optR.y + 0.5, optR.w - 1, optR.h - 1);
      drawTextLines(
        ctx,
        optLines,
        optR.x + 10,
        optR.y + 9,
        20,
        active ? PALETTE.inkPrimary : PALETTE.inkMuted,
        makeFont(15, 500, ff),
      );
      addHit(
        hits,
        `clue:opt:${detail.item.id}:${version.versionId}:${opt.id}`,
        optR,
        () => {
          pinBlockedNotice = null;
          if (active) {
            extractedByVersion = removeExtractedClue(
              extractedByVersion,
              detail.item.id,
              version.versionId,
              opt.id,
            );
          } else {
            extractedByVersion = addExtractedClue(
              extractedByVersion,
              createExtractedClueFromOption(detail.item.id, version.versionId, opt),
            );
          }
          app?.invalidate();
        },
      );
      curY += optH + 6;
    }

    if (pinBlockedNotice) {
      curY = drawTextLines(
        ctx,
        wrapText(ctx, pinBlockedNotice, w - 24, makeFont(14, 500, ff)),
        x + 12,
        curY + 4,
        20,
        PALETTE.accentRed,
        makeFont(14, 500, ff),
      );
      curY += 6;
    }
    curY += 8;
    ctx.strokeStyle = PALETTE.borderHairline;
    ctx.strokeRect(x + 0.5, extStartY + 0.5, w - 1, curY - extStartY - 1);
    curY += 12;

    // Pin / Unpin / Replace action (gated by active clue extraction for fresh versions)
    const exactPinned = state.pinnedItems.some(
      (p) => p.itemId === detail.item.id && p.versionId === version.versionId,
    );
    const sameItemOtherPin = state.pinnedItems.find(
      (p) => p.itemId === detail.item.id && p.versionId !== version.versionId,
    );
    const pinLabel = exactPinned
      ? `${m.readerUnpinAction} (${detail.item.code} ${version.versionId})`
      : `${isZh ? '放入检验台' : 'Add to Dock'} (${detail.item.code} ${version.versionId})`;
    const pinR: Rect = { x, y: curY, w, h: 52 };
    ctx.fillStyle = exactPinned ? PALETTE.bgSurface : PALETTE.bgCanvas;
    ctx.fillRect(pinR.x, pinR.y, pinR.w, pinR.h);
    ctx.strokeStyle = exactPinned
      ? PALETTE.accentRed
      : canDockNow
        ? PALETTE.ruleActive
        : PALETTE.borderHairline;
    ctx.strokeRect(pinR.x + 0.5, pinR.y + 0.5, pinR.w - 1, pinR.h - 1);
    drawTextAction(ctx, pinR, pinLabel, ff, {
      bright: exactPinned || canDockNow,
      accent: exactPinned,
      fontSize: 18,
    });
    addHit(hits, `pin:toggle:${detail.item.id}:${version.versionId}`, pinR, () => {
      if (!exactPinned && !canDockNow) {
        pinBlockedNotice = isZh
          ? '请先在上方提取至少 1 处具体观察线索，再放入检验台。'
          : 'Extract at least 1 concrete observation clue above before docking.';
        showNotice(pinBlockedNotice);
        app?.invalidate();
        return;
      }
      pinBlockedNotice = null;
      const res = togglePinEvidence(pack, state, detail.item.id, version.versionId);
      state = res.state;
      if (res.status === 'pinned') {
        showNotice(isZh ? '已放入检验台' : 'Added to Dock');
      } else if (res.status === 'unpinned') {
        showNotice(isZh ? '已移出检验台' : 'Removed from Dock');
      } else if (res.status === 'full') {
        showNotice(m.readerPinFullHint);
      } else if (res.status === 'same_item_other_version') {
        showNotice(m.readerPinSameItemHint);
      }
      app?.invalidate();
    });
    curY += 60;

    if (sameItemOtherPin) {
      const repR: Rect = { x, y: curY, w, h: 46 };
      drawTextAction(
        ctx,
        repR,
        `${m.readerReplacePinAction} (${sameItemOtherPin.versionId} → ${version.versionId})`,
        ff,
        { align: 'left', accent: true, fontSize: 17 },
      );
      addHit(hits, `pin:replace:${detail.item.id}:${version.versionId}`, repR, () => {
        if (!canDockNow) {
          pinBlockedNotice = isZh
            ? '请先提取此版本的至少 1 处线索，再替换检验台引用。'
            : 'Extract at least 1 clue from this version before replacing the docked citation.';
          showNotice(pinBlockedNotice);
          app?.invalidate();
          return;
        }
        pinBlockedNotice = null;
        const res = replacePinnedVersion(pack, state, detail.item.id, version.versionId);
        state = res.state;
        showNotice(isZh ? '已替换固定版本' : 'Pinned version replaced');
        app?.invalidate();
      });
      curY += 50;
    }

    // Source & timestamp (always visible & non-spoiling)
    curY = drawTextLines(
      ctx,
      wrapText(
        ctx,
        `${m.readerSourceLabel}: ${sanitizePlayerText(pick(detail.item.source))}\n${m.readerTimeLabel}: ${isCctv && detail.item.id === 'E03-B' ? (isZh ? '案发前两周 · 未记录精确时刻' : 'Two weeks prior · time unrecorded') : version.recordedAt}`,
        w,
        makeFont(15, 450, ff),
      ),
      x,
      curY + 4,
      22,
      PALETTE.inkSecondary,
      makeFont(15, 450, ff),
    );
    curY += 12;
    drawHairline(ctx, x, curY, w);
    curY += 14;

    if (isCctv) {
      // Fair deduction rule: E03-A/B text equivalent, gesture features, and clue-revealing
      // body are collapsed by default. Players may actively toggle open, and image load
      // failure automatically expands full equivalent evidence so progress is never blocked.
      const feedId = detail.item.id as 'E03-A' | 'E03-B';
      const ui = cctvState[feedId];
      const spec = DOUYIN_CCTV_SPECS[feedId];
      const frame = spec.keyframes[ui.frameIdx] ?? spec.keyframes[0]!;
      const expanded = ui.transcriptOpen || cctvLoadError;

      const toggleLabel = expanded
        ? isZh
          ? cctvLoadError && !ui.transcriptOpen
            ? '▾ 等效文字记录与档案正文（因加载失败自动展开）'
            : '▾ 收起等效文字记录与档案正文'
          : cctvLoadError && !ui.transcriptOpen
            ? '▾ Text Equivalent & Record Body (Auto-expanded on error)'
            : '▾ Hide Text Equivalent & Record Body'
        : isZh
          ? '▸ 展开等效文字记录与档案正文（辅助阅读 / 无障碍）'
          : '▸ Show Text Equivalent & Record Body (Accessibility)';
      const toggleLines = wrapText(ctx, toggleLabel, w - 20, makeFont(17, 500, ff));
      const toggleH = Math.max(48, toggleLines.length * 24 + 20);
      const transR: Rect = { x, y: curY, w, h: toggleH };
      ctx.fillStyle = expanded ? PALETTE.bgSurface : PALETTE.bgCanvas;
      ctx.fillRect(transR.x, transR.y, transR.w, transR.h);
      ctx.strokeStyle = cctvLoadError
        ? PALETTE.accentRed
        : expanded
          ? PALETTE.ruleActive
          : PALETTE.borderHairline;
      ctx.strokeRect(transR.x + 0.5, transR.y + 0.5, transR.w - 1, transR.h - 1);
      drawTextLines(
        ctx,
        toggleLines,
        x + 12,
        curY + 10,
        24,
        expanded ? PALETTE.inkPrimary : PALETTE.inkMuted,
        makeFont(17, 500, ff),
      );
      addHit(hits, `cctv:transcript:${feedId}`, transR, () => {
        ui.transcriptOpen = !ui.transcriptOpen;
        app?.invalidate();
      });
      curY += toggleH + 10;

      if (expanded) {
        const panelStart = curY;
        const noteText =
          feedId === 'E03-A'
            ? isZh
              ? `${m.cctvTranscriptNotice}\n抖音版说明：E03-A 以 4 张案发当晚监控关键帧序列呈现（非连续录像）。\n当前帧：${pick(frame.alt)}`
              : `${m.cctvTranscriptNotice}\nDouyin edition note: E03-A uses 4 incident-night keyframes (still sequence, not continuous video).\nCurrent frame: ${pick(frame.alt)}`
            : `${m.cctvTranscriptNotice}\n${isZh ? '当前帧：' : 'Current frame: '}${pick(frame.alt)}`;
        curY = drawTextLines(
          ctx,
          wrapText(ctx, noteText, w - 24, makeFont(15, 450, ff)),
          x + 12,
          curY + 10,
          22,
          PALETTE.inkSecondary,
          makeFont(15, 450, ff),
        );
        curY += 10;
        curY = drawTextLines(
          ctx,
          wrapText(ctx, pick(version.summary), w - 24, makeFont(19, 400, ff)),
          x + 12,
          curY,
          28,
          PALETTE.inkPrimary,
          makeFont(19, 400, ff),
        );
        curY += 10;
        curY = drawTextLines(
          ctx,
          wrapText(
            ctx,
            sanitizePlayerText(pick(version.body)),
            w - 24,
            makeFont(17, 400, ff),
          ),
          x + 12,
          curY,
          26,
          PALETTE.inkMuted,
          makeFont(17, 400, ff),
        );
        if (version.keyFields && version.keyFields.length > 0) {
          curY += 10;
          drawHairline(ctx, x + 12, curY, w - 24);
          curY += 10;
          curY = drawTextLines(
            ctx,
            [m.readerFieldsHeading],
            x + 12,
            curY,
            24,
            PALETTE.inkSecondary,
            makeFont(15, 500, ff),
          );
          curY += 6;
          for (const kf of version.keyFields) {
            const line = `${pick(kf.label)}: ${pick(kf.value)}`;
            curY = drawTextLines(
              ctx,
              wrapText(ctx, line, w - 24, makeFont(16, 450, ff)),
              x + 12,
              curY,
              24,
              PALETTE.inkPrimary,
              makeFont(16, 450, ff),
            );
            curY += 6;
          }
        }
        curY += 10;
        ctx.strokeStyle = PALETTE.borderHairline;
        ctx.strokeRect(x + 0.5, panelStart + 0.5, w - 1, curY - panelStart - 1);
        curY += 12;
      } else {
        curY = drawTextLines(
          ctx,
          wrapText(
            ctx,
            isZh
              ? '提示：请先通过上方关键帧、放大拖拽与双画面对照自行观察；如需辅助阅读可主动展开等效文字记录。'
              : 'Tip: inspect the keyframes with zoom, drag, and dual compare first. Expand the text equivalent only if needed.',
            w,
            makeFont(15, 450, ff),
          ),
          x,
          curY + 2,
          22,
          PALETTE.inkSecondary,
          makeFont(15, 450, ff),
        );
        curY += 12;
      }
    } else {
      // Summary & full paragraphs
      curY = drawTextLines(
        ctx,
        wrapText(ctx, pick(version.summary), w, makeFont(20, 400, ff)),
        x,
        curY,
        30,
        PALETTE.inkPrimary,
        makeFont(20, 400, ff),
      );
      curY += 12;
      curY = drawTextLines(
        ctx,
        wrapText(ctx, sanitizePlayerText(pick(version.body)), w, makeFont(18, 400, ff)),
        x,
        curY,
        28,
        PALETTE.inkMuted,
        makeFont(18, 400, ff),
      );
      curY += 10;

      // Key structured fields
      if (version.keyFields && version.keyFields.length > 0) {
        curY += 8;
        drawHairline(ctx, x, curY, w);
        curY += 12;
        curY = drawTextLines(
          ctx,
          [m.readerFieldsHeading],
          x,
          curY,
          24,
          PALETTE.inkSecondary,
          makeFont(15, 500, ff),
        );
        curY += 6;
        for (const kf of version.keyFields) {
          const line = `${pick(kf.label)}: ${pick(kf.value)}`;
          curY = drawTextLines(
            ctx,
            wrapText(ctx, line, w, makeFont(16, 450, ff)),
            x,
            curY,
            24,
            PALETTE.inkPrimary,
            makeFont(16, 450, ff),
          );
          curY += 6;
        }
      }
    }

    // Audit log rows (E05-B / E10-A / E10-B)
    if (version.auditRows && version.auditRows.length > 0) {
      curY += 8;
      drawHairline(ctx, x, curY, w);
      curY += 12;
      curY = drawTextLines(
        ctx,
        [m.readerAuditHeading],
        x,
        curY,
        24,
        PALETTE.inkSecondary,
        makeFont(15, 500, ff),
      );
      curY += 6;
      for (const row of version.auditRows) {
        const rowLine = `${row.time} · ${pick(row.source)} · ${pick(row.eventLabel)} → ${pick(row.status)}`;
        curY = drawTextLines(
          ctx,
          wrapText(ctx, rowLine, w, makeFont(15, 450, ff)),
          x,
          curY,
          22,
          PALETTE.inkPrimary,
          makeFont(15, 450, ff),
        );
        curY += 4;
        drawHairline(ctx, x, curY, w);
        curY += 6;
      }
    }

    // Side-by-side comparison block for multi-version evidence
    if (compareVer) {
      curY += 12;
      drawHairline(ctx, x, curY, w, PALETTE.ruleActive);
      curY += 12;
      curY = drawTextLines(
        ctx,
        [
          `${m.readerCompareWithLabel}: ${compareVer.versionId} (${compareVer.recordedAt})`,
        ],
        x,
        curY,
        24,
        PALETTE.inkPrimary,
        makeFont(16, 500, ff),
      );
      curY = drawTextLines(
        ctx,
        wrapText(ctx, pick(compareVer.summary), w, makeFont(17, 400, ff)),
        x,
        curY + 6,
        25,
        PALETTE.inkMuted,
        makeFont(17, 400, ff),
      );
    }

    // E02-A death-timing review shortcut when T05 resolved
    if (
      detail.item.id === 'E02-A' &&
      state.progress.resolvedTriggerIds.includes('T05') &&
      !state.progress.unlockedVersionKeys.includes('E02-A@v2')
    ) {
      curY += 16;
      const revR: Rect = { x, y: curY, w, h: 56 };
      drawPrimaryButton(ctx, revR, m.e02DeathReviewRequestAction, ff, { fontSize: 19 });
      addHit(hits, 'e02:death-review', revR, () => {
        state = requestDeathTimingReview(pack, state);
        showNotice(
          isZh ? '已调阅独立死亡时间复核 (v2)' : 'Death timing review (v2) unlocked',
        );
        app?.invalidate();
      });
      curY += 66;
    }

    // Branching interviews
    if (
      detail.item.id === 'E04-B' ||
      detail.item.id === 'E07-B' ||
      detail.item.id === 'E10-C'
    ) {
      curY = renderInterviewSection(ctx, detail.item.id, x, curY, w);
    }

    // Quick jump to compare tab
    curY += 16;
    const goCmpR: Rect = { x, y: curY, w: 220, h: 48 };
    drawTextAction(
      ctx,
      goCmpR,
      `${isZh ? '前往比对栏' : 'Go to Compare'} (${state.pinnedItems.length}/${MAX_PINNED_EVIDENCE}) →`,
      ff,
      { align: 'left', bright: true, fontSize: 18 },
    );
    addHit(hits, 'reader:go-compare', goCmpR, () => switchTab('comparison'));

    return curY + 72;
  }

  function renderComparisonTab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const m = msg();
    let curY = y + 14;

    curY = drawTextLines(
      ctx,
      [m.comparisonHeading],
      x,
      curY,
      28,
      PALETTE.inkPrimary,
      makeFont(22, 400, ff),
    );
    curY += 10;

    // Two citation slots
    for (let slot = 0; slot < MAX_PINNED_EVIDENCE; slot += 1) {
      const pin = state.pinnedItems[slot];
      const sr: Rect = { x, y: curY, w, h: 80 };
      ctx.fillStyle = PALETTE.bgSurface;
      ctx.fillRect(sr.x, sr.y, sr.w, sr.h);
      ctx.strokeStyle = pin ? PALETTE.ruleActive : PALETTE.borderHairline;
      ctx.strokeRect(sr.x + 0.5, sr.y + 0.5, sr.w - 1, sr.h - 1);

      if (pin) {
        const item = pack.evidenceItems.find((e) => e.id === pin.itemId);
        drawTextLines(
          ctx,
          [`${pin.itemId} · ${pin.versionId}`],
          x + 14,
          curY + 12,
          20,
          PALETTE.inkSecondary,
          makeFont(14, 500, ff),
        );
        drawTextLines(
          ctx,
          wrapText(
            ctx,
            item ? pick(item.title) : pin.itemId,
            w - 180,
            makeFont(18, 450, ff),
          ).slice(0, 1),
          x + 14,
          curY + 38,
          24,
          PALETTE.inkPrimary,
          makeFont(18, 450, ff),
        );
        const locR: Rect = { x: x + w - 156, y: curY + 18, w: 72, h: 44 };
        const rmR: Rect = { x: x + w - 78, y: curY + 18, w: 68, h: 44 };
        drawTextAction(ctx, locR, isZh ? '定位' : 'Open', ff, {
          bright: true,
          fontSize: 16,
        });
        drawTextAction(ctx, rmR, isZh ? '移除' : 'Del', ff, {
          accent: true,
          fontSize: 16,
        });
        addHit(hits, `cmp:locate:${slot}`, locR, () => {
          state = locatePinnedEvidence(pack, state, pin);
          activeSurface = 'reader';
          scrollY = 0;
          app?.invalidate();
        });
        addHit(hits, `cmp:remove:${slot}`, rmR, () => {
          state = removePinnedEvidence(state, pin.itemId, pin.versionId);
          app?.invalidate();
        });
      } else {
        drawTextLines(
          ctx,
          [m.comparisonSlotEmpty],
          x + 14,
          curY + 28,
          24,
          PALETTE.inkSecondary,
          makeFont(16, 450, ff),
        );
      }
      curY += 90;
    }

    if (state.pinnedItems.length > 0) {
      const clrR: Rect = { x: x + w - 120, y: curY - 4, w: 120, h: 40 };
      drawTextAction(ctx, clrR, m.comparisonClearAction, ff, {
        align: 'right',
        fontSize: 16,
      });
      addHit(hits, 'cmp:clear', clrR, () => {
        state = clearPinnedEvidence(state);
        app?.invalidate();
      });
      curY += 40;
    }

    // Fixed neutral proposition list (never changes based on pinned evidence)
    curY += 8;
    curY = drawTextLines(
      ctx,
      [m.deductionPropositionHeading],
      x,
      curY,
      24,
      PALETTE.inkPrimary,
      makeFont(19, 500, ff),
    );
    curY += 8;

    for (const prop of DEDUCTION_PROPOSITIONS) {
      const active = state.selectedPropositionId === prop.id;
      const pr: Rect = { x, y: curY, w, h: 58 };
      if (active) {
        ctx.fillStyle = PALETTE.bgSurface;
        ctx.fillRect(pr.x, pr.y, pr.w, pr.h);
        ctx.fillStyle = PALETTE.accentRed;
        ctx.fillRect(pr.x, pr.y, 3, pr.h);
      }
      drawTextLines(
        ctx,
        [`${active ? '■ ' : '□ '}${pick(prop.label)}`],
        x + 12,
        curY + 10,
        22,
        active ? PALETTE.inkPrimary : PALETTE.inkMuted,
        makeFont(18, active ? 500 : 400, ff),
      );
      drawTextLines(
        ctx,
        wrapText(ctx, pick(prop.shortDesc), w - 24, makeFont(13, 450, ff)).slice(0, 1),
        x + 12,
        curY + 34,
        18,
        PALETTE.inkSecondary,
        makeFont(13, 450, ff),
      );
      addHit(hits, `prop:${prop.id}`, pr, () => {
        state = setDeductionProposition(state, prop.id);
        app?.invalidate();
      });
      curY += 60;
      drawHairline(ctx, x, curY, w);
      curY += 2;
    }

    // Primary Rosso Corsa Submit Button
    curY += 16;
    const submitR: Rect = { x, y: curY, w, h: 64 };
    const canSubmit =
      state.pinnedItems.length === 2 && state.selectedPropositionId !== null;
    drawPrimaryButton(ctx, submitR, m.comparisonSubmitAction, ff, {
      disabled: !canSubmit,
      pressed: pressedHitId === 'cmp:submit',
    });
    addHit(hits, 'cmp:submit', submitR, () => {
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
        const relevance = validateExtractedCluesForTrigger(
          fb.triggerId,
          citationPair,
          extractedByVersion,
        );
        if (!relevance.ok) {
          clueRelevanceError = pick(relevance.reason);
          app?.invalidate();
          return;
        }
        clueRelevanceError = null;
        archiveSeq += 1;
        archivedDeductions = archiveMatchedDeduction(
          archivedDeductions,
          fb,
          submittedProp,
          citationPair,
          archiveSeq,
        );
        recentStageAdvanced = true;
        // Auto-archive & clear dock so the next investigation starts clean.
        state = {
          ...clearPinnedEvidence(nextState),
          selectedPropositionId: null,
        };
      } else {
        clueRelevanceError = null;
        // Keep current evidence pair & claim intact on error for easy adjustment.
        state = nextState;
      }
      app?.invalidate();
    });
    curY += 78;

    // Clue relevance notice (when pair matches trigger but extracted clues are irrelevant)
    if (clueRelevanceError) {
      const relStartY = curY;
      curY += 14;
      curY = drawTextLines(
        ctx,
        [isZh ? '已提取线索不足以支撑判断' : 'Extracted Clues Insufficient'],
        x + 14,
        curY,
        24,
        PALETTE.accentRed,
        makeFont(19, 500, ff),
      );
      curY = drawTextLines(
        ctx,
        wrapText(ctx, clueRelevanceError, w - 28, makeFont(15, 400, ff)),
        x + 14,
        curY + 8,
        22,
        PALETTE.inkMuted,
        makeFont(15, 400, ff),
      );
      curY += 12;
      ctx.strokeStyle = PALETTE.accentRed;
      ctx.strokeRect(x + 0.5, relStartY + 0.5, w - 1, curY - relStartY - 1);
      curY += 16;
    }

    // Deduction Feedback
    const fb = state.deductionFeedback;
    if (fb) {
      const startY = curY;
      curY += 14;
      let title: string;
      let body: string;
      if (fb.status === 'matched') {
        title =
          fb.epistemicStatus === 'investigation_hypothesis'
            ? m.deductionFeedbackHypothesisTitle
            : m.deductionFeedbackMatchedTitle;
        body = `${pick(fb.successFeedback)}\n${pick(fb.resultConclusion)}`;
      } else if (fb.status === 'already_resolved') {
        title = m.deductionFeedbackAlreadyResolvedTitle;
        body = m.deductionFeedbackAlreadyResolvedBody;
      } else if (fb.status === 'proposition_mismatch') {
        title = m.deductionFeedbackPropositionMismatchTitle;
        body = m.deductionFeedbackPropositionMismatchBody;
      } else if (fb.status === 'need_two_distinct') {
        title = m.deductionFeedbackNeedTwoTitle;
        body = m.deductionFeedbackNeedTwoBody;
      } else if (fb.status === 'need_proposition') {
        title = m.deductionFeedbackNeedPropositionTitle;
        body = m.deductionFeedbackNeedPropositionBody;
      } else if (
        fb.status === 'version_mismatch' ||
        fb.status === 'required_version_locked'
      ) {
        title = m.deductionFeedbackVersionMismatchTitle;
        body = m.deductionFeedbackVersionMismatchBody;
      } else if (fb.status === 'prerequisite_missing') {
        title = m.deductionFeedbackPrerequisiteTitle;
        body = m.deductionFeedbackPrerequisiteBody;
      } else if (fb.status === 'locked_item' || fb.status === 'locked_version') {
        title = m.deductionFeedbackLockedTitle;
        body = m.deductionFeedbackLockedBody;
      } else {
        title = m.deductionFeedbackInsufficientTitle;
        body = m.deductionFeedbackInsufficientBody;
      }

      curY = drawTextLines(
        ctx,
        [title],
        x + 14,
        curY,
        24,
        fb.status === 'matched' ? PALETTE.inkPrimary : PALETTE.accentRed,
        makeFont(20, 500, ff),
      );
      curY = drawTextLines(
        ctx,
        wrapText(ctx, body, w - 28, makeFont(16, 400, ff)),
        x + 14,
        curY + 8,
        24,
        PALETTE.inkMuted,
        makeFont(16, 400, ff),
      );

      if (fb.status === 'matched' && fb.unlockedDelta.evidenceItemIds.length > 0) {
        for (const newId of fb.unlockedDelta.evidenceItemIds) {
          const jr: Rect = { x: x + 14, y: curY + 6, w: 220, h: 44 };
          drawTextAction(
            ctx,
            jr,
            `${m.deductionOpenUnlockedItemAction}: ${newId} →`,
            ff,
            {
              align: 'left',
              bright: true,
              fontSize: 17,
            },
          );
          addHit(hits, `cmp:jump:${newId}`, jr, () => openEvidenceItem(newId));
          curY += 46;
        }
      }

      curY += 12;
      ctx.strokeStyle = fb.status === 'matched' ? PALETTE.ruleActive : PALETTE.accentRed;
      ctx.strokeRect(x + 0.5, startY + 0.5, w - 1, curY - startY - 1);
      curY += 16;
    }

    // Endgame fact chain summary & Epistemic board
    const readiness = evaluateEndgameFactChain(pack, state.progress);
    const board = deriveEpistemicBoard(pack, state.progress);
    curY = drawTextLines(
      ctx,
      [`${m.endgameHeading} (${readiness.completedCount}/${readiness.totalCount})`],
      x,
      curY,
      24,
      PALETTE.inkPrimary,
      makeFont(18, 500, ff),
    );
    curY += 6;
    for (const p of readiness.pillars) {
      curY = drawTextLines(
        ctx,
        [`${p.completed ? '■' : '□'} ${pick(p.label)}`],
        x,
        curY,
        24,
        p.completed ? PALETTE.inkPrimary : PALETTE.inkSecondary,
        makeFont(16, 450, ff),
      );
    }

    if (archivedDeductions.length > 0) {
      curY += 14;
      drawHairline(ctx, x, curY, w);
      curY += 12;
      curY = drawTextLines(
        ctx,
        [
          isZh
            ? `已归档推理 (${archivedDeductions.length})`
            : `Archived Findings (${archivedDeductions.length})`,
        ],
        x,
        curY,
        24,
        PALETTE.inkPrimary,
        makeFont(18, 500, ff),
      );
      for (const entry of archivedDeductions) {
        curY = drawTextLines(
          ctx,
          wrapText(
            ctx,
            `[${entry.triggerId}] ${entry.citations.map((c) => `${c.itemId}@${c.versionId}`).join(' + ')}`,
            w,
            makeFont(14, 500, ff),
          ),
          x,
          curY + 8,
          20,
          PALETTE.inkSecondary,
          makeFont(14, 500, ff),
        );
        curY = drawTextLines(
          ctx,
          wrapText(ctx, pick(entry.conclusion), w, makeFont(15, 400, ff)),
          x,
          curY + 2,
          22,
          PALETTE.inkMuted,
          makeFont(15, 400, ff),
        );
        let rx = x;
        for (const cit of entry.citations) {
          const rr: Rect = { x: rx, y: curY + 2, w: 144, h: 38 };
          drawTextAction(
            ctx,
            rr,
            isZh
              ? `回查 ${cit.itemId} ${cit.versionId}`
              : `Open ${cit.itemId} ${cit.versionId}`,
            ff,
            { align: 'left', bright: true, fontSize: 14 },
          );
          addHit(
            hits,
            `cmp:revisit:${entry.triggerId}:${cit.itemId}:${cit.versionId}`,
            rr,
            () => openEvidenceItem(cit.itemId, cit.versionId),
          );
          rx += 152;
        }
        curY += 42;
      }
    }

    if (board.allEntries.length > 0) {
      curY += 14;
      drawHairline(ctx, x, curY, w);
      curY += 12;
      curY = drawTextLines(
        ctx,
        [`${m.deductionBoardHeading} (${board.allEntries.length})`],
        x,
        curY,
        24,
        PALETTE.inkPrimary,
        makeFont(18, 500, ff),
      );
      for (const entry of board.allEntries) {
        curY = drawTextLines(
          ctx,
          wrapText(
            ctx,
            `[${entry.triggerId}] ${pick(entry.hypothesisLabel)}`,
            w,
            makeFont(15, 500, ff),
          ),
          x,
          curY + 8,
          22,
          PALETTE.inkMuted,
          makeFont(15, 500, ff),
        );
      }
    }

    return curY + 40;
  }

  function renderCharactersTab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const m = msg();
    const chars = getVisibleCharacters(pack, state.progress).filter((c) => !c.isPlayer);
    const graph = projectRelationshipGraph(
      pack,
      state.progress,
      chars,
      state.notes.items,
    );

    let curY = y + 14;
    const dosR: Rect = { x, y: curY, w: 160, h: 46 };
    const grpR: Rect = { x: x + 170, y: curY, w: 160, h: 46 };
    drawTextAction(ctx, dosR, isZh ? '人物档案' : 'Dossiers', ff, {
      active: state.relationshipUi.subView === 'dossier',
      underline: true,
      fontSize: 19,
    });
    drawTextAction(ctx, grpR, isZh ? '关系图' : 'Graph', ff, {
      active: state.relationshipUi.subView === 'graph',
      underline: true,
      fontSize: 19,
    });
    addHit(hits, 'char:sub:dossier', dosR, () => {
      state = setCharacterSubView(state, 'dossier');
      app?.invalidate();
    });
    addHit(hits, 'char:sub:graph', grpR, () => {
      state = setCharacterSubView(state, 'graph');
      app?.invalidate();
    });
    curY += 56;
    drawHairline(ctx, x, curY, w);
    curY += 14;

    if (state.relationshipUi.subView === 'graph') {
      const gh = Math.round(w * 0.62);
      ctx.fillStyle = PALETTE.bgDeep;
      ctx.fillRect(x, curY, w, gh);
      ctx.strokeStyle = PALETTE.borderHairline;
      ctx.strokeRect(x + 0.5, curY + 0.5, w - 1, gh - 1);

      const nodePos = new Map<CharacterId, { px: number; py: number }>();
      for (const n of graph.nodes) {
        const rawX = x + (n.x / 1000) * w;
        const rawY = curY + (n.y / 600) * gh;
        nodePos.set(n.id, {
          px: Math.max(x + 60, Math.min(x + w - 60, rawX)),
          py: Math.max(curY + 30, Math.min(curY + gh - 30, rawY)),
        });
      }

      // Draw edges
      for (const edge of graph.edges) {
        const a = nodePos.get(edge.fromCharacterId);
        const b = nodePos.get(edge.toCharacterId);
        if (!a || !b) continue;
        const selected = state.relationshipUi.selectedRelationshipId === edge.id;
        ctx.save();
        if (edge.kind === 'player_hypothesis') ctx.setLineDash([6, 6]);
        ctx.strokeStyle = selected
          ? PALETTE.accentRed
          : edge.kind === 'confirmed'
            ? PALETTE.ruleActive
            : PALETTE.inkSecondary;
        ctx.lineWidth = selected ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(a.px, a.py);
        ctx.lineTo(b.px, b.py);
        ctx.stroke();
        ctx.restore();

        const mx = (a.px + b.px) / 2;
        const my = (a.py + b.py) / 2;
        addHit(
          hits,
          `rel:edge:${edge.id}`,
          { x: mx - 32, y: my - 24, w: 64, h: 48 },
          () => {
            state = selectRelationship(state, edge.id);
            app?.invalidate();
          },
        );
      }

      // Draw nodes
      for (const n of graph.nodes) {
        const pos = nodePos.get(n.id)!;
        const active = state.selectedCharacterId === n.id;
        const nr: Rect = { x: pos.px - 56, y: pos.py - 26, w: 112, h: 52 };
        ctx.fillStyle = active ? PALETTE.bgSurface : PALETTE.bgCanvas;
        ctx.fillRect(nr.x, nr.y, nr.w, nr.h);
        ctx.strokeStyle = active ? PALETTE.accentRed : PALETTE.ruleActive;
        ctx.strokeRect(nr.x + 0.5, nr.y + 0.5, nr.w - 1, nr.h - 1);
        ctx.font = makeFont(15, 500, ff);
        ctx.fillStyle = PALETTE.inkPrimary;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const shortName = pick(n.character.name).split(' ')[0] ?? n.id;
        ctx.fillText(shortName, pos.px, pos.py);
        addHit(hits, `rel:node:${n.id}`, nr, () => {
          state = selectCharacter(state, n.id);
          app?.invalidate();
        });
      }

      curY += gh + 16;

      // Edge list for unambiguous tapping
      curY = drawTextLines(
        ctx,
        [`${m.charactersRelationshipsHeading} (${graph.edges.length})`],
        x,
        curY,
        24,
        PALETTE.inkPrimary,
        makeFont(18, 500, ff),
      );
      for (const edge of graph.edges) {
        const active = state.relationshipUi.selectedRelationshipId === edge.id;
        const er: Rect = { x, y: curY + 6, w, h: 48 };
        drawTextAction(
          ctx,
          er,
          `${edge.kind === 'player_hypothesis' ? '[?]' : '—'} ${pick(edge.label)}`,
          ff,
          { active, align: 'left', fontSize: 17, underline: active },
        );
        addHit(hits, `rel:row:${edge.id}`, er, () => {
          state = selectRelationship(state, edge.id);
          app?.invalidate();
        });
        curY += 50;
        if (active) {
          curY = drawTextLines(
            ctx,
            wrapText(ctx, pick(edge.description), w - 12, makeFont(16, 400, ff)),
            x + 12,
            curY,
            24,
            PALETTE.inkMuted,
            makeFont(16, 400, ff),
          );
          if (edge.boundaryNote) {
            curY = drawTextLines(
              ctx,
              wrapText(ctx, pick(edge.boundaryNote), w - 12, makeFont(14, 450, ff)),
              x + 12,
              curY + 4,
              20,
              PALETTE.inkSecondary,
              makeFont(14, 450, ff),
            );
          }
          curY += 8;
        }
      }
      return curY + 32;
    }

    // Dossier view: character selector strip
    let cx = x;
    for (const c of chars) {
      const label = pick(c.name).split(' ')[0] ?? c.id;
      const cw = Math.max(76, label.length * 14 + 22);
      if (cx + cw > x + w) {
        cx = x;
        curY += 48;
      }
      const cr: Rect = { x: cx, y: curY, w: cw, h: 44 };
      drawTextAction(ctx, cr, label, ff, {
        active: state.selectedCharacterId === c.id,
        fontSize: 17,
        underline: true,
        underlineColor: PALETTE.accentRed,
      });
      addHit(hits, `char:sel:${c.id}`, cr, () => {
        state = selectCharacter(state, c.id);
        app?.invalidate();
      });
      cx += cw + 8;
    }
    curY += 54;

    const selected = chars.find((c) => c.id === state.selectedCharacterId) ?? chars[0];
    if (!selected) return curY;

    // Portrait resolution (strictly gated by unlock state!)
    let assetId = selected.visiblePortraitIds[0];
    if (
      selected.id === 'CHAR-ROBIN' &&
      state.partnerInterview.portraitVariant === 'private' &&
      isRobinAlternatePortraitUnlocked(state.progress)
    ) {
      assetId = 'ASSET-CHAR-ROBIN-PRIVATE';
    } else if (
      selected.id === 'CHAR-ALEX' &&
      portraitVariant.alex === 'private' &&
      isAlexAlternatePortraitUnlocked(state.progress)
    ) {
      assetId = 'ASSET-CHAR-ALEX-PRIVATE';
    }

    const portrait = assetId ? DOUYIN_CHARACTER_MEDIA[assetId] : undefined;
    if (portrait) {
      const pr: Rect = { x, y: curY, w, h: Math.round(w * 0.78) };
      drawMediaPlate(
        ctx,
        pr,
        portrait.src,
        pick(selected.name),
        `char-media:${selected.id}`,
        true,
      );
      curY += pr.h + 12;
    }

    if (
      (selected.id === 'CHAR-ROBIN' &&
        isRobinAlternatePortraitUnlocked(state.progress)) ||
      (selected.id === 'CHAR-ALEX' && isAlexAlternatePortraitUnlocked(state.progress))
    ) {
      const pubR: Rect = { x, y: curY, w: 140, h: 44 };
      const priR: Rect = { x: x + 150, y: curY, w: 160, h: 44 };
      const isPub =
        selected.id === 'CHAR-ROBIN'
          ? state.partnerInterview.portraitVariant === 'public'
          : portraitVariant.alex === 'public';
      drawTextAction(ctx, pubR, isZh ? '公开身份' : 'Public', ff, {
        active: isPub,
        underline: true,
        fontSize: 16,
      });
      drawTextAction(ctx, priR, isZh ? '另一外观/状态' : 'Alternate', ff, {
        active: !isPub,
        underline: true,
        fontSize: 16,
      });
      addHit(hits, `char:var:pub:${selected.id}`, pubR, () => {
        if (selected.id === 'CHAR-ROBIN') {
          state = setPartnerPortraitVariant(state, 'public');
        } else {
          portraitVariant = { alex: 'public' };
        }
        app?.invalidate();
      });
      addHit(hits, `char:var:pri:${selected.id}`, priR, () => {
        if (selected.id === 'CHAR-ROBIN') {
          state = setPartnerPortraitVariant(state, 'private');
        } else {
          portraitVariant = { alex: 'private' };
        }
        app?.invalidate();
      });
      curY += 52;
    }

    curY = drawTextLines(
      ctx,
      [pick(selected.name)],
      x,
      curY,
      32,
      PALETTE.inkPrimary,
      makeFont(26, 400, ff),
    );
    curY = drawTextLines(
      ctx,
      [pick(selected.role)],
      x,
      curY + 4,
      24,
      PALETTE.inkSecondary,
      makeFont(16, 450, ff),
    );
    curY = drawTextLines(
      ctx,
      wrapText(ctx, pick(selected.publicProfile.background), w, makeFont(17, 400, ff)),
      x,
      curY + 12,
      26,
      PALETTE.inkMuted,
      makeFont(17, 400, ff),
    );

    if (selected.visibleHiddenFacts.length > 0) {
      curY += 14;
      drawHairline(ctx, x, curY, w);
      curY += 12;
      curY = drawTextLines(
        ctx,
        [m.charactersConfirmedNotesHeading],
        x,
        curY,
        24,
        PALETTE.inkPrimary,
        makeFont(17, 500, ff),
      );
      for (const hf of selected.visibleHiddenFacts) {
        curY = drawTextLines(
          ctx,
          wrapText(ctx, `· ${pick(hf.summary)}`, w, makeFont(16, 400, ff)),
          x,
          curY + 6,
          24,
          PALETTE.inkPrimary,
          makeFont(16, 400, ff),
        );
      }
    }

    const intId = getCharacterInterviewItemId(state.progress, selected.id);
    if (intId) {
      curY += 16;
      const ir: Rect = { x, y: curY, w: 260, h: 48 };
      drawTextAction(
        ctx,
        ir,
        `${isZh ? '打开访谈记录' : 'Open Interview'} (${intId}) →`,
        ff,
        { align: 'left', bright: true, fontSize: 18 },
      );
      addHit(hits, `char:interview:${intId}`, ir, () => openEvidenceItem(intId));
      curY += 54;
    }

    return curY + 32;
  }

  function renderTimelineTab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const allEvents = projectTimelineEvents(pack, state.progress);
    const f = state.timelineUi.filters;
    const events = allEvents.filter(
      (ev) => f.eventType === 'all' || ev.epistemicStatus === f.eventType,
    );

    let curY = y + 14;
    curY = drawTextLines(
      ctx,
      [`${isZh ? '互动时间线' : 'Timeline'} (${events.length})`],
      x,
      curY,
      28,
      PALETTE.inkPrimary,
      makeFont(22, 400, ff),
    );
    curY += 10;

    // Simple epistemic filter strip
    const filterOpts: Array<{ id: typeof f.eventType; label: string }> = [
      { id: 'all', label: isZh ? '全部' : 'All' },
      { id: 'objective_fact', label: isZh ? '事实' : 'Fact' },
      { id: 'witness_testimony', label: isZh ? '证词' : 'Testimony' },
      { id: 'investigation_hypothesis', label: isZh ? '推测' : 'Hyp.' },
    ];
    let fx = x;
    for (const opt of filterOpts) {
      const fw = Math.max(76, opt.label.length * 16 + 20);
      if (fx + fw > x + w && fx > x) {
        fx = x;
        curY += 48;
      }
      const fr: Rect = { x: fx, y: curY, w: fw, h: 44 };
      drawTextAction(ctx, fr, opt.label, ff, {
        active: f.eventType === opt.id,
        underline: true,
        fontSize: 17,
      });
      addHit(hits, `tl:filter:${opt.id}`, fr, () => {
        state = setTimelineFilters(state, { eventType: opt.id });
        app?.invalidate();
      });
      fx += fw + 8;
    }
    curY += 54;

    // Comparison banner if 2 events selected
    if (state.timelineUi.selectedCompareEventIds.length === 2) {
      const evA = allEvents.find(
        (e) => e.id === state.timelineUi.selectedCompareEventIds[0],
      );
      const evB = allEvents.find(
        (e) => e.id === state.timelineUi.selectedCompareEventIds[1],
      );
      if (evA && evB) {
        const cmp = compareTimelineEvents(evA, evB);
        const startY = curY;
        curY += 10;
        const deltaStr =
          cmp.minuteDelta === null
            ? isZh
              ? '先后待核验'
              : 'Order pending'
            : `${cmp.minuteDelta} min`;
        curY = drawTextLines(
          ctx,
          [`${evA.id} ↔ ${evB.id} · ${cmp.relation} · ${deltaStr}`],
          x + 10,
          curY,
          24,
          PALETTE.inkPrimary,
          makeFont(16, 500, ff),
        );
        const clrR: Rect = { x: x + w - 100, y: startY + 2, w: 92, h: 38 };
        drawTextAction(ctx, clrR, isZh ? '清除对照' : 'Clear', ff, {
          align: 'right',
          fontSize: 15,
        });
        addHit(hits, 'tl:clear-cmp', clrR, () => {
          state = clearTimelineCompareEvents(state);
          app?.invalidate();
        });
        curY += 12;
        ctx.strokeStyle = PALETTE.ruleActive;
        ctx.strokeRect(x + 0.5, startY + 0.5, w - 1, curY - startY - 1);
        curY += 12;
      }
    }

    for (const ev of events) {
      const isCmp = state.timelineUi.selectedCompareEventIds.includes(ev.id);
      const expanded = state.timelineUi.expandedHistoryEventIds.includes(ev.id);

      ctx.font = makeFont(14, 500, ff);
      ctx.fillStyle = isCmp ? PALETTE.accentRed : PALETTE.inkSecondary;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `${ev.id} · ${pick(ev.displayTime)} · ${getEpistemicText(ev.epistemicStatus)}`,
        x,
        curY,
      );
      curY += 22;

      const textLines = wrapText(
        ctx,
        pick(ev.currentInterpretation),
        w,
        makeFont(17, 400, ff),
      );
      curY = drawTextLines(
        ctx,
        textLines,
        x,
        curY,
        25,
        PALETTE.inkPrimary,
        makeFont(17, 400, ff),
      );

      const cmpBtnR: Rect = { x, y: curY + 4, w: 120, h: 42 };
      const histBtnR: Rect = { x: x + 132, y: curY + 4, w: 140, h: 42 };
      drawTextAction(
        ctx,
        cmpBtnR,
        isCmp ? (isZh ? '移出对照' : 'Uncompare') : isZh ? '加入对照' : 'Compare',
        ff,
        { align: 'left', accent: isCmp, fontSize: 16 },
      );
      addHit(hits, `tl:cmp:${ev.id}`, cmpBtnR, () => {
        state = selectTimelineEvent(state, ev.id);
        state = toggleTimelineCompareEvent(state, ev.id);
        app?.invalidate();
      });

      if (ev.hasUpdatedInterpretation) {
        drawTextAction(
          ctx,
          histBtnR,
          expanded
            ? isZh
              ? '收起历史'
              : 'Hide history'
            : isZh
              ? `变更记录(${ev.interpretationHistory.length})`
              : `History(${ev.interpretationHistory.length})`,
          ff,
          { align: 'left', bright: expanded, fontSize: 16 },
        );
        addHit(hits, `tl:hist:${ev.id}`, histBtnR, () => {
          state = toggleTimelineHistoryEvent(state, ev.id);
          app?.invalidate();
        });
      }
      curY += 48;

      if (expanded) {
        for (const hItem of ev.interpretationHistory) {
          curY = drawTextLines(
            ctx,
            wrapText(
              ctx,
              `· ${pick(hItem.label)}: ${pick(hItem.text)}`,
              w - 16,
              makeFont(15, 450, ff),
            ),
            x + 12,
            curY,
            21,
            PALETTE.inkMuted,
            makeFont(15, 450, ff),
          );
          curY += 6;
        }
      }

      drawHairline(ctx, x, curY, w);
      curY += 12;
    }

    return curY + 32;
  }

  function renderNotesTab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    let curY = y + 14;

    curY = drawTextLines(
      ctx,
      [isZh ? '预设笔记与证据收藏' : 'Preset Notes & Bookmarks'],
      x,
      curY,
      28,
      PALETTE.inkPrimary,
      makeFont(22, 400, ff),
    );
    curY = drawTextLines(
      ctx,
      wrapText(
        ctx,
        isZh
          ? '抖音容器不支持自由文本输入，已改为固定预设笔记、人员关联与证据版本收藏。'
          : 'Douyin container disallows free text input. Use fixed templates, links, and version bookmarks.',
        w,
        makeFont(15, 450, ff),
      ),
      x,
      curY + 4,
      22,
      PALETTE.inkSecondary,
      makeFont(15, 450, ff),
    );
    curY += 12;

    // Template chooser
    for (const tpl of DOUYIN_PRESET_NOTE_TEMPLATES) {
      const active = noteDraft.presetId === tpl.id;
      const tr: Rect = { x, y: curY, w, h: 48 };
      if (active) {
        ctx.fillStyle = PALETTE.bgSurface;
        ctx.fillRect(tr.x, tr.y, tr.w, tr.h);
        ctx.fillStyle = PALETTE.accentRed;
        ctx.fillRect(tr.x, tr.y, 3, tr.h);
      }
      drawTextAction(
        ctx,
        tr,
        `${active ? '■ ' : '□ '}[${pick(DOUYIN_NOTE_KIND_LABELS[tpl.kind])}] ${pick(tpl.title)}`,
        ff,
        { active, align: 'left', fontSize: 16, paddingX: 12 },
      );
      addHit(hits, `note:tpl:${tpl.id}`, tr, () => {
        noteDraft.presetId = tpl.id;
        app?.invalidate();
      });
      curY += 50;
    }

    // Optional attach pinned toggle
    const attachR: Rect = { x, y: curY + 4, w, h: 44 };
    drawTextAction(
      ctx,
      attachR,
      `${noteDraft.attachPinned ? '■' : '□'} ${isZh ? `关联当前已固定证据 (${state.pinnedItems.length})` : `Attach pinned items (${state.pinnedItems.length})`}`,
      ff,
      { align: 'left', bright: noteDraft.attachPinned, fontSize: 16 },
    );
    addHit(hits, 'note:attach-pinned', attachR, () => {
      noteDraft.attachPinned = !noteDraft.attachPinned;
      app?.invalidate();
    });
    curY += 50;

    // Optional character links (for relationship hypothesis)
    const chars = getVisibleCharacters(pack, state.progress).filter((c) => !c.isPlayer);
    let cx = x;
    for (const c of chars) {
      const selected = noteDraft.selectedCharIds.includes(c.id);
      const label = pick(c.name).split(' ')[0] ?? c.id;
      const cw = Math.max(76, label.length * 14 + 26);
      if (cx + cw > x + w) {
        cx = x;
        curY += 44;
      }
      const cr: Rect = { x: cx, y: curY, w: cw, h: 40 };
      drawTextAction(ctx, cr, `${selected ? '■' : '□'}${label}`, ff, {
        active: selected,
        fontSize: 15,
      });
      addHit(hits, `note:char:${c.id}`, cr, () => {
        if (selected) {
          noteDraft.selectedCharIds = noteDraft.selectedCharIds.filter(
            (id) => id !== c.id,
          );
        } else {
          noteDraft.selectedCharIds = [...noteDraft.selectedCharIds, c.id].slice(-2);
        }
        app?.invalidate();
      });
      cx += cw + 6;
    }
    curY += 52;

    const saveR: Rect = { x, y: curY, w, h: 56 };
    drawPrimaryButton(ctx, saveR, isZh ? '保存预设笔记' : 'Save Preset Note', ff, {
      fontSize: 20,
    });
    addHit(hits, 'note:save', saveR, () => {
      const tpl =
        DOUYIN_PRESET_NOTE_TEMPLATES.find((t) => t.id === noteDraft.presetId) ??
        DOUYIN_PRESET_NOTE_TEMPLATES[0]!;
      const citations = noteDraft.attachPinned ? state.pinnedItems : [];
      const endpoints =
        tpl.kind === 'relationship_hypothesis' && noteDraft.selectedCharIds.length === 2
          ? {
              fromCharacterId: noteDraft.selectedCharIds[0]!,
              toCharacterId: noteDraft.selectedCharIds[1]!,
            }
          : null;
      state = addDeductionNote(pack, state, {
        title: pick(tpl.title),
        body: pick(tpl.body),
        kind: tpl.kind,
        citations,
        characterIds: noteDraft.selectedCharIds,
        relationshipEndpoints: endpoints,
      });
      showNotice(isZh ? '已保存至当前会话笔记' : 'Saved to session notes');
      app?.invalidate();
    });
    curY += 72;

    // Kind filter
    const kinds: Array<{ id: 'all' | DeductionNoteKind; label: string }> = [
      { id: 'all', label: isZh ? '全部' : 'All' },
      { id: 'hypothesis', label: pick(DOUYIN_NOTE_KIND_LABELS.hypothesis) },
      {
        id: 'relationship_hypothesis',
        label: pick(DOUYIN_NOTE_KIND_LABELS.relationship_hypothesis),
      },
      { id: 'observation', label: pick(DOUYIN_NOTE_KIND_LABELS.observation) },
      { id: 'open_question', label: pick(DOUYIN_NOTE_KIND_LABELS.open_question) },
    ];
    let kx = x;
    for (const k of kinds) {
      const kw = Math.max(68, k.label.length * 14 + 16);
      if (kx + kw > x + w) {
        kx = x;
        curY += 42;
      }
      const kr: Rect = { x: kx, y: curY, w: kw, h: 40 };
      drawTextAction(ctx, kr, k.label, ff, {
        active: state.notes.filters.kind === k.id,
        underline: true,
        fontSize: 15,
      });
      addHit(hits, `note:filter:${k.id}`, kr, () => {
        state = setNotesFilters(state, { kind: k.id });
        app?.invalidate();
      });
      kx += kw + 6;
    }
    curY += 48;
    drawHairline(ctx, x, curY, w);
    curY += 12;

    const visibleNotes = filterDeductionNotes(
      state.notes.items,
      state.notes.filters,
      pack,
      locale,
    );
    if (visibleNotes.length === 0) {
      curY = drawTextLines(
        ctx,
        [isZh ? '暂无已保存的预设笔记。' : 'No saved notes yet.'],
        x,
        curY,
        24,
        PALETTE.inkSecondary,
        makeFont(16, 450, ff),
      );
      return curY + 40;
    }

    for (const note of visibleNotes) {
      curY = drawTextLines(
        ctx,
        [`[${pick(DOUYIN_NOTE_KIND_LABELS[note.kind])}] ${note.title}`],
        x,
        curY,
        24,
        PALETTE.inkPrimary,
        makeFont(18, 500, ff),
      );
      curY = drawTextLines(
        ctx,
        wrapText(ctx, note.body, w, makeFont(15, 450, ff)),
        x,
        curY + 4,
        22,
        PALETTE.inkMuted,
        makeFont(15, 450, ff),
      );
      if (note.citations.length > 0) {
        let bx = x;
        for (const cit of note.citations) {
          const cl = `${cit.itemId}@${cit.versionId}`;
          const cw = 128;
          if (bx + cw > x + w && bx > x) {
            bx = x;
            curY += 42;
          }
          const cr: Rect = { x: bx, y: curY + 4, w: cw, h: 38 };
          drawTextAction(ctx, cr, cl, ff, {
            align: 'left',
            bright: true,
            fontSize: 15,
          });
          addHit(hits, `note:cit:${note.id}:${cl}`, cr, () => {
            state = locatePinnedEvidence(pack, state, cit);
            activeSurface = 'reader';
            scrollY = 0;
            app?.invalidate();
          });
          bx += cw + 8;
        }
        curY += 44;
      }
      const delR: Rect = { x: x + w - 80, y: curY, w: 80, h: 40 };
      drawTextAction(ctx, delR, isZh ? '删除' : 'Delete', ff, {
        align: 'right',
        accent: true,
        fontSize: 15,
      });
      addHit(hits, `note:del:${note.id}`, delR, () => {
        state = deleteDeductionNote(state, note.id);
        app?.invalidate();
      });
      curY += 44;
      drawHairline(ctx, x, curY, w);
      curY += 10;
    }

    return curY + 32;
  }

  function renderReportTab(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
  ): number {
    const ff = fontFamily();
    const isZh = locale === 'zh-CN';
    const m = msg();
    const cr = state.closingReport;
    let curY = y + 14;

    // Active ending screen!
    if (cr.activeEnding) {
      const end = cr.activeEnding;
      const endingObj = pack.endings.find((e) => e.id === end.endingId);
      const isTrue = end.endingKind === 'true';

      curY = drawTextLines(
        ctx,
        [
          `${end.endingId} · ${isTrue ? (isZh ? '完整真相结论' : 'Truth Verified') : isZh ? '阶段性结案分支' : 'Closing Branch'}`,
        ],
        x,
        curY,
        24,
        isTrue ? PALETTE.inkPrimary : PALETTE.accentRed,
        makeFont(16, 500, ff),
      );
      curY = drawTextLines(
        ctx,
        wrapText(
          ctx,
          endingObj ? pick(endingObj.title) : end.endingId,
          w,
          makeFont(28, 400, ff),
        ),
        x,
        curY + 6,
        36,
        PALETTE.inkPrimary,
        makeFont(28, 400, ff),
      );
      curY = drawTextLines(
        ctx,
        wrapText(ctx, pick(end.resolvedSummary), w, makeFont(19, 400, ff)),
        x,
        curY + 12,
        28,
        PALETTE.inkPrimary,
        makeFont(19, 400, ff),
      );
      curY = drawTextLines(
        ctx,
        wrapText(ctx, pick(end.resolvedNarrative), w, makeFont(17, 400, ff)),
        x,
        curY + 12,
        26,
        PALETTE.inkMuted,
        makeFont(17, 400, ff),
      );

      if (endingObj) {
        curY += 12;
        drawHairline(ctx, x, curY, w);
        curY += 12;
        curY = drawTextLines(
          ctx,
          wrapText(ctx, pick(endingObj.postEndingGuidance), w, makeFont(15, 450, ff)),
          x,
          curY,
          22,
          PALETTE.inkSecondary,
          makeFont(15, 450, ff),
        );
      }

      if (end.matchedPathId) {
        curY = drawTextLines(
          ctx,
          [`${isZh ? '验证路径' : 'Path'}: ${end.matchedPathId}`],
          x,
          curY + 8,
          22,
          PALETTE.inkSecondary,
          makeFont(14, 500, ff),
        );
      }

      curY += 20;
      const retR: Rect = { x, y: curY, w, h: 60 };
      drawPrimaryButton(
        ctx,
        retR,
        isZh ? '返回提交前复查' : 'Return to Snapshot & Review',
        ff,
        { fontSize: 20 },
      );
      addHit(hits, 'ending:return', retR, () => {
        endingConfirmRestart = false;
        state = returnToPreSubmissionSnapshot(state, end.snapshotId, 'evidence');
        activeSurface = 'desk';
        scrollY = 0;
        app?.invalidate();
      });
      curY += 72;

      const restartR: Rect = { x, y: curY, w, h: 52 };
      ctx.strokeStyle = PALETTE.borderHairline;
      ctx.strokeRect(restartR.x + 0.5, restartR.y + 0.5, restartR.w - 1, restartR.h - 1);
      drawTextAction(
        ctx,
        restartR,
        endingConfirmRestart
          ? isZh
            ? '确认清空进度并重新开始？'
            : 'Confirm full restart?'
          : isZh
            ? '重新开始本案'
            : 'Restart Case',
        ff,
        { accent: endingConfirmRestart, bright: !endingConfirmRestart, fontSize: 18 },
      );
      addHit(hits, 'ending:restart', restartR, () => {
        if (!endingConfirmRestart) {
          endingConfirmRestart = true;
          app?.invalidate();
          return;
        }
        endingConfirmRestart = false;
        state = skipWorkbenchTutorial(restartWorkbenchCase(pack, state));
        extractedByVersion = {};
        archivedDeductions = [];
        archiveSeq = 0;
        recentStageAdvanced = false;
        pinBlockedNotice = null;
        clueRelevanceError = null;
        frameMarkMode['E03-A'] = false;
        frameMarkMode['E03-B'] = false;
        activeSurface = 'desk';
        scrollY = 0;
        app?.invalidate();
      });

      return curY + 80;
    }

    // Structured closing report draft
    curY = drawTextLines(
      ctx,
      [m.reportHeading],
      x,
      curY,
      28,
      PALETTE.inkPrimary,
      makeFont(22, 400, ff),
    );
    curY += 8;

    // Step indicator (fill / check / preview)
    const steps: Array<{ id: 'fill' | 'check' | 'preview'; label: string }> = [
      { id: 'fill', label: isZh ? '1 填写' : '1 Fill' },
      { id: 'check', label: isZh ? '2 核查' : '2 Check' },
      { id: 'preview', label: isZh ? '3 确认' : '3 Submit' },
    ];
    const sw = Math.floor(w / 3);
    steps.forEach((s, i) => {
      const sr: Rect = { x: x + i * sw, y: curY, w: sw, h: 44 };
      drawTextAction(ctx, sr, s.label, ff, {
        active: cr.step === s.id,
        underline: true,
        underlineColor: PALETTE.accentRed,
        fontSize: 17,
      });
      addHit(hits, `report:step:${s.id}`, sr, () => {
        state = setReportStep(state, s.id);
        app?.invalidate();
      });
    });
    curY += 54;

    const draft = cr.draft;
    const structure = checkReportDraftStructure(pack, state);

    // 1. Death Nature
    curY = drawTextLines(
      ctx,
      [isZh ? '死亡性质判定' : 'Death Classification'],
      x,
      curY,
      24,
      PALETTE.inkPrimary,
      makeFont(18, 500, ff),
    );
    const dnOpts: Array<{ id: DeathNatureChoice; label: string }> = [
      { id: 'intentional_homicide', label: isZh ? '他杀' : 'Homicide' },
      { id: 'accident', label: isZh ? '意外事故' : 'Accident' },
      { id: 'insufficient_evidence', label: isZh ? '证据不足' : 'Insufficient' },
    ];
    const dw = Math.floor((w - 12) / 3);
    dnOpts.forEach((opt, i) => {
      const dr: Rect = { x: x + i * (dw + 6), y: curY + 6, w: dw, h: 46 };
      const act = draft.deathNature === opt.id;
      ctx.fillStyle = act ? PALETTE.bgSurface : PALETTE.bgCanvas;
      ctx.fillRect(dr.x, dr.y, dr.w, dr.h);
      ctx.strokeStyle = act ? PALETTE.accentRed : PALETTE.borderHairline;
      ctx.strokeRect(dr.x + 0.5, dr.y + 0.5, dr.w - 1, dr.h - 1);
      drawTextAction(ctx, dr, opt.label, ff, { active: act, fontSize: 16 });
      addHit(hits, `report:dn:${opt.id}`, dr, () => {
        state = setReportDeathNature(state, opt.id);
        app?.invalidate();
      });
    });
    curY += 64;

    // 2. Three persons × 3 boolean fields
    const drawBoolRow = (
      label: string,
      value: boolean | null,
      id: string,
      onSet: (v: boolean) => void,
    ) => {
      curY = drawTextLines(
        ctx,
        [label],
        x,
        curY + 4,
        22,
        PALETTE.inkMuted,
        makeFont(16, 450, ff),
      );
      const halfW = Math.floor((w - 8) / 2);
      const yesR: Rect = { x, y: curY + 4, w: halfW, h: 42 };
      const noR: Rect = { x: x + halfW + 8, y: curY + 4, w: halfW, h: 42 };
      for (const [rr, val, txt] of [
        [yesR, true, isZh ? '是' : 'Yes'],
        [noR, false, isZh ? '否' : 'No'],
      ] as const) {
        const act = value === val;
        ctx.fillStyle = act ? PALETTE.bgSurface : PALETTE.bgCanvas;
        ctx.fillRect(rr.x, rr.y, rr.w, rr.h);
        ctx.strokeStyle = act ? PALETTE.ruleActive : PALETTE.borderHairline;
        ctx.strokeRect(rr.x + 0.5, rr.y + 0.5, rr.w - 1, rr.h - 1);
        drawTextAction(ctx, rr, txt, ff, { active: act, fontSize: 16 });
        addHit(hits, `${id}:${val ? 'yes' : 'no'}`, rr, () => {
          onSet(val);
          app?.invalidate();
        });
      }
      curY += 54;
    };

    curY = drawTextLines(
      ctx,
      [isZh ? 'Daniel Reed（CEO）' : 'Daniel Reed (CEO)'],
      x,
      curY,
      24,
      PALETTE.inkPrimary,
      makeFont(17, 500, ff),
    );
    drawBoolRow(
      isZh ? '存在犯罪意图' : 'Has intent',
      draft.ceo.hasIntent,
      'rep:ceo:intent',
      (v) => {
        state = setReportPersonField(state, 'ceo', 'hasIntent', v);
      },
    );
    drawBoolRow(
      isZh ? '实施犯罪企图' : 'Committed attempt',
      draft.ceo.committedAttempt,
      'rep:ceo:attempt',
      (v) => {
        state = setReportPersonField(state, 'ceo', 'committedAttempt', v);
      },
    );
    drawBoolRow(
      isZh ? '实际造成死亡' : 'Caused death',
      draft.ceo.causedDeath,
      'rep:ceo:death',
      (v) => {
        state = setReportPersonField(state, 'ceo', 'causedDeath', v);
      },
    );

    curY += 6;
    curY = drawTextLines(
      ctx,
      [isZh ? 'Robin Hale（伴侣）' : 'Robin Hale (Partner)'],
      x,
      curY,
      24,
      PALETTE.inkPrimary,
      makeFont(17, 500, ff),
    );
    drawBoolRow(
      isZh ? '第一发现人' : 'First responder',
      draft.partner.isFirstResponder,
      'rep:partner:first',
      (v) => {
        state = setReportPersonField(state, 'partner', 'isFirstResponder', v);
      },
    );
    drawBoolRow(
      isZh ? '隐瞒到访或改变现场' : 'Concealed / altered scene',
      draft.partner.concealedOrAlteredScene,
      'rep:partner:alter',
      (v) => {
        state = setReportPersonField(state, 'partner', 'concealedOrAlteredScene', v);
      },
    );
    drawBoolRow(
      isZh ? '实际造成死亡' : 'Caused death',
      draft.partner.causedDeath,
      'rep:partner:death',
      (v) => {
        state = setReportPersonField(state, 'partner', 'causedDeath', v);
      },
    );

    curY += 6;
    curY = drawTextLines(
      ctx,
      [isZh ? 'Elliot Shaw（律师）' : 'Elliot Shaw (Lawyer)'],
      x,
      curY,
      24,
      PALETTE.inkPrimary,
      makeFont(17, 500, ff),
    );
    drawBoolRow(
      isZh ? '不当泄露信息' : 'Leaked info',
      draft.lawyer.leakedInfo,
      'rep:lawyer:leak',
      (v) => {
        state = setReportPersonField(state, 'lawyer', 'leakedInfo', v);
      },
    );
    drawBoolRow(
      isZh ? '知晓犯罪意图' : 'Knew criminal intent',
      draft.lawyer.knewCriminalIntent,
      'rep:lawyer:knew',
      (v) => {
        state = setReportPersonField(state, 'lawyer', 'knewCriminalIntent', v);
      },
    );
    drawBoolRow(
      isZh ? '实际造成死亡' : 'Caused death',
      draft.lawyer.causedDeath,
      'rep:lawyer:death',
      (v) => {
        state = setReportPersonField(state, 'lawyer', 'causedDeath', v);
      },
    );

    // 3. Citations picker
    curY += 10;
    drawHairline(ctx, x, curY, w);
    curY += 12;
    curY = drawTextLines(
      ctx,
      [
        `${isZh ? '引用已解锁证据版本' : 'Cited Unlocked Versions'} (${draft.citations.length})`,
      ],
      x,
      curY,
      24,
      PALETTE.inkPrimary,
      makeFont(18, 500, ff),
    );
    const togglePickerR: Rect = { x, y: curY + 4, w: 220, h: 44 };
    drawTextAction(
      ctx,
      togglePickerR,
      reportPickerOpen
        ? isZh
          ? '收起可选档案'
          : 'Hide Evidence List'
        : isZh
          ? '+ 选择引用证据版本'
          : '+ Add Citations',
      ff,
      { align: 'left', bright: true, fontSize: 16 },
    );
    addHit(hits, 'report:picker-toggle', togglePickerR, () => {
      reportPickerOpen = !reportPickerOpen;
      app?.invalidate();
    });
    if (draft.citations.length > 0) {
      const clrCitR: Rect = { x: x + w - 120, y: curY + 4, w: 120, h: 44 };
      drawTextAction(ctx, clrCitR, isZh ? '清空引用' : 'Clear', ff, {
        align: 'right',
        fontSize: 15,
      });
      addHit(hits, 'report:clear-cit', clrCitR, () => {
        state = clearReportCitations(state);
        app?.invalidate();
      });
    }
    curY += 50;

    if (reportPickerOpen) {
      const unlockedItems = getVisibleEvidenceItems(pack, state.progress);
      for (const item of unlockedItems) {
        for (const ver of item.versions) {
          const cit: EvidenceCitation = { itemId: item.id, versionId: ver.versionId };
          const key = versionKey(cit.itemId, cit.versionId);
          const selected = draft.citations.some(
            (c) => versionKey(c.itemId, c.versionId) === key,
          );
          const vr: Rect = { x, y: curY, w, h: 42 };
          drawTextAction(
            ctx,
            vr,
            `${selected ? '■' : '□'} ${item.code} ${ver.versionId} · ${pick(item.title).slice(0, 14)}`,
            ff,
            { active: selected, align: 'left', fontSize: 15 },
          );
          addHit(hits, `report:cit-opt:${key}`, vr, () => {
            state = selected
              ? removeReportCitation(state, cit)
              : addReportCitation(pack, state, cit);
            app?.invalidate();
          });
          curY += 44;
        }
      }
      curY += 8;
    }

    // Structural completeness readout (leak-free!)
    curY = drawTextLines(
      ctx,
      [
        structure.isStructurallyComplete
          ? isZh
            ? '结构检查：所有必填项与引用均已填写。'
            : 'Structure check: ready to submit.'
          : isZh
            ? `结构检查：尚缺 ${structure.missingFields.length} 项必填判定${structure.citationCount === 0 ? '，且至少需引用 1 条已解锁证据' : ''}。`
            : `Structure check: ${structure.missingFields.length} fields missing${structure.citationCount === 0 ? ', need ≥1 citation' : ''}.`,
      ],
      x,
      curY + 6,
      24,
      structure.isStructurallyComplete ? PALETTE.inkPrimary : PALETTE.inkSecondary,
      makeFont(15, 450, ff),
    );

    if (cr.lastInsufficient) {
      curY = drawTextLines(
        ctx,
        wrapText(
          ctx,
          `${pick(cr.lastInsufficient.feedback.title)}: ${pick(cr.lastInsufficient.feedback.body)}`,
          w,
          makeFont(16, 450, ff),
        ),
        x,
        curY + 10,
        24,
        PALETTE.accentRed,
        makeFont(16, 450, ff),
      );
    }

    curY += 16;
    const submitR: Rect = { x, y: curY, w, h: 64 };
    drawPrimaryButton(ctx, submitR, isZh ? '提交结案报告' : 'Submit Closing Report', ff, {
      disabled: !structure.isStructurallyComplete,
      pressed: pressedHitId === 'report:submit',
    });
    addHit(hits, 'report:submit', submitR, () => {
      if (!structure.isStructurallyComplete) {
        showNotice(
          isZh
            ? '请先完成全部必填项并引用至少 1 条证据'
            : 'Complete all fields and cite ≥1 record',
        );
        return;
      }
      state = submitClosingReport(pack, state);
      scrollY = 0;
      app?.invalidate();
    });
    curY += 80;

    if (cr.history.length > 0) {
      curY = drawTextLines(
        ctx,
        [`${isZh ? '历史提交版本' : 'Submission History'} (${cr.history.length})`],
        x,
        curY,
        24,
        PALETTE.inkSecondary,
        makeFont(15, 500, ff),
      );
      for (const h of cr.history) {
        const label =
          h.outcome.status === 'ending_reached'
            ? `v${h.versionNumber} → ${h.outcome.endingId} ${pick(h.outcome.endingTitle)}`
            : `v${h.versionNumber} → ${isZh ? '材料不足' : 'Insufficient'}`;
        curY = drawTextLines(
          ctx,
          [label],
          x,
          curY + 4,
          22,
          PALETTE.inkMuted,
          makeFont(15, 450, ff),
        );
      }
    }

    return curY + 40;
  }

  function renderPass(ctx: CanvasRenderingContext2D): {
    totalHeight: number;
    nextMaxScrollY: number;
    left: number;
    width: number;
    bottom: number;
  } {
    hits = [];
    stickyHits = [];
    cctvViewportRect = null;

    const W = app!.W;
    const H = app!.H;
    const cw = ctx.canvas.width;
    const ch = ctx.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.bgCanvas;
    ctx.fillRect(0, 0, cw, ch);

    app!.applyDesignTransform(ctx);
    const safe = app!.box ?? app!.safe;
    const padX = 24;
    const left = Math.max(20, safe.left + (safe.right - safe.left > 560 ? padX : 8));
    const width = Math.max(
      300,
      Math.min(
        W - left * 2,
        safe.right - left - (safe.right - safe.left > 560 ? padX : 8),
      ),
    );
    const top = Math.max(12, safe.top);
    const bottom = Math.min(H - 12, safe.bottom);

    const contentTop = state.openingDismissed ? top + 111 : top;
    viewportRect = {
      x: left,
      y: contentTop,
      w: width,
      h: Math.max(120, bottom - contentTop),
    };

    // Draw scrollable body first, then overpaint opaque pure-black chrome & safe margins
    // (avoids ctx.clip() which is outside the Douyin Canvas 2D SDK contract).
    const startY = contentTop - scrollY;
    let endY = startY;

    if (!state.openingDismissed) {
      endY = renderOpeningBriefing(ctx, left, startY, width);
    } else {
      const curY = renderDrawerPanel(ctx, left, startY, width);
      switch (activeSurface) {
        case 'desk':
          endY = renderDeskTab(ctx, left, curY, width);
          break;
        case 'records':
          endY = renderRecordsTab(ctx, left, curY, width);
          break;
        case 'reader':
          endY = renderReaderTab(ctx, left, curY, width);
          break;
        case 'comparison':
          endY = renderComparisonTab(ctx, left, curY, width);
          break;
        case 'characters':
          endY = renderCharactersTab(ctx, left, curY, width);
          break;
        case 'timeline':
          endY = renderTimelineTab(ctx, left, curY, width);
          break;
        case 'notes':
          endY = renderNotesTab(ctx, left, curY, width);
          break;
        case 'report':
          endY = renderReportTab(ctx, left, curY, width);
          break;
      }
    }

    // Opaque top & bottom safe-area masks + sticky chrome drawn on top
    ctx.fillStyle = PALETTE.bgCanvas;
    ctx.fillRect(-100, -100, W + 200, contentTop + 100);
    ctx.fillRect(-100, bottom, W + 200, H - bottom + 200);
    if (state.openingDismissed) {
      renderTopChrome(ctx, left, top, width);
    }

    const totalHeight = Math.max(0, endY - startY);
    const nextMaxScrollY = Math.max(0, totalHeight - viewportRect.h);
    return { totalHeight, nextMaxScrollY, left, width, bottom };
  }

  function render(ctx: CanvasRenderingContext2D): void {
    if (!app) return;
    let metrics = renderPass(ctx);
    const clampedScroll = Math.max(0, Math.min(metrics.nextMaxScrollY, scrollY));
    if (Math.abs(clampedScroll - scrollY) > 0.5) {
      // Content height shrunk below current scrollY: re-render ONCE in the exact same
      // frame so pixels, hitboxes, scrollY, and scrollbar stay 100% synchronized.
      scrollY = clampedScroll;
      metrics = renderPass(ctx);
    }
    maxScrollY = metrics.nextMaxScrollY;
    scrollY = Math.max(0, Math.min(maxScrollY, scrollY));

    const { totalHeight, left, width, bottom } = metrics;

    // Subtle scroll indicator hairline on right edge (no rounded scrollbar!)
    if (maxScrollY > 4) {
      const ratio = viewportRect.h / Math.max(1, totalHeight);
      const barH = Math.max(36, viewportRect.h * ratio);
      const barY = viewportRect.y + (scrollY / maxScrollY) * (viewportRect.h - barH);
      ctx.fillStyle = PALETTE.borderHairline;
      ctx.fillRect(left + width + 6, barY, 2, barH);
    }

    // Inline non-modal status banner (inside viewport, zero host toast/popup!)
    if (lastNotice) {
      const noticeLines = wrapText(
        ctx,
        stripMarkup(lastNotice),
        width - 28,
        makeFont(16, 450, fontFamily()),
      ).slice(0, 2);
      const bannerH = Math.max(44, noticeLines.length * 22 + 20);
      const by = bottom - bannerH - 8;
      ctx.fillStyle = PALETTE.bgSurface;
      ctx.fillRect(left, by, width, bannerH);
      ctx.fillStyle = PALETTE.accentRed;
      ctx.fillRect(left, by, 3, bannerH);
      drawTextLines(
        ctx,
        noticeLines,
        left + 14,
        by + 10,
        22,
        PALETTE.inkPrimary,
        makeFont(16, 450, fontFamily()),
      );
    }
  }

  function resolveHitAt(x: number, y: number): HitEntry | null {
    // Sticky chrome hits take priority
    for (let i = stickyHits.length - 1; i >= 0; i -= 1) {
      const h = stickyHits[i]!;
      if (hitContains(h.rect, x, y)) return h;
    }
    if (y < viewportRect.y || y > viewportRect.y + viewportRect.h) return null;
    for (let i = hits.length - 1; i >= 0; i -= 1) {
      const h = hits[i]!;
      if (hitContains(h.rect, x, y)) return h;
    }
    return null;
  }

  return {
    mount(host) {
      app = host;
      host.invalidate();
    },
    unmount() {
      cctvState['E03-A'].autoStepping = false;
      cctvState['E03-B'].autoStepping = false;
      drag = null;
      pressedHitId = null;
      app = null;
    },
    onLayout() {
      app?.invalidate();
    },
    cancelPress() {
      drag = null;
      pressedHitId = null;
      cctvState['E03-A'].autoStepping = false;
      cctvState['E03-B'].autoStepping = false;
    },
    update(dt) {
      let dirty = false;
      if (noticeTimer > 0) {
        noticeTimer -= dt;
        if (noticeTimer <= 0) {
          lastNotice = null;
          dirty = true;
        }
      }
      const key = activeCctvKey();
      // E03-B strictly forbids autoplay; only E03-A supports keyframe auto-stepping.
      if (key === 'E03-A' && cctvState['E03-A'].autoStepping) {
        const ui = cctvState['E03-A'];
        ui.timer += dt;
        if (ui.timer >= CCTV_INTERVAL_SEC) {
          ui.timer = 0;
          const count = DOUYIN_CCTV_SPECS['E03-A'].keyframes.length;
          ui.frameIdx = (ui.frameIdx + 1) % count;
        }
        return true;
      }
      return dirty;
    },
    onPointer(type, p, e) {
      const pid = e?.pointerId ?? 0;
      if (type === 'pointerdown') {
        const key = activeCctvKey();
        const inViewport =
          p.y >= viewportRect.y && p.y <= viewportRect.y + viewportRect.h;
        const panningCctv =
          inViewport &&
          key !== null &&
          !frameMarkMode[key] &&
          cctvState[key].zoom > 1 &&
          cctvViewportRect !== null &&
          hitContains(cctvViewportRect, p.x, p.y);
        const target = resolveHitAt(p.x, p.y);
        pressedHitId = target?.id ?? null;
        drag = {
          id: pid,
          startX: p.x,
          startY: p.y,
          lastX: p.x,
          lastY: p.y,
          startScroll: scrollY,
          moved: false,
          panningCctv,
          startPanX: key ? cctvState[key].panX : 0,
          startPanY: key ? cctvState[key].panY : 0,
        };
        app?.invalidate();
        return;
      }
      if (!drag || drag.id !== pid) return;
      if (type === 'pointercancel') {
        drag = null;
        pressedHitId = null;
        app?.invalidate();
        return;
      }
      if (type === 'pointermove') {
        const dx = p.x - drag.startX;
        const dy = p.y - drag.startY;
        if (Math.hypot(dx, dy) > TAP_SLOP_DESIGN) {
          drag.moved = true;
          pressedHitId = null;
        }
        if (drag.moved) {
          if (drag.panningCctv) {
            const key = activeCctvKey();
            if (key) {
              cctvState[key].panX = drag.startPanX + dx;
              cctvState[key].panY = drag.startPanY + dy;
            }
          } else {
            scrollY = Math.max(0, Math.min(maxScrollY, drag.startScroll - dy));
          }
          app?.invalidate();
        }
        drag.lastX = p.x;
        drag.lastY = p.y;
        return;
      }
      if (type === 'pointerup') {
        const wasTap = !drag.moved;
        drag = null;
        pressedHitId = null;
        if (wasTap) {
          const hit = resolveHitAt(p.x, p.y);
          if (hit) {
            app?.vibrate?.();
            hit.onTap();
          } else {
            // Allow spatial CCTV frame marking directly by tapping the keyframe image.
            const key = activeCctvKey();
            if (
              key &&
              frameMarkMode[key] &&
              cctvViewportRect &&
              hitContains(cctvViewportRect, p.x, p.y)
            ) {
              const nx = (p.x - cctvViewportRect.x) / cctvViewportRect.w;
              const ny = (p.y - cctvViewportRect.y) / cctvViewportRect.h;
              const verId =
                state.selectedVersionByItem[key] ??
                pack.evidenceItems.find((e) => e.id === key)?.versions[0]?.versionId ??
                'v1';
              const fSpec = DOUYIN_CCTV_SPECS[key];
              const fIdx = cctvState[key].frameIdx;
              const curFrame = fSpec.keyframes[fIdx] ?? fSpec.keyframes[0]!;
              const clue = createCctvFrameMarkClue(key, verId, key, nx, ny, {
                frameIndex: fIdx,
                frameId: curFrame.id,
                indexLabel: curFrame.indexLabel,
                timeSeconds: fSpec.isHistorical ? null : curFrame.timeSeconds,
              });
              extractedByVersion = addExtractedClue(extractedByVersion, clue);
              pinBlockedNotice = null;
              clueRelevanceError = null;
              app?.vibrate?.();
              showNotice(pick(clue.label));
            }
          }
        }
        app?.invalidate();
      }
    },
    render,
    getState: () => state,
    getLocale: () => locale,
    getActiveTab: () => activeSurface,
    getExtractedClues: () => extractedByVersion,
    getArchivedDeductions: () => archivedDeductions,
    getHitIds: () => [...stickyHits.map((h) => h.id), ...hits.map((h) => h.id)],
    tapHit(id) {
      const found = stickyHits.find((h) => h.id === id) ?? hits.find((h) => h.id === id);
      if (!found) return false;
      found.onTap();
      return true;
    },
    forceMediaError: (src) => imageCache.forceError(src),
    retryMedia: (src) => imageCache.retry(src),
  };
}

export function getEndingIdsForTest(): readonly EndingId[] {
  return CASE_001_CONTENT_PACK.endings.map((e) => e.id);
}

// Re-export helpers for ergonomic adapter tests
export { openClosingReport, replayWorkbenchTutorial };
