import { useState } from 'react';
import { getCharacterPortraitMedia } from '@/app/characterMedia';
import type {
  EvidenceItemId,
  EvidenceVersionId,
  LawyerInterviewNode,
  LawyerInterviewPhase,
  LawyerInterviewTopicId,
} from '@/content';
import { useI18n } from '@/modules/i18n';
import type { PinnedEvidenceItem } from '@/modules/workbench';

interface LawyerInterviewPanelProps {
  readonly visibleNodes: readonly LawyerInterviewNode[];
  readonly activeTopicId: LawyerInterviewTopicId;
  readonly askedTopicIds: readonly LawyerInterviewTopicId[];
  readonly hasT06Disclosure: boolean;
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly onSelectTopic: (topicId: LawyerInterviewTopicId) => void;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
  readonly onPinStatementVersion: (versionId: 'v1' | 'v2') => void;
  readonly onCompareV1AndV2: () => void;
  readonly onOpenElliotProfile: () => void;
  readonly onOpenDanielProfile: () => void;
}

const PHASE_ORDER: readonly LawyerInterviewPhase[] = ['t06_disclosure', 'initial'];

export function LawyerInterviewPanel({
  visibleNodes,
  activeTopicId,
  askedTopicIds,
  hasT06Disclosure,
  pinnedItems,
  unlockedItemIds,
  onSelectTopic,
  onOpenEvidence,
  onPinStatementVersion,
  onCompareV1AndV2,
  onOpenElliotProfile,
  onOpenDanielProfile,
}: LawyerInterviewPanelProps) {
  const { messages, pick } = useI18n();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const activeNode =
    visibleNodes.find((node) => node.id === activeTopicId) ?? visibleNodes[0] ?? null;
  if (!activeNode) return null;

  const portraitMedia = getCharacterPortraitMedia('ASSET-CHAR-ELLIOT');
  const portraitHasError = portraitMedia ? failedSrc === portraitMedia.src : true;

  const phaseLabel = (phase: LawyerInterviewPhase): string =>
    phase === 't06_disclosure'
      ? messages.lawyerInterviewPhaseT06
      : messages.lawyerInterviewPhaseInitial;

  const pinnedForE07B = pinnedItems.find((entry) => entry.itemId === 'E07-B');
  const pinShortcut = activeNode.pinShortcut;
  const isShortcutVersionPinned =
    pinShortcut !== undefined && pinnedForE07B?.versionId === pinShortcut.versionId;

  const linkedEvidence = activeNode.linkedEvidence;
  const canOpenLinkedEvidence =
    linkedEvidence !== undefined && unlockedItemIds.includes(linkedEvidence.itemId);

  const phaseGroups = PHASE_ORDER.map((phase) => ({
    phase,
    nodes: visibleNodes.filter((node) => node.phase === phase),
  })).filter((group) => group.nodes.length > 0);

  return (
    <section
      className="partner-interview-stage lawyer-interview-stage"
      aria-labelledby="lawyer-interview-heading"
      data-testid="lawyer-interview-panel"
      data-t06={hasT06Disclosure ? 'resolved' : 'pending'}
    >
      <div className="interview-stage-head">
        <div className="interview-stage-title-group">
          <h4 id="lawyer-interview-heading" className="interview-stage-heading">
            {messages.lawyerInterviewHeading}
          </h4>
          <p className="interview-stage-subtitle">{messages.lawyerInterviewSubtitle}</p>
        </div>
        <span
          className="interview-phase-indicator"
          data-testid="lawyer-interview-phase-label"
        >
          {hasT06Disclosure
            ? messages.lawyerInterviewPhaseT06
            : messages.lawyerInterviewPhaseInitial}
        </span>
      </div>

      {hasT06Disclosure ? (
        <div
          className="interview-status-banner is-reversal"
          role="status"
          data-testid="lawyer-interview-t06-banner"
        >
          <p>{messages.lawyerInterviewT06Banner}</p>
          <div className="interview-banner-actions">
            <button
              type="button"
              className="btn-text is-bright"
              onClick={onCompareV1AndV2}
              data-testid="lawyer-compare-v1-v2-btn"
            >
              {messages.lawyerInterviewCompareV1V2Action} →
            </button>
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
                data-testid="lawyer-portrait-img"
                onError={() => setFailedSrc(portraitMedia.src)}
              />
            ) : (
              <div className="interview-portrait-fallback" role="img">
                <span>{messages.charactersPortraitFallbackError}</span>
              </div>
            )}
            <div className="interview-portrait-scrim">
              <span className="interview-portrait-name">
                {messages.lawyerInterviewSpeakerElliot}
              </span>
              <span className="interview-portrait-variant-tag">
                {messages.lawyerInterviewPortraitTag}
              </span>
            </div>
          </div>
        </div>

        <div className="interview-dialogue-column">
          <div
            key={activeNode.id}
            className="interview-dialogue-beat"
            aria-live="polite"
            data-testid={`lawyer-interview-beat-${activeNode.id}`}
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
                  {messages.lawyerInterviewSpeakerElliot}
                </span>
                <span className="interview-version-ref">
                  E07-B · {activeNode.statementVersionRef}
                </span>
              </div>
              <blockquote className="interview-reply-quote">
                {pick(activeNode.lawyerReply)}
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
                  data-testid={`lawyer-interview-pin-${pinShortcut.versionId}`}
                >
                  {isShortcutVersionPinned
                    ? `${messages.lawyerInterviewPinnedVersionTag} (${pinShortcut.versionId})`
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
                  data-testid={`lawyer-interview-link-${linkedEvidence.itemId}`}
                >
                  {pick(linkedEvidence.label)} →
                </button>
              ) : null}

              <button
                type="button"
                className="btn-text"
                onClick={onOpenElliotProfile}
                data-testid="lawyer-open-elliot-profile"
              >
                {messages.lawyerInterviewOpenElliotProfileAction} →
              </button>

              <button
                type="button"
                className="btn-text"
                onClick={onOpenDanielProfile}
                data-testid="lawyer-open-daniel-profile"
              >
                {messages.lawyerInterviewOpenDanielProfileAction} →
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        className="interview-topics-section"
        aria-labelledby="lawyer-interview-topics-heading"
      >
        <h5 id="lawyer-interview-topics-heading" className="reader-sub-heading">
          {messages.lawyerInterviewTopicsHeading}
        </h5>

        <div className="interview-phase-groups">
          {phaseGroups.map(({ phase, nodes }) => (
            <div
              key={phase}
              className={`interview-phase-group is-${phase}`}
              data-testid={`lawyer-interview-group-${phase}`}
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
                      data-testid={`lawyer-interview-topic-${node.id}`}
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
