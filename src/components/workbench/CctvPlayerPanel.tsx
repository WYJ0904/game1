import { useCallback, useRef, useState } from 'react';
import { CCTV_CLIP_SPECS, type CctvFeedItemId } from '@/app/cctvMedia';
import type { EvidenceItemId, EvidenceVersion, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';
import {
  sanitizePlayerText,
  type PinnedEvidenceItem,
  type VisibleEvidenceItemView,
} from '@/modules/workbench';
import { getEpistemicClass, getEpistemicLabel } from './labels';

interface CctvFeedPlayerProps {
  readonly feedId: CctvFeedItemId;
  readonly detail: VisibleEvidenceItemView;
  readonly version: EvidenceVersion;
  readonly isPinned: boolean;
  readonly isCompact?: boolean;
  readonly onTogglePin: (itemId: EvidenceItemId, versionId: EvidenceVersionId) => void;
}

function formatClipTime(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function PlayIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <polygon points="2,1 11,6 2,11" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <rect x="2" y="1" width="3" height="10" fill="currentColor" />
      <rect x="7" y="1" width="3" height="10" fill="currentColor" />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M10 6a4 4 0 1 1-1.2-2.85M10 1.5v2.7H7.3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

function findClosestKeyframeIndex(
  keyframes: readonly { readonly timeSeconds: number }[],
  timeSeconds: number,
): number {
  let closest = 0;
  let minDiff = Infinity;
  for (let i = 0; i < keyframes.length; i++) {
    const kf = keyframes[i]!;
    const diff = Math.abs(timeSeconds - kf.timeSeconds);
    if (diff < minDiff) {
      minDiff = diff;
      closest = i;
    }
  }
  return closest;
}

function CctvFeedPlayer({
  feedId,
  detail,
  version,
  isPinned,
  isCompact = false,
  onTogglePin,
}: CctvFeedPlayerProps) {
  const { messages, pick } = useI18n();
  const spec = CCTV_CLIP_SPECS[feedId];
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(spec.durationSeconds);
  const [mediaError, setMediaError] = useState(!spec.mediaAvailable);
  const [transcriptOpen, setTranscriptOpen] = useState(!spec.mediaAvailable);

  const feedLabel = spec.isHistorical
    ? messages.cctvFeedLabelHistorical
    : messages.cctvFeedLabelIncident;
  const timestampLabel = spec.isHistorical
    ? messages.cctvTimestampHistorical
    : messages.cctvTimestampIncident;
  const durationDisclaimer = spec.isHistorical
    ? messages.cctvDurationDisclaimerHistorical
    : messages.cctvDurationDisclaimerIncident;

  const selectedFrameIdx = findClosestKeyframeIndex(spec.keyframes, currentTime);
  const activeFrame = spec.keyframes[selectedFrameIdx] ?? spec.keyframes[0]!;

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (mediaError || !video) {
      const nextIdx = (selectedFrameIdx + 1) % spec.keyframes.length;
      const nextKf = spec.keyframes[nextIdx];
      if (nextKf) setCurrentTime(nextKf.timeSeconds);
      return;
    }
    if (video.paused || video.ended) {
      if (video.ended) {
        video.currentTime = 0;
        setCurrentTime(0);
      }
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setIsPlaying(false);
          setMediaError(true);
          setTranscriptOpen(true);
        });
      }
    } else {
      video.pause();
    }
  }, [mediaError, selectedFrameIdx, spec.keyframes]);

  const handleReplay = useCallback(() => {
    const video = videoRef.current;
    setCurrentTime(0);
    if (mediaError || !video) return;
    video.currentTime = 0;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setIsPlaying(false);
        setMediaError(true);
        setTranscriptOpen(true);
      });
    }
  }, [mediaError]);

  const handleSeek = useCallback(
    (nextSeconds: number) => {
      const bounded = Math.max(0, Math.min(duration, nextSeconds));
      setCurrentTime(bounded);
      const video = videoRef.current;
      if (video && !mediaError) {
        try {
          video.currentTime = bounded;
        } catch {
          // Ignore seek errors on unready media elements in test environments.
        }
      }
    },
    [duration, mediaError],
  );

  const handleSelectKeyframe = useCallback(
    (idx: number) => {
      const kf = spec.keyframes[idx];
      if (!kf) return;
      setCurrentTime(kf.timeSeconds);
      const video = videoRef.current;
      if (video && !mediaError) {
        video.pause();
        setIsPlaying(false);
        try {
          video.currentTime = kf.timeSeconds;
        } catch {
          // Ignore seek errors if metadata has not loaded yet.
        }
      }
    },
    [mediaError, spec.keyframes],
  );

  const handleMediaError = useCallback(() => {
    setMediaError(true);
    setIsPlaying(false);
    setTranscriptOpen(true);
  }, []);

  return (
    <section
      className={`cctv-feed${isCompact ? ' is-compact' : ''}${isPinned ? ' is-pinned' : ''}`}
      aria-label={`${detail.item.code} ${feedLabel}`}
      data-testid={`cctv-feed-${feedId}`}
    >
      <div className="cctv-feed-head">
        <div className="cctv-feed-id-row">
          <span className="cctv-feed-code">{detail.item.code}</span>
          <span className="cctv-feed-label">{feedLabel}</span>
          {isPinned ? (
            <span className="cctv-feed-pinned-tag">{messages.recordPinnedTag}</span>
          ) : null}
        </div>
        <button
          type="button"
          className={`btn-text cctv-pin-btn${isPinned ? ' is-pinned' : ''}`}
          onClick={() => onTogglePin(detail.item.id, version.versionId)}
          data-testid={`cctv-pin-${feedId}`}
        >
          {isPinned ? messages.cctvUnpinFeedAction : messages.cctvPinFeedAction}
        </button>
      </div>

      <div className="cctv-viewport">
        {mediaError ? (
          <img
            src={activeFrame.src}
            alt={pick(activeFrame.alt)}
            className="cctv-media-el"
            data-testid={`cctv-fallback-img-${feedId}`}
          />
        ) : (
          <video
            ref={videoRef}
            className="cctv-media-el"
            src={spec.videoSrc}
            poster={spec.posterSrc}
            playsInline
            muted
            preload="metadata"
            aria-label={`${detail.item.code} · ${timestampLabel}`}
            data-testid={`cctv-video-${feedId}`}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            onLoadedMetadata={(event) => {
              const d = event.currentTarget.duration;
              if (Number.isFinite(d) && d > 0) setDuration(d);
            }}
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
            onError={handleMediaError}
          />
        )}

        <div className="cctv-overlay-top" aria-hidden="true">
          <span className="cctv-cam-tag">{spec.cameraCode}</span>
          <span className="cctv-clock-tag">{timestampLabel}</span>
        </div>

        <div className="cctv-overlay-bottom" aria-hidden="true">
          <span className="cctv-clip-clock">
            {messages.cctvClipDurationLabel} {formatClipTime(currentTime)} /{' '}
            {formatClipTime(duration)}
          </span>
          <span className="cctv-frame-tag">
            {messages.cctvKeyframePrefix} {activeFrame.indexLabel}
          </span>
        </div>
      </div>

      {mediaError ? (
        <p
          className="cctv-fallback-notice"
          role="status"
          data-testid={`cctv-fallback-notice-${feedId}`}
        >
          {spec.mediaAvailable
            ? messages.cctvFallbackNotice
            : messages.cctvPendingRegenNotice}
        </p>
      ) : null}

      <div className="cctv-controls">
        <div className="cctv-control-buttons">
          <button
            type="button"
            className="cctv-ctrl-btn"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? messages.cctvPauseAction : messages.cctvPlayAction}
            data-testid={`cctv-play-${feedId}`}
          >
            {isPlaying ? <PauseIcon /> : <PlayIcon />}
            <span>{isPlaying ? messages.cctvPauseAction : messages.cctvPlayAction}</span>
          </button>

          <button
            type="button"
            className="cctv-ctrl-btn"
            onClick={handleReplay}
            aria-label={messages.cctvReplayAction}
            data-testid={`cctv-replay-${feedId}`}
          >
            <ReplayIcon />
            <span>{messages.cctvReplayAction}</span>
          </button>
        </div>

        <div className="cctv-scrub-wrap">
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={Math.min(currentTime, duration)}
            onChange={(event) => handleSeek(Number(event.target.value))}
            aria-label={`${detail.item.code} ${messages.cctvSeekLabel}`}
            className="cctv-scrub"
            data-testid={`cctv-seek-${feedId}`}
          />
          <span className="cctv-scrub-time">
            {formatClipTime(currentTime)} / {formatClipTime(duration)}
          </span>
        </div>
      </div>

      <p className="cctv-duration-note">{durationDisclaimer}</p>

      <div className="cctv-keyframes" aria-label={messages.cctvKeyframesHeading}>
        <span className="cctv-kf-heading">{messages.cctvKeyframesHeading}</span>
        <div className="cctv-kf-strip">
          {spec.keyframes.map((kf, idx) => {
            const active = idx === selectedFrameIdx;
            return (
              <button
                key={kf.id}
                type="button"
                className={`cctv-kf-btn${active ? ' is-active' : ''}`}
                aria-pressed={active}
                onClick={() => handleSelectKeyframe(idx)}
                data-testid={`cctv-kf-${feedId}-${kf.indexLabel}`}
              >
                <img src={kf.src} alt="" className="cctv-kf-thumb" />
                <span className="cctv-kf-label">
                  {messages.cctvKeyframePrefix} {kf.indexLabel} ·{' '}
                  {formatClipTime(kf.timeSeconds)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="cctv-transcript-block">
        <button
          type="button"
          className="btn-text cctv-transcript-toggle"
          aria-expanded={transcriptOpen}
          onClick={() => setTranscriptOpen((open) => !open)}
          data-testid={`cctv-transcript-toggle-${feedId}`}
        >
          {transcriptOpen
            ? messages.cctvTranscriptHideAction
            : messages.cctvTranscriptShowAction}
        </button>

        {transcriptOpen ? (
          <div
            className="cctv-transcript-body"
            data-testid={`cctv-transcript-body-${feedId}`}
          >
            <p className="cctv-transcript-note">{messages.cctvTranscriptNotice}</p>
            <div
              className={`epistemic-line ${getEpistemicClass(version.epistemicStatus)}`}
            >
              <span className="epistemic-label">
                {messages.readerEpistemicLabel}:{' '}
                <strong>{getEpistemicLabel(messages, version.epistemicStatus)}</strong>
              </span>
              <span className="epistemic-time">
                {messages.readerTimeLabel}: {version.recordedAt}
              </span>
            </div>
            <p className="stage-summary">{pick(version.summary)}</p>
            <p className="stage-body">{pick(version.body)}</p>
            <table className="stage-fields">
              <tbody>
                <tr>
                  <th scope="row">{messages.readerSourceLabel}</th>
                  <td>{pick(detail.item.source)}</td>
                </tr>
                <tr>
                  <th scope="row">{messages.readerTimeLabel}</th>
                  <td>{version.recordedAt}</td>
                </tr>
                {version.keyFields.map((field) => (
                  <tr key={field.label['en-US']}>
                    <th scope="row">{pick(field.label)}</th>
                    <td>{sanitizePlayerText(pick(field.value))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </section>
  );
}

interface CctvPlayerPanelProps {
  readonly activeFeedId: CctvFeedItemId;
  readonly detailA: VisibleEvidenceItemView | null;
  readonly versionA: EvidenceVersion | null;
  readonly detailB: VisibleEvidenceItemView | null;
  readonly versionB: EvidenceVersion | null;
  readonly pinnedItems: readonly PinnedEvidenceItem[];
  readonly onTogglePin: (itemId: EvidenceItemId, versionId: EvidenceVersionId) => void;
  readonly onOpenClockLog: () => void;
}

export function CctvPlayerPanel({
  activeFeedId,
  detailA,
  versionA,
  detailB,
  versionB,
  pinnedItems,
  onTogglePin,
  onOpenClockLog,
}: CctvPlayerPanelProps) {
  const { messages } = useI18n();
  const [compareMode, setCompareMode] = useState(false);
  const [mobileCompareFeed, setMobileCompareFeed] =
    useState<CctvFeedItemId>(activeFeedId);

  const handleToggleCompareMode = () => {
    setCompareMode((prev) => {
      const next = !prev;
      if (next) setMobileCompareFeed(activeFeedId);
      return next;
    });
  };

  const canCompare =
    detailA !== null && versionA !== null && detailB !== null && versionB !== null;

  const isPinnedA = pinnedItems.some((p) => p.itemId === 'E03-A');
  const isPinnedB = pinnedItems.some((p) => p.itemId === 'E03-B');

  const showDual = compareMode && canCompare;

  return (
    <div className="cctv-panel" data-testid="cctv-player-panel">
      <div className="cctv-toolbar">
        {canCompare ? (
          <button
            type="button"
            className={`btn-outline cctv-compare-toggle${showDual ? ' is-active' : ''}`}
            aria-pressed={showDual}
            onClick={handleToggleCompareMode}
            data-testid="cctv-compare-toggle"
          >
            {showDual ? messages.cctvExitCompareAction : messages.cctvOpenCompareAction}
          </button>
        ) : null}

        <button
          type="button"
          className="btn-text is-bright"
          onClick={onOpenClockLog}
          data-testid="cctv-open-log-btn"
        >
          {messages.cctvOpenLogAction} →
        </button>
      </div>

      {showDual ? (
        <>
          <div
            className="cctv-mobile-switch"
            role="tablist"
            aria-label={messages.cctvOpenCompareAction}
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileCompareFeed === 'E03-A'}
              className={`cctv-mobile-tab${mobileCompareFeed === 'E03-A' ? ' is-active' : ''}`}
              onClick={() => setMobileCompareFeed('E03-A')}
              data-testid="cctv-mobile-tab-E03-A"
            >
              {messages.cctvCompareSwitchToA}
              {isPinnedA ? ` · ${messages.recordPinnedTag}` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileCompareFeed === 'E03-B'}
              className={`cctv-mobile-tab${mobileCompareFeed === 'E03-B' ? ' is-active' : ''}`}
              onClick={() => setMobileCompareFeed('E03-B')}
              data-testid="cctv-mobile-tab-E03-B"
            >
              {messages.cctvCompareSwitchToB}
              {isPinnedB ? ` · ${messages.recordPinnedTag}` : ''}
            </button>
          </div>

          <div
            className="cctv-compare-grid"
            data-mobile-feed={mobileCompareFeed}
            data-testid="cctv-compare-grid"
          >
            <div className="cctv-compare-col" data-feed-col="E03-A">
              <CctvFeedPlayer
                feedId="E03-A"
                detail={detailA}
                version={versionA}
                isPinned={isPinnedA}
                isCompact
                onTogglePin={onTogglePin}
              />
            </div>
            <div className="cctv-compare-col" data-feed-col="E03-B">
              <CctvFeedPlayer
                feedId="E03-B"
                detail={detailB}
                version={versionB}
                isPinned={isPinnedB}
                isCompact
                onTogglePin={onTogglePin}
              />
            </div>
          </div>
        </>
      ) : activeFeedId === 'E03-A' && detailA && versionA ? (
        <CctvFeedPlayer
          feedId="E03-A"
          detail={detailA}
          version={versionA}
          isPinned={isPinnedA}
          onTogglePin={onTogglePin}
        />
      ) : activeFeedId === 'E03-B' && detailB && versionB ? (
        <CctvFeedPlayer
          feedId="E03-B"
          detail={detailB}
          version={versionB}
          isPinned={isPinnedB}
          onTogglePin={onTogglePin}
        />
      ) : null}
    </div>
  );
}
