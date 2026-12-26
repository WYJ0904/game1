import { Link } from 'react-router-dom';
import { HERO_OPENING_MEDIA, getRecordMedia } from '@/app/recordMedia';
import { HOME_PUBLIC_METADATA } from '@/content/case001/publicPreview';
import { useAudio } from '@/modules/audio';
import { useI18n } from '@/modules/i18n';
import { useTelemetry } from '@/modules/telemetry';

export function HomePage({ classicOnly = false }: { classicOnly?: boolean }) {
  const { locale, messages, pick } = useI18n();
  const { playSfx } = useAudio();
  const { track, markCaseStart } = useTelemetry();
  const [featuredEntry, ...secondaryEntries] = HOME_PUBLIC_METADATA.previewItems;

  const handleStartCase = () => {
    markCaseStart();
    track({ name: 'case_start', stageCode: 'S1' });
    playSfx('transition');
  };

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
          <p className="cinema-subtitle">{pick(HOME_PUBLIC_METADATA.publicTitle)}</p>
          <p className="cinema-hook">{pick(HOME_PUBLIC_METADATA.publicHook)}</p>

          <div className="cinema-actions">
            <Link
              to={classicOnly ? '/workbench' : '/play'}
              className="btn-cta"
              onClick={handleStartCase}
            >
              {messages.homeStartAction}
            </Link>
            {!classicOnly && (
              <Link
                to="/workbench"
                className="btn-text is-bright"
                data-testid="classic-workbench"
                onClick={handleStartCase}
              >
                {locale === 'zh-CN' ? '经典工作台' : 'Classic workbench'}
              </Link>
            )}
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
              const media = getRecordMedia(featuredEntry.id);
              return (
                <Link
                  to="/workbench"
                  state={{ selectItemId: featuredEntry.id, skipOpening: true }}
                  className="archive-plate-link"
                >
                  <div className="archive-plate-frame is-featured">
                    <img
                      src={media.src}
                      alt={pick(media.alt)}
                      className="archive-plate-img"
                      loading="lazy"
                      decoding="async"
                      fetchPriority="low"
                    />
                  </div>
                  <div className="archive-plate-caption">
                    <h3 className="archive-plate-title">{pick(featuredEntry.title)}</h3>
                    <span className="archive-plate-meta">
                      {featuredEntry.code} · {featuredEntry.recordedAt}
                    </span>
                  </div>
                  <p className="archive-plate-source">{pick(featuredEntry.source)}</p>
                </Link>
              );
            })()}

            <div className="plates-secondary-stack">
              {secondaryEntries.map((entry) => {
                const media = getRecordMedia(entry.id);
                return (
                  <Link
                    key={entry.id}
                    to="/workbench"
                    state={{ selectItemId: entry.id, skipOpening: true }}
                    className="archive-plate-link"
                  >
                    <div className="archive-plate-frame">
                      <img
                        src={media.src}
                        alt={pick(media.alt)}
                        className="archive-plate-img"
                        loading="lazy"
                        decoding="async"
                        fetchPriority="low"
                      />
                    </div>
                    <div className="archive-plate-caption">
                      <h3 className="archive-plate-title">{pick(entry.title)}</h3>
                      <span className="archive-plate-meta">
                        {entry.code} · {entry.recordedAt}
                      </span>
                    </div>
                    <p className="archive-plate-source">{pick(entry.source)}</p>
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
            <p className="scope-statement">{pick(HOME_PUBLIC_METADATA.settingSummary)}</p>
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
