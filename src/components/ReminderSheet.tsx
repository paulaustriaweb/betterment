import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { useNightRing } from '@/hooks/useNightRing';
import { colors, type } from '@/lib/colors';
import { parseRingTime, RING_TIMES } from '@/lib/nightRing';
import { cancelNightlyReminder, remindersSupported, scheduleNightlyReminder } from '@/lib/notifications';
import { playTone, tonesSupported, type Tone } from '@/lib/ringtone';
import { CalendarIcon } from './icons';
import { Row, Segmented, Sheet, Toggle, type SegmentOption } from './ui';

const TONES: SegmentOption[] = [
  { key: 'chime', label: 'Chime' },
  { key: 'marimba', label: 'Marimba' },
  { key: 'alarm', label: 'Alarm' },
];

/** When to ask about the day, and what it sounds like. */
export function ReminderSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { on, setOn, time, setTime, tone, setTone } = useNightRing();
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const label = RING_TIMES.find((t) => t.key === time)?.label ?? '12 AM';

  async function save(write: () => Promise<void>) {
    try {
      await write();
      setError(null);
    } catch (e) {
      console.error('reminder save failed', e);
      setError("Couldn't save that — try again.");
    }
  }

  /** Native only: the notification has to match what was just saved. */
  async function reschedule(nextOn: boolean, nextTime: string) {
    if (!remindersSupported) return;
    if (!nextOn) {
      await cancelNightlyReminder();
      setDenied(false);
      return;
    }
    const { hour, minute } = parseRingTime(nextTime);
    const scheduled = await scheduleNightlyReminder(hour, minute);
    setDenied(!scheduled);
    if (!scheduled) await setOn('0');
  }

  return (
    <Sheet visible={visible} title="Nightly question" subtitle="Rings and asks what you did that day" onClose={onClose}>
      <View style={styles.toggleRow}>
        <Text style={styles.label}>Ask me every night</Text>
        <Toggle
          label="Ask me every night"
          value={on}
          onChange={(next) =>
            save(async () => {
              await setOn(next ? '1' : '0');
              await reschedule(next, time);
            })
          }
        />
      </View>

      <View style={styles.choice}>
        <Text style={styles.label}>Time</Text>
        <Segmented
          options={RING_TIMES}
          value={time}
          onChange={(next) =>
            save(async () => {
              await setTime(next);
              if (on) await reschedule(true, next);
            })
          }
        />
      </View>

      {tonesSupported ? (
        <View style={styles.choice}>
          <Text style={styles.label}>Ringtone</Text>
          <Segmented
            options={TONES}
            value={tone}
            onChange={(next) => {
              // Heard as it's picked — and inside the tap, or the browser keeps it quiet.
              playTone(next as Tone);
              save(() => setTone(next));
            }}
          />
        </View>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {denied ? (
        <Text style={styles.error}>iOS denied notification permission. Turn it on in Settings › Notifications.</Text>
      ) : null}

      {remindersSupported ? null : (
        <View style={styles.closed}>
          <Text style={styles.heading}>When the app is closed</Text>
          <Text style={styles.note}>
            An iPhone doesn&apos;t let a home-screen app ring while it&apos;s closed. If Betterment isn&apos;t open at{' '}
            {label}, it asks when you next open it that night. To hear something either way, add an alert to your calendar:
          </Text>
          <Row
            first
            icon={<CalendarIcon color={colors.inkSoft} size={20} />}
            title={`Add a ${label} calendar alert`}
            hint="Repeats every day. Delete the event to stop it."
            onPress={() => {
              const file = `${time.replace(':', '').padStart(4, '0')}.ics`;
              Linking.openURL(`/alarms/${file}`).catch((e: unknown) => {
                console.error('calendar alert failed', e);
                setError("Couldn't open the calendar file — try again.");
              });
            }}
          />
          <Text style={styles.note}>
            For one that keeps ringing until you stop it, set a repeating {label} alarm in the Clock app.
          </Text>
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48 },
  label: { ...type.body, color: colors.ink },
  choice: { gap: 8, paddingVertical: 12, borderTopWidth: 1, borderTopColor: colors.line },
  closed: { marginTop: 14 },
  heading: { ...type.heading, color: colors.ink, marginBottom: 6 },
  note: { ...type.sub, color: colors.inkSoft, lineHeight: 20 },
  error: { ...type.sub, color: colors.danger, lineHeight: 20, marginTop: 8 },
});
