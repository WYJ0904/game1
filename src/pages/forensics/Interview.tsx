import { useState } from 'react';
import { useI18n } from '@/modules/i18n';
import { getVisibleCeoInterviewNodes } from '@/modules/workbench/selectors';
import { selectCeoInterviewTopic } from '@/modules/workbench/state';
import type { CeoInterviewTopicId } from '@/content/case001/ceoInterview';
import { has, resolve, type ChapterProps } from './caseBridge';
import { evidence, line } from './investigation';

interface Props extends Omit<ChapterProps, 'onExit'> {
  investigate: () => void;
  accept: () => void;
}
export function Interview({ state, onChange, investigate, accept }: Props) {
  const { pick } = useI18n();
  const t = (zh: string, en: string) => pick(line(zh, en));
  const [exhibit, show] = useState<'rights' | 'risk' | 'draft'>();
  const [instrument, setInstrument] = useState<'rights' | 'draft'>();
  const { askedTopicIds: asked, activeTopicId } = state.ceoInterview;
  const visible = getVisibleCeoInterviewNodes(state.progress, asked);
  const active = visible.find((n) => n.id === activeTopicId) ?? visible[0]!;
  const confessed = has(state, 'T07');
  const topics: Partial<Record<CeoInterviewTopicId, string>> = {
    'CI-OCCUPANCY': t('那次占用查询', 'The occupancy check'),
    'CI-OCCUPANCY-AFTER': t('追问空白的两分钟', 'The missing minutes'),
    'CI-SAFETY': t('玻璃的维修排期', 'Deferred repairs'),
    'CI-UNRESOLVED': t('离职与遗嘱', 'The will'),
    'CI-T07-BELIEF': t('你怎么能确定？', 'How can you be sure?'),
    'CI-T07-TIPOFF': t('Elliot 知道多少？', 'What did Elliot know?'),
    'CI-T07-CONFESS': t('复听供述', 'Revisit statement'),
  };
  const evidenceKey =
    active.id === 'CI-SAFETY'
      ? 'risk'
      : active.id === 'CI-UNRESOLVED'
        ? 'rights'
        : undefined;
  const confronted = asked.includes('CI-SAFETY') && asked.includes('CI-UNRESOLVED');
  function confront() {
    if (instrument !== 'rights') {
      setInstrument(undefined);
      show('draft');
      return;
    }
    const next = resolve(state, 'T07');
    onChange(selectCeoInterviewTopic(next, 'CI-T07-CONFESS'));
    show(undefined);
  }
  return (
    <section className="fx-portrait fx-interview">
      <small>Daniel Reed / E10-C · {active.statementVersionRef}</small>
      <div key={active.id} className="fx-beat" aria-live="polite">
        <p>{pick(active.playerQuestion)}</p>
        <h2>{pick(active.ceoReply)}</h2>
        <small>{pick(active.demeanorNote)}</small>
      </div>
      {!confessed && evidenceKey === 'risk' && (
        <button
          className="fx-link"
          onClick={() => show(exhibit ? undefined : evidenceKey)}
        >
          {exhibit ? t('收起附件', 'Put away') : t('查看签收联', 'Inspect receipt')}
        </button>
      )}
      {!confessed && (evidenceKey === 'rights' || confronted) && (
        <div className="fx-leads">
          <small>{t('质证依据', 'Challenge with')}</small>
          <button
            aria-pressed={instrument === 'draft'}
            onClick={() => {
              show('draft');
              setInstrument('draft');
            }}
          >
            {t('修改草案', 'Proposed amendment')}
          </button>
          <button
            aria-pressed={instrument === 'rights'}
            onClick={() => {
              show('rights');
              setInstrument('rights');
            }}
          >
            {t('现行遗嘱', 'Active will')}
          </button>
        </div>
      )}
      {exhibit && (
        <p aria-live="polite">
          {pick(
            evidence(
              exhibit === 'draft' ? 'E08-B' : exhibit === 'risk' ? 'E09-A' : 'E08-A',
            ).summary,
          )}
        </p>
      )}
      <div className="fx-leads">
        {visible
          .filter(
            (n) =>
              n.id !== active.id &&
              topics[n.id] &&
              n.phase === (confessed ? 't07_confession' : 'initial'),
          )
          .map((n) => (
            <button
              key={n.id}
              onClick={() => {
                show(undefined);
                onChange(selectCeoInterviewTopic(state, n.id));
              }}
            >
              {asked.includes(n.id) ? '✓ ' : ''}
              {topics[n.id]}
            </button>
          ))}
      </div>
      {exhibit === 'draft' && !instrument && (
        <p role="status">
          {t(
            '未生效的草案无法证明当晚的权益归属。',
            'An unsigned proposal cannot establish ownership that night.',
          )}
        </p>
      )}
      <div className="fx-actions">
        {!confessed && confronted && instrument && (
          <button className="fx-primary" onClick={confront}>
            {t('追问权益归属与风险签收', 'Press on ownership and prior risk')}
          </button>
        )}
        {confessed && (
          <button className="fx-primary" onClick={accept}>
            {t('采信供述，拟定报告', 'Draft from statement')}
          </button>
        )}
        <button className="fx-link" onClick={investigate}>
          {t('离席查证', 'Check the records')}
        </button>
      </div>
    </section>
  );
}
