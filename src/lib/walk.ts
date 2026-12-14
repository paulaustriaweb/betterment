import { differenceInHours } from 'date-fns/differenceInHours';
import { startOfDay } from 'date-fns/startOfDay';
import { subDays } from 'date-fns/subDays';

/** Past this, the last entry is too old to carry on from — start the day fresh. */
const CHAIN_HOURS = 36;
/** Before this hour the day being logged is still yesterday. */
const NIGHT_ENDS = 5;

/** Where the last entry ended, if that's recent and not in the future. */
export function chainPoint(lastEnd: Date | null, now: Date): Date | null {
  if (!lastEnd) return null;
  return lastEnd <= now && differenceInHours(now, lastEnd) < CHAIN_HOURS ? lastEnd : null;
}

/**
 * Where "walk me through my day" begins: where the last entry ended, else the top of
 * the day being logged — before 5 AM, that's still yesterday.
 */
export function walkStart(lastEnd: Date | null, now: Date): Date {
  return chainPoint(lastEnd, now) ?? startOfDay(now.getHours() < NIGHT_ENDS ? subDays(now, 1) : now);
}
