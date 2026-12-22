import { useState } from 'react';
import { getCharacterPortraitMedia } from '@/app/characterMedia';
import type {
  EvidenceItemId,
  EvidenceVersionId,
  PartnerInterviewNode,
  PartnerInterviewPhase,
  PartnerInterviewTopicId,
} from '@/content';
import { useI18n } from '@/modules/i18n';
import type { PartnerPortraitVariant, PinnedEvidenceItem } from '@/modules/workbench';

interface PartnerInterviewPanelProps {
  readonly visibleNodes: readonly PartnerInterviewNode[];
  readonly activeTopicId: PartnerInterviewTopicId;
  readonly askedTopicIds: readonly PartnerInterviewTopicId[];
  readonly hasT01Hypothesis: boolean;
  readonly hasT02Reversal: boolean;
  readonly hasT05FinalStatement: boolean;
  readonly canShowAlternatePortrait: boolean;
  readonly portraitVariant: PartnerPortraitVariant;
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly onSelectTopic: (topicId: PartnerInterviewTopicId) => void;
  readonly onSelectPortraitVariant: (variant: PartnerPortraitVariant) => void;
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
  readonly onPinStatementVersion: (versionId: 'v1' | 'v2' | 'v3') => void;
  readonly onCompareV1AndV2: () => void;
  readonly onCompareV2AndV3: () => void;
  readonly onOpenDeathTimingReview: () => void;
  readonly onOpenRobinProfile: () => void;
}

const PHASE_ORDER: readonly PartnerInterviewPhase[] = [
  't05_final_statement',
  't02_reversal',
  't01_hypothesis',
  'initial',
];

export function PartnerInterviewPanel({
  visibleNodes,
  activeTopicId,
  askedTopicIds,
  hasT01Hypothesis,
  hasT02Reversal,
  hasT05FinalStatement,
  canShowAlternatePortrait,
  portraitVariant,
  pinnedItems,
  unlockedItemIds,
  onSelectTopic,
  onSelectPortraitVariant,
  onOpenEvidence,
  onPinStatementVersion,
  onCompareV1AndV2,
  onCompareV2AndV3,
  onOpenDeathTimingReview,
  onOpenRobinProfile,
}: PartnerInterviewPanelProps) {
  const { messages, pick } = useI18n();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const activeNode =
    visibleNodes.find((node) => node.id === activeTopicId) ?? visibleNodes[0] ?? null;
  if (!activeNode) return null;

  const effectiveVariant: PartnerPortraitVariant =
    canShowAlternatePortrait && portraitVariant === 'private' ? 'private' : 'public';
  const portraitAssetId =
    effectiveVariant === 'private'
      ? 'ASSET-CHAR-ROBIN-PRIVATE'
      : 'ASSET-CHAR-ROBIN-PUBLIC';
  const portraitMedia = getCharacterPortraitMedia(portraitAssetId);
  const portraitHasError = portraitMedia ? failedSrc === portraitMedia.src : true;

  const phaseLabel = (phase: PartnerInterviewPhase): string => {
    switch (phase) {
      case 't05_final_statement':
        return messages.partnerInterviewPhaseT05;
      case 't02_reversal':
        return messages.partnerInterviewPhaseT02;
      case 't01_hypothesis':
        return messages.partnerInterviewPhaseT01;
      default:
        return messages.partnerInterviewPhaseInitial;
    }
  };

  const pinnedForE04B = pinnedItems.find((entry) => entry.itemId === 'E04-B');
  const pinShortcut = activeNode.pinShortcut;
  const isShortcutVersionPinned =
    pinShortcut !== undefined && pinnedForE04B?.versionId === pinShortcut.versionId;

  const linkedEvidence = activeNode.linkedEvidence;
  const canOpenLinkedEvidence =
    linkedEvidence !== undefined && unlockedItemIds.includes(linkedEvidence.itemId);

  const phaseGroups = PHASE_ORDER.map((phase) => ({
    phase,
    nodes: visibleNodes.filter((node) => node.phase === phase),
  })).filter((group) => group.nodes.length > 0);

  return (
    <section
      className="partner-interview-stage"
      aria-labelledby="partner-interview-heading"
      data-testid="partner-interview-panel"
      data-t01={hasT01Hypothesis ? 'resolved' : 'pending'}
      data-t02={hasT02Reversal ? 'resolved' : 'pending'}
      data-t05={hasT05FinalStatement ? 'resolved' : 'pending'}
      data-portrait-variant={effectiveVariant}
    >
      <div className="interview-stage-head">
        <div className="interview-stage-title-group">
          <h4 id="partner-interview-heading" className="interview-stage-heading">
            {messages.partnerInterviewHeading}
          </h4>
          <p className="interview-stage-subtitle">{messages.partnerInterviewSubtitle}</p>
        </div>
        <span className="interview-phase-indicator" data-testid="interview-phase-label">
          {hasT05FinalStatement
            ? messages.partnerInterviewPhaseT05
            : hasT02Reversal
              ? messages.partnerInterviewPhaseT02
              : hasT01Hypothesis
                ? messages.partnerInterviewPhaseT01
                : messages.partnerInterviewPhaseInitial}
        </span>
      </div>

      {hasT05FinalStatement ? (
        <div
          className="interview-status-banner is-reversal"
          role="status"
          data-testid="interview-t05-banner"
        >
          <p>{messages.partnerInterviewT05Banner}</p>
          <div className="interview-banner-actions">
            <button
              type="button"
              className="btn-text is-bright"
              onClick={onCompareV2AndV3}
              data-testid="interview-compare-v2-v3-btn"
            >
              {messages.partnerInterviewCompareV2V3Action} →
            </button>
            <button
              type="button"
              className="btn-text"
              onClick={onCompareV1AndV2}
              data-testid="interview-compare-v1-v2-btn"
            >
              {messages.partnerInterviewCompareVersionsAction} →
            </button>
            <button
              type="button"
              className="btn-text is-bright"
              onClick={onOpenDeathTimingReview}
              data-testid="interview-open-death-review-btn"
            >
              {messages.partnerInterviewOpenDeathReviewAction} →
            </button>
          </div>
        </div>
      ) : hasT02Reversal ? (
        <div
          className="interview-status-banner is-reversal"
          role="status"
          data-testid="interview-t02-banner"
        >
          <p>{messages.partnerInterviewT02Banner}</p>
          <div className="interview-banner-actions">
            <button
              type="button"
              className="btn-text is-bright"
              onClick={onCompareV1AndV2}
              data-testid="interview-compare-v1-v2-btn"
            >
              {messages.partnerInterviewCompareVersionsAction} →
            </button>
          </div>
        </div>
      ) : hasT01Hypothesis ? (
        <div
          className="interview-status-banner is-hypothesis"
          role="status"
          data-testid="interview-t01-banner"
        >
          <p>{messages.partnerInterviewT01Banner}</p>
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
                data-testid="interview-portrait-img"
                onError={() => setFailedSrc(portraitMedia.src)}
              />
            ) : (
              <div className="interview-portrait-fallback" role="img">
                <span>{messages.charactersPortraitFallbackError}</span>
              </div>
            )}
            <div className="interview-portrait-scrim">
              <span className="interview-portrait-name">
                {messages.partnerInterviewSpeakerRobin}
              </span>
              <span className="interview-portrait-variant-tag">
                {effectiveVariant === 'private'
                  ? messages.partnerInterviewPortraitPrivateTab
                  : messages.partnerInterviewPortraitPublicTab}
              </span>
            </div>
          </div>

          {canShowAlternatePortrait ? (
            <div
              className="interview-portrait-switcher"
              role="group"
              aria-label={messages.charactersPortraitVariantLabel}
              data-testid="interview-portrait-switcher"
            >
              <button
                type="button"
                className={`interview-portrait-tab${effectiveVariant === 'public' ? ' active' : ''}`}
                aria-pressed={effectiveVariant === 'public'}
                onClick={() => onSelectPortraitVariant('public')}
                data-testid="interview-portrait-tab-public"
              >
                {messages.partnerInterviewPortraitPublicTab}
              </button>
              <button
                type="button"
                className={`interview-portrait-tab${effectiveVariant === 'private' ? ' active' : ''}`}
                aria-pressed={effectiveVariant === 'private'}
                onClick={() => onSelectPortraitVariant('private')}
                data-testid="interview-portrait-tab-private"
              >
                {messages.partnerInterviewPortraitPrivateTab}
              </button>
            </div>
          ) : null}

          {canShowAlternatePortrait ? (
            <p className="interview-portrait-unlock-note">
              {messages.partnerInterviewPortraitUnlockedNote}
            </p>
          ) : null}
        </div>

        <div className="interview-dialogue-column">
          <div
            key={activeNode.id}
            className="interview-dialogue-beat"
            aria-live="polite"
            data-testid={`interview-beat-${activeNode.id}`}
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
                  {messages.partnerInterviewSpeakerRobin}
                </span>
                <span className="interview-version-ref">
                  E04-B · {activeNode.statementVersionRef}
                </span>
              </div>
              <blockquote className="interview-reply-quote">
                {pick(activeNode.partnerReply)}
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
                  data-testid={`interview-pin-${pinShortcut.versionId}`}
                >
                  {isShortcutVersionPinned
                    ? `${messages.partnerInterviewPinnedVersionTag} (${pinShortcut.versionId})`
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
                  data-testid={`interview-link-${linkedEvidence.itemId}`}
                >
                  {pick(linkedEvidence.label)} →
                </button>
              ) : null}

              <button
                type="button"
                className="btn-text"
                onClick={onOpenRobinProfile}
                data-testid="interview-open-robin-profile"
              >
                {messages.partnerInterviewOpenProfileAction} →
              </button>
            </div>
          </div>
        </div>
      </div>

      <div
        className="interview-topics-section"
        aria-labelledby="interview-topics-heading"
      >
        <h5 id="interview-topics-heading" className="reader-sub-heading">
          {messages.partnerInterviewTopicsHeading}
        </h5>

        <div className="interview-phase-groups">
          {phaseGroups.map(({ phase, nodes }) => (
            <div
              key={phase}
              className={`interview-phase-group is-${phase}`}
              data-testid={`interview-group-${phase}`}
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
                      data-testid={`interview-topic-${node.id}`}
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
