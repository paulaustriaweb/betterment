import { categoryColors } from '@/lib/colors';

export const CATEGORY_SEED = [
  { name: 'Work / Freelance', color: categoryColors.work },
  { name: 'Study / School', color: categoryColors.study },
  { name: 'Reading', color: categoryColors.reading },
  { name: 'Sleep', color: categoryColors.sleep },
  { name: 'Gaming', color: categoryColors.gaming },
  { name: 'Scrolling', color: categoryColors.scrolling },
  { name: 'Watching', color: categoryColors.watching },
  { name: 'Other', color: categoryColors.other },
] as const;
