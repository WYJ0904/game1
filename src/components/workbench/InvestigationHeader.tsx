import type { CaseStage } from '@/content';
import { useI18n } from '@/modules/i18n';
import type { WorkbenchViewMode } from '@/modules/workbench';

interface InvestigationHeaderProps {
  readonly caseTitle: string;
  readonly currentStage: CaseStage | null;
  readonly resolvedTriggerIds: readonly string[];
  readonly viewMode: WorkbenchViewMode;
  readonly onChangeViewMode: (mode: WorkbenchViewMode) => void;
  readonly onReplayOpening: () => void;
  readonly onReplayTutorial: () => void;
}

export function InvestigationHeader({
  caseTitle,
  currentStage,
  resolvedTriggerIds,
  viewMode,
  onChangeViewMode,
  onReplayOpening,
  onReplayTutorial,
}: InvestigationHeaderProps) {
  const { messages, pick } = useI18n();

  return (
    <header className="workbench-header">
      <div className="workbench-header-main">
        {currentStage ? (
          <p className="workbench-stage-kicker">
            <span className="status-text">{messages.workbenchCurrentStageLabel}</span>
            <span className="workbench-stage-sep" aria-hidden="true">
              /
            </span>
            <span className="workbench-stage-title">{pick(currentStage.title)}</span>
          </p>
        ) : null}

        <h1 id="workbench-title" className="workbench-title">
          {caseTitle}
        </h1>

        {currentStage ? (
          <p className="workbench-subtitle">{pick(currentStage.summary)}</p>
        ) : null}

        {currentStage && currentStage.objectives.length > 0 ? (
          <div className="workbench-objectives" aria-labelledby="objectives-heading">
            <span id="objectives-heading" className="objectives-label">
              {messages.workbenchObjectivesHeading}
            </span>
            <ul className="objectives-list">
              {currentStage.objectives.map((objective) => {
                const completed =
                  objective.completionTriggers !== undefined &&
                  objective.completionTriggers.length > 0 &&
                  objective.completionTriggers.every((tId) =>
                    resolvedTriggerIds.includes(tId),
                  );
                return (
                  <li
                    key={objective.id}
                    className={`objective-item${completed ? ' is-done' : ''}`}
                  >
                    <span className="objective-marker" aria-hidden="true">
                      {completed ? '—' : '·'}
                    </span>
                    <span>{pick(objective.text)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
      </div>

      <div className="workbench-header-side">
        <nav className="view-mode-nav" aria-label={caseTitle}>
          <button
            type="button"
            className={`view-mode-link${viewMode === 'evidence' ? ' active' : ''}`}
            aria-pressed={viewMode === 'evidence'}
            onClick={() => onChangeViewMode('evidence')}
          >
            {messages.workbenchViewEvidence}
          </button>
          <button
            type="button"
            className={`view-mode-link${viewMode === 'characters' ? ' active' : ''}`}
            aria-pressed={viewMode === 'characters'}
            onClick={() => onChangeViewMode('characters')}
          >
            {messages.workbenchViewCharacters}
          </button>
          <button
            type="button"
            className={`view-mode-link${viewMode === 'timeline' ? ' active' : ''}`}
            aria-pressed={viewMode === 'timeline'}
            data-testid="nav-timeline-btn"
            onClick={() => onChangeViewMode('timeline')}
          >
            {messages.workbenchViewTimeline}
          </button>
          <button
            type="button"
            className={`view-mode-link${viewMode === 'notes' ? ' active' : ''}`}
            aria-pressed={viewMode === 'notes'}
            data-testid="nav-notes-btn"
            onClick={() => onChangeViewMode('notes')}
          >
            {messages.workbenchViewNotes}
          </button>
          <button
            type="button"
            className={`view-mode-link${viewMode === 'report' ? ' active' : ''}`}
            aria-pressed={viewMode === 'report'}
            data-testid="nav-closing-report-btn"
            onClick={() => onChangeViewMode('report')}
          >
            {messages.workbenchViewReport}
          </button>
          <button
            type="button"
            className="view-mode-link view-mode-replay"
            onClick={onReplayTutorial}
            data-testid="replay-tutorial-btn"
          >
            {messages.tutorialReplayAction}
          </button>
          <button
            type="button"
            className="view-mode-link view-mode-replay"
            onClick={onReplayOpening}
            data-testid="replay-opening-btn"
          >
            {messages.openingReplayAction}
          </button>
        </nav>
        <div className="workbench-header-meta-row">
          <button
            type="button"
            className="btn-text mobile-replay-opening-btn"
            onClick={onReplayTutorial}
            data-testid="mobile-replay-tutorial-btn"
          >
            {messages.tutorialReplayAction}
          </button>
          <button
            type="button"
            className="btn-text mobile-replay-opening-btn"
            onClick={onReplayOpening}
          >
            {messages.openingReplayAction}
          </button>
          <p className="workbench-guest-meta">{messages.workbenchGuestSessionNote}</p>
        </div>
      </div>
    </header>
  );
}
