import { HERO_OPENING_MEDIA, MEDIA_DESK } from '@/app/recordMedia';
import { type FirstHalfActId, type SecondHalfHandoffSnapshot } from '@/modules/firstHalf';
import { useI18n } from '@/modules/i18n';

export interface SecondHalfHandoffActProps {
  readonly snapshot: SecondHalfHandoffSnapshot;
  readonly onOpenAct: (act: FirstHalfActId) => void;
  readonly onContinue?: () => void;
  readonly onResetFirstHalf: () => void;
}

/**
 * Natural narrative transition from the first half into the late-case digital
 * forensics and truth review chapter.
 *
 * Strictly zero developer/debug jargon (no Schema, JSON, Codex, T01-T11, S5/S6),
 * zero premature spoilers before T07, and preserves the legitimate non-linear
 * early audit path unlocked after T02.
 */
export function SecondHalfHandoffAct({
  snapshot,
  onOpenAct,
  onContinue,
  onResetFirstHalf,
}: SecondHalfHandoffActProps) {
  const { locale } = useI18n();
  const isZh = locale === 'zh-CN';

  const resolvedSet = new Set(snapshot.progress.resolvedTriggerIds);
  const confessionReached = resolvedSet.has('T07');

  // Show ONLY facts already actually discovered by this player (zero spoilers for unplayed threads).
  const completedThreads: Array<{ act: FirstHalfActId; title: string; note: string }> =
    [];
  if (resolvedSet.has('T01')) {
    completedThreads.push({
      act: 'cctv',
      title: isZh ? '电梯监控里的重复动作' : 'Repeated gesture in elevator footage',
      note: isZh ? '已记录待验证身份联系' : 'Working identity link logged',
    });
  }
  if (resolvedSet.has('T02')) {
    completedThreads.push({
      act: 'interrogation',
      title: isZh ? '伴侣当晚行踪与真实身份' : 'Partner visit & identity account',
      note: isZh
        ? '已保留原始与补充两版证词'
        : 'Original and supplemental records preserved',
    });
  }
  if (resolvedSet.has('T03') || resolvedSet.has('T04')) {
    completedThreads.push({
      act: 'medical',
      title: isZh ? '生理监测异常与研究档案' : 'Physiological anomaly & research file',
      note: isZh
        ? resolvedSet.has('T04')
          ? '已印证未解医学征象，药物自身并非直接死因'
          : '已锁定异常峰值，档案印证尚待完成'
        : resolvedSet.has('T04')
          ? 'Lab findings matched; drug is not the direct cause'
          : 'Spike linked; dossier check pending',
    });
  }
  if (resolvedSet.has('T05')) {
    completedThreads.push({
      act: 'interrogation',
      title: isZh ? '伴侣最终补充供述' : 'Final supplemental partner statement',
      note: isZh
        ? '已记录隐瞒经过与改变外观的自述'
        : 'Concealment & appearance change logged',
    });
  }
  if (resolvedSet.has('T06')) {
    completedThreads.push({
      act: 'lawyer',
      title: isZh ? '律师私下往来与泄密缘由' : 'Counsel contacts & disclosure account',
      note: isZh
        ? '已核清旧案渊源与知情边界'
        : 'Past-case bond and knowledge boundary logged',
    });
  }
  if (confessionReached) {
    completedThreads.push({
      act: 'lawyer',
      title: isZh ? '商业动机与风险知情记录' : 'Commercial motive & risk awareness',
      note: isZh
        ? '已将现行遗嘱与高风险签收单合卷'
        : 'Active will and signed risk receipt filed',
    });
  }

  const openMedicalLine = !resolvedSet.has('T04') || !resolvedSet.has('T05');
  const openLawyerLine = !resolvedSet.has('T06') || !resolvedSet.has('T07');
  const bgMedia = confessionReached ? HERO_OPENING_MEDIA : MEDIA_DESK;

  return (
    <section
      className="fh-scene fh-transition-scene"
      aria-label={
        confessionReached
          ? isZh
            ? '认罪之后'
            : 'After the Confession'
          : isZh
            ? '系统与设备记录已开放'
            : 'System Records Open'
      }
      data-testid="fh-handoff-act"
    >
      <div className="fh-transition-banner">
        <img
          src={bgMedia.src}
          alt=""
          className="fh-transition-media"
          aria-hidden="true"
        />
        <div className="fh-transition-scrim" aria-hidden="true" />
        <div className="fh-transition-copy">
          <p className="fh-beat-tag">
            {confessionReached
              ? isZh
                ? '章节转场 · 认罪之后'
                : 'NEXT CHAPTER · AFTER THE CONFESSION'
              : isZh
                ? '提前核查 · 底层系统记录'
                : 'EARLY AUDIT · SYSTEM RECORDS OPEN'}
          </p>
          <h1 className="fh-hero-title">
            {confessionReached
              ? isZh
                ? '他承认了意图，但真相仍在底层记录里'
                : 'He admitted intent — the truth still sits in the logs'
              : isZh
                ? '你已获准提前查阅办公区技术与系统审计记录'
                : 'You may inspect facility and system records before every interview'}
          </h1>
          <p className="fh-opening-body">
            {confessionReached
              ? isZh
                ? '商业利益冲突、高风险工单签收与主动认罪，仍不足以替代对设备实际执行结果的独立核验。带着你亲手查出的全部档案，继续进入下一章复核真相。'
                : 'Motive, signed risk notices, and a confession never substitute for verifying what actually executed. Carry every record you gathered into the next chapter.'
              : isZh
                ? '在案发真相尚未水落石出之前，底层设备与系统审计档案现已对你开放。你可以直接提前核查客观记录，也可以随时返回追查其余人物线索。'
                : 'Facility runtime and system audit records are now open. Inspect the objective logs directly right now, or return to the remaining personal leads anytime.'}
          </p>
          {!onContinue && (
            <p role="alert">
              {isZh
                ? '案卷记录不一致，请返回核对。'
                : 'Case records disagree. Return to review them.'}
            </p>
          )}
          <div className="fh-action-row">
            <button
              type="button"
              className="btn-cta"
              data-testid="fh-continue-case"
              disabled={!onContinue}
              onClick={onContinue}
            >
              {confessionReached
                ? isZh
                  ? '继续调查：核验系统记录 →'
                  : 'Continue Investigation →'
                : isZh
                  ? '继续调查 →'
                  : 'Continue investigation →'}
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => onOpenAct(openMedicalLine ? 'medical' : 'lawyer')}
            >
              {isZh ? '返回继续追查线索' : 'Return to Open Leads'}
            </button>
            <button type="button" className="btn-text" onClick={onResetFirstHalf}>
              {isZh ? '重新开始调查' : 'Restart Case'}
            </button>
          </div>
        </div>
      </div>

      {/* Only shows discoveries actually made — never spoils unvisited chapters */}
      <article className="fh-module-block" data-testid="fh-case-summary-ledger">
        <div className="fh-module-head">
          <div>
            <p className="fh-meta-label">
              {isZh ? '目前案卷摘要' : 'YOUR CASE RECORD SO FAR'}
            </p>
            <h2 className="fh-sub-title">
              {isZh ? '你已亲手核实的调查记录' : 'Findings recorded in this session'}
            </h2>
          </div>
          {openMedicalLine || openLawyerLine ? (
            <span className="fh-muted" data-testid="fh-open-threads-hint">
              {isZh
                ? '尚有未完成的支线调查，可随时返回补查'
                : 'Additional leads remain open to revisit anytime'}
            </span>
          ) : null}
        </div>

        <div className="fh-ledger-list">
          {completedThreads.map((entry) => (
            <button
              key={entry.title}
              type="button"
              className="fh-ledger-row"
              onClick={() => onOpenAct(entry.act)}
            >
              <span className="fh-body">{entry.title}</span>
              <span className="fh-muted">{entry.note}</span>
            </button>
          ))}
        </div>
      </article>
    </section>
  );
}
