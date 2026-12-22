import { needsNote, recentNotes } from '../otherNotes';
import type { Category, TimeBlock } from '../types';

const category = (name: string): Category => ({ id: 8, name, color: '#8C8488', isActive: true });
const block = (day: number, note: string | null, categoryId = 8): TimeBlock => ({
  id: day,
  startTime: new Date(2026, 11, day, 9).toISOString(),
  endTime: new Date(2026, 11, day, 10).toISOString(),
  categoryId,
  note,
  createdAt: '',
});

it('asks about Other and nothing else', () => {
  expect(needsNote(category('Other'))).toBe(true);
  expect(needsNote(category('Another thing'))).toBe(false);
  expect(needsNote(undefined)).toBe(false);
});

it('offers past notes on that activity, latest first and once each', () => {
  const blocks = [block(1, 'Groceries'), block(2, 'Church'), block(3, 'groceries '), block(4, null), block(5, 'Client', 1)];
  expect(recentNotes(blocks, 8)).toEqual(['groceries', 'Church']);
});
