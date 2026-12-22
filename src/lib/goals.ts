import { differenceInCalendarDays } from 'date-fns/differenceInCalendarDays';

import type { Goal } from './types';

export type Urgency = 'overdue' | 'soon' | 'later';

export function daysUntil(deadlineIso: string, from: Date): number {
  return differenceInCalendarDays(new Date(deadlineIso), from);
}

export function urgencyOf(days: number): Urgency {
  if (days < 0) return 'overdue';
  if (days <= 7) return 'soon';
  return 'later';
}

export function sortByDeadline(goals: Goal[]): Goal[] {
  return [...goals].sort((a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime());
}

export function countdownLabel(days: number): string {
  if (days < 0) return days === -1 ? '1 day late' : `${-days} days late`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `${days} days`;
}
