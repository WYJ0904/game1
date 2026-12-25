import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { PinnedEvidenceItem } from '@/modules/workbench';

interface AccidentForensicsPanelProps {
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly hasT10Resolved?: boolean;
  readonly pinnedItems?: readonly PinnedEvidenceItem[];
  readonly onTogglePinE09B?: () => void;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
}

export function AccidentForensicsPanel({
  unlockedItemIds,
  hasT10Resolved = false,
  pinnedItems = [],
  onTogglePinE09B,
  onOpenEvidence,
}: AccidentForensicsPanelProps) {
  const { messages } = useI18n();

  const canOpenE09A = unlockedItemIds.includes('E09-A');
  const canOpenE05B = unlockedItemIds.includes('E05-B');
  const canOpenE10A = unlockedItemIds.includes('E10-A');
  const canOpenE10B = unlockedItemIds.includes('E10-B');
  const isE09BPinned = pinnedItems.some(
    (entry) => entry.itemId === 'E09-B' && entry.versionId === 'v1',
  );

  return (
    <section
      className="archival-module forensics-summary-panel"
      aria-labelledby="e09b-forensics-heading"
      data-testid="e09b-forensics-panel"
      data-t10={hasT10Resolved ? 'resolved' : 'pending'}
    >
      <div className="archival-module-head">
        <div>
          <h4 id="e09b-forensics-heading" className="archival-module-title">
            {messages.e09ForensicsHeading}
          </h4>
          <p className="archival-module-subtitle">{messages.e09ForensicsSubtitle}</p>
        </div>
        <span
          className={`forensics-status-stamp${hasT10Resolved ? ' is-verified' : ''}`}
          data-testid="e09b-status-stamp"
        >
          {hasT10Resolved
            ? messages.e09ForensicsStatusVerifiedTag
            : messages.e09ForensicsStatusTag}
        </span>
      </div>

      {hasT10Resolved ? (
        <div
          className="forensics-verified-banner"
          role="status"
          data-testid="e09b-verified-banner"
        >
          <p className="forensics-verified-title">
            {messages.e09ForensicsVerifiedBannerTitle}
          </p>
          <p className="forensics-verified-body">
            {messages.e09ForensicsVerifiedBannerBody}
          </p>
        </div>
      ) : (
        <div
          className="forensics-pending-notice"
          role="note"
          data-testid="e09b-pending-notice"
        >
          <p>{messages.e09ForensicsPendingNotice}</p>
        </div>
      )}

      <dl className="archival-kv-grid">
        <div className="archival-kv-row">
          <dt>{messages.e09ForensicsMechanismLabel}</dt>
          <dd>{messages.e09ForensicsMechanismValue}</dd>
        </div>
        <div className="archival-kv-row">
          <dt>{messages.e09ForensicsTimestampLabel}</dt>
          <dd>{messages.e09ForensicsTimestampValue}</dd>
        </div>
        <div className="archival-kv-row">
          <dt>{messages.e09ForensicsExternalRoleLabel}</dt>
          <dd data-testid="e09b-external-role-value">
            {hasT10Resolved
              ? messages.e09ForensicsExternalRoleVerifiedValue
              : messages.e09ForensicsExternalRoleValue}
          </dd>
        </div>
        <div className="archival-kv-row">
          <dt>{messages.e09ForensicsConsistencyLabel}</dt>
          <dd>{messages.e09ForensicsConsistencyValue}</dd>
        </div>
      </dl>

      <p className="archival-boundary-note">{messages.e09ForensicsSafetyNote}</p>

      <div className="chapter-inline-nav">
        {onTogglePinE09B ? (
          <button
            type="button"
            className={isE09BPinned ? 'btn-outline is-quiet' : 'btn-outline'}
            onClick={onTogglePinE09B}
            data-testid="e09b-pin-btn"
          >
            {isE09BPinned
              ? messages.e09ForensicsPinnedTag
              : messages.e09ForensicsPinAction}
          </button>
        ) : null}
        {canOpenE09A ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E09-A', 'v1')}
            data-testid="e09b-open-e09a-btn"
          >
            {messages.e09ForensicsOpenWorkOrderAction} →
          </button>
        ) : null}
        {canOpenE05B ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E05-B', 'v1')}
            data-testid="e09b-open-e05b-btn"
          >
            {messages.e09ForensicsOpenAutoTaskAction} →
          </button>
        ) : null}
        {canOpenE10B ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E10-B', 'v1')}
            data-testid="e09b-open-e10b-btn"
          >
            {messages.e09ForensicsOpenDeviceAuditAction} →
          </button>
        ) : null}
        {canOpenE10A ? (
          <button
            type="button"
            className="btn-text"
            onClick={() => onOpenEvidence('E10-A', 'v1')}
            data-testid="e09b-open-e10a-btn"
          >
            {messages.e09ForensicsOpenMgmtAuditAction} →
          </button>
        ) : null}
      </div>
    </section>
  );
}
