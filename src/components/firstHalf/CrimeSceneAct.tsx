import { useState } from 'react';
import { SCENE_FLOORPLAN_MEDIA } from '@/app/recordMedia';
import {
  SCENE_HOTSPOTS,
  SCENE_SORT_STATEMENTS,
  type EpistemicClassification,
  type SceneZoneId,
} from '@/modules/firstHalf';
import { useI18n } from '@/modules/i18n';

export interface CrimeSceneActProps {
  readonly inspectedZoneIds: readonly string[];
  readonly classifiedStatementIds: readonly string[];
  readonly sceneReviewComplete: boolean;
  readonly onInspectZone: (zoneId: SceneZoneId, itemId: string) => void;
  readonly onClassifyCorrect: (statementId: string) => void;
  readonly onCompleteScene: () => void;
  readonly onProceedToCctv: () => void;
}

/**
 * Act 1: Interactive Crime Scene Exploration & Fact/Hypothesis Distinction.
 * Uses strictly official non-graphic floorplan SVG + real E01-A/B & E02-A/B facts.
 * Teaches epistemic discipline organically inside the scene — zero tutorial walls.
 */
export function CrimeSceneAct({
  inspectedZoneIds,
  classifiedStatementIds,
  sceneReviewComplete,
  onInspectZone,
  onClassifyCorrect,
  onCompleteScene,
  onProceedToCctv,
}: CrimeSceneActProps) {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';

  const [activeZoneId, setActiveZoneId] = useState<SceneZoneId>('desk');
  const [sortFeedback, setSortFeedback] = useState<{
    id: string;
    ok: boolean;
    text: string;
  } | null>(null);

  const activeZone =
    SCENE_HOTSPOTS.find((z) => z.id === activeZoneId) ?? SCENE_HOTSPOTS[0]!;

  const inspectedCount = inspectedZoneIds.length;
  const sortedCount = classifiedStatementIds.length;
  const canComplete = inspectedCount >= 3 && sortedCount === SCENE_SORT_STATEMENTS.length;

  const handleSelectZone = (zoneId: SceneZoneId) => {
    setActiveZoneId(zoneId);
    const spec = SCENE_HOTSPOTS.find((z) => z.id === zoneId);
    if (spec) {
      onInspectZone(zoneId, spec.itemId);
    }
  };

  const handleClassify = (statementId: string, choice: EpistemicClassification) => {
    const stmt = SCENE_SORT_STATEMENTS.find((s) => s.id === statementId);
    if (!stmt) return;
    if (choice === stmt.correctKind) {
      setSortFeedback({
        id: statementId,
        ok: true,
        text: pick(stmt.correctionNote),
      });
      onClassifyCorrect(statementId);
      if (
        inspectedCount >= 3 &&
        sortedCount + (classifiedStatementIds.includes(statementId) ? 0 : 1) ===
          SCENE_SORT_STATEMENTS.length
      ) {
        onCompleteScene();
      }
    } else {
      setSortFeedback({
        id: statementId,
        ok: false,
        text: pick(stmt.correctionNote),
      });
    }
  };

  return (
    <section
      className="fh-scene"
      aria-label={isZh ? '案发现场勘查' : 'Crime Scene Investigation'}
      data-testid="fh-scene-act"
    >
      <div className="fh-scene-head">
        <div>
          <p className="fh-kicker">
            {isZh ? '01 · 案发现场勘查' : '01 · CRIME SCENE SURVEY'}
          </p>
          <h1 className="fh-title">
            {isZh
              ? '点选办公室里的异常位置，分清现场事实与警方推测'
              : 'Inspect the office floorplan and separate facts from police guesses'}
          </h1>
        </div>
        <div className="fh-inline-stat">
          <span>
            {isZh ? `已勘查 ${inspectedCount} / 4 处` : `Inspected ${inspectedCount} / 4`}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isZh
              ? `已核验 ${sortedCount} / ${SCENE_SORT_STATEMENTS.length} 条记录`
              : `Verified ${sortedCount} / ${SCENE_SORT_STATEMENTS.length}`}
          </span>
        </div>
      </div>

      {/* Main Split: Interactive Floorplan + Live Observation Inspector */}
      <div className="fh-scene-grid">
        <div className="fh-floorplan-col">
          <div className="fh-floorplan-frame" data-testid="fh-floorplan">
            <img
              src={SCENE_FLOORPLAN_MEDIA.src}
              alt={pick(SCENE_FLOORPLAN_MEDIA.alt)}
              className="fh-floorplan-img"
              draggable={false}
            />
            {SCENE_HOTSPOTS.map((zone) => {
              const isSelected = activeZoneId === zone.id;
              const isInspected = inspectedZoneIds.includes(zone.id);
              return (
                <button
                  key={zone.id}
                  type="button"
                  className={`fh-hotspot${isSelected ? ' is-active' : ''}${isInspected ? ' is-visited' : ''}`}
                  style={{ left: `${zone.leftPct}%`, top: `${zone.topPct}%` }}
                  aria-label={pick(zone.title)}
                  aria-pressed={isSelected}
                  data-testid={`fh-hotspot-${zone.id}`}
                  onClick={() => handleSelectZone(zone.id)}
                >
                  <span>{zone.indexLabel}</span>
                </button>
              );
            })}
          </div>
          <p className="fh-caption">
            {isZh
              ? '非血腥平面示意图（非实际现场照片） · 点击编号 01–04 逐处查看'
              : 'Non-graphic floor schematic (not a photo) · Select 01–04 to inspect'}
          </p>
        </div>

        <aside className="fh-inspector-col" aria-live="polite">
          <div className="fh-zone-tabs" role="tablist">
            {SCENE_HOTSPOTS.map((zone) => {
              const visited = inspectedZoneIds.includes(zone.id);
              return (
                <button
                  key={zone.id}
                  type="button"
                  role="tab"
                  aria-selected={activeZoneId === zone.id}
                  className={`fh-tab-btn${activeZoneId === zone.id ? ' is-active' : ''}`}
                  onClick={() => handleSelectZone(zone.id)}
                >
                  {zone.indexLabel}
                  {visited ? ' ·' : ''}
                </button>
              );
            })}
          </div>

          <div className="fh-note-plate" data-testid="fh-zone-detail">
            <p className="fh-meta-label">{pick(activeZone.recordTag)}</p>
            <h2 className="fh-plate-title">{pick(activeZone.title)}</h2>
            <p className="fh-body">{pick(activeZone.observation)}</p>

            {activeZone.id === 'position' ? (
              <div className="fh-callout-line">
                <p className="fh-meta-label">
                  {isZh
                    ? '待追查附注 · E02-B 实验室记录'
                    : 'OPEN LAB NOTE · E02-B ADDENDUM'}
                </p>
                <p className="fh-muted">
                  {isZh
                    ? '法医发现难以用外部装扮解释的生殖系统特殊征象，要求日后与经核实的研究档案交叉印证。'
                    : 'Lab checks flagged unexplained reproductive findings requiring later cross-verification against research archives.'}
                </p>
              </div>
            ) : null}

            {activeZone.id === 'elevator' ? (
              <div className="fh-action-row" style={{ marginTop: '8px' }}>
                <button
                  type="button"
                  className="btn-text is-bright"
                  onClick={onProceedToCctv}
                >
                  {isZh ? '直接调取电梯监控 →' : 'Jump to Elevator CCTV →'}
                </button>
              </div>
            ) : null}
          </div>
        </aside>
      </div>

      {/* Bespoke Act 1 Interaction: Fact vs. Hypothesis Sorting Board */}
      <div className="fh-sort-section" data-testid="fh-scene-sort">
        <div className="fh-section-head">
          <div>
            <p className="fh-kicker">{isZh ? '现场判断校准' : 'EPISTEMIC CHECK'}</p>
            <h2 className="fh-sub-title">
              {isZh
                ? '把以下初勘表述归入「现场事实」或「警方推测」'
                : 'Sort each preliminary entry as Observed Fact or Police Hypothesis'}
            </h2>
          </div>
        </div>

        <div className="fh-sort-list">
          {SCENE_SORT_STATEMENTS.map((stmt) => {
            const done = classifiedStatementIds.includes(stmt.id);
            const activeFb = sortFeedback?.id === stmt.id ? sortFeedback : null;
            return (
              <div
                key={stmt.id}
                className={`fh-sort-row${done ? ' is-done' : ''}`}
                data-testid={`fh-sort-${stmt.id}`}
              >
                <div className="fh-sort-copy">
                  <span className="fh-meta-label">{stmt.sourceRef}</span>
                  <p className="fh-body">{pick(stmt.text)}</p>
                  {activeFb ? (
                    <p
                      className={`fh-inline-feedback${activeFb.ok ? ' is-ok' : ' is-warn'}`}
                      role="status"
                      data-testid={`fh-sort-feedback-${stmt.id}`}
                    >
                      {activeFb.text}
                    </p>
                  ) : null}
                </div>

                <div className="fh-sort-actions">
                  {done ? (
                    <span className="fh-done-mark">
                      {stmt.correctKind === 'fact'
                        ? isZh
                          ? '已归类 · 现场事实'
                          : 'Verified · Fact'
                        : isZh
                          ? '已归类 · 警方推测'
                          : 'Verified · Hypothesis'}
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="fh-choice-btn"
                        data-testid={`fh-sort-${stmt.id}-fact`}
                        onClick={() => handleClassify(stmt.id, 'fact')}
                      >
                        {isZh ? '现场事实' : 'Fact'}
                      </button>
                      <button
                        type="button"
                        className="fh-choice-btn"
                        data-testid={`fh-sort-${stmt.id}-hypothesis`}
                        onClick={() => handleClassify(stmt.id, 'hypothesis')}
                      >
                        {isZh ? '警方推测' : 'Hypothesis'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Story Beat Transition Card */}
      {sceneReviewComplete || canComplete ? (
        <div className="fh-beat-card" data-testid="fh-scene-complete-card">
          <p className="fh-beat-tag">
            {isZh ? '勘查结论已记录' : 'SCENE SURVEY COMPLETE'}
          </p>
          <h2 className="fh-plate-title">
            {isZh
              ? '“争斗”与“刻意羞辱”仍只是未经证实的推测'
              : '“Struggle” and “humiliation” remain unproven hypotheses'}
          </h2>
          <p className="fh-body">
            {isZh
              ? '案发现场无法独自回答是谁来过办公室。下一步：调取 5 层电梯监控，亲自对照案发当晚影像与历史关键帧。'
              : 'The room alone cannot tell who visited. Next: pull 5F elevator surveillance and compare both feeds side by side.'}
          </p>
          <button
            type="button"
            className="btn-cta"
            data-testid="fh-go-cctv-btn"
            onClick={() => {
              onCompleteScene();
              onProceedToCctv();
            }}
          >
            {isZh ? '调取电梯监控 →' : 'Open Elevator CCTV →'}
          </button>
        </div>
      ) : (
        <div className="fh-quiet-next">
          <span className="fh-muted">
            {isZh
              ? '至少查看 3 处现场位置并完成 4 条记录归类；也可直接前往电梯监控非线性调查。'
              : 'Inspect at least 3 zones and verify all 4 entries, or jump directly to CCTV.'}
          </span>
          <button type="button" className="btn-text is-bright" onClick={onProceedToCctv}>
            {isZh ? '先看电梯监控 →' : 'Go to CCTV →'}
          </button>
        </div>
      )}
    </section>
  );
}
