import { useState } from 'react';
import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';
import type { PinnedEvidenceItem } from '@/modules/workbench';

interface LawyerContactArchivePanelProps {
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly onTogglePinE07A: () => void;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
}

type ContactFilter = 'all' | 'call' | 'meeting';

interface LawyerContactEntry {
  readonly id: string;
  readonly dayOffsetLabel: LocalizedText;
  readonly timeOfDay: string;
  readonly kind: 'call' | 'meeting';
  readonly overlapsDraftWindow: boolean;
  readonly channelOrVenue: LocalizedText;
  readonly duration: LocalizedText;
  readonly legalLogStatus: LocalizedText;
  readonly milestoneLink: LocalizedText;
  readonly notes: LocalizedText;
}

const LAWYER_CONTACT_ENTRIES: readonly LawyerContactEntry[] = [
  {
    id: 'LC-01',
    dayOffsetLabel: {
      'zh-CN': '案发前 26 天',
      'en-US': 'Day -26',
    },
    timeOfDay: '19:42',
    kind: 'call',
    overlapsDraftWindow: false,
    channelOrVenue: {
      'zh-CN': '私人加密语音通话（Elliot → Daniel）',
      'en-US': 'Private Voice Line (Elliot → Daniel)',
    },
    duration: {
      'zh-CN': '09 分 18 秒',
      'en-US': '09m 18s',
    },
    legalLogStatus: {
      'zh-CN': '未录入 Veyl Systems 常规法务系统',
      'en-US': 'Unlogged in Veyl Systems legal portal',
    },
    milestoneLink: {
      'zh-CN': '同期动态：Alex 初次向私人律师咨询个人权益独立可行性',
      'en-US': 'Parallel event: Alex first consults counsel on independent IP options',
    },
    notes: {
      'zh-CN': '发生在工作时段外；通话清单仅显示起止时间与主叫方，不含语音内容。',
      'en-US':
        'Occurred after office hours; carrier extract records timestamps and caller only, with no audio.',
    },
  },
  {
    id: 'LC-02',
    dayOffsetLabel: {
      'zh-CN': '案发前 22 天',
      'en-US': 'Day -22',
    },
    timeOfDay: '21:05',
    kind: 'call',
    overlapsDraftWindow: false,
    channelOrVenue: {
      'zh-CN': '私人语音通话（Daniel → Elliot）',
      'en-US': 'Private Voice Line (Daniel → Elliot)',
    },
    duration: {
      'zh-CN': '12 分 44 秒',
      'en-US': '12m 44s',
    },
    legalLogStatus: {
      'zh-CN': '未录入 Veyl Systems 常规法务系统',
      'en-US': 'Unlogged in Veyl Systems legal portal',
    },
    milestoneLink: {
      'zh-CN': '同期动态：Alex 整理个人名下核心专利与授权边界清单',
      'en-US': 'Parallel event: Alex compiles inventory of personally held core patents',
    },
    notes: {
      'zh-CN': '晚间回拨；双方未通过公司邮件或法务工单留下任何纪要。',
      'en-US':
        'Late-evening callback; neither party filed corporate email notes or legal tickets.',
    },
  },
  {
    id: 'LC-03',
    dayOffsetLabel: {
      'zh-CN': '案发前 18 天',
      'en-US': 'Day -18',
    },
    timeOfDay: '13:15',
    kind: 'meeting',
    overlapsDraftWindow: true,
    channelOrVenue: {
      'zh-CN': '非工作地点会面 · 西区静廊私密包间（访客出入登记）',
      'en-US': 'Off-Site Meeting · Westside Private Dining Room (Visitor Log)',
    },
    duration: {
      'zh-CN': '约 55 分钟',
      'en-US': '~55 minutes',
    },
    legalLogStatus: {
      'zh-CN': '未录入公司行程与法务访客登记',
      'en-US': 'Omitted from corporate calendar & legal visitor log',
    },
    milestoneLink: {
      'zh-CN': '高度重合：Alex 正式明确下季度离职与独立创业意向',
      'en-US': 'Tight overlap: Alex confirms next-quarter resignation & venture plan',
    },
    notes: {
      'zh-CN':
        '场所前台与车库进出记录证实 Elliot 与 Daniel 先后入场并同桌会面，未携带公司法务助理。',
      'en-US':
        'Venue entry and parking logs confirm Elliot and Daniel met privately without corporate legal staff.',
    },
  },
  {
    id: 'LC-04',
    dayOffsetLabel: {
      'zh-CN': '案发前 14 天',
      'en-US': 'Day -14',
    },
    timeOfDay: '20:16',
    kind: 'call',
    overlapsDraftWindow: true,
    channelOrVenue: {
      'zh-CN': '私人语音通话（Elliot → Daniel）',
      'en-US': 'Private Voice Line (Elliot → Daniel)',
    },
    duration: {
      'zh-CN': '16 分 02 秒',
      'en-US': '16m 02s',
    },
    legalLogStatus: {
      'zh-CN': '未录入 Veyl Systems 常规法务系统',
      'en-US': 'Unlogged in Veyl Systems legal portal',
    },
    milestoneLink: {
      'zh-CN': '关键节点：E08-B 未生效遗嘱修改草案初稿生成当日',
      'en-US': 'Key milestone: Same day the unenacted draft will (E08-B) was created',
    },
    notes: {
      'zh-CN': '通话时长为 6 次通话之最，发生于 Alex 遗嘱修改草案初稿入库后不到 3 小时。',
      'en-US':
        'Longest of all 6 calls, placed less than 3 hours after the initial draft will entered the draft folder.',
    },
  },
  {
    id: 'LC-05',
    dayOffsetLabel: {
      'zh-CN': '案发前 11 天',
      'en-US': 'Day -11',
    },
    timeOfDay: '18:50',
    kind: 'call',
    overlapsDraftWindow: true,
    channelOrVenue: {
      'zh-CN': '私人语音通话（Daniel → Elliot）',
      'en-US': 'Private Voice Line (Daniel → Elliot)',
    },
    duration: {
      'zh-CN': '08 分 37 秒',
      'en-US': '08m 37s',
    },
    legalLogStatus: {
      'zh-CN': '未录入 Veyl Systems 常规法务系统',
      'en-US': 'Unlogged in Veyl Systems legal portal',
    },
    milestoneLink: {
      'zh-CN': '高度重合：新遗嘱草案核心技术权益转出条款修订期',
      'en-US': 'Tight overlap: Revision of draft clauses removing core IP from company',
    },
    notes: {
      'zh-CN': 'Daniel 主动致电；当晚无任何公司法务会议安排。',
      'en-US': 'Initiated by Daniel; no corporate legal meetings scheduled that evening.',
    },
  },
  {
    id: 'LC-06',
    dayOffsetLabel: {
      'zh-CN': '案发前 7 天',
      'en-US': 'Day -7',
    },
    timeOfDay: '20:30',
    kind: 'meeting',
    overlapsDraftWindow: true,
    channelOrVenue: {
      'zh-CN': '非工作地点会面 · 港湾书社地下车库及阅览室（门禁与访客记录）',
      'en-US': 'Off-Site Meeting · Harbor Study Club Lounge (Access & Visitor Log)',
    },
    duration: {
      'zh-CN': '约 40 分钟',
      'en-US': '~40 minutes',
    },
    legalLogStatus: {
      'zh-CN': '未录入公司行程与法务访客登记',
      'en-US': 'Omitted from corporate calendar & legal visitor log',
    },
    milestoneLink: {
      'zh-CN': '关键节点：草案仍处“待签署／未生效”状态，尚未安排公证日期',
      'en-US': 'Key milestone: Draft still marked Unsigned / Not Enacted, notary pending',
    },
    notes: {
      'zh-CN':
        '门禁刷卡记录显示两人均在晚间 20:30 前后进入同一封闭阅览区，21:10 分散离开。',
      'en-US':
        'Badge logs place both men entering the same private lounge around 20:30 and leaving separately at 21:10.',
    },
  },
  {
    id: 'LC-07',
    dayOffsetLabel: {
      'zh-CN': '案发前 4 天',
      'en-US': 'Day -4',
    },
    timeOfDay: '22:11',
    kind: 'call',
    overlapsDraftWindow: true,
    channelOrVenue: {
      'zh-CN': '私人语音通话（Elliot → Daniel）',
      'en-US': 'Private Voice Line (Elliot → Daniel)',
    },
    duration: {
      'zh-CN': '06 分 50 秒',
      'en-US': '06m 50s',
    },
    legalLogStatus: {
      'zh-CN': '未录入 Veyl Systems 常规法务系统',
      'en-US': 'Unlogged in Veyl Systems legal portal',
    },
    milestoneLink: {
      'zh-CN': '高度重合：Alex 拟定独立创业团队初步时间表',
      'en-US': 'Tight overlap: Alex drafts preliminary schedule for independent venture',
    },
    notes: {
      'zh-CN': '深夜短时通话，未附公司工作邮件往来。',
      'en-US': 'Late-night brief call with no accompanying corporate email thread.',
    },
  },
  {
    id: 'LC-08',
    dayOffsetLabel: {
      'zh-CN': '案发前 2 天',
      'en-US': 'Day -2',
    },
    timeOfDay: '19:14',
    kind: 'call',
    overlapsDraftWindow: true,
    channelOrVenue: {
      'zh-CN': '私人语音通话（Daniel → Elliot）',
      'en-US': 'Private Voice Line (Daniel → Elliot)',
    },
    duration: {
      'zh-CN': '04 分 22 秒',
      'en-US': '04m 22s',
    },
    legalLogStatus: {
      'zh-CN': '未录入 Veyl Systems 常规法务系统',
      'en-US': 'Unlogged in Veyl Systems legal portal',
    },
    milestoneLink: {
      'zh-CN': '案发前最后一次联络：新遗嘱草案仍未签署生效',
      'en-US': 'Final pre-incident contact: Draft will still unsigned and unenacted',
    },
    notes: {
      'zh-CN':
        '此后至案发当晚未再检出两人之间新的通话或会面记录；记录本身不涉及任何办公区设备信息。',
      'en-US':
        'No further calls or meetings logged prior to incident night; record contains no office equipment details.',
    },
  },
];

export function LawyerContactArchivePanel({
  unlockedItemIds,
  pinnedItems,
  onTogglePinE07A,
  onOpenEvidence,
}: LawyerContactArchivePanelProps) {
  const { messages, pick } = useI18n();
  const [filter, setFilter] = useState<ContactFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('LC-04');

  const filteredEntries =
    filter === 'all'
      ? LAWYER_CONTACT_ENTRIES
      : LAWYER_CONTACT_ENTRIES.filter((entry) => entry.kind === filter);
  const activeEntry =
    filteredEntries.find((entry) => entry.id === selectedId) ??
    filteredEntries[0] ??
    LAWYER_CONTACT_ENTRIES[0]!;

  const isPinned = pinnedItems.some(
    (pin) => pin.itemId === 'E07-A' && pin.versionId === 'v1',
  );
  const canOpenE07B = unlockedItemIds.includes('E07-B');
  const canOpenE08B = unlockedItemIds.includes('E08-B');

  return (
    <section
      className="archival-module lawyer-contact-panel"
      aria-labelledby="e07-contact-heading"
      data-testid="e07-contact-panel"
    >
      <div className="archival-module-head">
        <div>
          <h4 id="e07-contact-heading" className="archival-module-title">
            {messages.e07ContactHeading}
          </h4>
          <p className="archival-module-subtitle">{messages.e07ContactSubtitle}</p>
        </div>
        <span className="archival-clock-tag">{messages.e07ContactWindowTag}</span>
      </div>

      <div className="telemetry-signal-warning" role="note">
        <p className="telemetry-signal-warning-title">
          {messages.e07ContactOverlapHeading}
        </p>
        <p className="telemetry-signal-warning-body">
          {messages.e07ContactOverlapSummary}
        </p>
      </div>

      <div
        className="archival-filter-tabs"
        role="group"
        aria-label={messages.e07ContactHeading}
      >
        {(
          [
            ['all', messages.e07ContactFilterAll],
            ['call', messages.e07ContactFilterCalls],
            ['meeting', messages.e07ContactFilterMeetings],
          ] as const
        ).map(([filterKey, label]) => (
          <button
            key={filterKey}
            type="button"
            className={`archival-filter-tab${filter === filterKey ? ' active' : ''}`}
            aria-pressed={filter === filterKey}
            data-testid={`e07-filter-${filterKey}`}
            onClick={() => setFilter(filterKey)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="env-event-sequence" role="list">
        {filteredEntries.map((entry) => {
          const active = entry.id === activeEntry.id;
          return (
            <button
              key={entry.id}
              type="button"
              className={`env-event-row contact-log-row${active ? ' active' : ''}${entry.overlapsDraftWindow ? ' is-overlap' : ''}`}
              aria-pressed={active}
              data-testid={`e07-contact-${entry.id}`}
              onClick={() => setSelectedId(entry.id)}
            >
              <span className="env-event-time contact-log-date">
                {pick(entry.dayOffsetLabel)} · {entry.timeOfDay}
              </span>
              <span className="env-event-body">
                <span className="env-event-title">{pick(entry.channelOrVenue)}</span>
                <span className="env-event-meta">{pick(entry.milestoneLink)}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        className={`telemetry-readout-block${activeEntry.overlapsDraftWindow ? ' is-anomaly' : ''}`}
        data-testid="e07-contact-detail"
        aria-live="polite"
      >
        <dl className="archival-kv-grid">
          <div className="archival-kv-row">
            <dt>{messages.e07ContactDetailTimeLabel}</dt>
            <dd>
              {pick(activeEntry.dayOffsetLabel)} · {activeEntry.timeOfDay}
            </dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e07ContactDetailDurationLabel}</dt>
            <dd>{pick(activeEntry.duration)}</dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e07ContactDetailChannelLabel}</dt>
            <dd>{pick(activeEntry.channelOrVenue)}</dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e07ContactDetailLoggingLabel}</dt>
            <dd>{pick(activeEntry.legalLogStatus)}</dd>
          </div>
          <div className="archival-kv-row is-wide">
            <dt>{messages.e07ContactDetailMilestoneLabel}</dt>
            <dd>{pick(activeEntry.milestoneLink)}</dd>
          </div>
          <div className="archival-kv-row is-wide">
            <dt>{messages.e07ContactDetailNotesLabel}</dt>
            <dd>{pick(activeEntry.notes)}</dd>
          </div>
        </dl>
      </div>

      <p className="archival-boundary-note">{messages.e07ContactBoundaryNote}</p>

      <div className="chapter-inline-nav">
        <button
          type="button"
          className={isPinned ? 'btn-outline is-quiet' : 'btn-outline'}
          onClick={onTogglePinE07A}
          data-testid="e07a-pin-btn"
        >
          {isPinned ? messages.e07ContactPinnedTag : messages.e07ContactPinAction}
        </button>
        {canOpenE07B ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E07-B')}
            data-testid="e07a-open-e07b-btn"
          >
            {messages.e07ContactOpenInterviewAction} →
          </button>
        ) : null}
        {canOpenE08B ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E08-B', 'v1')}
            data-testid="e07a-open-e08b-btn"
          >
            {messages.e07ContactOpenDraftAction} →
          </button>
        ) : null}
      </div>
    </section>
  );
}
