import type {
  CaseContentPack,
  CaseProgressState,
  EvidenceItemCategory,
  EvidenceItemId,
  EvidenceVersionId,
  EpistemicStatus,
  TimeKind,
  TimelineEvent,
  TimelineEventId,
} from '@/content';
import { isUnlockConditionSatisfied, versionKey } from '@/content';
import type { CharacterId } from '@/content/schema';
import type { LocalizedText } from '@/modules/i18n/types';

export type VisibleTimeKind = TimeKind | 'pending';

export type TimelineEventFilterType =
  | 'all'
  | 'objective_fact'
  | 'witness_testimony'
  | 'investigation_hypothesis'
  | 'final_conclusion'
  | 'forensic_estimate';

export type TimelineTimeRangeFilter =
  'all' | 'pre_incident' | 'core_window' | 'post_incident' | 'pending_review';

export interface TimelineSupportingEvidenceRef {
  readonly itemId: EvidenceItemId;
  readonly code: string;
  readonly title: LocalizedText;
  readonly versionId: EvidenceVersionId;
  readonly versionLabel: LocalizedText;
  readonly category: EvidenceItemCategory;
  readonly epistemicStatus: EpistemicStatus;
}

export interface TimelineInterpretationEntry {
  readonly id: string;
  readonly label: LocalizedText;
  readonly epistemicStatus: EpistemicStatus;
  readonly text: LocalizedText;
  readonly basisLabels: readonly string[];
}

export interface VisibleTimelineEvent {
  readonly id: TimelineEventId;
  readonly order: number;
  readonly displayTime: LocalizedText;
  readonly timezoneLabel: LocalizedText;
  readonly isTimeRevealed: boolean;
  readonly timeKind: VisibleTimeKind;
  readonly isForensicEstimate: boolean;
  readonly startMinute: number | null;
  readonly endMinute: number | null;
  readonly epistemicStatus: EpistemicStatus;
  readonly currentInterpretation: LocalizedText;
  readonly interpretationHistory: readonly TimelineInterpretationEntry[];
  readonly hasUpdatedInterpretation: boolean;
  readonly sourceLabel: LocalizedText;
  readonly supportingItemRefs: readonly TimelineSupportingEvidenceRef[];
  readonly sourceCategories: readonly EvidenceItemCategory[];
  readonly involvedCharacterIds: readonly CharacterId[];
  readonly isTrueEventVerified: boolean;
  readonly timeRangeBucket: Exclude<TimelineTimeRangeFilter, 'all'>;
}

export interface TimelineFilterState {
  readonly characterId: 'all' | CharacterId;
  readonly eventType: TimelineEventFilterType;
  readonly sourceCategory: 'all' | EvidenceItemCategory;
  readonly timeRange: TimelineTimeRangeFilter;
  readonly searchQuery: string;
}

export interface TimelineComparisonResult {
  readonly eventA: VisibleTimelineEvent;
  readonly eventB: VisibleTimelineEvent;
  readonly relation:
    'a_before_b' | 'b_before_a' | 'simultaneous' | 'overlapping' | 'pending_order';
  readonly minuteDelta: number | null;
  readonly hasEstimatedOrApproximate: boolean;
  readonly hasTestimonyVsObjective: boolean;
  readonly sharedEvidenceIds: readonly EvidenceItemId[];
  readonly sharedCharacterIds: readonly CharacterId[];
}

export function createInitialTimelineFilters(): TimelineFilterState {
  return {
    characterId: 'all',
    eventType: 'all',
    sourceCategory: 'all',
    timeRange: 'all',
    searchQuery: '',
  };
}

function buildSupportingRef(
  pack: CaseContentPack,
  progress: CaseProgressState,
  itemId: EvidenceItemId,
  preferredVersionId?: EvidenceVersionId,
): TimelineSupportingEvidenceRef | null {
  if (!progress.unlockedItemIds.includes(itemId)) return null;
  const item = pack.evidenceItems.find((entry) => entry.id === itemId);
  if (!item) return null;
  const unlockedVersions = item.versions.filter((v) =>
    progress.unlockedVersionKeys.includes(versionKey(item.id, v.versionId)),
  );
  if (unlockedVersions.length === 0) return null;
  const chosen =
    (preferredVersionId
      ? unlockedVersions.find((v) => v.versionId === preferredVersionId)
      : undefined) ?? unlockedVersions[unlockedVersions.length - 1]!;
  return {
    itemId: item.id,
    code: item.code,
    title: item.title,
    versionId: chosen.versionId,
    versionLabel: chosen.versionLabel,
    category: item.category,
    epistemicStatus: chosen.epistemicStatus,
  };
}

function getDynamicSourceLabel(
  refs: readonly TimelineSupportingEvidenceRef[],
): LocalizedText {
  const categoryZh: Record<EvidenceItemCategory, string> = {
    dossier: '案件卷宗',
    forensic: '法医鉴定',
    cctv: '电梯监控',
    statement: '人物证词',
    reservation: '预约记录',
    telemetry: '监测记录',
    research: '研究档案',
    communication: '通讯记录',
    legal: '法律文件',
    maintenance: '维修与事故鉴定',
    audit: '审计日志',
  };
  const categoryEn: Record<EvidenceItemCategory, string> = {
    dossier: 'Case Dossier',
    forensic: 'Forensics',
    cctv: 'Elevator CCTV',
    statement: 'Testimony',
    reservation: 'Reservation Log',
    telemetry: 'Telemetry',
    research: 'Research Dossier',
    communication: 'Communications',
    legal: 'Legal Records',
    maintenance: 'Maintenance & Forensics',
    audit: 'Audit Log',
  };
  const uniqueCats = Array.from(new Set(refs.map((r) => r.category)));
  return {
    'zh-CN': uniqueCats.map((c) => categoryZh[c]).join(' / '),
    'en-US': uniqueCats.map((c) => categoryEn[c]).join(' / '),
  };
}

function getTimeRangeBucket(
  isTimeRevealed: boolean,
  startMinute: number,
): Exclude<TimelineTimeRangeFilter, 'all'> {
  if (!isTimeRevealed) return 'pending_review';
  if (startMinute < 20 * 60 + 52) return 'pre_incident';
  if (startMinute < 21 * 60 + 10) return 'core_window';
  return 'post_incident';
}

function formatDisplayTime(event: TimelineEvent): LocalizedText {
  return {
    'zh-CN': event.displayTime,
    'en-US': event.displayTime.replace(/^约\s*/, '~'),
  };
}

/**
 * Single source of truth projecting Case 001's canonical timeline.ts into
 * strictly spoiler-safe, progress-aware player-visible events.
 *
 * Guarantees:
 * - Never leaks locked trueEvent text, hidden death intervals (20:52–21:00),
 *   accident mechanics, unverified partner identity/conduct, or R-8841 outcome.
 * - Pre-confession objective path resolves TL-04 cleanly without requiring T07.
 * - Preserves original record & interpretation history as investigation advances.
 * - Both investigation timeline and true-ending timeline share this exact projector.
 */
export function projectTimelineEvents(
  pack: CaseContentPack,
  progress: CaseProgressState,
): readonly VisibleTimelineEvent[] {
  const resolvedSet = new Set(progress.resolvedTriggerIds);
  const versionSet = new Set(progress.unlockedVersionKeys);

  const ordered = pack.timeline.slice().sort((a, b) => a.order - b.order);
  const projected: VisibleTimelineEvent[] = [];

  for (const event of ordered) {
    // 1. Collect ONLY currently unlocked supporting evidence refs (exact versioned!)
    const supportingItemRefs: TimelineSupportingEvidenceRef[] = [];
    for (const itemId of event.supportingItemIds) {
      // Mask sensitive source associations before the corresponding discovery
      if (event.id === 'TL-01' && itemId === 'E06-A' && !resolvedSet.has('T03')) {
        continue;
      }
      if (event.id === 'TL-08' && itemId === 'E04-B' && !resolvedSet.has('T02')) {
        continue;
      }
      if (event.id === 'TL-09' && itemId === 'E04-B' && !resolvedSet.has('T02')) {
        continue;
      }
      if (event.id === 'TL-09' && itemId === 'E06-C' && !resolvedSet.has('T05')) {
        continue;
      }
      if (event.id === 'TL-10' && itemId === 'E04-B' && !resolvedSet.has('T05')) {
        continue;
      }
      if (event.id === 'TL-07' && itemId === 'E09-B' && !resolvedSet.has('T10')) {
        continue;
      }

      const preferredVersion =
        event.id === 'TL-07' && itemId === 'E02-A' && versionSet.has('E02-A@v2')
          ? 'v2'
          : event.id === 'TL-08' && itemId === 'E04-B' && resolvedSet.has('T02')
            ? versionSet.has('E04-B@v2')
              ? 'v2'
              : undefined
            : event.id === 'TL-09' && itemId === 'E04-B' && resolvedSet.has('T05')
              ? versionSet.has('E04-B@v3')
                ? 'v3'
                : undefined
              : event.id === 'TL-10' && itemId === 'E04-B' && resolvedSet.has('T05')
                ? versionSet.has('E04-B@v3')
                  ? 'v3'
                  : undefined
                : undefined;

      const ref = buildSupportingRef(pack, progress, itemId, preferredVersion);
      if (ref) supportingItemRefs.push(ref);
    }

    // Do NOT expose events that have zero unlocked supporting records yet
    // (e.g., TL-02..TL-06 stay hidden before T02 unlocks E05/E09/E10!).
    if (supportingItemRefs.length === 0) {
      continue;
    }

    // 2. Mask involved characters to avoid spoiling hidden identities (Robin!)
    let involvedCharacterIds: CharacterId[] = [...event.involvedCharacterIds];
    if (event.id === 'TL-08' && !resolvedSet.has('T02')) {
      involvedCharacterIds = [];
    } else if (event.id === 'TL-09' && !resolvedSet.has('T02')) {
      involvedCharacterIds = [];
    } else if (event.id === 'TL-10' && !resolvedSet.has('T05')) {
      involvedCharacterIds = [];
    }

    // 3. Mask hidden forensic death-timing interval (TL-07) until E02-A@v2 unlocks
    const isTL07 = event.id === 'TL-07';
    const isTimeRevealed = !isTL07 || versionSet.has('E02-A@v2');

    const displayTime: LocalizedText = isTimeRevealed
      ? formatDisplayTime(event)
      : {
          'zh-CN': '待复核区间',
          'en-US': 'Pending Review Window',
        };
    const timeKind: VisibleTimeKind = isTimeRevealed ? event.timeKind : 'pending';
    const isForensicEstimate = isTimeRevealed ? event.isForensicEstimate : false;
    const startMinute = isTimeRevealed ? event.startMinute : null;
    const endMinute = isTimeRevealed ? event.endMinute : null;

    // 4. Build interpretation history (strictly preserving initial record + updates)
    const history: TimelineInterpretationEntry[] = [];
    const baseTrueUnlocked = isUnlockConditionSatisfied(
      event.trueEventUnlockCondition,
      progress,
    );

    const initialStatus: EpistemicStatus = (() => {
      switch (event.id) {
        case 'TL-01':
        case 'TL-02':
        case 'TL-04':
        case 'TL-05':
        case 'TL-06':
        case 'TL-07':
          return 'investigation_hypothesis';
        case 'TL-03':
        case 'TL-08':
        case 'TL-09':
        case 'TL-10':
          return 'objective_fact';
        default:
          return 'investigation_hypothesis';
      }
    })();

    history.push({
      id: `${event.id}-initial`,
      label: {
        'zh-CN': '原始记录 / 初始认识',
        'en-US': 'Original Record / Initial Reading',
      },
      epistemicStatus: initialStatus,
      text: event.initialInterpretation,
      basisLabels: supportingItemRefs.slice(0, 1).map((r) => `${r.code} ${r.versionId}`),
    });

    let isTrueEventVerified = false;
    let currentEpistemicStatus: EpistemicStatus = initialStatus;

    if (event.id === 'TL-07') {
      // Split display layer:
      // Stage A (< E02-A@v2): pending only, no 20:52-21:00, no accident cause.
      // Stage B (E02-A@v2 unlocked, < T10): reveal forensic estimate interval ONLY.
      // Stage C (E02-A@v2 unlocked AND T10 resolved): full trueEvent verbatim.
      if (isTimeRevealed) {
        history.push({
          id: 'TL-07-interval',
          label: {
            'zh-CN': '补充鉴定 · 法医估计区间',
            'en-US': 'Supplemental Autopsy · Forensic Interval',
          },
          epistemicStatus: 'objective_fact',
          text: {
            'zh-CN':
              '补充尸检给出法医估计死亡区间（20:52—21:00），早于约 21:10 的电梯到访；具体致死机制仍待设备与事故核验。',
            'en-US':
              'Supplemental autopsy estimates the death interval at 20:52–21:00, prior to the ~21:10 elevator arrival. Exact fatal mechanism still requires device and incident verification.',
          },
          basisLabels: ['E02-A v2'],
        });
        currentEpistemicStatus = 'objective_fact';
      }
      if (isTimeRevealed && resolvedSet.has('T10')) {
        history.push({
          id: 'TL-07-final',
          label: {
            'zh-CN': '已核实结论 · 关联事故原因',
            'en-US': 'Verified Conclusion · Incident Link',
          },
          epistemicStatus: 'final_conclusion',
          text: event.trueEvent,
          basisLabels: supportingItemRefs.map((r) => `${r.code} ${r.versionId}`),
        });
        currentEpistemicStatus = 'final_conclusion';
        isTrueEventVerified = true;
      }
    } else if (event.id === 'TL-09') {
      // Intermediate update after T02 (before T05) — keeps CF-RX-07 & body alteration secret
      if (resolvedSet.has('T02')) {
        history.push({
          id: 'TL-09-t02',
          label: {
            'zh-CN': '补充证词 · 承认到访',
            'en-US': 'Supplemental Testimony · Visit Acknowledged',
          },
          epistemicStatus: 'witness_testimony',
          text: {
            'zh-CN':
              'Robin 承认曾于 21:12—21:17 停留于办公楼层，但对现场经过的说明仍待进一步交叉核验。',
            'en-US':
              'Robin acknowledged spending 21:12–21:17 on the office floor; the account of what happened inside remains subject to further cross-checking.',
          },
          basisLabels: ['E03-C v1', 'E04-B v2'].filter((label) => {
            const [id, ver] = label.split(' ');
            return id && ver && versionSet.has(`${id}@${ver}`);
          }),
        });
        currentEpistemicStatus = 'witness_testimony';
      }
      if (baseTrueUnlocked) {
        history.push({
          id: 'TL-09-t05',
          label: {
            'zh-CN': '最终补充供述 · 人物证词',
            'en-US': 'Final Statement · Witness Testimony',
          },
          epistemicStatus: 'witness_testimony',
          text: event.trueEvent,
          basisLabels: supportingItemRefs.map((r) => `${r.code} ${r.versionId}`),
        });
        currentEpistemicStatus = 'witness_testimony';
        isTrueEventVerified = true;
      }
    } else if (event.id === 'TL-02' && baseTrueUnlocked) {
      // T03 forms hypothesis; T04 confirms objective research alignment!
      const statusAfterUnlock: EpistemicStatus = resolvedSet.has('T04')
        ? 'objective_fact'
        : 'investigation_hypothesis';
      history.push({
        id: `${event.id}-verified`,
        label: resolvedSet.has('T04')
          ? {
              'zh-CN': '已核实记录 · 研究档案印证',
              'en-US': 'Verified Record · Research Corroborated',
            }
          : {
              'zh-CN': '更新假说 · 待研究档案印证',
              'en-US': 'Updated Hypothesis · Pending Corroboration',
            },
        epistemicStatus: statusAfterUnlock,
        text: event.trueEvent,
        basisLabels: supportingItemRefs.map((r) => `${r.code} ${r.versionId}`),
      });
      currentEpistemicStatus = statusAfterUnlock;
      isTrueEventVerified = resolvedSet.has('T04');
    } else if (baseTrueUnlocked) {
      const updatedStatus: EpistemicStatus = (() => {
        switch (event.id) {
          case 'TL-08':
          case 'TL-10':
            return 'witness_testimony';
          case 'TL-01':
          case 'TL-03':
          case 'TL-04':
            return 'objective_fact';
          case 'TL-05':
          case 'TL-06':
            return 'final_conclusion';
          default:
            return 'objective_fact';
        }
      })();
      history.push({
        id: `${event.id}-verified`,
        label:
          updatedStatus === 'witness_testimony'
            ? {
                'zh-CN': '更新认识 · 人物证词（待客观互证）',
                'en-US': 'Updated Reading · Witness Testimony',
              }
            : updatedStatus === 'final_conclusion'
              ? {
                  'zh-CN': '已核实结论 · 交叉核验完成',
                  'en-US': 'Verified Conclusion · Cross-Checked',
                }
              : {
                  'zh-CN': '已核实记录 · 客观数据印证',
                  'en-US': 'Verified Record · Objectively Confirmed',
                },
        epistemicStatus: updatedStatus,
        text: event.trueEvent,
        basisLabels: supportingItemRefs.map((r) => `${r.code} ${r.versionId}`),
      });
      currentEpistemicStatus = updatedStatus;
      isTrueEventVerified = true;
    }

    const latestEntry = history[history.length - 1]!;
    const sourceCategories = Array.from(
      new Set(supportingItemRefs.map((ref) => ref.category)),
    );

    projected.push({
      id: event.id,
      order: event.order,
      displayTime,
      timezoneLabel: event.timezoneLabel,
      isTimeRevealed,
      timeKind,
      isForensicEstimate,
      startMinute,
      endMinute,
      epistemicStatus: currentEpistemicStatus,
      currentInterpretation: latestEntry.text,
      interpretationHistory: history,
      hasUpdatedInterpretation: history.length > 1,
      sourceLabel: getDynamicSourceLabel(supportingItemRefs),
      supportingItemRefs,
      sourceCategories,
      involvedCharacterIds,
      isTrueEventVerified,
      timeRangeBucket: getTimeRangeBucket(isTimeRevealed, event.startMinute),
    });
  }

  return projected;
}

/**
 * Returns character IDs that actually appear in currently visible timeline events.
 * Never exposes characters whose links to timeline events are still locked.
 */
export function getTimelineFilterCharacters(
  events: readonly VisibleTimelineEvent[],
): readonly CharacterId[] {
  return Array.from(new Set(events.flatMap((event) => event.involvedCharacterIds)));
}

/**
 * Returns evidence categories appearing in currently visible supporting refs.
 */
export function getTimelineFilterSourceCategories(
  events: readonly VisibleTimelineEvent[],
): readonly EvidenceItemCategory[] {
  return Array.from(new Set(events.flatMap((event) => event.sourceCategories)));
}

/**
 * Returns available time-range filter options strictly based on visible events
 * so pending vs revealed windows never leak hidden timestamps.
 */
export function getTimelineFilterTimeRanges(
  events: readonly VisibleTimelineEvent[],
): readonly Exclude<TimelineTimeRangeFilter, 'all'>[] {
  const present = new Set(events.map((event) => event.timeRangeBucket));
  const order: readonly Exclude<TimelineTimeRangeFilter, 'all'>[] = [
    'pre_incident',
    'core_window',
    'post_incident',
    'pending_review',
  ];
  return order.filter((bucket) => present.has(bucket));
}

export function filterTimelineEvents(
  events: readonly VisibleTimelineEvent[],
  filters: TimelineFilterState,
  locale: 'zh-CN' | 'en-US',
): readonly VisibleTimelineEvent[] {
  const query = filters.searchQuery.trim().toLowerCase();

  return events.filter((event) => {
    if (
      filters.characterId !== 'all' &&
      !event.involvedCharacterIds.includes(filters.characterId)
    ) {
      return false;
    }

    if (filters.eventType !== 'all') {
      if (filters.eventType === 'forensic_estimate') {
        if (!event.isForensicEstimate) return false;
      } else if (event.epistemicStatus !== filters.eventType) {
        return false;
      }
    }

    if (
      filters.sourceCategory !== 'all' &&
      !event.sourceCategories.includes(filters.sourceCategory)
    ) {
      return false;
    }

    if (filters.timeRange !== 'all' && event.timeRangeBucket !== filters.timeRange) {
      return false;
    }

    if (query.length > 0) {
      const haystack = [
        event.id,
        event.displayTime[locale],
        event.currentInterpretation[locale],
        event.sourceLabel[locale],
        ...event.interpretationHistory.map((h) => h.text[locale]),
        ...event.supportingItemRefs.map(
          (r) => `${r.code} ${r.versionId} ${r.title[locale]}`,
        ),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

/**
 * Pure factual comparison between two currently visible timeline events.
 * Never resolves formal deductions (T01–T11) or reveals locked data.
 */
export function compareTimelineEvents(
  eventA: VisibleTimelineEvent,
  eventB: VisibleTimelineEvent,
): TimelineComparisonResult {
  const hasEstimatedOrApproximate =
    eventA.isForensicEstimate ||
    eventB.isForensicEstimate ||
    eventA.timeKind === 'approximate' ||
    eventB.timeKind === 'approximate' ||
    eventA.timeKind === 'interval' ||
    eventB.timeKind === 'interval';

  const hasTestimonyVsObjective =
    (eventA.epistemicStatus === 'witness_testimony' &&
      eventB.epistemicStatus !== 'witness_testimony') ||
    (eventB.epistemicStatus === 'witness_testimony' &&
      eventA.epistemicStatus !== 'witness_testimony');

  const refsA = new Set(eventA.supportingItemRefs.map((r) => r.itemId));
  const sharedEvidenceIds = Array.from(
    new Set(
      eventB.supportingItemRefs.filter((r) => refsA.has(r.itemId)).map((r) => r.itemId),
    ),
  );

  const charsA = new Set(eventA.involvedCharacterIds);
  const sharedCharacterIds = Array.from(
    new Set(eventB.involvedCharacterIds.filter((id) => charsA.has(id))),
  );

  if (
    !eventA.isTimeRevealed ||
    !eventB.isTimeRevealed ||
    eventA.startMinute === null ||
    eventA.endMinute === null ||
    eventB.startMinute === null ||
    eventB.endMinute === null
  ) {
    return {
      eventA,
      eventB,
      relation: 'pending_order',
      minuteDelta: null,
      hasEstimatedOrApproximate: true,
      hasTestimonyVsObjective,
      sharedEvidenceIds,
      sharedCharacterIds,
    };
  }

  let relation: TimelineComparisonResult['relation'];
  let minuteDelta: number | null;

  if (
    eventA.startMinute === eventB.startMinute &&
    eventA.endMinute === eventB.endMinute
  ) {
    relation = 'simultaneous';
    minuteDelta = 0;
  } else if (eventA.endMinute < eventB.startMinute) {
    relation = 'a_before_b';
    minuteDelta = eventB.startMinute - eventA.endMinute;
  } else if (eventB.endMinute < eventA.startMinute) {
    relation = 'b_before_a';
    minuteDelta = eventA.startMinute - eventB.endMinute;
  } else {
    relation = 'overlapping';
    minuteDelta = Math.abs(eventB.startMinute - eventA.startMinute);
  }

  return {
    eventA,
    eventB,
    relation,
    minuteDelta,
    hasEstimatedOrApproximate,
    hasTestimonyVsObjective,
    sharedEvidenceIds,
    sharedCharacterIds,
  };
}
