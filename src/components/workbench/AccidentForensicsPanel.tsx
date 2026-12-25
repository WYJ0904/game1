import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';

interface AccidentForensicsPanelProps {
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
}

export function AccidentForensicsPanel({
  unlockedItemIds,
  onOpenEvidence,
}: AccidentForensicsPanelProps) {
  const { messages } = useI18n();

  const canOpenE09A = unlockedItemIds.includes('E09-A');
  const canOpenE05B = unlockedItemIds.includes('E05-B');
  const canOpenE10A = unlockedItemIds.includes('E10-A');
  const canOpenE10B = unlockedItemIds.includes('E10-B');

  return (
    <section
      className="archival-module forensics-summary-panel"
      aria-labelledby="e09b-forensics-heading"
      data-testid="e09b-forensics-panel"
    >
      <div className="archival-module-head">
        <div>
          <h4 id="e09b-forensics-heading" className="archival-module-title">
            {messages.e09ForensicsHeading}
          </h4>
          <p className="archival-module-subtitle">{messages.e09ForensicsSubtitle}</p>
        </div>
        <span className="forensics-status-stamp">{messages.e09ForensicsStatusTag}</span>
      </div>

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
          <dd>{messages.e09ForensicsExternalRoleValue}</dd>
        </div>
        <div className="archival-kv-row">
          <dt>{messages.e09ForensicsConsistencyLabel}</dt>
          <dd>{messages.e09ForensicsConsistencyValue}</dd>
        </div>
      </dl>

      <p className="archival-boundary-note">{messages.e09ForensicsSafetyNote}</p>

      <div className="chapter-inline-nav">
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
