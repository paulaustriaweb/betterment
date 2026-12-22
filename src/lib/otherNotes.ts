import type { Category, TimeBlock } from './types';

/** "Other" says nothing by itself, so logging it asks what it was. */
export function needsNote(category: Category | undefined): boolean {
  return /^other/i.test(category?.name.trim() ?? '');
}

/** What was written on this activity before, latest first — the same few things come back. */
export function recentNotes(blocks: TimeBlock[], categoryId: number, limit = 4): string[] {
  const seen = new Map<string, string>();
  for (const b of [...blocks].sort((a, z) => (a.startTime < z.startTime ? 1 : -1))) {
    const note = b.note?.trim();
    if (b.categoryId === categoryId && note && !seen.has(note.toLowerCase())) seen.set(note.toLowerCase(), note);
  }
  return [...seen.values()].slice(0, limit);
}
