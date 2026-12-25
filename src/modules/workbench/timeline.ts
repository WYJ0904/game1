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

/**
 * Distinct verification classification separating obtained testimonies from
 * objectively verified facts, pending hypotheses, and established conclusions.
 */
export type TimelineVerificationState =
  | 'unverified'
  | 'hypothesis'
  | 'testimony_received'
  | 'fact_verified'
  | 'conclusion_verified';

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
  readonly verificationState: TimelineVerificationState;
  readonly currentInterpretation: LocalizedText;
  readonly interpretationHistory: readonly TimelineInterpretationEntry[];
  readonly hasUpdatedInterpretation: boolean;
  readonly sourceLabel: LocalizedText;
  readonly supportingItemRefs: readonly TimelineSupportingEvidenceRef[];
  readonly sourceCategories: readonly EvidenceItemCategory[];
  readonly involvedCharacterIds: readonly CharacterId[];
  /**
   * Strictly true ONLY when an event's updated true interpretation is backed by
   * objective facts or established conclusions — NEVER true for witness_testimony
   * or uncorroborated investigation_hypothesis.
   */
  readonly isTrueEventVerified: boolean;
  /**
   * Specifically tracks whether independent death-timing review (T11) corroborated
   * that Alex died prior to Robin's arrival (~21:10).
   */
  readonly isDeathPrecedenceVerified: boolean;
  readonly timeRangeBucket: Exclude<TimelineTimeRangeFilter, 'all'>;
}

export interface TimelineTimeRangeOption {
  readonly bucket: Exclude<TimelineTimeRangeFilter, 'all'>;
  readonly label: LocalizedText;
  readonly minMinute: number | null;
  readonly maxMinute: number | null;
  readonly eventCount: number;
}

export interface TimelineAxisTick {
  readonly minute: number;
  readonly label: string;
  readonly positionPct: number;
}

export interface TimelineAxisBounds {
  readonly minMinute: number;
  readonly maxMinute: number;
  readonly spanMinutes: number;
  readonly ticks: readonly TimelineAxisTick[];
}

export interface TimelineMetrics {
  readonly visibleCount: number;
  readonly verifiedFactCount: number;
  readonly testimonyCount: number;
  readonly pendingCount: number;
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

export function formatMinutesAsClock(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
  const mm = String(normalized % 60).padStart(2, '0');
  return `${hh}:${mm}`;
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
 * Determines whether unlocked evidence genuinely supports revealing this event's
 * specific timestamp. Prevents inferring exact times (e.g. TL-01 20:40 from E04-B v1
 * or TL-07 20:52–21:00 prior to E02-A v2).
 */
function canRevealEventTime(
  eventId: TimelineEventId,
  versionSet: ReadonlySet<string>,
): boolean {
  switch (eventId) {
    case 'TL-01':
      // E04-B never records 20:40; only E05-A telemetry proves the 20:40 baseline.
      return versionSet.has('E05-A@v1');
    case 'TL-02':
      return versionSet.has('E05-A@v1');
    case 'TL-03':
      return versionSet.has('E05-B@v1') || versionSet.has('E10-B@v1');
    case 'TL-04':
      return versionSet.has('E10-A@v1');
    case 'TL-05':
      return versionSet.has('E10-A@v1') || versionSet.has('E10-B@v1');
    case 'TL-06':
      return (
        versionSet.has('E05-B@v1') ||
        versionSet.has('E09-B@v1') ||
        versionSet.has('E10-B@v1')
      );
    case 'TL-07':
      // Death-timing interval stays pending until supplemental forensic review (E02-A v2).
      return versionSet.has('E02-A@v2');
    case 'TL-08':
      return versionSet.has('E03-A@v1') || versionSet.has('E03-C@v1');
    case 'TL-09':
      return versionSet.has('E03-C@v1');
    case 'TL-10':
      return versionSet.has('E01-A@v1');
    default:
      return false;
  }
}

/**
 * Single source of truth projecting Case 001's canonical timeline.ts into
 * strictly spoiler-safe, progress-aware player-visible events.
 *
 * Guarantees:
 * - Never leaks locked trueEvent text, hidden timestamps (20:40 before E05-A,
 *   20:52–21:00 before E02-A v2), accident mechanics, unverified partner identity/conduct,
 *   or R-8841 outcome.
 * - Strictly separates obtained witness testimony from objectively verified facts.
 * - Partner's claim that Alex was already dead on arrival stays unverified until T11 resolves.
 * - Pre-confession objective path resolves TL-04 cleanly without requiring T07.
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

    // 3. Mask specific timestamps until unlocked evidence actually proves them
    const isTimeRevealed = canRevealEventTime(event.id, versionSet);
    const isIntervalEvent = event.timeKind === 'interval';

    const displayTime: LocalizedText = isTimeRevealed
      ? formatDisplayTime(event)
      : isIntervalEvent
        ? {
            'zh-CN': '待复核区间',
            'en-US': 'Pending Review Window',
          }
        : {
            'zh-CN': '待核实时间',
            'en-US': 'Time Pending Verification',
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
    let isDeathPrecedenceVerified = false;
    let currentEpistemicStatus: EpistemicStatus = initialStatus;
    let verificationState: TimelineVerificationState =
      initialStatus === 'investigation_hypothesis' ? 'hypothesis' : 'unverified';

    if (event.id === 'TL-07') {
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
        verificationState = 'unverified';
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
        verificationState = 'conclusion_verified';
        isTrueEventVerified = true;
      }
    } else if (event.id === 'TL-09') {
      if (resolvedSet.has('T02')) {
        history.push({
          id: 'TL-09-t02',
          label: {
            'zh-CN': '补充证词 · 承认到访（待客观互证）',
            'en-US': 'Supplemental Testimony · Visit Acknowledged',
          },
          epistemicStatus: 'witness_testimony',
          text: {
            'zh-CN':
              'Robin 承认曾于 21:12—21:17 停留于办公楼层，但对现场经过的说明仍属于人物证词，待进一步客观核验。',
            'en-US':
              'Robin acknowledged spending 21:12–21:17 on the office floor; the account of what happened inside remains witness testimony awaiting objective verification.',
          },
          basisLabels: ['E03-C v1', 'E04-B v2'].filter((label) => {
            const [id, ver] = label.split(' ');
            return id && ver && versionSet.has(`${id}@${ver}`);
          }),
        });
        currentEpistemicStatus = 'witness_testimony';
        verificationState = 'testimony_received';
      }
      if (baseTrueUnlocked) {
        const hasT11 = resolvedSet.has('T11');
        history.push({
          id: 'TL-09-t05',
          label: {
            'zh-CN': '最终补充供述 · 人物证词（不等同已证实客观事实）',
            'en-US': 'Final Statement · Witness Testimony (Not Objective Proof)',
          },
          epistemicStatus: 'witness_testimony',
          text: hasT11
            ? {
                'zh-CN':
                  'Robin 供述其发现 Alex 时对方已死亡，并出于恐惧与隐私压力改变死者外观后离开。其中“改变外观与动机”仍属人物证词。',
                'en-US':
                  'Robin testified finding Alex already deceased, altering the body’s appearance out of fear and privacy pressure, and departing. The motive and alteration details remain witness testimony.',
              }
            : {
                'zh-CN':
                  'Robin 供述称到场时 Alex 已经死亡，随后出于恐惧与隐私压力改变死者外观并离开。注意：在完成独立死亡时间核验前，不能仅凭该证词确认“到场时死者已经死亡”。',
                'en-US':
                  'Robin testified that Alex was already deceased upon arrival, then altered the body’s appearance out of fear and privacy pressure before leaving. Note: until independent death-timing verification is complete, this testimony alone cannot prove death preceded arrival.',
              },
          basisLabels: supportingItemRefs.map((r) => `${r.code} ${r.versionId}`),
        });
        currentEpistemicStatus = 'witness_testimony';
        verificationState = 'testimony_received';
        // Witness testimony MUST NEVER count as objectively verified fact!
        isTrueEventVerified = false;

        if (hasT11) {
          history.push({
            id: 'TL-09-t11',
            label: {
              'zh-CN': '独立时间互证 · 死亡早于到访',
              'en-US': 'Independent Timing Check · Death Preceded Arrival',
            },
            epistemicStatus: 'objective_fact',
            text: {
              'zh-CN':
                '独立死亡时间核验（E02-A v2 与 E03-C v1 互证）确认 Alex 死亡区间早于约 21:10 的到访；但 Robin 关于现场经过与动机的自述仍作为证词保留。',
              'en-US':
                'Independent death-timing verification (E02-A v2 vs. E03-C v1) corroborates that Alex died before the ~21:10 arrival; Robin’s account of scene actions and motive remains categorized as testimony.',
            },
            basisLabels: ['E02-A v2', 'E03-C v1'].filter((label) => {
              const [id, ver] = label.split(' ');
              return id && ver && versionSet.has(`${id}@${ver}`);
            }),
          });
          isDeathPrecedenceVerified = true;
          // Overall event still contains uncorroborated witness testimony regarding scene conduct.
          currentEpistemicStatus = 'witness_testimony';
          verificationState = 'testimony_received';
          isTrueEventVerified = false;
        }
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
      verificationState = resolvedSet.has('T04') ? 'fact_verified' : 'hypothesis';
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
      const isTestimony = updatedStatus === 'witness_testimony';
      history.push({
        id: `${event.id}-verified`,
        label: isTestimony
          ? {
              'zh-CN': '已取得证词 · 待独立客观互证',
              'en-US': 'Testimony Received · Pending Independent Proof',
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
      // Fix C: witness testimony MUST NOT be counted as objectively verified facts!
      if (isTestimony) {
        verificationState = 'testimony_received';
        isTrueEventVerified = false;
      } else if (updatedStatus === 'final_conclusion') {
        verificationState = 'conclusion_verified';
        isTrueEventVerified = true;
      } else {
        verificationState = 'fact_verified';
        isTrueEventVerified = true;
      }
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
      verificationState,
      currentInterpretation: latestEntry.text,
      interpretationHistory: history,
      hasUpdatedInterpretation: history.length > 1,
      sourceLabel: getDynamicSourceLabel(supportingItemRefs),
      supportingItemRefs,
      sourceCategories,
      involvedCharacterIds,
      isTrueEventVerified,
      isDeathPrecedenceVerified,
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
 * Returns dynamic time-range filter options whose labels derive STRICTLY from
 * the min/max minutes of currently visible, time-revealed events.
 * Never displays hardcoded future timestamps (e.g. 20:40, 20:52) before evidence unlocks.
 */
export function getTimelineTimeRangeOptions(
  events: readonly VisibleTimelineEvent[],
): readonly TimelineTimeRangeOption[] {
  const order: readonly Exclude<TimelineTimeRangeFilter, 'all'>[] = [
    'pre_incident',
    'core_window',
    'post_incident',
    'pending_review',
  ];

  const options: TimelineTimeRangeOption[] = [];

  for (const bucket of order) {
    const bucketEvents = events.filter((event) => event.timeRangeBucket === bucket);
    if (bucketEvents.length === 0) continue;

    if (bucket === 'pending_review') {
      options.push({
        bucket,
        minMinute: null,
        maxMinute: null,
        eventCount: bucketEvents.length,
        label: {
          'zh-CN': '时间待核实 / 待复核',
          'en-US': 'Time Pending Verification',
        },
      });
      continue;
    }

    const revealedStarts = bucketEvents
      .map((e) => e.startMinute)
      .filter((m): m is number => m !== null);
    const revealedEnds = bucketEvents
      .map((e) => e.endMinute)
      .filter((m): m is number => m !== null);
    const minMinute = Math.min(...revealedStarts);
    const maxMinute = Math.max(...revealedEnds);
    const rangeText =
      minMinute === maxMinute
        ? formatMinutesAsClock(minMinute)
        : `${formatMinutesAsClock(minMinute)}—${formatMinutesAsClock(maxMinute)}`;
    const rangeTextEn =
      minMinute === maxMinute
        ? formatMinutesAsClock(minMinute)
        : `${formatMinutesAsClock(minMinute)}–${formatMinutesAsClock(maxMinute)}`;

    const label: LocalizedText =
      bucket === 'pre_incident'
        ? {
            'zh-CN': `事故前（${rangeText}）`,
            'en-US': `Pre-Incident (${rangeTextEn})`,
          }
        : bucket === 'core_window'
          ? {
              'zh-CN': `核心时段（${rangeText}）`,
              'en-US': `Core Window (${rangeTextEn})`,
            }
          : {
              'zh-CN': `案发后（${rangeText}）`,
              'en-US': `Post-Incident (${rangeTextEn})`,
            };

    options.push({
      bucket,
      minMinute,
      maxMinute,
      eventCount: bucketEvents.length,
      label,
    });
  }

  return options;
}

/**
 * Returns available time-range bucket keys strictly based on visible events.
 */
export function getTimelineFilterTimeRanges(
  events: readonly VisibleTimelineEvent[],
): readonly Exclude<TimelineTimeRangeFilter, 'all'>[] {
  return getTimelineTimeRangeOptions(events).map((opt) => opt.bucket);
}

/**
 * Computes proportional axis bounds and tick marks strictly from currently visible
 * events that have revealed timestamps. Returns null if no event has a revealed time.
 */
export function getTimelineAxisBounds(
  events: readonly VisibleTimelineEvent[],
): TimelineAxisBounds | null {
  const revealed = events.filter(
    (e) => e.isTimeRevealed && e.startMinute !== null && e.endMinute !== null,
  );
  if (revealed.length === 0) return null;

  const minMinute = Math.min(...revealed.map((e) => e.startMinute!));
  const maxMinute = Math.max(...revealed.map((e) => e.endMinute!));
  const spanMinutes = Math.max(1, maxMinute - minMinute);

  const uniqueMinutes = Array.from(
    new Set(revealed.map((e) => e.startMinute!).sort((a, b) => a - b)),
  );
  const ticks: TimelineAxisTick[] = uniqueMinutes.map((minute) => ({
    minute,
    label: formatMinutesAsClock(minute),
    positionPct: ((minute - minMinute) / spanMinutes) * 100,
  }));

  return { minMinute, maxMinute, spanMinutes, ticks };
}

/**
 * Computes honest, epistemically separated timeline counts.
 * Never mixes witness testimonies into objectively verified facts.
 */
export function getTimelineMetrics(
  events: readonly VisibleTimelineEvent[],
): TimelineMetrics {
  const visibleCount = events.length;
  const verifiedFactCount = events.filter((e) => e.isTrueEventVerified).length;
  const testimonyCount = events.filter(
    (e) => e.epistemicStatus === 'witness_testimony',
  ).length;
  const pendingCount = visibleCount - verifiedFactCount - testimonyCount;
  return {
    visibleCount,
    verifiedFactCount,
    testimonyCount,
    pendingCount,
  };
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
