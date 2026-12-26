import { describe, expect, it } from 'vitest';
import {
  checkBoard,
  place,
  reconstructed,
  requestId,
  type Board,
  type Findings,
} from '@/pages/forensics/investigation';
import { checkRange, entries, queryRecords, traceStep } from '@/pages/forensics/records';

import { CASE_001_CONTENT_PACK as pack } from '@/content/case001';
import { evaluateCaseTriggerCitations } from '@/content/engine';
import { createInitialWorkbenchState } from '@/modules/workbench/state';
import { returnToPreSubmissionSnapshot } from '@/modules/workbench/closingReport';
import {
  ready,
  recordAudit,
  resolve,
  fileReport,
  sourcesForReport,
  resume,
  type State,
} from '@/pages/forensics/caseBridge';

function handoff() {
  let s = createInitialWorkbenchState(pack);
  for (const [a, b, v] of [
    ['E03-C', 'E04-B'],
    ['E05-A', 'E02-B'],
    ['E06-B', 'E02-B'],
    ['E06-C', 'E04-B', 'v2'],
    ['E07-A', 'E08-B'],
  ] as const) {
    const { nextState, result } = evaluateCaseTriggerCitations(pack, s.progress, [
      { itemId: a, versionId: 'v1' },
      { itemId: b, versionId: v ?? 'v1' },
    ]);
    expect(result.status).toBe('matched');
    s = createInitialWorkbenchState(pack, nextState);
  }
  return s;
}
const aligned: Board = {
  timing: 'v2',
  arrival: 'elevator',
  spike: 'first',
  lookup: 'second',
  receipt: 'third',
  alarm: 'fourth',
  visit: 'after',
  assault: 'pending',
  execution: 'pending',
};

describe('late investigation', () => {
  it('does not certify omissions, assumptions, swapped times or a misplaced visit', () => {
    expect(checkBoard({})).toBeTruthy();
    expect(checkBoard(aligned)).toBeNull();
    for (const timing of ['signal', 'v1'] as const)
      expect(checkBoard({ ...aligned, timing })).toBeTruthy();
    for (const arrival of ['reservation', 'testimony'] as const)
      expect(checkBoard({ ...aligned, arrival })).toBeTruthy();
    for (const id of ['execution', 'assault', 'alarm', 'visit'] as const) {
      const wrong = place(aligned, id, 'first');
      expect(checkBoard(wrong)).toBeTruthy();
      expect(place(wrong, 'spike', 'first')).toEqual(aligned);
    }
    expect(checkBoard(place(aligned, 'lookup', undefined))).toBeTruthy();
    expect(checkBoard(place(aligned, 'receipt', 'pending'))).toBeTruthy();
  });

  it('queries both tiers, including the mirrored console row, without trusting its file name', () => {
    expect(queryRecords('   ' + requestId.toLowerCase())).toEqual([
      'receipt',
      'echo',
      'local',
    ]);
    expect(queryRecords('20:49')).toEqual(['start', 'exclusive']);
    expect(queryRecords('本地设备')).toEqual(['exclusive', 'local', 'alarm']);
    expect(queryRecords('unknown')).toEqual([]);
    expect(entries.echo?.row?.tier).toBe('management');
    expect(entries.local?.row?.tier).toBe('device');
    const f = traceStep({}, 'receipt').next;
    expect(traceStep(f, 'echo').next).toBe(f);
    expect(traceStep(f, 'occupancy').next).toBe(f);
    expect(traceStep({}, 'local').next.outcome).toBeUndefined();
    expect(traceStep({ tracedId: 'different' }, 'local').next.outcome).toBeUndefined();
    const terminal = traceStep(f, 'local').next;
    expect(terminal.terminal).toBe(true);
    expect(terminal.outcome).toBeUndefined();
    expect(traceStep(terminal, 'local').next.outcome).toBe(true);
  });

  it('rejects unsupported control windows and premature findings', () => {
    for (const [a, b] of [
      ['20:51', '20:52'],
      ['20:47', '20:52'],
      ['20:49', '20:51'],
      ['20:52', '20:49'],
    ] as const)
      expect(checkRange(a, b)).toBeTruthy();
    expect(checkRange('20:49', '20:52')).toBeNull();
    expect(traceStep({}, 'spike').next).toEqual({});
    expect(traceStep({}, 'risk').next).toEqual({});
  });

  it.each([
    ['ceo', 'END-C'],
    ['lawyer', 'END-B'],
    ['partner', 'END-A'],
  ] as const)('routes an early %s report through the formal engine', (theory, id) => {
    let state = handoff();
    if (theory === 'ceo') state = resolve(state, 'T07');
    const signed = fileReport(state, theory, sourcesForReport(state));
    expect(signed.closingReport.activeEnding?.endingId).toBe(id);
    const restored = returnToPreSubmissionSnapshot(signed);
    expect(restored.progress).toEqual(state.progress);
    expect(restored.closingReport.historySequence).toBe(1);
    expect(restored.closingReport.activeEnding).toBeNull();
  });

  it('never supplies an unwon trigger or a locked citation', () => {
    const empty = createInitialWorkbenchState(pack);
    expect(ready(empty)).toBe(false);
    expect(resolve(empty, 'T07')).toBe(empty);
    const state = handoff();
    expect(ready(state)).toBe(true);
    const refs = sourcesForReport(state);
    expect(fileReport(state, 'ceo', refs).closingReport.lastInsufficient).toBeTruthy();
    expect(fileReport(state, 'open', refs).closingReport.activeEnding).toBeNull();
    for (const versionId of ['v2', 'forged']) {
      const invalid = fileReport(state, 'partner', [
        ...refs,
        { itemId: 'E10-C', versionId },
      ]);
      expect(invalid.closingReport.lastInsufficient?.reasons).toContain(
        'invalid_or_locked_citation',
      );
    }
    expect(
      ready({
        ...state,
        progress: {
          ...state.progress,
          unlockedVersionKeys: state.progress.unlockedVersionKeys.filter(
            (k) => k !== 'E10-B@v1',
          ),
        },
      }),
    ).toBe(false);
  });

  it.each([false, true])('preserves the formal ending path, speech=%s', (confession) => {
    let state: State = handoff();
    if (confession) state = resolve(state, 'T07');
    let f: Findings = {};
    for (const key of ['damage', 'risk', 'alarm', 'start', 'receipt', 'local', 'local'])
      f = traceStep(f, key).next;
    f = traceStep({ ...f, control: true }, 'spike').next;
    for (const field of Object.keys(f))
      expect(reconstructed({ ...f, [field]: undefined })).toBeFalsy();
    state = recordAudit(state, f);
    expect(recordAudit(state, f)).toBe(state);
    expect(
      fileReport(state, 'accident', sourcesForReport(state)).closingReport
        .lastInsufficient,
    ).toBeTruthy();
    state = resolve(state, 'T11');
    state = resolve(state, 'T10');
    expect(reconstructed(resume(state))).toBe(true);
    const refs = sourcesForReport(state);
    const altered = refs.filter((c) => c.itemId !== 'E04-B' || c.versionId !== 'v3');
    expect(
      fileReport(state, 'accident', altered).closingReport.lastInsufficient?.reasons,
    ).toContain('citation_version_mismatch');
    const removeInterview = refs.filter(
      (c) => c.itemId !== 'E10-C' || c.versionId !== (confession ? 'v2' : 'v1'),
    );
    expect(
      fileReport(state, 'accident', removeInterview).closingReport.activeEnding,
    ).toBeNull();
    expect(fileReport(state, 'accident', refs).closingReport.activeEnding).toMatchObject({
      endingId: 'END-D',
      matchedPathId: confession ? 'post_confession' : 'objective_pre_confession',
    });
  });
});
