import { useState } from 'react';
import { HERO_OPENING_MEDIA, MEDIA_CORRIDOR } from '@/app/recordMedia';
import { useI18n } from '@/modules/i18n';

export interface OpeningBriefSceneProps {
  readonly onEnterScene: () => void;
}

/**
 * Compact 2-beat cinema opening for the official First Half (/play).
 * Gets first-time players into the interactive crime scene within seconds.
 * Strictly zero spoilers and uses official atmospheric plates only.
 */
export function OpeningBriefScene({ onEnterScene }: OpeningBriefSceneProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';
  const [beat, setBeat] = useState<0 | 1>(0);

  const beats = [
    {
      index: '01 / 02',
      media: HERO_OPENING_MEDIA,
      kicker: isZh ? '约 21:20 · 匿名报警' : '~21:20 · ANONYMOUS CALL',
      title: isZh ? 'Veyl Systems 5 层发生异常死亡事件' : 'An anomalous death on Floor 5',
      body: isZh
        ? '接警中心收到一通未署名的电话。警员抵达 CTO 办公室时，Alex Morgan（公开身份：男性，38 岁）倒在碎玻璃旁，已经没有反应。'
        : 'Dispatch logged an unsigned call. Officers found CTO Alex Morgan (publicly male, 38) unresponsive amid shattered glass.',
      cta: isZh ? '进入现场简报 →' : 'Continue Briefing →',
    },
    {
      index: '02 / 02',
      media: MEDIA_CORRIDOR,
      kicker: isZh ? '你的调查任务' : 'YOUR ASSIGNMENT',
      title: isZh
        ? '区分眼见事实与匆忙推测'
        : 'Separate observed facts from rushed theories',
      body: isZh
        ? '案发现场留有异常装扮与凌乱痕迹，警方初勘写下了数条推测。作为调查员，先亲自勘查平面示意与初检摘要，再调取电梯监控核查当晚来访者。'
        : 'The room holds unusual attire and scattered glass alongside early police guesses. Inspect the scene schematic first, then pull elevator surveillance.',
      cta: isZh ? '踏入案发现场 →' : 'Enter Crime Scene →',
    },
  ] as const;

  const active = beats[beat];

  return (
    <section
      className="fh-opening"
      aria-label={isZh ? '案件开场' : 'Case Opening'}
      data-testid="fh-opening-scene"
    >
      <img
        key={active.media.src}
        src={active.media.src}
        alt={pick(active.media.alt)}
        className="fh-opening-media"
      />
      <div className="fh-opening-scrim" aria-hidden="true" />

      <div className="fh-opening-inner">
        <div className="fh-opening-top">
          <span className="fh-meta-label">{active.index}</span>
          <button
            type="button"
            className="btn-text is-bright"
            data-testid="fh-opening-skip"
            onClick={onEnterScene}
          >
            {isZh ? '直接进入现场' : 'Skip to Scene'}
          </button>
        </div>

        <div className="fh-opening-copy" key={beat}>
          <p className="fh-kicker">{active.kicker}</p>
          <h1 className="fh-hero-title">{active.title}</h1>
          <p className="fh-opening-body">{active.body}</p>
          <div className="fh-action-row">
            <button
              type="button"
              className="btn-cta"
              data-testid={beat === 0 ? 'fh-opening-next' : 'fh-opening-enter'}
              onClick={() => {
                if (beat === 0) {
                  setBeat(1);
                } else {
                  onEnterScene();
                }
              }}
            >
              {active.cta}
            </button>
            {beat === 1 ? (
              <button type="button" className="btn-text" onClick={() => setBeat(0)}>
                {isZh ? '← 返回上一幕' : '← Back'}
              </button>
            ) : null}
          </div>
        </div>

        <div className="fh-opening-foot">
          <span className="fh-meta-label">
            {isZh
              ? '氛围画面 · 非实际现场摄影'
              : 'Atmospheric plate · Not actual scene photography'}
          </span>
        </div>
      </div>
    </section>
  );
}
