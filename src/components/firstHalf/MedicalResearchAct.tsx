import { useState } from 'react';
import { resolvePublicAssetUrl } from '@/app/assetUrl';
import type { CaseProgressState } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';

const ALEX_PUBLIC_SRC = resolvePublicAssetUrl('/assets/characters/alex_public.webp');
const ALEX_PRIVATE_SRC = resolvePublicAssetUrl('/assets/characters/alex_private.webp');

type CpId = 'CP-2040' | 'CP-2043' | 'CP-2047' | 'CP-2052';

interface TelemetryPoint {
  readonly id: CpId;
  readonly time: string;
  readonly x: number;
  readonly hrY: number;
  readonly isAnomaly?: boolean;
  readonly isDropout?: boolean;
  readonly label: LocalizedText;
  readonly note: LocalizedText;
}

const TELEMETRY_POINTS: readonly TelemetryPoint[] = [
  {
    id: 'CP-2040',
    time: '20:40',
    x: 68,
    hrY: 136,
    label: { 'zh-CN': '20:40 · 静息基线', 'en-US': '20:40 · Resting baseline' },
    note: {
      'zh-CN': '对象位于 CTO 办公区内，监测链路平稳正常。',
      'en-US': 'Subject inside CTO office; telemetry links stable.',
    },
  },
  {
    id: 'CP-2043',
    time: '20:43',
    x: 224,
    hrY: 128,
    label: { 'zh-CN': '20:43 · 轻度波动', 'en-US': '20:43 · Mild drift' },
    note: {
      'zh-CN': '指标刚出现小幅偏离，尚未越过异常阈值。',
      'en-US': 'Minor upward drift before threshold breach.',
    },
  },
  {
    id: 'CP-2047',
    time: '20:47',
    x: 412,
    hrY: 44,
    isAnomaly: true,
    label: { 'zh-CN': '20:47 · 骤升异常', 'en-US': '20:47 · Abrupt surge' },
    note: {
      'zh-CN':
        '心率与体表出汗急剧飙升，远超常态基线。传感器数据本身不证明争斗，但与未解释的实验室征象共同提示需调阅研究档案。',
      'en-US':
        'Sharp heart-rate and perspiration spike far above baseline. Together with E02-B lab anomalies, points to an undisclosed research record.',
    },
  },
  {
    id: 'CP-2052',
    time: '20:52+',
    x: 616,
    hrY: 174,
    isDropout: true,
    label: { 'zh-CN': '20:52+ · 信号失联', 'en-US': '20:52+ · Signal loss' },
    note: {
      'zh-CN':
        '严格边界：传感器信号中断只证明链路断开，绝不能直接当作死亡瞬间。死亡时间须以独立法医区间（20:52—21:00）为准。',
      'en-US':
        'Strict boundary: signal drop proves disconnection only—never instant time of death.',
    },
  },
];

interface RuleOption {
  readonly id: 'rule-01' | 'rule-02' | 'rule-03' | 'rule-05';
  readonly index: string;
  readonly title: LocalizedText;
  readonly body: LocalizedText;
}

const RULE_OPTIONS: readonly RuleOption[] = [
  {
    id: 'rule-01',
    index: '01',
    title: {
      'zh-CN': '性征持续转换直至再次使用',
      'en-US': 'Persistent somatic shift until reuse',
    },
    body: {
      'zh-CN':
        '仅说明外部身体性征为何保持变化，不能独自解释既往生育能力受损的医学检验征象。',
      'en-US':
        'Explains persistent somatic state, not irreversible fertility indicators.',
    },
  },
  {
    id: 'rule-02',
    index: '02',
    title: {
      'zh-CN': '反复使用导致不可逆生育能力损失',
      'en-US': 'Irreversible fertility loss from repeated use',
    },
    body: {
      'zh-CN':
        '即使再次转换回原身体性征也无法恢复；与 E02-B 实验室记录的未解释生殖系统征象直接吻合。',
      'en-US':
        'Irreversible even after shifting back; matches unexplained E02-B lab findings directly.',
    },
  },
  {
    id: 'rule-03',
    index: '03',
    title: {
      'zh-CN': '活体使用引发生理监测异常与大量出汗',
      'en-US': 'Live monitoring spike & heavy perspiration',
    },
    body: {
      'zh-CN': '解释的是 20:47 的传感器飙升，而非 E02-B 中标注的生殖系统征象。',
      'en-US': 'Explains the 20:47 sensor spike, not the reproductive lab addendum.',
    },
  },
  {
    id: 'rule-05',
    index: '05',
    title: {
      'zh-CN': '药物自身不是本案直接死因',
      'en-US': 'Not the direct cause of death',
    },
    body: {
      'zh-CN': '界定死因排除边界，但无法作为 E02-B 检验异常的直接对应条项。',
      'en-US': 'States the causal boundary, not the matching lab mechanism.',
    },
  },
];

export interface MedicalResearchActProps {
  readonly progress: CaseProgressState;
  readonly deathTimingReviewRequested: boolean;
  readonly selectedTelemetryCheckpointId: string | null;
  readonly matchedResearchRuleId: string | null;
  readonly onSelectTelemetryCheckpoint: (id: CpId) => void;
  readonly onResolveT03: () => void;
  readonly onResolveT04: (ruleId: string) => void;
  readonly onRequestDeathReview: () => void;
  readonly onReturnToRobinForT05: () => void;
  readonly onGoLawyer: () => void;
  readonly onGoHandoff: () => void;
}

/**
 * Act 4: Drug Secret & Forensic Review (T03, T04, and T05/E02-A v2 handoff).
 * Evidence-native interactions instead of repetitive 2-slot form pinning:
 *   4A) Interactive SVG Telemetry Oscilloscope -> link 20:47 spike with E02-B (T03)
 *   4B) CF-RX-07 Rule Audit Desk -> match Rule 02 to unseal Rule 04 (T04)
 *   4C) Return confrontation cue for Robin (T05) + Independent Death Review (E02-A v2)
 */
export function MedicalResearchAct({
  progress,
  deathTimingReviewRequested,
  selectedTelemetryCheckpointId,
  matchedResearchRuleId,
  onSelectTelemetryCheckpoint,
  onResolveT03,
  onResolveT04,
  onRequestDeathReview,
  onReturnToRobinForT05,
  onGoLawyer,
  onGoHandoff,
}: MedicalResearchActProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const resolvedT02 = progress.resolvedTriggerIds.includes('T02');
  const resolvedT03 = progress.resolvedTriggerIds.includes('T03');
  const resolvedT04 = progress.resolvedTriggerIds.includes('T04');
  const resolvedT05 = progress.resolvedTriggerIds.includes('T05');
  const hasAlexAlt = progress.unlockedPortraitAssetIds.includes(
    'ASSET-CHAR-ALEX-PRIVATE',
  );

  const [activeCpId, setActiveCpId] = useState<CpId>(
    (selectedTelemetryCheckpointId as CpId | null) ?? 'CP-2040',
  );
  const [t03Feedback, setT03Feedback] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [pickedRuleId, setPickedRuleId] = useState<RuleOption['id'] | null>(
    (matchedResearchRuleId as RuleOption['id'] | null) ?? null,
  );
  const [t04Feedback, setT04Feedback] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  const [alexPortrait, setAlexPortrait] = useState<'public' | 'private'>('private');

  const activeCp =
    TELEMETRY_POINTS.find((cp) => cp.id === activeCpId) ?? TELEMETRY_POINTS[0]!;

  if (!resolvedT02) {
    return (
      <section className="fh-scene" data-testid="fh-medical-locked">
        <div className="fh-beat-card">
          <p className="fh-beat-tag">
            {isZh ? '尚未取得办公区监测授权' : 'TELEMETRY LOCKED'}
          </p>
          <h2 className="fh-plate-title">
            {isZh
              ? '完成伴侣质证（T02）后开放 E05 生理监测档案'
              : 'Resolve the partner contradiction (T02) to open E05 telemetry'}
          </h2>
          <p className="fh-body">
            {isZh
              ? '在确认当晚到访矛盾后，系统将开放办公区健康监测缓存与商业权益档案。'
              : 'Office telemetry and corporate files open once the partner alibi gap is verified.'}
          </p>
          <button type="button" className="btn-cta" onClick={onReturnToRobinForT05}>
            {isZh ? '前往伴侣询问室 →' : 'Go to Interrogation →'}
          </button>
        </div>
      </section>
    );
  }

  const handleLinkAnomaly = () => {
    if (activeCpId !== 'CP-2047') {
      setT03Feedback({
        ok: false,
        text:
          activeCpId === 'CP-2052'
            ? isZh
              ? '20:52+ 仅表示传感器断连失联，不能作为活体生理异常峰值。请回到曲线中真正剧烈偏离基线的时刻。'
              : '20:52+ is a signal dropout, not a live physiological surge. Inspect the peak deviation.'
            : isZh
              ? '该时刻尚处于基线或轻微波动期，请继续向后检查曲线上的骤升节点。'
              : 'That point is still near baseline. Inspect the abrupt spike later in the trace.',
      });
      return;
    }
    onResolveT03();
    setT03Feedback({
      ok: true,
      text: isZh
        ? '已建立异常关联假说（T03）：秘密研究档案 E06（CF-RX-07）查阅权限已解锁。'
        : 'Hypothesis recorded (T03): Secret research archive E06 (CF-RX-07) is now unlocked.',
    });
  };

  const handleVerifyRule = () => {
    if (!pickedRuleId) return;
    if (pickedRuleId !== 'rule-02') {
      setT04Feedback({
        ok: false,
        text:
          pickedRuleId === 'rule-03'
            ? isZh
              ? '规则 03 解释的是 20:47 的监测异常与出汗，但无法直接解释 E02-B 中的未解生殖系统征象。'
              : 'Rule 03 explains the 20:47 spike, not the reproductive lab addendum.'
            : isZh
              ? '该条项不足以直接印证 E02-B 中记录的既往不可逆医学征象，请再核对 02 号条项。'
              : 'That clause does not directly match the irreversible lab findings in E02-B.',
      });
      return;
    }
    onResolveT04(pickedRuleId);
    setT04Feedback({
      ok: true,
      text: isZh
        ? '研究关联已确认（T04）：规则 04（E06-C 死后性征转换效应）已启封，E02-B 已更新至 v2，并解锁 Alex 另一状态正式肖像。药物自身仍非本案直接死因。'
        : 'Confirmed (T04): Rule 04 (E06-C) unsealed, E02-B updated to v2, and Alex’s alternate portrait unlocked. The drug itself is not the direct cause of death.',
    });
  };

  return (
    <section
      className="fh-scene"
      aria-label={isZh ? '药物秘密与法医复核' : 'Drug Secret & Forensics'}
      data-testid="fh-medical-act"
    >
      <div className="fh-scene-head">
        <div>
          <p className="fh-kicker">
            {isZh ? '04 · 药物秘密与法医复核' : '04 · DRUG SECRET & FORENSICS'}
          </p>
          <h1 className="fh-title">
            {isZh
              ? '追查 20:47 的异常生理曲线，核验未公开研究档案'
              : 'Trace the 20:47 physiological surge and audit the secret dossier'}
          </h1>
        </div>
        <button type="button" className="btn-text is-bright" onClick={onGoLawyer}>
          {isZh ? '切换：律师与商业动机 →' : 'Switch: Lawyer & Motive →'}
        </button>
      </div>

      {/* Step 4A: Interactive Telemetry Oscilloscope */}
      <article className="fh-module-block" data-testid="fh-step-t03">
        <div className="fh-module-head">
          <div>
            <p className="fh-meta-label">
              {isZh
                ? '4A · 办公区生理监测（E05-A） × 法医未解附件（E02-B v1）'
                : '4A · TELEMETRY (E05-A) × LAB ADDENDUM (E02-B v1)'}
            </p>
            <h2 className="fh-sub-title">
              {isZh
                ? '在曲线上定位关键异常时刻，申请调阅秘密研究档案'
                : 'Locate the key anomaly on the trace to request the secret research file'}
            </h2>
          </div>
          {resolvedT03 ? (
            <span className="fh-done-mark" data-testid="fh-t03-done">
              {isZh ? '已关联 · T03' : 'Resolved · T03'}
            </span>
          ) : null}
        </div>

        <div className="telemetry-trace-plate">
          <svg
            viewBox="0 0 720 220"
            className="telemetry-trace-svg"
            role="img"
            aria-label={isZh ? '办公区生理监测曲线' : 'Office telemetry curve'}
          >
            <line x1="40" y1="40" x2="690" y2="40" stroke="#1f2024" strokeWidth="1" />
            <line x1="40" y1="90" x2="690" y2="90" stroke="#1f2024" strokeWidth="1" />
            <line x1="40" y1="140" x2="690" y2="140" stroke="#1f2024" strokeWidth="1" />
            <line x1="40" y1="184" x2="690" y2="184" stroke="#27272a" strokeWidth="1" />
            {TELEMETRY_POINTS.map((cp) => (
              <line
                key={cp.id}
                x1={cp.x}
                y1="24"
                x2={cp.x}
                y2="184"
                stroke={
                  cp.id === activeCp.id
                    ? cp.isAnomaly
                      ? '#da291c'
                      : '#c9ccd1'
                    : '#27272a'
                }
                strokeWidth={cp.id === activeCp.id ? '1.5' : '1'}
                strokeDasharray={cp.isDropout ? '4 4' : undefined}
              />
            ))}
            <polyline
              fill="none"
              stroke="#767d88"
              strokeWidth="1.5"
              points="68,162 146,160 224,154 300,146 356,118 412,62 478,78 544,96 588,118"
            />
            <polyline
              fill="none"
              stroke="#767d88"
              strokeWidth="1"
              strokeDasharray="4 4"
              points="588,118 616,174 680,174"
            />
            <polyline
              fill="none"
              stroke="#ffffff"
              strokeWidth="2"
              points="68,136 146,134 224,128 300,118 356,88 412,44 478,66 544,82 588,104"
            />
            <polyline
              fill="none"
              stroke="#a7a7a7"
              strokeWidth="1.5"
              strokeDasharray="5 5"
              points="588,104 616,174 680,174"
            />
            {TELEMETRY_POINTS.map((cp) => {
              const isSelected = cp.id === activeCp.id;
              return (
                <g
                  key={cp.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setActiveCpId(cp.id);
                    onSelectTelemetryCheckpoint(cp.id);
                    setT03Feedback(null);
                  }}
                >
                  <rect
                    x={cp.x - 6}
                    y={cp.hrY - 6}
                    width="12"
                    height="12"
                    fill={isSelected ? (cp.isAnomaly ? '#da291c' : '#ffffff') : '#050505'}
                    stroke={cp.isAnomaly ? '#da291c' : '#ffffff'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={cp.x}
                    y="204"
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : '#767d88'}
                    fontSize="11"
                  >
                    {cp.time}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="telemetry-checkpoint-bar" role="group">
          {TELEMETRY_POINTS.map((cp) => (
            <button
              key={cp.id}
              type="button"
              className={`telemetry-checkpoint-btn${activeCpId === cp.id ? ' active' : ''}`}
              data-testid={`fh-cp-${cp.id}`}
              onClick={() => {
                setActiveCpId(cp.id);
                onSelectTelemetryCheckpoint(cp.id);
                setT03Feedback(null);
              }}
            >
              {pick(cp.label)}
            </button>
          ))}
        </div>

        <div className="fh-callout-line">
          <p className="fh-body">{pick(activeCp.note)}</p>
          <p className="fh-muted">
            {isZh
              ? '对照附件 E02-B v1：实验室检出生殖系统特殊征象及既往生育能力受损迹象，仅靠外观装扮无法解释。'
              : 'Paired lab note E02-B v1: unexplained reproductive findings and prior fertility loss indicators.'}
          </p>
        </div>

        {!resolvedT03 ? (
          <div className="fh-action-row">
            <button
              type="button"
              className="btn-cta"
              data-testid="fh-link-t03-btn"
              onClick={handleLinkAnomaly}
            >
              {isZh
                ? `以此节点（${activeCp.time}）关联 E02-B 并调阅研究档案 →`
                : `Link ${activeCp.time} with E02-B →`}
            </button>
          </div>
        ) : null}

        {t03Feedback ? (
          <div
            className={`vs-feedback-banner${t03Feedback.ok ? ' is-ok' : ''}`}
            role="status"
            data-testid="fh-t03-feedback"
          >
            <span>{t03Feedback.text}</span>
          </div>
        ) : null}
      </article>

      {/* Step 4B: CF-RX-07 Rule Audit (Unlocked after T03) */}
      {resolvedT03 ? (
        <article className="fh-module-block" data-testid="fh-step-t04">
          <div className="fh-module-head">
            <div>
              <p className="fh-meta-label">
                {isZh
                  ? '4B · 秘密研究档案 CF-RX-07（纯虚构设定 · E06-A/B）'
                  : '4B · SECRET RESEARCH DOSSIER CF-RX-07 (FICTIONAL · E06-A/B)'}
              </p>
              <h2 className="fh-sub-title">
                {isZh
                  ? '哪一条规则与 E02-B 的未解医学征象直接互证？'
                  : 'Which rule directly corroborates the E02-B forensic findings?'}
              </h2>
            </div>
            {resolvedT04 ? (
              <span className="fh-done-mark" data-testid="fh-t04-done">
                {isZh ? '已启封规则 04 · T04' : 'Rule 04 Unsealed · T04'}
              </span>
            ) : null}
          </div>

          <p className="fh-caption">
            {isZh
              ? '注：CF-RX-07 为纯虚构科幻设定，不含任何现实药物信息；药物本身并非本案直接死因。'
              : 'Note: CF-RX-07 is strictly fictional sci-fi worldbuilding and is not the direct cause of death.'}
          </p>

          <div className="fh-rule-grid">
            {RULE_OPTIONS.map((rule) => {
              const selected = pickedRuleId === rule.id;
              return (
                <button
                  key={rule.id}
                  type="button"
                  className={`fh-rule-btn${selected ? ' is-selected' : ''}`}
                  data-testid={`fh-rule-${rule.id}`}
                  onClick={() => {
                    setPickedRuleId(rule.id);
                    setT04Feedback(null);
                  }}
                >
                  <span className="fh-meta-label">
                    {isZh ? `规则 ${rule.index}` : `RULE ${rule.index}`}
                  </span>
                  <strong>{pick(rule.title)}</strong>
                  <span className="fh-muted">{pick(rule.body)}</span>
                </button>
              );
            })}
          </div>

          {!resolvedT04 ? (
            <div className="fh-action-row">
              <button
                type="button"
                className="btn-cta"
                disabled={!pickedRuleId}
                data-testid="fh-verify-t04-btn"
                onClick={handleVerifyRule}
              >
                {isZh ? '确认条项印证 →' : 'Confirm Match →'}
              </button>
            </div>
          ) : null}

          {t04Feedback ? (
            <div
              className={`vs-feedback-banner${t04Feedback.ok ? ' is-ok' : ''}`}
              role="status"
              data-testid="fh-t04-feedback"
            >
              <span>{t04Feedback.text}</span>
            </div>
          ) : null}

          {/* Unsealed Rule 04 + Alex Alternate Portrait Reveal */}
          {resolvedT04 ? (
            <div className="fh-unsealed-split" data-testid="fh-rule04-unsealed">
              <div className="fh-unsealed-copy">
                <p className="fh-beat-tag">
                  {isZh
                    ? '已启封 · 规则 04 / E06-C 死后性征转换效应'
                    : 'UNSEALED · RULE 04 / E06-C POST-MORTEM CLAUSE'}
                </p>
                <p className="fh-body">
                  {isZh
                    ? '在短时间死后窗口内使用 CF-RX-07，仍可改变部分外部与身体性征，但绝不会使死者复活，也不产生心率、出汗等活体反应。'
                    : 'Within a short post-mortem window, CF-RX-07 can shift certain physical sex characteristics without revival or living physiological signals.'}
                </p>
                <p className="fh-muted">
                  {isZh
                    ? '这直接动摇了 Robin 在 v2 证词中“一切只是私下装扮”的说辞——需要带着 E06-C 返场质证！'
                    : 'This challenges Robin’s v2 claim that appearance was purely attire — confront Robin with E06-C.'}
                </p>
                {!resolvedT05 ? (
                  <button
                    type="button"
                    className="btn-cta"
                    data-testid="fh-return-robin-btn"
                    onClick={onReturnToRobinForT05}
                  >
                    {isZh ? '带 E06-C 返场质证 Robin →' : 'Confront Robin with E06-C →'}
                  </button>
                ) : null}
              </div>

              {hasAlexAlt ? (
                <div className="fh-alex-reveal">
                  <div className="fh-mini-portrait-frame">
                    <img
                      src={
                        alexPortrait === 'private' ? ALEX_PRIVATE_SRC : ALEX_PUBLIC_SRC
                      }
                      alt="Alex Morgan"
                      className="vs-portrait-img"
                      data-testid="fh-alex-portrait"
                    />
                  </div>
                  <div className="vs-ctrl-group">
                    <button
                      type="button"
                      className={`vs-ctrl-btn${alexPortrait === 'public' ? ' is-active' : ''}`}
                      onClick={() => setAlexPortrait('public')}
                    >
                      {isZh ? 'Alex 公开' : 'Public'}
                    </button>
                    <button
                      type="button"
                      className={`vs-ctrl-btn${alexPortrait === 'private' ? ' is-active' : ''}`}
                      onClick={() => setAlexPortrait('private')}
                    >
                      {isZh ? 'Alex 另一状态' : 'Alternate'}
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </article>
      ) : null}

      {/* Step 4C: Independent Death-Timing Forensic Review (E02-A v2, after T05) */}
      {resolvedT05 ? (
        <article className="fh-module-block" data-testid="fh-step-e02a-v2">
          <div className="fh-module-head">
            <div>
              <p className="fh-meta-label">
                {isZh
                  ? '4C · 独立死亡时间复核（E02-A v2）'
                  : '4C · INDEPENDENT DEATH-TIMING REVIEW (E02-A v2)'}
              </p>
              <h2 className="fh-sub-title">
                {isZh
                  ? '核验 Robin 的“到场前已死亡”自述，不得仅凭口供下结论'
                  : 'Verify Robin’s claim independently — never rely on self-report alone'}
              </h2>
            </div>
            {deathTimingReviewRequested ? (
              <span className="fh-done-mark" data-testid="fh-death-review-done">
                {isZh ? '复核已完成' : 'Review Logged'}
              </span>
            ) : null}
          </div>

          {!deathTimingReviewRequested ? (
            <button
              type="button"
              className="btn-cta"
              data-testid="fh-request-death-review-btn"
              onClick={onRequestDeathReview}
            >
              {isZh
                ? '申请独立法医死亡时间复核（E02-A v2） →'
                : 'Request Independent Death Review →'}
            </button>
          ) : (
            <div className="fh-mini-timeline" data-testid="fh-death-review-result">
              <div className="fh-tl-cell">
                <span className="fh-tl-time">20:52—21:00</span>
                <span className="fh-muted">
                  {isZh
                    ? '法医独立估计死亡区间（E02-A v2）'
                    : 'Independent forensic death window'}
                </span>
              </div>
              <div className="fh-tl-cell">
                <span className="fh-tl-time">约 21:10</span>
                <span className="fh-muted">
                  {isZh ? '伴侣乘梯到访（E03-C）' : 'Partner elevator arrival (E03-C)'}
                </span>
              </div>
              <div className="fh-tl-cell is-ref">
                <span className="fh-tl-time">{isZh ? '复核边界' : 'Boundary'}</span>
                <span className="fh-muted">
                  {isZh
                    ? '死亡早于到场，但仍保留隐瞒与改变现场记录；真正死因待后半段核验。'
                    : 'Death preceded arrival; concealment remains noted. Actual cause stays open.'}
                </span>
              </div>
            </div>
          )}

          <div className="fh-action-row">
            <button
              type="button"
              className="btn-outline"
              onClick={onGoLawyer}
              data-testid="fh-medical-to-lawyer-btn"
            >
              {isZh ? '前往律师与商业动机线 →' : 'Proceed to Lawyer & Motive →'}
            </button>
            <button type="button" className="btn-text is-bright" onClick={onGoHandoff}>
              {isZh ? '查看前半段交接状态 →' : 'View Handoff Status →'}
            </button>
          </div>
        </article>
      ) : null}
    </section>
  );
}
