import { Link } from 'react-router-dom';
import { HERO_OPENING_MEDIA, getRecordMedia } from '@/app/recordMedia';
import { CASE_001_CONTENT_PACK, createInitialCaseProgress } from '@/content';
import { useI18n } from '@/modules/i18n';
import { getVisibleEvidenceItemDetail } from '@/modules/workbench';

const PUBLIC_PREVIEW_ITEM_IDS = ['E01-A', 'E02-A', 'E03-A'] as const;

export function HomePage() {
  const { messages, pick } = useI18n();
  const initialProgress = createInitialCaseProgress(CASE_001_CONTENT_PACK);

  const previewEntries = PUBLIC_PREVIEW_ITEM_IDS.map((itemId) =>
    getVisibleEvidenceItemDetail(CASE_001_CONTENT_PACK, initialProgress, itemId),
  ).filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const [featuredEntry, ...secondaryEntries] = previewEntries;

  return (
    <>
      <section className="cinema-hero" aria-labelledby="home-title">
        <img
          src={HERO_OPENING_MEDIA.src}
          alt={pick(HERO_OPENING_MEDIA.alt)}
          className="cinema-hero-media"
          decoding="async"
          fetchPriority="high"
        />
        <div className="cinema-hero-scrim" aria-hidden="true" />

        <div className="cinema-hero-content">
          <p className="cinema-kicker">{messages.homeKicker}</p>
          <h1 id="home-title" className="cinema-title">
            {messages.homeTitle}
          </h1>
          <p className="cinema-subtitle">
            {pick(CASE_001_CONTENT_PACK.metadata.publicTitle)}
          </p>
          <p className="cinema-hook">{pick(CASE_001_CONTENT_PACK.metadata.publicHook)}</p>

          <div className="cinema-actions">
            <Link to="/workbench" className="btn-cta">
              {messages.homeStartAction}
            </Link>
          </div>

          <p className="cinema-guest-line">{messages.homeGuestNote}</p>
        </div>
      </section>

      {featuredEntry ? (
        <section className="plates-band" aria-labelledby="plates-heading">
          <div className="band-header">
            <h2 id="plates-heading" className="band-label">
              {messages.homePlatesHeading}
            </h2>
            <Link to="/workbench" className="btn-text">
              {messages.homeEnterArchive}
            </Link>
          </div>

          <div className="plates-asymmetric-grid">
            {(() => {
              const media = getRecordMedia(featuredEntry.item.id);
              const firstVersion = featuredEntry.versions[0];
              return (
                <Link
                  to="/workbench"
                  state={{ selectItemId: featuredEntry.item.id, skipOpening: true }}
                  className="archive-plate-link"
                >
                  <div className="archive-plate-frame is-featured">
                    <img
                      src={media.src}
                      alt={pick(media.alt)}
                      className="archive-plate-img"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="archive-plate-caption">
                    <h3 className="archive-plate-title">
                      {pick(featuredEntry.item.title)}
                    </h3>
                    <span className="archive-plate-meta">
                      {featuredEntry.item.code}
                      {firstVersion ? ` · ${firstVersion.recordedAt}` : ''}
                    </span>
                  </div>
                  <p className="archive-plate-source">
                    {pick(featuredEntry.item.source)}
                  </p>
                </Link>
              );
            })()}

            <div className="plates-secondary-stack">
              {secondaryEntries.map((entry) => {
                const media = getRecordMedia(entry.item.id);
                const firstVersion = entry.versions[0];
                return (
                  <Link
                    key={entry.item.id}
                    to="/workbench"
                    state={{ selectItemId: entry.item.id, skipOpening: true }}
                    className="archive-plate-link"
                  >
                    <div className="archive-plate-frame">
                      <img
                        src={media.src}
                        alt={pick(media.alt)}
                        className="archive-plate-img"
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <div className="archive-plate-caption">
                      <h3 className="archive-plate-title">{pick(entry.item.title)}</h3>
                      <span className="archive-plate-meta">
                        {entry.item.code}
                        {firstVersion ? ` · ${firstVersion.recordedAt}` : ''}
                      </span>
                    </div>
                    <p className="archive-plate-source">{pick(entry.item.source)}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      <section className="scope-band" aria-labelledby="boundary-heading">
        <div className="scope-rule-row">
          <div>
            <h2 id="boundary-heading" className="zone-heading">
              {messages.homeBoundaryHeading}
            </h2>
            <p className="scope-statement">
              {pick(CASE_001_CONTENT_PACK.metadata.settingSummary)}
            </p>
          </div>
          <ul className="scope-meta-list">
            <li className="scope-meta-item">{messages.homeBoundaryGuest}</li>
            <li className="scope-meta-item">{messages.homeBoundaryI18n}</li>
            <li className="scope-meta-item">{messages.homeBoundaryVersioned}</li>
            <li className="scope-meta-item">{messages.homeBoundaryFiction}</li>
          </ul>
        </div>
      </section>
    </>
  );
}
