/**
 * The web build — the shipping target — can't schedule local notifications on iOS,
 * so it doesn't ship expo-notifications at all (~37 KB). Same API as
 * notifications.ts; the Reminder sheet reads `remindersSupported` and says so.
 */
export const remindersSupported = false;

export function addReminderTapListener(_onTap: () => void): () => void {
  return () => {};
}

export async function scheduleNightlyReminder(_hour: number, _minute: number): Promise<boolean> {
  return false;
}

export async function cancelNightlyReminder(): Promise<void> {}
