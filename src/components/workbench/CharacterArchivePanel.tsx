import { useMemo, useState } from 'react';
import { getCharacterPortraitMedia } from '@/app/characterMedia';
import type {
  AssetId,
  CaseContentPack,
  CaseProgressState,
  CharacterRelationship,
  EvidenceCitation,
  VisibleCharacterState,
} from '@/content';
import type { CharacterId } from '@/content/schema';
import { useI18n } from '@/modules/i18n';
import {
  getCharacterInterviewItemId,
  getEdgeAnchorPosition,
  projectRelationshipGraph,
  type CharacterSubViewMode,
  type DeductionNote,
  type RelationshipGraphEdge,
  type RelationshipUiState,
} from '@/modules/workbench';
import { getEpistemicClass, getEpistemicLabel } from './labels';

interface CharacterArchivePanelProps {
  readonly pack: CaseContentPack;
  readonly progress: CaseProgressState;
  readonly characters: readonly VisibleCharacterState[];
  readonly selectedCharacterId: CharacterId | null;
  readonly relationships: readonly CharacterRelationship[];
  readonly relationshipUi: RelationshipUiState;
  readonly playerNotes: readonly DeductionNote[];
  readonly onSelectCharacter: (characterId: CharacterId) => void;
  readonly onChangeSubView: (subView: CharacterSubViewMode) => void;
  readonly onSelectRelationship: (relationshipId: string | null) => void;
  readonly onOpenEvidenceVersion: (citation: EvidenceCitation) => void;
  readonly onOpenInterviewByChar?: (characterId: CharacterId) => void;
  readonly onOpenNoteById?: (noteId: string) => void;
  readonly onCreateNoteForCharacter?: (characterId: CharacterId) => void;
  readonly onOpenPartnerInterview?: () => void;
  readonly onOpenLawyerInterview?: () => void;
  readonly onOpenCeoInterview?: () => void;
  readonly onBackToReader: () => void;
}

function getEdgePairKey(a: CharacterId, b: CharacterId): string {
  return a < b ? `${a}::${b}` : `${b}::${a}`;
}

export function CharacterArchivePanel({
  pack,
  progress,
  characters,
  selectedCharacterId,
  relationships,
  relationshipUi,
  playerNotes,
  onSelectCharacter,
  onChangeSubView,
  onSelectRelationship,
  onOpenEvidenceVersion,
  onOpenInterviewByChar,
  onOpenNoteById,
  onCreateNoteForCharacter,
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

  const characterNameById = useMemo(
    () => new Map(characters.map((c) => [c.id, pick(c.name)])),
    [characters, pick],
  );

  const graph = useMemo(
    () => projectRelationshipGraph(pack, progress, characters, playerNotes),
    [pack, progress, characters, playerNotes],
  );

  const nodesById = useMemo(
    () => new Map(graph.nodes.map((node) => [node.id, node])),
    [graph.nodes],
  );

  // Precompute parallel edge indexing so two links between the same pair bend cleanly
  const edgeGeometry = useMemo(() => {
    const groups = new Map<string, RelationshipGraphEdge[]>();
    for (const edge of graph.edges) {
      const key = getEdgePairKey(edge.fromCharacterId, edge.toCharacterId);
      const list = groups.get(key) ?? [];
      list.push(edge);
      groups.set(key, list);
    }

    const result: Array<{
      readonly edge: RelationshipGraphEdge;
      readonly anchor: NonNullable<ReturnType<typeof getEdgeAnchorPosition>>;
    }> = [];

    for (const edge of graph.edges) {
      const key = getEdgePairKey(edge.fromCharacterId, edge.toCharacterId);
      const group = groups.get(key) ?? [edge];
      const idx = group.findIndex((e) => e.id === edge.id);
      const anchor = getEdgeAnchorPosition(
        nodesById,
        edge.fromCharacterId,
        edge.toCharacterId,
        idx,
        group.length,
      );
      if (anchor) {
        result.push({ edge, anchor });
      }
    }
    return result;
  }, [graph.edges, nodesById]);

  const selectedEdge = useMemo(
    () =>
      graph.edges.find((edge) => edge.id === relationshipUi.selectedRelationshipId) ??
      null,
    [graph.edges, relationshipUi.selectedRelationshipId],
  );

  const activeCharNotes = useMemo(
    () =>
      activeCharacter
        ? playerNotes.filter((note) => note.characterIds.includes(activeCharacter.id))
        : [],
    [activeCharacter, playerNotes],
  );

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

  const getEdgeEpistemicLabel = (edge: RelationshipGraphEdge): string => {
    if (edge.epistemicStatus === 'player_hypothesis') {
      return messages.relPlayerHypothesisTag;
    }
    return getEpistemicLabel(messages, edge.epistemicStatus);
  };

  const getEdgeClassName = (edge: RelationshipGraphEdge): string => {
    if (edge.kind === 'player_hypothesis') return 'is-hypothesis';
    if (edge.epistemicStatus === 'witness_testimony') return 'is-testimony';
    return 'is-fact';
  };

  const renderEdgeDetail = (edge: RelationshipGraphEdge) => {
    const fromName = characterNameById.get(edge.fromCharacterId) ?? edge.fromCharacterId;
    const toName = characterNameById.get(edge.toCharacterId) ?? edge.toCharacterId;
    const fromInterview = getCharacterInterviewItemId(progress, edge.fromCharacterId);
    const toInterview = getCharacterInterviewItemId(progress, edge.toCharacterId);

    return (
      <section
        className={`rel-detail-drawer ${getEdgeClassName(edge)}`}
        aria-labelledby="rel-detail-heading"
        data-testid="relationship-detail-drawer"
        data-relationship-id={edge.id}
        data-relationship-kind={edge.kind}
      >
        <div className="rel-detail-head">
          <div>
            <p className="rel-detail-kicker">
              <span className="status-text">{messages.relDetailHeading}</span>
              <span className="rel-detail-sep" aria-hidden="true">
                /
              </span>
              <span
                className={`rel-epistemic-tag ${getEdgeClassName(edge)}`}
                data-testid="relationship-detail-epistemic"
              >
                {getEdgeEpistemicLabel(edge)}
              </span>
            </p>
            <h3 id="rel-detail-heading" className="rel-detail-title">
              {fromName} — {toName} · {pick(edge.label)}
            </h3>
          </div>
          <button
            type="button"
            className="btn-text"
            onClick={() => onSelectRelationship(null)}
          >
            {messages.notesCancelAction}
          </button>
        </div>

        <p className="rel-detail-desc">{pick(edge.description)}</p>

        {edge.boundaryNote ? (
          <p className="rel-boundary-note" data-testid="relationship-detail-boundary">
            {pick(edge.boundaryNote)}
          </p>
        ) : null}

        {edge.referenceCharacterIds && edge.referenceCharacterIds.length > 0 ? (
          <p
            className="rel-boundary-note"
            data-testid="relationship-detail-ref-characters"
          >
            {messages.notesRelRefCharactersLabel}:{' '}
            {edge.referenceCharacterIds
              .map((id) => characterNameById.get(id) ?? id)
              .join(' · ')}{' '}
            {messages.notesRelRefCharactersHint}
          </p>
        ) : null}

        <div className="rel-detail-sources">
          <h4 className="reader-sub-heading">{messages.relDetailSourcesHeading}</h4>
          {edge.sources.length > 0 ? (
            <div className="timeline-ref-links">
              {edge.sources.map((src) => (
                <button
                  key={`${edge.id}-${src.itemId}-${src.versionId}`}
                  type="button"
                  className="timeline-ref-link"
                  data-testid={`rel-source-jump-${src.itemId}-${src.versionId}`}
                  onClick={() =>
                    onOpenEvidenceVersion({
                      itemId: src.itemId,
                      versionId: src.versionId,
                    })
                  }
                >
                  {src.code} {src.versionId} · {pick(src.title)}
                </button>
              ))}
            </div>
          ) : (
            <p className="deduction-footnote">{messages.relDetailPublicBaselineNote}</p>
          )}
        </div>

        <div className="rel-detail-actions">
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => {
              onSelectCharacter(edge.fromCharacterId);
              onChangeSubView('dossier');
            }}
          >
            {messages.relDetailOpenCharacterAction}: {fromName} →
          </button>
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => {
              onSelectCharacter(edge.toCharacterId);
              onChangeSubView('dossier');
            }}
          >
            {messages.relDetailOpenCharacterAction}: {toName} →
          </button>
          {fromInterview && onOpenInterviewByChar ? (
            <button
              type="button"
              className="btn-text"
              data-testid={`rel-interview-btn-${edge.fromCharacterId}`}
              onClick={() => onOpenInterviewByChar(edge.fromCharacterId)}
            >
              {messages.relDetailOpenInterviewAction} ({fromName}) →
            </button>
          ) : null}
          {toInterview && onOpenInterviewByChar ? (
            <button
              type="button"
              className="btn-text"
              data-testid={`rel-interview-btn-${edge.toCharacterId}`}
              onClick={() => onOpenInterviewByChar(edge.toCharacterId)}
            >
              {messages.relDetailOpenInterviewAction} ({toName}) →
            </button>
          ) : null}
          {edge.sourceNoteId && onOpenNoteById ? (
            <button
              type="button"
              className="btn-text is-bright"
              data-testid={`rel-open-note-btn-${edge.sourceNoteId}`}
              onClick={() => onOpenNoteById(edge.sourceNoteId!)}
            >
              {messages.relDetailOpenNoteAction} →
            </button>
          ) : null}
        </div>
      </section>
    );
  };

  const renderRelationshipList = () => (
    <section
      className="rel-list-section"
      aria-labelledby="rel-list-heading"
      data-testid="relationship-list-section"
    >
      <h3 id="rel-list-heading" className="reader-sub-heading">
        {messages.relListHeading} ({graph.edges.length})
      </h3>
      {graph.edges.length > 0 ? (
        <ul className="rel-list">
          {graph.edges.map((edge) => {
            const selected = selectedEdge?.id === edge.id;
            const fromName =
              characterNameById.get(edge.fromCharacterId) ?? edge.fromCharacterId;
            const toName =
              characterNameById.get(edge.toCharacterId) ?? edge.toCharacterId;
            return (
              <li key={edge.id} className="rel-list-row">
                <button
                  type="button"
                  className={`rel-list-btn ${getEdgeClassName(edge)}${selected ? ' active' : ''}`}
                  aria-pressed={selected}
                  data-testid={`rel-list-item-${edge.id}`}
                  onClick={() => onSelectRelationship(selected ? null : edge.id)}
                >
                  <span className="rel-list-pair">
                    {fromName} — {toName}
                  </span>
                  <span className="rel-list-label">{pick(edge.label)}</span>
                  <span className={`rel-epistemic-tag ${getEdgeClassName(edge)}`}>
                    {getEdgeEpistemicLabel(edge)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="deduction-footnote">{messages.relEmptyList}</p>
      )}
    </section>
  );

  return (
    <section
      className="wb-zone wb-zone-characters character-archive"
      aria-labelledby="characters-heading"
      data-testid="character-archive-panel"
    >
      <div className="reader-topbar">
        <button type="button" className="btn-text" onClick={onBackToReader}>
          ← {messages.charactersBackToReader}
        </button>
        <div
          className="character-subview-tabs"
          role="tablist"
          aria-label={messages.charactersHeading}
        >
          <button
            type="button"
            role="tab"
            aria-selected={relationshipUi.subView === 'graph'}
            className={`archival-filter-tab${relationshipUi.subView === 'graph' ? ' active' : ''}`}
            data-testid="characters-subview-graph"
            onClick={() => onChangeSubView('graph')}
          >
            {messages.charactersSubViewGraph}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={relationshipUi.subView === 'dossier'}
            className={`archival-filter-tab${relationshipUi.subView === 'dossier' ? ' active' : ''}`}
            data-testid="characters-subview-dossier"
            onClick={() => onChangeSubView('dossier')}
          >
            {messages.charactersSubViewDossier}
          </button>
        </div>
      </div>

      <h2 id="characters-heading" className="sr-only">
        {messages.charactersHeading}
      </h2>

      {relationshipUi.subView === 'graph' ? (
        <div className="rel-board-view" data-testid="relationship-graph-view">
          <div className="rel-board-head">
            <div>
              <h3 className="timeline-heading">{messages.relGraphHeading}</h3>
              <p className="timeline-subtitle">{messages.relGraphSubtitle}</p>
            </div>
            {activeCharacter && onCreateNoteForCharacter ? (
              <button
                type="button"
                className="btn-text is-bright"
                data-testid="rel-create-note-btn"
                onClick={() => onCreateNoteForCharacter(activeCharacter.id)}
              >
                {messages.relCreateHypothesisForCharAction} →
              </button>
            ) : null}
          </div>

          <div className="rel-legend" aria-label={messages.relGraphHeading}>
            <span className="rel-legend-item is-fact">
              <span className="rel-legend-line" aria-hidden="true" />
              {messages.relLegendConfirmedFact}
            </span>
            <span className="rel-legend-item is-testimony">
              <span className="rel-legend-line" aria-hidden="true" />
              {messages.relLegendTestimony}
            </span>
            <span className="rel-legend-item is-hypothesis">
              <span className="rel-legend-line" aria-hidden="true" />
              {messages.relLegendHypothesis}
            </span>
          </div>

          <p className="rel-no-hover-note">{messages.relNoHoverNote}</p>

          {/* Desktop interactive noir relationship canvas (hidden on <= 980px; mobile uses crisp tap strip + list) */}
          <div
            className="rel-canvas-shell"
            role="region"
            aria-label={messages.relGraphHeading}
            data-testid="relationship-svg-canvas"
          >
            <svg
              className="rel-canvas-svg"
              viewBox="0 0 1000 600"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              {/* Subtle investigation board crosshair lines */}
              <line x1="500" y1="24" x2="500" y2="576" className="rel-grid-line" />
              <line x1="40" y1="300" x2="960" y2="300" className="rel-grid-line" />

              {edgeGeometry.map(({ edge, anchor }) => {
                const isSelected = selectedEdge?.id === edge.id;
                const d = `M ${anchor.x1} ${anchor.y1} Q ${anchor.cx} ${anchor.cy} ${anchor.x2} ${anchor.y2}`;
                return (
                  <path
                    key={edge.id}
                    d={d}
                    className={`rel-svg-edge ${getEdgeClassName(edge)}${isSelected ? ' is-selected' : ''}`}
                    fill="none"
                  />
                );
              })}
            </svg>

            {/* Accessible HTML buttons positioned at edge midpoints (keyboard & tap friendly) */}
            {edgeGeometry.map(({ edge, anchor }) => {
              const isSelected = selectedEdge?.id === edge.id;
              const fromName =
                characterNameById.get(edge.fromCharacterId) ?? edge.fromCharacterId;
              const toName =
                characterNameById.get(edge.toCharacterId) ?? edge.toCharacterId;
              return (
                <button
                  key={`btn-${edge.id}`}
                  type="button"
                  className={`rel-edge-label-btn ${getEdgeClassName(edge)}${isSelected ? ' active' : ''}`}
                  style={{
                    left: `${(anchor.mx / 1000) * 100}%`,
                    top: `${(anchor.my / 600) * 100}%`,
                  }}
                  aria-pressed={isSelected}
                  aria-label={`${fromName} — ${toName}: ${pick(edge.label)} (${getEdgeEpistemicLabel(edge)})`}
                  data-testid={`rel-edge-btn-${edge.id}`}
                  onClick={() => onSelectRelationship(isSelected ? null : edge.id)}
                >
                  {edge.kind === 'player_hypothesis' ? '[?] ' : ''}
                  {pick(edge.label)}
                </button>
              );
            })}

            {/* Official portrait nodes */}
            {graph.nodes.map((node) => {
              const portraits = node.character.visiblePortraitIds
                .map((id) => getCharacterPortraitMedia(id))
                .filter((p): p is NonNullable<typeof p> => p !== null);
              const latestPortrait = portraits[portraits.length - 1] ?? null;
              const portraitFailed =
                latestPortrait !== null && failedSrcs.includes(latestPortrait.src);
              const isSelected = activeCharacter?.id === node.id;

              return (
                <button
                  key={node.id}
                  type="button"
                  className={`rel-node-card${isSelected ? ' active' : ''}`}
                  style={{
                    left: `${(node.x / 1000) * 100}%`,
                    top: `${(node.y / 600) * 100}%`,
                  }}
                  aria-pressed={isSelected}
                  data-testid={`rel-node-${node.id}`}
                  onClick={() => onSelectCharacter(node.id)}
                >
                  <div className="rel-node-portrait">
                    {latestPortrait && !portraitFailed ? (
                      <img
                        src={latestPortrait.src}
                        alt={pick(latestPortrait.alt)}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setFailedSrcs((prev) =>
                            prev.includes(latestPortrait.src)
                              ? prev
                              : [...prev, latestPortrait.src],
                          )
                        }
                      />
                    ) : (
                      <span className="rel-node-fallback">
                        {pick(node.character.name).slice(0, 2)}
                      </span>
                    )}
                  </div>
                  <div className="rel-node-caption">
                    <span className="rel-node-name">{pick(node.character.name)}</span>
                    <span className="rel-node-role">{pick(node.character.role)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Mobile & compact portrait strip (visible <= 980px) */}
          <div
            className="rel-mobile-roster"
            aria-label={messages.charactersHeading}
            data-testid="relationship-mobile-roster"
          >
            {graph.nodes.map((node) => {
              const portraits = node.character.visiblePortraitIds
                .map((id) => getCharacterPortraitMedia(id))
                .filter((p): p is NonNullable<typeof p> => p !== null);
              const latestPortrait = portraits[portraits.length - 1] ?? null;
              const isSelected = activeCharacter?.id === node.id;
              return (
                <button
                  key={`m-${node.id}`}
                  type="button"
                  className={`rel-mobile-node${isSelected ? ' active' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => onSelectCharacter(node.id)}
                >
                  {latestPortrait && !failedSrcs.includes(latestPortrait.src) ? (
                    <img
                      src={latestPortrait.src}
                      alt=""
                      className="rel-mobile-node-img"
                      loading="lazy"
                      decoding="async"
                      onError={() =>
                        setFailedSrcs((prev) =>
                          prev.includes(latestPortrait.src)
                            ? prev
                            : [...prev, latestPortrait.src],
                        )
                      }
                    />
                  ) : (
                    <span className="rel-node-fallback" aria-hidden="true">
                      {pick(node.character.name).slice(0, 2)}
                    </span>
                  )}
                  <span className="rel-mobile-node-name">
                    {pick(node.character.name)}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedEdge ? (
            renderEdgeDetail(selectedEdge)
          ) : (
            <p className="rel-select-prompt">{messages.relEdgeSelectPrompt}</p>
          )}

          {/* Selected character quick summary inside Graph view */}
          {activeCharacter ? (
            <section
              className="rel-selected-char-strip"
              aria-label={pick(activeCharacter.name)}
              data-testid="relationship-selected-character"
            >
              <div className="rel-selected-char-head">
                <div>
                  <span className="rel-epistemic-tag is-public">
                    {messages.relPublicStatusTag}
                  </span>
                  <h4 className="rel-selected-char-name">
                    {pick(activeCharacter.name)} · {pick(activeCharacter.role)}
                  </h4>
                </div>
                <div className="rel-selected-char-actions">
                  <button
                    type="button"
                    className="btn-text is-bright"
                    data-testid="rel-open-dossier-btn"
                    onClick={() => onChangeSubView('dossier')}
                  >
                    {messages.relDetailOpenCharacterAction} →
                  </button>
                  {getCharacterInterviewItemId(progress, activeCharacter.id) &&
                  onOpenInterviewByChar ? (
                    <button
                      type="button"
                      className="btn-text"
                      onClick={() => onOpenInterviewByChar(activeCharacter.id)}
                    >
                      {messages.relDetailOpenInterviewAction} →
                    </button>
                  ) : null}
                </div>
              </div>
              <p className="rel-selected-char-body">
                {pick(activeCharacter.publicProfile.identity)}
              </p>
              {activeCharacter.id === 'CHAR-DANIEL' ||
              activeCharacter.id === 'CHAR-CLAIRE' ? (
                <p className="rel-boundary-note">{messages.relGenuineMarriageNote}</p>
              ) : null}
            </section>
          ) : null}

          {renderRelationshipList()}
        </div>
      ) : null}

      <div className="character-layout" data-testid="character-dossier-view">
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
                          loading="lazy"
                          decoding="async"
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
                    <span className="rel-epistemic-tag is-public">
                      {messages.relPublicStatusTag}
                    </span>{' '}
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
                  <div className="character-inline-actions">
                    {activeCharacter.id === 'CHAR-ROBIN' && onOpenPartnerInterview ? (
                      <button
                        type="button"
                        className="btn-text is-bright"
                        onClick={onOpenPartnerInterview}
                        data-testid="character-open-partner-interview-btn"
                      >
                        {messages.charactersOpenPartnerInterviewAction} →
                      </button>
                    ) : null}
                    {activeCharacter.id === 'CHAR-ELLIOT' && onOpenLawyerInterview ? (
                      <button
                        type="button"
                        className="btn-text is-bright"
                        onClick={onOpenLawyerInterview}
                        data-testid="character-open-lawyer-interview-btn"
                      >
                        {messages.charactersOpenLawyerInterviewAction} →
                      </button>
                    ) : null}
                    {activeCharacter.id === 'CHAR-DANIEL' && onOpenCeoInterview ? (
                      <button
                        type="button"
                        className="btn-text is-bright"
                        onClick={onOpenCeoInterview}
                        data-testid="character-open-ceo-interview-btn"
                      >
                        {messages.charactersOpenCeoInterviewAction} →
                      </button>
                    ) : null}
                    {!activeCharacter.isPlayer && onCreateNoteForCharacter ? (
                      <button
                        type="button"
                        className="btn-text"
                        onClick={() => onCreateNoteForCharacter(activeCharacter.id)}
                      >
                        {messages.relCreateHypothesisForCharAction} →
                      </button>
                    ) : null}
                  </div>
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
                <div className="character-subsection-head">
                  <h4 className="reader-sub-heading">
                    {messages.charactersConfirmedNotesHeading}
                  </h4>
                  <span className="rel-epistemic-tag is-public">
                    {messages.relUnlockedPrivateStatusTag}
                  </span>
                </div>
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
                      const graphEdge = graph.confirmedEdges.find((e) => e.id === rel.id);
                      return (
                        <li key={rel.id} className="character-rel-item">
                          <div className="character-rel-head">
                            <button
                              type="button"
                              className="character-rel-name btn-text is-bright"
                              onClick={() => {
                                onSelectRelationship(rel.id);
                                onChangeSubView('graph');
                              }}
                            >
                              {otherName}
                            </button>
                            <span className="status-text">
                              {pick(rel.label)} ·{' '}
                              {getEpistemicLabel(messages, rel.epistemicStatus)}
                            </span>
                          </div>
                          <p className="character-rel-desc">{pick(rel.description)}</p>
                          {graphEdge && graphEdge.sources.length > 0 ? (
                            <div className="timeline-ref-links">
                              {graphEdge.sources.map((src) => (
                                <button
                                  key={`${rel.id}-${src.itemId}-${src.versionId}`}
                                  type="button"
                                  className="timeline-ref-link"
                                  onClick={() =>
                                    onOpenEvidenceVersion({
                                      itemId: src.itemId,
                                      versionId: src.versionId,
                                    })
                                  }
                                >
                                  {src.code} {src.versionId}
                                </button>
                              ))}
                            </div>
                          ) : null}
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

              {activeCharNotes.length > 0 ? (
                <section className="character-subsection">
                  <h4 className="reader-sub-heading">
                    {messages.relPlayerHypothesisTag}
                  </h4>
                  <ul className="character-rel-list">
                    {activeCharNotes.map((note) => (
                      <li key={note.id} className="character-rel-item is-hypothesis">
                        <div className="character-rel-head">
                          <span className="character-rel-name">{note.title}</span>
                          <span className="rel-epistemic-tag is-hypothesis">
                            {messages.notesPlayerTag}
                          </span>
                        </div>
                        {note.body ? (
                          <p className="character-rel-desc">{note.body}</p>
                        ) : null}
                        {onOpenNoteById ? (
                          <button
                            type="button"
                            className="btn-text"
                            onClick={() => onOpenNoteById(note.id)}
                          >
                            {messages.relDetailOpenNoteAction} →
                          </button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          ) : (
            <p className="stage-body">{messages.charactersEmpty}</p>
          )}
        </div>
      </div>
    </section>
  );
}
