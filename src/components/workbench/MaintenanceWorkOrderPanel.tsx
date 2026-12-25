import { useState } from 'react';
import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';
import type { PinnedEvidenceItem } from '@/modules/workbench';

interface MaintenanceWorkOrderPanelProps {
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly onTogglePinE09A: () => void;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
  readonly onOpenDanielProfile: () => void;
}

type WorkOrderFilter = 'all' | 'risk' | 'receipt';

interface WorkOrderEntry {
  readonly id: string;
  readonly code: string;
  readonly dayOffsetLabel: LocalizedText;
  readonly kind: 'baseline' | 'risk' | 'receipt';
  readonly isHighRisk: boolean;
  readonly severityLabel: LocalizedText;
  readonly ownerStatus: LocalizedText;
  readonly receiptStatus: LocalizedText;
  readonly summary: LocalizedText;
}

const WORK_ORDER_ENTRIES: readonly WorkOrderEntry[] = [
  {
    id: 'WO-01',
    code: 'MNT-2045-0412',
    dayOffsetLabel: {
      'zh-CN': '案发前 6 周',
      'en-US': '6 weeks prior',
    },
    kind: 'baseline',
    isHighRisk: false,
    severityLabel: {
      'zh-CN': '一般观察 · 建议复检',
      'en-US': 'Routine Watch · Recheck',
    },
    ownerStatus: {
      'zh-CN': '设施运维部 / 已转入重点巡检',
      'en-US': 'Facilities Ops / Escalated',
    },
    receiptStatus: {
      'zh-CN': '设施内部归档（未抄送管理层）',
      'en-US': 'Internal facilities log (not copied to exec)',
    },
    summary: {
      'zh-CN':
        '季度常规巡检记录 CTO 办公室智能玻璃组件存在间歇性响应波动与边缘承压老化迹象，建议安排专项复检。',
      'en-US':
        'Quarterly inspection notes intermittent response drift and edge-stress fatigue on the CTO office smart-glass assembly; scheduled for targeted review.',
    },
  },
  {
    id: 'WO-02',
    code: 'MNT-2045-0503',
    dayOffsetLabel: {
      'zh-CN': '案发前 3 周',
      'en-US': '3 weeks prior',
    },
    kind: 'risk',
    isHighRisk: true,
    severityLabel: {
      'zh-CN': '高风险 · 待更换',
      'en-US': 'High Risk · Pending Replacement',
    },
    ownerStatus: {
      'zh-CN': '设施安全组 / 排期未执行',
      'en-US': 'Facility Safety / Replacement Unexecuted',
    },
    receiptStatus: {
      'zh-CN': '已触发风险升级抄送CEO',
      'en-US': 'Escalated & copied to CEO',
    },
    summary: {
      'zh-CN':
        '专项检测认定该虚构智能玻璃组件存在自身电气异常与面板承压脆弱隐患，明确标注“高风险／待更换”，建议尽快排期停用更换。（不含任何现实硬件型号或危险参数。）',
      'en-US':
        'Targeted audit flags internal electrical anomaly and panel-integrity vulnerability on the fictional smart-glass assembly, marked “High Risk / Pending Replacement”. (Contains zero real hardware specs or hazard parameters.)',
    },
  },
  {
    id: 'WO-03',
    code: 'MNT-2045-0508',
    dayOffsetLabel: {
      'zh-CN': '案发前 2 周',
      'en-US': '2 weeks prior',
    },
    kind: 'receipt',
    isHighRisk: true,
    severityLabel: {
      'zh-CN': '风险知情确认',
      'en-US': 'Risk Acknowledgment',
    },
    ownerStatus: {
      'zh-CN': '管理层确认栏 / 待季度排期',
      'en-US': 'Executive Receipt / Held for Quarter',
    },
    receiptStatus: {
      'zh-CN': 'Daniel Reed 已签收知悉',
      'en-US': 'Acknowledged & signed by Daniel Reed',
    },
    summary: {
      'zh-CN':
        '抄送签收单证实 CEO Daniel Reed 已阅读并签收 MNT-2045-0503 高风险预警报告，但备注“暂缓临时停用，纳入下季度更换预算”，直至案发仍未执行更换。',
      'en-US':
        'Signed receipt confirms CEO Daniel Reed reviewed high-risk notice MNT-2045-0503, noting “defer immediate shutdown; queue for next quarter budget.” Replacement remained unexecuted on incident night.',
    },
  },
];

export function MaintenanceWorkOrderPanel({
  unlockedItemIds,
  pinnedItems,
  onTogglePinE09A,
  onOpenEvidence,
  onOpenDanielProfile,
}: MaintenanceWorkOrderPanelProps) {
  const { messages, pick } = useI18n();
  const [filter, setFilter] = useState<WorkOrderFilter>('all');
  const [selectedId, setSelectedId] = useState<string>('WO-03');

  const filteredEntries = WORK_ORDER_ENTRIES.filter((entry) => {
    if (filter === 'risk') return entry.kind === 'risk';
    if (filter === 'receipt') return entry.kind === 'receipt';
    return true;
  });

  const activeEntry =
    filteredEntries.find((entry) => entry.id === selectedId) ??
    filteredEntries[0] ??
    WORK_ORDER_ENTRIES[0]!;

  const isE09APinned = pinnedItems.some(
    (entry) => entry.itemId === 'E09-A' && entry.versionId === 'v1',
  );
  const canOpenE09B = unlockedItemIds.includes('E09-B');
  const canOpenE08A = unlockedItemIds.includes('E08-A');
  const canOpenE10C = unlockedItemIds.includes('E10-C');

  return (
    <section
      className="archival-module maintenance-panel"
      aria-labelledby="e09a-maintenance-heading"
      data-testid="e09a-maintenance-panel"
    >
      <div className="archival-module-head">
        <div>
          <h4 id="e09a-maintenance-heading" className="archival-module-title">
            {messages.e09MaintenanceHeading}
          </h4>
          <p className="archival-module-subtitle">{messages.e09MaintenanceSubtitle}</p>
        </div>
        <span className="maintenance-risk-stamp">{messages.e09MaintenanceRiskStamp}</span>
      </div>

      <div
        className="archival-filter-tabs"
        role="group"
        aria-label={messages.e09MaintenanceHeading}
      >
        <button
          type="button"
          className={`archival-filter-tab${filter === 'all' ? ' active' : ''}`}
          aria-pressed={filter === 'all'}
          data-testid="e09a-filter-all"
          onClick={() => setFilter('all')}
        >
          {messages.e09MaintenanceFilterAll}
        </button>
        <button
          type="button"
          className={`archival-filter-tab${filter === 'risk' ? ' active' : ''}`}
          aria-pressed={filter === 'risk'}
          data-testid="e09a-filter-risk"
          onClick={() => setFilter('risk')}
        >
          {messages.e09MaintenanceFilterRisk}
        </button>
        <button
          type="button"
          className={`archival-filter-tab${filter === 'receipt' ? ' active' : ''}`}
          aria-pressed={filter === 'receipt'}
          data-testid="e09a-filter-receipt"
          onClick={() => setFilter('receipt')}
        >
          {messages.e09MaintenanceFilterReceipt}
        </button>
      </div>

      <div className="maintenance-order-list" role="list">
        {filteredEntries.map((entry) => {
          const isActive = entry.id === activeEntry.id;
          return (
            <button
              key={entry.id}
              type="button"
              className={`archival-log-row maintenance-order-row${isActive ? ' active' : ''}${entry.isHighRisk ? ' is-high-risk' : ''}`}
              aria-pressed={isActive}
              data-testid={`e09a-order-${entry.id}`}
              onClick={() => setSelectedId(entry.id)}
            >
              <span className="maintenance-order-code">
                {entry.code} · {pick(entry.dayOffsetLabel)}
              </span>
              <span className="maintenance-order-meta">
                <span className="maintenance-order-severity">
                  {pick(entry.severityLabel)}
                </span>
                <span className="maintenance-order-receipt">
                  {pick(entry.receiptStatus)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        className="archival-detail-readout"
        data-testid="e09a-order-detail"
        aria-live="polite"
      >
        <dl className="archival-kv-grid">
          <div className="archival-kv-row">
            <dt>{messages.e09MaintenanceDetailDateLabel}</dt>
            <dd>
              {activeEntry.code} · {pick(activeEntry.dayOffsetLabel)}
            </dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e09MaintenanceDetailSeverityLabel}</dt>
            <dd className={activeEntry.isHighRisk ? 'maintenance-risk-value' : ''}>
              {pick(activeEntry.severityLabel)}
            </dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e09MaintenanceDetailOwnerLabel}</dt>
            <dd>{pick(activeEntry.ownerStatus)}</dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e09MaintenanceDetailReceiptLabel}</dt>
            <dd
              className={activeEntry.kind === 'receipt' ? 'maintenance-risk-value' : ''}
            >
              {pick(activeEntry.receiptStatus)}
            </dd>
          </div>
        </dl>
        <p className="maintenance-detail-notes">
          <span className="maintenance-detail-notes-label">
            {messages.e09MaintenanceDetailNotesLabel}：
          </span>
          {pick(activeEntry.summary)}
        </p>
      </div>

      <p className="archival-boundary-note">{messages.e09MaintenanceSafetyNote}</p>

      <div className="chapter-inline-nav">
        <button
          type="button"
          className={isE09APinned ? 'btn-outline is-quiet' : 'btn-outline'}
          onClick={onTogglePinE09A}
          data-testid="e09a-pin-btn"
        >
          {isE09APinned
            ? messages.e09MaintenancePinnedTag
            : messages.e09MaintenancePinAction}
        </button>
        {canOpenE09B ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E09-B', 'v1')}
            data-testid="e09a-open-e09b-btn"
          >
            {messages.e09MaintenanceOpenForensicsAction} →
          </button>
        ) : null}
        {canOpenE08A ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E08-A', 'v1')}
            data-testid="e09a-open-e08a-btn"
          >
            {messages.e09MaintenanceOpenActiveWillAction} →
          </button>
        ) : null}
        {canOpenE10C ? (
          <button
            type="button"
            className="btn-text"
            onClick={() => onOpenEvidence('E10-C')}
            data-testid="e09a-open-e10c-btn"
          >
            {messages.e09MaintenanceOpenCeoInterviewAction} →
          </button>
        ) : null}
        <button
          type="button"
          className="btn-text"
          onClick={onOpenDanielProfile}
          data-testid="e09a-open-daniel-btn"
        >
          {messages.e09MaintenanceOpenDanielProfileAction} →
        </button>
      </div>
    </section>
  );
}
