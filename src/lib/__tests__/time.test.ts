import {
  capAtNow,
  detectOverlap,
  formatDuration,
  formatSpan,
  minutesByCategory,
  openStretches,
  unaccountedMinutesInRange,
} from '../time';
import type { TimeBlock } from '../types';

function block(id: number, start: string, end: string, categoryId = 1): TimeBlock {
  return { id, startTime: start, endTime: end, categoryId, note: null, createdAt: start };
}

const dayStart = new Date('2026-09-21T00:00:00');
const dayEnd = new Date('2026-09-22T00:00:00');

describe('unaccountedMinutesInRange', () => {
  it('returns 24 for a day with no blocks', () => {
    expect(unaccountedMinutesInRange([], dayStart, dayEnd)).toBe(24 * 60);
  });

  it('subtracts logged time within the day', () => {
    const blocks = [
      block(1, '2026-09-21T00:00:00', '2026-09-21T07:00:00'), // 7h
      block(2, '2026-09-21T09:00:00', '2026-09-21T13:00:00'), // 4h
    ];
    expect(unaccountedMinutesInRange(blocks, dayStart, dayEnd)).toBe(13 * 60);
  });

  it('clamps blocks that spill outside the day', () => {
    // only 00:00-02:00 on the 21st counts
    const blocks = [block(1, '2026-09-20T22:00:00', '2026-09-21T02:00:00')];
    expect(unaccountedMinutesInRange(blocks, dayStart, dayEnd)).toBe(22 * 60);
  });

  it('counts a full day as zero unaccounted', () => {
    const blocks = [block(1, '2026-09-21T00:00:00', '2026-09-22T00:00:00')];
    expect(unaccountedMinutesInRange(blocks, dayStart, dayEnd)).toBe(0 * 60);
  });

  it('does not double-count overlapping blocks', () => {
    // 9-12 and 10-13 overlap; together they cover 4h, not 6h
    const blocks = [
      block(1, '2026-09-21T09:00:00', '2026-09-21T12:00:00'),
      block(2, '2026-09-21T10:00:00', '2026-09-21T13:00:00'),
    ];
    expect(unaccountedMinutesInRange(blocks, dayStart, dayEnd)).toBe(20 * 60);
  });

  it('handles a block fully contained in another', () => {
    const blocks = [
      block(1, '2026-09-21T08:00:00', '2026-09-21T16:00:00'), // 8h
      block(2, '2026-09-21T10:00:00', '2026-09-21T11:00:00'), // inside the first
    ];
    expect(unaccountedMinutesInRange(blocks, dayStart, dayEnd)).toBe(16 * 60);
  });
});

describe('capAtNow', () => {
  it('counts only elapsed time as not logged', () => {
    const start = new Date('2026-09-21T00:00:00');
    const end = new Date('2026-09-22T00:00:00');
    const now = new Date('2026-09-21T08:00:00');
    expect(unaccountedMinutesInRange([], start, capAtNow(end, now))).toBe(480);
  });

  it('keeps a range that is already over', () => {
    const end = new Date('2026-09-22T00:00:00');
    expect(capAtNow(end, new Date('2026-09-25T00:00:00'))).toBe(end);
  });
});

describe('minutesByCategory', () => {
  it('sums minutes per category within the range', () => {
    const blocks = [
      block(1, '2026-09-21T00:00:00', '2026-09-21T07:00:00', 4),
      block(2, '2026-09-21T09:00:00', '2026-09-21T13:00:00', 1),
      block(3, '2026-09-21T14:00:00', '2026-09-21T16:00:00', 1),
    ];
    const totals = minutesByCategory(blocks, new Date('2026-09-21T00:00:00'), new Date('2026-09-22T00:00:00'));
    expect(totals.get(4)).toBe(420);
    expect(totals.get(1)).toBe(360);
  });
});

describe('detectOverlap', () => {
  const existing = [block(1, '2026-09-21T09:00:00', '2026-09-21T11:00:00')];

  it('detects a genuine overlap', () => {
    expect(detectOverlap(existing, new Date('2026-09-21T10:00:00'), new Date('2026-09-21T12:00:00'))?.id).toBe(1);
  });

  it('returns null for back-to-back, non-overlapping blocks', () => {
    expect(detectOverlap(existing, new Date('2026-09-21T11:00:00'), new Date('2026-09-21T12:00:00'))).toBeNull();
  });

  it('ignores the block currently being edited', () => {
    expect(detectOverlap(existing, new Date('2026-09-21T09:30:00'), new Date('2026-09-21T10:30:00'), 1)).toBeNull();
  });
});

describe('formatDuration', () => {
  it('formats whole hours', () => {
    expect(formatDuration(120)).toBe('2h');
  });
  it('formats hours and minutes', () => {
    expect(formatDuration(100)).toBe('1h 40m');
  });
  it('formats minutes only', () => {
    expect(formatDuration(45)).toBe('45m');
  });
});

describe('openStretches', () => {
  const at = (s: string) => new Date(`2026-09-21T${s}:00`);

  it('is the whole span when nothing is logged', () => {
    expect(openStretches([], dayStart, dayEnd)).toEqual([{ start: dayStart, end: dayEnd }]);
  });

  it('finds what lies between entries and after the last one', () => {
    const blocks = [
      block(1, '2026-09-21T00:00:00', '2026-09-21T07:00:00'),
      block(2, '2026-09-21T09:00:00', '2026-09-21T13:00:00'),
    ];
    expect(openStretches(blocks, dayStart, at('20:00'))).toEqual([
      { start: at('07:00'), end: at('09:00') },
      { start: at('13:00'), end: at('20:00') },
    ]);
  });

  it('merges overlapping entries first', () => {
    const blocks = [
      block(1, '2026-09-21T00:00:00', '2026-09-21T10:00:00'),
      block(2, '2026-09-21T02:00:00', '2026-09-21T04:00:00'),
      block(3, '2026-09-21T09:00:00', '2026-09-21T12:00:00'),
    ];
    expect(openStretches(blocks, dayStart, dayEnd)).toEqual([{ start: at('12:00'), end: dayEnd }]);
  });

  it('is empty for a full, reversed or future span', () => {
    expect(openStretches([block(1, '2026-09-21T00:00:00', '2026-09-22T00:00:00')], dayStart, dayEnd)).toEqual([]);
    expect(openStretches([], dayEnd, dayStart)).toEqual([]);
  });

  it('ignores slivers of a few minutes', () => {
    expect(openStretches([block(1, '2026-09-21T00:00:00', '2026-09-21T07:57:00')], dayStart, at('08:00'))).toEqual([]);
  });
});

describe('formatSpan', () => {
  const span = (a: string, b: string) => formatSpan(new Date(a), new Date(b));

  it('says AM or PM once when both ends share it', () => {
    expect(span('2026-09-21T09:00:00', '2026-09-21T10:30:00')).toBe('9:00 – 10:30 AM');
  });
  it('says both when they differ, or when it wraps right round', () => {
    expect(span('2026-09-21T11:00:00', '2026-09-21T13:00:00')).toBe('11:00 AM – 1:00 PM');
    expect(span('2026-09-21T09:00:00', '2026-09-22T08:00:00')).toBe('9:00 AM – 8:00 AM');
  });
});
