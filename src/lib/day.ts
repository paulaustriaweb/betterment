import { addDays } from 'date-fns/addDays';
import { addHours } from 'date-fns/addHours';
import { addMinutes } from 'date-fns/addMinutes';
import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { startOfDay } from 'date-fns/startOfDay';

import { capAtNow, openStretches, type Stretch } from './time';
import type { TimeBlock } from './types';

/** The day being logged: until the night ends, that's still yesterday. */
export function loggingDay(now: Date, nightEndsHour: number): Date {
  const today = startOfDay(now);
  return now.getHours() < nightEndsHour ? addDays(today, -1) : today;
}

/** The part of a day that could have been logged: from the first entry ever, up to now. */
function loggable(day: Date, trackingStart: Date | null, now: Date): Stretch {
  const start = startOfDay(day);
  const end = capAtNow(addDays(start, 1), now);
  // Nothing tracked yet: today can still be filled in, but older days aren't "missing".
  if (!trackingStart) return { start: now < addDays(start, 1) ? start : end, end };
  return { start: trackingStart > start ? trackingStart : start, end };
}

export type DayRow = { kind: 'entry'; at: Date; block: TimeBlock } | { kind: 'gap'; at: Date; end: Date };

/** A day top to bottom: what was logged, and the stretches that weren't. */
export function dayRows(blocks: TimeBlock[], day: Date, trackingStart: Date | null, now: Date): DayRow[] {
  const { start, end } = loggable(day, trackingStart, now);
  const entries: DayRow[] = blocks.map((block) => ({ kind: 'entry', at: new Date(block.startTime), block }));
  const gaps: DayRow[] = openStretches(blocks, start, end).map((g) => ({ kind: 'gap', at: g.start, end: g.end }));
  return [...entries, ...gaps].sort((a, b) => a.at.getTime() - b.at.getTime());
}

const EVENING = 18;
const MORNING = 12;

/**
 * The stretches filling in a day walks through. Nights run over midnight, so the
 * current day also picks up an evening left open yesterday, and a finished day's last
 * stretch runs on into the next morning — sleep is one entry, not two.
 *
 * `blocks` has to reach a day either side of `day`.
 */
export function stretchesToFill(
  blocks: TimeBlock[],
  day: Date,
  current: boolean,
  trackingStart: Date | null,
  now: Date
): Stretch[] {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const window = loggable(day, trackingStart, now);
  let from = window.start;
  if (current && trackingStart) {
    const lastEnd = Math.max(0, ...blocks.map((b) => new Date(b.endTime).getTime()).filter((t) => t <= dayStart.getTime()));
    if (lastEnd >= addHours(addDays(dayStart, -1), EVENING).getTime()) from = new Date(lastEnd);
  }
  const until = capAtNow(current ? now : addHours(dayEnd, MORNING), now);
  return openStretches(blocks, from, until).filter((s) => s.start < dayEnd || current);
}

/** What's left of the first open stretch after `cursor`, or null when it's all filled. */
export function nextStretch(stretches: Stretch[], cursor: Date | null): Stretch | null {
  for (const s of stretches) {
    const start = cursor && cursor > s.start ? cursor : s.start;
    if (differenceInMinutes(s.end, start) >= 5) return { start, end: s.end };
  }
  return null;
}

/** Minutes still open after `cursor`. */
export function minutesLeft(stretches: Stretch[], cursor: Date | null): number {
  return stretches.reduce((sum, s) => {
    const start = cursor && cursor > s.start ? cursor : s.start;
    return sum + Math.max(0, differenceInMinutes(s.end, start));
  }, 0);
}

/** Where a hand-entered entry starts out: the last hour today, else after that day's last entry. */
export function newEntrySpan(day: Date, blocks: TimeBlock[], now: Date, minutes: number): Stretch {
  const dayStart = startOfDay(day);
  if (now < addDays(dayStart, 1)) {
    const end = new Date(now);
    end.setMinutes(Math.floor(end.getMinutes() / 5) * 5, 0, 0);
    return { start: addMinutes(end, -minutes), end };
  }
  const last = blocks[blocks.length - 1];
  const lastEnd = last ? new Date(last.endTime) : null;
  const start = lastEnd && lastEnd < addDays(dayStart, 1) ? lastEnd : addHours(dayStart, 9);
  return { start, end: addMinutes(start, minutes) };
}

/** Seven days to choose from, ending today — or around the chosen day if it's older. */
export function stripDays(selected: Date, now: Date): Date[] {
  const today = startOfDay(now);
  const recent = startOfDay(selected) >= addDays(today, -6);
  const last = recent ? today : addDays(startOfDay(selected), 3);
  return Array.from({ length: 7 }, (_, i) => addDays(last, i - 6));
}
