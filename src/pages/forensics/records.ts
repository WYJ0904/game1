import type { AuditLogRow } from '@/content/caseSchema';
import type { LocalizedText } from '@/modules/i18n';
import { evidence, event, line, type Findings } from './investigation';

interface Entry {
  file: string;
  time: string;
  label: LocalizedText;
  source: LocalizedText;
  status: LocalizedText;
  row?: AuditLogRow;
}

function audit(
  file: string,
  time: string,
  tier: AuditLogRow['tier'],
  label: LocalizedText,
): Entry {
  const row = evidence(file).auditRows?.find((r) => r.time === time && r.tier === tier);
  if (!row) throw new Error(`Missing audit row ${file} ${time} ${tier}`);
  return { file, time, label, source: row.source, status: row.status, row };
}

const spike = event('TL-02').displayTime;
const start = event('TL-03').displayTime;
const request = event('TL-05').displayTime;
const alarm = event('TL-06').displayTime;
const risk = evidence('E09-A');
const task = evidence('E05-B');
export const sources = {
  'E05-A': line('生理监测', 'Telemetry'),
  'E05-B': line('环境日志', 'Controller'),
  'E10-A': line('管理审计', 'Console'),
  'E10-B': line('设备审计', 'Device log'),
  'E09-A': line('维修工单', 'Maintenance'),
  'E09-B': line('现场鉴定', 'Forensics'),
};
export const times = [
  risk.recordedAt,
  spike,
  start,
  event('TL-04').displayTime,
  request,
  alarm,
];
export const entries: Record<string, Entry> = {
  spike: {
    file: 'E05-A',
    time: spike,
    label: line('指标波动', 'Spike'),
    source: sources['E05-A'],
    status: evidence('E05-A').summary,
  },
  start: {
    file: 'E05-B',
    time: start,
    label: line('任务启动', 'Task start'),
    source: sources['E05-B'],
    status: task.keyFields[0]!.value,
  },
  warning: {
    file: 'E05-B',
    time: alarm,
    label: line('事故告警', 'Alarm'),
    source: sources['E05-B'],
    status: task.keyFields[1]!.value,
  },
  occupancy: audit('E10-A', times[3]!, 'management', line('占用查询', 'Occupancy')),
  receipt: audit('E10-A', request, 'management', line('请求回执', 'Receipt')),
  exclusive: audit('E10-B', start, 'device', line('控制权', 'Control')),
  echo: audit('E10-B', request, 'management', line('受理记录', 'Acceptance')),
  local: audit('E10-B', request, 'device', line('终态记录', 'Final status')),
  alarm: audit('E10-B', alarm, 'device', line('上报进程', 'Sender')),
  risk: {
    file: 'E09-A',
    time: risk.recordedAt,
    label: line('签收记录', 'Sign-off'),
    source: sources['E09-A'],
    status: risk.summary,
  },
  damage: {
    file: 'E09-B',
    time: alarm,
    label: line('残骸分析', 'Fragments'),
    source: sources['E09-B'],
    status: evidence('E09-B').summary,
  },
};

export function queryRecords(query: string) {
  const term = query.trim().toLowerCase();
  return Object.keys(entries).filter((key) => {
    const e = entries[key]!;
    return [
      e.file,
      e.time,
      e.row?.sharedEventId,
      ...Object.values(e.label),
      ...Object.values(e.source),
      ...Object.values(e.row?.eventLabel ?? {}),
      ...Object.values(e.status),
    ].some((s) => s?.toLowerCase().includes(term));
  });
}

export function traceStep(
  f: Findings,
  key: string,
): { next: Findings; message: LocalizedText } {
  const e = entries[key]!;
  function result(zh: string, en: string, patch?: Findings) {
    return { next: patch ? { ...f, ...patch } : f, message: line(zh, en) };
  }
  switch (key) {
    case 'occupancy':
      return result(
        '查询只读取了占用信息。再看下一分钟。',
        'This only reads occupancy. Look a minute later.',
      );
    case 'receipt':
      return result(
        '同号命中三行。它们来自几处？',
        'Matching entries isolated. Check each source and search for later execution.',
        { tracedId: e.row!.sharedEventId },
      );
    case 'echo':
      return result(
        '写入方与原回执相同。缺少另一端的响应。',
        'The device file repeats the console receipt. Check the source of this row.',
      );
    case 'local':
      if (!f.tracedId || f.tracedId !== e.row?.sharedEventId || e.row?.tier !== 'device')
        return result(
          '请先从管理审计的原始请求回执追踪编号。',
          'Trace the ID from the original console receipt first.',
        );
      if (!f.terminal)
        return result(
          '已摘录终态。它覆盖的是哪段时间？',
          'Terminal status captured. How much time does it cover?',
          { terminal: true },
        );
      return {
        next: { ...f, outcome: true },
        message: evidence('E10-B').keyFields[1]!.value,
      };
    case 'warning':
      return result(
        '环境日志记下了告警。查同一时刻的设备审计，定位上报进程。',
        'Check the device at this time to identify the reporting process.',
      );
    case 'alarm':
      return result(
        '上报进程已固定。',
        'The automated task raised the alarm. Find when it acquired control.',
        { alarm: true },
      );
    case 'start':
      return result('已摘录控制器启动记录。', 'Controller origin captured.', {
        origin: true,
      });
    case 'exclusive':
      if (!f.alarm)
        return result(
          '先从事故时刻的设备上报进程开始回溯。',
          'Start with the device process that raised the alarm.',
        );
      return result(
        '用表头的时间标记自动任务从启动到上报告警的范围。',
        'Mark the range from task start through alarm using the time headings.',
      );
    case 'spike':
      if (!f.control)
        return result(
          '这条信号不能代替死亡时间。先沿告警回溯到任务启动。',
          'This signal cannot date death. Trace the alarm back to the task first.',
        );
      return result(
        '活体反应与 CF-RX-07 副作用吻合。',
        'The spike fits CF-RX-07 side effects. The automatic task then held control through the alarm.',
        { telemetry: true },
      );
    case 'damage':
      return result(
        '伤情与组件复合损伤相符。',
        'Electrical failure and fracture match the injuries. Trace this assembly before the incident.',
        { damage: true },
      );
    case 'risk':
      if (!f.damage)
        return result(
          '签收能证明知情。先用现场残骸确定要追查的故障。',
          'The signature proves awareness. Identify the fault in the fragments first.',
        );
      return result(
        '工单与现场故障特征吻合。Daniel 知道风险，维修尚未执行。',
        'The ticket matches the damage. Daniel knew the risk. Repairs were pending.',
        { risk: true },
      );
    default:
      return result('记录不存在。', 'No such record.');
  }
}

export function checkRange(from: string, to: string) {
  if (from >= to)
    return line(
      '起点应早于终点。重新标记起点。',
      'The start must precede the end. Mark the start again.',
    );
  if (to !== alarm)
    return line('选区没有覆盖上报告警的那一刻。', 'The selection misses the alarm.');
  if (from < start)
    return line(
      '这时只有生理信号，任务还没有启动。',
      'Only the body signal is present. The task has not begun.',
    );
  if (from > start)
    return line(
      '选区起点太晚。此时控制权已被占用。',
      'Too late. The controller was already occupied.',
    );
  return null;
}
