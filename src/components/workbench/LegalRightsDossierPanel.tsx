import { useState } from 'react';
import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';

interface LegalRightsDossierPanelProps {
  readonly itemId: 'E08-A' | 'E08-B';
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly hasT06Disclosure?: boolean;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
  readonly onOpenDanielProfile: () => void;
}

type ActiveClauseId = 'CL-IP-HOLDING' | 'CL-WILL-SUCCESSION' | 'CL-BUSINESS-DEPENDENCY';

interface LegalClauseEntry {
  readonly id: ActiveClauseId;
  readonly index: string;
  readonly tabLabel: LocalizedText;
  readonly heading: LocalizedText;
  readonly excerpt: LocalizedText;
  readonly operationalEffect: LocalizedText;
}

const ACTIVE_LEGAL_CLAUSES: readonly LegalClauseEntry[] = [
  {
    id: 'CL-IP-HOLDING',
    index: '01',
    tabLabel: {
      'zh-CN': '01 · 核心技术个人持有',
      'en-US': '01 · Personal Core IP Holding',
    },
    heading: {
      'zh-CN': '创始章程附则 · 核心技术权益权属',
      'en-US': 'Founding Charter Annex · Core IP Ownership',
    },
    excerpt: {
      'zh-CN':
        'Veyl Systems 智能环境设备的核心架构与底层技术权益由联合创始人 Alex Morgan 个人直接持有，公司仅在现有合作框架下享有经营使用权。',
      'en-US':
        'Core technical rights underlying Veyl Systems’ smart environmental platform are held personally by co-founder Alex Morgan; the company operates under an active usage framework rather than outright ownership.',
    },
    operationalEffect: {
      'zh-CN':
        '经营后果：CEO Daniel Reed 负责市场、合作与公司运转，但无法脱离 Alex 个人掌握的核心技术独立维系主营业务。',
      'en-US':
        'Business impact: CEO Daniel Reed leads operations and partnerships, yet cannot sustain the core business if Alex withdraws the underlying IP.',
    },
  },
  {
    id: 'CL-WILL-SUCCESSION',
    index: '02',
    tabLabel: {
      'zh-CN': '02 · 现行遗嘱身故归属',
      'en-US': '02 · Active Will Succession',
    },
    heading: {
      'zh-CN': '现行已公证遗嘱 · 核心权益继承条款',
      'en-US': 'Active Notarized Will · Core Rights Devolution',
    },
    excerpt: {
      'zh-CN':
        '经正式签署并公证生效的现行遗嘱明确规定：若 Alex Morgan 在未完成有效遗嘱修改前身故，其名下与 Veyl Systems 业务直接相关的核心技术权益归属 Veyl Systems 公司。',
      'en-US':
        'The executed, notarized active will specifies that if Alex Morgan passes away before enacting a valid amendment, core technical rights tied to Veyl Systems transfer directly to the company.',
    },
    operationalEffect: {
      'zh-CN':
        '关键差额：只要新草案尚未正式生效，本份现行遗嘱就是唯一具约束力的文件——在身故情形下使公司直接承接核心技术权益。',
      'en-US':
        'Critical delta: until any new draft is formally executed, this active will remains the sole binding instrument—transferring core rights to Veyl Systems upon death.',
    },
  },
  {
    id: 'CL-BUSINESS-DEPENDENCY',
    index: '03',
    tabLabel: {
      'zh-CN': '03 · 利益冲突评估',
      'en-US': '03 · Commercial Conflict Assessment',
    },
    heading: {
      'zh-CN': '商业利益冲突界定 · 留任与离职对照',
      'en-US': 'Commercial Conflict Scope · Continuity vs. Exit',
    },
    excerpt: {
      'zh-CN':
        '表面上两位联合创始人并无公开财产纠纷，但在技术控制权层面高度绑定。一旦 CTO 离职独立创业并重写遗嘱，公司长期合作与估值基础将直接动摇。',
      'en-US':
        'Outwardly the two co-founders appeared aligned, yet technically the business leaned on one person. An independent venture plus an amended will directly threatens Veyl Systems’ survival.',
    },
    operationalEffect: {
      'zh-CN':
        '调查限度：本项仅证明商业动机与利益冲突客观存在，绝不等同于证明 CEO 实际造成了 Alex 的死亡。',
      'en-US':
        'Investigative limit: documents commercial conflict and motive only—never constitutes proof that the CEO caused Alex’s death.',
    },
  },
];

export function LegalRightsDossierPanel({
  itemId,
  unlockedItemIds,
  hasT06Disclosure = false,
  onOpenEvidence,
  onOpenDanielProfile,
}: LegalRightsDossierPanelProps) {
  const { messages, pick } = useI18n();
  const [selectedClauseId, setSelectedClauseId] =
    useState<ActiveClauseId>('CL-WILL-SUCCESSION');

  const canOpenE08A = unlockedItemIds.includes('E08-A');
  const canOpenE08B = unlockedItemIds.includes('E08-B');
  const canOpenE07A = unlockedItemIds.includes('E07-A');
  const canOpenE07B = unlockedItemIds.includes('E07-B');

  if (itemId === 'E08-A') {
    const activeClause =
      ACTIVE_LEGAL_CLAUSES.find((c) => c.id === selectedClauseId) ??
      ACTIVE_LEGAL_CLAUSES[1]!;

    return (
      <section
        className="archival-module legal-dossier-panel is-enacted"
        aria-labelledby="e08a-dossier-heading"
        data-testid="e08a-legal-panel"
        data-legal-status="active"
      >
        <div className="archival-module-head">
          <div>
            <h4 id="e08a-dossier-heading" className="archival-module-title">
              {messages.e08ActiveHeading}
            </h4>
            <p className="archival-module-subtitle">{messages.e08ActiveSubtitle}</p>
          </div>
          <span className="legal-status-stamp is-enacted" data-testid="e08a-status-stamp">
            {messages.e08ActiveStatusTag}
          </span>
        </div>

        <div className="legal-authority-banner is-enacted" role="note">
          <p className="legal-authority-title">{messages.e08ActiveBannerTitle}</p>
          <p className="legal-authority-body">{messages.e08ActiveBannerBody}</p>
        </div>

        <div
          className="archival-filter-tabs"
          role="group"
          aria-label={messages.e08ActiveClausesLabel}
        >
          {ACTIVE_LEGAL_CLAUSES.map((clause) => {
            const active = clause.id === activeClause.id;
            return (
              <button
                key={clause.id}
                type="button"
                className={`archival-filter-tab${active ? ' active' : ''}`}
                aria-pressed={active}
                data-testid={`e08a-clause-${clause.id}`}
                onClick={() => setSelectedClauseId(clause.id)}
              >
                {pick(clause.tabLabel)}
              </button>
            );
          })}
        </div>

        <div
          className="legal-clause-readout"
          data-testid="e08a-clause-readout"
          aria-live="polite"
        >
          <p className="legal-clause-heading">
            <span className="research-rule-index">{activeClause.index}</span>
            <span>{pick(activeClause.heading)}</span>
          </p>
          <p className="legal-clause-excerpt">{pick(activeClause.excerpt)}</p>
          <p className="legal-clause-effect">{pick(activeClause.operationalEffect)}</p>
        </div>

        <div className="research-split-section">
          <h5 className="reader-sub-heading">{messages.e08ActiveImpactHeading}</h5>
          <div className="e01-split-grid">
            <div className="e01-split-col is-facts">
              <p className="e01-split-col-head">{messages.e08ActiveImpactActiveLabel}</p>
              <p className="e04-scope-copy">{messages.e08ActiveImpactActiveBody}</p>
            </div>
            <div className="e01-split-col is-hypotheses">
              <p className="e01-split-col-head">{messages.e08ActiveImpactExitLabel}</p>
              <p className="e04-scope-copy">{messages.e08ActiveImpactExitBody}</p>
            </div>
          </div>
        </div>

        <p className="archival-boundary-note">{messages.e08ActiveBoundaryNote}</p>

        <div className="chapter-inline-nav">
          {canOpenE08B ? (
            <button
              type="button"
              className="btn-text is-bright"
              onClick={() => onOpenEvidence('E08-B', 'v1')}
              data-testid="e08a-open-e08b-btn"
            >
              {messages.e08ActiveOpenDraftAction} →
            </button>
          ) : null}
          <button
            type="button"
            className="btn-text"
            onClick={onOpenDanielProfile}
            data-testid="e08a-open-daniel-btn"
          >
            {messages.e08ActiveOpenDanielProfileAction} →
          </button>
        </div>
      </section>
    );
  }

  // E08-B: Unenacted Draft Will & Independent Venture Plan (Visually distinct draft treatment)
  return (
    <section
      className="archival-module legal-dossier-panel is-draft"
      aria-labelledby="e08b-dossier-heading"
      data-testid="e08b-legal-panel"
      data-legal-status="unenacted"
      data-t06={hasT06Disclosure ? 'resolved' : 'pending'}
    >
      <div className="archival-module-head">
        <div>
          <h4 id="e08b-dossier-heading" className="archival-module-title">
            {messages.e08DraftHeading}
          </h4>
          <p className="archival-module-subtitle">{messages.e08DraftSubtitle}</p>
        </div>
        <span className="legal-status-stamp is-draft" data-testid="e08b-status-stamp">
          {messages.e08DraftStatusTag}
        </span>
      </div>

      <div className="legal-authority-banner is-draft" role="note">
        <p className="legal-authority-title">{messages.e08DraftBannerTitle}</p>
        <p className="legal-authority-body">{messages.e08DraftBannerBody}</p>
      </div>

      <div className="legal-execution-ledger" data-testid="e08b-execution-ledger">
        <h5 className="reader-sub-heading">{messages.e08DraftExecutionHeading}</h5>
        <dl className="archival-kv-grid">
          <div className="archival-kv-row">
            <dt>{messages.e08DraftCounselLabel}</dt>
            <dd>Elliot Shaw</dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e08DraftClientSigLabel}</dt>
            <dd className="legal-unsigned-value">{messages.e08DraftClientSigValue}</dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e08DraftNotaryLabel}</dt>
            <dd>{messages.e08DraftNotaryValue}</dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e08DraftLegalForceLabel}</dt>
            <dd className="legal-unsigned-value">{messages.e08DraftLegalForceValue}</dd>
          </div>
        </dl>
      </div>

      <div className="research-split-section">
        <h5 className="reader-sub-heading">{messages.e08DraftWhyMattersHeading}</h5>
        <div className="e01-split-grid">
          <div className="e01-split-col is-facts">
            <p className="e01-split-col-head">{messages.e08DraftWhyIneffectiveLabel}</p>
            <p className="e04-scope-copy">{messages.e08DraftWhyIneffectiveBody}</p>
          </div>
          <div className="e01-split-col is-hypotheses">
            <p className="e01-split-col-head">{messages.e08DraftWhyLeakMattersLabel}</p>
            <p className="e04-scope-copy">{messages.e08DraftWhyLeakMattersBody}</p>
          </div>
        </div>
      </div>

      {hasT06Disclosure ? (
        <div
          className="legal-verified-disclosure"
          role="status"
          data-testid="e08b-verified-disclosure"
        >
          <h5 className="reader-sub-heading">{messages.e08DraftPostT06Heading}</h5>
          <p className="legal-authority-title">{messages.e08DraftPostT06LeakLabel}</p>
          <p className="e04-scope-copy">{messages.e08DraftPostT06LeakBody}</p>
        </div>
      ) : null}

      <p className="archival-boundary-note">
        {hasT06Disclosure
          ? messages.e08DraftPostT06BoundaryNote
          : messages.e08DraftBoundaryNote}
      </p>

      <div className="chapter-inline-nav">
        {canOpenE08A ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E08-A', 'v1')}
            data-testid="e08b-open-e08a-btn"
          >
            {messages.e08DraftOpenActiveAction} →
          </button>
        ) : null}
        {canOpenE07A ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E07-A', 'v1')}
            data-testid="e08b-open-e07a-btn"
          >
            {messages.e08DraftOpenContactsAction} →
          </button>
        ) : null}
        {canOpenE07B ? (
          <button
            type="button"
            className="btn-text"
            onClick={() => onOpenEvidence('E07-B')}
            data-testid="e08b-open-e07b-btn"
          >
            {messages.e08DraftOpenInterviewAction} →
          </button>
        ) : null}
      </div>
    </section>
  );
}
