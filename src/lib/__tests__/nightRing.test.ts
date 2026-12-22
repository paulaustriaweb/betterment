import { dayAsked, missedDays, ringDue } from '../nightRing';
import type { TimeBlock } from '../types';

const at = (s: string) => new Date(s);
function block(start: string, end: string): TimeBlock {
  return { id: 1, startTime: at(start).toISOString(), endTime: at(end).toISOString(), categoryId: 1, note: null, createdAt: start };
}

describe('ringDue', () => {
  const midnight = at('2026-12-23T00:00:00');

  it('rings at midnight and for a while after', () => {
    expect(ringDue(midnight, '0:00', '')).toEqual(midnight);
    expect(ringDue(at('2026-12-23T02:59:00'), '0:00', '')).toEqual(midnight);
    expect(ringDue(at('2026-12-23T03:00:00'), '0:00', '')).toBeNull();
    expect(ringDue(at('2026-12-22T23:59:00'), '0:00', '')).toBeNull();
  });
  it('rings once a night', () => {
    expect(ringDue(at('2026-12-23T00:20:00'), '0:00', midnight.toISOString())).toBeNull();
    expect(ringDue(at('2026-12-24T00:20:00'), '0:00', midnight.toISOString())).toEqual(at('2026-12-24T00:00:00'));
  });
  it('carries an evening ring over midnight', () => {
    expect(ringDue(at('2026-12-23T00:30:00'), '23:00', '')).toEqual(at('2026-12-22T23:00:00'));
  });
});

describe('dayAsked', () => {
  it('is the day that just ended after midnight, and today before it', () => {
    expect(dayAsked(at('2026-12-23T00:00:00'))).toEqual(at('2026-12-22T00:00:00'));
    expect(dayAsked(at('2026-12-22T23:00:00'))).toEqual(at('2026-12-22T00:00:00'));
  });
});

describe('missedDays', () => {
  const current = at('2026-12-22T00:00:00');
  const blocks = [
    block('2026-12-18T09:00:00', '2026-12-18T10:00:00'),
    block('2026-12-20T23:00:00', '2026-12-21T07:00:00'),
  ];

  it('finds finished days with no entry of their own, back to when tracking began', () => {
    expect(missedDays(blocks, at('2026-12-18T09:00:00'), current, null)).toEqual([
      at('2026-12-21T00:00:00'),
      at('2026-12-19T00:00:00'),
    ]);
  });
  it('leaves out skipped days, and everything before the first entry', () => {
    expect(missedDays(blocks, at('2026-12-18T09:00:00'), current, at('2026-12-21T00:00:00'))).toEqual([at('2026-12-21T00:00:00')]);
    expect(missedDays([], null, current, null)).toEqual([]);
  });
});
