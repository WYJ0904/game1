import { SCENE_FLOORPLAN_MEDIA } from '@/app/recordMedia';
import type { EvidenceItemId } from '@/content';
import { useI18n } from '@/modules/i18n';

interface CrimeSceneFloorPlanProps {
  readonly activeItemId: EvidenceItemId;
  readonly onOpenItem: (itemId: EvidenceItemId) => void;
  readonly onOpenVictimProfile: () => void;
}

interface SceneZoneDescriptor {
  readonly id: string;
  readonly itemId: EvidenceItemId;
  readonly code: string;
  readonly title: string;
  readonly meta: string;
  readonly kind: 'fact' | 'hypothesis' | 'pending';
}

export function CrimeSceneFloorPlan({
  activeItemId,
  onOpenItem,
  onOpenVictimProfile,
}: CrimeSceneFloorPlanProps) {
  const { messages, pick } = useI18n();

  const zones: readonly SceneZoneDescriptor[] = [
    {
      id: 'zone-desk',
      itemId: 'E01-A',
      code: '01',
      title: messages.sceneZoneDeskTitle,
      meta: messages.sceneZoneDeskMeta,
      kind: 'fact',
    },
    {
      id: 'zone-glass',
      itemId: 'E01-B',
      code: '02',
      title: messages.sceneZoneGlassTitle,
      meta: messages.sceneZoneGlassMeta,
      kind: 'hypothesis',
    },
    {
      id: 'zone-position',
      itemId: 'E02-A',
      code: '03',
      title: messages.sceneZonePositionTitle,
      meta: messages.sceneZonePositionMeta,
      kind: 'fact',
    },
    {
      id: 'zone-elevator',
      itemId: 'E03-A',
      code: '04',
      title: messages.sceneZoneElevatorTitle,
      meta: messages.sceneZoneElevatorMeta,
      kind: 'pending',
    },
  ];

  return (
    <section
      className="scene-floorplan-block"
      aria-labelledby="scene-floorplan-heading"
      data-testid="crime-scene-floorplan"
    >
      <div className="scene-floorplan-head">
        <div>
          <h4 id="scene-floorplan-heading" className="reader-sub-heading">
            {messages.sceneDiagramHeading}
          </h4>
          <p className="scene-floorplan-tag">{messages.sceneDiagramTag}</p>
        </div>
        <button
          type="button"
          className="btn-text is-bright"
          onClick={onOpenVictimProfile}
        >
          {messages.sceneZoneVictimAction} →
        </button>
      </div>

      <div className="scene-floorplan-frame">
        <img
          src={SCENE_FLOORPLAN_MEDIA.src}
          alt={pick(SCENE_FLOORPLAN_MEDIA.alt)}
          className="scene-floorplan-img"
        />

        {/* Accessible positioned markers matching SVG schematic coordinates */}
        <button
          type="button"
          className={`scene-hotspot scene-hotspot--desk${activeItemId === 'E01-A' ? ' is-active' : ''}`}
          aria-label={messages.sceneZoneDeskTitle}
          aria-pressed={activeItemId === 'E01-A'}
          onClick={() => onOpenItem('E01-A')}
          data-testid="hotspot-E01-A"
        >
          <span>01</span>
        </button>

        <button
          type="button"
          className={`scene-hotspot scene-hotspot--glass${activeItemId === 'E01-B' ? ' is-active' : ''}`}
          aria-label={messages.sceneZoneGlassTitle}
          aria-pressed={activeItemId === 'E01-B'}
          onClick={() => onOpenItem('E01-B')}
          data-testid="hotspot-E01-B"
        >
          <span>02</span>
        </button>

        <button
          type="button"
          className={`scene-hotspot scene-hotspot--position${activeItemId === 'E02-A' ? ' is-active' : ''}`}
          aria-label={messages.sceneZonePositionTitle}
          aria-pressed={activeItemId === 'E02-A'}
          onClick={() => onOpenItem('E02-A')}
          data-testid="hotspot-E02-A"
        >
          <span>03</span>
        </button>

        <button
          type="button"
          className={`scene-hotspot scene-hotspot--elevator${activeItemId === 'E03-A' ? ' is-active' : ''}`}
          aria-label={messages.sceneZoneElevatorTitle}
          aria-pressed={activeItemId === 'E03-A'}
          onClick={() => onOpenItem('E03-A')}
          data-testid="hotspot-E03-A"
        >
          <span>04</span>
        </button>
      </div>

      <div className="scene-legend-row" role="note">
        <span className="scene-legend-item">
          <span className="legend-mark legend-mark--schematic" aria-hidden="true" />
          {messages.sceneDiagramLegendSchematic}
        </span>
        <span className="scene-legend-item">
          <span className="legend-mark legend-mark--fact" aria-hidden="true" />
          {messages.sceneDiagramLegendFact}
        </span>
        <span className="scene-legend-item">
          <span className="legend-mark legend-mark--hypothesis" aria-hidden="true" />
          {messages.sceneDiagramLegendHypothesis}
        </span>
        <span className="scene-legend-item">
          <span className="legend-mark legend-mark--pending" aria-hidden="true" />
          {messages.sceneDiagramLegendPending}
        </span>
      </div>

      <div className="scene-zone-list">
        {zones.map((zone) => {
          const isActive = activeItemId === zone.itemId;
          return (
            <button
              key={zone.id}
              type="button"
              className={`scene-zone-row${isActive ? ' active' : ''} is-${zone.kind}`}
              onClick={() => onOpenItem(zone.itemId)}
              aria-pressed={isActive}
            >
              <span className="scene-zone-code">{zone.code}</span>
              <span className="scene-zone-text">
                <span className="scene-zone-title">{zone.title}</span>
                <span className="scene-zone-meta">{zone.meta}</span>
              </span>
              <span className="scene-zone-arrow" aria-hidden="true">
                →
              </span>
            </button>
          );
        })}
      </div>

      <p className="scene-floorplan-disclaimer">{messages.sceneDiagramDisclaimer}</p>
    </section>
  );
}
