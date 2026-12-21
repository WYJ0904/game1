import { HERO_OPENING_MEDIA, MEDIA_CORRIDOR, MEDIA_DESK } from '@/app/recordMedia';
import { useI18n } from '@/modules/i18n';
import { OPENING_BEAT_COUNT } from '@/modules/workbench';

interface CaseOpeningSequenceProps {
  readonly activeBeat: number;
  readonly onChangeBeat: (beat: number) => void;
  readonly onComplete: () => void;
  readonly onSkip: () => void;
}

export function CaseOpeningSequence({
  activeBeat,
  onChangeBeat,
  onComplete,
  onSkip,
}: CaseOpeningSequenceProps) {
  const { messages, pick } = useI18n();

  const beats = [
    {
      indexLabel: '01',
      kicker: messages.openingBeat1Kicker,
      title: messages.openingBeat1Title,
      body: messages.openingBeat1Body,
      media: HERO_OPENING_MEDIA,
      objectives: null,
    },
    {
      indexLabel: '02',
      kicker: messages.openingBeat2Kicker,
      title: messages.openingBeat2Title,
      body: messages.openingBeat2Body,
      media: MEDIA_CORRIDOR,
      objectives: null,
    },
    {
      indexLabel: '03',
      kicker: messages.openingBeat3Kicker,
      title: messages.openingBeat3Title,
      body: messages.openingBeat3Body,
      media: MEDIA_DESK,
      objectives: [
        messages.openingObjective1,
        messages.openingObjective2,
        messages.openingObjective3,
      ],
    },
  ] as const;

  const safeIndex = Math.max(0, Math.min(OPENING_BEAT_COUNT - 1, activeBeat));
  const current = beats[safeIndex] ?? beats[0];
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === OPENING_BEAT_COUNT - 1;

  return (
    <section
      className="case-opening"
      aria-label={messages.openingAriaLabel}
      data-testid="case-opening-sequence"
      data-beat={safeIndex}
    >
      <img
        key={current.media.src}
        src={current.media.src}
        alt={pick(current.media.alt)}
        className="case-opening-media"
      />
      <div className="case-opening-scrim" aria-hidden="true" />

      <div className="case-opening-inner">
        <div className="case-opening-topbar">
          <div
            className="case-opening-progress"
            aria-label={messages.openingBeatCounterLabel}
          >
            <span className="case-opening-counter">
              {current.indexLabel} / 0{OPENING_BEAT_COUNT}
            </span>
            <div className="case-opening-ticks" role="tablist">
              {beats.map((beat, idx) => (
                <button
                  key={beat.indexLabel}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`${messages.openingBeatCounterLabel} ${beat.indexLabel}`}
                  className={`case-opening-tick${idx === safeIndex ? ' active' : ''}${idx < safeIndex ? ' is-passed' : ''}`}
                  onClick={() => onChangeBeat(idx)}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn-text case-opening-skip"
            onClick={onSkip}
            data-testid="opening-skip-btn"
          >
            {messages.openingSkipAction}
          </button>
        </div>

        <div key={safeIndex} className="case-opening-copy">
          <p className="case-opening-kicker">{current.kicker}</p>
          <h2 className="case-opening-title">{current.title}</h2>
          <p className="case-opening-body">{current.body}</p>

          {current.objectives ? (
            <ul className="case-opening-objectives">
              {current.objectives.map((item) => (
                <li key={item} className="case-opening-objective">
                  <span className="objective-marker" aria-hidden="true">
                    ·
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="case-opening-actions">
            <button
              type="button"
              className="btn-cta"
              onClick={() => {
                if (isLast) {
                  onComplete();
                } else {
                  onChangeBeat(safeIndex + 1);
                }
              }}
              data-testid={isLast ? 'opening-enter-btn' : 'opening-next-btn'}
            >
              {isLast ? messages.openingEnterSceneAction : messages.openingNextAction}
            </button>

            {!isFirst ? (
              <button
                type="button"
                className="btn-text case-opening-prev"
                onClick={() => onChangeBeat(safeIndex - 1)}
              >
                {messages.openingPrevAction}
              </button>
            ) : null}
          </div>
        </div>

        <div className="case-opening-footer">
          <span className="case-opening-mood-note">{messages.openingMoodPlateTag}</span>
        </div>
      </div>
    </section>
  );
}
