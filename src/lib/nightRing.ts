import { addDays } from 'date-fns/addDays';
import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { startOfDay } from 'date-fns/startOfDay';

import type { TimeBlock } from './types';

/** When the nightly question can be asked. Each has a calendar file in public/alarms. */
export const RING_TIMES = [
  { key: '21:00', label: '9 PM' },
  { key: '22:00', label: '10 PM' },
  { key: '23:00', label: '11 PM' },
  { key: '0:00', label: '12 AM' },
  { key: '1:00', label: '1 AM' },
];

/** Opened later than this, the day's own screen does the asking. */
const LATE_MINUTES = 180;

export function parseRingTime(value: string): { hour: number; minute: number } {
  const [hour, minute] = value.split(':').map(Number);
  return Number.isInteger(hour) && Number.isInteger(minute) ? { hour, minute } : { hour: 0, minute: 0 };
}

/** The ring that should be going off: the latest one, if it's recent and not yet answered. */
export function ringDue(now: Date, time: string, answered: string): Date | null {
  const { hour, minute } = parseRingTime(time);
  const at = new Date(now);
  at.setHours(hour, minute, 0, 0);
  const ring = at > now ? addDays(at, -1) : at;
  if (differenceInMinutes(now, ring) >= LATE_MINUTES) return null;
  return answered && new Date(answered) >= ring ? null : ring;
}

/** The day a ring asks about: after midnight that's the one that just ended. */
export function dayAsked(ring: Date): Date {
  return addDays(startOfDay(ring), ring.getHours() < 12 ? -1 : 0);
}

/**
 * Finished days in the past week where no entry begins, latest first. A night that only
 * runs over from the day before doesn't count as having logged the day.
 */
export function missedDays(
  blocks: TimeBlock[],
  trackingStart: Date | null,
  currentDay: Date,
  skippedBefore: Date | null
): Date[] {
  if (!trackingStart) return [];
  return Array.from({ length: 7 }, (_, i) => addDays(currentDay, -1 - i)).filter((day) => {
    if (day < startOfDay(trackingStart) || (skippedBefore && day < skippedBefore)) return false;
    const end = addDays(day, 1);
    return !blocks.some((b) => new Date(b.startTime) >= day && new Date(b.startTime) < end);
  });
}
