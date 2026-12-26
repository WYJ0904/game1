import { useState } from 'react';
import { useI18n } from '@/modules/i18n';
import { getRecordMedia, MEDIA_CORRIDOR, MEDIA_STREET } from '@/app/recordMedia';
import { CHARACTER_PORTRAIT_MEDIA } from '@/app/characterMedia';
import { CASE_001_CONTENT_PACK as pack } from '@/content/case001';
import { requestDeathTimingReview } from '@/modules/workbench/state';
import { Audit } from './Audit';
import { Reconstruction } from './Reconstruction';
import { Causality } from './Causality';
import { Interview } from './Interview';
import { Report } from './Report';
import {
  available,
  has,
  ready,
  recordAudit,
  resolve,
  resume,
  type ChapterProps,
  type Verdict,
} from './caseBridge';
import {
  evidence,
  line,
  theories,
  requestId,
  type Board,
  type Theory,
} from './investigation';
import './forensics.css';

type View = 'opening' | 'interview' | 'timeline' | 'audit' | 'chain' | 'truth';
type Lead = Theory | 'open';
const leads: Theory[] = ['ceo', 'partner', 'lawyer'];
const images: Record<View, string> = {
  opening: MEDIA_CORRIDOR.src,
  interview: getRecordMedia('E10-C').src,
  timeline: MEDIA_CORRIDOR.src,
  audit: MEDIA_STREET.src,
  chain: MEDIA_STREET.src,
  truth: CHARACTER_PORTRAIT_MEDIA['ASSET-CHAR-ALEX-PUBLIC']!.src,
};

export function ForensicChapter({
  state,
  onChange,
  onExit,
  trial = false,
  onTools,
}: ChapterProps & { trial?: boolean; onTools?: () => void }) {
  const { pick, locale, toggleLocale, messages } = useI18n();
  const t = (zh: string, en: string) => pick(line(zh, en));
  const [scene, setScene] = useState<View>('opening');
  const [theory, choose] = useState<Lead>();
  const [original, remember] = useState<{ lead: Lead; note: string }>();
  const [note, write] = useState('');
  const [board, setBoard] = useState<Board>({});
  const [findings, setFindings] = useState(() => resume(state));
  const [draft, setDraft] = useState<Verdict>();
  const [reset, confirmReset] = useState(false);
  const valid = ready(state);
  const early =
    !valid &&
    has(state, 'T02') &&
    ['E05-A', 'E05-B', 'E09-A', 'E09-B', 'E10-A', 'E10-B', 'E10-C'].every((item) =>
      available(state, item),
    );
  const [showEarly, setShowEarly] = useState(early);
  function updateAudit(next: typeof findings) {
    setFindings(next);
    const updated = recordAudit(state, next);
    if (updated !== state) onChange(updated);
  }
  const Root = trial ? 'main' : 'div';
  const signed = state.closingReport.activeEnding;
  const closing = !!draft || !!signed;
  const confessed = has(state, 'T07');
  const claim = theory && theory !== 'open' ? theories[theory].claim : undefined;
  function go(next: View) {
    if (!original && theory) remember({ lead: theory, note });
    setScene(next);
    confirmReset(false);
    window.scrollTo(0, 0);
  }
  const photo = !closing && (scene === 'interview' || scene === 'truth');
  const image =
    closing && theory && theory !== 'open' && scene !== 'truth'
      ? getRecordMedia(theories[theory].source).src
      : images[scene];
  const investigate = () => go(has(state, 'T11') ? 'audit' : 'timeline');
  const auditReady = has(state, 'T11');
  const reviewed =
    auditReady && has(state, 'T08') && has(state, 'T09') && has(state, 'T10');
  return (
    <Root className="fx" lang={locale}>
      <img key={image} className={photo ? 'fx-photo' : 'fx-back'} src={image} alt="" />
      <header>
        {!onTools && <strong>{messages.brandTitle}</strong>}
        <small>{t('第 001 案', 'Case 001')}</small>
        {trial && (
          <span className="fx-trial">
            {t('独立试玩 · 测试起点', 'Standalone trial · Test entry')}
          </span>
        )}
        <nav>
          {!closing && valid && scene !== 'opening' && (
            <>
              <button onClick={() => go('opening')}>
                {t('修改假说', 'Revise theory')}
              </button>
              {scene !== 'interview' && (
                <button onClick={() => go('interview')}>
                  {t('访谈 Daniel', 'Interview Daniel')}
                </button>
              )}
              {scene === 'audit' && (
                <button onClick={() => go('timeline')}>
                  {t('回看时间线', 'Review chronology')}
                </button>
              )}
              {scene !== 'truth' && theory && (
                <button onClick={() => setDraft(theory)}>
                  {t('按假说结案', 'File theory')}
                </button>
              )}
            </>
          )}
          {early && !closing && (
            <button onClick={() => setShowEarly(!showEarly)}>
              {showEarly
                ? t('查看待查线索与结案', 'Leads and report')
                : t('查看审计', 'Audit records')}
            </button>
          )}
          {onTools ? (
            <button onClick={onTools}>{t('调查工具', 'Tools')}</button>
          ) : (
            <button onClick={toggleLocale}>
              {locale === 'zh-CN' ? 'English' : '中文'}
            </button>
          )}
          {!trial ? (
            <button onClick={onExit}>{t('返回调查', 'Exit chapter')}</button>
          ) : reset ? (
            <>
              <button onClick={onExit}>{t('确认清空', 'Erase progress')}</button>
              <button onClick={() => confirmReset(false)}>{t('取消', 'Cancel')}</button>
            </>
          ) : (
            <button onClick={() => confirmReset(true)}>{t('重新开始', 'Restart')}</button>
          )}
        </nav>
      </header>
      {closing && (
        <Report
          state={state}
          onChange={onChange}
          verdict={draft ?? 'open'}
          back={() => setDraft(undefined)}
        />
      )}
      <div className="fx-view" hidden={closing}>
        {early && showEarly ? (
          <Audit early findings={findings} update={updateAudit} proceed={onExit} />
        ) : !valid ? (
          <section className="fx-story">
            <h1>{t('还需前段调查材料', 'Earlier findings needed')}</h1>
            <p>
              {t(
                '请回到前段调查核实到访、医学记录与权益往来，或按现有材料提交报告。',
                'Review the visit, medical evidence and business contacts, or submit existing findings.',
              )}
            </p>
            <div className="fx-leads">
              {leads
                .filter((id) =>
                  has(state, id === 'partner' ? 'T02' : id === 'lawyer' ? 'T06' : 'T07'),
                )
                .map((id) => (
                  <button key={id} onClick={() => setDraft(id)}>
                    {pick(theories[id].claim)}
                  </button>
                ))}
            </div>
            <button className="fx-link" onClick={onExit}>
              {t('返回前段', 'Return')}
            </button>
          </section>
        ) : (
          <>
            {scene === 'opening' && (
              <section className="fx-story fx-intro">
                <small>Veyl Systems / {t('CTO 办公室', 'CTO office')}</small>
                <h1>
                  {original
                    ? t('重写你的假说', 'Revise your theory')
                    : t('碎玻璃旁，谁来过？', 'Who was there?')}
                </h1>
                <p>
                  {t(
                    'Alex 死在办公室。Robin 隐瞒了到访，Elliot 泄露了离职计划。告警前两分钟，Daniel 查过办公室里是否有人。',
                    'Alex died in the office. Robin hid a visit. Elliot leaked plans to leave. Two minutes before the alarm, Daniel checked occupancy.',
                  )}
                </p>
                {confessed && (
                  <blockquote>
                    Daniel Reed · {pick(evidence('E10-C', 'v2').body).split('”')[0]}”
                  </blockquote>
                )}
                <div className="fx-leads">
                  {leads.map((id) => (
                    <button
                      key={id}
                      aria-pressed={theory === id}
                      onClick={() => choose(id)}
                    >
                      {pick(theories[id].role)} {theories[id].name}
                    </button>
                  ))}
                  <button aria-pressed={theory === 'open'} onClick={() => choose('open')}>
                    {t('自拟假说', 'My own theory')}
                  </button>
                </div>
                <p className="fx-claim">
                  {claim
                    ? pick(claim)
                    : theory === 'open'
                      ? t(
                          '暂不指认。写下你对现场的解释。',
                          'Write your own account before assigning blame.',
                        )
                      : t('先写下一个可以被推翻的解释。', 'Form a theory you can test.')}
                </p>
                <input
                  aria-label={t('推理笔记', 'Theory notes')}
                  maxLength={160}
                  value={note}
                  onChange={(e) => write(e.target.value)}
                  placeholder={
                    theory === 'open'
                      ? t('我的假说（必填）', 'Your theory (required)')
                      : t('理由或疑点（选填）', 'Reasons or doubts (optional)')
                  }
                />
                <div className="fx-actions">
                  <button
                    className="fx-primary"
                    disabled={!theory || (theory === 'open' && !note.trim())}
                    onClick={investigate}
                  >
                    {auditReady
                      ? t('继续查证', 'Resume audit')
                      : t('重建时间线', 'Reconstruct timeline')}
                  </button>
                  <button
                    className="fx-link"
                    disabled={!theory || (theory === 'open' && !note.trim())}
                    onClick={() => go('interview')}
                  >
                    {t('访谈 Daniel', 'Interview Daniel')}
                  </button>
                  {theory && (
                    <button onClick={() => setDraft(theory)}>
                      {t('直接结案', 'File now')}
                    </button>
                  )}
                  {reviewed && theory && (
                    <button onClick={() => go('truth')}>
                      {t('回看复核结论', 'Revisit findings')}
                    </button>
                  )}
                </div>
              </section>
            )}
            {scene === 'interview' && (
              <Interview
                state={state}
                onChange={onChange}
                investigate={investigate}
                accept={() => {
                  choose('ceo');
                  setDraft('ceo');
                }}
              />
            )}
            {scene === 'timeline' && (
              <Reconstruction
                board={board}
                update={setBoard}
                proceed={() => {
                  const next = resolve(requestDeathTimingReview(pack, state), 'T11');
                  if (has(next, 'T11')) {
                    onChange(next);
                    go('audit');
                  }
                }}
              />
            )}
            {scene === 'audit' && (
              <Audit
                findings={findings}
                update={updateAudit}
                proceed={() => go('chain')}
              />
            )}
            {scene === 'chain' && (
              <Causality
                confessed={confessed}
                back={() => go('audit')}
                commit={() => {
                  const next = resolve(state, 'T10');
                  if (has(next, 'T10')) {
                    onChange(next);
                    go('truth');
                  }
                }}
              />
            )}
            {scene === 'truth' && reviewed && (
              <section className="fx-portrait fx-cut">
                <small>Alex Morgan / {t('你的最初判断', 'Your first theory')}</small>
                {original && original.lead !== 'open' && (
                  <p>
                    <s>{pick(theories[original.lead].claim)}</s>
                  </p>
                )}
                {original?.note && <blockquote>{original.note}</blockquote>}
                <h1>
                  {confessed
                    ? t('他认了罪。', 'He confessed.')
                    : t('他确实按下了提交。', 'He did submit it.')}
                  <br />
                  {t('指令却从未执行。', 'The command never ran.')}
                </h1>
                <div className="fx-beat">
                  <p>
                    {requestId} /{' '}
                    {t(
                      '设备终止，后续无执行。',
                      'Terminated locally. No later execution.',
                    )}
                  </p>
                  <p>
                    {t(
                      'Daniel 知道风险，也真的动了手。两分钟前，自动任务已经独占了玻璃组件。20:52，组件自身电气故障，面板破裂。',
                      'Daniel knew the risk and acted. Two minutes earlier the automatic task had taken control. At 20:52 the glass assembly failed and fractured.',
                    )}
                  </p>
                  <p>
                    {confessed
                      ? t(
                          '那声告警，让他以为自己杀了 Alex。',
                          'That alarm convinced him he had killed Alex.',
                        )
                      : t(
                          '企图留在了记录里。致命损伤来自这场事故。',
                          'The attempt is on record. The accident caused the fatal injuries.',
                        )}
                  </p>
                </div>
                <div className="fx-actions">
                  <button className="fx-primary" onClick={() => setDraft('accident')}>
                    {t('修正死因', 'Amend cause')}
                  </button>
                  <button onClick={() => go('audit')}>
                    {t('复查记录', 'Review logs')}
                  </button>
                  {theory && (
                    <button onClick={() => setDraft(theory)}>
                      {t('保留原判断', 'Keep my theory')}
                    </button>
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </Root>
  );
}
