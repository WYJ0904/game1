import type { AssetId, CaseContentPack } from '@/content';
import { versionKey } from '@/content';
import {
  requestForensicDeathReviewViaEngine,
  resolveT01ViaEngine,
  resolveT02ViaEngine,
  resolveT03ViaEngine,
  resolveT04ViaEngine,
  resolveT05ViaEngine,
  resolveT06ViaEngine,
  resolveT07ViaEngine,
} from '@/modules/firstHalf/engineBridge';
import {
  buildSecondHalfHandoffSnapshot,
  canEnterSecondHalfEarly,
  createInitialFirstHalfSceneFindings,
  validateSecondHalfHandoffSnapshot,
  type FirstHalfActId,
} from '@/modules/firstHalf/handoffContract';
import {
  createInitialWorkbenchState,
  requestNextWorkbenchHintTier,
  restartWorkbenchCase,
  selectCeoInterviewTopic,
  selectEvidenceItem,
  selectLawyerInterviewTopic,
  selectPartnerInterviewTopic,
  selectWorkbenchHintTarget,
  setWorkbenchHintsPanelOpen,
} from '@/modules/workbench/state';
import { addDeductionNote, deleteDeductionNote } from '@/modules/workbench/notes';
import { returnToPreSubmissionSnapshot } from '@/modules/workbench/closingReport';
import {
  available as fxAvailable,
  fileReport as fxFileReport,
  has as fxHas,
  ready as fxReady,
  recordAudit as fxRecordAudit,
  resolve as fxResolve,
  resume as fxResume,
  sourcesForReport as fxSourcesForReport,
} from '@/pages/forensics/caseBridge';
import {
  checkBoard,
  place as placeBoardFrag,
  type Fragment,
} from '@/pages/forensics/investigation';
import {
  checkRange,
  entries as auditEntries,
  traceStep,
} from '@/pages/forensics/records';
import { createImageCache, type Rect } from '../canvasUi';
import { DOUYIN_CCTV_SPECS, DOUYIN_CHARACTER_MEDIA } from '../mediaMap';
import { DOUYIN_PRESET_NOTE_TEMPLATES } from '../notePresets';
import { renderLandscapeFrame } from './renderLandscape';
import { renderPortraitFrame } from './renderPortrait';
import { SCENE_SORT_STATEMENTS } from './sceneData';
import type {
  EditionMode,
  GameActions,
  GameHostApp,
  GameSessionView,
  HitRegion,
} from './types';

export interface UnifiedGameController {
  mount: (host: GameHostApp) => void;
  unmount: () => void;
  onLayout: () => void;
  cancelPress: () => void;
  update: (dt: number) => boolean;
  onPointer: (
    type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
    point: { x: number; y: number },
    event: { pointerId: number },
  ) => void;
  render: (ctx: CanvasRenderingContext2D) => void;
  // Inspection & test helpers
  tapHit: (id: string) => boolean;
  getHitIds: () => string[];
  getView: () => GameSessionView;
  getState: () => GameSessionView['state'];
  getLocale: () => 'zh-CN' | 'en-US';
  forceMediaError: (src: string) => void;
  retryMedia: (src: string) => void;
}

function makeInitialCctvState() {
  return {
    frameIndex: 0,
    zoom: 1 as 1 | 2 | 3,
    panX: 0,
    panY: 0,
    autoStep: false,
    transcriptExpanded: false,
    markArmed: false,
  };
}

function makeInitialView(pack: CaseContentPack): GameSessionView {
  const initialState = createInitialWorkbenchState(pack);
  return {
    surface: 'first_half',
    act: 'opening',
    forensicsView: 'opening',
    locale: 'zh-CN',
    openingBeat: 0,
    selectedZone: 'desk',
    sortAnswers: {},
    sortSubmitted: false,
    cctvCompareMode: false,
    cctvActiveSide: 'E03-A',
    cctvA: makeInitialCctvState(),
    cctvB: makeInitialCctvState(),
    robinAsked: ['PI-WHEREABOUTS'],
    robinTopic: 'PI-WHEREABOUTS',
    robinPortrait: 'public',
    robinPresentItem: null,
    robinTrayOpen: false,
    elliotAsked: ['LI-RETAINER'],
    elliotTopic: 'LI-RETAINER',
    elliotPresentOpen: false,
    danielAsked: ['CI-ROLE'],
    danielTopic: 'CI-ROLE',
    medicalRuleSelected: null,
    theory: null,
    presetTheoryNoteId: 'TH-OBJ',
    board: {},
    selectedFragment: null,
    auditQuery: '',
    auditEarlyView: false,
    auditFrom: null,
    auditTo: null,
    findings: {},
    draftVerdict: null,
    excludedCitations: {},
    confirmRestart: false,
    toolsOpen: false,
    toolsTab: 'archive',
    readerItemId: 'E01-A',
    readerVersionId: 'v1',
    selectedNoteTemplateId: DOUYIN_PRESET_NOTE_TEMPLATES[0]!.id,
    selectedNoteChars: [],
    notice: null,
    sceneFindings: createInitialFirstHalfSceneFindings(),
    state: initialState,
    pack,
  };
}

export function createGameController(
  pack: CaseContentPack,
  editionOverride?: EditionMode,
): UnifiedGameController {
  let host: GameHostApp | null = null;
  let view: GameSessionView = makeInitialView(pack);
  let hits: HitRegion[] = [];
  let cctvRects: Partial<Record<'E03-A' | 'E03-B', Rect>> = {};
  let scrollY = 0;
  let maxScrollY = 0;
  let autoStepTimer = 0;
  let reportOriginSurface: 'first_half' | 'forensics' = 'forensics';
  let drag: {
    id: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
    panTarget: 'E03-A' | 'E03-B' | null;
  } | null = null;

  const imageCache = createImageCache(() => host?.invalidate());

  function isZh() {
    return view.locale === 'zh-CN';
  }

  function say(zh: string, en: string) {
    return isZh() ? zh : en;
  }

  function currentEdition(): EditionMode {
    return editionOverride ?? host?.edition ?? 'portrait';
  }

  function setNotice(kind: 'neutral' | 'success' | 'error', title: string, body: string) {
    view.notice = { kind, title, body };
  }

  function isActUnlocked(target: FirstHalfActId): boolean {
    if (
      target === 'opening' ||
      target === 'scene' ||
      target === 'cctv' ||
      target === 'interrogation'
    ) {
      return true;
    }
    const resolved = view.state.progress.resolvedTriggerIds;
    if (target === 'medical' || target === 'lawyer') {
      return resolved.includes('T02');
    }
    if (target === 'handoff') {
      return canEnterSecondHalfEarly(view.state.progress) || resolved.includes('T07');
    }
    return false;
  }

  function resetScroll() {
    scrollY = 0;
  }

  function cctvState(id: 'E03-A' | 'E03-B') {
    return id === 'E03-A' ? view.cctvA : view.cctvB;
  }

  function syncFindingsFromState() {
    const resumed = fxResume(view.state);
    view.findings = {
      tracedId: view.findings.tracedId ?? resumed.tracedId,
      alarm: Boolean(view.findings.alarm || resumed.alarm),
      origin: Boolean(view.findings.origin || resumed.origin),
      control: Boolean(view.findings.control || resumed.control),
      terminal: Boolean(view.findings.terminal || resumed.terminal),
      outcome: Boolean(view.findings.outcome || resumed.outcome),
      damage: Boolean(view.findings.damage || resumed.damage),
      risk: Boolean(view.findings.risk || resumed.risk),
      telemetry: Boolean(view.findings.telemetry || resumed.telemetry),
    };
  }

  const actions: GameActions = {
    setAct(act) {
      if (!isActUnlocked(act)) {
        setNotice(
          'neutral',
          say('尚待前置核实', 'Prerequisite pending'),
          say(
            '请先完成伴侣访谈并揭露到访矛盾，以解锁更多调查线。',
            'Complete the partner interview first to unlock additional leads.',
          ),
        );
        return;
      }
      view.surface = 'first_half';
      view.act = act;
      view.toolsOpen = false;
      view.notice = null;
      resetScroll();
    },

    setOpeningBeat(index) {
      view.openingBeat = Math.max(0, Math.min(1, index));
      resetScroll();
    },

    enterCrimeScene() {
      view.surface = 'first_half';
      view.act = 'scene';
      view.notice = null;
      resetScroll();
    },

    selectZone(zone) {
      view.selectedZone = zone;
      view.sceneFindings = {
        ...view.sceneFindings,
        inspectedZoneIds: Array.from(
          new Set([...view.sceneFindings.inspectedZoneIds, zone]),
        ),
      };
    },

    answerSort(statementId, kind) {
      view.sortAnswers = { ...view.sortAnswers, [statementId]: kind };
      view.sortSubmitted = false;
    },

    submitSortCheck() {
      const missing = SCENE_SORT_STATEMENTS.some((s) => !view.sortAnswers[s.id]);
      if (missing) {
        setNotice(
          'neutral',
          say('尚有陈述未分类', 'Items uncategorized'),
          say(
            '请将每条陈述标为「客观事实」或「待检推测」。',
            'Classify every statement as fact or hypothesis.',
          ),
        );
        return;
      }
      view.sortSubmitted = true;
      const allCorrect = SCENE_SORT_STATEMENTS.every(
        (s) => view.sortAnswers[s.id] === s.correctKind,
      );
      if (allCorrect) {
        view.sceneFindings = {
          ...view.sceneFindings,
          sceneReviewComplete: true,
          classifiedStatementIds: SCENE_SORT_STATEMENTS.map((s) => s.id),
        };
        setNotice(
          'success',
          say('勘查分类核验通过', 'Scene sorting verified'),
          say(
            '已区分物理现场事实与警方未证实推测，可前往电梯监控对照。',
            'Facts and untested theories separated. Proceed to elevator CCTV.',
          ),
        );
      } else {
        setNotice(
          'error',
          say('存在混淆项', 'Misclassification found'),
          say(
            '已标记需复核的陈述。请留意“看到的状态”与“警方推演的动机”之间的区别。',
            'Check the highlighted items: separate observed states from inferred motives.',
          ),
        );
      }
    },

    setCctvFrame(id, idx) {
      const spec = DOUYIN_CCTV_SPECS[id];
      const st = cctvState(id);
      st.frameIndex = Math.max(0, Math.min(spec.keyframes.length - 1, idx));
      if (id === 'E03-A') st.autoStep = false;
    },

    stepCctvFrame(id, delta) {
      const spec = DOUYIN_CCTV_SPECS[id];
      const st = cctvState(id);
      st.frameIndex =
        (st.frameIndex + delta + spec.keyframes.length) % spec.keyframes.length;
      if (id === 'E03-A') st.autoStep = false;
    },

    cycleCctvZoom(id) {
      const st = cctvState(id);
      st.zoom = st.zoom === 1 ? 2 : st.zoom === 2 ? 3 : 1;
      if (st.zoom === 1) {
        st.panX = 0;
        st.panY = 0;
      }
    },

    toggleCctvAutoStep() {
      // STRICT: Auto-step is ONLY permitted on E03-A (incident keyframe sequence).
      // E03-B NEVER supports play/pause/auto-step!
      view.cctvA.autoStep = !view.cctvA.autoStep;
      autoStepTimer = 0;
    },

    toggleCctvTranscript(id) {
      const st = cctvState(id);
      st.transcriptExpanded = !st.transcriptExpanded;
    },

    toggleCctvCompare() {
      view.cctvCompareMode = !view.cctvCompareMode;
      resetScroll();
    },

    setCctvActiveSide(id) {
      view.cctvActiveSide = id;
    },

    markCctvIdentityHypothesis() {
      view.state = resolveT01ViaEngine(pack, view.state);
      setNotice(
        'success',
        say('已建立待验证身份联系假说', 'Working identity link logged'),
        say(
          '两路关键帧中的抬腕动作形成线索联系（并非独立确证）。请同步电梯时钟日志并前往询问伴侣。',
          'The repeated wrist gesture forms a hypothesis. Sync the clock log and question Robin.',
        ),
      );
    },

    syncCctvLog() {
      view.sceneFindings = { ...view.sceneFindings, cctvLogSynced: true };
      setNotice(
        'success',
        say('校对电梯时钟日志已同步', 'Calibrated elevator log synced'),
        say(
          'E03-C 已准备就绪：未知来访者约 21:10 上行，21:12—21:17 停留于 5 层。',
          'E03-C ready: unknown visitor ascended ~21:10 and stayed on 5F from 21:12–21:17.',
        ),
      );
    },

    selectRobinTopic(id) {
      if (!view.robinAsked.includes(id)) {
        view.robinAsked = [...view.robinAsked, id];
      }
      view.robinTopic = id;
      view.state = selectPartnerInterviewTopic(view.state, id);
    },

    toggleRobinPortrait() {
      const unlocked = view.state.progress.unlockedPortraitAssetIds.includes(
        'ASSET-CHAR-ROBIN-PRIVATE',
      );
      if (!unlocked) return;
      view.robinPortrait = view.robinPortrait === 'public' ? 'private' : 'public';
    },

    toggleRobinTray() {
      view.robinTrayOpen = !view.robinTrayOpen;
    },

    selectRobinEvidence(id) {
      view.robinPresentItem = id;
    },

    presentRobinEvidence() {
      const chosen = view.robinPresentItem;
      if (!chosen) {
        setNotice(
          'neutral',
          say('请先选择呈递材料', 'Select evidence first'),
          say(
            '从下方选择一份与当前陈述相关的客观记录。',
            'Choose an objective record below.',
          ),
        );
        return;
      }
      const hasT02 = view.state.progress.resolvedTriggerIds.includes('T02');
      const hasT05 = view.state.progress.resolvedTriggerIds.includes('T05');

      if (!hasT02 && chosen === 'E03-C') {
        if (!view.sceneFindings.cctvLogSynced) {
          setNotice(
            'neutral',
            say('日志尚未校对同步', 'Log not synced'),
            say(
              '请先在监控页完成校对时钟同步。',
              'Sync the calibrated clock log in CCTV first.',
            ),
          );
          return;
        }
        view.state = resolveT02ViaEngine(pack, view.state);
        view.robinTrayOpen = false;
        if (
          view.state.progress.unlockedPortraitAssetIds.includes(
            'ASSET-CHAR-ROBIN-PRIVATE',
          )
        ) {
          view.robinPortrait = 'private';
        }
        if (!view.robinAsked.includes('PI-T02-VISIT')) {
          view.robinAsked = [...view.robinAsked, 'PI-T02-VISIT'];
        }
        view.robinTopic = 'PI-T02-VISIT';
        setNotice(
          'success',
          say('到访矛盾已揭穿 · 开放新调查线', 'Visit contradiction exposed'),
          say(
            'Robin 承认当晚到访并留下补充证词。现可继续追查医学研究线或律师动机线，也可提前查阅底层系统记录。',
            'Robin admitted visiting and filed a supplemental statement. Medical, lawyer, and early audit paths are now open.',
          ),
        );
        return;
      }

      if (hasT02 && !hasT05 && chosen === 'E06-C') {
        if (!view.state.progress.unlockedItemIds.includes('E06-C')) {
          setNotice(
            'neutral',
            say('尚未解锁该研究条项', 'Clause still locked'),
            say(
              '请先在医学研究线核对 CF-RX-07 档案。',
              'Verify the CF-RX-07 dossier in Medical first.',
            ),
          );
          return;
        }
        view.state = resolveT05ViaEngine(pack, view.state);
        view.robinTrayOpen = false;
        if (!view.robinAsked.includes('PI-T05-DRUG-CONFESSION')) {
          view.robinAsked = [...view.robinAsked, 'PI-T05-DRUG-CONFESSION'];
        }
        view.robinTopic = 'PI-T05-DRUG-CONFESSION';
        setNotice(
          'success',
          say('最终补充供述已记录', 'Final supplemental statement logged'),
          say(
            'Robin 供述了药物隐情与事后改变外观的经过。请继续完成独立死亡时间复核与律师线调查。',
            'Robin explained the drug secret and appearance change. Proceed to death review and lawyer line.',
          ),
        );
        return;
      }

      if (!hasT02 && chosen === 'E04-A') {
        setNotice(
          'neutral',
          say('证明力不足', 'Insufficient proof'),
          say(
            '晚餐预约回执只证明有过预约，不能证明 Robin 当晚实际所在位置。需要独立门禁或电梯时间记录。',
            'A reservation proves a booking only—not physical location. Use independent elevator records.',
          ),
        );
        return;
      }

      setNotice(
        'neutral',
        say('未能击破当前陈述', 'Statement holds'),
        say(
          hasT02
            ? '需要能够解释未解医学征象的正式研究条项来质证后续隐情。'
            : '请使用独立于当事人的校对时间记录（如电梯日志）反驳不在场陈述。',
          hasT02
            ? 'Present the formal research clause that explains the post-mortem anomaly.'
            : 'Present an independent calibrated arrival record to refute the alibi.',
        ),
      );
    },

    selectTelemetryPoint(id) {
      view.sceneFindings = {
        ...view.sceneFindings,
        selectedTelemetryCheckpointId: id,
      };
    },

    linkTelemetrySpike() {
      if (view.sceneFindings.selectedTelemetryCheckpointId !== 'CP-2047') {
        setNotice(
          'neutral',
          say('请选择异常峰值节点', 'Select the spike node'),
          say(
            '先在曲线上点选 20:47 的骤升节点，再与 E02-B 检验附注关联。',
            'Tap the 20:47 abrupt spike node before linking E02-B.',
          ),
        );
        return;
      }
      view.state = resolveT03ViaEngine(pack, view.state);
      setNotice(
        'success',
        say('已关联异常峰值与法医附注', 'Spike linked with E02-B'),
        say(
          '未披露的研究档案 CF-RX-07 现已开放，请在右侧核对匹配 E02-B 检验异常的条项。',
          'Undisclosed CF-RX-07 dossier unlocked. Match the clause corresponding to E02-B.',
        ),
      );
    },

    matchMedicalRule(ruleId) {
      view.medicalRuleSelected = ruleId;
      if (!view.state.progress.resolvedTriggerIds.includes('T03')) {
        setNotice(
          'neutral',
          say('请先完成峰值关联', 'Link the spike first'),
          say('请先在曲线上关联 20:47 异常节点。', 'Link the 20:47 surge node first.'),
        );
        return;
      }
      if (ruleId === 'rule-02') {
        view.state = resolveT04ViaEngine(pack, view.state);
        view.sceneFindings = { ...view.sceneFindings, matchedResearchRuleId: ruleId };
        setNotice(
          'success',
          say('CF-RX-07 规则印证完成', 'Research clause matched'),
          say(
            '规则 04（E06-C）已解封。药物自身并非直接死因；可带 E06-C 返回质证 Robin，或申请死亡时间复核。',
            'Clause 04 (E06-C) unsealed. The drug is not the direct cause. Confront Robin or request timing review.',
          ),
        );
      } else {
        setNotice(
          'error',
          say('条项不匹配 E02-B 检验异常', 'Clause does not match E02-B'),
          say(
            '请仔细区分持续效应、活体监测波动、死因边界与生殖系统检验征象。',
            'Distinguish persistence, telemetry spike, cause boundary, and reproductive lab findings.',
          ),
        );
      }
    },

    requestDeathReview() {
      if (!view.state.progress.resolvedTriggerIds.includes('T05')) {
        setNotice(
          'neutral',
          say('尚待伴侣补充供述', 'Supplemental statement needed'),
          say(
            '请先带 CF-RX-07 死后效应条项（E06-C）返回质证 Robin，再申请独立死亡时间复核。',
            'Confront Robin with E06-C first before requesting the independent death timing review.',
          ),
        );
        return;
      }
      view.state = requestForensicDeathReviewViaEngine(pack, view.state);
      setNotice(
        'success',
        say('独立死亡时间复核报告已签发', 'Independent timing review issued'),
        say(
          'E02-A（v2）已入卷：经独立复核，死亡时间上限确认于 20:52—21:00 区间。',
          'E02-A (v2) filed: death window independently confirmed as 20:52–21:00.',
        ),
      );
    },

    toggleLegalOverlap() {
      view.sceneFindings = {
        ...view.sceneFindings,
        inspectedLegalOverlap: !view.sceneFindings.inspectedLegalOverlap,
      };
    },

    selectElliotTopic(id) {
      if (!view.elliotAsked.includes(id)) {
        view.elliotAsked = [...view.elliotAsked, id];
      }
      view.elliotTopic = id;
      view.state = selectLawyerInterviewTopic(view.state, id);
    },

    confrontElliot() {
      view.state = resolveT06ViaEngine(pack, view.state);
      view.sceneFindings = { ...view.sceneFindings, inspectedLegalOverlap: true };
      setNotice(
        'success',
        say('律师私下泄密脉络已核清', 'Lawyer disclosure verified'),
        say(
          'Elliot 承认在草案期私下接触过 Daniel，但否认预先知悉恶意图谋。现已开放遗嘱效力和工单核验。',
          'Elliot admitted private contact during drafting but denied knowing criminal intent. Will and work orders open.',
        ),
      );
    },

    toggleMaintenanceReceipt() {
      view.sceneFindings = {
        ...view.sceneFindings,
        inspectedMaintenanceReceipt: !view.sceneFindings.inspectedMaintenanceReceipt,
      };
    },

    fileMotiveAndConfession() {
      if (!view.state.progress.resolvedTriggerIds.includes('T06')) {
        setNotice(
          'neutral',
          say('请先质证律师联络窗口', 'Confront lawyer contacts first'),
          say(
            '先完成 E07-A 与草案时间窗口的质证。',
            'Complete the contact window confrontation first.',
          ),
        );
        return;
      }
      view.state = resolveT07ViaEngine(pack, view.state);
      view.sceneFindings = { ...view.sceneFindings, inspectedMaintenanceReceipt: true };
      setNotice(
        'success',
        say('已合卷现行遗嘱与高风险签收单', 'Motive and risk receipt filed'),
        say(
          'Daniel Reed 作出补充供述并主动认罪。但意图与认罪不能替代底层系统执行记录，请进入下一章核验真相。',
          'Daniel filed a supplemental confession. Proceed to the next chapter to audit the actual execution logs.',
        ),
      );
    },

    enterForensics(early = false) {
      const snap = buildSecondHalfHandoffSnapshot(pack, view.state, view.sceneFindings);
      const validHandoff = validateSecondHalfHandoffSnapshot(snap, pack);
      if (!validHandoff.valid || !snap.nonLinearAuditEligible) {
        setNotice(
          'error',
          say('尚不满足复核进入条件', 'Prerequisites incomplete'),
          say(
            '请先核实伴侣到访矛盾并确认必要客观记录已开放。',
            'Resolve the visit contradiction first.',
          ),
        );
        return;
      }
      syncFindingsFromState();
      view.surface = 'forensics';
      view.toolsOpen = false;
      view.notice = null;
      const isFullReady = fxReady(view.state);
      if (early && !isFullReady) {
        view.auditEarlyView = true;
        view.forensicsView = 'audit';
      } else {
        view.auditEarlyView = false;
        view.forensicsView = fxHas(view.state, 'T11') ? 'audit' : 'opening';
      }
      resetScroll();
    },

    exitForensicsToFirstHalf() {
      view.surface = 'first_half';
      view.act = 'handoff';
      view.notice = null;
      resetScroll();
    },

    setForensicsView(next) {
      view.surface = 'forensics';
      view.forensicsView = next;
      view.notice = null;
      resetScroll();
    },

    chooseTheory(lead) {
      view.theory = lead;
    },

    choosePresetTheoryNote(presetId) {
      view.presetTheoryNoteId = presetId;
    },

    selectBoardFragment(fragId) {
      view.selectedFragment = view.selectedFragment === fragId ? null : fragId;
    },

    placeBoardFragment(slot) {
      const frag = view.selectedFragment as Fragment | null;
      if (!frag) return;
      view.board = placeBoardFrag(
        view.board,
        frag,
        slot as 'first' | 'second' | 'third' | 'fourth' | 'after' | 'pending',
      );
      view.selectedFragment = null;
      view.notice = null;
    },

    setBoardTiming(val) {
      view.board = { ...view.board, timing: val };
    },

    setBoardArrival(val) {
      view.board = { ...view.board, arrival: val };
    },

    verifyBoard() {
      const err = checkBoard(view.board);
      if (err) {
        setNotice(
          'error',
          say('时间线核验未通过', 'Chronology check failed'),
          isZh() ? err['zh-CN'] : err['en-US'],
        );
        return;
      }
      view.state = requestForensicDeathReviewViaEngine(pack, view.state);
      view.state = fxResolve(view.state, 'T11');
      syncFindingsFromState();
      setNotice(
        'success',
        say('客观时间线已确认', 'Chronology confirmed'),
        say(
          '独立电梯记录表明 Robin 到访晚于死亡时间上限。现可进入底层系统审计。',
          'Independent elevator records place Robin after the death window. Proceed to system audit.',
        ),
      );
      view.forensicsView = 'audit';
      resetScroll();
    },

    selectDanielTopic(id) {
      if (!view.danielAsked.includes(id)) {
        view.danielAsked = [...view.danielAsked, id];
      }
      view.danielTopic = id;
      view.state = selectCeoInterviewTopic(view.state, id);
    },

    confrontDaniel() {
      if (!fxAvailable(view.state, 'E09-A')) {
        setNotice(
          'neutral',
          say('尚缺工单材料', 'Work order unavailable'),
          say(
            '请先完成相关调查以解锁高风险签收单。',
            'Unlock the signed risk receipt first.',
          ),
        );
        return;
      }
      view.state = fxResolve(view.state, 'T07');
      setNotice(
        'success',
        say('已核录 Daniel 补充陈述', 'Supplemental statement logged'),
        say(
          '他承认意图并认罪，但管理端回执仍需与设备端审计对照核验。',
          'He confessed intent—yet console receipts still require device-side verification.',
        ),
      );
    },

    setAuditQuery(q) {
      view.auditQuery = q;
    },

    inspectAuditEntry(key) {
      const entry = auditEntries[key];
      if (!entry) return;
      const res = traceStep(view.findings, key);
      const changed = res.next !== view.findings;
      view.findings = res.next;
      view.state = fxRecordAudit(view.state, view.findings);
      if (view.findings.damage && view.findings.risk && fxHas(view.state, 'T09')) {
        view.state = fxResolve(view.state, 'T10');
      }
      syncFindingsFromState();
      setNotice(
        changed ? 'success' : 'neutral',
        `${entry.file} · ${entry.time}`,
        isZh() ? res.message['zh-CN'] : res.message['en-US'],
      );
    },

    markAuditTime(time) {
      if (!view.auditFrom || (view.auditFrom && view.auditTo)) {
        view.auditFrom = time;
        view.auditTo = null;
        return;
      }
      view.auditTo = time;
      const err = checkRange(view.auditFrom, view.auditTo);
      if (err) {
        setNotice(
          'error',
          say('时间区间有误', 'Range mismatch'),
          isZh() ? err['zh-CN'] : err['en-US'],
        );
        return;
      }
      view.findings = { ...view.findings, control: true };
      view.state = fxRecordAudit(view.state, view.findings);
      syncFindingsFromState();
      setNotice(
        'success',
        say('控制权占用区间已锁定', 'Control window locked'),
        say(
          '自动任务自启动至上报告警期间持续持有控制权。可继续核对残骸与工单或进入因果复演。',
          'The automated task held control from start through alarm. Continue to forensics or causality.',
        ),
      );
    },

    toggleEarlyAuditView() {
      view.auditEarlyView = !view.auditEarlyView;
      resetScroll();
    },

    openReport(verdict) {
      if (view.surface === 'first_half' || view.surface === 'forensics') {
        reportOriginSurface = view.surface;
      }
      view.draftVerdict = verdict;
      view.surface = 'report';
      view.toolsOpen = false;
      view.notice = null;
      resetScroll();
    },

    closeReport() {
      view.draftVerdict = null;
      view.surface = reportOriginSurface;
      view.notice = null;
      resetScroll();
    },

    toggleCitationExcluded(key) {
      view.excludedCitations = {
        ...view.excludedCitations,
        [key]: !view.excludedCitations[key],
      };
    },

    submitReport() {
      const verdict = view.draftVerdict ?? 'open';
      const allCitations = fxSourcesForReport(view.state).filter(
        (c) => !view.excludedCitations[versionKey(c.itemId, c.versionId)],
      );
      view.state = fxFileReport(view.state, verdict, allCitations);
      if (view.state.closingReport.activeEnding) {
        const endingId = view.state.closingReport.activeEnding.endingId;
        const endingDef = pack.endings.find((e) => e.id === endingId);
        setNotice(
          'success',
          say('结案报告已签署归档', 'Closing report filed'),
          endingDef
            ? isZh()
              ? endingDef.title['zh-CN']
              : endingDef.title['en-US']
            : endingId,
        );
      } else if (view.state.closingReport.lastInsufficient) {
        setNotice(
          'error',
          say('证据链不足以签署该结论', 'Insufficient evidence chain'),
          isZh()
            ? view.state.closingReport.lastInsufficient.feedback.body['zh-CN']
            : view.state.closingReport.lastInsufficient.feedback.body['en-US'],
        );
      }
      resetScroll();
    },

    rollbackEnding() {
      view.state = returnToPreSubmissionSnapshot(view.state);
      view.draftVerdict = null;
      view.surface = reportOriginSurface;
      view.notice = null;
      resetScroll();
    },

    restartCase() {
      if (!view.confirmRestart) {
        view.confirmRestart = true;
        setNotice(
          'neutral',
          say('确认重新开始', 'Confirm restart'),
          say(
            '再次点击「重新开始」将清空本次会话的全部调查进度。',
            'Tap Restart again to clear all session progress.',
          ),
        );
        return;
      }
      const locale = view.locale;
      view = makeInitialView(pack);
      view.locale = locale;
      view.state = restartWorkbenchCase(pack, view.state);
      resetScroll();
    },

    toggleTools(tab) {
      if (view.toolsOpen && (!tab || view.toolsTab === tab)) {
        view.toolsOpen = false;
      } else {
        view.toolsOpen = true;
        if (tab) view.toolsTab = tab;
        if (view.toolsTab === 'hints') {
          view.state = setWorkbenchHintsPanelOpen(view.state, true);
        }
      }
      resetScroll();
    },

    setToolsTab(tab) {
      view.toolsTab = tab;
      if (tab === 'hints') {
        view.state = setWorkbenchHintsPanelOpen(view.state, true);
      }
      resetScroll();
    },

    selectReaderItem(itemId, versionId) {
      view.readerItemId = itemId;
      view.readerVersionId = versionId ?? 'v1';
      view.state = selectEvidenceItem(pack, view.state, itemId, versionId);
    },

    selectNoteTemplate(id) {
      view.selectedNoteTemplateId = id;
    },

    toggleNoteChar(charId) {
      view.selectedNoteChars = view.selectedNoteChars.includes(charId)
        ? view.selectedNoteChars.filter((c) => c !== charId)
        : [...view.selectedNoteChars, charId].slice(-2);
    },

    savePresetNote() {
      const tpl =
        DOUYIN_PRESET_NOTE_TEMPLATES.find((t) => t.id === view.selectedNoteTemplateId) ??
        DOUYIN_PRESET_NOTE_TEMPLATES[0]!;
      view.state = addDeductionNote(pack, view.state, {
        kind: tpl.kind,
        title: isZh() ? tpl.title['zh-CN'] : tpl.title['en-US'],
        body: isZh() ? tpl.body['zh-CN'] : tpl.body['en-US'],
        characterIds: view.selectedNoteChars as never[],
        citations: view.readerItemId
          ? [{ itemId: view.readerItemId, versionId: view.readerVersionId ?? 'v1' }]
          : [],
      });
      setNotice(
        'success',
        say('已记录调查笔记', 'Note saved'),
        isZh() ? tpl.title['zh-CN'] : tpl.title['en-US'],
      );
    },

    deleteNote(noteId) {
      view.state = deleteDeductionNote(view.state, noteId);
    },

    revealNextHint(triggerId) {
      view.state = selectWorkbenchHintTarget(pack, view.state, triggerId as never);
      view.state = requestNextWorkbenchHintTier(pack, view.state, triggerId as never);
    },

    toggleLocale() {
      view.locale = view.locale === 'zh-CN' ? 'en-US' : 'zh-CN';
    },

    clearNotice() {
      view.notice = null;
    },
  };

  function getPortraitSrc(assetId: AssetId): string | null {
    return DOUYIN_CHARACTER_MEDIA[assetId]?.src ?? null;
  }

  function addHit(id: string, rect: Rect, onTap: () => void, sticky = false) {
    hits.push({ id, rect, onTap, sticky });
  }

  function registerCctvRect(id: 'E03-A' | 'E03-B', rect: Rect) {
    cctvRects[id] = rect;
  }

  function pointInRect(px: number, py: number, r: Rect) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  function runRenderPass(ctx: CanvasRenderingContext2D): number {
    if (!host) return 0;
    hits = [];
    cctvRects = {};
    const safe = host.box ?? host.safe;
    const viewport: Rect = {
      x: safe.left,
      y: safe.top,
      w: Math.max(240, safe.right - safe.left),
      h: Math.max(240, safe.bottom - safe.top),
    };
    const rc = {
      ctx,
      view,
      host,
      edition: currentEdition(),
      viewport,
      scrollY,
      addHit,
      getImage: (src: string) => imageCache.get(src),
      retryImage: (src: string) => imageCache.retry(src),
      actions,
      registerCctvRect,
      getPortraitSrc,
    };

    const contentHeight =
      rc.edition === 'landscape' ? renderLandscapeFrame(rc) : renderPortraitFrame(rc);
    return contentHeight;
  }

  function render(ctx: CanvasRenderingContext2D) {
    if (!host) return;
    // Full-bleed pure black background — ZERO letterbox bars!
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    host.applyDesignTransform(ctx);
    const totalH = runRenderPass(ctx);
    const safe = host.box ?? host.safe;
    const viewH = Math.max(240, safe.bottom - safe.top);
    const nextMax = Math.max(0, totalH - viewH);
    maxScrollY = nextMax;

    // Two-pass scroll clamp: if content height shrank below scrollY, re-render same frame
    if (scrollY > maxScrollY) {
      scrollY = maxScrollY;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      host.applyDesignTransform(ctx);
      runRenderPass(ctx);
    }
  }

  function hitTest(px: number, py: number): HitRegion | null {
    // Check sticky controls first (reverse draw order = top-most wins)
    for (let i = hits.length - 1; i >= 0; i -= 1) {
      const h = hits[i]!;
      if (h.sticky && pointInRect(px, py, h.rect)) return h;
    }
    for (let i = hits.length - 1; i >= 0; i -= 1) {
      const h = hits[i]!;
      if (!h.sticky && pointInRect(px, py, h.rect)) return h;
    }
    return null;
  }

  return {
    mount(nextHost) {
      host = nextHost;
      host.invalidate();
    },
    unmount() {
      view.cctvA.autoStep = false;
      drag = null;
      host = null;
    },
    onLayout() {
      host?.invalidate();
    },
    cancelPress() {
      drag = null;
    },
    update(dt) {
      // ONLY E03-A auto-steps. E03-B NEVER auto-steps or plays!
      if (view.cctvA.autoStep && view.surface === 'first_half' && view.act === 'cctv') {
        autoStepTimer += dt;
        if (autoStepTimer >= 1.6) {
          autoStepTimer = 0;
          const count = DOUYIN_CCTV_SPECS['E03-A'].keyframes.length;
          view.cctvA.frameIndex = (view.cctvA.frameIndex + 1) % count;
          return true;
        }
        return true;
      }
      return false;
    },
    onPointer(type, point, event) {
      if (!host) return;
      if (type === 'pointerdown') {
        let panTarget: 'E03-A' | 'E03-B' | null = null;
        if (view.surface === 'first_half' && view.act === 'cctv') {
          if (
            cctvRects['E03-A'] &&
            view.cctvA.zoom > 1 &&
            pointInRect(point.x, point.y, cctvRects['E03-A'])
          ) {
            panTarget = 'E03-A';
          } else if (
            cctvRects['E03-B'] &&
            view.cctvB.zoom > 1 &&
            pointInRect(point.x, point.y, cctvRects['E03-B'])
          ) {
            panTarget = 'E03-B';
          }
        }
        drag = {
          id: event.pointerId,
          startX: point.x,
          startY: point.y,
          lastX: point.x,
          lastY: point.y,
          moved: false,
          panTarget,
        };
        return;
      }
      if (!drag || drag.id !== event.pointerId) return;
      if (type === 'pointercancel') {
        drag = null;
        return;
      }
      if (type === 'pointermove') {
        const dx = point.x - drag.lastX;
        const dy = point.y - drag.lastY;
        drag.lastX = point.x;
        drag.lastY = point.y;
        if (Math.hypot(point.x - drag.startX, point.y - drag.startY) > 10) {
          drag.moved = true;
        }
        if (drag.panTarget) {
          const st = cctvState(drag.panTarget);
          st.panX = Math.max(-280, Math.min(280, st.panX + dx));
          st.panY = Math.max(-180, Math.min(180, st.panY + dy));
          host.invalidate();
        } else if (drag.moved && maxScrollY > 0) {
          scrollY = Math.max(0, Math.min(maxScrollY, scrollY - dy));
          host.invalidate();
        }
        return;
      }
      if (type === 'pointerup') {
        const wasTap = !drag.moved;
        drag = null;
        if (wasTap) {
          const hit = hitTest(point.x, point.y);
          if (hit) {
            hit.onTap();
            host.invalidate();
          }
        }
      }
    },
    render,
    tapHit(id) {
      const found = hits.find((h) => h.id === id);
      if (!found) return false;
      found.onTap();
      host?.invalidate();
      return true;
    },
    getHitIds() {
      return hits.map((h) => h.id);
    },
    getView() {
      return view;
    },
    getState() {
      return view.state;
    },
    getLocale() {
      return view.locale;
    },
    forceMediaError(src) {
      imageCache.forceError(src);
    },
    retryMedia(src) {
      imageCache.retry(src);
    },
  };
}
