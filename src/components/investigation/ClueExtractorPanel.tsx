import { useState, type MouseEvent } from 'react';
import { getRecordMedia } from '@/app/recordMedia';
import type { EvidenceItem, EvidenceVersion } from '@/content';
import { useI18n } from '@/modules/i18n';
import {
  createCctvFrameMarkClue,
  createExtractedClueFromOption,
  getNeutralClueOptionsForVersion,
  isCctvEvidenceItem,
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
  readonly onExtractClue: (clue: ExtractedClue) => void;
  readonly onRemoveClue: (clueId: string) => void;
  readonly onDockVersion: () => void;
}

/**
 * Active observation & clue extraction panel.
 * - Requires players to mark a concrete observation detail (spatial frame mark OR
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
  onExtractClue,
  onRemoveClue,
  onDockVersion,
}: ClueExtractorPanelProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';
  const [frameMarkMode, setFrameMarkMode] = useState(false);

  const isCctv = isCctvEvidenceItem(item.id);
  const options = getNeutralClueOptionsForVersion(item, version);
  const hasClue = extractedClues.length > 0;
  const dockAllowed = isPinned || hasClue || isHistoricalReusable;
  const frameMarks = extractedClues.filter((c) => c.sourceKind === 'cctv_frame_mark');
  const frameMedia = isCctv ? getRecordMedia(item.id) : null;

  const handleFrameClick = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!(rect.width > 0 && rect.height > 0)) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const clue = createCctvFrameMarkClue(item.id, version.versionId, item.code, nx, ny);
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
                ? '在画面中主动标记观察位置，或选择下方中性观察项作为等效文字取证。'
                : 'Mark an observation spot on the frame, or choose a neutral observation option below.'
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

      {isCctv && frameMedia ? (
        <>
          <div className="inv-frame-pad">
            <span>
              {frameMarkMode
                ? isZh
                  ? '标记模式已开启：轻点下方参考画面的任意观察区域记录标记。'
                  : 'Marking active: click any spot on the reference frame below.'
                : isZh
                  ? '可使用画面标记，也可直接使用下方等效文字观察项。'
                  : 'Use spatial frame marking or the accessible observation tags below.'}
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
                  ? '在画面上标记细节'
                  : 'Mark on Frame'}
            </button>
          </div>
          {frameMarkMode ? (
            <div
              className="inv-frame-grid"
              role="button"
              tabIndex={0}
              aria-label={
                isZh
                  ? `${item.code} 观察标记画板`
                  : `${item.code} observation marker canvas`
              }
              data-testid={`frame-mark-canvas-${item.id}`}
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
                    ),
                  );
                }
              }}
            >
              <img
                src={frameMedia.src}
                alt={pick(frameMedia.alt)}
                className="inv-frame-grid-img"
              />
              {frameMarks.map((mark) =>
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
