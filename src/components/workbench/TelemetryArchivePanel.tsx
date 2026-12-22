import { useState } from 'react';
import type { EvidenceItemId, EvidenceVersionId } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { LocalizedText } from '@/modules/i18n/types';

interface TelemetryArchivePanelProps {
  readonly itemId: 'E05-A' | 'E05-B';
  readonly unlockedItemIds: readonly EvidenceItemId[];
  readonly onOpenEvidence: (
    itemId: EvidenceItemId,
    versionId?: EvidenceVersionId,
  ) => void;
}

type TelemetryCheckpointId = 'CP-2040' | 'CP-2043' | 'CP-2047' | 'CP-2052';

interface TelemetryCheckpoint {
  readonly id: TelemetryCheckpointId;
  readonly time: string;
  readonly x: number;
  readonly hrY: number;
  readonly perspY: number;
  readonly isAnomaly?: boolean;
  readonly isDropout?: boolean;
  readonly label: LocalizedText;
  readonly source: LocalizedText;
  readonly channel: LocalizedText;
  readonly hrReading: LocalizedText;
  readonly perspirationReading: LocalizedText;
  readonly statusSummary: LocalizedText;
}

const TELEMETRY_CHECKPOINTS: readonly TelemetryCheckpoint[] = [
  {
    id: 'CP-2040',
    time: '20:40',
    x: 68,
    hrY: 136,
    perspY: 162,
    label: {
      'zh-CN': '20:40 · 在场基线',
      'en-US': '20:40 · Presence Baseline',
    },
    source: {
      'zh-CN': '办公区健康监测缓存（已校对时钟）',
      'en-US': 'Office Health Telemetry Cache (Calibrated)',
    },
    channel: {
      'zh-CN': 'CTO 办公区近场可穿戴同步通道',
      'en-US': 'CTO Office Proximity Wearable Sync',
    },
    hrReading: {
      'zh-CN': '基线平稳（正常静息区间）',
      'en-US': 'Steady baseline (normal resting band)',
    },
    perspirationReading: {
      'zh-CN': '低位常规基线',
      'en-US': 'Low nominal baseline',
    },
    statusSummary: {
      'zh-CN': '确认对象位于 CTO 办公区内，各项监测通道连接正常，无突发异常。',
      'en-US':
        'Confirms presence inside the CTO office with stable link integrity and no anomalies.',
    },
  },
  {
    id: 'CP-2043',
    time: '20:43',
    x: 224,
    hrY: 128,
    perspY: 154,
    label: {
      'zh-CN': '20:43 · 轻度波动',
      'en-US': '20:43 · Mild Drift',
    },
    source: {
      'zh-CN': '办公区健康监测缓存（已校对时钟）',
      'en-US': 'Office Health Telemetry Cache (Calibrated)',
    },
    channel: {
      'zh-CN': 'CTO 办公区近场可穿戴同步通道',
      'en-US': 'CTO Office Proximity Wearable Sync',
    },
    hrReading: {
      'zh-CN': '轻度上行波动',
      'en-US': 'Slight upward drift',
    },
    perspirationReading: {
      'zh-CN': '小幅上升',
      'en-US': 'Minor elevation',
    },
    statusSummary: {
      'zh-CN': '读数出现初始偏离基线趋势，未触发告警阈值，仍持续回传完整数据包。',
      'en-US':
        'Initial drift above resting baseline without tripping alert thresholds; telemetry packets remain intact.',
    },
  },
  {
    id: 'CP-2047',
    time: '20:47',
    x: 412,
    hrY: 44,
    perspY: 62,
    isAnomaly: true,
    label: {
      'zh-CN': '20:47 · 骤升异常',
      'en-US': '20:47 · Abrupt Anomaly',
    },
    source: {
      'zh-CN': '办公区健康监测缓存（已校对时钟）',
      'en-US': 'Office Health Telemetry Cache (Calibrated)',
    },
    channel: {
      'zh-CN': '心率波动 / 体表出汗复合监测通道',
      'en-US': 'Heart-Rate / Dermal Perspiration Composite Feed',
    },
    hrReading: {
      'zh-CN': '突发性急剧飙升（显著偏离常态基线）',
      'en-US': 'Abrupt sharp surge (far above resting baseline)',
    },
    perspirationReading: {
      'zh-CN': '急剧升高（监测记录为大量出汗峰值）',
      'en-US': 'Sharp spike (logged as heavy perspiration peak)',
    },
    statusSummary: {
      'zh-CN':
        '20:47 出现明显生理异常与大量出汗峰值。记录仅反映客观传感器读数，本身不直接指向外部搏斗或具体病因。',
      'en-US':
        'Marked 20:47 physiological surge and heavy perspiration peak. Reflects raw sensor telemetry only—does not by itself establish a struggle or medical cause.',
    },
  },
  {
    id: 'CP-2052',
    time: '20:52+',
    x: 616,
    hrY: 174,
    perspY: 174,
    isDropout: true,
    label: {
      'zh-CN': '20:52+ · 信号缺失',
      'en-US': '20:52+ · Signal Loss',
    },
    source: {
      'zh-CN': '办公区健康监测缓存（断连记录）',
      'en-US': 'Office Health Telemetry Cache (Link Drop)',
    },
    channel: {
      'zh-CN': '监测链路状态记录',
      'en-US': 'Telemetry Link Status',
    },
    hrReading: {
      'zh-CN': '无回传信号（传感器失联）',
      'en-US': 'No signal received (sensor disconnected)',
    },
    perspirationReading: {
      'zh-CN': '无回传信号（传感器失联）',
      'en-US': 'No signal received (sensor disconnected)',
    },
    statusSummary: {
      'zh-CN':
        '严格边界：传感器信号中断仅证明监测链路断开，绝不等同于医学死亡瞬间；死亡时间须以法医独立区间鉴定为准。',
      'en-US':
        'Strict boundary: signal loss proves sensor disconnection only and never equals medical time of death. Refer to independent forensic intervals.',
    },
  },
];

type EnvChannelFilter = 'all' | 'sensor' | 'controller';

interface EnvEventEntry {
  readonly id: string;
  readonly time: string;
  readonly channel: 'sensor' | 'controller';
  readonly isAlarm?: boolean;
  readonly isExclusive?: boolean;
  readonly source: LocalizedText;
  readonly title: LocalizedText;
  readonly status: LocalizedText;
  readonly detail: LocalizedText;
  readonly scopeNote: LocalizedText;
}

const ENV_EVENT_ENTRIES: readonly EnvEventEntry[] = [
  {
    id: 'ENV-2047',
    time: '20:47',
    channel: 'sensor',
    source: {
      'zh-CN': '本地办公区环境传感阵列',
      'en-US': 'Local Office Env Sensor Array',
    },
    title: {
      'zh-CN': '办公区局部温湿度异常波动记录',
      'en-US': 'Abrupt local office humidity & thermal fluctuation',
    },
    status: {
      'zh-CN': '阈值越界 · 已上报本地控制器',
      'en-US': 'Threshold crossed · Reported to local controller',
    },
    detail: {
      'zh-CN':
        'CTO 办公区近场环境传感器于 20:47 捕获到温湿度指标快速偏离常态区间，并将波动事件推送至本地自动环境调节模块。',
      'en-US':
        'Proximity environmental sensors in the CTO office logged rapid thermal and humidity drift at 20:47 and forwarded the trigger event to the local regulation controller.',
    },
    scopeNote: {
      'zh-CN': '客观传感日志，保留原始校对时间戳。',
      'en-US': 'Objective sensor telemetry preserving calibrated local timestamps.',
    },
  },
  {
    id: 'ENV-2049',
    time: '20:49',
    channel: 'controller',
    isExclusive: true,
    source: {
      'zh-CN': '本地智能环境控制系统',
      'en-US': 'Local Smart-Environment Controller',
    },
    title: {
      'zh-CN': '自动环境调节任务启动并取得独占控制',
      'en-US': 'Automated environmental task started with exclusive control',
    },
    status: {
      'zh-CN': '已启动／独占控制',
      'en-US': 'Started / Exclusive Control',
    },
    detail: {
      'zh-CN':
        '20:49，本地控制器依据环境波动启动自动环境调节任务，并锁定 CTO 办公室虚构智能玻璃组件的“独占控制”运行状态。',
      'en-US':
        'At 20:49, the local controller launched an automated environmental regulation task and acquired “Exclusive Control” over the CTO office’s fictional smart-glass assembly.',
    },
    scopeNote: {
      'zh-CN':
        '原始本地设备控制记录：完整保留任务启动时刻与独占锁定状态，供后续系统审计核验。',
      'en-US':
        'Raw local device control log preserving startup time and exclusive lock state for later system auditing.',
    },
  },
  {
    id: 'ENV-2052',
    time: '20:52',
    channel: 'controller',
    isAlarm: true,
    source: {
      'zh-CN': '本地智能环境控制系统',
      'en-US': 'Local Smart-Environment Controller',
    },
    title: {
      'zh-CN': '运行中的自动环境任务上报安全事故告警',
      'en-US': 'Active automated environmental task raised safety fault alarm',
    },
    status: {
      'zh-CN': '发生事故告警（任务归属：自动环境任务）',
      'en-US': 'Safety Alarm Raised (Owner: Automated Env Task)',
    },
    detail: {
      'zh-CN':
        '20:52，处于独占运行状态的自动环境任务上报安全事故告警，随后该区域常规监测链路中断。具体故障机制须结合工程与完整审计记录另行查证。',
      'en-US':
        'At 20:52, the active automated environmental task raised a safety fault alarm, followed by routine monitoring disconnect. Specific failure causation requires separate engineering and audit review.',
    },
    scopeNote: {
      'zh-CN': '原始告警记录，不单独构成最终事故因果认定。',
      'en-US': 'Raw alarm entry; does not by itself establish final accident causation.',
    },
  },
];

export function TelemetryArchivePanel({
  itemId,
  unlockedItemIds,
  onOpenEvidence,
}: TelemetryArchivePanelProps) {
  const { messages, pick } = useI18n();
  const [selectedCheckpointId, setSelectedCheckpointId] =
    useState<TelemetryCheckpointId>('CP-2047');
  const [envFilter, setEnvFilter] = useState<EnvChannelFilter>('all');
  const [selectedEnvId, setSelectedEnvId] = useState<string>('ENV-2049');

  const canOpenOtherE05 = unlockedItemIds.includes(
    itemId === 'E05-A' ? 'E05-B' : 'E05-A',
  );
  const canOpenE02B = unlockedItemIds.includes('E02-B');

  if (itemId === 'E05-A') {
    const activeCheckpoint =
      TELEMETRY_CHECKPOINTS.find((cp) => cp.id === selectedCheckpointId) ??
      TELEMETRY_CHECKPOINTS[2]!;

    return (
      <section
        className="archival-module telemetry-archive-panel"
        aria-labelledby="e05-telemetry-heading"
        data-testid="e05-telemetry-panel"
      >
        <div className="archival-module-head">
          <div>
            <h4 id="e05-telemetry-heading" className="archival-module-title">
              {messages.e05TelemetryHeading}
            </h4>
            <p className="archival-module-subtitle">{messages.e05TelemetrySubtitle}</p>
          </div>
          <span className="archival-clock-tag">{messages.e05TelemetryClockTag}</span>
        </div>

        <div className="telemetry-signal-warning" role="note">
          <p className="telemetry-signal-warning-title">
            {messages.e05TelemetrySignalWarningTitle}
          </p>
          <p className="telemetry-signal-warning-body">
            {messages.e05TelemetrySignalWarningBody}
          </p>
        </div>

        <div className="telemetry-trace-plate">
          <svg
            viewBox="0 0 720 220"
            className="telemetry-trace-svg"
            role="img"
            aria-label={messages.e05TelemetryHeading}
          >
            {/* Subtle calibrated reference hairlines */}
            <line x1="40" y1="40" x2="690" y2="40" stroke="#1f2024" strokeWidth="1" />
            <line x1="40" y1="90" x2="690" y2="90" stroke="#1f2024" strokeWidth="1" />
            <line x1="40" y1="140" x2="690" y2="140" stroke="#1f2024" strokeWidth="1" />
            <line x1="40" y1="184" x2="690" y2="184" stroke="#27272a" strokeWidth="1" />

            {/* Vertical calibrated timestamp markers */}
            {TELEMETRY_CHECKPOINTS.map((cp) => (
              <line
                key={`grid-${cp.id}`}
                x1={cp.x}
                y1="24"
                x2={cp.x}
                y2="184"
                stroke={
                  cp.id === activeCheckpoint.id
                    ? cp.isAnomaly
                      ? '#da291c'
                      : '#c9ccd1'
                    : '#27272a'
                }
                strokeWidth={cp.id === activeCheckpoint.id ? '1.5' : '1'}
                strokeDasharray={cp.isDropout ? '4 4' : undefined}
              />
            ))}

            {/* Perspiration index trace (cool muted silver) */}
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

            {/* Heart-rate index trace (pure white up to 20:52 dropout) */}
            <polyline
              fill="none"
              stroke="#ffffff"
              strokeWidth="2"
              points="68,136 146,134 224,128 300,118 356,88 412,44 478,66 544,82 588,104"
            />
            {/* Signal dropout dashed line after 20:52 (never labeled as death) */}
            <polyline
              fill="none"
              stroke="#a7a7a7"
              strokeWidth="1.5"
              strokeDasharray="5 5"
              points="588,104 616,174 680,174"
            />

            {/* Checkpoint markers */}
            {TELEMETRY_CHECKPOINTS.map((cp) => {
              const isActive = cp.id === activeCheckpoint.id;
              return (
                <g key={cp.id}>
                  <rect
                    x={cp.x - 4}
                    y={cp.hrY - 4}
                    width="8"
                    height="8"
                    fill={cp.isAnomaly ? '#da291c' : isActive ? '#ffffff' : '#050505'}
                    stroke={cp.isAnomaly ? '#da291c' : '#ffffff'}
                    strokeWidth="1.5"
                  />
                  <text
                    x={cp.x}
                    y="204"
                    textAnchor="middle"
                    fill={isActive ? '#ffffff' : cp.isAnomaly ? '#da291c' : '#767d88'}
                    fontSize="11"
                    fontFamily="Inter, system-ui, sans-serif"
                  >
                    {cp.time}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="telemetry-legend-row">
            <span className="telemetry-legend-item">
              <span className="telemetry-legend-line is-hr" aria-hidden="true" />
              {messages.e05TelemetryLegendHr}
            </span>
            <span className="telemetry-legend-item">
              <span className="telemetry-legend-line is-persp" aria-hidden="true" />
              {messages.e05TelemetryLegendPerspiration}
            </span>
            <span className="telemetry-legend-item">
              <span className="telemetry-legend-line is-dropout" aria-hidden="true" />
              {messages.e05TelemetryLegendDropout}
            </span>
          </div>
        </div>

        <div
          className="telemetry-checkpoint-bar"
          role="group"
          aria-label={messages.e05TelemetryCheckpointsLabel}
        >
          {TELEMETRY_CHECKPOINTS.map((cp) => {
            const active = cp.id === activeCheckpoint.id;
            return (
              <button
                key={cp.id}
                type="button"
                className={`telemetry-checkpoint-btn${active ? ' active' : ''}${cp.isAnomaly ? ' is-anomaly' : ''}`}
                aria-pressed={active}
                data-testid={`telemetry-cp-${cp.id}`}
                onClick={() => setSelectedCheckpointId(cp.id)}
              >
                {pick(cp.label)}
              </button>
            );
          })}
        </div>

        <div
          className={`telemetry-readout-block${activeCheckpoint.isAnomaly ? ' is-anomaly' : ''}`}
          data-testid="telemetry-checkpoint-readout"
          aria-live="polite"
        >
          <dl className="archival-kv-grid">
            <div className="archival-kv-row">
              <dt>{messages.e05TelemetryReadoutTimeLabel}</dt>
              <dd>{activeCheckpoint.time}</dd>
            </div>
            <div className="archival-kv-row">
              <dt>{messages.e05TelemetryReadoutSourceLabel}</dt>
              <dd>{pick(activeCheckpoint.source)}</dd>
            </div>
            <div className="archival-kv-row">
              <dt>{messages.e05TelemetryReadoutChannelLabel}</dt>
              <dd>{pick(activeCheckpoint.channel)}</dd>
            </div>
            <div className="archival-kv-row">
              <dt>{messages.e05TelemetryReadoutHrLabel}</dt>
              <dd>{pick(activeCheckpoint.hrReading)}</dd>
            </div>
            <div className="archival-kv-row">
              <dt>{messages.e05TelemetryReadoutPerspirationLabel}</dt>
              <dd>{pick(activeCheckpoint.perspirationReading)}</dd>
            </div>
            <div className="archival-kv-row is-wide">
              <dt>{messages.e05TelemetryReadoutStatusLabel}</dt>
              <dd>{pick(activeCheckpoint.statusSummary)}</dd>
            </div>
          </dl>
        </div>

        <div className="chapter-inline-nav">
          {canOpenOtherE05 ? (
            <button
              type="button"
              className="btn-text is-bright"
              onClick={() => onOpenEvidence('E05-B', 'v1')}
              data-testid="e05a-open-e05b-btn"
            >
              {messages.e05TelemetryOpenEnvLogAction} →
            </button>
          ) : null}
          {canOpenE02B ? (
            <button
              type="button"
              className="btn-text"
              onClick={() => onOpenEvidence('E02-B')}
              data-testid="e05a-open-e02b-btn"
            >
              {messages.e05TelemetryOpenForensicsAction} →
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  // E05-B: Local Environmental Controller Event Archive
  const filteredEvents =
    envFilter === 'all'
      ? ENV_EVENT_ENTRIES
      : ENV_EVENT_ENTRIES.filter((entry) => entry.channel === envFilter);
  const activeEvent =
    filteredEvents.find((entry) => entry.id === selectedEnvId) ??
    filteredEvents[0] ??
    ENV_EVENT_ENTRIES[0]!;

  return (
    <section
      className="archival-module env-log-panel"
      aria-labelledby="e05-env-heading"
      data-testid="e05-env-panel"
    >
      <div className="archival-module-head">
        <div>
          <h4 id="e05-env-heading" className="archival-module-title">
            {messages.e05EnvHeading}
          </h4>
          <p className="archival-module-subtitle">{messages.e05EnvSubtitle}</p>
        </div>
        <span className="archival-clock-tag">20:47—20:52</span>
      </div>

      <div
        className="archival-filter-tabs"
        role="group"
        aria-label={messages.e05EnvHeading}
      >
        {(
          [
            ['all', messages.e05EnvFilterAll],
            ['sensor', messages.e05EnvFilterSensor],
            ['controller', messages.e05EnvFilterController],
          ] as const
        ).map(([filterKey, label]) => (
          <button
            key={filterKey}
            type="button"
            className={`archival-filter-tab${envFilter === filterKey ? ' active' : ''}`}
            aria-pressed={envFilter === filterKey}
            data-testid={`env-filter-${filterKey}`}
            onClick={() => setEnvFilter(filterKey)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="env-event-sequence" role="list">
        {filteredEvents.map((entry) => {
          const active = entry.id === activeEvent.id;
          return (
            <button
              key={entry.id}
              type="button"
              className={`env-event-row${active ? ' active' : ''}${entry.isAlarm ? ' is-alarm' : ''}`}
              aria-pressed={active}
              data-testid={`env-event-${entry.id}`}
              onClick={() => setSelectedEnvId(entry.id)}
            >
              <span className="env-event-time">{entry.time}</span>
              <span className="env-event-body">
                <span className="env-event-title">{pick(entry.title)}</span>
                <span className="env-event-meta">
                  {pick(entry.source)} · {pick(entry.status)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div
        className={`telemetry-readout-block${activeEvent.isAlarm ? ' is-anomaly' : ''}`}
        data-testid="env-event-detail"
        aria-live="polite"
      >
        <p className="env-detail-copy">{pick(activeEvent.detail)}</p>
        <dl className="archival-kv-grid">
          <div className="archival-kv-row">
            <dt>{messages.e05EnvDetailSourceLabel}</dt>
            <dd>{pick(activeEvent.source)}</dd>
          </div>
          <div className="archival-kv-row">
            <dt>{messages.e05EnvDetailStatusLabel}</dt>
            <dd>{pick(activeEvent.status)}</dd>
          </div>
          <div className="archival-kv-row is-wide">
            <dt>{messages.e05EnvDetailScopeLabel}</dt>
            <dd>{pick(activeEvent.scopeNote)}</dd>
          </div>
        </dl>
      </div>

      <p className="archival-boundary-note">{messages.e05EnvBoundaryNote}</p>

      <div className="chapter-inline-nav">
        {canOpenOtherE05 ? (
          <button
            type="button"
            className="btn-text is-bright"
            onClick={() => onOpenEvidence('E05-A', 'v1')}
            data-testid="e05b-open-e05a-btn"
          >
            ← {messages.e05EnvOpenTelemetryAction}
          </button>
        ) : null}
      </div>
    </section>
  );
}
