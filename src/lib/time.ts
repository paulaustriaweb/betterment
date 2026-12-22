import { addMinutes } from 'date-fns/addMinutes';
import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { format } from 'date-fns/format';

import type { TimeBlock } from './types';

export interface Span {
  /** Minutes from the start of the range. */
  start: number;
  end: number;
}

function clampToRange(blocks: TimeBlock[], rangeStart: Date, rangeEnd: Date): Span[] {
  const total = differenceInMinutes(rangeEnd, rangeStart);
  return blocks
    .map((b) => ({
      start: Math.max(0, differenceInMinutes(new Date(b.startTime), rangeStart)),
      end: Math.min(total, differenceInMinutes(new Date(b.endTime), rangeStart)),
    }))
    .filter((s) => s.end > s.start)
    .sort((a, b) => a.start - b.start);
}

/**
 * Overlapping blocks are allowed by design (the Log tab warns but doesn't block),
 * so spans must be merged before summing or the same minute counts twice.
 */
function merge(spans: Span[]): Span[] {
  const out: Span[] = [];
  for (const span of spans) {
    const last = out[out.length - 1];
    if (last && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else out.push({ ...span });
  }
  return out;
}

export function loggedMinutesInRange(blocks: TimeBlock[], rangeStart: Date, rangeEnd: Date): number {
  return merge(clampToRange(blocks, rangeStart, rangeEnd)).reduce((sum, s) => sum + (s.end - s.start), 0);
}

export function unaccountedMinutesInRange(blocks: TimeBlock[], rangeStart: Date, rangeEnd: Date): number {
  const total = differenceInMinutes(rangeEnd, rangeStart);
  return Math.max(0, total - loggedMinutesInRange(blocks, rangeStart, rangeEnd));
}

/**
 * The later of the two is still in the future. Time that hasn't happened yet can't
 * be logged, so it must never count as "not logged" — at 8 AM with nothing logged
 * the honest answer is 8h, not 24h.
 */
export function capAtNow(end: Date, now: Date): Date {
  return end < now ? end : now;
}

export interface Stretch {
  start: Date;
  end: Date;
}

/** Shorter than this isn't worth asking about. */
const SLIVER = 5;

/** What wasn't logged between two moments, oldest first. The product's whole point. */
export function openStretches(blocks: TimeBlock[], start: Date, end: Date): Stretch[] {
  if (end <= start) return [];
  const limit = differenceInMinutes(end, start);
  const out: Stretch[] = [];
  let cursor = 0;
  function push(to: number) {
    if (to - cursor >= SLIVER) out.push({ start: addMinutes(start, cursor), end: to === limit ? end : addMinutes(start, to) });
  }
  for (const span of merge(clampToRange(blocks, start, end))) {
    push(span.start);
    cursor = span.end;
  }
  push(limit);
  return out;
}

/** Unlogged minutes between two moments — 0 if the window is empty or reversed. */
export function unloggedBetween(blocks: TimeBlock[], start: Date, end: Date): number {
  return end > start ? unaccountedMinutesInRange(blocks, start, end) : 0;
}

/** Logged minutes per category id across a range. Overlaps are counted per category as-is. */
export function minutesByCategory(blocks: TimeBlock[], rangeStart: Date, rangeEnd: Date): Map<number, number> {
  const totals = new Map<number, number>();
  const total = differenceInMinutes(rangeEnd, rangeStart);
  for (const b of blocks) {
    const start = Math.max(0, differenceInMinutes(new Date(b.startTime), rangeStart));
    const end = Math.min(total, differenceInMinutes(new Date(b.endTime), rangeStart));
    if (end <= start) continue;
    totals.set(b.categoryId, (totals.get(b.categoryId) ?? 0) + (end - start));
  }
  return totals;
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** First existing block whose range overlaps [candidateStart, candidateEnd), or null. */
export function detectOverlap(
  existing: TimeBlock[],
  candidateStart: Date,
  candidateEnd: Date,
  excludeId?: number
): TimeBlock | null {
  for (const block of existing) {
    if (block.id === excludeId) continue;
    const bStart = new Date(block.startTime);
    const bEnd = new Date(block.endTime);
    if (candidateStart < bEnd && candidateEnd > bStart) return block;
  }
  return null;
}

/** "9:00 – 10:30 AM", "11:00 AM – 1:00 PM" — AM/PM once when both ends share it. */
export function formatSpan(start: Date, end: Date): string {
  const same = format(start, 'a') === format(end, 'a') && end.getTime() - start.getTime() < 12 * 3600_000;
  return `${format(start, same ? 'h:mm' : 'h:mm a')} – ${format(end, 'h:mm a')}`;
}
