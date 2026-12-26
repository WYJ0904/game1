import { useRef, useState, type MouseEvent } from 'react';
import { CCTV_CLIP_SPECS, type CctvFeedItemId } from '@/app/cctvMedia';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';

export interface SurveillanceObservationOption {
  readonly id: 'face_attire' | 'hand_wrist' | 'belongings' | 'cabin_time';
  readonly label: LocalizedText;
}

const SURVEILLANCE_OBSERVATIONS: readonly SurveillanceObservationOption[] = [
  {
    id: 'face_attire',
    label: { 'zh-CN': '帽檐压低 / 外套外观', 'en-US': 'Low cap / outerwear' },
  },
  {
    id: 'hand_wrist',
    label: {
      'zh-CN': '抬手 / 左腕动作细节',
      'en-US': 'Raised hand / left-wrist gesture',
    },
  },
  {
    id: 'belongings',
    label: { 'zh-CN': '随身物品 / 未携包袋', 'en-US': 'Carried items / no bag' },
  },
  {
    id: 'cabin_time',
    label: { 'zh-CN': '轿厢角度 / 时间记录', 'en-US': 'Cabin angle / clock note' },
  },
];

export interface FeedFinding {
  readonly feedId: CctvFeedItemId;
  readonly frameIndex: number;
  readonly indexLabel: string;
  readonly frameSrc: string;
  readonly timeSeconds: number | null;
  readonly obsId: SurveillanceObservationOption['id'];
  readonly obsLabel: LocalizedText;
  readonly markPoint?: { readonly x: number; readonly y: number };
}

interface HypothesisOption {
  readonly id: 'confirm_same' | 'working_link' | 'random_coincidence' | 'no_pattern';
  readonly label: LocalizedText;
  readonly sub: LocalizedText;
}

const HYPOTHESIS_OPTIONS: readonly HypothesisOption[] = [
  {
    id: 'working_link',
    label: {
      'zh-CN': '两人可能是同一人，先建立待验证假说',
      'en-US': 'Possible identity link — form a working hypothesis',
    },
    sub: {
      'zh-CN': '单凭肢体习惯不能直接定性，仍需结合行踪核实。',
      'en-US': 'A habit alone cannot confirm identity; corroborate with logs.',
    },
  },
  {
    id: 'confirm_same',
    label: {
      'zh-CN': '仅凭这处细节，就能直接确认是同一人',
      'en-US': 'Confirm they are definitely the same person',
    },
    sub: {
      'zh-CN': '跳过进一步行踪或证词核实，直接定论。',
      'en-US': 'Conclude identity immediately without further checks.',
    },
  },
  {
    id: 'random_coincidence',
    label: {
      'zh-CN': '只是两位不同访客的偶然重复',
      'en-US': 'Coincidental repeat between unrelated visitors',
    },
    sub: {
      'zh-CN': '暂不记录身份关联假说。',
      'en-US': 'Dismiss any link between the two visits.',
    },
  },
  {
    id: 'no_pattern',
    label: {
      'zh-CN': '两段影像里没有值得追查的相似细节',
      'en-US': 'No distinctive similarity worth pursuing',
    },
    sub: {
      'zh-CN': '保持现有结论不变。',
      'en-US': 'Leave the case unchanged.',
    },
  },
];

function formatSec(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function closestFrameIdx(
  keyframes: readonly { readonly timeSeconds: number | null }[],
  timeSeconds: number,
): number {
  let best = 0;
  let minDiff = Infinity;
  keyframes.forEach((kf, i) => {
    if (kf.timeSeconds === null) return;
    const d = Math.abs(kf.timeSeconds - timeSeconds);
    if (d < minDiff) {
      minDiff = d;
      best = i;
    }
  });
  return best;
}

function isGestureRelevantFinding(f: FeedFinding): boolean {
  if (f.obsId !== 'hand_wrist') return false;
  // If user dropped a spatial reticle mark, check generous frame + wrist/arm zone
  if (f.markPoint) {
    const onGestureFrame =
      f.frameIndex === 1 ||
      f.frameIndex === 2 ||
      (f.feedId === 'E03-A' &&
        f.timeSeconds !== null &&
        f.timeSeconds >= 1.8 &&
        f.timeSeconds <= 6.2);
    const inRegion =
      f.markPoint.x >= 0.3 &&
      f.markPoint.x <= 0.7 &&
      f.markPoint.y >= 0.32 &&
      f.markPoint.y <= 0.76;
    return onGestureFrame && inRegion;
  }
  // Accessible text-only equivalent observation
  return true;
}

interface MonitorPaneProps {
  readonly feedId: CctvFeedItemId;
  readonly finding: FeedFinding | null;
  readonly onSaveFinding: (finding: FeedFinding) => void;
  readonly onClearFinding: (feedId: CctvFeedItemId) => void;
}

function MonitorPane({
  feedId,
  finding,
  onSaveFinding,
  onClearFinding,
}: MonitorPaneProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';
  const spec = CCTV_CLIP_SPECS[feedId];
  const isVideo = spec.mode === 'video';
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(spec.durationSeconds ?? 8);
  const [manualIdx, setManualIdx] = useState(0);
  const [zoom, setZoom] = useState<1 | 2 | 3>(1);
  const [markMode, setMarkMode] = useState(false);
  const [pendingMark, setPendingMark] = useState<{
    x: number;
    y: number;
    frameIndex: number;
    timeSeconds: number | null;
  } | null>(null);

  const activeIdx =
    isVideo && !videoError && zoom === 1
      ? closestFrameIdx(spec.keyframes, currentTime)
      : manualIdx;
  const activeFrame = spec.keyframes[activeIdx] ?? spec.keyframes[0]!;
  const effectiveTime = isVideo
    ? videoError || zoom > 1
      ? (activeFrame.timeSeconds ?? null)
      : currentTime
    : null;

  const togglePlay = () => {
    if (!isVideo || videoError) return;
    if (zoom > 1) setZoom(1);
    const v = videoRef.current;
    if (!v) return;
    if (v.paused || v.ended) {
      if (v.ended) v.currentTime = 0;
      const p = v.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          setIsPlaying(false);
          setVideoError(true);
        });
      }
    } else {
      v.pause();
    }
  };

  const selectFrame = (idx: number) => {
    const clamped = Math.max(0, Math.min(spec.keyframes.length - 1, idx));
    setManualIdx(clamped);
    const kf = spec.keyframes[clamped]!;
    if (isVideo && kf.timeSeconds !== null) {
      setCurrentTime(kf.timeSeconds);
      const v = videoRef.current;
      if (v && !videoError) {
        v.pause();
        setIsPlaying(false);
        try {
          v.currentTime = kf.timeSeconds;
        } catch {
          // ignore unready media seek
        }
      }
    }
  };

  const handleMarkClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return;
    const x = Math.max(
      0,
      Math.min(1, Number(((e.clientX - rect.left) / rect.width).toFixed(3))),
    );
    const y = Math.max(
      0,
      Math.min(1, Number(((e.clientY - rect.top) / rect.height).toFixed(3))),
    );
    if (isVideo && videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
    setPendingMark({ x, y, frameIndex: activeIdx, timeSeconds: effectiveTime });
  };

  const commitObservation = (obs: SurveillanceObservationOption) => {
    const useMark =
      pendingMark && pendingMark.frameIndex === activeIdx ? pendingMark : null;
    const fIdx = useMark ? useMark.frameIndex : activeIdx;
    const kf = spec.keyframes[fIdx] ?? activeFrame;
    onSaveFinding({
      feedId,
      frameIndex: fIdx,
      indexLabel: kf.indexLabel,
      frameSrc: kf.src,
      timeSeconds: useMark ? useMark.timeSeconds : effectiveTime,
      obsId: obs.id,
      obsLabel: obs.label,
      markPoint: useMark ? { x: useMark.x, y: useMark.y } : undefined,
    });
    setMarkMode(false);
    setPendingMark(null);
  };

  const activeReticle =
    pendingMark && pendingMark.frameIndex === activeIdx
      ? pendingMark
      : finding && finding.frameIndex === activeIdx && finding.markPoint
        ? finding.markPoint
        : null;

  const showImg = !isVideo || videoError || zoom > 1 || markMode;
  const timeHud = isVideo
    ? effectiveTime !== null
      ? `${isZh ? '约 21:10 片段' : '~21:10 clip'} · ${formatSec(effectiveTime)} / ${formatSec(duration)}`
      : `${isZh ? '帧' : '#'} ${activeFrame.indexLabel}`
    : `${isZh ? '历史关键帧 · 未记录时刻' : 'Historical still · time unrecorded'} · #${activeFrame.indexLabel}`;

  return (
    <article
      className={`vs-monitor${markMode ? ' is-marking' : ''}`}
      data-testid={`vs-monitor-${feedId}`}
    >
      <div className="vs-monitor-head">
        <div>
          <span className="vs-monitor-id">
            {feedId === 'E03-A'
              ? isZh
                ? '案发当晚监控 · E03-A'
                : 'Incident Night CCTV · E03-A'
              : isZh
                ? '历史监控关键帧 · E03-B'
                : 'Historical Keyframes · E03-B'}
          </span>
        </div>
        <span className="vs-monitor-meta">
          {feedId === 'E03-A'
            ? isZh
              ? '正式录像'
              : 'Video'
            : isZh
              ? '4 张静止帧 · 无录像'
              : '4 Stills · No Video'}
        </span>
      </div>

      <div className={`vs-viewport${markMode ? ' is-marking' : ''}`}>
        <div className="vs-zoom-wrap">
          <div
            className="vs-zoom-inner"
            style={{ transform: zoom > 1 ? `scale(${zoom})` : undefined }}
          >
            {showImg ? (
              <img
                src={activeFrame.src}
                alt={pick(activeFrame.alt)}
                className="vs-media-el"
                draggable={false}
                data-testid={`vs-frame-img-${feedId}`}
              />
            ) : (
              <video
                ref={videoRef}
                className="vs-media-el"
                src={spec.videoSrc}
                poster={spec.posterSrc}
                playsInline
                muted
                preload="metadata"
                data-testid={`vs-video-${feedId}`}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (Number.isFinite(d) && d > 0) setDuration(d);
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onError={() => {
                  setVideoError(true);
                  setIsPlaying(false);
                }}
              />
            )}

            {markMode ? (
              <div
                className="vs-mark-layer"
                role="button"
                tabIndex={0}
                aria-label={isZh ? `${feedId} 标记画面细节` : `Mark spot on ${feedId}`}
                data-testid={`vs-mark-layer-${feedId}`}
                onClick={handleMarkClick}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setPendingMark({
                      x: 0.5,
                      y: 0.55,
                      frameIndex: activeIdx,
                      timeSeconds: effectiveTime,
                    });
                  }
                }}
              />
            ) : null}

            {activeReticle ? (
              <span
                className="vs-reticle"
                style={{
                  left: `${activeReticle.x * 100}%`,
                  top: `${activeReticle.y * 100}%`,
                }}
                aria-hidden="true"
                data-testid={`vs-reticle-${feedId}`}
              />
            ) : null}
          </div>
        </div>

        <div className="vs-viewport-hud-top">
          <span>{spec.cameraCode}</span>
          <span>
            {isZh ? `帧 ${activeFrame.indexLabel}` : `Frame ${activeFrame.indexLabel}`}
            {zoom > 1 ? ` · ${zoom}×` : ''}
          </span>
        </div>
        <div className="vs-viewport-hud-bottom">
          <span>{timeHud}</span>
          <span>
            {markMode ? (isZh ? '点击画面标出位置' : 'Click frame to mark') : ''}
          </span>
        </div>
      </div>

      <div className="vs-controls">
        <div className="vs-ctrl-row">
          <div className="vs-ctrl-group">
            {isVideo && !videoError ? (
              <button
                type="button"
                className="vs-ctrl-btn"
                onClick={togglePlay}
                data-testid={`vs-play-${feedId}`}
              >
                {isPlaying ? (isZh ? '暂停' : 'Pause') : isZh ? '播放' : 'Play'}
              </button>
            ) : null}
            {spec.keyframes.map((kf, idx) => (
              <button
                key={kf.id}
                type="button"
                className={`vs-ctrl-btn${activeIdx === idx ? ' is-active' : ''}`}
                data-testid={`vs-kf-${feedId}-${kf.indexLabel}`}
                onClick={() => selectFrame(idx)}
              >
                {kf.indexLabel}
                {kf.timeSeconds !== null ? ` · ${formatSec(kf.timeSeconds)}` : ''}
              </button>
            ))}
          </div>

          <div className="vs-ctrl-group">
            <button
              type="button"
              className="vs-ctrl-btn"
              data-testid={`vs-zoom-${feedId}`}
              onClick={() => setZoom((z) => (z === 1 ? 2 : z === 2 ? 3 : 1))}
            >
              {zoom === 3 ? '1×' : `${zoom + 1}×`}
            </button>
            <button
              type="button"
              className={`vs-ctrl-btn${markMode ? ' is-mark-on' : ''}`}
              data-testid={`vs-mark-toggle-${feedId}`}
              onClick={() => {
                if (isVideo && videoRef.current && !videoRef.current.paused) {
                  videoRef.current.pause();
                  setIsPlaying(false);
                }
                setMarkMode((m) => !m);
              }}
            >
              {markMode
                ? isZh
                  ? '取消标记'
                  : 'Cancel'
                : isZh
                  ? '标记细节'
                  : 'Mark Spot'}
            </button>
          </div>
        </div>

        {isVideo && !videoError ? (
          <input
            type="range"
            min={0}
            max={duration}
            step={0.1}
            value={Math.min(currentTime, duration)}
            className="vs-scrub"
            aria-label={`${feedId} scrubber`}
            onChange={(e) => {
              const t = Number(e.target.value);
              setCurrentTime(t);
              setManualIdx(closestFrameIdx(spec.keyframes, t));
              if (videoRef.current) {
                try {
                  videoRef.current.currentTime = t;
                } catch {
                  // ignore
                }
              }
            }}
          />
        ) : null}
      </div>

      {/* Inline observation picker: opens automatically after clicking frame, or via accessible toggle */}
      <div className="vs-obs-panel">
        <div className="vs-obs-head">
          <span>
            {pendingMark && pendingMark.frameIndex === activeIdx
              ? isZh
                ? `已标出帧 ${activeFrame.indexLabel} · 你注意到了什么？`
                : `Spot marked on #${activeFrame.indexLabel} — what did you notice?`
              : isZh
                ? '记录观察（可先标画面，也可直接选择）'
                : 'Log observation (mark frame or choose directly)'}
          </span>
          {finding ? (
            <button
              type="button"
              className="btn-text"
              onClick={() => onClearFinding(feedId)}
            >
              {isZh ? '清除' : 'Clear'}
            </button>
          ) : null}
        </div>
        <div className="vs-obs-grid">
          {SURVEILLANCE_OBSERVATIONS.map((opt) => {
            const active = finding?.obsId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`vs-obs-btn${active ? ' is-picked' : ''}`}
                data-testid={`vs-obs-${feedId}-${opt.id}`}
                onClick={() => commitObservation(opt)}
              >
                {active ? '■ ' : '□ '}
                {pick(opt.label)}
              </button>
            );
          })}
        </div>
      </div>
    </article>
  );
}

export interface ElevatorInvestigationSceneProps {
  readonly resolvedT01: boolean;
  readonly onResolveT01: () => void;
  readonly onProceedToInterrogation: () => void;
}

export function ElevatorInvestigationScene({
  resolvedT01,
  onResolveT01,
  onProceedToInterrogation,
}: ElevatorInvestigationSceneProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const [findingA, setFindingA] = useState<FeedFinding | null>(null);
  const [findingB, setFindingB] = useState<FeedFinding | null>(null);
  const [hypothesisOpen, setHypothesisOpen] = useState(false);
  const [selectedHyp, setSelectedHyp] = useState<HypothesisOption['id'] | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const readyToForm = findingA !== null && findingB !== null;

  const handleConfirmHypothesis = () => {
    if (!findingA || !findingB || !selectedHyp) return;

    if (selectedHyp === 'confirm_same') {
      setFeedback({
        ok: false,
        text: isZh
          ? '单凭行为或外观相似不能直接定性身份。更审慎的做法是先建立待验证假说，再去核实客观行踪。'
          : 'A single gesture or look cannot confirm identity directly. Form a working hypothesis first, then corroborate.',
      });
      return;
    }

    if (selectedHyp === 'random_coincidence' || selectedHyp === 'no_pattern') {
      setFeedback({
        ok: false,
        text: isZh
          ? '再对照一下两位来访者进入轿厢后的连续动作，是否真的没有任何值得注意的共同细节？'
          : 'Re-check how each visitor moves inside the elevator. Are you sure nothing stands out?',
      });
      return;
    }

    // Selected 'working_link': verify both observations actually captured the relevant gesture!
    const okA = isGestureRelevantFinding(findingA);
    const okB = isGestureRelevantFinding(findingB);
    if (!okA || !okB) {
      setFeedback({
        ok: false,
        text: isZh
          ? '仅凭衣着、随身物品或笼统画面位置，还不足以支撑这份假说。试着留意人物在关键帧里的具体动作细节。'
          : 'Attire, belongings, or an unrelated spot alone cannot back this hypothesis. Check specific movements across the frames.',
      });
      return;
    }

    onResolveT01();
    setHypothesisOpen(false);
    setFeedback({
      ok: true,
      text: isZh
        ? '已建立待验证身份假说：单凭习惯动作仍不足以确认身份，必须进一步询问伴侣并核实当晚行踪。'
        : 'Working identity hypothesis recorded. Proceed to question Robin Hale and verify evening whereabouts.',
    });
  };

  return (
    <div className="vs-scene" data-testid="vs-elevator-scene">
      <div className="vs-scene-head">
        <div>
          <p className="vs-scene-kicker">
            {isZh ? '01 · 电梯监控调查' : '01 · ELEVATOR SURVEILLANCE'}
          </p>
          <h1 className="vs-scene-title">
            {isZh
              ? '对比两份影像：陌生访客身上有什么值得追查的细节？'
              : 'Compare both feeds: what detail connects the elevator visitors?'}
          </h1>
        </div>
      </div>

      {!findingA && !findingB && !resolvedT01 ? (
        <p className="vs-micro-hint">
          {isZh
            ? '播放或切换帧 → 点「标记细节」标出画面位置 → 选出你看到的观察。'
            : 'Play or step frames → tap Mark Spot → choose what you observed.'}
        </p>
      ) : null}

      <div className="vs-cctv-grid">
        <MonitorPane
          feedId="E03-A"
          finding={findingA}
          onSaveFinding={(f) => {
            setFindingA(f);
            setFeedback(null);
          }}
          onClearFinding={() => setFindingA(null)}
        />
        <MonitorPane
          feedId="E03-B"
          finding={findingB}
          onSaveFinding={(f) => {
            setFindingB(f);
            setFeedback(null);
          }}
          onClearFinding={() => setFindingB(null)}
        />
      </div>

      {resolvedT01 ? (
        <div className="vs-transition-card" data-testid="vs-t01-done-card">
          <p className="vs-transition-tag">
            {isZh ? '发现 · 待验证假说已记录 (T01)' : 'HYPOTHESIS RECORDED (T01)'}
          </p>
          <h2 className="vs-transition-title">
            {isZh
              ? '两位外观不同的来访者，呈现出相同的腕部习惯动作'
              : 'Both visitors share the same unconscious wrist gesture'}
          </h2>
          <p className="vs-transition-body">
            {isZh
              ? '单一习惯动作仍不足以确认同一人。下一步：直接面对伴侣 Robin Hale，就当晚行踪展开询问。'
              : 'One habit cannot confirm identity alone. Next: question Robin Hale directly about that evening.'}
          </p>
          <button
            type="button"
            className="btn-cta"
            data-testid="vs-go-interrogation-btn"
            onClick={onProceedToInterrogation}
          >
            {isZh ? '进入伴侣询问室 →' : 'Question Robin Hale →'}
          </button>
        </div>
      ) : null}

      <div
        className="vs-bottom-bar"
        role="region"
        aria-label={isZh ? '现场观察条' : 'Observations'}
      >
        <div className="vs-bottom-inner">
          <div className="vs-finding-slots">
            {[
              { id: 'E03-A' as const, data: findingA },
              { id: 'E03-B' as const, data: findingB },
            ].map(({ id, data }) => (
              <div key={id} className={`vs-finding-slot${data ? ' is-filled' : ''}`}>
                {data ? (
                  <>
                    <img src={data.frameSrc} alt="" className="vs-slot-thumb" />
                    <div className="vs-slot-text">
                      <span className="vs-slot-meta">
                        {id} · {isZh ? `帧 ${data.indexLabel}` : `#${data.indexLabel}`}
                        {data.timeSeconds !== null
                          ? ` · ${formatSec(data.timeSeconds)}`
                          : ''}
                      </span>
                      <span className="vs-slot-label">{pick(data.obsLabel)}</span>
                    </div>
                  </>
                ) : (
                  <span className="vs-slot-meta">
                    {id} · {isZh ? '尚未记录观察' : 'No observation yet'}
                  </span>
                )}
              </div>
            ))}
          </div>

          {resolvedT01 ? (
            <button type="button" className="btn-cta" onClick={onProceedToInterrogation}>
              {isZh ? '前往伴侣询问 →' : 'To Interrogation →'}
            </button>
          ) : (
            <button
              type="button"
              className={`inv-dock-submit-btn${readyToForm ? ' is-ready' : ''}`}
              disabled={!readyToForm}
              data-testid="vs-form-hypothesis-btn"
              onClick={() => {
                setFeedback(null);
                setHypothesisOpen(true);
              }}
            >
              {isZh ? '形成调查假说 →' : 'Form Hypothesis →'}
            </button>
          )}
        </div>
      </div>

      {hypothesisOpen ? (
        <div className="inv-overlay-backdrop" role="dialog" aria-modal="true">
          <div className="inv-deduce-panel">
            <div className="inv-deduce-head">
              <h2 className="inv-deduce-title">
                {isZh
                  ? '根据两份画面，你的判断是？'
                  : 'What do you conclude from both feeds?'}
              </h2>
              <button
                type="button"
                className="btn-text"
                onClick={() => setHypothesisOpen(false)}
              >
                {isZh ? '关闭' : 'Close'}
              </button>
            </div>

            <div className="proposition-list">
              {HYPOTHESIS_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`proposition-option${selectedHyp === opt.id ? ' active' : ''}`}
                  data-testid={`vs-hyp-${opt.id}`}
                  onClick={() => {
                    setSelectedHyp(opt.id);
                    setFeedback(null);
                  }}
                >
                  <span className="proposition-option-label">{pick(opt.label)}</span>
                  <span className="proposition-option-desc">{pick(opt.sub)}</span>
                </button>
              ))}
            </div>

            {feedback ? (
              <div
                className={`vs-feedback-banner${feedback.ok ? ' is-ok' : ''}`}
                role="status"
                data-testid="vs-hyp-feedback"
              >
                <span>{feedback.text}</span>
              </div>
            ) : null}

            <div className="inv-deduce-footer">
              <span />
              <button
                type="button"
                className="btn-cta"
                disabled={!selectedHyp}
                data-testid="vs-confirm-hypothesis-btn"
                onClick={handleConfirmHypothesis}
              >
                {isZh ? '确认判断' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
