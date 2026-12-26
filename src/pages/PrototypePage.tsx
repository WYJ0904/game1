import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CASE_001_CONTENT_PACK } from '@/content';
import { getEligibleHintTargets } from '@/modules/guidance';
import { useI18n } from '@/modules/i18n';
import {
  createInitialWorkbenchState,
  requestNextWorkbenchHintTier,
  selectWorkbenchHintTarget,
  setDeductionProposition,
  setWorkbenchHintsEnabled,
  submitWorkbenchDeduction,
  togglePinEvidence,
  type InvestigationWorkbenchState,
} from '@/modules/workbench';
import { ElevatorInvestigationScene } from '@/components/prototype/ElevatorInvestigationScene';
import { PartnerInterrogationScene } from '@/components/prototype/PartnerInterrogationScene';
import '@/styles/investigation.css';
import '@/styles/verticalSlice.css';

type SliceScene = 'elevator' | 'interrogation';

/**
 * Core Gameplay Vertical Slice Prototype (/prototype).
 * Uses 100% real Case 001 assets, dialogue, and T01/T02 deduction rules.
 * Preserves /workbench completely untouched as fallback baseline.
 */
export function PrototypePage() {
  const { locale, pick } = useI18n();
  const isZh = locale === 'zh-CN';
  const navigate = useNavigate();

  const [state, setState] = useState<InvestigationWorkbenchState>(() =>
    createInitialWorkbenchState(CASE_001_CONTENT_PACK),
  );
  const [scene, setScene] = useState<SliceScene>('elevator');
  const [hintsOpen, setHintsOpen] = useState(false);

  const resolvedT01 = state.progress.resolvedTriggerIds.includes('T01');
  const resolvedT02 = state.progress.resolvedTriggerIds.includes('T02');

  const eligibleHints = useMemo(() => {
    const all = getEligibleHintTargets(
      CASE_001_CONTENT_PACK,
      state.progress,
      state.guidance,
    );
    const wanted = scene === 'elevator' ? 'T01' : 'T02';
    return all.filter((t) => t.triggerId === wanted);
  }, [scene, state.progress, state.guidance]);

  const handleResolveT01ViaEngine = () => {
    setState((prev) => {
      if (prev.progress.resolvedTriggerIds.includes('T01')) return prev;
      const p1 = togglePinEvidence(CASE_001_CONTENT_PACK, prev, 'E03-A', 'v1').state;
      const p2 = togglePinEvidence(CASE_001_CONTENT_PACK, p1, 'E03-B', 'v1').state;
      const p3 = setDeductionProposition(p2, 'identity_link');
      return submitWorkbenchDeduction(CASE_001_CONTENT_PACK, p3);
    });
  };

  const handleResolveT02ViaEngine = () => {
    setState((prev) => {
      if (prev.progress.resolvedTriggerIds.includes('T02')) return prev;
      const cleared = { ...prev, pinnedItems: [] };
      const p1 = togglePinEvidence(CASE_001_CONTENT_PACK, cleared, 'E03-C', 'v1').state;
      const p2 = togglePinEvidence(CASE_001_CONTENT_PACK, p1, 'E04-B', 'v1').state;
      const p3 = setDeductionProposition(p2, 'testimony_contradiction');
      return submitWorkbenchDeduction(CASE_001_CONTENT_PACK, p3);
    });
  };

  const handleReset = () => {
    setState(createInitialWorkbenchState(CASE_001_CONTENT_PACK));
    setScene('elevator');
    setHintsOpen(false);
    window.scrollTo?.({ top: 0 });
  };

  return (
    <section
      className="vs-shell"
      aria-label={isZh ? '核心玩法原型' : 'Core Gameplay Prototype'}
    >
      <header className="vs-topbar">
        <div className="vs-steps">
          <button
            type="button"
            className={`vs-step-btn${scene === 'elevator' ? ' is-active' : resolvedT01 ? ' is-done' : ''}`}
            data-testid="vs-step-elevator"
            onClick={() => {
              setScene('elevator');
              window.scrollTo?.({ top: 0 });
            }}
          >
            {isZh ? '01 电梯监控调查' : '01 Elevator CCTV'}
            {resolvedT01 ? ' · ✓' : ''}
          </button>
          <button
            type="button"
            className={`vs-step-btn${scene === 'interrogation' ? ' is-active' : resolvedT02 ? ' is-done' : ''}`}
            data-testid="vs-step-interrogation"
            onClick={() => {
              setScene('interrogation');
              window.scrollTo?.({ top: 0 });
            }}
          >
            {isZh ? '02 伴侣询问与质证' : '02 Interrogation'}
            {resolvedT02 ? ' · ✓' : ''}
          </button>
        </div>

        <div className="vs-topbar-actions">
          <button
            type="button"
            className="btn-text is-bright"
            data-testid="vs-hints-toggle"
            onClick={() => setHintsOpen((o) => !o)}
          >
            {hintsOpen
              ? isZh
                ? '收起提示'
                : 'Hide Hints'
              : isZh
                ? '需要提示？'
                : 'Need a Hint?'}
          </button>
          <button type="button" className="btn-text" onClick={handleReset}>
            {isZh ? '重玩原型' : 'Reset'}
          </button>
          <button
            type="button"
            className="btn-text"
            onClick={() => navigate('/workbench')}
          >
            {isZh ? '原版 /workbench' : '/workbench'}
          </button>
        </div>
      </header>

      {hintsOpen ? (
        <div className="vs-hints-box" role="region" data-testid="vs-hints-panel">
          {eligibleHints.length === 0 ? (
            <span className="vs-tray-meta">
              {isZh ? '当前阶段提示已完成。' : 'No pending hints for this step.'}
            </span>
          ) : (
            eligibleHints.map((target) => (
              <div key={target.triggerId} className="vs-dialogue-col">
                <div className="vs-ctrl-row">
                  <span>{pick(target.directionLabel)}</span>
                  {target.nextTier !== null ? (
                    <button
                      type="button"
                      className="btn-text is-bright"
                      data-testid={`vs-hint-next-${target.triggerId}`}
                      onClick={() =>
                        setState((prev) =>
                          requestNextWorkbenchHintTier(
                            CASE_001_CONTENT_PACK,
                            selectWorkbenchHintTarget(
                              CASE_001_CONTENT_PACK,
                              setWorkbenchHintsEnabled(prev, true),
                              target.triggerId,
                            ),
                            target.triggerId,
                          ),
                        )
                      }
                    >
                      {isZh
                        ? `查看第 ${target.nextTier} 级提示 →`
                        : `Reveal Tier ${target.nextTier} →`}
                    </button>
                  ) : null}
                </div>
                {target.unlockedTiers.map((t) => (
                  <p key={t.tier} className="vs-demeanor" style={{ margin: 0 }}>
                    L{t.tier} · {pick(t.text)}
                  </p>
                ))}
              </div>
            ))
          )}
        </div>
      ) : null}

      {scene === 'elevator' ? (
        <ElevatorInvestigationScene
          resolvedT01={resolvedT01}
          onResolveT01={handleResolveT01ViaEngine}
          onProceedToInterrogation={() => {
            setScene('interrogation');
            window.scrollTo?.({ top: 0 });
          }}
        />
      ) : (
        <PartnerInterrogationScene
          progress={state.progress}
          resolvedT02={resolvedT02}
          onResolveT02={handleResolveT02ViaEngine}
          onBackToElevator={() => {
            setScene('elevator');
            window.scrollTo?.({ top: 0 });
          }}
          onResetPrototype={handleReset}
          onOpenClassicWorkbench={() => navigate('/workbench')}
        />
      )}
    </section>
  );
}

export default PrototypePage;
