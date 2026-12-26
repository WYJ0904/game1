import { useState } from 'react';
import { useI18n, type LocalizedText } from '@/modules/i18n';
import { event, line, requestId } from './investigation';
import { entries } from './records';

const strands = {
  request: line(`${requestId} · 已受理`, `${requestId} · Accepted`),
  glass: line('组件电气故障与面板破裂', 'Electrical fault and panel fracture'),
  visit: line('隐瞒的到访', 'Concealed visit'),
  spike: line('药物相关的活体反应', 'Drug-related physiological spike'),
  injury: line('与碎裂相符的致命损伤', 'Fatal injuries matching the fracture'),
  leak: line('泄露离职计划', 'Leaked plans'),
  task: line('自动任务取得独占控制', 'Automatic task takes control'),
};
type Strand = keyof typeof strands;
const refs: Record<Strand, string> = {
  request: 'E10-A',
  glass: 'E09-B',
  visit: 'E03-C',
  spike: 'E05-A × E06-A',
  injury: 'E02-A v2',
  leak: 'E07-B v2',
  task: 'E05-B × E10-B',
};
const moments: Partial<Record<Strand, string>> = {
  spike: 'TL-02',
  task: 'TL-03',
  glass: 'TL-06',
  injury: 'TL-07',
};
const chain: Strand[] = ['spike', 'task', 'glass', 'injury'];

export function Causality({
  confessed,
  commit,
  back,
}: {
  confessed: boolean;
  commit: () => void;
  back: () => void;
}) {
  const { pick } = useI18n();
  const t = (zh: string, en: string) => pick(line(zh, en));
  const [sequence, setSequence] = useState<Strand[]>([]);
  const [message, notify] = useState<LocalizedText>();
  const [verified, verify] = useState(false);
  const [tier, hint] = useState(0);
  function check() {
    if (sequence.includes('visit'))
      return notify(
        line(
          '对照你已经核准的死亡区间。这次到访发生在何时？',
          'Compare the visit with your certified interval.',
        ),
      );
    if (sequence.includes('leak'))
      return notify(
        line(
          '信息流向可以解释动机。它留下了什么物理痕迹？',
          'A leak explains motive. What physical trace did it leave?',
        ),
      );
    if (sequence.includes('request')) return notify(entries.local!.status);
    if (sequence.some((key, i) => key !== chain[i]))
      return notify(
        line(
          '顺序与记录不符。哪一步是活体反应，哪一步留下伤痕？',
          'The order conflicts with the logs. Which step left injuries?',
        ),
      );
    if (sequence.length !== chain.length)
      return notify(
        line(
          '从生理变化到致命损伤之间还有缺口。',
          'There is a gap between the body signal and the fatal injuries.',
        ),
      );
    notify(undefined);
    verify(true);
  }
  return (
    <section className="fx-stage">
      <h1>
        {verified
          ? t('哪一段推断必须撤回？', 'Which inference must go?')
          : t('还原现场经过', 'Reconstruct the incident')}
      </h1>
      <p>
        {verified
          ? t('点选需要从案情摘要中划去的一句。', 'Strike one line from the case brief.')
          : t(
              '依次点选能连续解释现场损伤的发现。点右侧记录可撤回，动机和事后行为可以留在原处。',
              'Build a sequence ending in injury. Select a linked entry to undo it. Motive and aftermath can stay behind.',
            )}
      </p>
      <div className="fx-split">
        {verified ? (
          <div className="fx-statements">
            <small>
              {confessed
                ? t('供述与案情摘要', 'Confession and brief')
                : t('初次访谈与调查假说', 'Initial statement and theory')}
            </small>
            <button
              onClick={() =>
                notify(line('签收联保留了他的签名。', 'His signature is on the ticket.'))
              }
            >
              {t('Daniel 事前知悉风险。', 'Daniel knew the risk.')}
            </button>
            <button onClick={commit}>
              {confessed
                ? t('“是我杀了他——我认罪。”', '“I killed him—I confess.”')
                : pick(event('TL-06').initialInterpretation)}
            </button>
            <button
              onClick={() =>
                notify(
                  line('提交行为有原始回执。', 'The original receipt proves submission.'),
                )
              }
            >
              {t(`Daniel 提交了 ${requestId}。`, `Daniel submitted ${requestId}.`)}
            </button>
          </div>
        ) : (
          <div>
            <h2>{t('已核准的发现', 'Findings')}</h2>
            {(Object.keys(strands) as Strand[])
              .filter((k) => !sequence.includes(k))
              .map((k) => (
                <button
                  className="fx-strand"
                  key={k}
                  onClick={() => {
                    notify(undefined);
                    setSequence([...sequence, k]);
                  }}
                >
                  {pick(strands[k])}
                  <small>{refs[k]}</small>
                </button>
              ))}
          </div>
        )}
        <div>
          <h2>{t('现场因果链', 'Event sequence')}</h2>
          {sequence.map((k, i) => (
            <button
              className="fx-strand fx-thread"
              key={k}
              style={verified ? { animationDelay: `${i * 240}ms` } : undefined}
              disabled={verified}
              onClick={() => {
                notify(undefined);
                setSequence(sequence.filter((v) => v !== k));
              }}
            >
              {verified && moments[k] && <span>{event(moments[k]).displayTime}</span>}
              {pick(strands[k])}
              <small>{refs[k]}</small>
            </button>
          ))}
          {verified && (
            <p className="fx-range">
              {requestId} / {pick(entries.receipt!.status)} →{' '}
              {pick(entries.local!.status)}
            </p>
          )}
          {tier > 0 && !verified && (
            <p>
              {tier === 1
                ? t(
                    '什么在管理人员操作前就开始了？',
                    'What began before human intervention?',
                  )
                : t(
                    '把活体反应、控制记录、残骸与伤情按发生顺序连起来。',
                    'Follow the body signal, control, damage and injuries in order.',
                  )}
            </p>
          )}
        </div>
      </div>
      <div className="fx-actions">
        <span role="status">{message && pick(message)}</span>
        <button onClick={back}>{t('回到审计', 'Back to audit')}</button>
        {!verified && (
          <>
            <button onClick={() => hint((tier + 1) % 3)}>
              {tier === 2
                ? t('收起提示', 'Hide hint')
                : t('调查提示', 'Hint') + ' ' + (tier + 1)}
            </button>
            <button className="fx-primary" onClick={check}>
              {t('复演经过', 'Replay sequence')}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
