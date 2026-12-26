import { useCallback, useState } from 'react';
import './forensics.css';
import { ShareCardModal } from '@/components/share/ShareCardModal';
import { useI18n } from '@/modules/i18n';
import { useTelemetry, type TelemetryActionKind } from '@/modules/telemetry';
import { versionKey } from '@/content/engine';
import {
  returnToPreSubmissionSnapshot,
  clearClosingReportInsufficientNotice,
} from '@/modules/workbench/closingReport';
import { CASE_001_CONTENT_PACK as pack } from '@/content/case001';
import {
  fileReport,
  sourcesForReport,
  type ChapterProps,
  type Verdict,
} from './caseBridge';
import { line, theories } from './investigation';

interface Props extends Omit<ChapterProps, 'onExit'> {
  verdict: Verdict;
  back: () => void;
}
export function Report({ state, onChange, verdict, back }: Props) {
  const { pick } = useI18n();
  const { track, elapsedSinceCaseStartMs } = useTelemetry();
  const t = (zh: string, en: string) => pick(line(zh, en));
  const [omitted, omit] = useState<string[]>([]);
  const [shareOpen, setShareOpen] = useState(false);
  const handleShareAction = useCallback(
    (actionKind: TelemetryActionKind) => {
      track({
        name: 'share_action',
        actionKind,
        endingCode: state.closingReport.activeEnding?.endingId,
      });
    },
    [track, state.closingReport.activeEnding?.endingId],
  );
  const { activeEnding: end, lastInsufficient } = state.closingReport;
  const refs = sourcesForReport(state);
  const selected = refs.filter(
    (c) => !omitted.includes(versionKey(c.itemId, c.versionId)),
  );
  if (end) {
    const ending = pack.endings.find((e) => e.id === end.endingId)!;
    return (
      <section className="fx-story">
        <small>
          {end.endingId} / {t('结案报告', 'Closing report')} · {end.reportVersionNumber}
        </small>
        <h1>{pick(ending.title)}</h1>
        <p>{pick(end.resolvedNarrative)}</p>
        {end.endingKind === 'false' && <p>{pick(end.resolvedSummary)}</p>}
        <div className="fx-actions">
          <button
            className="fx-link"
            onClick={() => {
              onChange(returnToPreSubmissionSnapshot(state));
              back();
            }}
          >
            {t('回到提交前', 'Return to investigation')}
          </button>
          <button
            className="fx-link"
            data-testid="ending-share-btn"
            onClick={() => setShareOpen(true)}
          >
            {t('无剧透分享卡', 'Spoiler-free share card')}
          </button>
        </div>
        <ShareCardModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          statusLabel={pick(ending.shareCardStatusLabel)}
          elapsedMs={elapsedSinceCaseStartMs()}
          completedTriggersCount={state.progress.resolvedTriggerIds.length}
          totalTriggersCount={pack.triggers.length}
          onShareAction={handleShareAction}
        />
      </section>
    );
  }
  return (
    <section className="fx-story fx-report">
      <small>{t('报告草稿', 'Report draft')}</small>
      <h1>
        {verdict === 'accident'
          ? t('独立事故致死', 'Accidental death')
          : verdict === 'open'
            ? t('死因未定', 'Cause undetermined')
            : pick(theories[verdict].claim)}
      </h1>
      <p>
        {verdict === 'accident' || verdict === 'ceo'
          ? t(
              '保留 Daniel 的意图与企图。Robin 改变现场，Elliot 泄密但不知犯罪意图。',
              'Record Daniel’s intent and attempt, Robin’s alteration of the scene and Elliot’s leak without knowledge of intent.',
            )
          : verdict === 'partner'
            ? t(
                '指认伴侣到场并改变现场，未认定其他人的犯罪企图或泄密。',
                'Attribute the scene changes to the partner. No other attempt or leak alleged.',
              )
            : verdict === 'lawyer'
              ? t(
                  '指认律师知情泄密并导致死亡，伴侣改变了现场。',
                  'Allege a knowing and fatal disclosure by the lawyer and scene changes by the partner.',
                )
              : t(
                  '自拟笔记不作自动定罪依据。',
                  'Free notes alone do not assign liability.',
                )}
      </p>
      <details>
        <summary>
          {t('核对版本化引用', 'Review citations')} · {selected.length} / {refs.length}
        </summary>
        <div className="fx-leads">
          {refs.map((c) => {
            const id = versionKey(c.itemId, c.versionId);
            const excluded = omitted.includes(id);
            return (
              <button
                key={id}
                aria-pressed={!excluded}
                onClick={() =>
                  omit(excluded ? omitted.filter((key) => key !== id) : [...omitted, id])
                }
              >
                {excluded ? '＋ ' : '✓ '}
                {id}
              </button>
            );
          })}
        </div>
      </details>
      {lastInsufficient && (
        <p role="alert">
          {pick(lastInsufficient.feedback.title)} ·{' '}
          {lastInsufficient.reasons.includes('citation_version_mismatch') ||
          lastInsufficient.reasons.includes('missing_required_citations')
            ? t(
                '请核对引用是否齐全、版本是否相符。',
                'Check missing or superseded citations.',
              )
            : t(
                '目前的证据还不支持这份指控。',
                'The findings do not support this submission.',
              )}
        </p>
      )}
      <div className="fx-actions">
        <button
          onClick={() => {
            if (lastInsufficient) onChange(clearClosingReportInsufficientNotice(state));
            back();
          }}
        >
          {t('继续调查', 'Resume')}
        </button>
        <button
          className="fx-primary"
          onClick={() => onChange(fileReport(state, verdict, selected))}
        >
          {t('签署报告', 'Sign report')}
        </button>
      </div>
    </section>
  );
}

/** In-place access from the case notebook, including before a suspect can be named. */
export function ReportDesk({ state, onChange, onExit }: ChapterProps) {
  const { pick } = useI18n();
  const t = (zh: string, en: string) => pick(line(zh, en));
  const [verdict, choose] = useState<Verdict>();
  const ids = state.progress.resolvedTriggerIds;
  return (
    <div className="fx fx-desk">
      {verdict || state.closingReport.activeEnding ? (
        <Report
          state={state}
          onChange={onChange}
          verdict={verdict ?? 'open'}
          back={() => {
            choose(undefined);
            onExit();
          }}
        />
      ) : (
        <section>
          <h2>{t('拟定结案报告', 'Prepare report')}</h2>
          <p>
            {t(
              '可按现有发现提交，也可以返回继续调查。',
              'File based on current findings or keep investigating.',
            )}
          </p>
          {ids.includes('T02') && (
            <button className="fx-strand" onClick={() => choose('partner')}>
              {pick(theories.partner.claim)}
            </button>
          )}
          {ids.includes('T06') && (
            <button className="fx-strand" onClick={() => choose('lawyer')}>
              {pick(theories.lawyer.claim)}
            </button>
          )}
          {ids.includes('T07') && (
            <button className="fx-strand" onClick={() => choose('ceo')}>
              {pick(theories.ceo.claim)}
            </button>
          )}
          {ids.includes('T10') && ids.includes('T11') && ids.includes('T08') && (
            <button className="fx-strand" onClick={() => choose('accident')}>
              {t('按复核结论修正死因', 'Apply the revised finding')}
            </button>
          )}
          <button className="fx-strand" onClick={() => choose('open')}>
            {t('死因未定', 'Cause undetermined')}
          </button>
        </section>
      )}
    </div>
  );
}
