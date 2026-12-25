import { useI18n } from '@/modules/i18n';
import {
  TUTORIAL_STEP_COUNT,
  TUTORIAL_STEPS,
  type TutorialState,
} from '@/modules/guidance';

export interface TutorialGuideStripProps {
  readonly tutorial: TutorialState;
  readonly onChangeStep: (index: number) => void;
  readonly onComplete: () => void;
  readonly onSkip: () => void;
}

/**
 * Slim, non-blocking inline onboarding strip positioned below the workbench header.
 * Keeps the real case dossier, CCTV footage, and comparison slots fully accessible
 * from the first minute. Zero backdrop dimming, zero modal blocking, zero auto-solving.
 */
export function TutorialGuideStrip({
  tutorial,
  onChangeStep,
  onComplete,
  onSkip,
}: TutorialGuideStripProps) {
  const { messages, pick } = useI18n();

  if (!tutorial.active) return null;

  const safeIndex = Math.max(
    0,
    Math.min(TUTORIAL_STEP_COUNT - 1, tutorial.currentStepIndex),
  );
  const step = TUTORIAL_STEPS[safeIndex] ?? TUTORIAL_STEPS[0]!;
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === TUTORIAL_STEP_COUNT - 1;
  const observed = tutorial.observedStepIds.includes(step.id);

  return (
    <aside
      className="tutorial-strip"
      aria-label={messages.tutorialAriaLabel}
      data-testid="tutorial-guide-strip"
      data-step-id={step.id}
      data-step-index={safeIndex}
    >
      <div className="tutorial-strip-head">
        <div className="tutorial-strip-meta">
          <span className="tutorial-strip-counter">
            {messages.tutorialStepPrefix} {safeIndex + 1}/{TUTORIAL_STEP_COUNT}
          </span>
          <strong className="tutorial-strip-title">{pick(step.title)}</strong>
          {observed ? (
            <span
              className="tutorial-strip-observed"
              data-testid="tutorial-step-observed"
            >
              · {messages.tutorialObservedTag}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          className="btn-text tutorial-strip-skip"
          data-testid="tutorial-skip-btn"
          onClick={onSkip}
        >
          {messages.tutorialSkipAction}
        </button>
      </div>

      <p className="tutorial-strip-body">{pick(step.body)}</p>
      <p className="tutorial-strip-hint">{pick(step.actionHint)}</p>

      <div className="tutorial-strip-footer">
        <div
          className="tutorial-strip-ticks"
          role="tablist"
          aria-label={messages.tutorialAriaLabel}
        >
          {TUTORIAL_STEPS.map((entry, idx) => {
            const isCurrent = idx === safeIndex;
            const isDone = tutorial.observedStepIds.includes(entry.id);
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-label={`${messages.tutorialStepPrefix} ${idx + 1}: ${pick(entry.title)}`}
                className={`tutorial-strip-tick${isCurrent ? ' active' : ''}${isDone ? ' is-observed' : ''}`}
                data-testid={`tutorial-tick-${idx}`}
                onClick={() => onChangeStep(idx)}
              />
            );
          })}
        </div>

        <div className="tutorial-strip-actions">
          {!isFirst ? (
            <button
              type="button"
              className="btn-text"
              data-testid="tutorial-prev-btn"
              onClick={() => onChangeStep(safeIndex - 1)}
            >
              {messages.tutorialPrevAction}
            </button>
          ) : null}
          <button
            type="button"
            className="btn-outline tutorial-strip-next"
            data-testid={isLast ? 'tutorial-finish-btn' : 'tutorial-next-btn'}
            onClick={() => {
              if (isLast) {
                onComplete();
              } else {
                onChangeStep(safeIndex + 1);
              }
            }}
          >
            {isLast ? messages.tutorialFinishAction : messages.tutorialNextAction}
          </button>
        </div>
      </div>

      <p className="tutorial-strip-note">{messages.tutorialReplayNote}</p>
    </aside>
  );
}
