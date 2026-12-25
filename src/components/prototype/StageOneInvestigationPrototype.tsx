import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getRecordMedia } from '@/app/recordMedia';
import {
  CASE_001_CONTENT_PACK,
  type CaseContentPack,
  type EvidenceItemId,
} from '@/content';
import { DEDUCTION_PROPOSITIONS, deriveEpistemicBoard } from '@/modules/deduction';
import { getEligibleHintTargets } from '@/modules/guidance';
import { useI18n } from '@/modules/i18n';
import {
  addDeductionNote,
  addReportCitation,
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
import { CharacterArchivePanel } from '@/components/workbench/CharacterArchivePanel';
import { ClosingEndingView } from '@/components/workbench/ClosingEndingView';
import { ClosingReportPanel } from '@/components/workbench/ClosingReportPanel';
import { EvidenceReader } from '@/components/workbench/EvidenceReader';
import { NotesPanel } from '@/components/workbench/NotesPanel';
import { ProgressiveHintsDrawer } from '@/components/workbench/ProgressiveHintsDrawer';
import { TimelinePanel } from '@/components/workbench/TimelinePanel';
import { evaluateEndgameFactChain } from '@/modules/deduction';

type PrototypeSurface =
  'desk' | 'focus' | 'archive' | 'characters' | 'timeline' | 'notes' | 'report';

interface ActiveLeadCard {
  readonly id: string;
  readonly indexLabel: string;
  readonly itemId: EvidenceItemId;
  readonly title: { readonly 'zh-CN': string; readonly 'en-US': string };
  readonly desc: { readonly 'zh-CN': string; readonly 'en-US': string };
  readonly ctaLabel: { readonly 'zh-CN': string; readonly 'en-US': string };
  readonly isPriority?: boolean;
  readonly isDone: boolean;
}

export interface StageOneInvestigationPrototypeProps {
  readonly pack?: CaseContentPack;
  readonly state: InvestigationWorkbenchState;
  readonly onStateChange: React.Dispatch<
    React.SetStateAction<InvestigationWorkbenchState>
  >;
}

/**
 * Task 21-A Stage 1 playable desktop interaction prototype.
 *
 * Principles distilled from The Operator, Golden Idol, Her Story, and Obra Dinn:
 * - Semi-linear task-driven front desk (max 3 high-signal leads per stage)
 * - Non-linear freedom intact via demoted Archive Library tab (all E01–E10 rules preserved)
 * - Full-width distraction-free inspection stage (zero 3-column squeeze)
 * - Slim bottom Evidence Dock + focused Deduction Panel overlay
 * - Auto-advancing single-line contextual cue (replaces stuck 1/6 tutorial banner)
 * - Clear stage-transition feedback with 1-click next-lead handoff
 * - Zero changes to DESIGN.md tokens, font sizes, story, deduction rules, or endings.
 */
export function StageOneInvestigationPrototype({
  pack = CASE_001_CONTENT_PACK,
  state,
  onStateChange: updateState,
}: StageOneInvestigationPrototypeProps) {
  const { locale, messages, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const [surface, setSurface] = useState<PrototypeSurface>('desk');
  const [moreOpen, setMoreOpen] = useState(false);
  const [deduceOpen, setDeduceOpen] = useState(false);
  const [noteComposer, setNoteComposer] = useState<NoteComposerState>(() =>
    createEmptyNoteComposerState(),
  );

  const currentStage = useMemo(
    () => getCurrentStage(pack, state.progress),
    [pack, state.progress],
  );
  const hasT01 = state.progress.resolvedTriggerIds.includes('T01');
  const hasT02 = state.progress.resolvedTriggerIds.includes('T02');
  const hasT05 = state.progress.resolvedTriggerIds.includes('T05');
  const hasT06 = state.progress.resolvedTriggerIds.includes('T06');
  const hasT07 = state.progress.resolvedTriggerIds.includes('T07');
  const hasT09 = state.progress.resolvedTriggerIds.includes('T09');
  const hasT10 = state.progress.resolvedTriggerIds.includes('T10');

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

  // Stage-aware focused leads (max 3 visible on the front desk to kill archive overload)
  const activeLeads = useMemo<readonly ActiveLeadCard[]>(() => {
    if (!hasT01) {
      return [
        {
          id: 'lead-scene',
          indexLabel: '01',
          itemId: 'E01-B',
          title: {
            'zh-CN': '案发现场与初查卷宗',
            'en-US': 'Scene & Preliminary File',
          },
          desc: {
            'zh-CN': '查看 CTO 办公室平面示意，区分客观观察事实与警方初始假说。',
            'en-US': 'Inspect the office schematic and separate facts from hypotheses.',
          },
          ctaLabel: { 'zh-CN': '进入勘查 →', 'en-US': 'Inspect Scene →' },
          isDone:
            state.readItemIds.includes('E01-B') || state.readItemIds.includes('E01-A'),
        },
        {
          id: 'lead-cctv',
          indexLabel: '02',
          itemId: 'E03-A',
          title: {
            'zh-CN': '电梯监控对照',
            'en-US': 'Elevator CCTV Check',
          },
          desc: {
            'zh-CN': '核查案发当晚监控与历史关键帧，观察异常访客的行为特征。',
            'en-US':
              'Compare incident-night footage with historical reference keyframes.',
          },
          ctaLabel: { 'zh-CN': '检验监控 →', 'en-US': 'Review CCTV →' },
          isPriority: true,
          isDone: hasT01,
        },
        {
          id: 'lead-autopsy',
          indexLabel: '03',
          itemId: 'E02-A',
          title: {
            'zh-CN': '初始尸检摘要',
            'en-US': 'Preliminary Autopsy',
          },
          desc: {
            'zh-CN': '确认估计死亡时间区间与待复核项目入口。',
            'en-US': 'Check the estimated death window and pending lab reviews.',
          },
          ctaLabel: { 'zh-CN': '查看摘要 →', 'en-US': 'Read Summary →' },
          isDone: state.readItemIds.includes('E02-A'),
        },
      ];
    }

    if (!hasT02) {
      return [
        {
          id: 'lead-partner',
          indexLabel: '04',
          itemId: 'E04-B',
          title: {
            'zh-CN': '询问伴侣 · Robin Hale',
            'en-US': 'Interview · Robin Hale',
          },
          desc: {
            'zh-CN': '就其当晚行踪与监控疑点展开核实，保留全部证词版本。',
            'en-US':
              'Question the partner about evening whereabouts while preserving v1.',
          },
          ctaLabel: { 'zh-CN': '立即询问 →', 'en-US': 'Start Interview →' },
          isPriority: true,
          isDone: hasT02,
        },
        {
          id: 'lead-elevator-log',
          indexLabel: '05',
          itemId: 'E03-C',
          title: {
            'zh-CN': '电梯精确时间日志',
            'en-US': 'Calibrated Elevator Log',
          },
          desc: {
            'zh-CN': '核对访客上行与离开大楼的校对时钟记录。',
            'en-US': 'Verify calibrated arrival and exit timestamps for the visitor.',
          },
          ctaLabel: { 'zh-CN': '核查时间 →', 'en-US': 'Check Log →' },
          isDone: state.readItemIds.includes('E03-C'),
        },
        {
          id: 'lead-reservation',
          indexLabel: '06',
          itemId: 'E04-A',
          title: {
            'zh-CN': '晚餐预约回执',
            'en-US': 'Dinner Reservation',
          },
          desc: {
            'zh-CN': '确认预约事实与证明限度（约定不等于在场证明）。',
            'en-US': 'Confirm booking details and evidentiary scope limits.',
          },
          ctaLabel: { 'zh-CN': '查看回执 →', 'en-US': 'Read Receipt →' },
          isDone: state.readItemIds.includes('E04-A'),
        },
      ];
    }

    // Beyond Stage 2 prototype scope: direct handoff to newly unlocked lead + Archive Library
    const nextLeadId: EvidenceItemId = state.progress.unlockedItemIds.includes('E05-A')
      ? 'E05-A'
      : 'E02-B';
    return [
      {
        id: 'lead-next-stage',
        indexLabel: '07',
        itemId: nextLeadId,
        title: {
          'zh-CN': '追查新增技术记录',
          'en-US': 'Inspect New Technical Lead',
        },
        desc: {
          'zh-CN': '阶段 2 证词突破已触发，继续核查已开放的监测与医学记录。',
          'en-US': 'Continue investigating newly unlocked telemetry and lab files.',
        },
        ctaLabel: { 'zh-CN': '前往查阅 →', 'en-US': 'Open Lead →' },
        isPriority: true,
        isDone: state.readItemIds.includes(nextLeadId),
      },
      {
        id: 'lead-partner-v2',
        indexLabel: '08',
        itemId: 'E04-B',
        title: {
          'zh-CN': '复看伴侣补充证词',
          'en-US': 'Review Partner Statements',
        },
        desc: {
          'zh-CN': '对照原始证词与补充版本，确认尚待查明的缺口。',
          'en-US': 'Compare original and supplemental statements for open gaps.',
        },
        ctaLabel: { 'zh-CN': '对照版本 →', 'en-US': 'Compare Versions →' },
        isDone: false,
      },
      {
        id: 'lead-e02b',
        indexLabel: '09',
        itemId: 'E02-B',
        title: {
          'zh-CN': '未解释的检验征象',
          'en-US': 'Unexplained Lab Findings',
        },
        desc: {
          'zh-CN': '与后续技术或研究档案交叉核验。',
          'en-US': 'Cross-check pending lab anomalies against technical records.',
        },
        ctaLabel: { 'zh-CN': '查看附件 →', 'en-US': 'Read Addendum →' },
        isDone: state.readItemIds.includes('E02-B'),
      },
    ];
  }, [hasT01, hasT02, state.progress.unlockedItemIds, state.readItemIds]);

  const activeQuestion = useMemo(() => {
    if (!hasT01) {
      return isZh
        ? '案发后有人乘梯进入 CTO 办公层。这个人是谁？与已知人物有关联吗？'
        : 'Someone took the elevator to the CTO floor after the incident. Who are they, and do they match anyone known?';
    }
    if (!hasT02) {
      return isZh
        ? '你已建立身份联系假说。伴侣当晚究竟是否在家等候？'
        : 'An identity hypothesis is active. Did the partner really wait at home that evening?';
    }
    return currentStage ? pick(currentStage.summary) : '';
  }, [currentStage, hasT01, hasT02, isZh, pick]);

  // Auto-advancing single-line cue derived strictly from live game state (never stuck at 1/6!)
  const liveCue = useMemo(() => {
    if (hasT01 && !hasT02) {
      const alreadyWithPartner = surface === 'focus' && activeDetail?.item.id === 'E04-B';
      return {
        isTransition: true,
        prefix: isZh ? '阶段推进' : 'Stage Advanced',
        text: alreadyWithPartner
          ? isZh
            ? '已进入阶段 2：电梯中的陌生人 · 正在询问伴侣 Robin Hale。'
            : 'Stage 2 active · Interviewing Robin Hale.'
          : isZh
            ? '已建立待验证假说，进入阶段 2：电梯中的陌生人。新行动「询问伴侣」已就绪。'
            : 'Working hypothesis established. Stage 2 unlocked — interview the partner.',
        ctaLabel: alreadyWithPartner
          ? undefined
          : isZh
            ? '前往询问伴侣 →'
            : 'Interview Partner →',
        onCta: alreadyWithPartner
          ? undefined
          : () => {
              updateState((prev) => selectEvidenceItem(pack, prev, 'E04-B'));
              setSurface('focus');
              setDeduceOpen(false);
            },
      };
    }
    if (pinnedCount >= 2 && !deduceOpen) {
      return {
        isTransition: true,
        prefix: isZh ? '准备比对' : 'Ready',
        text: isZh
          ? '已固定 2 份证据。点击「发起比对」，选择判断类型并提交验证。'
          : '2 records pinned. Open Compare to pick a claim and submit.',
        ctaLabel: isZh ? '发起比对 →' : 'Compare →',
        onCta: () => setDeduceOpen(true),
      };
    }
    if (pinnedCount === 1) {
      const code = resolvedPins[0]?.item.code ?? resolvedPins[1]?.item.code ?? '';
      return {
        isTransition: false,
        prefix: isZh ? '已固定 1/2' : 'Pinned 1/2',
        text: isZh
          ? `已放入 ${code}。再固定 1 份相关记录即可交叉比对。`
          : `${code} is in your dock. Pin one more record to compare.`,
        ctaLabel: undefined,
        onCta: undefined,
      };
    }
    if (state.readItemIds.includes('E03-A') || state.readItemIds.includes('E03-B')) {
      return {
        isTransition: false,
        prefix: isZh ? '取证中' : 'Inspecting',
        text: isZh
          ? '观察画面细节后，可点击「固定此版本」放入下方检验台。'
          : 'When you spot a lead, pin the exact version into the dock below.',
        ctaLabel: undefined,
        onCta: undefined,
      };
    }
    return {
      isTransition: false,
      prefix: isZh ? '当前引导' : 'Start',
      text: isZh
        ? '从下方任一调查行动开始取证；随时可在「档案库」自由查阅全部已开放资料。'
        : 'Pick any action below to begin. Full unlocked records remain available in Library.',
      ctaLabel: undefined,
      onCta: undefined,
    };
  }, [
    activeDetail?.item.id,
    deduceOpen,
    hasT01,
    hasT02,
    isZh,
    pack,
    pinnedCount,
    resolvedPins,
    state.readItemIds,
    surface,
    updateState,
  ]);

  const openLead = useCallback(
    (itemId: EvidenceItemId, versionId?: string) => {
      updateState((prev) => selectEvidenceItem(pack, prev, itemId, versionId));
      setSurface('focus');
      setMoreOpen(false);
    },
    [pack, updateState],
  );

  const handleRestartCase = useCallback(() => {
    setNoteComposer(createEmptyNoteComposerState());
    setDeduceOpen(false);
    setSurface('desk');
    updateState((prev) => restartWorkbenchCase(pack, prev));
  }, [pack, updateState]);

  const handleReturnToSnapshot = useCallback(
    (targetView: 'evidence' | 'report') => {
      setNoteComposer(createEmptyNoteComposerState());
      setDeduceOpen(false);
      setSurface(targetView === 'report' ? 'report' : 'desk');
      updateState((prev) => returnToPreSubmissionSnapshot(prev, undefined, targetView));
    },
    [updateState],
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
    onSelectVersion: (itemId: EvidenceItemId, versionId: string) =>
      updateState((prev) => selectEvidenceVersion(pack, prev, itemId, versionId)),
    onSetCompareVersion: (itemId: EvidenceItemId, compareId: string | null) =>
      updateState((prev) => setCompareVersion(pack, prev, itemId, compareId)),
    onTogglePin: (itemId: EvidenceItemId, versionId: string) =>
      updateState((prev) => togglePinEvidence(pack, prev, itemId, versionId).state),
    onReplacePin: (itemId: EvidenceItemId, versionId: string) =>
      updateState((prev) => replacePinnedVersion(pack, prev, itemId, versionId).state),
    onLocatePinned: (citation: { itemId: string; versionId: string }) => {
      updateState((prev) => locatePinnedEvidence(pack, prev, citation));
      setSurface('focus');
      setDeduceOpen(false);
    },
    onSaveScroll: (itemId: EvidenceItemId, scrollTop: number) =>
      updateState((prev) => saveReaderScrollPosition(prev, itemId, scrollTop)),
  };

  const renderDeduceFeedback = () => {
    const fb = state.deductionFeedback;
    if (!fb) return null;
    if (fb.status === 'matched') {
      return (
        <div
          className="proto-deduce-feedback is-matched"
          role="status"
          data-testid="proto-deduction-feedback"
        >
          <h4>
            {fb.epistemicStatus === 'investigation_hypothesis'
              ? messages.deductionFeedbackHypothesisTitle
              : messages.deductionFeedbackMatchedTitle}
          </h4>
          <p>{pick(fb.resultConclusion)}</p>
          <p>{pick(fb.successFeedback)}</p>
          <div className="proto-deduce-slot-actions">
            {fb.triggerId === 'T01' ? (
              <button
                type="button"
                className="btn-cta"
                data-testid="proto-next-lead-btn"
                onClick={() => {
                  setDeduceOpen(false);
                  openLead('E04-B');
                }}
              >
                {isZh ? '前往询问伴侣 Robin Hale →' : 'Interview Robin Hale →'}
              </button>
            ) : null}
            <button
              type="button"
              className="btn-text is-bright"
              onClick={() => {
                setDeduceOpen(false);
                setSurface('desk');
              }}
            >
              {isZh ? '返回调查台' : 'Back to Desk'}
            </button>
          </div>
        </div>
      );
    }
    return (
      <div
        className="proto-deduce-feedback"
        role="status"
        data-testid="proto-deduction-feedback"
      >
        <h4>
          {fb.status === 'already_resolved'
            ? messages.deductionFeedbackAlreadyResolvedTitle
            : fb.status === 'proposition_mismatch'
              ? messages.deductionFeedbackPropositionMismatchTitle
              : messages.deductionFeedbackInsufficientTitle}
        </h4>
        <p>
          {fb.status === 'already_resolved'
            ? messages.deductionFeedbackAlreadyResolvedBody
            : fb.status === 'proposition_mismatch'
              ? messages.deductionFeedbackPropositionMismatchBody
              : messages.deductionFeedbackInsufficientBody}
        </p>
      </div>
    );
  };

  return (
    <section
      className="proto-shell"
      aria-label={isZh ? '新版任务驱动调查台原型' : 'Task-driven investigation prototype'}
    >
      {/* 1. Minimal Top Bar */}
      <header className="proto-topbar">
        <div className="proto-topbar-left">
          {currentStage ? (
            <span className="proto-stage-tag">{pick(currentStage.title)}</span>
          ) : null}
          <span className="proto-case-label">
            {isZh ? '任务驱动原型' : 'Focus Prototype'}
          </span>
        </div>

        <nav
          className="proto-nav"
          aria-label={isZh ? '调查台主导航' : 'Investigation navigation'}
        >
          <button
            type="button"
            className={`proto-nav-btn${surface === 'desk' || surface === 'focus' ? ' active' : ''}`}
            onClick={() => {
              setSurface('desk');
              setMoreOpen(false);
            }}
          >
            {isZh ? '当前调查' : 'Active Case'}
          </button>
          <button
            type="button"
            className={`proto-nav-btn${surface === 'archive' ? ' active' : ''}`}
            onClick={() => {
              setSurface('archive');
              setMoreOpen(false);
            }}
          >
            {isZh ? `档案库 (${visibleItemCount})` : `Library (${visibleItemCount})`}
          </button>
          <button
            type="button"
            className={`proto-nav-btn${surface === 'characters' ? ' active' : ''}`}
            onClick={() => {
              setSurface('characters');
              setMoreOpen(false);
            }}
          >
            {isZh ? '人物' : 'People'}
          </button>
          <div className="proto-more-wrap">
            <button
              type="button"
              className={`proto-nav-btn${surface === 'timeline' || surface === 'notes' || surface === 'report' ? ' active' : ''}`}
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((v) => !v)}
            >
              {isZh ? '更多 ▾' : 'More ▾'}
            </button>
            {moreOpen ? (
              <div className="proto-more-menu" role="menu">
                <button
                  type="button"
                  role="menuitem"
                  className={`proto-more-item${surface === 'timeline' ? ' active' : ''}`}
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
                  className={`proto-more-item${surface === 'notes' ? ' active' : ''}`}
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
                  className={`proto-more-item${surface === 'report' ? ' active' : ''}`}
                  onClick={() => {
                    setSurface('report');
                    setMoreOpen(false);
                  }}
                >
                  {isZh ? '结案报告' : 'Closing Report'}
                </button>
                <Link to="/workbench" className="proto-more-item">
                  {isZh ? '切回原版三栏 ↗' : 'Classic View ↗'}
                </Link>
              </div>
            ) : null}
          </div>
        </nav>
      </header>

      {/* 2. Single-Line Auto-Advancing State Cue */}
      <div
        className={`proto-live-cue${liveCue.isTransition ? ' is-transition' : ''}`}
        role="status"
        aria-live="polite"
        data-testid="proto-live-cue"
      >
        <div className="proto-live-cue-text">
          <span className="proto-live-cue-prefix">{liveCue.prefix}</span>
          <span>{liveCue.text}</span>
        </div>
        {liveCue.ctaLabel && liveCue.onCta ? (
          <div className="proto-live-cue-actions">
            <button type="button" className="btn-text is-bright" onClick={liveCue.onCta}>
              {liveCue.ctaLabel}
            </button>
          </div>
        ) : null}
      </div>

      {/* 3. Main Active Surface */}
      {surface === 'desk' ? (
        <div className="proto-desk">
          <div className="proto-mission-hero">
            <p className="proto-mission-kicker">
              {isZh ? '当前调查问题' : 'ACTIVE QUESTION'}
            </p>
            <h1 className="proto-mission-question">{activeQuestion}</h1>
            {currentStage ? (
              <p className="proto-mission-context">{pick(currentStage.initialState)}</p>
            ) : null}
          </div>

          <section
            className="proto-leads-section"
            aria-label={isZh ? '可执行调查行动' : 'Available Actions'}
          >
            <div className="proto-leads-head">
              <h2 className="proto-section-label">
                {isZh ? '可执行调查行动' : 'NEXT ACTIONS'}
              </h2>
              <button
                type="button"
                className="btn-text"
                onClick={() => setSurface('archive')}
              >
                {isZh
                  ? `浏览全部已开放档案 (${visibleItemCount}) →`
                  : `Browse Full Library (${visibleItemCount}) →`}
              </button>
            </div>

            <div className="proto-leads-grid">
              {activeLeads.map((lead) => {
                const media = getRecordMedia(lead.itemId);
                return (
                  <button
                    key={lead.id}
                    type="button"
                    className={`proto-lead-tile${lead.isPriority ? ' is-primary' : ''}`}
                    data-testid={`proto-${lead.id}`}
                    onClick={() => openLead(lead.itemId)}
                  >
                    <div className="proto-lead-media-wrap">
                      <img
                        src={media.src}
                        alt=""
                        className="proto-lead-media"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="proto-lead-body">
                      <div className="proto-lead-meta-row">
                        <span>{lead.indexLabel}</span>
                        <span
                          className={`proto-lead-status${lead.isPriority ? ' is-priority' : lead.isDone ? ' is-done' : ''}`}
                        >
                          {lead.isPriority
                            ? isZh
                              ? '建议优先'
                              : 'Recommended'
                            : lead.isDone
                              ? isZh
                                ? '已查阅'
                                : 'Reviewed'
                              : isZh
                                ? '待查阅'
                                : 'Open'}
                        </span>
                      </div>
                      <h3 className="proto-lead-title">{pick(lead.title)}</h3>
                      <p className="proto-lead-desc">{pick(lead.desc)}</p>
                      <span className="proto-lead-cta">{pick(lead.ctaLabel)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="proto-desk-footer">
            <span>
              {isZh
                ? `已确立发现：${epistemicBoard.allEntries.length} 项 · 游客会话仅保留于当前浏览`
                : `Findings: ${epistemicBoard.allEntries.length} · Guest session only`}
            </span>
            <div className="proto-desk-footer-links">
              <button
                type="button"
                className="btn-text"
                onClick={() => setSurface('characters')}
              >
                {isZh ? '人物关系图' : 'People Graph'}
              </button>
              <button
                type="button"
                className="btn-text"
                onClick={() => setSurface('timeline')}
              >
                {isZh ? '已解锁时间线' : 'Timeline'}
              </button>
              <Link to="/workbench" className="btn-text">
                {isZh ? '对照原版三栏界面 ↗' : 'Compare Classic Workbench ↗'}
              </Link>
            </div>
          </div>
        </div>
      ) : surface === 'focus' ? (
        <div className="proto-focus-stage">
          <div className="proto-stage-nav">
            <button
              type="button"
              className="btn-text is-bright"
              onClick={() => setSurface('desk')}
            >
              ← {isZh ? '返回调查台' : 'Back to Desk'}
            </button>
            <div className="proto-stage-siblings">
              {activeDetail?.item.id.startsWith('E03') ? (
                <>
                  <button
                    type="button"
                    className={`proto-sibling-link${activeDetail.item.id === 'E03-A' ? ' active' : ''}`}
                    onClick={() => openLead('E03-A')}
                  >
                    E03-A
                  </button>
                  <button
                    type="button"
                    className={`proto-sibling-link${activeDetail.item.id === 'E03-B' ? ' active' : ''}`}
                    onClick={() => openLead('E03-B')}
                  >
                    E03-B
                  </button>
                  <button
                    type="button"
                    className={`proto-sibling-link${activeDetail.item.id === 'E03-C' ? ' active' : ''}`}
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
          <EvidenceReader {...readerProps} />
        </div>
      ) : surface === 'archive' ? (
        <div className="proto-archive-grid">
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
            onSelectItem={(itemId) =>
              updateState((prev) => selectEvidenceItem(pack, prev, itemId))
            }
          />
          <EvidenceReader {...readerProps} />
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

      {/* 4. Slim Bottom Evidence Dock (Always accessible, never steals focus) */}
      <div className="proto-dock" role="region" aria-label={messages.comparisonHeading}>
        <div className="proto-dock-inner">
          <div className="proto-dock-slots">
            <span className="proto-dock-label">
              {isZh ? `检验台 ${pinnedCount}/2` : `Dock ${pinnedCount}/2`}
            </span>
            {[0, 1].map((idx) => {
              const entry = resolvedPins[idx];
              return (
                <div key={idx} className={`proto-dock-slot${entry ? ' is-filled' : ''}`}>
                  <span className="proto-dock-slot-text">
                    {entry
                      ? `${entry.item.code} ${entry.pin.versionId} · ${pick(entry.item.title)}`
                      : isZh
                        ? `槽位 0${idx + 1} · 空`
                        : `Slot 0${idx + 1} · Empty`}
                  </span>
                  {entry ? (
                    <button
                      type="button"
                      className="proto-dock-remove"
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

          <div className="proto-dock-actions">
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
              className={`proto-dock-submit-btn${pinnedCount === 2 ? ' is-ready' : ''}`}
              data-testid="proto-open-deduce-btn"
              onClick={() => setDeduceOpen(true)}
            >
              {isZh ? '发起比对 →' : 'Compare →'}
            </button>
          </div>
        </div>
      </div>

      {/* 5. Focused Deduction Panel Overlay */}
      {deduceOpen ? (
        <div
          className="proto-overlay-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={messages.comparisonHeading}
        >
          <div className="proto-deduce-panel">
            <div className="proto-deduce-head">
              <h2 className="proto-deduce-title">{messages.comparisonHeading}</h2>
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => setDeduceOpen(false)}
              >
                {isZh ? '关闭' : 'Close'}
              </button>
            </div>

            <div className="proto-deduce-pair">
              {[0, 1].map((idx) => {
                const entry = resolvedPins[idx];
                return (
                  <div
                    key={idx}
                    className={`proto-deduce-slot${entry ? ' is-filled' : ''}`}
                  >
                    <span className="proto-deduce-slot-code">
                      {entry
                        ? `${entry.item.code} · ${entry.pin.versionId}`
                        : `0${idx + 1} · ${isZh ? '空槽位' : 'Empty'}`}
                    </span>
                    <p className="proto-deduce-slot-title">
                      {entry ? pick(entry.item.title) : messages.comparisonSlotEmpty}
                    </p>
                    {entry ? (
                      <div className="proto-deduce-slot-actions">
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
                      data-testid={`proto-prop-${option.id}`}
                      onClick={() =>
                        updateState((prev) => setDeductionProposition(prev, option.id))
                      }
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

            {renderDeduceFeedback()}

            <div className="proto-deduce-footer">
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
                data-testid="proto-submit-deduction-btn"
                onClick={() =>
                  updateState((prev) => submitWorkbenchDeduction(pack, prev))
                }
              >
                {messages.comparisonSubmitAction}
              </button>
            </div>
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
