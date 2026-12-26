import { useEffect, useState } from 'react';
import { CASE_001_METADATA } from '@/content/case001/metadata';
import { useI18n } from '@/modules/i18n';
import type { TelemetryActionKind } from '@/modules/telemetry';

export interface ShareCardModalProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly statusLabel: string;
  readonly elapsedMs?: number;
  readonly completedTriggersCount: number;
  readonly totalTriggersCount: number;
  readonly onShareAction: (kind: TelemetryActionKind) => void;
}

function formatDuration(ms: number | undefined, isZh: boolean): string {
  if (!ms || ms < 1000) return isZh ? '本次会话' : 'This session';
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return isZh ? `${mins} 分 ${secs} 秒` : `${mins}m ${secs}s`;
}

/**
 * Spoiler-free share card (Task 21-B).
 * Strictly displays ONLY case name, elapsed time, completion progress, and disclaimer.
 * NEVER reveals real cause of death, secret drug, identity twist, or ending answers.
 */
export function ShareCardModal({
  open,
  onClose,
  statusLabel,
  elapsedMs,
  completedTriggersCount,
  totalTriggersCount,
  onShareAction,
}: ShareCardModalProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    onShareAction('share_card');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCopied(false);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, onShareAction]);

  if (!open) return null;

  const title = pick(CASE_001_METADATA.shareCardCopy.title);
  const subtitle = pick(CASE_001_METADATA.shareCardCopy.subtitle);
  const disclaimer = pick(CASE_001_METADATA.shareCardCopy.disclaimer);
  const durationText = formatDuration(elapsedMs, isZh);
  const shareText = isZh
    ? `${title} — ${subtitle}\n状态：${statusLabel}\n调查节点：${completedTriggersCount}/${totalTriggersCount}\n用时：${durationText}\n${disclaimer}\nhttps://game.thewyj.uk`
    : `${title} — ${subtitle}\nStatus: ${statusLabel}\nDeductions: ${completedTriggersCount}/${totalTriggersCount}\nTime: ${durationText}\n${disclaimer}\nhttps://game.thewyj.uk`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onShareAction('share_copy');
    } catch {
      setCopied(false);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: 'https://game.thewyj.uk',
        });
        onShareAction('share_native');
      } catch {
        // Cancelled by user.
      }
    }
  }

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div
      className="d04-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-title"
      data-testid="share-card-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="d04-dialog">
        <div className="d04-dialog-head">
          <div>
            <p className="d04-kicker">
              {isZh ? '无剧透分享卡' : 'SPOILER-FREE SHARE CARD'}
            </p>
            <h2 id="share-card-title" className="d04-title">
              {title}
            </h2>
          </div>
          <button type="button" className="btn-text" onClick={onClose}>
            {isZh ? '关闭' : 'Close'}
          </button>
        </div>

        <div className="d04-share-card" data-testid="share-card-preview">
          <div className="d04-share-title">{subtitle}</div>
          <div className="d04-share-status">{statusLabel}</div>
          <div className="d04-share-stats">
            <span>
              {isZh ? '调查节点' : 'Nodes'}: {completedTriggersCount} /{' '}
              {totalTriggersCount}
            </span>
            <span>
              {isZh ? '耗时' : 'Time'}: {durationText}
            </span>
          </div>
          <p className="d04-share-disclaimer">{disclaimer}</p>
        </div>

        <div className="d04-actions">
          <button
            type="button"
            className="btn-cta"
            data-testid="share-copy-button"
            onClick={() => void handleCopy()}
          >
            {copied
              ? isZh
                ? '已复制无剧透文案'
                : 'Copied summary'
              : isZh
                ? '复制分享文案'
                : 'Copy share text'}
          </button>
          {canNativeShare && (
            <button
              type="button"
              className="btn-outline"
              onClick={() => void handleNativeShare()}
            >
              {isZh ? '系统分享' : 'Share'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
