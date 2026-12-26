import { useRef, useState, type MouseEvent } from 'react';
import { CCTV_CLIP_SPECS, type CctvFeedItemId } from '@/app/cctvMedia';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';

type NeutralObsId =
  'face_angle' | 'attire_outline' | 'hand_wrist' | 'belongings' | 'door_stance';

interface NeutralObservationOption {
  readonly id: NeutralObsId;
  readonly label: LocalizedText;
}

/**
 * Neutral, equally plausible inspection categories — avoids telegraphing the answer.
 */
const OBSERVATION_OPTIONS: readonly NeutralObservationOption[] = [
  {
    id: 'face_angle',
    label: { 'zh-CN': '面部与帽檐角度', 'en-US': 'Face & cap angle' },
  },
  {
    id: 'attire_outline',
    label: { 'zh-CN': '外套与体型轮廓', 'en-US': 'Coat & silhouette' },
  },
  {
    id: 'hand_wrist',
    label: { 'zh-CN': '手部与腕部动作', 'en-US': 'Hand & wrist movement' },
  },
  {
    id: 'belongings',
    label: { 'zh-CN': '随身物品情况', 'en-US': 'Carried items' },
  },
  {
    id: 'door_stance',
    label: { 'zh-CN': '门框与站位姿态', 'en-US': 'Doorway & stance' },
  },
];

interface FeedObservation {
  readonly feedId: CctvFeedItemId;
  readonly frameIndex: number;
  readonly indexLabel: string;
  readonly frameSrc: string;
  readonly timeSeconds: number | null;
  readonly obsId: NeutralObsId;
  readonly obsLabel: LocalizedText;
  readonly markPoint?: { readonly x: number; readonly y: number };
}

interface HypothesisOption {
  readonly id: 'working_link' | 'confirm_same' | 'coincidence' | 'unrelated';
  readonly label: LocalizedText;
  readonly sub: LocalizedText;
}

const HYPOTHESIS_OPTIONS: readonly HypothesisOption[] = [
  {
    id: 'working_link',
    label: {
      'zh-CN': '两段影像可能存在身份联系，先记录为待验证假说',
      'en-US': 'Possible identity link — log as working hypothesis',
    },
    sub: {
      'zh-CN': '保留不确定性，须继续结合行踪日志与证词核实。',
      'en-US': 'Keep unconfirmed until corroborated by timing logs and testimony.',
    },
  },
  {
    id: 'confirm_same',
    label: {
      'zh-CN': '仅凭这处画面细节，可直接认定两人是同一人',
      'en-US': 'Confirm they are definitely the same person',
    },
    sub: {
      'zh-CN': '无需再查时间日志或当面质证。',
      'en-US': 'Conclude identity immediately without further checks.',
    },
  },
  {
    id: 'coincidence',
    label: {
      'zh-CN': '两段画面里的相似处只是不同访客的偶然巧合',
      'en-US': 'Coincidental repeat between unrelated visitors',
    },
    sub: {
      'zh-CN': '不建立身份关联假说。',
      'en-US': 'Do not record an identity-link hypothesis.',
    },
  },
  {
    id: 'unrelated',
    label: {
      'zh-CN': '没有观察到值得继续追查的共同特征',
      'en-US': 'No shared detail worth investigating',
    },
    sub: {
      'zh-CN': '维持现有调查判断。',
      'en-US': 'Leave current conclusions unchanged.',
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

function isRelevantGestureObservation(obs: FeedObservation): boolean {
  if (obs.obsId !== 'hand_wrist') return false;
  if (obs.markPoint) {
    const onGestureFrame =
      obs.frameIndex === 1 ||
      obs.frameIndex === 2 ||
      (obs.feedId === 'E03-A' &&
        obs.timeSeconds !== null &&
        obs.timeSeconds >= 1.8 &&
        obs.timeSeconds <= 6.2);
    const inRegion =
      obs.markPoint.x >= 0.28 &&
      obs.markPoint.x <= 0.72 &&
      obs.markPoint.y >= 0.3 &&
      obs.markPoint.y <= 0.78;
    return onGestureFrame && inRegion;
  }
  return true;
}

interface SurveillanceMonitorProps {
  readonly feedId: CctvFeedItemId;
  readonly finding: FeedObservation | null;
  readonly onSaveFinding: (finding: FeedObservation) => void;
  readonly onClearFinding: () => void;
}

function SurveillanceMonitor({
  feedId,
  finding,
  onSaveFinding,
  onClearFinding,
}: SurveillanceMonitorProps) {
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
    isVideo && isPlaying && !videoError && zoom === 1 && !markMode
      ? closestFrameIdx(spec.keyframes, currentTime)
      : manualIdx;
  const activeFrame = spec.keyframes[activeIdx] ?? spec.keyframes[0]!;
  const effectiveTime = isVideo
    ? !isPlaying || videoError || zoom > 1 || markMode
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

  const commitObservation = (obs: NeutralObservationOption) => {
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
      data-testid={`fh-monitor-${feedId}`}
    >
      <div className="vs-monitor-head">
        <span className="vs-monitor-id">
          {feedId === 'E03-A'
            ? isZh
              ? '案发当晚监控 · E03-A'
              : 'Incident Night CCTV · E03-A'
            : isZh
              ? '历史监控关键帧 · E03-B'
              : 'Historical Keyframes · E03-B'}
        </span>
        <span className="vs-monitor-meta">
          {feedId === 'E03-A'
            ? isZh
              ? '连续录像'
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
                data-testid={`fh-frame-img-${feedId}`}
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
                data-testid={`fh-video-${feedId}`}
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
                data-testid={`fh-mark-layer-${feedId}`}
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
                data-testid={`fh-reticle-${feedId}`}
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
                data-testid={`fh-play-${feedId}`}
              >
                {isPlaying ? (isZh ? '暂停' : 'Pause') : isZh ? '播放' : 'Play'}
              </button>
            ) : null}
            {spec.keyframes.map((kf, idx) => (
              <button
                key={kf.id}
                type="button"
                className={`vs-ctrl-btn${activeIdx === idx ? ' is-active' : ''}`}
                data-testid={`fh-kf-${feedId}-${kf.indexLabel}`}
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
              data-testid={`fh-zoom-${feedId}`}
              onClick={() => setZoom((z) => (z === 1 ? 2 : z === 2 ? 3 : 1))}
            >
              {zoom === 3 ? '1×' : `${zoom + 1}×`}
            </button>
            <button
              type="button"
              className={`vs-ctrl-btn${markMode ? ' is-mark-on' : ''}`}
              data-testid={`fh-mark-toggle-${feedId}`}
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

      <div className="vs-obs-panel">
        <div className="vs-obs-head">
          <span>
            {pendingMark && pendingMark.frameIndex === activeIdx
              ? isZh
                ? `已标记帧 ${activeFrame.indexLabel} · 记录你注意到的类别`
                : `Marked #${activeFrame.indexLabel} — classify what you noticed`
              : isZh
                ? '记录本路观察（可先标画面，也可直接归类）'
                : 'Log observation (mark frame or choose category)'}
          </span>
          {finding ? (
            <button type="button" className="btn-text" onClick={onClearFinding}>
              {isZh ? '清除' : 'Clear'}
            </button>
          ) : null}
        </div>
        <div className="fh-obs-grid">
          {OBSERVATION_OPTIONS.map((opt) => {
            const active = finding?.obsId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`vs-obs-btn${active ? ' is-picked' : ''}`}
                data-testid={`fh-obs-${feedId}-${opt.id}`}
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

export interface ElevatorSurveillanceActProps {
  readonly resolvedT01: boolean;
  readonly cctvLogSynced: boolean;
  readonly onResolveT01: () => void;
  readonly onSyncLog: () => void;
  readonly onProceedToInterrogation: () => void;
}

/**
 * Act 2: Official Elevator Surveillance Investigation (E03-A, E03-B, E03-C -> T01).
 * Keeps dual-feed playback, keyframe stepping, zoom & spatial mark from approved /prototype,
 * while removing leading answer hints and adding calibrated log collection (E03-C).
 */
export function ElevatorSurveillanceAct({
  resolvedT01,
  cctvLogSynced,
  onResolveT01,
  onSyncLog,
  onProceedToInterrogation,
}: ElevatorSurveillanceActProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const [findingA, setFindingA] = useState<FeedObservation | null>(null);
  const [findingB, setFindingB] = useState<FeedObservation | null>(null);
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
          ? '单凭影像中的局部特征不能直接认定同一人。审慎调查应先建立待验证假说，再去核实时间与证词。'
          : 'A single visual detail cannot confirm identity directly. Form a working hypothesis first, then corroborate.',
      });
      return;
    }

    if (selectedHyp === 'coincidence' || selectedHyp === 'unrelated') {
      setFeedback({
        ok: false,
        text: isZh
          ? '再逐帧对比两位访客跨入轿厢时的连续动作，确认是否真的没有值得记录的共同习惯。'
          : 'Re-check each visitor frame by frame as they enter the cabin before ruling out a link.',
      });
      return;
    }

    if (
      !isRelevantGestureObservation(findingA) ||
      !isRelevantGestureObservation(findingB)
    ) {
      setFeedback({
        ok: false,
        text: isZh
          ? '你目前记录的类别或标记位置还不足以支持这份身份联系假说。试着放大观察两人在进入轿厢时的具体细微动作。'
          : 'The logged category or mark spot alone does not back this hypothesis. Zoom in on subtle movements as each visitor enters.',
      });
      return;
    }

    onResolveT01();
    setHypothesisOpen(false);
    setFeedback({
      ok: true,
      text: isZh
        ? '已建立待验证身份假说（T01）：仍须结合校对时间日志与伴侣证词进一步核验。'
        : 'Working identity hypothesis recorded (T01). Corroborate with calibrated logs and partner testimony.',
    });
  };

  return (
    <section
      className="fh-scene"
      aria-label={isZh ? '电梯监控调查' : 'Elevator Surveillance Investigation'}
      data-testid="fh-cctv-act"
    >
      <div className="fh-scene-head">
        <div>
          <p className="fh-kicker">
            {isZh ? '02 · 电梯监控调查' : '02 · ELEVATOR SURVEILLANCE'}
          </p>
          <h1 className="fh-title">
            {isZh
              ? '并排观察两路影像，自主寻找值得追查的关联细节'
              : 'Examine both feeds side by side to form your own hypothesis'}
          </h1>
        </div>
      </div>

      <div className="vs-cctv-grid">
        <SurveillanceMonitor
          feedId="E03-A"
          finding={findingA}
          onSaveFinding={(f) => {
            setFindingA(f);
            setFeedback(null);
          }}
          onClearFinding={() => setFindingA(null)}
        />
        <SurveillanceMonitor
          feedId="E03-B"
          finding={findingB}
          onSaveFinding={(f) => {
            setFindingB(f);
            setFeedback(null);
          }}
          onClearFinding={() => setFindingB(null)}
        />
      </div>

      {/* E03-C Calibrated Clock Log Collection Console */}
      <div className="fh-log-console" data-testid="fh-cctv-log-console">
        <div className="fh-log-head">
          <div>
            <p className="fh-meta-label">
              {isZh ? 'E03-C · 电梯校对时间日志' : 'E03-C · CALIBRATED ELEVATOR LOG'}
            </p>
            <p className="fh-body">
              {cctvLogSynced
                ? isZh
                  ? '已同步至调查证据袋：统一校对时钟记录 21:10 上行，21:12—21:17 停留 CTO 办公层，21:17 离开。'
                  : 'Synced to evidence bag: ~21:10 ascent, 21:12–21:17 CTO floor stay, 21:17 exit (calibrated clock).'
                : isZh
                  ? '物业电梯控制系统保存了当晚的统一校对时间戳，可调取带入询问室核验不在场陈述。'
                  : 'The building controller stores calibrated incident-night timestamps. Sync them before interrogation.'}
            </p>
          </div>
          {cctvLogSynced ? (
            <span className="fh-done-mark" data-testid="fh-cctv-log-synced">
              {isZh ? '已收入证据袋' : 'Synced'}
            </span>
          ) : (
            <button
              type="button"
              className="btn-outline"
              data-testid="fh-sync-cctv-log-btn"
              onClick={onSyncLog}
            >
              {isZh ? '调取并同步时间日志' : 'Sync Clock Log'}
            </button>
          )}
        </div>

        {cctvLogSynced ? (
          <div className="fh-mini-timeline">
            <div className="fh-tl-cell">
              <span className="fh-tl-time">约 21:10</span>
              <span className="fh-muted">{isZh ? '大堂乘梯上行' : 'Lobby ascent'}</span>
            </div>
            <div className="fh-tl-cell">
              <span className="fh-tl-time">21:12—21:17</span>
              <span className="fh-muted">
                {isZh ? '停留 CTO 办公层' : 'CTO floor stay'}
              </span>
            </div>
            <div className="fh-tl-cell">
              <span className="fh-tl-time">21:17</span>
              <span className="fh-muted">{isZh ? '下行离开大楼' : 'Exit building'}</span>
            </div>
            <div className="fh-tl-cell is-ref">
              <span className="fh-tl-time">约 21:20</span>
              <span className="fh-muted">
                {isZh ? '匿名报警（E01-A）' : 'Anonymous call (E01-A)'}
              </span>
            </div>
          </div>
        ) : null}
      </div>

      {/* Inline Observation Bar + Action */}
      <div
        className="fh-inline-dock"
        role="region"
        aria-label={isZh ? '监控观察汇总' : 'Observations'}
      >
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
          <button
            type="button"
            className="btn-cta"
            data-testid="fh-go-interrogation-btn"
            onClick={() => {
              if (!cctvLogSynced) onSyncLog();
              onProceedToInterrogation();
            }}
          >
            {isZh ? '进入伴侣询问室 →' : 'Question Robin Hale →'}
          </button>
        ) : (
          <button
            type="button"
            className={`inv-dock-submit-btn${readyToForm ? ' is-ready' : ''}`}
            disabled={!readyToForm}
            data-testid="fh-form-hypothesis-btn"
            onClick={() => {
              setFeedback(null);
              setHypothesisOpen(true);
            }}
          >
            {isZh ? '建立调查假说 →' : 'Form Hypothesis →'}
          </button>
        )}
      </div>

      {resolvedT01 ? (
        <div className="fh-beat-card" data-testid="fh-t01-done-card">
          <p className="fh-beat-tag">
            {isZh ? '待验证假说已记录 · T01' : 'HYPOTHESIS RECORDED · T01'}
          </p>
          <h2 className="fh-plate-title">
            {isZh
              ? '两段影像中重复出现相同的无意识动作细节'
              : 'Both visitors repeat the same unconscious gesture'}
          </h2>
          <p className="fh-body">
            {isZh
              ? '单一习惯动作仍不足以确认同一人身份。携带已同步的电梯校对时间日志，前往询问伴侣 Robin Hale。'
              : 'One habit cannot confirm identity alone. Carry the calibrated elevator log into the interview with Robin Hale.'}
          </p>
          <button
            type="button"
            className="btn-cta"
            onClick={() => {
              if (!cctvLogSynced) onSyncLog();
              onProceedToInterrogation();
            }}
          >
            {isZh ? '前往询问 Robin Hale →' : 'Interview Robin Hale →'}
          </button>
        </div>
      ) : null}

      {hypothesisOpen ? (
        <div className="inv-overlay-backdrop" role="dialog" aria-modal="true">
          <div className="inv-deduce-panel">
            <div className="inv-deduce-head">
              <h2 className="inv-deduce-title">
                {isZh
                  ? '基于两路观察，你的判断是？'
                  : 'Based on both feeds, what is your conclusion?'}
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
                  data-testid={`fh-hyp-${opt.id}`}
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
                data-testid="fh-hyp-feedback"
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
                data-testid="fh-confirm-hypothesis-btn"
                onClick={handleConfirmHypothesis}
              >
                {isZh ? '确认假说' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
