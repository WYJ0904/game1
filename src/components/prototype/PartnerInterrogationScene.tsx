import { useMemo, useState } from 'react';
import { resolvePublicAssetUrl } from '@/app/assetUrl';
import {
  CASE_001_CONTENT_PACK,
  type CaseProgressState,
  type EvidenceItemId,
  type PartnerInterviewNode,
  type PartnerInterviewTopicId,
} from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';
import { getVisiblePartnerInterviewNodes } from '@/modules/workbench';

const ROBIN_PUBLIC_SRC = resolvePublicAssetUrl('/assets/characters/robin_public.webp');
const ROBIN_PRIVATE_SRC = resolvePublicAssetUrl('/assets/characters/robin_private.webp');

const CONFRONTABLE_TOPICS = new Set<PartnerInterviewTopicId>([
  'PI-DINNER',
  'PI-RESERVATION-SCOPE',
  'PI-WHEREABOUTS',
  'PI-LAST-CONTACT',
  'PI-T01-HABIT',
  'PI-T01-PRESS',
]);

interface PresentableEvidenceCard {
  readonly itemId: EvidenceItemId;
  readonly code: string;
  readonly title: LocalizedText;
  readonly keyFact: LocalizedText;
  readonly detail: LocalizedText;
}

const PRESENTABLE_EVIDENCE: readonly PresentableEvidenceCard[] = [
  {
    itemId: 'E01-A',
    code: 'E01-A',
    title: { 'zh-CN': '接警记录摘要', 'en-US': 'Dispatch Intake' },
    keyFact: { 'zh-CN': '匿名报警约 21:20', 'en-US': 'Anonymous call ~21:20' },
    detail: {
      'zh-CN': '仅记载警方接到匿名报警的时刻，未记录是谁进入过办公楼。',
      'en-US': 'Logs only the ~21:20 anonymous call, not who entered the building.',
    },
  },
  {
    itemId: 'E03-A',
    code: 'E03-A',
    title: { 'zh-CN': '电梯监控影像', 'en-US': 'Elevator CCTV' },
    keyFact: {
      'zh-CN': '来访者重复相似腕部习惯（假说）',
      'en-US': 'Similar wrist habit (hypothesis)',
    },
    detail: {
      'zh-CN': '画面中来访者压低帽檐，仅靠相似习惯动作尚不足以独立确认本人到访。',
      'en-US':
        'Cap conceals the face; a habit alone cannot prove presence without timing.',
    },
  },
  {
    itemId: 'E03-C',
    code: 'E03-C',
    title: { 'zh-CN': '电梯校对时间日志', 'en-US': 'Calibrated Elevator Log' },
    keyFact: {
      'zh-CN': '约 21:10 上行 · 21:12—21:17 停留办公层',
      'en-US': '~21:10 up · 21:12–21:17 floor stay',
    },
    detail: {
      'zh-CN': '统一校对时钟记录：案发当晚确有来访者于 21:10 上行并在办公层停留五分钟。',
      'en-US':
        'Calibrated clock confirms an ascent at ~21:10 and 5-minute stay on the CTO floor.',
    },
  },
  {
    itemId: 'E04-A',
    code: 'E04-A',
    title: { 'zh-CN': '晚餐预约回执', 'en-US': 'Dinner Reservation' },
    keyFact: { 'zh-CN': '当晚双人晚餐预约未取消', 'en-US': 'Uncancelled dinner booking' },
    detail: {
      'zh-CN': '证明双方确有晚餐约定，但不能证明任何人整晚身处何处。',
      'en-US': 'Proves a dinner plan existed—never physical whereabouts.',
    },
  },
];

function splitIntoBeats(text: string): string[] {
  const cleaned = text.trim();
  const parts = cleaned
    .split(/(?<=[。！？!?…]|”)/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s !== '”' && s !== '“');
  const merged: string[] = [];
  for (const part of parts) {
    if (part.length < 10 && merged.length > 0) {
      merged[merged.length - 1] = `${merged[merged.length - 1]}${part}`;
    } else {
      merged.push(part);
    }
  }
  return merged.length > 0 ? merged : [cleaned];
}

export interface PartnerInterrogationSceneProps {
  readonly progress: CaseProgressState;
  readonly resolvedT02: boolean;
  readonly onResolveT02: () => void;
  readonly onBackToElevator: () => void;
  readonly onResetPrototype: () => void;
  readonly onOpenClassicWorkbench: () => void;
}

export function PartnerInterrogationScene({
  progress,
  resolvedT02,
  onResolveT02,
  onBackToElevator,
  onResetPrototype,
  onOpenClassicWorkbench,
}: PartnerInterrogationSceneProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const [askedIds, setAskedIds] = useState<PartnerInterviewTopicId[]>(['PI-WHEREABOUTS']);
  const [activeTopicId, setActiveTopicId] =
    useState<PartnerInterviewTopicId>('PI-WHEREABOUTS');
  const [beatIndex, setBeatIndex] = useState(0);
  const [trayOpen, setTrayOpen] = useState(false);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<EvidenceItemId | null>(
    null,
  );
  const [confrontFeedback, setConfrontFeedback] = useState<{
    ok: boolean;
    title: string;
    body: string;
  } | null>(null);
  const [portraitVariant, setPortraitVariant] = useState<'public' | 'private'>('public');

  const visibleNodes = useMemo(
    () => getVisiblePartnerInterviewNodes(progress, askedIds),
    [progress, askedIds],
  );

  const activeNode: PartnerInterviewNode =
    visibleNodes.find((n) => n.id === activeTopicId) ?? visibleNodes[0]!;
  const replyBeats = useMemo(
    () => splitIntoBeats(pick(activeNode.partnerReply)),
    [activeNode, pick],
  );
  const safeBeatIdx = Math.min(beatIndex, replyBeats.length - 1);
  const hasMoreBeats = safeBeatIdx + 1 < replyBeats.length;

  const canShowAlternate = progress.unlockedPortraitAssetIds.includes(
    'ASSET-CHAR-ROBIN-PRIVATE',
  );
  const canConfront = !resolvedT02 && CONFRONTABLE_TOPICS.has(activeNode.id);

  const selectTopic = (topicId: PartnerInterviewTopicId) => {
    setActiveTopicId(topicId);
    setAskedIds((prev) => (prev.includes(topicId) ? prev : [...prev, topicId]));
    setBeatIndex(0);
    setConfrontFeedback(null);
  };

  const handlePresentEvidence = () => {
    if (!selectedEvidenceId) return;

    if (selectedEvidenceId === 'E04-A') {
      setTrayOpen(false);
      setConfrontFeedback({
        ok: false,
        title: isZh ? 'Robin 神色未变' : 'Unshaken',
        body: isZh
          ? '“餐厅预约本来就是我们一起订的。这只能证明有约，证明不了我当晚去了公司。”'
          : '“We booked dinner together. That only proves a plan existed—not that I went to the office.”',
      });
      return;
    }

    if (selectedEvidenceId === 'E01-A') {
      setTrayOpen(false);
      setConfrontFeedback({
        ok: false,
        title: isZh ? '证据不足以直接反驳' : 'Not Contradictory Yet',
        body: isZh
          ? '接警记录只记载了约 21:20 的匿名报警，并未记录当晚是谁进入了办公楼。'
          : 'The dispatch log only records the ~21:20 call, not who entered the building.',
      });
      return;
    }

    if (selectedEvidenceId === 'E03-A') {
      setTrayOpen(false);
      setConfrontFeedback({
        ok: false,
        title: isZh ? 'Robin 要求客观行踪证据' : 'Demands Objective Timing',
        body: isZh
          ? '“一段模糊监控里的相似动作，还不足以推翻我整晚在家的证词。你有确切的进出时间记录吗？”'
          : '“One similar gesture on CCTV isn’t enough. Do you have verified arrival and floor timestamps?”',
      });
      return;
    }

    if (selectedEvidenceId === 'E03-C') {
      setTrayOpen(false);
      onResolveT02();
      setPortraitVariant('private');
      setActiveTopicId('PI-T02-VISIT');
      setAskedIds((prev) =>
        prev.includes('PI-T02-VISIT') ? prev : [...prev, 'PI-T02-VISIT'],
      );
      setBeatIndex(0);
      setConfrontFeedback({
        ok: true,
        title: isZh
          ? '质证成立 · 证词与校对记录直接矛盾 (T02)'
          : 'Contradiction Proven (T02)',
        body: isZh
          ? 'Robin 的原始证词（v1）已完整保留归档，新的补充供述（v2）与另一状态肖像已解锁。'
          : 'Original statement v1 preserved; supplemental statement v2 and alternate portrait unlocked.',
      });
    }
  };

  // Suppress unused import warning while ensuring data source parity
  void CASE_001_CONTENT_PACK;

  return (
    <div className="vs-scene" data-testid="vs-interrogation-scene">
      <div className="vs-scene-head">
        <div>
          <p className="vs-scene-kicker">
            {isZh ? '02 · 伴侣询问与身份质证' : '02 · PARTNER INTERROGATION'}
          </p>
          <h1 className="vs-scene-title">
            {resolvedT02
              ? isZh
                ? 'Robin 承认了当晚到访，继续听取后续说明'
                : 'Robin admitted the visit — hear the rest'
              : isZh
                ? '核实 Robin Hale 的当晚行踪，找出证词漏洞'
                : 'Question Robin Hale and expose the alibi gap'}
          </h1>
        </div>
        <button type="button" className="btn-text" onClick={onBackToElevator}>
          ← {isZh ? '回看电梯监控' : 'Back to CCTV'}
        </button>
      </div>

      <div className="vs-interrogation">
        {/* Left: Portrait */}
        <aside className="vs-portrait-col">
          <div className="vs-portrait-frame">
            <img
              src={
                canShowAlternate && portraitVariant === 'private'
                  ? ROBIN_PRIVATE_SRC
                  : ROBIN_PUBLIC_SRC
              }
              alt="Robin Hale"
              className="vs-portrait-img"
              data-testid="vs-robin-portrait"
            />
          </div>
          <div className="vs-portrait-meta">
            <p className="vs-portrait-name">Robin Hale</p>
            <span>
              {resolvedT02
                ? isZh
                  ? '补充笔录 v2'
                  : 'Statement v2'
                : isZh
                  ? '原始笔录 v1'
                  : 'Statement v1'}
            </span>
          </div>
          {canShowAlternate ? (
            <div className="vs-ctrl-group">
              <button
                type="button"
                className={`vs-ctrl-btn${portraitVariant === 'public' ? ' is-active' : ''}`}
                onClick={() => setPortraitVariant('public')}
              >
                {isZh ? '公开外观' : 'Public'}
              </button>
              <button
                type="button"
                className={`vs-ctrl-btn${portraitVariant === 'private' ? ' is-active' : ''}`}
                data-testid="vs-robin-alt-portrait-btn"
                onClick={() => setPortraitVariant('private')}
              >
                {isZh ? '另一外观' : 'Alternate'}
              </button>
            </div>
          ) : null}
        </aside>

        {/* Right: Beat-by-beat Dialogue Stage */}
        <div className="vs-dialogue-col">
          <div
            className={`vs-stage-box${resolvedT02 && activeNode.phase === 't02_reversal' ? ' is-reversal' : ''}`}
            data-testid="vs-dialogue-box"
          >
            <p className="vs-q-line">{pick(activeNode.playerQuestion)}</p>

            <p className="vs-reply-line" data-testid="vs-reply-beat">
              {replyBeats.slice(0, safeBeatIdx + 1).join(' ')}
            </p>

            {!hasMoreBeats ? (
              <p className="vs-demeanor">{pick(activeNode.demeanorNote)}</p>
            ) : null}

            <div className="vs-dialogue-actions">
              <div className="vs-ctrl-group">
                {hasMoreBeats ? (
                  <button
                    type="button"
                    className="btn-outline"
                    data-testid="vs-next-beat-btn"
                    onClick={() => setBeatIndex((b) => b + 1)}
                  >
                    {isZh
                      ? `继续对话 (${safeBeatIdx + 1}/${replyBeats.length}) →`
                      : `Next (${safeBeatIdx + 1}/${replyBeats.length}) →`}
                  </button>
                ) : null}
              </div>

              {canConfront ? (
                <button
                  type="button"
                  className="btn-cta"
                  data-testid="vs-present-evidence-btn"
                  onClick={() => {
                    setConfrontFeedback(null);
                    setTrayOpen(true);
                  }}
                >
                  {isZh ? '出示证据反驳 →' : 'Present Evidence →'}
                </button>
              ) : null}
            </div>
          </div>

          {confrontFeedback ? (
            <div
              className={`vs-feedback-banner${confrontFeedback.ok ? ' is-ok' : ''}`}
              role="status"
              data-testid="vs-confront-feedback"
            >
              <strong>{confrontFeedback.title}</strong>
              <span>{confrontFeedback.body}</span>
            </div>
          ) : null}

          <div className="vs-topics-list" aria-label={isZh ? '询问议题' : 'Topics'}>
            <span className="vs-scene-kicker">{isZh ? '选择询问议题' : 'TOPICS'}</span>
            {visibleNodes.map((node) => {
              const isNew =
                (node.phase === 't01_hypothesis' || node.phase === 't02_reversal') &&
                !askedIds.includes(node.id);
              return (
                <button
                  key={node.id}
                  type="button"
                  className={`vs-topic-btn${activeNode.id === node.id ? ' is-active' : ''}${isNew ? ' is-new' : ''}`}
                  data-testid={`vs-topic-${node.id}`}
                  onClick={() => selectTopic(node.id)}
                >
                  <span>{pick(node.topicLabel)}</span>
                  <span className="vs-monitor-meta">
                    {isNew ? (isZh ? '新追问' : 'New') : node.statementVersionRef}
                  </span>
                </button>
              );
            })}
          </div>

          {resolvedT02 ? (
            <div className="vs-transition-card" data-testid="vs-prototype-complete">
              <p className="vs-transition-tag">
                {isZh
                  ? '核心玩法原型已完成 · T01 + T02 已验证'
                  : 'VERTICAL SLICE COMPLETE · T01 + T02'}
              </p>
              <h2 className="vs-transition-title">
                {isZh
                  ? '第一发现人身份已揭开，但真正死因仍未查明'
                  : 'First finder revealed — cause of death remains open'}
              </h2>
              <p className="vs-transition-body">
                {isZh
                  ? '原定两段核心玩法（影像调查 + 人物询问质证）已走通。确认方向满意后，再继续扩展后续阶段。'
                  : 'Both core gameplay scenes are complete. Confirm this direction before expanding to later stages.'}
              </p>
              <div className="vs-ctrl-group">
                <button type="button" className="btn-cta" onClick={onResetPrototype}>
                  {isZh ? '重新体验这两段' : 'Replay Slice'}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={onOpenClassicWorkbench}
                >
                  {isZh ? '查看原版工作台 /workbench' : 'Open /workbench Baseline'}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* In-scene Evidence Presentation Tray */}
      {trayOpen ? (
        <div className="inv-overlay-backdrop" role="dialog" aria-modal="true">
          <div className="inv-deduce-panel">
            <div className="inv-deduce-head">
              <h2 className="inv-deduce-title">
                {isZh
                  ? '选择要出示给 Robin 的客观记录'
                  : 'Select evidence to present to Robin'}
              </h2>
              <button
                type="button"
                className="btn-text"
                onClick={() => setTrayOpen(false)}
              >
                {isZh ? '取消' : 'Cancel'}
              </button>
            </div>

            <div className="vs-tray-grid">
              {PRESENTABLE_EVIDENCE.map((ev) => {
                const active = selectedEvidenceId === ev.itemId;
                return (
                  <button
                    key={ev.itemId}
                    type="button"
                    className={`vs-tray-card${active ? ' is-selected' : ''}`}
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    data-testid={`vs-evidence-${ev.itemId}`}
                    onClick={() => setSelectedEvidenceId(ev.itemId)}
                  >
                    <span className="vs-tray-meta">{ev.code}</span>
                    <h4>{pick(ev.title)}</h4>
                    <p>{pick(ev.keyFact)}</p>
                    <p className="vs-tray-meta">{pick(ev.detail)}</p>
                  </button>
                );
              })}
            </div>

            <div className="inv-deduce-footer">
              <span className="vs-tray-meta">
                {isZh ? '针对当前证词出示记录' : 'Challenge the current claim'}
              </span>
              <button
                type="button"
                className="btn-cta"
                disabled={!selectedEvidenceId}
                data-testid="vs-submit-present-btn"
                onClick={handlePresentEvidence}
              >
                {isZh ? '出示此证据 →' : 'Present →'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
