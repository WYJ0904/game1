import { useState } from 'react';
import { getCharacterPortraitMedia } from '@/app/characterMedia';
import type { AssetId, CharacterRelationship, VisibleCharacterState } from '@/content';
import type { CharacterId } from '@/content/schema';
import { useI18n } from '@/modules/i18n';
import { getEpistemicClass, getEpistemicLabel } from './labels';

interface CharacterArchivePanelProps {
  readonly characters: readonly VisibleCharacterState[];
  readonly selectedCharacterId: CharacterId | null;
  readonly relationships: readonly CharacterRelationship[];
  readonly onSelectCharacter: (characterId: CharacterId) => void;
  readonly onOpenPartnerInterview?: () => void;
  readonly onOpenLawyerInterview?: () => void;
  readonly onOpenCeoInterview?: () => void;
  readonly onBackToReader: () => void;
}

export function CharacterArchivePanel({
  characters,
  selectedCharacterId,
  relationships,
  onSelectCharacter,
  onOpenPartnerInterview,
  onOpenLawyerInterview,
  onOpenCeoInterview,
  onBackToReader,
}: CharacterArchivePanelProps) {
  const { messages, pick } = useI18n();
  const [selectedPortraitByChar, setSelectedPortraitByChar] = useState<
    Readonly<Record<string, AssetId>>
  >({});
  const [failedSrcs, setFailedSrcs] = useState<readonly string[]>([]);

  const activeCharacter =
    characters.find((c) => c.id === selectedCharacterId) ?? characters[0] ?? null;

  const characterNameById = new Map(characters.map((c) => [c.id, pick(c.name)]));

  const visiblePortraits = activeCharacter
    ? activeCharacter.visiblePortraitIds
        .map((assetId) => getCharacterPortraitMedia(assetId))
        .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
    : [];

  const preferredPortraitId = activeCharacter
    ? selectedPortraitByChar[activeCharacter.id]
    : undefined;
  const activePortrait =
    visiblePortraits.find((entry) => entry.assetId === preferredPortraitId) ??
    visiblePortraits[visiblePortraits.length - 1] ??
    null;
  const activePortraitFailed =
    activePortrait !== null && failedSrcs.includes(activePortrait.src);

  return (
    <section
      className="wb-zone wb-zone-characters character-archive"
      aria-labelledby="characters-heading"
    >
      <div className="reader-topbar">
        <button type="button" className="btn-text" onClick={onBackToReader}>
          ← {messages.charactersBackToReader}
        </button>
        <span className="reader-topbar-meta">{messages.charactersHeading}</span>
      </div>

      <h2 id="characters-heading" className="sr-only">
        {messages.charactersHeading}
      </h2>

      <div className="character-layout">
        <div
          className="character-list"
          role="listbox"
          aria-label={messages.charactersHeading}
        >
          {characters.map((character) => {
            const selected = activeCharacter?.id === character.id;
            return (
              <button
                key={character.id}
                type="button"
                role="option"
                aria-selected={selected}
                className={`character-list-item${selected ? ' active' : ''}`}
                onClick={() => onSelectCharacter(character.id)}
              >
                <span className="character-list-name">{pick(character.name)}</span>
                <span className="character-list-role">
                  {pick(character.role)}
                  {character.age !== null
                    ? ` · ${character.age} ${messages.charactersAgeSuffix}`
                    : ''}
                </span>
              </button>
            );
          })}
        </div>

        <div className="character-detail">
          {activeCharacter ? (
            <div key={activeCharacter.id} className="stage-content">
              <div className="character-head-grid">
                {!activeCharacter.isPlayer ? (
                  <div className="character-portrait-column">
                    {activePortrait && !activePortraitFailed ? (
                      <div className="character-portrait-frame">
                        <img
                          key={activePortrait.src}
                          src={activePortrait.src}
                          alt={pick(activePortrait.alt)}
                          className="character-portrait-img"
                          data-testid={`character-portrait-${activeCharacter.id}`}
                          onError={() =>
                            setFailedSrcs((prev) =>
                              prev.includes(activePortrait.src)
                                ? prev
                                : [...prev, activePortrait.src],
                            )
                          }
                        />
                        {visiblePortraits.length > 1 ? (
                          <div className="character-portrait-caption">
                            <span>{pick(activePortrait.variantLabel)}</span>
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <div
                        className="character-portrait-placeholder"
                        role="img"
                        aria-label={
                          activePortraitFailed
                            ? messages.charactersPortraitFallbackError
                            : messages.charactersPortraitPlaceholderTitle
                        }
                      >
                        <span className="portrait-placeholder-title">
                          {activePortraitFailed
                            ? messages.charactersPortraitFallbackError
                            : messages.charactersPortraitPlaceholderTitle}
                        </span>
                        {!activePortraitFailed ? (
                          <span className="portrait-placeholder-note">
                            {messages.charactersPortraitPlaceholderNote}
                          </span>
                        ) : null}
                      </div>
                    )}

                    {visiblePortraits.length > 1 ? (
                      <div
                        className="character-portrait-switcher"
                        role="group"
                        aria-label={messages.charactersPortraitVariantLabel}
                        data-testid={`character-portrait-switcher-${activeCharacter.id}`}
                      >
                        {visiblePortraits.map((portrait) => {
                          const isCurrent = activePortrait?.assetId === portrait.assetId;
                          return (
                            <button
                              key={portrait.assetId}
                              type="button"
                              className={`interview-portrait-tab${isCurrent ? ' active' : ''}`}
                              aria-pressed={isCurrent}
                              data-testid={`character-portrait-tab-${portrait.variant}`}
                              onClick={() =>
                                setSelectedPortraitByChar((prev) => ({
                                  ...prev,
                                  [activeCharacter.id]: portrait.assetId,
                                }))
                              }
                            >
                              {portrait.variant === 'private'
                                ? activeCharacter.id === 'CHAR-ALEX'
                                  ? messages.characterAlexPortraitPrivateTab
                                  : messages.partnerInterviewPortraitPrivateTab
                                : messages.partnerInterviewPortraitPublicTab}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                    {activeCharacter.id === 'CHAR-ALEX' && visiblePortraits.length > 1 ? (
                      <p
                        className="interview-portrait-unlock-note"
                        data-testid="character-alex-portrait-unlock-note"
                      >
                        {messages.characterAlexPortraitUnlockedNote}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="character-identity-block">
                  <p className="stage-tags">
                    {activeCharacter.isPlayer
                      ? messages.charactersPlayerTag
                      : pick(activeCharacter.role)}
                  </p>
                  <h3 className="stage-title">{pick(activeCharacter.name)}</h3>
                  {activeCharacter.age !== null ? (
                    <p className="character-age-line">
                      {activeCharacter.age} {messages.charactersAgeSuffix}
                    </p>
                  ) : null}
                  {activeCharacter.id === 'CHAR-ROBIN' && onOpenPartnerInterview ? (
                    <div className="character-inline-actions">
                      <button
                        type="button"
                        className="btn-text is-bright"
                        onClick={onOpenPartnerInterview}
                        data-testid="character-open-partner-interview-btn"
                      >
                        {messages.charactersOpenPartnerInterviewAction} →
                      </button>
                    </div>
                  ) : null}
                  {activeCharacter.id === 'CHAR-ELLIOT' && onOpenLawyerInterview ? (
                    <div className="character-inline-actions">
                      <button
                        type="button"
                        className="btn-text is-bright"
                        onClick={onOpenLawyerInterview}
                        data-testid="character-open-lawyer-interview-btn"
                      >
                        {messages.charactersOpenLawyerInterviewAction} →
                      </button>
                    </div>
                  ) : null}
                  {activeCharacter.id === 'CHAR-DANIEL' && onOpenCeoInterview ? (
                    <div className="character-inline-actions">
                      <button
                        type="button"
                        className="btn-text is-bright"
                        onClick={onOpenCeoInterview}
                        data-testid="character-open-ceo-interview-btn"
                      >
                        {messages.charactersOpenCeoInterviewAction} →
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              <table className="stage-fields">
                <tbody>
                  <tr>
                    <th scope="row">{messages.charactersIdentityLabel}</th>
                    <td>{pick(activeCharacter.publicProfile.identity)}</td>
                  </tr>
                  <tr>
                    <th scope="row">{messages.charactersBackgroundLabel}</th>
                    <td>{pick(activeCharacter.publicProfile.background)}</td>
                  </tr>
                  <tr>
                    <th scope="row">{messages.charactersPublicNotesLabel}</th>
                    <td>{pick(activeCharacter.publicProfile.publicNotes)}</td>
                  </tr>
                </tbody>
              </table>

              <section className="character-subsection">
                <h4 className="reader-sub-heading">
                  {messages.charactersConfirmedNotesHeading}
                </h4>
                {activeCharacter.visibleHiddenFacts.length > 0 ? (
                  <ul className="character-facts-list">
                    {activeCharacter.visibleHiddenFacts.map((fact) => (
                      <li
                        key={fact.id}
                        className={`character-fact-item ${getEpistemicClass(fact.epistemicStatus)}`}
                      >
                        <span className="status-text">
                          {getEpistemicLabel(messages, fact.epistemicStatus)}
                        </span>
                        <p className="character-fact-summary">{pick(fact.summary)}</p>
                        {fact.knowledgeBoundaryNote ? (
                          <p className="character-fact-boundary">
                            {pick(fact.knowledgeBoundaryNote)}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="deduction-footnote">
                    {messages.charactersNoConfirmedNotes}
                  </p>
                )}
              </section>

              <section className="character-subsection">
                <h4 className="reader-sub-heading">
                  {messages.charactersRelationshipsHeading}
                </h4>
                {relationships.length > 0 ? (
                  <ul className="character-rel-list">
                    {relationships.map((rel) => {
                      const otherId =
                        rel.fromCharacterId === activeCharacter.id
                          ? rel.toCharacterId
                          : rel.fromCharacterId;
                      const otherName = characterNameById.get(otherId) ?? otherId;
                      return (
                        <li key={rel.id} className="character-rel-item">
                          <div className="character-rel-head">
                            <span className="character-rel-name">{otherName}</span>
                            <span className="status-text">{pick(rel.label)}</span>
                          </div>
                          <p className="character-rel-desc">{pick(rel.description)}</p>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="deduction-footnote">
                    {messages.charactersNoRelationships}
                  </p>
                )}
              </section>
            </div>
          ) : (
            <p className="stage-body">{messages.charactersEmpty}</p>
          )}
        </div>
      </div>
    </section>
  );
}
