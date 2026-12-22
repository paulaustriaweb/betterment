import { format } from 'date-fns/format';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useSetting } from '@/hooks/useSettings';
import { colors, type } from '@/lib/colors';
import {
  cancelNightlyReminder,
  formatReminderTime,
  parseReminderTime,
  remindersSupported,
  scheduleNightlyReminder,
} from '@/lib/notifications';
import { useToast } from './Toast';
import { Sheet, Stepper, Toggle } from './ui';

const STEP = 15;

export function ReminderSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [time, setTime] = useSetting('reminder_time', '23:30');
  const [enabled, setEnabled] = useSetting('reminder_enabled', '0');
  const [denied, setDenied] = useState(false);
  // What the steppers show while a write is in flight. Stepping from the stored
  // value alone would lose a quick second tap — both would start from the same time.
  const [pendingTime, setPendingTime] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const { hour, minute } = parseReminderTime(pendingTime ?? time);
  const on = enabled === '1' && remindersSupported;

  async function apply(nextOn: boolean, h: number, m: number) {
    if (!nextOn) {
      await cancelNightlyReminder();
      setDenied(false);
      return;
    }
    const scheduled = await scheduleNightlyReminder(h, m);
    setDenied(!scheduled);
    if (!scheduled) await setEnabled('0');
  }

  async function toggle(next: boolean) {
    try {
      await setEnabled(next ? '1' : '0');
      setError(null);
      toast(next ? 'Reminder on.' : 'Reminder off.');
    } catch (e) {
      console.error('reminder toggle failed', e);
      setError("Couldn't save that — try again.");
      return;
    }
    apply(next, hour, minute).catch((e: unknown) => console.error('reminder schedule failed', e));
  }

  async function shift(delta: number) {
    const total = (hour * 60 + minute + delta + 1440) % 1440;
    const h = Math.floor(total / 60);
    const m = total % 60;
    const next = formatReminderTime(h, m);
    setPendingTime(next);
    try {
      await setTime(next);
      setError(null);
    } catch (e) {
      console.error('reminder time save failed', e);
      setPendingTime(null);
      setError("Couldn't save that — try again.");
      return;
    }
    if (on) apply(true, h, m).catch((e: unknown) => console.error('reminder schedule failed', e));
  }

  return (
    <Sheet visible={visible} title="Nightly reminder" onClose={onClose}>
      <View style={styles.toggleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.toggleTitle}>Remind me each night</Text>
          <Text style={styles.toggleHint}>
            {remindersSupported ? (on ? 'On' : 'Off') : 'Unavailable here'}
          </Text>
        </View>
        <Toggle label="Remind me each night" value={on} onChange={toggle} disabled={!remindersSupported} />
      </View>

      <View style={styles.timeRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.timeLabel}>Time</Text>
          <Text style={[styles.timeValue, !on && styles.timeValueOff]}>
            {format(new Date(2026, 0, 1, hour, minute), 'h:mm a')}
          </Text>
        </View>
        <View style={styles.steppers}>
          <Stepper direction="down" label="15 minutes earlier" onPress={() => shift(-STEP)} />
          <Stepper direction="up" label="15 minutes later" onPress={() => shift(STEP)} />
        </View>
      </View>

      {error ? <Text style={styles.denied}>{error}</Text> : null}

      {!remindersSupported ? (
        <Text style={styles.note}>
          A home-screen web app gets no scheduled notifications on iOS, so this can&apos;t fire here. A daily
          alarm on your phone does the same job.
        </Text>
      ) : denied ? (
        <Text style={styles.denied}>
          iOS denied notification permission. Turn it on in Settings › Notifications.
        </Text>
      ) : (
        <Text style={styles.note}>
          iOS won&apos;t let this ring through silent mode or force you to answer. It&apos;s one nudge
          a night.
        </Text>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60 },
  toggleTitle: { ...type.body, color: colors.ink },
  toggleHint: { ...type.sub, color: colors.inkSoft, marginTop: 1 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  timeLabel: { ...type.sub, color: colors.inkSoft },
  timeValue: { ...type.display, fontSize: 28, color: colors.ink },
  timeValueOff: { color: colors.inkSoft },
  steppers: { flexDirection: 'row', gap: 10 },
  note: { ...type.sub, color: colors.inkSoft, lineHeight: 20, marginTop: 16 },
  denied: { ...type.sub, color: colors.danger, lineHeight: 20, marginTop: 16 },
});
