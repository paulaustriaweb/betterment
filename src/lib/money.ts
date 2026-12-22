import { set } from 'date-fns/set';
import { startOfDay } from 'date-fns/startOfDay';

import type { Transaction } from './types';

export function sumByType(transactions: Transaction[], type: 'expense' | 'income'): number {
  return transactions.filter((t) => t.type === type).reduce((sum, t) => sum + t.amount, 0);
}

export function netOf(transactions: Transaction[]): number {
  return sumByType(transactions, 'income') - sumByType(transactions, 'expense');
}

export function withinRange(transactions: Transaction[], start: Date, end: Date): Transaction[] {
  const startMs = start.getTime();
  const endMs = end.getTime();
  return transactions.filter((t) => {
    const ms = new Date(t.date).getTime();
    return ms >= startMs && ms < endMs;
  });
}

/** Running totals: [2, 3, -1] -> [2, 5, 4]. Used for the balance sparkline. */
export function cumulative(values: number[]): number[] {
  return values.map((_, i) => values.slice(0, i + 1).reduce((sum, v) => sum + v, 0));
}

/** Label a transaction by its category (expense) or source (income). */
export function transactionLabel(t: Transaction): string {
  return (t.type === 'income' ? t.source : t.category) ?? 'Other';
}

/**
 * `day`'s date with `timeFrom`'s clock time. Backdating an expense keeps a real time
 * of day, so it still sorts among that day's other entries instead of at midnight.
 */
export function onDay(day: Date, timeFrom: Date): Date {
  return set(timeFrom, { year: day.getFullYear(), month: day.getMonth(), date: day.getDate() });
}

/** Transactions split by calendar day, keeping their order. */
export function groupByDay(transactions: Transaction[]): { day: Date; items: Transaction[] }[] {
  const groups: { day: Date; items: Transaction[] }[] = [];
  for (const t of transactions) {
    const day = startOfDay(new Date(t.date));
    const last = groups[groups.length - 1];
    if (last && last.day.getTime() === day.getTime()) last.items.push(t);
    else groups.push({ day, items: [t] });
  }
  return groups;
}
