import { useRef, useState, type MouseEvent } from 'react';
import { CCTV_CLIP_SPECS } from '@/app/cctvMedia';
import type { EvidenceItem, EvidenceVersion } from '@/content';
import { useI18n } from '@/modules/i18n';
import {
  createCctvFrameMarkClue,
  createExtractedClueFromOption,
  getNeutralClueOptionsForVersion,
  isCctvEvidenceItem,
  type CctvActiveFrameSnapshot,
  type ExtractedClue,
} from '@/modules/investigation';

export interface ClueExtractorPanelProps {
  readonly item: EvidenceItem;
  readonly version: EvidenceVersion;
  readonly extractedClues: readonly ExtractedClue[];
  readonly isPinned: boolean;
  readonly canDock: boolean;
  readonly isHistoricalReusable: boolean;
  readonly pinBlockedNotice: string | null;
  readonly activeCctvFrame?: CctvActiveFrameSnapshot | null;
  readonly onExtractClue: (clue: ExtractedClue) => void;
  readonly onRemoveClue: (clueId: string) => void;
  readonly onDockVersion: () => void;
}

function formatSec(seconds: number): string {
  const clamped = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Computes the actual rendered image rect inside an `object-fit: contain` box
 * so normalized click coordinates stay accurate regardless of container aspect ratio.
 */
function getContainedImageRect(
  containerRect: DOMRect,
  img: HTMLImageElement | null,
): { left: number; top: number; width: number; height: number } {
  if (!img || !(img.naturalWidth > 0 && img.naturalHeight > 0)) {
    return {
      left: containerRect.left,
      top: containerRect.top,
      width: containerRect.width,
      height: containerRect.height,
    };
  }
  const natRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = containerRect.width / containerRect.height;
  if (natRatio > boxRatio) {
    const height = containerRect.width / natRatio;
    return {
      left: containerRect.left,
      top: containerRect.top + (containerRect.height - height) / 2,
      width: containerRect.width,
      height,
    };
  }
  const width = containerRect.height * natRatio;
  return {
    left: containerRect.left + (containerRect.width - width) / 2,
    top: containerRect.top,
    width,
    height: containerRect.height,
  };
}

/**
 * Active observation & clue extraction panel.
 * - Requires players to mark a concrete observation detail (live CCTV frame mark OR
 *   accessible neutral observation category / document field / audit row) before
 *   docking a fresh evidence version for deduction.
 * - Zero forced watch timers, zero meaningless clicks, zero pre-highlighted answers.
 */
export function ClueExtractorPanel({
  item,
  version,
  extractedClues,
  isPinned,
  canDock,
  isHistoricalReusable,
  pinBlockedNotice,
  activeCctvFrame,
  onExtractClue,
  onRemoveClue,
  onDockVersion,
}: ClueExtractorPanelProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';
  const [frameMarkMode, setFrameMarkMode] = useState(false);
  const frameImgRef = useRef<HTMLImageElement | null>(null);

  const isCctv = isCctvEvidenceItem(item.id);
  const options = getNeutralClueOptionsForVersion(item, version);
  const hasClue = extractedClues.length > 0;
  const dockAllowed = isPinned || hasClue || isHistoricalReusable;
  const frameMarks = extractedClues.filter((c) => c.sourceKind === 'cctv_frame_mark');

  const fallbackKf = isCctv
    ? CCTV_CLIP_SPECS[item.id as 'E03-A' | 'E03-B'].keyframes[0]
    : null;
  const resolvedFrame: CctvActiveFrameSnapshot | null =
    isCctv && activeCctvFrame && activeCctvFrame.feedId === item.id
      ? activeCctvFrame
      : isCctv && fallbackKf
        ? {
            feedId: item.id as 'E03-A' | 'E03-B',
            frameIndex: 0,
            frameId: fallbackKf.id,
            indexLabel: fallbackKf.indexLabel,
            frameSrc: fallbackKf.src,
            timeSeconds: fallbackKf.timeSeconds,
          }
        : null;

  const currentFrameMarks = resolvedFrame
    ? frameMarks.filter((mark) => {
        const fp = mark.framePoint;
        if (!fp) return false;
        return (
          fp.frameId === resolvedFrame.frameId ||
          fp.frameIndex === resolvedFrame.frameIndex
        );
      })
    : [];

  const frameStatusText = resolvedFrame
    ? resolvedFrame.timeSeconds !== null
      ? isZh
        ? `当前标记画面：帧 ${resolvedFrame.indexLabel} · ${formatSec(resolvedFrame.timeSeconds)}`
        : `Active frame: #${resolvedFrame.indexLabel} · ${formatSec(resolvedFrame.timeSeconds)}`
      : isZh
        ? `当前标记画面：帧 ${resolvedFrame.indexLabel} · 未记录时刻`
        : `Active frame: #${resolvedFrame.indexLabel} · Time unrecorded`
    : '';

  const handleFrameClick = (e: MouseEvent<HTMLDivElement>) => {
    if (!resolvedFrame) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return;
    const imgRect = getContainedImageRect(rect, frameImgRef.current);
    const nx = (e.clientX - imgRect.left) / imgRect.width;
    const ny = (e.clientY - imgRect.top) / imgRect.height;
    if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
    const clue = createCctvFrameMarkClue(item.id, version.versionId, item.code, nx, ny, {
      frameIndex: resolvedFrame.frameIndex,
      frameId: resolvedFrame.frameId,
      indexLabel: resolvedFrame.indexLabel,
      timeSeconds: resolvedFrame.timeSeconds,
    });
    onExtractClue(clue);
  };

  return (
    <section
      className="inv-extractor"
      aria-label={isZh ? '观察与线索提取' : 'Observation & Clue Extraction'}
      data-testid={`clue-extractor-${item.id}`}
    >
      <div className="inv-extractor-head">
        <div>
          <h3 className="inv-extractor-title">
            {isZh
              ? `线索提取 · ${item.code} ${version.versionId}`
              : `Extract Clues · ${item.code} ${version.versionId}`}
          </h3>
          <p className="inv-extractor-sub">
            {isCctv
              ? isZh
                ? '在当前所选画面中主动标记观察位置，或选择下方中性观察项作为等效文字取证。'
                : 'Mark an observation spot on the active frame, or choose a neutral observation option below.'
              : isZh
                ? '点选具体字段、日志行或陈述摘录，提取后即可加入检验台。'
                : 'Select a specific field, log row, or statement excerpt to add this version to your dock.'}
          </p>
        </div>
        <span className="status-text" data-testid={`clue-count-${item.id}`}>
          {isZh
            ? `已提取 ${extractedClues.length}`
            : `Extracted ${extractedClues.length}`}
        </span>
      </div>

      {isCctv && resolvedFrame ? (
        <>
          <div className="inv-frame-pad">
            <span data-testid={`frame-mark-status-${item.id}`}>
              {frameMarkMode
                ? `${frameStatusText} · ${isZh ? '轻点下方画面记录标记' : 'Click the frame below to mark'}`
                : `${frameStatusText} · ${isZh ? '切换上方关键帧或播放进度即可同步更新标记画面' : 'Switch keyframes or playhead above to sync the marker frame'}`}
            </span>
            <button
              type="button"
              className="btn-text is-bright"
              data-testid={`frame-mark-toggle-${item.id}`}
              onClick={() => setFrameMarkMode((v) => !v)}
            >
              {frameMarkMode
                ? isZh
                  ? '收起画面标记板'
                  : 'Hide Marker Frame'
                : isZh
                  ? '在当前画面标记细节'
                  : 'Mark Active Frame'}
            </button>
          </div>
          {frameMarkMode ? (
            <div
              className="inv-frame-grid"
              role="button"
              tabIndex={0}
              aria-label={
                isZh
                  ? `${item.code} 帧 ${resolvedFrame.indexLabel} 观察标记画板`
                  : `${item.code} frame ${resolvedFrame.indexLabel} observation marker canvas`
              }
              data-testid={`frame-mark-canvas-${item.id}`}
              data-frame-index={resolvedFrame.frameIndex}
              data-frame-id={resolvedFrame.frameId}
              data-frame-src={resolvedFrame.frameSrc}
              onClick={handleFrameClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onExtractClue(
                    createCctvFrameMarkClue(
                      item.id,
                      version.versionId,
                      item.code,
                      0.5,
                      0.5,
                      {
                        frameIndex: resolvedFrame.frameIndex,
                        frameId: resolvedFrame.frameId,
                        indexLabel: resolvedFrame.indexLabel,
                        timeSeconds: resolvedFrame.timeSeconds,
                      },
                    ),
                  );
                }
              }}
            >
              <img
                ref={frameImgRef}
                src={resolvedFrame.frameSrc}
                alt={
                  isZh
                    ? `${item.code} 当前关键帧 ${resolvedFrame.indexLabel}`
                    : `${item.code} active keyframe ${resolvedFrame.indexLabel}`
                }
                className="inv-frame-grid-img"
              />
              {currentFrameMarks.map((mark) =>
                mark.framePoint ? (
                  <span
                    key={mark.id}
                    className="inv-frame-marker-dot"
                    style={{
                      left: `${mark.framePoint.x * 100}%`,
                      top: `${mark.framePoint.y * 100}%`,
                    }}
                    aria-hidden="true"
                  />
                ) : null,
              )}
            </div>
          ) : null}
          {frameMarks.length > 0 ? (
            <div className="inv-finding-cits" data-testid={`frame-marks-list-${item.id}`}>
              {frameMarks.map((mark) => (
                <button
                  key={mark.id}
                  type="button"
                  className="btn-text is-bright"
                  onClick={() => onRemoveClue(mark.id)}
                >
                  × {pick(mark.label)}
                </button>
              ))}
            </div>
          ) : null}
        </>
      ) : null}

      <div className="inv-extractor-options">
        {options.map((opt) => {
          const active = extractedClues.some((c) => c.id === opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              className={`inv-clue-opt${active ? ' is-extracted' : ''}`}
              data-testid={`clue-opt-${opt.id}`}
              onClick={() => {
                if (active) {
                  onRemoveClue(opt.id);
                } else {
                  onExtractClue(
                    createExtractedClueFromOption(item.id, version.versionId, opt),
                  );
                }
              }}
            >
              <span className="inv-clue-opt-label">
                {active ? '■ ' : '□ '}
                {pick(opt.label)}
              </span>
              {opt.detail ? (
                <span className="inv-clue-opt-detail">{pick(opt.detail)}</span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="inv-extractor-footer">
        {pinBlockedNotice ? (
          <p className="inv-extractor-warning" role="status">
            {pinBlockedNotice}
          </p>
        ) : !dockAllowed ? (
          <p className="inv-extractor-ready">
            {isZh
              ? '请先提取至少 1 处具体观察线索，再将此版本放入检验台。'
              : 'Extract at least 1 concrete observation clue before docking this version.'}
          </p>
        ) : (
          <p className="inv-extractor-ready">
            {isPinned
              ? isZh
                ? '此版本已在检验台中。'
                : 'This version is currently in your dock.'
              : isHistoricalReusable
                ? isZh
                  ? '历史引用已解锁，可直接再次放入检验台。'
                  : 'Historical reference available to re-dock directly.'
                : isZh
                  ? '已完成取证标记，可放入检验台进行交叉比对。'
                  : 'Observation recorded — ready to add to your dock.'}
          </p>
        )}

        <button
          type="button"
          className={
            isPinned
              ? 'btn-text is-bright'
              : canDock && dockAllowed
                ? 'btn-cta'
                : 'btn-outline'
          }
          data-testid={`extractor-dock-btn-${item.id}`}
          onClick={onDockVersion}
        >
          {isPinned
            ? isZh
              ? '移出检验台'
              : 'Remove from Dock'
            : isZh
              ? `放入检验台 (${item.code} ${version.versionId})`
              : `Add to Dock (${item.code} ${version.versionId})`}
        </button>
      </div>
    </section>
  );
}
