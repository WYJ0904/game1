import { useState } from 'react';
import { getCharacterPortraitMedia } from '@/app/characterMedia';
import type {
  CeoInterviewNode,
  CeoInterviewPhase,
  CeoInterviewTopicId,
  EvidenceItemId,
  EvidenceVersionId,
} from '@/content';
import { useI18n } from '@/modules/i18n';
import type { PinnedEvidenceItem } from '@/modules/workbench';

interface CeoInterviewPanelProps {
  readonly visibleNodes: readonly CeoInterviewNode[];
  readonly activeTopicId: CeoInterviewTopicId;
  readonly askedTopicIds: readonly CeoInterviewTopicId[];
  readonly hasT07Confession: boolean;
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly onSelectTopic: (topicId: CeoInterviewTopicId) => void;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
  readonly onPinStatementVersion: (versionId: 'v1' | 'v2') => void;
  readonly onCompareV1AndV2: () => void;
  readonly onOpenDanielProfile: () => void;
}

const PHASE_ORDER: readonly CeoInterviewPhase[] = ['t07_confession', 'initial'];

export function CeoInterviewPanel({
  visibleNodes,
  activeTopicId,
  askedTopicIds,
  hasT07Confession,
  pinnedItems,
  unlockedItemIds,
  onSelectTopic,
  onOpenEvidence,
  onPinStatementVersion,
  onCompareV1AndV2,
  onOpenDanielProfile,
}: CeoInterviewPanelProps) {
  const { messages, pick } = useI18n();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const activeNode =
    visibleNodes.find((node) => node.id === activeTopicId) ?? visibleNodes[0] ?? null;
  if (!activeNode) return null;

  const portraitMedia = getCharacterPortraitMedia('ASSET-CHAR-DANIEL');
  const portraitHasError = portraitMedia ? failedSrc === portraitMedia.src : true;

  const phaseLabel = (phase: CeoInterviewPhase): string =>
    phase === 't07_confession'
      ? messages.ceoInterviewPhaseT07
      : messages.ceoInterviewPhaseInitial;

  const pinnedForE10C = pinnedItems.find((entry) => entry.itemId === 'E10-C');
  const pinShortcut = activeNode.pinShortcut;
  const isShortcutVersionPinned =
    pinShortcut !== undefined && pinnedForE10C?.versionId === pinShortcut.versionId;

  const linkedEvidence = activeNode.linkedEvidence;
  const canOpenLinkedEvidence =
    linkedEvidence !== undefined && unlockedItemIds.includes(linkedEvidence.itemId);
  const canOpenE10A = unlockedItemIds.includes('E10-A');
  const canOpenE10B = unlockedItemIds.includes('E10-B');
  const canOpenE09B = unlockedItemIds.includes('E09-B');

  const phaseGroups = PHASE_ORDER.map((phase) => ({
    phase,
    nodes: visibleNodes.filter((node) => node.phase === phase),
  })).filter((group) => group.nodes.length > 0);

  return (
    <section
      className="partner-interview-stage ceo-interview-stage"
      aria-labelledby="ceo-interview-heading"
      data-testid="ceo-interview-panel"
      data-t07={hasT07Confession ? 'resolved' : 'pending'}
    >
      <div className="interview-stage-head">
        <div className="interview-stage-title-group">
          <h4 id="ceo-interview-heading" className="interview-stage-heading">
            {messages.ceoInterviewHeading}
          </h4>
          <p className="interview-stage-subtitle">{messages.ceoInterviewSubtitle}</p>
        </div>
        <span
          className={`interview-phase-indicator${hasT07Confession ? ' is-confession' : ''}`}
          data-testid="ceo-interview-phase-label"
        >
          {hasT07Confession
            ? messages.ceoInterviewPhaseT07
            : messages.ceoInterviewPhaseInitial}
        </span>
      </div>

      {hasT07Confession ? (
        <div
          className="interview-status-banner is-confession"
          role="status"
          data-testid="ceo-interview-t07-banner"
        >
          <p>{messages.ceoInterviewT07Banner}</p>
          <p className="ceo-caution-line">{messages.ceoInterviewT07Caution}</p>
          <div className="interview-banner-actions">
            <button
              type="button"
              className="btn-text is-bright"
              onClick={onCompareV1AndV2}
              data-testid="ceo-compare-v1-v2-btn"
            >
              {messages.ceoInterviewCompareV1V2Action} →
            </button>
            {canOpenE10A ? (
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => onOpenEvidence('E10-A', 'v1')}
                data-testid="ceo-banner-open-e10a-btn"
              >
                {messages.ceoInterviewOpenMgmtAuditAction} →
              </button>
            ) : null}
            {canOpenE10B ? (
              <button
                type="button"
                className="btn-text is-bright"
                onClick={() => onOpenEvidence('E10-B', 'v1')}
                data-testid="ceo-banner-open-e10b-btn"
              >
                {messages.ceoInterviewOpenDeviceAuditAction} →
              </button>
            ) : null}
            {canOpenE09B ? (
              <button
                type="button"
                className="btn-text"
                onClick={() => onOpenEvidence('E09-B', 'v1')}
                data-testid="ceo-banner-open-e09b-btn"
              >
                {messages.ceoInterviewOpenForensicsAction} →
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      <div className="interview-cinema-grid">
        <div className="interview-portrait-column">
          <div className="interview-portrait-frame">
            {portraitMedia && !portraitHasError ? (
              <img
                key={portraitMedia.src}
                src={portraitMedia.src}
                alt={pick(portraitMedia.alt)}
                className="interview-portrait-img"
                data-testid="ceo-portrait-img"
                onError={() => setFailedSrc(portraitMedia.src)}
              />
            ) : (
              <div className="interview-portrait-fallback" role="img">
                <span>{messages.charactersPortraitFallbackError}</span>
              </div>
            )}
            <div className="interview-portrait-scrim">
              <span className="interview-portrait-name">
                {messages.ceoInterviewSpeakerDaniel}
              </span>
              <span className="interview-portrait-variant-tag">
                {messages.ceoInterviewPortraitTag}
              </span>
            </div>
          </div>
        </div>

        <div className="interview-dialogue-column">
          <div
            key={activeNode.id}
            className="interview-dialogue-beat"
            aria-live="polite"
            data-testid={`ceo-interview-beat-${activeNode.id}`}
          >
            <div className="interview-exchange-q">
              <span className="interview-speaker-label">
                {messages.partnerInterviewSpeakerInvestigator}
              </span>
              <p className="interview-question-text">{pick(activeNode.playerQuestion)}</p>
            </div>

            <div className="interview-exchange-a">
              <div className="interview-reply-head">
                <span className="interview-speaker-label is-subject">
                  {messages.ceoInterviewSpeakerDaniel}
                </span>
                <span className="interview-version-ref">
                  E10-C · {activeNode.statementVersionRef}
                </span>
              </div>
              <blockquote className="interview-reply-quote">
                {pick(activeNode.ceoReply)}
              </blockquote>
              <p className="interview-demeanor-note">
                <span className="interview-note-prefix">
                  {messages.partnerInterviewDemeanorLabel}：
                </span>
                {pick(activeNode.demeanorNote)}
              </p>
            </div>

            {activeNode.investigatorNote ? (
              <div className="interview-scope-note">
                <span className="interview-scope-note-label">
                  {messages.partnerInterviewScopeNoteLabel}
                </span>
                <p>{pick(activeNode.investigatorNote)}</p>
              </div>
            ) : null}

            <div className="interview-beat-actions">
              {pinShortcut ? (
                <button
                  type="button"
                  className={
                    isShortcutVersionPinned ? 'btn-outline is-quiet' : 'btn-outline'
                  }
                  onClick={() => onPinStatementVersion(pinShortcut.versionId)}
                  data-testid={`ceo-interview-pin-${pinShortcut.versionId}`}
                >
                  {isShortcutVersionPinned
                    ? `${messages.ceoInterviewPinnedVersionTag} (${pinShortcut.versionId})`
                    : pick(pinShortcut.label)}
                </button>
              ) : null}

              {linkedEvidence && canOpenLinkedEvidence ? (
                <button
                  type="button"
                  className="btn-text is-bright"
                  onClick={() =>
                    onOpenEvidence(linkedEvidence.itemId, linkedEvidence.versionId)
                  }
                  data-testid={`ceo-interview-link-${linkedEvidence.itemId}`}
                >
                  {pick(linkedEvidence.label)} →
                </button>
              ) : null}

              <button
                type="button"
                className="btn-text"
                onClick={onOpenDanielProfile}
                data-testid="ceo-open-daniel-profile"
              >
                {messages.ceoInterviewOpenDanielProfileAction} →
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        className="interview-topics-section"
        aria-labelledby="ceo-interview-topics-heading"
      >
        <h5 id="ceo-interview-topics-heading" className="reader-sub-heading">
          {messages.ceoInterviewTopicsHeading}
        </h5>

        <div className="interview-phase-groups">
          {phaseGroups.map(({ phase, nodes }) => (
            <div
              key={phase}
              className={`interview-phase-group is-${phase}`}
              data-testid={`ceo-interview-group-${phase}`}
            >
              <p className="interview-phase-group-label">{phaseLabel(phase)}</p>
              <div className="interview-topic-list" role="list">
                {nodes.map((node) => {
                  const isActive = node.id === activeNode.id;
                  const isAsked = askedTopicIds.includes(node.id);
                  const isFollowUp = node.parentTopicId !== undefined;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      className={`interview-topic-btn${isActive ? ' active' : ''}${isAsked ? ' is-asked' : ' is-new'}${isFollowUp ? ' is-followup' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => onSelectTopic(node.id)}
                      data-testid={`ceo-interview-topic-${node.id}`}
                    >
                      <span className="interview-topic-main">
                        {isFollowUp ? (
                          <span
                            className="interview-topic-branch-mark"
                            aria-hidden="true"
                          >
                            ↳
                          </span>
                        ) : null}
                        <span className="interview-topic-label">
                          {pick(node.topicLabel)}
                        </span>
                      </span>
                      <span className="interview-topic-meta">
                        {isFollowUp
                          ? `${messages.partnerInterviewTopicFollowUpTag} · `
                          : ''}
                        {isAsked
                          ? messages.partnerInterviewTopicAskedTag
                          : messages.partnerInterviewTopicNewTag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
