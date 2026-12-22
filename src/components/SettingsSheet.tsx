import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { useSetting } from '@/hooks/useSettings';
import { colors, radius, type } from '@/lib/colors';
import { formatCurrency, isValidCurrency } from '@/lib/currency';
import { setHapticsEnabled } from '@/lib/haptics';
import { remindersSupported } from '@/lib/notifications';
import { formatDuration } from '@/lib/time';
import { Banner } from './Banner';
import { DataRows } from './DataRows';
import { useToast } from './Toast';
import { BellIcon, TagIcon } from './icons';
import { Row, Segmented, Sheet, Toggle, type SegmentOption } from './ui';

const WEEK_STARTS = [
  { key: '0', label: 'Sunday' },
  { key: '1', label: 'Monday' },
];
const DEFAULT_DURATIONS = [15, 30, 60, 90, 120].map((m) => ({ key: String(m), label: formatDuration(m) }));
const NIGHT_ENDS = [
  { key: '0', label: '12 AM' },
  { key: '3', label: '3 AM' },
  { key: '4', label: '4 AM' },
  { key: '5', label: '5 AM' },
  { key: '6', label: '6 AM' },
];

/** A question and its few answers. */
function Choice({
  title,
  hint,
  options,
  value,
  onPick,
  first = false,
}: {
  title: string;
  hint?: string;
  options: SegmentOption[];
  value: string;
  onPick: (value: string) => void;
  first?: boolean;
}) {
  return (
    <View style={[styles.item, !first && styles.line]}>
      <Text style={styles.title}>{title}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      <View style={styles.options}>
        <Segmented options={options} value={value} onChange={(v) => v !== value && onPick(v)} />
      </View>
    </View>
  );
}

export function SettingsSheet({
  visible,
  onClose,
  onOpenReminder,
  onOpenCategories,
}: {
  visible: boolean;
  onClose: () => void;
  onOpenReminder: () => void;
  onOpenCategories: () => void;
}) {
  const [currency, setCurrency] = useSetting('currency', 'PHP');
  const [reminderTime] = useSetting('reminder_time', '23:30');
  const [reminderOn] = useSetting('reminder_enabled', '0');
  const [weekStart, setWeekStart] = useSetting('week_starts_on', '0');
  const [defaultDuration, setDefaultDuration] = useSetting('default_duration', '60');
  const [nightEnds, setNightEnds] = useSetting('night_ends', '5');
  const [haptics, setHaptics] = useSetting('haptics', '1');
  const [draft, setDraft] = useState(currency);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  const valid = isValidCurrency(draft);

  /** Every setting saves the same way: write, confirm in a toast, say so if it failed. */
  async function save(write: () => Promise<void>, message: string) {
    try {
      await write();
      setError(null);
      toast(message);
    } catch (e) {
      console.error('setting save failed', e);
      setError("Couldn't save that — try again.");
    }
  }

  function commitCurrency() {
    if (!valid) {
      setDraft(currency);
      return;
    }
    const next = draft.toUpperCase();
    if (next !== currency) save(() => setCurrency(next), `Currency is now ${next}.`);
  }

  return (
    <Sheet
      visible={visible}
      title="Settings"
      onClose={() => {
        setError(null);
        onClose();
      }}
    >
      {error ? <Banner message={error} /> : null}

      <Row
        first
        icon={<TagIcon color={colors.inkSoft} size={20} />}
        title="Activities"
        hint="Add, rename or hide them"
        onPress={onOpenCategories}
      />
      <Row
        icon={<BellIcon color={colors.inkSoft} size={20} />}
        title="Nightly reminder"
        value={remindersSupported ? (reminderOn === '1' ? reminderTime : 'Off') : 'Not on web'}
        onPress={onOpenReminder}
      />

      <Text style={styles.section}>Your day</Text>
      <Choice
        first
        title="The day ends at"
        hint="Until then, Today stays on the day you're finishing."
        options={NIGHT_ENDS}
        value={nightEnds}
        onPick={(v) => save(() => setNightEnds(v), v === '0' ? 'Days now end at midnight.' : `Days now end at ${v} AM.`)}
      />
      <Choice
        title="A new entry starts at"
        options={DEFAULT_DURATIONS}
        value={defaultDuration}
        onPick={(v) => save(() => setDefaultDuration(v), `New entries start at ${formatDuration(Number(v))}.`)}
      />
      <Choice
        title="Weeks start on"
        options={WEEK_STARTS}
        value={weekStart}
        onPick={(v) => save(() => setWeekStart(v), `Weeks now start on ${v === '1' ? 'Monday' : 'Sunday'}.`)}
      />

      <Text style={styles.section}>App</Text>
      <View style={[styles.item, styles.inline]}>
        <View style={styles.text}>
          <Text style={styles.title}>Currency</Text>
          <Text style={styles.hint}>{valid ? formatCurrency(1234, draft) : 'Three letters, like USD'}</Text>
        </View>
        <TextInput
          style={[styles.currency, !valid && styles.currencyInvalid]}
          value={draft}
          onChangeText={(v) => setDraft(v.toUpperCase())}
          onBlur={commitCurrency}
          onSubmitEditing={commitCurrency}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={3}
          returnKeyType="done"
          accessibilityLabel="Three-letter currency code"
        />
      </View>
      <View style={[styles.item, styles.inline, styles.line]}>
        <Text style={[styles.title, styles.text]}>Vibrate on taps</Text>
        <Toggle
          label="Vibrate on taps"
          value={haptics !== '0'}
          onChange={(on) => {
            setHapticsEnabled(on);
            save(() => setHaptics(on ? '1' : '0'), on ? 'Vibration on.' : 'Vibration off.');
          }}
        />
      </View>

      <Text style={styles.section}>Your data</Text>
      <Text style={styles.hint}>
        Everything lives on this device only. Clearing website data erases it, so keep a backup somewhere else.
      </Text>
      <DataRows />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  section: { ...type.heading, color: colors.ink, marginTop: 26, marginBottom: 4 },
  item: { paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: { flex: 1 },
  title: { ...type.body, color: colors.ink },
  hint: { ...type.sub, color: colors.inkSoft, lineHeight: 20, marginTop: 1 },
  options: { marginTop: 8 },
  currency: {
    ...type.body,
    fontWeight: '600',
    color: colors.ink,
    backgroundColor: colors.well,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.well,
    width: 78,
    minHeight: 44,
    textAlign: 'center',
  },
  currencyInvalid: { borderColor: colors.danger },
});
