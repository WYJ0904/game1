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

const ZOOM_STEPS = [1, 2, 3] as const;
type ZoomLevel = (typeof ZOOM_STEPS)[number];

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

function findClosestKeyframeIndex(
  keyframes: readonly { readonly timeSeconds: number | null }[],
  timeSeconds: number,
): number {
  let closest = 0;
  let minDiff = Infinity;
  for (let i = 0; i < keyframes.length; i++) {
    const t = keyframes[i]?.timeSeconds;
    if (t === null || t === undefined) continue;
    const diff = Math.abs(timeSeconds - t);
    if (diff < minDiff) {
      minDiff = diff;
      closest = i;
    }
  }
  return closest;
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

interface ZoomableFrameProps {
  readonly src: string;
  readonly alt: string;
  readonly zoomLevel: ZoomLevel;
  readonly testId: string;
  readonly onError: () => void;
}

function ZoomableFrame({ src, alt, zoomLevel, testId, onError }: ZoomableFrameProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const lastZoomRef = useRef<ZoomLevel>(1);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });

  const centerIfZoomChanged = (el: HTMLDivElement | null) => {
    if (!el || lastZoomRef.current === zoomLevel) return;
    lastZoomRef.current = zoomLevel;
    if (zoomLevel > 1) {
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
      el.scrollTop = Math.max(0, (el.scrollHeight - el.clientHeight) / 2);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (zoomLevel <= 1) return;
    const el = scrollRef.current;
    if (!el) return;
    dragRef.current = {
      active: true,
      startX: event.clientX,
      startY: event.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || zoomLevel <= 1) return;
    const el = scrollRef.current;
    if (!el) return;
    el.scrollLeft = dragRef.current.scrollLeft - (event.clientX - dragRef.current.startX);
    el.scrollTop = dragRef.current.scrollTop - (event.clientY - dragRef.current.startY);
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      ref={(node) => {
        scrollRef.current = node;
        centerIfZoomChanged(node);
      }}
      className={`cctv-zoom-scroll${zoomLevel > 1 ? ' is-zoomed' : ''}`}
      data-zoom={zoomLevel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="cctv-zoom-img"
        style={
          zoomLevel > 1 ? { width: `${zoomLevel * 100}%`, height: 'auto' } : undefined
        }
        data-testid={testId}
        onLoad={() => {
          const el = scrollRef.current;
          if (el && zoomLevel > 1) {
            el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
            el.scrollTop = Math.max(0, (el.scrollHeight - el.clientHeight) / 2);
          }
        }}
        onError={onError}
      />
    </div>
  );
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
  const isVideoMode = spec.mode === 'video';
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(spec.durationSeconds ?? 0);
  const [manualFrameIdx, setManualFrameIdx] = useState(0);
  const [zoomLevel, setZoomLevel] = useState<ZoomLevel>(1);
  const [mediaError, setMediaError] = useState(false);
  const [failedFrameSrcs, setFailedFrameSrcs] = useState<readonly string[]>([]);
  const [transcriptOpen, setTranscriptOpen] = useState(false);

  const feedLabel = spec.isHistorical
    ? messages.cctvFeedLabelHistorical
    : messages.cctvFeedLabelIncident;
  const modeLabel = isVideoMode
    ? messages.cctvModeVideoLabel
    : messages.cctvModeKeyframesLabel;
  const timestampLabel = spec.isHistorical
    ? messages.cctvTimestampHistorical
    : messages.cctvTimestampIncident;
  const durationDisclaimer = spec.isHistorical
    ? messages.cctvDurationDisclaimerHistorical
    : messages.cctvDurationDisclaimerIncident;

  const selectedFrameIdx =
    isVideoMode && !mediaError && zoomLevel === 1
      ? findClosestKeyframeIndex(spec.keyframes, currentTime)
      : manualFrameIdx;
  const activeFrame = spec.keyframes[selectedFrameIdx] ?? spec.keyframes[0]!;
  const showingZoomedImage = !isVideoMode || mediaError || zoomLevel > 1;
  const activeFrameFailed = failedFrameSrcs.includes(activeFrame.src);

  const handleTogglePlay = useCallback(() => {
    if (!isVideoMode || mediaError) return;
    if (zoomLevel > 1) {
      setZoomLevel(1);
    }
    const video = videoRef.current;
    if (!video) return;
    if (
      typeof video.canPlayType === 'function' &&
      video.canPlayType('video/mp4') === '' &&
      video.networkState === 3
    ) {
      setIsPlaying(false);
      setMediaError(true);
      setTranscriptOpen(true);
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
  }, [isVideoMode, mediaError, zoomLevel]);

  const handleReplay = useCallback(() => {
    if (!isVideoMode || mediaError) return;
    setZoomLevel(1);
    setCurrentTime(0);
    setManualFrameIdx(0);
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        setIsPlaying(false);
        setMediaError(true);
        setTranscriptOpen(true);
      });
    }
  }, [isVideoMode, mediaError]);

  const handleSeek = useCallback(
    (nextSeconds: number) => {
      if (!isVideoMode) return;
      const bounded = Math.max(0, Math.min(duration, nextSeconds));
      setCurrentTime(bounded);
      setManualFrameIdx(findClosestKeyframeIndex(spec.keyframes, bounded));
      const video = videoRef.current;
      if (video && !mediaError) {
        try {
          video.currentTime = bounded;
        } catch {
          // Ignore seek errors on unready media elements in test environments.
        }
      }
    },
    [duration, isVideoMode, mediaError, spec.keyframes],
  );

  const handleSelectKeyframe = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(spec.keyframes.length - 1, idx));
      const kf = spec.keyframes[clamped];
      if (!kf) return;
      setManualFrameIdx(clamped);
      if (isVideoMode && kf.timeSeconds !== null) {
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
      }
    },
    [isVideoMode, mediaError, spec.keyframes],
  );

  const handleZoomIn = useCallback(() => {
    if (isVideoMode) {
      const video = videoRef.current;
      if (video && !video.paused) {
        video.pause();
        setIsPlaying(false);
      }
      if (zoomLevel === 1) {
        setManualFrameIdx(findClosestKeyframeIndex(spec.keyframes, currentTime));
      }
    }
    setZoomLevel((prev) => {
      const idx = ZOOM_STEPS.indexOf(prev);
      return ZOOM_STEPS[Math.min(ZOOM_STEPS.length - 1, idx + 1)] ?? 3;
    });
  }, [currentTime, isVideoMode, spec.keyframes, zoomLevel]);

  const handleZoomOut = useCallback(() => {
    setZoomLevel((prev) => {
      const idx = ZOOM_STEPS.indexOf(prev);
      return ZOOM_STEPS[Math.max(0, idx - 1)] ?? 1;
    });
  }, []);

  const handleZoomReset = useCallback(() => {
    setZoomLevel(1);
  }, []);

  const handleMediaError = useCallback(() => {
    setMediaError(true);
    setIsPlaying(false);
    setTranscriptOpen(true);
  }, []);

  const handleFrameError = useCallback((src: string) => {
    setFailedFrameSrcs((prev) => (prev.includes(src) ? prev : [...prev, src]));
    setMediaError(true);
    setIsPlaying(false);
    setTranscriptOpen(true);
  }, []);

  return (
    <section
      className={`cctv-feed${isCompact ? ' is-compact' : ''}${isPinned ? ' is-pinned' : ''}`}
      aria-label={`${detail.item.code} ${feedLabel}`}
      data-testid={`cctv-feed-${feedId}`}
      data-mode={spec.mode}
      data-media-fallback={
        activeFrameFailed
          ? 'text'
          : mediaError
            ? isVideoMode
              ? 'keyframes'
              : 'text'
            : 'none'
      }
    >
      <div className="cctv-feed-head">
        <div className="cctv-feed-id-row">
          <span className="cctv-feed-code">{detail.item.code}</span>
          <span className="cctv-feed-label">{feedLabel}</span>
          <span className="cctv-mode-tag" data-testid={`cctv-mode-${feedId}`}>
            {modeLabel}
          </span>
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
        {showingZoomedImage ? (
          activeFrameFailed ? (
            <div
              className="cctv-media-unavailable"
              role="img"
              aria-label={pick(activeFrame.alt)}
              data-testid={`cctv-media-unavailable-${feedId}`}
            >
              <span className="cctv-media-unavailable-code">
                {detail.item.code} · {messages.cctvKeyframePrefix}{' '}
                {activeFrame.indexLabel}
              </span>
              <span className="cctv-media-unavailable-text">
                {isVideoMode
                  ? messages.cctvFallbackNotice
                  : messages.cctvKeyframeErrorNotice}
              </span>
            </div>
          ) : (
            <ZoomableFrame
              src={activeFrame.src}
              alt={pick(activeFrame.alt)}
              zoomLevel={zoomLevel}
              testId={
                mediaError ? `cctv-fallback-img-${feedId}` : `cctv-keyframe-img-${feedId}`
              }
              onError={() => handleFrameError(activeFrame.src)}
            />
          )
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
            {isVideoMode
              ? `${messages.cctvClipDurationLabel} ${formatClipTime(currentTime)} / ${formatClipTime(duration)}`
              : `${messages.cctvFrameCounterLabel} ${activeFrame.indexLabel} / ${String(spec.keyframes.length).padStart(2, '0')}`}
          </span>
          <span className="cctv-frame-tag">
            {zoomLevel > 1
              ? `${zoomLevel}×`
              : `${messages.cctvKeyframePrefix} ${activeFrame.indexLabel}`}
          </span>
        </div>
      </div>

      {mediaError ? (
        <p
          className="cctv-fallback-notice"
          role="status"
          data-testid={`cctv-fallback-notice-${feedId}`}
        >
          {isVideoMode ? messages.cctvFallbackNotice : messages.cctvKeyframeErrorNotice}
        </p>
      ) : null}

      <div className="cctv-controls">
        {isVideoMode ? (
          <>
            <div className="cctv-control-row">
              <div className="cctv-control-buttons">
                <button
                  type="button"
                  className="cctv-ctrl-btn"
                  onClick={handleTogglePlay}
                  aria-label={
                    isPlaying ? messages.cctvPauseAction : messages.cctvPlayAction
                  }
                  data-testid={`cctv-play-${feedId}`}
                >
                  {isPlaying ? <PauseIcon /> : <PlayIcon />}
                  <span>
                    {isPlaying ? messages.cctvPauseAction : messages.cctvPlayAction}
                  </span>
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

                {zoomLevel > 1 && !mediaError ? (
                  <button
                    type="button"
                    className="cctv-ctrl-btn"
                    onClick={handleZoomReset}
                    data-testid={`cctv-exit-zoom-${feedId}`}
                  >
                    {messages.cctvExitZoomInspectAction}
                  </button>
                ) : null}
              </div>

              <div className="cctv-zoom-controls">
                <button
                  type="button"
                  className="cctv-ctrl-btn"
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 1}
                  data-testid={`cctv-zoom-out-${feedId}`}
                >
                  {messages.cctvZoomOutAction}
                </button>
                <span
                  className="cctv-zoom-value"
                  data-testid={`cctv-zoom-value-${feedId}`}
                >
                  {zoomLevel}×
                </span>
                <button
                  type="button"
                  className="cctv-ctrl-btn"
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 3}
                  data-testid={`cctv-zoom-in-${feedId}`}
                >
                  {messages.cctvZoomInAction}
                </button>
                {zoomLevel > 1 ? (
                  <button
                    type="button"
                    className="cctv-ctrl-btn"
                    onClick={handleZoomReset}
                    data-testid={`cctv-zoom-reset-${feedId}`}
                  >
                    {messages.cctvZoomResetAction}
                  </button>
                ) : null}
              </div>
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
          </>
        ) : (
          <div className="cctv-control-row">
            <div className="cctv-control-buttons">
              <button
                type="button"
                className="cctv-ctrl-btn"
                onClick={() => handleSelectKeyframe(selectedFrameIdx - 1)}
                disabled={selectedFrameIdx <= 0}
                data-testid={`cctv-prev-${feedId}`}
              >
                ← {messages.cctvPrevFrameAction}
              </button>
              <span className="cctv-scrub-time" data-testid={`cctv-counter-${feedId}`}>
                {messages.cctvKeyframePrefix} {activeFrame.indexLabel} /{' '}
                {String(spec.keyframes.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                className="cctv-ctrl-btn"
                onClick={() => handleSelectKeyframe(selectedFrameIdx + 1)}
                disabled={selectedFrameIdx >= spec.keyframes.length - 1}
                data-testid={`cctv-next-${feedId}`}
              >
                {messages.cctvNextFrameAction} →
              </button>
            </div>

            <div className="cctv-zoom-controls">
              <button
                type="button"
                className="cctv-ctrl-btn"
                onClick={handleZoomOut}
                disabled={zoomLevel <= 1}
                data-testid={`cctv-zoom-out-${feedId}`}
              >
                {messages.cctvZoomOutAction}
              </button>
              <span className="cctv-zoom-value" data-testid={`cctv-zoom-value-${feedId}`}>
                {zoomLevel}×
              </span>
              <button
                type="button"
                className="cctv-ctrl-btn"
                onClick={handleZoomIn}
                disabled={zoomLevel >= 3}
                data-testid={`cctv-zoom-in-${feedId}`}
              >
                {messages.cctvZoomInAction}
              </button>
              {zoomLevel > 1 ? (
                <button
                  type="button"
                  className="cctv-ctrl-btn"
                  onClick={handleZoomReset}
                  data-testid={`cctv-zoom-reset-${feedId}`}
                >
                  {messages.cctvZoomResetAction}
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>

      <p className="cctv-duration-note">
        {durationDisclaimer}
        {zoomLevel > 1 ? ` ${messages.cctvZoomHint}` : ''}
      </p>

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
                <img
                  src={kf.src}
                  alt=""
                  className="cctv-kf-thumb"
                  loading="lazy"
                  decoding="async"
                />
                <span className="cctv-kf-label">
                  {messages.cctvKeyframePrefix} {kf.indexLabel}
                  {kf.timeSeconds !== null ? ` · ${formatClipTime(kf.timeSeconds)}` : ''}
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
