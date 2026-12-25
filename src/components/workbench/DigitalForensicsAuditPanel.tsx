import { useMemo, useState } from 'react';
import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';
import type { PinnedEvidenceItem } from '@/modules/workbench';

interface DigitalForensicsAuditPanelProps {
  readonly activeItemId: 'E10-A' | 'E10-B';
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly hasT09Resolved?: boolean;
  readonly onTogglePinItem: (itemId: 'E10-A' | 'E10-B', versionId: 'v1') => void;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
}

type AuditTierFilter = 'all' | 'management' | 'device';
type AuditEventFilter = 'all' | 'R-8841' | 'AUTO-ENV' | 'MGMT-CHK';
type AuditTimeFilter = 'all' | '20:49' | '20:50' | '20:51' | '20:52';
type AuditViewMode = 'unified' | 'side_by_side';

interface DualAuditRecord {
  readonly id: string;
  readonly time: Exclude<AuditTimeFilter, 'all'>;
  readonly tier: 'management' | 'device';
  readonly sourceItemId: 'E10-A' | 'E10-B';
  readonly sourceLabel: LocalizedText;
  readonly eventCode: Exclude<AuditEventFilter, 'all'>;
  readonly eventLabel: LocalizedText;
  readonly statusLabel: LocalizedText;
  readonly delayedStatus: 'none' | 'na';
  readonly detailNote: LocalizedText;
  readonly isDiscrepancyRow?: boolean;
  readonly isAlarmRow?: boolean;
}

const DUAL_AUDIT_RECORDS: readonly DualAuditRecord[] = [
  {
    id: 'AUD-2049-DEV',
    time: '20:49',
    tier: 'device',
    sourceItemId: 'E10-B',
    sourceLabel: { 'zh-CN': '本地设备端 (E10-B)', 'en-US': 'Local Device (E10-B)' },
    eventCode: 'AUTO-ENV',
    eventLabel: {
      'zh-CN': '自动环境任务',
      'en-US': 'Automated Env Task',
    },
    statusLabel: {
      'zh-CN': '已启动／独占控制',
      'en-US': 'Started / Exclusive Control',
    },
    delayedStatus: 'na',
    detailNote: {
      'zh-CN': '在 20:51 管理端请求之前已取得设备独占控制状态。',
      'en-US': 'Acquired exclusive device control before the 20:51 management request.',
    },
  },
  {
    id: 'AUD-2050-MGMT',
    time: '20:50',
    tier: 'management',
    sourceItemId: 'E10-A',
    sourceLabel: { 'zh-CN': '管理端 (E10-A)', 'en-US': 'Management (E10-A)' },
    eventCode: 'MGMT-CHK',
    eventLabel: {
      'zh-CN': '查看办公区占用信息',
      'en-US': 'Check office occupancy',
    },
    statusLabel: {
      'zh-CN': '已记录',
      'en-US': 'Logged',
    },
    delayedStatus: 'na',
    detailNote: {
      'zh-CN': '管理端账号查询 CTO 办公室当前占用状态。',
      'en-US': 'Management account queried current CTO office occupancy status.',
    },
  },
  {
    id: 'AUD-2051-MGMT',
    time: '20:51',
    tier: 'management',
    sourceItemId: 'E10-A',
    sourceLabel: { 'zh-CN': '管理端 (E10-A)', 'en-US': 'Management (E10-A)' },
    eventCode: 'R-8841',
    eventLabel: {
      'zh-CN': '事件 R-8841（危险操作请求）',
      'en-US': 'Event R-8841 (Hazardous Request)',
    },
    statusLabel: {
      'zh-CN': '已受理',
      'en-US': 'Accepted',
    },
    delayedStatus: 'na',
    isDiscrepancyRow: true,
    detailNote: {
      'zh-CN': '仅代表管理界面接收并登记该请求，不代表设备端实际执行。',
      'en-US': 'Reflects console intake only—does not prove device-tier execution.',
    },
  },
  {
    id: 'AUD-2051-DEV',
    time: '20:51',
    tier: 'device',
    sourceItemId: 'E10-B',
    sourceLabel: { 'zh-CN': '本地设备端 (E10-B)', 'en-US': 'Local Device (E10-B)' },
    eventCode: 'R-8841',
    eventLabel: {
      'zh-CN': '事件 R-8841（危险操作请求）',
      'en-US': 'Event R-8841 (Hazardous Request)',
    },
    statusLabel: {
      'zh-CN': '未执行／已终止',
      'en-US': 'Not Executed / Terminated',
    },
    delayedStatus: 'none',
    isDiscrepancyRow: true,
    detailNote: {
      'zh-CN': '因自动环境任务持有独占控制而被终止；后续日志中无延迟执行记录。',
      'en-US':
        'Terminated due to exclusive lock held by the automated task; zero delayed execution logged.',
    },
  },
  {
    id: 'AUD-2052-DEV',
    time: '20:52',
    tier: 'device',
    sourceItemId: 'E10-B',
    sourceLabel: { 'zh-CN': '本地设备端 (E10-B)', 'en-US': 'Local Device (E10-B)' },
    eventCode: 'AUTO-ENV',
    eventLabel: {
      'zh-CN': '自动环境任务',
      'en-US': 'Automated Env Task',
    },
    statusLabel: {
      'zh-CN': '发生事故告警',
      'en-US': 'Accident Alarm Raised',
    },
    delayedStatus: 'na',
    isAlarmRow: true,
    detailNote: {
      'zh-CN': '实际运行并触发告警的任务为 20:49 启动的自动环境任务。',
      'en-US': 'Alarm raised by the 20:49 automated environmental task still running.',
    },
  },
];

const TIME_OPTIONS: readonly AuditTimeFilter[] = [
  'all',
  '20:49',
  '20:50',
  '20:51',
  '20:52',
];

export function DigitalForensicsAuditPanel({
  activeItemId,
  unlockedItemIds,
  pinnedItems,
  hasT09Resolved = false,
  onTogglePinItem,
  onOpenEvidence,
}: DigitalForensicsAuditPanelProps) {
  const { messages, pick } = useI18n();
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<AuditTierFilter>('all');
  const [eventFilter, setEventFilter] = useState<AuditEventFilter>('all');
  const [timeFilter, setTimeFilter] = useState<AuditTimeFilter>('all');
  const [viewMode, setViewMode] = useState<AuditViewMode>('side_by_side');

  const canSeeMgmt = unlockedItemIds.includes('E10-A');
  const canSeeDevice = unlockedItemIds.includes('E10-B');
  const canCompareBoth = canSeeMgmt && canSeeDevice;
  const canOpenE05B = unlockedItemIds.includes('E05-B');
  const canOpenE09B = unlockedItemIds.includes('E09-B');

  const isMgmtPinned = pinnedItems.some(
    (entry) => entry.itemId === 'E10-A' && entry.versionId === 'v1',
  );
  const isDevicePinned = pinnedItems.some(
    (entry) => entry.itemId === 'E10-B' && entry.versionId === 'v1',
  );

  const availableRecords = useMemo(
    () =>
      DUAL_AUDIT_RECORDS.filter((record) =>
        record.tier === 'management' ? canSeeMgmt : canSeeDevice,
      ),
    [canSeeDevice, canSeeMgmt],
  );

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return availableRecords.filter((record) => {
      if (tierFilter !== 'all' && record.tier !== tierFilter) return false;
      if (eventFilter !== 'all' && record.eventCode !== eventFilter) return false;
      if (timeFilter !== 'all' && record.time !== timeFilter) return false;
      if (q.length > 0) {
        const haystack = [
          record.time,
          record.eventCode,
          record.sourceItemId,
          record.sourceLabel['zh-CN'],
          record.sourceLabel['en-US'],
          record.eventLabel['zh-CN'],
          record.eventLabel['en-US'],
          record.statusLabel['zh-CN'],
          record.statusLabel['en-US'],
          record.detailNote['zh-CN'],
          record.detailNote['en-US'],
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [availableRecords, eventFilter, searchQuery, tierFilter, timeFilter]);

  const mgmtR8841 = availableRecords.find(
    (r) => r.tier === 'management' && r.eventCode === 'R-8841',
  );
  const deviceR8841 = availableRecords.find(
    (r) => r.tier === 'device' && r.eventCode === 'R-8841',
  );

  const effectiveViewMode: AuditViewMode = canCompareBoth ? viewMode : 'unified';

  return (
    <section
      className="archival-module digital-forensics-panel"
      aria-labelledby="digital-forensics-heading"
      data-testid="digital-forensics-panel"
      data-active-item={activeItemId}
      data-t09={hasT09Resolved ? 'resolved' : 'pending'}
    >
      <div className="archival-module-head">
        <div>
          <h4 id="digital-forensics-heading" className="archival-module-title">
            {messages.forensicsAuditHeading}
          </h4>
          <p className="archival-module-subtitle">{messages.forensicsAuditSubtitle}</p>
        </div>
        <span className="archival-clock-tag">{messages.forensicsAuditClockTag}</span>
      </div>

      {hasT09Resolved ? (
        <div
          className="forensics-verified-banner"
          role="status"
          data-testid="digital-forensics-t09-banner"
        >
          <p className="forensics-verified-title">
            {messages.forensicsAuditVerifiedTitle}
          </p>
          <p className="forensics-verified-body">{messages.forensicsAuditVerifiedBody}</p>
        </div>
      ) : null}

      <div className="df-toolbar">
        {canCompareBoth ? (
          <div className="archival-filter-tabs" role="group">
            <button
              type="button"
              className={`archival-filter-tab${effectiveViewMode === 'side_by_side' ? ' active' : ''}`}
              aria-pressed={effectiveViewMode === 'side_by_side'}
              data-testid="df-view-side-by-side"
              onClick={() => setViewMode('side_by_side')}
            >
              {messages.forensicsAuditViewSideBySide}
            </button>
            <button
              type="button"
              className={`archival-filter-tab${effectiveViewMode === 'unified' ? ' active' : ''}`}
              aria-pressed={effectiveViewMode === 'unified'}
              data-testid="df-view-unified"
              onClick={() => setViewMode('unified')}
            >
              {messages.forensicsAuditViewUnified}
            </button>
          </div>
        ) : null}

        <div className="df-search-wrap">
          <label htmlFor="df-audit-search" className="sr-only">
            {messages.forensicsAuditSearchLabel}
          </label>
          <input
            id="df-audit-search"
            type="search"
            className="df-search-input"
            value={searchQuery}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              if (event.target.value.trim().length > 0 && viewMode !== 'unified') {
                setViewMode('unified');
              }
            }}
            placeholder={messages.forensicsAuditSearchPlaceholder}
            data-testid="df-search-input"
          />
        </div>
      </div>

      {effectiveViewMode === 'side_by_side' &&
      canCompareBoth &&
      mgmtR8841 &&
      deviceR8841 ? (
        <div className="df-side-by-side-block" data-testid="df-side-by-side-view">
          <div className="df-sbs-head">
            <h5 className="reader-sub-heading">
              {messages.forensicsAuditSideBySideHeading}
            </h5>
            <p className="df-sbs-hint">{messages.forensicsAuditSideBySideHint}</p>
          </div>

          <div className="df-sbs-grid">
            <div className="df-sbs-col is-mgmt" data-testid="df-sbs-mgmt">
              <p className="df-sbs-col-title">
                {messages.forensicsAuditMgmtColumnHeading}
              </p>
              <dl className="archival-kv-grid">
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColEventId}</dt>
                  <dd className="df-mono-val">{mgmtR8841.eventCode}</dd>
                </div>
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColTime}</dt>
                  <dd className="df-mono-val">{mgmtR8841.time}</dd>
                </div>
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColSource}</dt>
                  <dd>{pick(mgmtR8841.sourceLabel)}</dd>
                </div>
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColStatus}</dt>
                  <dd className="df-status-accepted">{pick(mgmtR8841.statusLabel)}</dd>
                </div>
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColDelayed}</dt>
                  <dd>{messages.forensicsAuditDelayedNA}</dd>
                </div>
              </dl>
              <p className="df-col-note">{pick(mgmtR8841.detailNote)}</p>
              <button
                type="button"
                className={isMgmtPinned ? 'btn-outline is-quiet' : 'btn-outline'}
                onClick={() => onTogglePinItem('E10-A', 'v1')}
                data-testid="df-pin-e10a-btn"
              >
                {isMgmtPinned
                  ? messages.forensicsAuditPinMgmtDone
                  : messages.forensicsAuditPinMgmtAction}
              </button>
            </div>

            <div className="df-sbs-col is-device" data-testid="df-sbs-device">
              <p className="df-sbs-col-title">
                {messages.forensicsAuditDeviceColumnHeading}
              </p>
              <dl className="archival-kv-grid">
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColEventId}</dt>
                  <dd className="df-mono-val">{deviceR8841.eventCode}</dd>
                </div>
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColTime}</dt>
                  <dd className="df-mono-val">{deviceR8841.time}</dd>
                </div>
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColSource}</dt>
                  <dd>{pick(deviceR8841.sourceLabel)}</dd>
                </div>
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColStatus}</dt>
                  <dd className="df-status-terminated">
                    {pick(deviceR8841.statusLabel)}
                  </dd>
                </div>
                <div className="archival-kv-row">
                  <dt>{messages.forensicsAuditColDelayed}</dt>
                  <dd className="df-status-terminated">
                    {messages.forensicsAuditDelayedNone}
                  </dd>
                </div>
              </dl>
              <p className="df-col-note">{pick(deviceR8841.detailNote)}</p>
              <button
                type="button"
                className={isDevicePinned ? 'btn-outline is-quiet' : 'btn-outline'}
                onClick={() => onTogglePinItem('E10-B', 'v1')}
                data-testid="df-pin-e10b-btn"
              >
                {isDevicePinned
                  ? messages.forensicsAuditPinDeviceDone
                  : messages.forensicsAuditPinDeviceAction}
              </button>
            </div>
          </div>

          <div className="df-verify-matrix" data-testid="df-verify-matrix">
            <h5 className="reader-sub-heading">{messages.forensicsAuditVerifyHeading}</h5>
            <dl className="archival-kv-grid">
              <div className="archival-kv-row">
                <dt>{messages.forensicsAuditVerifyMgmtStatusLabel}</dt>
                <dd>{pick(mgmtR8841.statusLabel)}</dd>
              </div>
              <div className="archival-kv-row">
                <dt>{messages.forensicsAuditVerifyDeviceStatusLabel}</dt>
                <dd className="df-status-terminated">{pick(deviceR8841.statusLabel)}</dd>
              </div>
              <div className="archival-kv-row">
                <dt>{messages.forensicsAuditVerifyDelayedLabel}</dt>
                <dd>{messages.forensicsAuditDelayedNone}</dd>
              </div>
              <div className="archival-kv-row">
                <dt>{messages.forensicsAuditVerifySourceLabel}</dt>
                <dd>E10-A / E10-B</dd>
              </div>
              <div className="archival-kv-row">
                <dt>{messages.forensicsAuditVerifyClockLabel}</dt>
                <dd>{messages.forensicsAuditClockTag}</dd>
              </div>
            </dl>
            {!hasT09Resolved ? (
              <p className="df-verify-prompt">{messages.forensicsAuditVerifyPrompt}</p>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="df-filters-grid">
        <div
          className="archival-filter-tabs"
          role="group"
          aria-label={messages.forensicsAuditTierFilterLabel}
        >
          <button
            type="button"
            className={`archival-filter-tab${tierFilter === 'all' ? ' active' : ''}`}
            aria-pressed={tierFilter === 'all'}
            data-testid="df-tier-all"
            onClick={() => {
              setTierFilter('all');
              setViewMode('unified');
            }}
          >
            {messages.forensicsAuditTierAll}
          </button>
          {canSeeMgmt ? (
            <button
              type="button"
              className={`archival-filter-tab${tierFilter === 'management' ? ' active' : ''}`}
              aria-pressed={tierFilter === 'management'}
              data-testid="df-tier-management"
              onClick={() => {
                setTierFilter('management');
                setViewMode('unified');
              }}
            >
              {messages.forensicsAuditTierMgmt}
            </button>
          ) : null}
          {canSeeDevice ? (
            <button
              type="button"
              className={`archival-filter-tab${tierFilter === 'device' ? ' active' : ''}`}
              aria-pressed={tierFilter === 'device'}
              data-testid="df-tier-device"
              onClick={() => {
                setTierFilter('device');
                setViewMode('unified');
              }}
            >
              {messages.forensicsAuditTierDevice}
            </button>
          ) : null}
        </div>

        <div
          className="archival-filter-tabs"
          role="group"
          aria-label={messages.forensicsAuditEventFilterLabel}
        >
          {(
            [
              ['all', messages.forensicsAuditEventAll],
              ['R-8841', 'R-8841'],
              ['AUTO-ENV', messages.forensicsAuditEventAutoEnv],
              ['MGMT-CHK', messages.forensicsAuditEventOccupancy],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`archival-filter-tab${eventFilter === key ? ' active' : ''}`}
              aria-pressed={eventFilter === key}
              data-testid={`df-event-${key}`}
              onClick={() => {
                setEventFilter(key);
                setViewMode('unified');
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div
          className="archival-filter-tabs"
          role="group"
          aria-label={messages.forensicsAuditTimeFilterLabel}
        >
          {TIME_OPTIONS.map((t) => (
            <button
              key={t}
              type="button"
              className={`archival-filter-tab${timeFilter === t ? ' active' : ''}`}
              aria-pressed={timeFilter === t}
              data-testid={`df-time-${t}`}
              onClick={() => {
                setTimeFilter(t);
                setViewMode('unified');
              }}
            >
              {t === 'all' ? messages.forensicsAuditTimeAll : t}
            </button>
          ))}
        </div>
      </div>

      <div className="audit-table-scroll" data-testid="df-unified-table-wrap">
        <table className="audit-table df-unified-table" data-testid="df-unified-table">
          <thead>
            <tr>
              <th scope="col">{messages.forensicsAuditColTime}</th>
              <th scope="col">{messages.forensicsAuditColSource}</th>
              <th scope="col">{messages.forensicsAuditColEventId}</th>
              <th scope="col">{messages.forensicsAuditColEvent}</th>
              <th scope="col">{messages.forensicsAuditColStatus}</th>
              <th scope="col">{messages.forensicsAuditColDelayed}</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={6} className="df-empty-cell">
                  {messages.forensicsAuditEmpty}
                </td>
              </tr>
            ) : (
              filteredRecords.map((row) => (
                <tr
                  key={row.id}
                  data-testid={`df-row-${row.id}`}
                  className={
                    row.isDiscrepancyRow
                      ? 'is-discrepancy'
                      : row.isAlarmRow
                        ? 'is-alarm'
                        : undefined
                  }
                >
                  <td className="audit-cell-time">{row.time}</td>
                  <td>{pick(row.sourceLabel)}</td>
                  <td className="df-mono-val">{row.eventCode}</td>
                  <td>{pick(row.eventLabel)}</td>
                  <td
                    className={
                      row.tier === 'device' && row.isDiscrepancyRow
                        ? 'df-status-terminated'
                        : row.tier === 'device'
                          ? 'audit-cell-device'
                          : ''
                    }
                  >
                    {pick(row.statusLabel)}
                  </td>
                  <td>
                    {row.delayedStatus === 'none'
                      ? messages.forensicsAuditDelayedNone
                      : messages.forensicsAuditDelayedNA}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <p className="archival-boundary-note">{messages.forensicsAuditFictionNote}</p>

      <div className="chapter-inline-nav">
        {canSeeMgmt ? (
          <button
            type="button"
            className={isMgmtPinned ? 'btn-outline is-quiet' : 'btn-outline'}
            onClick={() => onTogglePinItem('E10-A', 'v1')}
            data-testid="df-footer-pin-e10a"
          >
            {isMgmtPinned
              ? messages.forensicsAuditPinMgmtDone
              : messages.forensicsAuditPinMgmtAction}
          </button>
        ) : null}
        {canSeeDevice ? (
          <button
            type="button"
            className={isDevicePinned ? 'btn-outline is-quiet' : 'btn-outline'}
            onClick={() => onTogglePinItem('E10-B', 'v1')}
            data-testid="df-footer-pin-e10b"
          >
            {isDevicePinned
              ? messages.forensicsAuditPinDeviceDone
              : messages.forensicsAuditPinDeviceAction}
          </button>
        ) : null}
        {canOpenE05B ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E05-B', 'v1')}
            data-testid="df-open-e05b-btn"
          >
            {messages.forensicsAuditOpenAutoTaskAction} →
          </button>
        ) : null}
        {canOpenE09B ? (
          <button
            type="button"
            className="btn-text"
            onClick={() => onOpenEvidence('E09-B', 'v1')}
            data-testid="df-open-e09b-btn"
          >
            {messages.forensicsAuditOpenForensicsAction} →
          </button>
        ) : null}
      </div>
    </section>
  );
}
