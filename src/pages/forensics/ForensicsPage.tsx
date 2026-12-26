import { useState } from 'react';
import { useI18n, type LocalizedText } from '@/modules/i18n';
import { getRecordMedia, MEDIA_CORRIDOR, MEDIA_STREET } from '@/app/recordMedia';
import { Audit } from './Audit';
import { Reconstruction } from './Reconstruction';
import {
  evidence,
  line,
  report,
  requestId,
  theories,
  type Board,
  type Findings,
  type Theory,
} from './investigation';
import './forensics.css';

type Scene = 'opening' | 'timeline' | 'audit' | 'reveal' | 'truth';
const leads: Theory[] = ['ceo', 'partner', 'lawyer'];
const background: Record<Scene, string> = {
  opening: getRecordMedia('E10-C').src,
  timeline: MEDIA_CORRIDOR.src,
  audit: MEDIA_STREET.src,
  reveal: getRecordMedia('E10-C').src,
  truth: MEDIA_CORRIDOR.src,
};

export function Component() {
  const { locale, toggleLocale, pick, messages } = useI18n();
  const t = (zh: string, en: string) => pick(line(zh, en));
  const [scene, setScene] = useState<Scene>('opening');
  const [theory, setTheory] = useState<Theory | 'own'>();
  const [note, write] = useState('');
  const [board, setBoard] = useState<Board>({});
  const [findings, setFindings] = useState<Findings>({});
  const [notice, notify] = useState<LocalizedText>();
  const [closing, close] = useState<'draft' | 'signed'>();
  const [reset, confirmReset] = useState(false);
  const lead = theory && theory !== 'own' ? theories[theory] : undefined;
  const verdict = scene === 'truth' ? 'accident' : theory;
  const outcome =
    closing === 'signed' && verdict && verdict !== 'own'
      ? report(board, findings, verdict)
      : null;
  const confession = pick(evidence('E10-C', 'v2').body).split('”')[0]!.slice(1);
  const lastLine = t('是我杀了他——我认罪。', 'I killed him—I confess.');
  function go(next: Scene) {
    setScene(next);
    notify(undefined);
    close(undefined);
    confirmReset(false);
    window.scrollTo(0, 0);
  }
  function restart() {
    setTheory(undefined);
    write('');
    setBoard({});
    setFindings({});
    go('opening');
  }
  const portrait = !closing && (scene === 'opening' || scene === 'reveal');
  const picture =
    closing && lead && scene !== 'truth'
      ? getRecordMedia(lead.source).src
      : background[scene];
  return (
    <main className="fx" lang={locale}>
      <img
        key={picture}
        className={portrait ? 'fx-photo' : 'fx-back'}
        src={picture}
        alt=""
      />
      <header>
        <strong>{messages.brandTitle}</strong>
        <small>{t('第 001 案 / 数字取证', 'Case 001 / Digital forensics')}</small>
        <nav>
          {!closing && scene === 'audit' && (
            <button onClick={() => go('timeline')}>
              {t('回看时间线', 'Review chronology')}
            </button>
          )}
          {!closing && lead && scene !== 'opening' && scene !== 'truth' && (
            <button onClick={() => close('draft')}>
              {t('按原假说结案', 'File initial theory')}
            </button>
          )}
          <button onClick={toggleLocale}>
            {locale === 'zh-CN' ? 'English' : '中文'}
          </button>
          {reset ? (
            <>
              <button onClick={restart}>{t('确认清空', 'Erase progress')}</button>
              <button onClick={() => confirmReset(false)}>{t('取消', 'Cancel')}</button>
            </>
          ) : (
            <button onClick={() => confirmReset(true)}>{t('重新开始', 'Restart')}</button>
          )}
        </nav>
      </header>
      {closing && (lead || scene === 'truth') && (
        <section className="fx-story" key={closing}>
          {outcome?.status === 'ending_reached' ? (
            <>
              <small>
                {outcome.ending.id} / {t('结案报告', 'Closing report')}
              </small>
              <h1>{pick(outcome.ending.title)}</h1>
              <p>{pick(outcome.resolvedNarrative)}</p>
              {outcome.ending.kind === 'false' && (
                <p>{pick(outcome.ending.postEndingGuidance)}</p>
              )}
              <div className="fx-actions">
                <button className="fx-link" onClick={() => close(undefined)}>
                  {t('回到提交前', 'Return to investigation')}
                </button>
                <button onClick={restart}>{t('重新调查', 'Play again')}</button>
              </div>
            </>
          ) : (
            <>
              <small>{t('结案草稿', 'Draft report')}</small>
              <h1>{lead && pick(lead.claim)}</h1>
              {note && <blockquote>{note}</blockquote>}
              <p>
                {t(
                  '这份草稿沿用最初的指控。提交后可以返回，保留已完成的调查。',
                  'This files your original allegation. You can return without losing progress.',
                )}
              </p>
              {outcome?.status === 'insufficient' && <p>{pick(outcome.feedback.body)}</p>}
              <div className="fx-actions">
                <button onClick={() => close(undefined)}>
                  {t('继续调查', 'Resume')}
                </button>
                <button className="fx-primary" onClick={() => close('signed')}>
                  {t('签署报告', 'Sign report')}
                </button>
              </div>
            </>
          )}
        </section>
      )}
      <div className="fx-view" hidden={!!closing}>
        {scene === 'opening' && (
          <section className="fx-portrait" key="open">
            <small>
              E10-C / Daniel Reed / {t('认罪笔录 · 节选', 'Confession excerpt')}
            </small>
            <h1>“{lastLine}”</h1>
            <p>{confession.replace(lastLine, '')}</p>
            <h2>
              {t(
                'Alex 死在碎玻璃旁。你认为谁该负责？',
                'Alex died amid broken glass. Who was responsible?',
              )}
            </h2>
            <div className="fx-leads">
              {leads.map((id) => (
                <button
                  key={id}
                  aria-pressed={theory === id}
                  onClick={() => setTheory(id)}
                >
                  {pick(theories[id].role)} {theories[id].name}
                </button>
              ))}
              <button aria-pressed={theory === 'own'} onClick={() => setTheory('own')}>
                {t('自拟假说', 'My own theory')}
              </button>
            </div>
            <p className="fx-claim">
              {theory === 'own'
                ? t(
                    '写下你自己的解释，暂不指认任何人。',
                    'Write your explanation without naming a suspect.',
                  )
                : lead
                  ? pick(lead.claim)
                  : t(
                      'Robin 隐瞒了到访，Elliot 泄露了计划。选人或自拟假说。',
                      'Robin concealed a visit. Elliot leaked the plan. Choose a lead or write your theory.',
                    )}
            </p>
            <input
              className="fx-note"
              aria-label={t('推理笔记', 'Theory notes')}
              maxLength={120}
              placeholder={
                theory === 'own'
                  ? t('我的假说（必填）', 'My theory (required)')
                  : t('我的理由或疑点（选填）', 'My reasons or doubts (optional)')
              }
              value={note}
              onChange={(e) => write(e.target.value)}
            />
            <div className="fx-actions">
              <button
                className="fx-primary"
                disabled={!theory || (theory === 'own' && !note.trim())}
                onClick={() => go('timeline')}
              >
                {t('立案复核', 'Reopen case')}
              </button>
              {lead && (
                <button onClick={() => close('draft')}>
                  {t('直接结案', 'File now')}
                </button>
              )}
            </div>
          </section>
        )}
        {scene === 'timeline' && (
          <Reconstruction board={board} update={setBoard} proceed={() => go('audit')} />
        )}
        {scene === 'audit' && (
          <Audit findings={findings} update={setFindings} proceed={() => go('reveal')} />
        )}
        {scene === 'reveal' && (
          <section className="fx-portrait" key="reveal">
            <small>E10-C / Daniel Reed</small>
            <h1>{t('划掉站不住的那一句。', 'Strike the claim that fails.')}</h1>
            <div className="fx-statements">
              <button
                onClick={() =>
                  notify(
                    line(
                      'E10-A 记录了提交动作。撤销这句会抹去真实的企图。',
                      'E10-A confirms submission. Removing this erases the attempt.',
                    ),
                  )
                }
              >
                {t(
                  `20:51 我在管理端提交了危险操作请求 ${requestId}。`,
                  `At 20:51 I submitted hazardous request ${requestId}.`,
                )}
              </button>
              <button
                onClick={() =>
                  notify(
                    line(
                      '回执和告警都是真的。再看它们之间的因果。',
                      'Both the receipt and the alarm are real. Examine the causal claim.',
                    ),
                  )
                }
              >
                {t(
                  '界面跳出‘已受理’，紧接着就响起了事故告警。',
                  'The console flashed Accepted, and moments later the alarm fired.',
                )}
              </button>
              <button onClick={() => go('truth')}>{lastLine}</button>
            </div>
            <p role="status">
              {notice
                ? pick(notice)
                : t(
                    '点选一句，撤销它作为死因证据的效力。',
                    'Select one sentence to exclude as proof of cause.',
                  )}
            </p>
            <button className="fx-link" onClick={() => go('audit')}>
              {t('返回审计', 'Return to audit')}
            </button>
          </section>
        )}
        {scene === 'truth' && (
          <section className="fx-story fx-cut" key="truth">
            <small>{t('你的初始假说', 'Your original theory')}</small>
            {lead && (
              <p>
                <s>{pick(lead.claim)}</s>
              </p>
            )}
            {note && <blockquote>{note}</blockquote>}
            <h1>
              {t('他认了罪。', 'He confessed.')}
              <br />
              {t('指令却从未执行。', 'The command never ran.')}
            </h1>
            <p>
              {t(
                'Daniel 知道玻璃有危险，也真的动了手。可在他按下提交的两分钟前，自动任务已经独占了设备。',
                'Daniel knew the risk and acted on it. But the automatic task took exclusive control two minutes before he submitted the request.',
              )}
            </p>
            <p>
              {t(
                `20:51 ${requestId} 管理端已受理 / 本地终止，未延迟执行`,
                `20:51 ${requestId} Accepted at console / Terminated locally, no later execution`,
              )}
            </p>
            <p>
              {t(
                '20:52 仍在运行的自动任务发出告警。玻璃组件自身电气故障，面板破裂。Alex 因这场复合事故身亡。',
                '20:52 The automatic task reported the alarm. The glass assembly failed electrically and fractured. The compound accident killed Alex.',
              )}
            </p>
            <p>
              {theory === 'partner'
                ? t(
                    'Robin 改变了现场。到访时，Alex 已经死亡。',
                    'Robin altered the scene after Alex had died.',
                  )
                : theory === 'lawyer'
                  ? t(
                      'Elliot 泄露了计划，却不知 Daniel 的犯罪意图。',
                      'Elliot leaked the plan without knowing Daniel’s intent.',
                    )
                  : t(
                      '供词证明了他的企图。那声告警让他相信自己得逞了。',
                      'His confession establishes the attempt. The alarm convinced him he had succeeded.',
                    )}
            </p>
            <div className="fx-actions">
              <button onClick={() => go('audit')}>{t('复查记录', 'Review logs')}</button>
              <button className="fx-primary" onClick={() => close('signed')}>
                {t('修正死因并签署', 'Amend cause and sign')}
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
