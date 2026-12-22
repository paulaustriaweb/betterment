import { dayRows, loggingDay, minutesLeft, newEntrySpan, nextStretch, stretchesToFill, stripDays } from '../day';
import type { TimeBlock } from '../types';

const at = (s: string) => new Date(s);
function block(id: number, start: string, end: string): TimeBlock {
  return { id, startTime: at(start).toISOString(), endTime: at(end).toISOString(), categoryId: 1, note: null, createdAt: start };
}

const monday = at('2026-09-21T00:00:00');
const tracked = at('2026-09-01T00:00:00');

describe('loggingDay', () => {
  it('stays on yesterday until the night ends', () => {
    expect(loggingDay(at('2026-09-22T01:30:00'), 5)).toEqual(monday);
    expect(loggingDay(at('2026-09-22T05:00:00'), 5)).toEqual(at('2026-09-22T00:00:00'));
  });
  it('turns over at midnight when set to', () => {
    expect(loggingDay(at('2026-09-22T00:10:00'), 0)).toEqual(at('2026-09-22T00:00:00'));
  });
});

describe('dayRows', () => {
  const blocks = [block(1, '2026-09-20T23:00:00', '2026-09-21T07:00:00'), block(2, '2026-09-21T09:00:00', '2026-09-21T12:00:00')];

  it('puts entries and gaps in order, ending now', () => {
    const rows = dayRows(blocks, monday, tracked, at('2026-09-21T15:00:00'));
    expect(rows.map((r) => r.kind)).toEqual(['entry', 'gap', 'entry', 'gap']);
    expect(rows[1]).toEqual({ kind: 'gap', at: at('2026-09-21T07:00:00'), end: at('2026-09-21T09:00:00') });
    expect(rows[3]).toEqual({ kind: 'gap', at: at('2026-09-21T12:00:00'), end: at('2026-09-21T15:00:00') });
  });

  it('has no gaps before tracking began', () => {
    expect(dayRows([], monday, at('2026-09-22T09:00:00'), at('2026-09-23T12:00:00'))).toEqual([]);
    const rows = dayRows([], monday, at('2026-09-21T18:00:00'), at('2026-09-23T12:00:00'));
    expect(rows).toEqual([{ kind: 'gap', at: at('2026-09-21T18:00:00'), end: at('2026-09-22T00:00:00') }]);
  });

  it('offers today, but no older day, before the very first entry', () => {
    const now = at('2026-09-21T15:00:00');
    expect(dayRows([], monday, null, now)).toEqual([{ kind: 'gap', at: monday, end: now }]);
    expect(dayRows([], at('2026-09-20T00:00:00'), null, now)).toEqual([]);
  });

  it('has nothing for a day still to come', () => {
    expect(dayRows([], at('2026-09-25T00:00:00'), tracked, at('2026-09-21T15:00:00'))).toEqual([]);
  });
});

describe('stretchesToFill', () => {
  it("starts from last evening's last entry, so sleep is one entry", () => {
    const blocks = [block(1, '2026-09-20T20:00:00', '2026-09-20T23:00:00')];
    expect(stretchesToFill(blocks, monday, true, tracked, at('2026-09-21T21:00:00'))).toEqual([
      { start: at('2026-09-20T23:00:00'), end: at('2026-09-21T21:00:00') },
    ]);
  });

  it('leaves an older gap alone and starts at midnight', () => {
    const blocks = [block(1, '2026-09-20T08:00:00', '2026-09-20T10:00:00')];
    expect(stretchesToFill(blocks, monday, true, tracked, at('2026-09-21T21:00:00'))[0].start).toEqual(monday);
  });

  it('reaches past midnight while tonight is still being logged', () => {
    const blocks = [block(1, '2026-09-21T00:00:00', '2026-09-21T22:00:00')];
    expect(stretchesToFill(blocks, monday, true, tracked, at('2026-09-22T01:00:00'))).toEqual([
      { start: at('2026-09-21T22:00:00'), end: at('2026-09-22T01:00:00') },
    ]);
  });

  it("runs a finished day's last stretch into the morning, but takes nothing from the next day", () => {
    const now = at('2026-09-24T20:00:00');
    const open = [block(1, '2026-09-21T00:00:00', '2026-09-21T23:00:00'), block(2, '2026-09-22T07:00:00', '2026-09-22T09:00:00')];
    expect(stretchesToFill(open, monday, false, tracked, now)).toEqual([
      { start: at('2026-09-21T23:00:00'), end: at('2026-09-22T07:00:00') },
    ]);
    const full = [block(1, '2026-09-21T00:00:00', '2026-09-22T00:00:00')];
    expect(stretchesToFill(full, monday, false, tracked, now)).toEqual([]);
  });
});

describe('walking through stretches', () => {
  const stretches = [
    { start: at('2026-09-21T07:00:00'), end: at('2026-09-21T09:00:00') },
    { start: at('2026-09-21T12:00:00'), end: at('2026-09-21T15:00:00') },
  ];

  it('carries on inside a stretch, then moves to the next', () => {
    expect(nextStretch(stretches, null)).toEqual(stretches[0]);
    expect(nextStretch(stretches, at('2026-09-21T08:00:00'))?.start).toEqual(at('2026-09-21T08:00:00'));
    expect(nextStretch(stretches, at('2026-09-21T09:00:00'))).toEqual(stretches[1]);
    expect(nextStretch(stretches, at('2026-09-21T15:00:00'))).toBeNull();
  });

  it('counts what is left', () => {
    expect(minutesLeft(stretches, null)).toBe(300);
    expect(minutesLeft(stretches, at('2026-09-21T08:30:00'))).toBe(210);
    expect(minutesLeft(stretches, at('2026-09-21T20:00:00'))).toBe(0);
  });
});

describe('newEntrySpan', () => {
  const now = at('2026-09-21T15:03:20');

  it('ends now, on a five-minute mark, today', () => {
    expect(newEntrySpan(monday, [], now, 60)).toEqual({ start: at('2026-09-21T14:00:00'), end: at('2026-09-21T15:00:00') });
  });
  it("follows an older day's last entry", () => {
    const sunday = at('2026-09-20T00:00:00');
    const blocks = [block(1, '2026-09-20T08:00:00', '2026-09-20T10:00:00')];
    expect(newEntrySpan(sunday, blocks, now, 30)).toEqual({ start: at('2026-09-20T10:00:00'), end: at('2026-09-20T10:30:00') });
    expect(newEntrySpan(sunday, [], now, 30).start).toEqual(at('2026-09-20T09:00:00'));
  });
});

describe('stripDays', () => {
  const now = at('2026-09-21T15:00:00');
  it('ends today for a recent day', () => {
    const days = stripDays(at('2026-09-18T00:00:00'), now);
    expect(days).toHaveLength(7);
    expect(days[6]).toEqual(monday);
  });
  it('surrounds an older one', () => {
    expect(stripDays(at('2026-08-10T00:00:00'), now)[3]).toEqual(at('2026-08-10T00:00:00'));
  });
});
