import { useState } from 'react';
import { useI18n } from '@/modules/i18n';

type TutorialStep = 'open_doc' | 'pick_doc' | 'pick_log' | 'choose_claim' | 'done';

export interface InteractiveTutorialProps {
  readonly onComplete: () => void;
  readonly onSkip: () => void;
}

/**
 * Standalone fictional 20-second hands-on practice case ("Room 501 Log").
 * Teaches the exact core loop by doing: Open -> Extract -> Dock -> Compare -> Submit.
 * Completely independent from Case 001 (zero plot overlap, zero spoilers).
 * Strictly obeys DESIGN.md: 0px radius, zero shadows, monochrome + Rosso Corsa CTA only.
 */
export function InteractiveTutorial({ onComplete, onSkip }: InteractiveTutorialProps) {
  const { locale } = useI18n();
  const isZh = locale === 'zh-CN';

  const [step, setStep] = useState<TutorialStep>('open_doc');
  const [activeDoc, setActiveDoc] = useState<'none' | 'statement' | 'access'>('none');
  const [pickedStatement, setPickedStatement] = useState(false);
  const [pickedAccess, setPickedAccess] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<string | null>(null);
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);

  const dockCount = (pickedStatement ? 1 : 0) + (pickedAccess ? 1 : 0);

  const stepMeta = (() => {
    switch (step) {
      case 'open_doc':
        return {
          num: '1/4',
          cue: isZh ? '点开「前台口供」' : 'Open "Desk Statement"',
        };
      case 'pick_doc':
        return {
          num: '2/4',
          cue: isZh ? '点选口供里的关键时间句' : 'Click the key time claim',
        };
      case 'pick_log':
        return {
          num: '3/4',
          cue: isZh
            ? '切到「门禁记录」，点选矛盾那一行'
            : 'Open "Access Log" and pick the contradicting row',
        };
      case 'choose_claim':
        return {
          num: '4/4',
          cue: compareOpen
            ? isZh
              ? '选「证词与记录矛盾」，点「提交」'
              : 'Pick "Testimony vs. Log" and Submit'
            : isZh
              ? '点底部红色「比对 →」'
              : 'Click the red "Compare →" button below',
        };
      case 'done':
        return {
          num: '完成',
          cue: isZh ? '你已掌握全部核心操作' : 'You know the core loop',
        };
    }
  })();

  const handleOpenStatement = () => {
    setActiveDoc('statement');
    if (step === 'open_doc') setStep('pick_doc');
  };

  const handleOpenAccess = () => {
    setActiveDoc('access');
  };

  const handlePickStatementLine = (isKeyLine: boolean) => {
    if (!isKeyLine) {
      setWrongMsg(
        isZh ? '这句没有时间冲突，点 22:00 那句试试' : 'Try the 22:00 sentence instead',
      );
      return;
    }
    setWrongMsg(null);
    setPickedStatement(true);
    setStep('pick_log');
  };

  const handlePickAccessRow = (isKeyRow: boolean) => {
    if (!isKeyRow) {
      setWrongMsg(
        isZh ? '21:40 在 22:00 之前，不矛盾' : '21:40 is before 22:00 — no conflict',
      );
      return;
    }
    setWrongMsg(null);
    setPickedAccess(true);
    setStep('choose_claim');
  };

  const handleSubmitPractice = () => {
    if (selectedClaim !== 'contradiction') {
      setWrongMsg(
        isZh ? '口供和记录对不上，选「证词与记录矛盾」' : 'Pick "Testimony vs. Log"',
      );
      return;
    }
    setWrongMsg(null);
    setCompareOpen(false);
    setStep('done');
  };

  return (
    <section
      className="inv-tut"
      aria-label={isZh ? '新手操作练习' : 'Interactive Practice'}
      data-testid="interactive-tutorial"
    >
      <header className="inv-tut-top">
        <div className="inv-tut-top-left">
          <span className="inv-tut-kicker">
            {isZh ? '操作练习 · 独立虚构短案' : 'PRACTICE · SHORT DEMO'}
          </span>
          <strong className="inv-tut-question">
            {isZh
              ? '前台说 22:00 后没人上楼。是真的吗？'
              : 'Desk says nobody went up after 22:00. True?'}
          </strong>
        </div>
        <button
          type="button"
          className="btn-text"
          data-testid="tutorial-skip-btn"
          onClick={onSkip}
        >
          {isZh ? '跳过练习' : 'Skip'}
        </button>
      </header>

      <div className="inv-tut-cue" role="status" aria-live="polite">
        <span className="inv-tut-step-num">{stepMeta.num}</span>
        <span>{stepMeta.cue}</span>
      </div>

      {step === 'done' ? (
        <div className="inv-tut-done" data-testid="tutorial-done-card">
          <p className="inv-tut-done-tag">
            {isZh ? '推理成立 · 新发现示例' : 'MATCHED · EXAMPLE'}
          </p>
          <h2 className="inv-tut-done-title">
            {isZh ? '22:14 仍有人刷卡上楼，口供失实' : 'Card #09 entered at 22:14'}
          </h2>
          <p className="inv-tut-done-next">
            {isZh
              ? '正式案件玩法完全相同：看目标 → 点开资料 → 提取线索 → 比对提交。随时可点「提示」或「重玩练习」。'
              : 'The real case uses the exact same loop. Hints and replay are always available.'}
          </p>
          <button
            type="button"
            className="btn-cta"
            data-testid="tutorial-enter-case-btn"
            onClick={onComplete}
          >
            {isZh ? '进入正式案件：裂痕档案 →' : 'Start Case Fracture →'}
          </button>
        </div>
      ) : (
        <div className="inv-tut-body">
          <div className="inv-tut-files">
            <button
              type="button"
              className={`inv-tut-file${activeDoc === 'statement' ? ' is-open' : ''}${step === 'open_doc' ? ' is-guided' : ''}${pickedStatement ? ' is-done' : ''}`}
              data-testid="tut-file-statement"
              onClick={handleOpenStatement}
            >
              <span>{isZh ? '01 · 前台口供' : '01 · Desk Statement'}</span>
              <span className="inv-tut-file-state">
                {pickedStatement
                  ? isZh
                    ? '已提取'
                    : 'Extracted'
                  : isZh
                    ? '点开查阅'
                    : 'Open'}
              </span>
            </button>

            <button
              type="button"
              className={`inv-tut-file${activeDoc === 'access' ? ' is-open' : ''}${step === 'pick_log' && !pickedAccess ? ' is-guided' : ''}${pickedAccess ? ' is-done' : ''}`}
              data-testid="tut-file-access"
              onClick={handleOpenAccess}
            >
              <span>{isZh ? '02 · 门禁记录' : '02 · Access Log'}</span>
              <span className="inv-tut-file-state">
                {pickedAccess
                  ? isZh
                    ? '已提取'
                    : 'Extracted'
                  : isZh
                    ? '点开查阅'
                    : 'Open'}
              </span>
            </button>
          </div>

          <div className="inv-tut-reader">
            {activeDoc === 'none' ? (
              <p className="inv-tut-empty">
                {isZh ? '← 点左侧任意一份资料开始' : '← Pick a file on the left'}
              </p>
            ) : activeDoc === 'statement' ? (
              <div className="inv-tut-doc">
                <p className="inv-tut-doc-title">
                  {isZh ? '前台值班口供 · 501 号房' : 'Desk Statement · Room 501'}
                </p>
                <button
                  type="button"
                  className="inv-tut-line"
                  onClick={() => handlePickStatementLine(false)}
                >
                  {isZh
                    ? '“今晚值班大厅灯开得很亮。”'
                    : '“The lobby lights were bright.”'}
                </button>
                <button
                  type="button"
                  className={`inv-tut-line${pickedStatement ? ' is-picked' : ''}${step === 'pick_doc' ? ' is-guided' : ''}`}
                  data-testid="tut-pick-statement-key"
                  onClick={() => handlePickStatementLine(true)}
                >
                  {pickedStatement ? '■ ' : '□ '}
                  {isZh ? '“22:00 后大厅无人通行。”' : '“Nobody passed after 22:00.”'}
                </button>
              </div>
            ) : (
              <div className="inv-tut-doc">
                <p className="inv-tut-doc-title">
                  {isZh ? '门禁刷卡记录 · 5F' : 'Access Log · 5F'}
                </p>
                <button
                  type="button"
                  className="inv-tut-line"
                  onClick={() => handlePickAccessRow(false)}
                >
                  {isZh ? '21:40 · 保洁卡 #02 · 正常通行' : '21:40 · Cleaner #02 · OK'}
                </button>
                <button
                  type="button"
                  className={`inv-tut-line${pickedAccess ? ' is-picked' : ''}${step === 'pick_log' && !pickedAccess ? ' is-guided' : ''}`}
                  data-testid="tut-pick-access-key"
                  onClick={() => handlePickAccessRow(true)}
                >
                  {pickedAccess ? '■ ' : '□ '}
                  {isZh ? '22:14 · 访客卡 #09 · 已进入' : '22:14 · Visitor #09 · Entered'}
                </button>
              </div>
            )}

            {wrongMsg ? (
              <p className="inv-tut-wrong" role="status">
                {wrongMsg}
              </p>
            ) : null}
          </div>
        </div>
      )}

      {step !== 'done' ? (
        <div className="inv-tut-dock">
          <div className="inv-dock-slots">
            <span className="inv-dock-label">
              {isZh ? `检验台 ${dockCount}/2` : `Dock ${dockCount}/2`}
            </span>
            <span className={`inv-dock-slot${pickedStatement ? ' is-filled' : ''}`}>
              {pickedStatement
                ? isZh
                  ? '口供 · 22:00 后无人'
                  : 'Statement · none >22:00'
                : isZh
                  ? '槽位 01 · 空'
                  : 'Slot 01 · Empty'}
            </span>
            <span className={`inv-dock-slot${pickedAccess ? ' is-filled' : ''}`}>
              {pickedAccess
                ? isZh
                  ? '门禁 · 22:14 #09'
                  : 'Log · 22:14 #09'
                : isZh
                  ? '槽位 02 · 空'
                  : 'Slot 02 · Empty'}
            </span>
          </div>
          <button
            type="button"
            className={`inv-dock-submit-btn${dockCount === 2 ? ' is-ready' : ''}`}
            disabled={dockCount < 2}
            data-testid="tut-open-compare-btn"
            onClick={() => setCompareOpen(true)}
          >
            {isZh ? '比对 →' : 'Compare →'}
          </button>
        </div>
      ) : null}

      {compareOpen ? (
        <div className="inv-overlay-backdrop" role="dialog" aria-modal="true">
          <div className="inv-deduce-panel inv-tut-modal">
            <div className="inv-deduce-head">
              <h2 className="inv-deduce-title">
                {isZh ? '这两条线索说明什么？' : 'What do these two clues prove?'}
              </h2>
              <button
                type="button"
                className="btn-text"
                onClick={() => setCompareOpen(false)}
              >
                {isZh ? '关闭' : 'Close'}
              </button>
            </div>
            <div className="inv-tut-claims">
              <button
                type="button"
                className={`proposition-option${selectedClaim === 'identity' ? ' active' : ''}`}
                onClick={() => {
                  setSelectedClaim('identity');
                  setWrongMsg(null);
                }}
              >
                <span className="proposition-option-label">
                  {isZh ? '身份关联' : 'Identity Link'}
                </span>
              </button>
              <button
                type="button"
                className={`proposition-option${selectedClaim === 'contradiction' ? ' active' : ''}`}
                data-testid="tut-claim-contradiction"
                onClick={() => {
                  setSelectedClaim('contradiction');
                  setWrongMsg(null);
                }}
              >
                <span className="proposition-option-label">
                  {isZh ? '证词与记录矛盾' : 'Testimony vs. Log'}
                </span>
              </button>
            </div>
            {wrongMsg ? (
              <p className="inv-tut-wrong" role="status">
                {wrongMsg}
              </p>
            ) : null}
            <div className="inv-deduce-footer">
              <span />
              <button
                type="button"
                className="btn-cta"
                disabled={!selectedClaim}
                data-testid="tut-submit-btn"
                onClick={handleSubmitPractice}
              >
                {isZh ? '提交推理' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
