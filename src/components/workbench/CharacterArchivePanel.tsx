import type { CharacterRelationship, VisibleCharacterState } from '@/content';
import type { CharacterId } from '@/content/schema';
import { useI18n } from '@/modules/i18n';
import { getEpistemicClass, getEpistemicLabel } from './labels';

interface CharacterArchivePanelProps {
  readonly characters: readonly VisibleCharacterState[];
  readonly selectedCharacterId: CharacterId | null;
  readonly relationships: readonly CharacterRelationship[];
  readonly onSelectCharacter: (characterId: CharacterId) => void;
  readonly onBackToReader: () => void;
}

export function CharacterArchivePanel({
  characters,
  selectedCharacterId,
  relationships,
  onSelectCharacter,
  onBackToReader,
}: CharacterArchivePanelProps) {
  const { messages, pick } = useI18n();
  const activeCharacter =
    characters.find((c) => c.id === selectedCharacterId) ?? characters[0] ?? null;

  const characterNameById = new Map(characters.map((c) => [c.id, pick(c.name)]));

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
                  <div
                    className="character-portrait-placeholder"
                    role="img"
                    aria-label={messages.charactersPortraitPlaceholderTitle}
                  >
                    <span className="portrait-placeholder-title">
                      {messages.charactersPortraitPlaceholderTitle}
                    </span>
                    <span className="portrait-placeholder-note">
                      {messages.charactersPortraitPlaceholderNote}
                    </span>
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
