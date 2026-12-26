import { useState } from 'react';
import {
  FIRST_HALF_TRIGGER_IDS,
  type FirstHalfActId,
  type SecondHalfHandoffSnapshot,
} from '@/modules/firstHalf';
import { useI18n } from '@/modules/i18n';

export interface SecondHalfHandoffActProps {
  readonly snapshot: SecondHalfHandoffSnapshot;
  readonly onOpenAct: (act: FirstHalfActId) => void;
  readonly onOpenFallbackWorkbench: () => void;
  readonly onResetFirstHalf: () => void;
}

/**
 * Act 6: Honest Hand-off Console bridging First Half (S1–S4, T01–T07)
 * to the independently developed Second Half (S5–S6, T08–T11).
 * Strictly derived from live engine progress — zero hardcoded flags.
 */
export function SecondHalfHandoffAct({
  snapshot,
  onOpenAct,
  onOpenFallbackWorkbench,
  onResetFirstHalf,
}: SecondHalfHandoffActProps) {
  const { locale } = useI18n();
  const isZh = locale === 'zh-CN';
  const [jsonOpen, setJsonOpen] = useState(false);

  const resolvedSet = new Set(snapshot.progress.resolvedTriggerIds);
  const r = snapshot.secondHalfReadiness;

  const triggerLabels: Record<string, { act: FirstHalfActId; zh: string; en: string }> = {
    T01: { act: 'cctv', zh: '电梯动作关联假说', en: 'CCTV Gesture Link' },
    T02: { act: 'interrogation', zh: '伴侣行踪质证与身份反转', en: 'Partner Reversal' },
    T03: { act: 'medical', zh: '生理异常与研究入口', en: 'Telemetry Anomaly Link' },
    T04: { act: 'medical', zh: 'CF-RX-07 条项印证', en: 'Research Rule Match' },
    T05: { act: 'interrogation', zh: '死后效应质证 (v3)', en: 'Post-Mortem Statement' },
    T06: { act: 'lawyer', zh: '律师往来重叠质证', en: 'Lawyer Contact Overlap' },
    T07: { act: 'lawyer', zh: '商业动机与风险合卷', en: 'Motive & Risk Filing' },
  };

  return (
    <section
      className="fh-scene"
      aria-label={isZh ? '后半段交接台' : 'Second-Half Handoff'}
      data-testid="fh-handoff-act"
    >
      <div className="fh-scene-head">
        <div>
          <p className="fh-kicker">
            {isZh
              ? `06 · 前后半段交接台 · SCHEMA v${snapshot.schemaVersion}`
              : `06 · HANDOFF CONSOLE · SCHEMA v${snapshot.schemaVersion}`}
          </p>
          <h1 className="fh-title">
            {resolvedSet.has('T07')
              ? isZh
                ? '已达认罪交接节点：可移交后半段核验真实死因'
                : 'Confession handoff reached — ready for late-case verification'
              : snapshot.nonLinearAuditEligible
                ? isZh
                  ? '已具备非线性提前审计条件，但部分前半段线索仍待补查'
                  : 'Eligible for early non-linear audit (some first-half items open)'
                : isZh
                  ? '实时调查状态预览（尚未完成前半段主要节点）'
                  : 'Live progress preview (first-half milestones still open)'}
          </h1>
        </div>
      </div>

      {/* Live Trigger Progress Grid */}
      <article className="fh-module-block">
        <p className="fh-meta-label">
          {isZh
            ? `前半段真实推进状态（${snapshot.resolvedFirstHalfTriggers.length} / ${FIRST_HALF_TRIGGER_IDS.length}）`
            : `Live First-Half Progress (${snapshot.resolvedFirstHalfTriggers.length} / ${FIRST_HALF_TRIGGER_IDS.length})`}
        </p>
        <div className="fh-handoff-grid">
          {FIRST_HALF_TRIGGER_IDS.map((tid) => {
            const done = resolvedSet.has(tid);
            const meta = triggerLabels[tid]!;
            return (
              <button
                key={tid}
                type="button"
                className={`fh-handoff-cell${done ? ' is-done' : ''}`}
                data-testid={`fh-handoff-trigger-${tid}`}
                onClick={() => onOpenAct(meta.act)}
              >
                <span className="fh-meta-label">
                  {tid} ·{' '}
                  {done ? (isZh ? '已成立' : 'Resolved') : isZh ? '未完成' : 'Open'}
                </span>
                <span>{isZh ? meta.zh : meta.en}</span>
              </button>
            );
          })}
        </div>
      </article>

      {/* Codex Second-Half Readiness Checklist */}
      <article className="fh-module-block">
        <p className="fh-meta-label">
          {isZh
            ? '后半段（S5–S6 / T08–T11）实时接入就绪度'
            : 'Second-Half (S5–S6 / T08–T11) Live Readiness'}
        </p>
        <div className="fh-mini-timeline">
          <div className={`fh-tl-cell${r.canResolveT08 ? '' : ' is-ref'}`}>
            <span className="fh-tl-time">T08</span>
            <span className="fh-muted">
              {r.canResolveT08
                ? isZh
                  ? 'E05-B + E10-A 已解锁'
                  : 'E05-B + E10-A open'
                : isZh
                  ? '待解锁'
                  : 'Locked'}
            </span>
          </div>
          <div className={`fh-tl-cell${r.canResolveT09 ? '' : ' is-ref'}`}>
            <span className="fh-tl-time">T09</span>
            <span className="fh-muted">
              {r.canResolveT09
                ? isZh
                  ? 'E10-A + E10-B 已解锁'
                  : 'E10-A + E10-B open'
                : isZh
                  ? '待解锁'
                  : 'Locked'}
            </span>
          </div>
          <div className={`fh-tl-cell${r.hasConfessionV2 ? '' : ' is-ref'}`}>
            <span className="fh-tl-time">E10-C v2</span>
            <span className="fh-muted">
              {r.hasConfessionV2
                ? isZh
                  ? 'CEO 认罪笔录已开放'
                  : 'Confession open'
                : isZh
                  ? '待 T07 解锁'
                  : 'Pending T07'}
            </span>
          </div>
          <div className={`fh-tl-cell${r.hasIndependentDeathReviewV2 ? '' : ' is-ref'}`}>
            <span className="fh-tl-time">E02-A v2</span>
            <span className="fh-muted">
              {r.hasIndependentDeathReviewV2
                ? isZh
                  ? '独立死亡复核已开放'
                  : 'Death review open'
                : isZh
                  ? '待 T05 解锁'
                  : 'Pending T05'}
            </span>
          </div>
        </div>

        <p className="fh-muted">
          {isZh
            ? '边界说明：认罪笔录与商业动机均不构成致死因果；后半段由 Codex 独立开发，当前不合并其代码，点击下方可携带全部内存进度进入 /workbench 基线继续完成 T08–T11 与四种结局。'
            : 'Boundary: confession and motive never prove causation. Click below to carry live progress into /workbench to finish T08–T11 and all four endings.'}
        </p>

        <div className="fh-action-row">
          <button
            type="button"
            className="btn-cta"
            data-testid="fh-handoff-to-workbench-btn"
            onClick={onOpenFallbackWorkbench}
          >
            {isZh ? '携带进度进入完整工作台 (/workbench) →' : 'Continue in /workbench →'}
          </button>
          <button
            type="button"
            className="btn-outline"
            data-testid="fh-toggle-json-btn"
            onClick={() => setJsonOpen((o) => !o)}
          >
            {jsonOpen
              ? isZh
                ? '收起交接接口 JSON'
                : 'Hide Handoff JSON'
              : isZh
                ? '查看交接接口 JSON'
                : 'Inspect Handoff JSON'}
          </button>
          <button type="button" className="btn-text" onClick={onResetFirstHalf}>
            {isZh ? '重玩前半段' : 'Restart First Half'}
          </button>
        </div>

        {jsonOpen ? (
          <pre className="fh-json-preview" data-testid="fh-handoff-json">
            {JSON.stringify(
              {
                schemaVersion: snapshot.schemaVersion,
                caseId: snapshot.caseId,
                contentVersion: snapshot.contentVersion,
                sourceContainer: snapshot.sourceContainer,
                handoffReason: snapshot.handoffReason,
                resolvedFirstHalfTriggers: snapshot.resolvedFirstHalfTriggers,
                unresolvedFirstHalfTriggers: snapshot.unresolvedFirstHalfTriggers,
                nonLinearAuditEligible: snapshot.nonLinearAuditEligible,
                unlockedStageIds: snapshot.progress.unlockedStageIds,
                unlockedItemIds: snapshot.progress.unlockedItemIds,
                unlockedVersionKeys: snapshot.progress.unlockedVersionKeys,
                secondHalfReadiness: snapshot.secondHalfReadiness,
              },
              null,
              2,
            )}
          </pre>
        ) : null}
      </article>
    </section>
  );
}
