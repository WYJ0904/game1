import { useState } from 'react';
import { useI18n, type LocalizedText } from '@/modules/i18n';
import { checkRange, entries, queryRecords, sources, times, traceStep } from './records';
import { evidence, line, reconstructed, type Findings } from './investigation';

interface Props {
  early?: boolean;
  findings: Findings;
  update: (next: Findings) => void;
  proceed: () => void;
}

const commands: Record<string, LocalizedText> = {
  receipt: line('追踪同号事件', 'Trace event ID'),
  echo: line('提取终态', 'Capture final state'),
  local: line('提取终态', 'Capture final state'),
  alarm: line('从告警回溯', 'Trace back from alarm'),
  start: line('提取启动记录', 'Take start record'),
  spike: line('与活体反应对时', 'Align with telemetry'),
  damage: line('核对伤情', 'Check injury pattern'),
  risk: line('核对故障特征', 'Match failure pattern'),
};

export function Audit({ findings: f, update, proceed, early = false }: Props) {
  const { pick } = useI18n();
  const t = (zh: string, en: string) => pick(line(zh, en));
  const [query, search] = useState('');
  const [selected, select] = useState<string>();
  const [message, notify] = useState<LocalizedText>();
  const [tier, showHint] = useState(0);
  const hint = tier > 0;
  const [from, mark] = useState<string>();
  const marking = f.alarm && !f.control;
  const matches = queryRecords(query);
  const current = selected ? entries[selected] : undefined;
  const done = early ? f.control && f.outcome : reconstructed(f);
  const checked: Record<string, boolean | undefined> = {
    receipt: !!f.tracedId,
    local: f.outcome,
    alarm: f.alarm,
    start: f.origin,
    spike: f.telemetry,
    damage: f.damage,
    risk: f.risk,
  };
  function objective() {
    if (early && done)
      return t(
        '已保留审计发现。还需补查人物与医学记录。',
        'Audit findings recorded. Resume interviews and medical review.',
      );
    if (done)
      return t('记录已交叉核验。哪条线真正通向现场？', 'Which trail leads to the scene?');
    if (marking)
      return hint
        ? t(
            '从环境日志找启动时间，再看设备上报的时间。',
            'Use the controller start and device alarm times.',
          )
        : t(
            '这段时间里，Daniel 的请求能取得控制权吗？',
            'Could Daniel take control during this interval?',
          );
    if (!f.tracedId)
      return hint
        ? t(
            '点管理审计的请求回执，追踪事件编号。',
            'Trace the ID from the original console receipt.',
          )
        : t('管理端的回执能证明什么？', 'Trace what happened to the request.');
    if (f.terminal && !f.outcome)
      return hint
        ? t(
            '从设备终态继续检索后续执行。',
            'Follow the device result through subsequent runs.',
          )
        : t('终态之后还有变化吗？', 'What happened afterwards?');
    if (!f.outcome)
      return hint
        ? t(
            '检查设备审计中同号记录的写入来源，再检索后续执行。',
            'Inspect the source of each matching row and check for later execution.',
          )
        : t('这个请求后来执行过吗？', 'Did this request ever run?');
    if (!f.alarm)
      return hint
        ? t(
            '检查 20:52 的设备上报进程。',
            'Check the reporting process in the 20:52 device log.',
          )
        : t('谁发出了告警？', 'Who raised the alarm?');
    if (!f.telemetry)
      return hint
        ? t(
            '管理端介入之前，Alex 的身体发生了什么？',
            'What happened to Alex before the console was used?',
          )
        : t('是什么先于自动任务发生？', 'What preceded the task?');
    if (!f.damage)
      return hint
        ? t('把告警时刻与现场物证对齐。', 'Align the alarm with the physical evidence.')
        : t('玻璃为什么会碎？', 'Why did the glass break?');
    return hint
      ? t(
          '用损伤特征追查事发前的维修工单。',
          'Trace the same damage pattern in the maintenance ticket.',
        )
      : t('这块玻璃之前出过问题吗？', 'Was there a prior risk?');
  }
  function markTime(time: string) {
    if (!from) {
      mark(time);
      notify(undefined);
      return;
    }
    const issue = checkRange(from, time);
    mark(undefined);
    if (issue) {
      notify(issue);
      return;
    }
    if (!f.origin) {
      notify(
        line(
          '区间缺少独立的启动记录。',
          'No independent start record for this interval.',
        ),
      );
      return;
    }
    update({ ...f, control: true });
    notify(
      line(
        '两份日志吻合。请求晚了两分钟，提交时设备已被独占。',
        'Both logs agree. The request came two minutes after control was taken.',
      ),
    );
  }
  function filter(value: string) {
    search(value);
    select(undefined);
    notify(undefined);
  }
  return (
    <section className="fx-stage">
      <h1>{t('告警前的五分钟', 'Five minutes to the alarm')}</h1>
      <p>
        {early
          ? t(
              '系统记录已开放。可先追踪同号事件和设备控制权，或返回补查人物与医学线索。',
              'Trace the request and control interval now, or return to the other leads.',
            )
          : t(
              '死亡区间最晚到 21:00。Robin 约 21:10 才到。调查收窄至 20:47 的异常和 20:52 的告警之间。',
              'Death by 21:00 precedes Robin’s arrival around 21:10. Focus on the spike at 20:47 through the alarm at 20:52.',
            )}
      </p>
      <div className="fx-tools">
        <label>
          {t('检索', 'Search')}
          <input
            value={query}
            placeholder={t('时间、来源、事件号', 'Time, source, ID')}
            type="search"
            onChange={(e) => filter(e.target.value)}
          />
        </label>
        {query && <button onClick={() => filter('')}>{t('显示全部', 'Show all')}</button>}
        <button onClick={() => showHint((tier + 1) % 3)} aria-expanded={hint}>
          {tier === 2
            ? t('收起提示', 'Hide hint')
            : t('调查提示', 'Hint') + ' ' + (tier + 1)}
        </button>
      </div>
      {marking && (
        <p className="fx-range">
          {from
            ? t(
                `起点 ${from}  →  在下方时间列选终点`,
                `Start ${from} → Pick the end time`,
              )
            : t(
                '控制时段 / 先取启动记录，再点表头起止时间',
                'Take start record, then mark the interval in the header',
              )}
        </p>
      )}
      {f.control && (
        <p className="fx-range">E05-B × E10-B {pick(evidence('E05-B').summary)}</p>
      )}
      {tier === 2 && (
        <p>
          {t(
            '点记录看原始字段，再操作下方的追踪命令。文件所在位置与写入来源可能不同。查询只筛选显示，清空可回到全表。',
            'Inspect a row, then use the action below. A file may contain another source’s entries. Clear search to restore the grid.',
          )}
        </p>
      )}
      <div className="fx-scroll">
        <table>
          <thead>
            <tr>
              <th>{t('记录索引', 'Index')}</th>
              {times.map((time) => (
                <th
                  key={time}
                  className={
                    f.control && time !== times[0] && time >= entries.start!.time
                      ? 'fx-covered'
                      : ''
                  }
                >
                  {time === times[0] ? (
                    t('案发前 3 周', '3 weeks prior')
                  ) : marking ? (
                    <button
                      className="fx-mark"
                      aria-pressed={from === time}
                      onClick={() => markTime(time)}
                    >
                      {time}
                    </button>
                  ) : (
                    time
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(sources).map(([id, name]) => (
              <tr key={id}>
                <th scope="row">
                  <small>{id}</small> {pick(name)}
                </th>
                {times.map((time) => (
                  <td key={time}>
                    {matches
                      .filter(
                        (key) => entries[key]!.file === id && entries[key]!.time === time,
                      )
                      .map((key) => (
                        <button
                          key={key}
                          aria-pressed={selected === key}
                          onClick={() => {
                            select(key);
                            notify(undefined);
                          }}
                        >
                          {checked[key] ? '✓ ' : ''}
                          {pick(entries[key]!.label)}
                        </button>
                      ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!matches.length && (
        <p role="status">
          {t(
            '没有匹配记录。试试时间或完整事件号。',
            'No matches. Try a time or the full event ID.',
          )}
        </p>
      )}
      <div className="fx-inspect">
        <div>
          {selected && current ? (
            <>
              <small>
                {current.file} /
                {current.time === times[0]
                  ? t('案发前 3 周', '3 weeks prior')
                  : current.time}
                / {t('写入来源', 'Written by')} {pick(current.source)}
              </small>
              <h2>{pick(current.row?.eventLabel ?? current.label)}</h2>
              <p>{pick(current.status)}</p>
              {selected === 'receipt' && !f.tracedId && (
                <p>E10-C v1 · {pick(evidence('E10-C').body)}</p>
              )}
              {selected === 'local' && f.outcome && (
                <p>
                  E10-A {pick(entries.receipt!.status)} → E10-B{' '}
                  {pick(evidence('E10-B').keyFields[1]!.value)}
                </p>
              )}
              {!early && selected === 'damage' && f.damage && (
                <p>E02-A {pick(evidence('E02-A', 'v2').keyFields[1]!.value)}</p>
              )}
              {selected === 'risk' && (
                <p>
                  {evidence('E09-A')
                    .keyFields.map((k) => pick(k.value))
                    .join(' / ')}
                </p>
              )}
              {early && ['spike', 'damage', 'risk'].includes(selected) ? (
                <p>
                  {t(
                    '后续研判需结合其他调查结果。',
                    'Further interpretation requires the other leads.',
                  )}
                </p>
              ) : (
                !checked[selected] && (
                  <button
                    className="fx-link"
                    onClick={() => {
                      const result = traceStep(f, selected);
                      notify(result.message);
                      update(result.next);
                      if (selected === 'receipt') search(result.next.tracedId!);
                      if (
                        (selected === 'local' && result.next.outcome) ||
                        selected === 'alarm'
                      )
                        search('');
                    }}
                  >
                    {selected === 'local' && f.terminal
                      ? t('检索后续执行', 'Check for delayed execution')
                      : pick(
                          commands[selected] ?? line('核验来源', 'Verify source'),
                        )}{' '}
                    →
                  </button>
                )
              )}
              {selected === 'receipt' && f.tracedId && (
                <button className="fx-link" onClick={() => search(f.tracedId!)}>
                  {t('仅看同号事件', 'Isolate this ID')}
                </button>
              )}
            </>
          ) : (
            <h2>{t('点选记录，展开原始字段', 'Select a record to inspect it')}</h2>
          )}
        </div>
        <div>
          <p role="status">{message && pick(message)}</p>
          <h2>{objective()}</h2>
          {done && (
            <button className="fx-primary" onClick={proceed}>
              {early
                ? t('返回补查', 'Resume leads')
                : t('重建因果链', 'Reconstruct cause')}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
