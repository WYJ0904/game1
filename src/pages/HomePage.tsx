import { Link } from 'react-router-dom';
import { HERO_OPENING_MEDIA, getRecordMedia } from '@/app/recordMedia';
import { DEMO_CONTENT_PACK } from '@/content';
import { useI18n } from '@/modules/i18n';

export function HomePage() {
  const { messages, pick } = useI18n();
  const [featuredRecord, ...secondaryRecords] = DEMO_CONTENT_PACK.records;

  return (
    <>
      <section className="cinema-hero" aria-labelledby="home-title">
        <img
          src={HERO_OPENING_MEDIA.src}
          alt={pick(HERO_OPENING_MEDIA.alt)}
          className="cinema-hero-media"
        />
        <div className="cinema-hero-scrim" aria-hidden="true" />

        <div className="cinema-hero-content">
          <p className="cinema-kicker">{messages.homeKicker}</p>
          <h1 id="home-title" className="cinema-title">
            {messages.homeTitle}
          </h1>
          <p className="cinema-subtitle">{messages.brandSubtitle}</p>
          <p className="cinema-hook">{messages.homeHook}</p>

          <div className="cinema-actions">
            <Link to="/workbench" className="btn-cta">
              {messages.homeStartAction}
            </Link>
          </div>

          <p className="cinema-guest-line">
            {messages.homeGuestNote} {messages.authDisabledHint}.
          </p>
        </div>
      </section>

      {featuredRecord ? (
        <section className="plates-band" aria-labelledby="plates-heading">
          <div className="band-header">
            <h2 id="plates-heading" className="band-label">
              {messages.recordListHeading}
            </h2>
            <Link to="/workbench" className="btn-text">
              {messages.navWorkbench}
            </Link>
          </div>

          <div className="plates-asymmetric-grid">
            {(() => {
              const media = getRecordMedia(featuredRecord.id);
              const firstVersion = featuredRecord.versions[0];
              return (
                <Link to="/workbench" className="archive-plate-link">
                  <div className="archive-plate-frame is-featured">
                    <img
                      src={media.src}
                      alt={pick(media.alt)}
                      className="archive-plate-img"
                    />
                  </div>
                  <div className="archive-plate-caption">
                    <h3 className="archive-plate-title">{pick(featuredRecord.title)}</h3>
                    <span className="archive-plate-meta">
                      {featuredRecord.code}
                      {firstVersion ? ` · ${firstVersion.recordedAt}` : ''}
                    </span>
                  </div>
                  <p className="archive-plate-source">{pick(featuredRecord.source)}</p>
                </Link>
              );
            })()}

            <div className="plates-secondary-stack">
              {secondaryRecords.map((record) => {
                const media = getRecordMedia(record.id);
                const firstVersion = record.versions[0];
                return (
                  <Link key={record.id} to="/workbench" className="archive-plate-link">
                    <div className="archive-plate-frame">
                      <img
                        src={media.src}
                        alt={pick(media.alt)}
                        className="archive-plate-img"
                      />
                    </div>
                    <div className="archive-plate-caption">
                      <h3 className="archive-plate-title">{pick(record.title)}</h3>
                      <span className="archive-plate-meta">
                        {record.code}
                        {firstVersion ? ` · ${firstVersion.recordedAt}` : ''}
                      </span>
                    </div>
                    <p className="archive-plate-source">{pick(record.source)}</p>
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
            <p className="scope-statement">{messages.homeScopeNote}</p>
          </div>
          <ul className="scope-meta-list">
            <li className="scope-meta-item">{messages.homeBoundaryI18n}</li>
            <li className="scope-meta-item">{messages.homeBoundaryDeduction}</li>
            <li className="scope-meta-item">{messages.homeBoundaryAuth}</li>
            <li className="scope-meta-item">{messages.homeBoundarySave}</li>
            <li className="scope-meta-item">{messages.homeBoundaryTelemetry}</li>
          </ul>
        </div>
      </section>
    </>
  );
}
