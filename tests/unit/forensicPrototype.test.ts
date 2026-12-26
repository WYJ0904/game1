import { describe, expect, it } from 'vitest';
import {
  checkBoard,
  place,
  report,
  requestId,
  type Board,
  type Findings,
} from '@/pages/forensics/investigation';
import { checkRange, entries, queryRecords, traceStep } from '@/pages/forensics/records';

const aligned: Board = {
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
    expect(traceStep(f, 'local').next.outcome).toBe(true);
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
    expect(report({}, {}, theory)).toMatchObject({
      status: 'ending_reached',
      ending: { id },
    });
  });

  it('requires chronology, source trace, control window and physical corroboration for a revised report', () => {
    let f: Findings = {};
    for (const key of ['damage', 'risk', 'alarm', 'receipt', 'local'])
      f = traceStep(f, key).next;
    f = traceStep({ ...f, control: true }, 'spike').next;
    expect(report({}, f, 'accident').status).toBe('insufficient');
    for (const field of Object.keys(f)) {
      expect(report(aligned, { ...f, [field]: undefined }, 'accident').status).toBe(
        'insufficient',
      );
    }
    expect(report(aligned, f, 'accident')).toMatchObject({
      status: 'ending_reached',
      matchedPathId: 'post_confession',
      ending: { id: 'END-D' },
    });
  });
});
