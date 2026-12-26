import { useMemo, useState } from 'react';
import { resolvePublicAssetUrl } from '@/app/assetUrl';
import type {
  CaseProgressState,
  EvidenceItemId,
  PartnerInterviewNode,
  PartnerInterviewTopicId,
} from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';
import { getVisiblePartnerInterviewNodes } from '@/modules/workbench';

const ROBIN_PUBLIC_SRC = resolvePublicAssetUrl('/assets/characters/robin_public.webp');
const ROBIN_PRIVATE_SRC = resolvePublicAssetUrl('/assets/characters/robin_private.webp');

const CONFRONTABLE_T02_TOPICS = new Set<PartnerInterviewTopicId>([
  'PI-DINNER',
  'PI-RESERVATION-SCOPE',
  'PI-WHEREABOUTS',
  'PI-LAST-CONTACT',
  'PI-T01-HABIT',
  'PI-T01-PRESS',
]);

const CONFRONTABLE_T05_TOPICS = new Set<PartnerInterviewTopicId>([
  'PI-T02-VISIT',
  'PI-T02-IDENTITY',
  'PI-T02-APPEARANCE',
  'PI-T02-UNRESOLVED',
]);

interface PresentableCard {
  readonly itemId: EvidenceItemId;
  readonly code: string;
  readonly title: LocalizedText;
  readonly keyFact: LocalizedText;
  readonly requiredUnlockItemId?: EvidenceItemId;
  readonly requiresLogSync?: boolean;
}

const EVIDENCE_CARDS: readonly PresentableCard[] = [
  {
    itemId: 'E01-A',
    code: 'E01-A',
    title: { 'zh-CN': '接警记录摘要', 'en-US': 'Dispatch Intake' },
    keyFact: { 'zh-CN': '匿名报警约 21:20', 'en-US': 'Anonymous call ~21:20' },
  },
  {
    itemId: 'E04-A',
    code: 'E04-A',
    title: { 'zh-CN': '晚餐预约回执', 'en-US': 'Dinner Reservation' },
    keyFact: { 'zh-CN': '仅证明有约，不证明位置', 'en-US': 'Booking only, no location' },
  },
  {
    itemId: 'E03-A',
    code: 'E03-A',
    title: { 'zh-CN': '电梯监控影像', 'en-US': 'Elevator CCTV' },
    keyFact: {
      'zh-CN': '相似腕部动作（待验证假说）',
      'en-US': 'Similar wrist habit (hypothesis)',
    },
  },
  {
    itemId: 'E03-C',
    code: 'E03-C',
    title: { 'zh-CN': '电梯校对时间日志', 'en-US': 'Calibrated Elevator Log' },
    keyFact: {
      'zh-CN': '约 21:10 上行 · 21:12—21:17 停留 5F',
      'en-US': '~21:10 up · 21:12–21:17 5F stay',
    },
    requiresLogSync: true,
  },
  {
    itemId: 'E06-C',
    code: 'E06-C',
    title: { 'zh-CN': 'CF-RX-07 死后效应条项', 'en-US': 'CF-RX-07 Post-Mortem Clause' },
    keyFact: {
      'zh-CN': '规则 04：死后仍可改变部分性征',
      'en-US': 'Rule 04: limited post-mortem physical shift',
    },
    requiredUnlockItemId: 'E06-C',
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
    if (part.length < 12 && merged.length > 0) {
      merged[merged.length - 1] = `${merged[merged.length - 1]}${part}`;
    } else {
      merged.push(part);
    }
  }
  return merged.length > 0 ? merged : [cleaned];
}

function getEmotionalReadout(
  node: PartnerInterviewNode,
  resolvedT02: boolean,
  resolvedT05: boolean,
  isZh: boolean,
): { label: string; intensity: 'calm' | 'tense' | 'reversal' } {
  if (resolvedT05 && node.phase === 't05_final_statement') {
    return {
      label: isZh ? '情绪：彻底动摇 · 坦白隐情' : 'Demeanor: Shaken · Confessing',
      intensity: 'reversal',
    };
  }
  if (resolvedT02 && node.phase === 't02_reversal') {
    return {
      label: isZh
        ? '情绪：防线松动 · 承认到访'
        : 'Demeanor: Guard broken · Admitted visit',
      intensity: 'reversal',
    };
  }
  if (node.phase === 't01_hypothesis') {
    return {
      label: isZh ? '情绪：指尖微顿 · 防御收紧' : 'Demeanor: Brief pause · Defensive',
      intensity: 'tense',
    };
  }
  if (node.id === 'PI-LAST-CONTACT' || node.id === 'PI-SCENE-ATTIRE') {
    return {
      label: isZh ? '情绪：目光回避 · 措辞收紧' : 'Demeanor: Eyes averted · Guarded',
      intensity: 'tense',
    };
  }
  return { label: isZh ? '情绪：克制平稳' : 'Demeanor: Composed', intensity: 'calm' };
}

export interface PartnerInterrogationActProps {
  readonly progress: CaseProgressState;
  readonly cctvLogSynced: boolean;
  readonly resolvedT02: boolean;
  readonly resolvedT05: boolean;
  readonly onSyncCctvLog: () => void;
  readonly onResolveT02: () => void;
  readonly onResolveT05: () => void;
  readonly onGoCctv: () => void;
  readonly onGoMedical: () => void;
  readonly onGoLawyer: () => void;
}

/**
 * Act 3 (+ Act 4C return confrontation for T05):
 * Beat-by-beat interrogation of Robin Hale with dynamic evidence presentation,
 * emotional state staging, and cinematic identity reversal (v1 -> v2 -> v3).
 */
export function PartnerInterrogationAct({
  progress,
  cctvLogSynced,
  resolvedT02,
  resolvedT05,
  onSyncCctvLog,
  onResolveT02,
  onResolveT05,
  onGoCctv,
  onGoMedical,
  onGoLawyer,
}: PartnerInterrogationActProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const hasE06C = progress.unlockedItemIds.includes('E06-C');
  const canShowAlternate = progress.unlockedPortraitAssetIds.includes(
    'ASSET-CHAR-ROBIN-PRIVATE',
  );

  const initialTopic: PartnerInterviewTopicId = resolvedT05
    ? 'PI-T05-DRUG-CONFESSION'
    : resolvedT02
      ? 'PI-T02-VISIT'
      : 'PI-WHEREABOUTS';

  const [askedIds, setAskedIds] = useState<PartnerInterviewTopicId[]>([initialTopic]);
  const [activeTopicId, setActiveTopicId] =
    useState<PartnerInterviewTopicId>(initialTopic);
  const [beatIndex, setBeatIndex] = useState(0);
  const [trayOpen, setTrayOpen] = useState(false);
  const [selectedEvidenceId, setSelectedEvidenceId] = useState<EvidenceItemId | null>(
    null,
  );
  const [portraitVariant, setPortraitVariant] = useState<'public' | 'private'>(
    resolvedT02 && canShowAlternate ? 'private' : 'public',
  );
  const [reversalFlash, setReversalFlash] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    title: string;
    body: string;
  } | null>(null);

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

  const emotion = getEmotionalReadout(activeNode, resolvedT02, resolvedT05, isZh);

  const availableCards = EVIDENCE_CARDS.filter((card) => {
    if (
      card.requiredUnlockItemId &&
      !progress.unlockedItemIds.includes(card.requiredUnlockItemId)
    ) {
      return false;
    }
    return true;
  });

  const canConfrontT02 = !resolvedT02 && CONFRONTABLE_T02_TOPICS.has(activeNode.id);
  const canConfrontT05 =
    resolvedT02 && !resolvedT05 && hasE06C && CONFRONTABLE_T05_TOPICS.has(activeNode.id);
  const showConfrontButton = canConfrontT02 || canConfrontT05;

  const selectTopic = (topicId: PartnerInterviewTopicId) => {
    setActiveTopicId(topicId);
    setAskedIds((prev) => (prev.includes(topicId) ? prev : [...prev, topicId]));
    setBeatIndex(0);
    setFeedback(null);
  };

  const triggerReversalBeat = () => {
    setReversalFlash(true);
    window.setTimeout(() => setReversalFlash(false), 1200);
  };

  const handlePresentEvidence = () => {
    if (!selectedEvidenceId) return;

    if (canConfrontT02) {
      if (selectedEvidenceId === 'E04-A') {
        setTrayOpen(false);
        setFeedback({
          ok: false,
          title: isZh ? 'Robin 神色未变' : 'Unshaken',
          body: isZh
            ? '“晚餐预约本来就是我们一起订的。这只能证明有约，证明不了我当晚去了公司。”'
            : '“We booked dinner together. That proves a plan—never that I went to the office.”',
        });
        return;
      }
      if (selectedEvidenceId === 'E01-A') {
        setTrayOpen(false);
        setFeedback({
          ok: false,
          title: isZh ? '不足以反驳不在场陈述' : 'Not Contradictory',
          body: isZh
            ? '接警记录只记下了约 21:20 的匿名报警，并未记录是谁进入了大楼。'
            : 'Dispatch logged only the ~21:20 anonymous call, not building entry.',
        });
        return;
      }
      if (selectedEvidenceId === 'E03-A') {
        setTrayOpen(false);
        setFeedback({
          ok: false,
          title: isZh ? 'Robin 要求客观行踪记录' : 'Demands Objective Timing',
          body: isZh
            ? '“一段模糊监控里的相似动作，还不足以推翻我整晚在家的笔录。你有确切的进出时间记录吗？”'
            : '“One similar gesture isn’t enough. Do you have verified arrival timestamps?”',
        });
        return;
      }
      if (selectedEvidenceId === 'E03-C') {
        if (!cctvLogSynced) onSyncCctvLog();
        setTrayOpen(false);
        onResolveT02();
        setPortraitVariant('private');
        setActiveTopicId('PI-T02-VISIT');
        setAskedIds((prev) =>
          prev.includes('PI-T02-VISIT') ? prev : [...prev, 'PI-T02-VISIT'],
        );
        setBeatIndex(0);
        triggerReversalBeat();
        setFeedback({
          ok: true,
          title: isZh
            ? '身份反转 · 质证成立（T02）'
            : 'Identity Reversal · Contradiction Proven (T02)',
          body: isZh
            ? 'Robin 的原始证词（v1）已永久保留，补充供述（v2）与另一外观正式肖像已解锁。请记住：性别认同与私人隐私不构成嫌疑。'
            : 'Original statement v1 preserved; supplemental statement v2 and alternate portrait unlocked. Identity and privacy are never evidence of wrongdoing.',
        });
        return;
      }
    }

    if (canConfrontT05) {
      if (selectedEvidenceId !== 'E06-C') {
        setTrayOpen(false);
        setFeedback({
          ok: false,
          title: isZh ? '不足以推翻 v2 “装扮”解释' : 'Does Not Challenge v2',
          body: isZh
            ? 'Robin 坚持现场外观差异只是私下装扮。你需要出示能证明“死后仍可能发生身体状态变化”的档案条项。'
            : 'Robin still attributes appearance to attire. Present the archive clause on post-mortem physical shifts.',
        });
        return;
      }

      setTrayOpen(false);
      onResolveT05();
      setActiveTopicId('PI-T05-DRUG-CONFESSION');
      setAskedIds((prev) =>
        prev.includes('PI-T05-DRUG-CONFESSION')
          ? prev
          : [...prev, 'PI-T05-DRUG-CONFESSION'],
      );
      setBeatIndex(0);
      triggerReversalBeat();
      setFeedback({
        ok: true,
        title: isZh
          ? '最终补充供述已记录 · E04-B v3（T05）'
          : 'Final Supplemental Statement Recorded · v3 (T05)',
        body: isZh
          ? 'Robin 承认隐瞒用药与改变死者外观，但“到场前已死亡”仅属自述，必须申请独立法医死亡时间复核（E02-A v2）验证。'
          : 'Robin admits concealing drug use and altering appearance; “already dead” requires independent forensic verification (E02-A v2).',
      });
    }
  };

  return (
    <section
      className={`fh-scene${reversalFlash ? ' is-reversal-flash' : ''}`}
      aria-label={isZh ? '伴侣询问与身份反转' : 'Partner Interrogation'}
      data-testid="fh-interrogation-act"
    >
      <div className="fh-scene-head">
        <div>
          <p className="fh-kicker">
            {resolvedT05
              ? isZh
                ? '03 · 伴侣最终补充询问（v3）'
                : '03 · FINAL INTERVIEW (v3)'
              : canConfrontT05
                ? isZh
                  ? '03 · 返场质证 · 死后效应'
                  : '03 · RETURN CONFRONTATION'
                : isZh
                  ? '03 · 伴侣询问与身份反转'
                  : '03 · PARTNER INTERROGATION'}
          </p>
          <h1 className="fh-title">
            {resolvedT05
              ? isZh
                ? 'Robin 坦白了全部隐瞒行为，但死因仍待独立鉴定'
                : 'Robin admitted the concealment — cause of death stays open'
              : resolvedT02
                ? isZh
                  ? '身份已经揭开：听完供述，或追查尚未解释的线索'
                  : 'Identity revealed — hear the rest or pursue new leads'
                : isZh
                  ? '逐句追问 Robin Hale 的当晚行踪，寻找证词裂痕'
                  : 'Question Robin Hale line by line and expose the gap'}
          </h1>
        </div>
        <button type="button" className="btn-text" onClick={onGoCctv}>
          {isZh ? '← 回看电梯监控' : '← Back to CCTV'}
        </button>
      </div>

      <div className="vs-interrogation">
        {/* Left: Portrait + Emotional Staging */}
        <aside className="vs-portrait-col">
          <div
            className={`vs-portrait-frame${emotion.intensity === 'reversal' ? ' fh-frame-reversal' : emotion.intensity === 'tense' ? ' fh-frame-tense' : ''}`}
          >
            <img
              src={
                canShowAlternate && portraitVariant === 'private'
                  ? ROBIN_PRIVATE_SRC
                  : ROBIN_PUBLIC_SRC
              }
              alt="Robin Hale"
              className={`vs-portrait-img${reversalFlash ? ' fh-portrait-reveal' : ''}`}
              data-testid="fh-robin-portrait"
            />
          </div>
          <div className="vs-portrait-meta">
            <p className="vs-portrait-name">Robin Hale</p>
            <span>
              {resolvedT05
                ? isZh
                  ? '供述版本 v3'
                  : 'Statement v3'
                : resolvedT02
                  ? isZh
                    ? '供述版本 v2'
                    : 'Statement v2'
                  : isZh
                    ? '原始笔录 v1'
                    : 'Statement v1'}
            </span>
          </div>
          <p
            className={`fh-emotion-line is-${emotion.intensity}`}
            data-testid="fh-robin-emotion"
          >
            {emotion.label}
          </p>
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
                data-testid="fh-robin-alt-portrait-btn"
                onClick={() => setPortraitVariant('private')}
              >
                {isZh ? '另一外观' : 'Alternate'}
              </button>
            </div>
          ) : null}
        </aside>

        {/* Right: Dialogue Stage */}
        <div className="vs-dialogue-col">
          <div
            className={`vs-stage-box${emotion.intensity === 'reversal' ? ' is-reversal' : ''}`}
            data-testid="fh-dialogue-box"
          >
            <p className="vs-q-line">{pick(activeNode.playerQuestion)}</p>
            <p className="vs-reply-line" data-testid="fh-reply-beat">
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
                    data-testid="fh-next-beat-btn"
                    onClick={() => setBeatIndex((b) => b + 1)}
                  >
                    {isZh
                      ? `继续 (${safeBeatIdx + 1}/${replyBeats.length}) →`
                      : `Next (${safeBeatIdx + 1}/${replyBeats.length}) →`}
                  </button>
                ) : null}
              </div>

              {showConfrontButton ? (
                <button
                  type="button"
                  className="btn-cta"
                  data-testid="fh-present-evidence-btn"
                  onClick={() => {
                    setFeedback(null);
                    setTrayOpen(true);
                  }}
                >
                  {canConfrontT05
                    ? isZh
                      ? '出示研究条项质证 →'
                      : 'Present Clause →'
                    : isZh
                      ? '出示证据反驳 →'
                      : 'Present Evidence →'}
                </button>
              ) : null}
            </div>
          </div>

          {feedback ? (
            <div
              className={`vs-feedback-banner${feedback.ok ? ' is-ok' : ''}`}
              role="status"
              data-testid="fh-confront-feedback"
            >
              <strong>{feedback.title}</strong>
              <span>{feedback.body}</span>
            </div>
          ) : null}

          <div className="vs-topics-list" aria-label={isZh ? '追问议题' : 'Topics'}>
            <span className="fh-meta-label">{isZh ? '选择追问议题' : 'TOPICS'}</span>
            {visibleNodes.map((node) => {
              const isNew =
                (node.phase === 't01_hypothesis' ||
                  node.phase === 't02_reversal' ||
                  node.phase === 't05_final_statement') &&
                !askedIds.includes(node.id);
              return (
                <button
                  key={node.id}
                  type="button"
                  className={`vs-topic-btn${activeNode.id === node.id ? ' is-active' : ''}${isNew ? ' is-new' : ''}`}
                  data-testid={`fh-topic-${node.id}`}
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

          {/* Non-linear Next Steps after T02 */}
          {resolvedT02 ? (
            <div className="fh-beat-card" data-testid="fh-t02-fork-card">
              <p className="fh-beat-tag">
                {resolvedT05
                  ? isZh
                    ? '伴侣线供述已闭环 · 待法医复核'
                    : 'PARTNER STATEMENTS COMPLETE'
                  : isZh
                    ? '新线索已开放 · 自主选择调查方向'
                    : 'NEW LEADS UNLOCKED · CHOOSE YOUR PATH'}
              </p>
              <h2 className="fh-plate-title">
                {resolvedT05
                  ? isZh
                    ? '返回法医复核室，或转查律师与公司权益'
                    : 'Return to forensic review or investigate counsel & IP'
                  : isZh
                    ? '两条独立调查线现已同时开启'
                    : 'Two independent leads are now open'}
              </h2>
              <p className="fh-body">
                {isZh
                  ? '办公区生理监测与法医附件（药物秘密线），以及律师往来与公司权益档案（商业动机线）均可自由先后查证。'
                  : 'Office telemetry & lab findings (secret research line) and counsel logs & IP rights (commercial motive line) may be pursued in any order.'}
              </p>
              <div className="fh-action-row">
                <button
                  type="button"
                  className="btn-cta"
                  data-testid="fh-go-medical-btn"
                  onClick={onGoMedical}
                >
                  {resolvedT05
                    ? isZh
                      ? '返回法医复核室 →'
                      : 'Return to Forensic Review →'
                    : isZh
                      ? '追查药物与法医线 →'
                      : 'Investigate Drug & Forensics →'}
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  data-testid="fh-go-lawyer-btn"
                  onClick={onGoLawyer}
                >
                  {isZh ? '转查律师与商业动机 →' : 'Investigate Lawyer & Motive →'}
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
                {canConfrontT05
                  ? isZh
                    ? '出示哪一份记录追问“装扮”说辞？'
                    : 'Present a record challenging the attire claim'
                  : isZh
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
              {availableCards.map((ev) => {
                const locked = Boolean(ev.requiresLogSync && !cctvLogSynced);
                const active = selectedEvidenceId === ev.itemId;
                return (
                  <button
                    key={ev.itemId}
                    type="button"
                    className={`vs-tray-card${active ? ' is-selected' : ''}`}
                    style={{ textAlign: 'left', cursor: 'pointer' }}
                    data-testid={`fh-evidence-${ev.itemId}`}
                    onClick={() => {
                      if (locked) {
                        onSyncCctvLog();
                      }
                      setSelectedEvidenceId(ev.itemId);
                    }}
                  >
                    <span className="vs-tray-meta">
                      {ev.code}
                      {locked ? (isZh ? ' · 点击同步带入' : ' · Click to sync') : ''}
                    </span>
                    <h4>{pick(ev.title)}</h4>
                    <p>{pick(ev.keyFact)}</p>
                  </button>
                );
              })}
            </div>

            <div className="inv-deduce-footer">
              <span className="vs-tray-meta">
                {isZh ? '用客观记录质证当前陈述' : 'Challenge the current testimony'}
              </span>
              <button
                type="button"
                className="btn-cta"
                disabled={!selectedEvidenceId}
                data-testid="fh-submit-present-btn"
                onClick={handlePresentEvidence}
              >
                {isZh ? '出示此记录 →' : 'Present →'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
