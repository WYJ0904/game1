import { useMemo, useState } from 'react';
import { resolvePublicAssetUrl } from '@/app/assetUrl';
import type {
  CaseProgressState,
  LawyerInterviewNode,
  LawyerInterviewTopicId,
} from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';
import { getVisibleLawyerInterviewNodes } from '@/modules/workbench';

const ELLIOT_SRC = resolvePublicAssetUrl('/assets/characters/elliot_shaw.webp');

interface ContactItem {
  readonly id: string;
  readonly day: string;
  readonly time: string;
  readonly kind: 'call' | 'meeting';
  readonly overlapsDraft: boolean;
  readonly summary: LocalizedText;
  readonly milestone: LocalizedText;
}

const CONTACT_TIMELINE: readonly ContactItem[] = [
  {
    id: 'LC-01',
    day: '-26 天',
    time: '19:42',
    kind: 'call',
    overlapsDraft: false,
    summary: { 'zh-CN': '私人通话 · 09m18s', 'en-US': 'Private call · 09m18s' },
    milestone: {
      'zh-CN': 'Alex 初次咨询个人权益独立',
      'en-US': 'Alex first consults on independent IP',
    },
  },
  {
    id: 'LC-03',
    day: '-18 天',
    time: '13:15',
    kind: 'meeting',
    overlapsDraft: true,
    summary: {
      'zh-CN': '非工作地点会面 · 约 55 分钟',
      'en-US': 'Off-site meeting · ~55 min',
    },
    milestone: {
      'zh-CN': '重合：Alex 明确下季度离职意向',
      'en-US': 'Overlap: Alex confirms departure intent',
    },
  },
  {
    id: 'LC-04',
    day: '-14 天',
    time: '20:16',
    kind: 'call',
    overlapsDraft: true,
    summary: {
      'zh-CN': '私人通话 · 16m02s（最长）',
      'en-US': 'Private call · 16m02s (longest)',
    },
    milestone: {
      'zh-CN': '关键：E08-B 草案初稿生成后 3 小时内',
      'en-US': 'Key: <3h after E08-B draft created',
    },
  },
  {
    id: 'LC-05',
    day: '-11 天',
    time: '18:50',
    kind: 'call',
    overlapsDraft: true,
    summary: {
      'zh-CN': '私人通话 · Daniel 主动回拨',
      'en-US': 'Private call · Daniel callback',
    },
    milestone: {
      'zh-CN': '重合：权益转出条款修订期',
      'en-US': 'Overlap: IP transfer clause revision',
    },
  },
  {
    id: 'LC-06',
    day: '-7 天',
    time: '20:30',
    kind: 'meeting',
    overlapsDraft: true,
    summary: {
      'zh-CN': '港湾书社私密阅览室会面 · 约 40 分钟',
      'en-US': 'Off-site lounge meeting · ~40 min',
    },
    milestone: {
      'zh-CN': '关键：草案仍处于待签署未生效状态',
      'en-US': 'Key: Draft still unsigned / unenacted',
    },
  },
  {
    id: 'LC-08',
    day: '-2 天',
    time: '19:14',
    kind: 'call',
    overlapsDraft: true,
    summary: {
      'zh-CN': '私人通话 · 案发前最后联络',
      'en-US': 'Private call · Final contact',
    },
    milestone: {
      'zh-CN': '新遗嘱草案仍未签署生效',
      'en-US': 'Draft will still unsigned',
    },
  },
];

interface WorkOrderCard {
  readonly id: 'WO-01' | 'WO-02' | 'WO-03';
  readonly code: string;
  readonly when: LocalizedText;
  readonly title: LocalizedText;
  readonly status: LocalizedText;
  readonly detail: LocalizedText;
  readonly isExecutiveReceipt?: boolean;
}

const MAINTENANCE_ORDERS: readonly WorkOrderCard[] = [
  {
    id: 'WO-01',
    code: 'MNT-2045-0412',
    when: { 'zh-CN': '案发前 6 周', 'en-US': '6 weeks prior' },
    title: { 'zh-CN': '季度巡检 · 建议复检', 'en-US': 'Quarterly watch · Recheck' },
    status: {
      'zh-CN': '设施内部归档（未抄送管理层）',
      'en-US': 'Internal log (not sent to exec)',
    },
    detail: {
      'zh-CN': '记录智能玻璃组件边缘承压老化与响应波动，建议专项复检。',
      'en-US':
        'Notes edge fatigue and response drift on the fictional smart-glass assembly.',
    },
  },
  {
    id: 'WO-02',
    code: 'MNT-2045-0503',
    when: { 'zh-CN': '案发前 3 周', 'en-US': '3 weeks prior' },
    title: {
      'zh-CN': '高风险预警 · 待更换',
      'en-US': 'High Risk · Pending Replacement',
    },
    status: {
      'zh-CN': '已触发升级抄送 CEO',
      'en-US': 'Escalated & copied to CEO',
    },
    detail: {
      'zh-CN': '标记虚构智能玻璃组件存在电气与面板脆弱隐患，排期尚未执行。',
      'en-US':
        'Flags internal electrical and panel vulnerability; replacement unexecuted.',
    },
  },
  {
    id: 'WO-03',
    code: 'MNT-2045-0508',
    when: { 'zh-CN': '案发前 2 周', 'en-US': '2 weeks prior' },
    title: {
      'zh-CN': 'CEO 签收确认单',
      'en-US': 'CEO Signed Acknowledgment',
    },
    status: {
      'zh-CN': 'Daniel Reed 已签收 · 备注暂缓停用',
      'en-US': 'Signed by Daniel Reed · Deferred',
    },
    detail: {
      'zh-CN':
        'Daniel Reed 签收知悉高风险报告，但备注“暂缓临时停用，纳入下季度更换预算”。',
      'en-US': 'Daniel Reed signed the notice, deferring shutdown to next quarter.',
    },
    isExecutiveReceipt: true,
  },
];

export interface LawyerMotiveActProps {
  readonly progress: CaseProgressState;
  readonly inspectedLegalOverlap: boolean;
  readonly inspectedMaintenanceReceipt: boolean;
  readonly onMarkOverlapInspected: () => void;
  readonly onMarkReceiptInspected: () => void;
  readonly onResolveT06: () => void;
  readonly onResolveT07: () => void;
  readonly onGoMedical: () => void;
  readonly onGoHandoff: () => void;
}

/**
 * Act 5: Lawyer Inquiry, Legal Rights & Commercial Motive (T06, T07).
 * Distinct evidence-native interactions:
 *   5A) Contact vs. Draft-Will Timeline Overlap + Elliot Shaw live interview (T06)
 *   5B) Active Will vs. Unenacted Draft Efficacy Comparison (E08-A vs E08-B)
 *   5C) Maintenance Work-Order Receipt Stack + Active IP -> CEO Motive Filing (T07)
 */
export function LawyerMotiveAct({
  progress,
  inspectedLegalOverlap,
  inspectedMaintenanceReceipt,
  onMarkOverlapInspected,
  onMarkReceiptInspected,
  onResolveT06,
  onResolveT07,
  onGoMedical,
  onGoHandoff,
}: LawyerMotiveActProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const resolvedT02 = progress.resolvedTriggerIds.includes('T02');
  const resolvedT06 = progress.resolvedTriggerIds.includes('T06');
  const resolvedT07 = progress.resolvedTriggerIds.includes('T07');

  const [filterMode, setFilterMode] = useState<'all' | 'overlap'>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<WorkOrderCard['id']>('WO-01');
  const [pickedActiveClause, setPickedActiveClause] = useState<boolean>(false);
  const [t07Feedback, setT07Feedback] = useState<{ ok: boolean; text: string } | null>(
    null,
  );

  const initialTopic: LawyerInterviewTopicId = resolvedT06
    ? 'LI-T06-PAST-CASE'
    : 'LI-CONTACTS';
  const [askedIds, setAskedIds] = useState<LawyerInterviewTopicId[]>([initialTopic]);
  const [activeTopicId, setActiveTopicId] =
    useState<LawyerInterviewTopicId>(initialTopic);

  const visibleNodes = useMemo(
    () => getVisibleLawyerInterviewNodes(progress, askedIds),
    [progress, askedIds],
  );
  const activeNode: LawyerInterviewNode =
    visibleNodes.find((n) => n.id === activeTopicId) ?? visibleNodes[0]!;

  if (!resolvedT02) {
    return (
      <section className="fh-scene" data-testid="fh-lawyer-locked">
        <div className="fh-beat-card">
          <p className="fh-beat-tag">
            {isZh ? '尚未开放商业背景档案' : 'CORPORATE FILES LOCKED'}
          </p>
          <h2 className="fh-plate-title">
            {isZh
              ? '完成伴侣行踪核验后开放律师与权益档案'
              : 'Verify the partner’s alibi to unlock counsel & IP files'}
          </h2>
          <button type="button" className="btn-cta" onClick={onGoMedical}>
            {isZh ? '返回前序调查 →' : 'Return →'}
          </button>
        </div>
      </section>
    );
  }

  const shownContacts =
    filterMode === 'overlap'
      ? CONTACT_TIMELINE.filter((c) => c.overlapsDraft)
      : CONTACT_TIMELINE;
  const activeOrder =
    MAINTENANCE_ORDERS.find((o) => o.id === selectedOrderId) ?? MAINTENANCE_ORDERS[0]!;

  const handleConfrontElliot = () => {
    onMarkOverlapInspected();
    onResolveT06();
    setActiveTopicId('LI-T06-PAST-CASE');
    setAskedIds((prev) =>
      prev.includes('LI-T06-PAST-CASE') ? prev : [...prev, 'LI-T06-PAST-CASE'],
    );
  };

  const handleSubmitMotiveFile = () => {
    if (!resolvedT06) {
      setT07Feedback({
        ok: false,
        text: isZh
          ? '请先在 5A 中核实律师私下往来与草案窗口的重合关系。'
          : 'First verify the lawyer contact overlap in 5A.',
      });
      return;
    }
    if (!inspectedMaintenanceReceipt || !pickedActiveClause) {
      setT07Feedback({
        ok: false,
        text: isZh
          ? '请同时确认：① 现行有效遗嘱（E08-A）的身故归属条款；② 维修档案中 Daniel Reed 已签收的高风险工单（MNT-2045-0508）。'
          : 'Confirm both the active will clause (E08-A) and Daniel Reed’s signed risk receipt (MNT-2045-0508).',
      });
      return;
    }
    onResolveT07();
    setT07Feedback({
      ok: true,
      text: isZh
        ? '商业动机与事前风险知情已合卷：面对这两项记录，CEO Daniel Reed 主动提出供述。但供述本身不能替代对系统实际执行结果的独立核查。'
        : 'Commercial motive & risk awareness filed: confronted with both records, CEO Daniel Reed offers a statement. A confession never substitutes for execution verification.',
    });
  };

  return (
    <section
      className="fh-scene"
      aria-label={isZh ? '律师调查与商业动机' : 'Lawyer Inquiry & Motive'}
      data-testid="fh-lawyer-act"
    >
      <div className="fh-scene-head">
        <div>
          <p className="fh-kicker">
            {isZh
              ? '05 · 律师调查、权益与商业动机'
              : '05 · COUNSEL, RIGHTS & COMMERCIAL MOTIVE'}
          </p>
          <h1 className="fh-title">
            {isZh
              ? '排查未记录的私下往来，核清权益差额与事前风险知情'
              : 'Audit unlogged contacts, legal stakes, and prior risk receipts'}
          </h1>
        </div>
        <button type="button" className="btn-text is-bright" onClick={onGoMedical}>
          {isZh ? '切换：药物与法医线 →' : 'Switch: Drug & Forensics →'}
        </button>
      </div>

      {/* Step 5A: Contact Timeline Overlap + Elliot Shaw Live Interview */}
      <article className="fh-module-block" data-testid="fh-step-t06">
        <div className="fh-module-head">
          <div>
            <p className="fh-meta-label">
              {isZh
                ? '5A · 律师私下往来（E07-A） × 未生效草案窗口（E08-B）'
                : '5A · CONTACT LOG (E07-A) × DRAFT WINDOW (E08-B)'}
            </p>
            <h2 className="fh-sub-title">
              {isZh
                ? '叠加草案筹备期，当面质证私人律师 Elliot Shaw'
                : 'Overlay the draft timeline and confront counsel Elliot Shaw'}
            </h2>
          </div>
          {resolvedT06 ? (
            <span className="fh-done-mark" data-testid="fh-t06-done">
              {isZh ? '已质证 · 补充供述 v2' : 'Verified · Statement v2'}
            </span>
          ) : null}
        </div>

        <div className="fh-lawyer-grid">
          <div className="fh-timeline-col">
            <div className="vs-ctrl-group">
              <button
                type="button"
                className={`vs-ctrl-btn${filterMode === 'all' ? ' is-active' : ''}`}
                onClick={() => setFilterMode('all')}
              >
                {isZh ? '全部联络' : 'All'}
              </button>
              <button
                type="button"
                className={`vs-ctrl-btn${filterMode === 'overlap' ? ' is-active' : ''}`}
                data-testid="fh-filter-overlap-btn"
                onClick={() => {
                  setFilterMode('overlap');
                  onMarkOverlapInspected();
                }}
              >
                {isZh ? '仅看叠合草案窗口' : 'Highlight Draft Overlap'}
              </button>
            </div>

            <div className="fh-contact-list">
              {shownContacts.map((c) => (
                <div
                  key={c.id}
                  className={`fh-contact-row${c.overlapsDraft ? ' is-overlap' : ''}`}
                >
                  <span className="fh-meta-label">
                    {c.day} · {c.time}
                  </span>
                  <span className="fh-body">{pick(c.summary)}</span>
                  <span className="fh-muted">{pick(c.milestone)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="fh-elliot-col">
            <div className="fh-elliot-head">
              <img src={ELLIOT_SRC} alt="Elliot Shaw" className="fh-elliot-avatar" />
              <div>
                <p className="vs-portrait-name">Elliot Shaw</p>
                <span className="fh-muted">
                  {resolvedT06
                    ? isZh
                      ? '补充供述 v2 · 已承认泄密（不知杀人意图）'
                      : 'Statement v2 · Admitted tip-off'
                    : isZh
                      ? '初次说明 v1 · 称仅为常规沟通'
                      : 'Statement v1 · Routine check-ins'}
                </span>
              </div>
            </div>

            <div className="vs-stage-box">
              <p className="vs-q-line">{pick(activeNode.playerQuestion)}</p>
              <p className="vs-reply-line">{pick(activeNode.lawyerReply)}</p>
              <p className="vs-demeanor">{pick(activeNode.demeanorNote)}</p>
            </div>

            <div className="vs-topics-list">
              {visibleNodes.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  className={`vs-topic-btn${activeNode.id === node.id ? ' is-active' : ''}`}
                  data-testid={`fh-lawyer-topic-${node.id}`}
                  onClick={() => {
                    setActiveTopicId(node.id);
                    setAskedIds((prev) =>
                      prev.includes(node.id) ? prev : [...prev, node.id],
                    );
                  }}
                >
                  <span>{pick(node.topicLabel)}</span>
                  <span className="vs-monitor-meta">{node.statementVersionRef}</span>
                </button>
              ))}
            </div>

            {!resolvedT06 ? (
              <button
                type="button"
                className="btn-cta"
                disabled={!inspectedLegalOverlap && filterMode !== 'overlap'}
                data-testid="fh-confront-elliot-btn"
                onClick={handleConfrontElliot}
              >
                {isZh
                  ? '出示叠合记录质证 Elliot（E07-A × E08-B） →'
                  : 'Confront Elliot with Overlap →'}
              </button>
            ) : null}
          </div>
        </div>
      </article>

      {resolvedT06 && !resolvedT07 && (
        <div className="fh-action-row">
          <button
            className="btn-outline"
            type="button"
            data-testid="fh-independent-audit"
            onClick={onGoHandoff}
          >
            {isZh
              ? '暂缓质证，先查系统记录 →'
              : 'Check system records before confrontation →'}
          </button>
        </div>
      )}
      {/* Step 5B: Active Will vs Unenacted Draft Efficacy Comparison */}
      <article className="fh-module-block" data-testid="fh-step-e08-compare">
        <div className="fh-module-head">
          <div>
            <p className="fh-meta-label">
              {isZh
                ? '5B · 法律文件效力对照（E08-A vs E08-B）'
                : '5B · LEGAL INSTRUMENT COMPARISON (E08-A vs E08-B)'}
            </p>
            <h2 className="fh-sub-title">
              {isZh
                ? '确认哪一份文件在案发当晚具有法律约束力'
                : 'Identify which document held legal force on incident night'}
            </h2>
          </div>
        </div>

        <div className="fh-legal-pair">
          <div
            className={`fh-legal-doc is-enacted${pickedActiveClause ? ' is-picked' : ''}`}
          >
            <span className="fh-beat-tag">
              {isZh ? '现行有效 · E08-A' : 'LEGALLY ACTIVE · E08-A'}
            </span>
            <h3 className="fh-plate-title">
              {isZh ? '已公证核心技术权益与现行遗嘱' : 'Active Core IP & Notarized Will'}
            </h3>
            <p className="fh-body">
              {isZh
                ? '若 Alex 在修改完成前身故，核心技术权益直接归属 Veyl Systems。'
                : 'If Alex dies before amendment, core technical rights transfer to Veyl Systems.'}
            </p>
            <button
              type="button"
              className="btn-outline"
              data-testid="fh-pick-e08a-btn"
              onClick={() => {
                setPickedActiveClause(true);
                setT07Feedback(null);
              }}
            >
              {pickedActiveClause
                ? isZh
                  ? '已标记为有效依据 ✓'
                  : 'Marked as Binding ✓'
                : isZh
                  ? '标记此份为现行有效依据'
                  : 'Mark as Binding Instrument'}
            </button>
          </div>

          <div className="fh-legal-doc is-draft">
            <span className="fh-meta-label">
              {isZh ? '待签署 / 未生效 · E08-B' : 'UNSIGNED / UNENACTED · E08-B'}
            </span>
            <h3 className="fh-plate-title">
              {isZh ? '离职独立创业与遗嘱修改草案' : 'Departure & Draft Will Amendment'}
            </h3>
            <p className="fh-body">
              {isZh
                ? '拟将核心权益移出公司，但截至案发尚未签署公证，不具法律效力——它揭示的是 CEO 所面临的倒计时压力。'
                : 'Would move core IP out of the company, yet remained unsigned — explaining the urgency, not active rights.'}
            </p>
          </div>
        </div>
      </article>

      {/* Step 5C: Maintenance Work Orders + Daniel Reed Receipt -> T07 */}
      <article className="fh-module-block" data-testid="fh-step-t07">
        <div className="fh-module-head">
          <div>
            <p className="fh-meta-label">
              {isZh
                ? '5C · 设施维修风险工单（E09-A） × 商业动机合卷'
                : '5C · RISK WORK ORDERS (E09-A) × MOTIVE FILING'}
            </p>
            <h2 className="fh-sub-title">
              {isZh
                ? '翻阅历史工单，确认管理层事前是否知悉安全隐患'
                : 'Check the maintenance chain for executive awareness of risk'}
            </h2>
          </div>
          {resolvedT07 ? (
            <span className="fh-done-mark" data-testid="fh-t07-done">
              {isZh ? '已合卷 · 认罪已解锁' : 'Filed · Confession Open'}
            </span>
          ) : null}
        </div>

        <div className="fh-order-grid">
          {MAINTENANCE_ORDERS.map((order) => {
            const active = selectedOrderId === order.id;
            return (
              <button
                key={order.id}
                type="button"
                className={`fh-order-card${active ? ' is-active' : ''}`}
                data-testid={`fh-order-${order.id}`}
                onClick={() => {
                  setSelectedOrderId(order.id);
                  if (order.isExecutiveReceipt) {
                    onMarkReceiptInspected();
                  }
                  setT07Feedback(null);
                }}
              >
                <span className="fh-meta-label">
                  {order.code} · {pick(order.when)}
                </span>
                <strong>{pick(order.title)}</strong>
                <span className="fh-muted">{pick(order.status)}</span>
              </button>
            );
          })}
        </div>

        <div className="fh-callout-line">
          <p className="fh-body">{pick(activeOrder.detail)}</p>
        </div>

        {!resolvedT07 ? (
          <div className="fh-action-row">
            <button
              type="button"
              className="btn-cta"
              data-testid="fh-submit-t07-btn"
              onClick={handleSubmitMotiveFile}
            >
              {isZh
                ? '合卷提交 CEO 商业动机与风险知情 →'
                : 'File Motive & Risk Acknowledgment →'}
            </button>
          </div>
        ) : null}

        {t07Feedback ? (
          <div
            className={`vs-feedback-banner${t07Feedback.ok ? ' is-ok' : ''}`}
            role="status"
            data-testid="fh-t07-feedback"
          >
            <span>{t07Feedback.text}</span>
          </div>
        ) : null}

        {resolvedT07 ? (
          <div className="fh-beat-card" data-testid="fh-t07-handoff-card">
            <p className="fh-beat-tag">
              {isZh ? '认罪之后 · 新线索已浮现' : 'AFTER THE CONFESSION'}
            </p>
            <h2 className="fh-plate-title">
              {isZh
                ? 'CEO 主动认罪，但动机与供述绝不能替代实际因果核验'
                : 'CEO confession recorded — motive never proves actual causation'}
            </h2>
            <p className="fh-body">
              {isZh
                ? '继续追查案发当晚的设备运行记录与底层系统审计日志，确认表面完美的供述是否真的与事实一致。'
                : 'Continue into facility runtime records and system audit logs to test whether the confession matches what actually happened.'}
            </p>
            <button
              type="button"
              className="btn-cta"
              data-testid="fh-go-handoff-btn"
              onClick={onGoHandoff}
            >
              {isZh ? '进入下一幕：核验真相 →' : 'Continue to Truth Review →'}
            </button>
          </div>
        ) : null}
      </article>
    </section>
  );
}
