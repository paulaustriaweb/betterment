import { categoryColors } from '@/lib/colors';

/** Money categories are free text in the DB — this is just the quick-pick list. */
export const EXPENSE_CATEGORIES = [
  { label: 'Groceries', color: categoryColors.work },
  { label: 'Transport', color: categoryColors.scrolling },
  { label: 'Food', color: categoryColors.gaming },
  { label: 'Subscriptions', color: categoryColors.study },
  { label: 'Bills', color: categoryColors.watching },
  { label: 'Other', color: categoryColors.other },
] as const;

export const INCOME_SOURCES = [
  { label: 'Freelance', color: categoryColors.reading },
  { label: 'Salary', color: categoryColors.sleep },
  { label: 'Gift', color: categoryColors.watching },
  { label: 'Other', color: categoryColors.other },
] as const;

export function moneyColor(label: string): string {
  const all = [...EXPENSE_CATEGORIES, ...INCOME_SOURCES];
  return all.find((c) => c.label === label)?.color ?? categoryColors.other;
}
