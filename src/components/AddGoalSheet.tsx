import { addDays } from 'date-fns/addDays';
import { addMonths } from 'date-fns/addMonths';
import { format } from 'date-fns/format';
import { isSameDay } from 'date-fns/isSameDay';
import { startOfDay } from 'date-fns/startOfDay';
import * as haptics from '@/lib/haptics';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useNow } from '@/hooks/useNow';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import { colors, radius, type } from '@/lib/colors';
import type { Goal } from '@/lib/types';
import { Banner } from './Banner';
import { MonthCalendar } from './MonthCalendar';
import { PrimaryButton, Sheet, TextButton } from './ui';

interface Props {
  visible: boolean;
  /** Set to edit an existing goal; null adds a new one. */
  editing: Goal | null;
  weekStartsOn: 0 | 1;
  onClose: () => void;
  onDelete: (goal: Goal) => void;
  /** Rejects on a failed write; the sheet stays open and says so. */
  onSave: (title: string, deadlineIso: string, id?: number) => Promise<void>;
}

export function AddGoalSheet({ visible, editing, weekStartsOn, onClose, onDelete, onSave }: Props) {
  const now = useNow();
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState(() => addMonths(startOfDay(now), 1));
  const [pickerOpen, setPickerOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const submit = useSubmitGuard();

  // The sheet never unmounts, so load during render. Keyed on open/closed as well as
  // the row, so reopening starts from what is stored rather than from whatever was
  // typed and abandoned last time.
  const signature = `${visible}|${editing?.id ?? ''}`;
  const [loaded, setLoaded] = useState(signature);
  if (signature !== loaded) {
    setLoaded(signature);
    if (visible) {
      setTitle(editing?.title ?? '');
      setDeadline(editing ? startOfDay(new Date(editing.deadline)) : addMonths(startOfDay(now), 1));
      setPickerOpen(false);
      setFailed(false);
    }
  }

  const presets = useMemo(
    () => [
      { label: 'A week', date: addDays(startOfDay(now), 7) },
      { label: 'A month', date: addMonths(startOfDay(now), 1) },
      { label: '3 months', date: addMonths(startOfDay(now), 3) },
      { label: '6 months', date: addMonths(startOfDay(now), 6) },
    ],
    [now]
  );

  const canSave = title.trim().length > 0;

  function save() {
    if (!canSave) return;
    const name = title.trim();
    const deadlineIso = deadline.toISOString();
    const id = editing?.id;
    submit(async () => {
      try {
        await onSave(name, deadlineIso, id);
        setFailed(false);
        onClose();
      } catch (error) {
        console.error('goal save failed', error);
        setFailed(true);
      }
    });
  }

  return (
    <Sheet
      visible={visible}
      title={editing ? 'Edit goal' : 'Add a goal'}
      onClose={onClose}
      footer={
        <>
          <PrimaryButton label={canSave ? 'Save goal' : 'Name it first'} onPress={save} disabled={!canSave} />
          {editing ? <TextButton label="Delete goal" danger onPress={() => onDelete(editing)} /> : null}
        </>
      }
    >
        <Text style={styles.label}>Goal</Text>
        <TextInput
          style={styles.input}
          placeholder="Finish the portfolio site"
          placeholderTextColor={colors.inkSoft}
          value={title}
          onChangeText={setTitle}
          returnKeyType="done"
          onSubmitEditing={save}
        />

        <Text style={[styles.label, styles.second]}>Done by</Text>
        <View style={styles.chips}>
          {presets.map((p) => {
            const active = isSameDay(p.date, deadline);
            return (
              <Pressable
                key={p.label}
                style={({ pressed }) => [styles.chip, active && styles.chipOn, pressed && styles.pressed]}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${p.label}, ${format(p.date, 'MMMM d')}`}
                onPress={() => {
                  haptics.tick();
                  setDeadline(p.date);
                }}
              >
                <Text style={[styles.chipLabel, active && styles.chipLabelOn]}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          style={styles.pickRow}
          onPress={() => setPickerOpen(!pickerOpen)}
          accessibilityRole="button"
          accessibilityState={{ expanded: pickerOpen }}
          accessibilityLabel={`Pick an exact date. Currently ${format(deadline, 'EEEE, MMMM d')}`}
        >
          <Text style={styles.pickValue}>{format(deadline, 'EEEE, MMMM d, yyyy')}</Text>
          <Text style={styles.pickToggle}>{pickerOpen ? 'Done' : 'Change'}</Text>
        </Pressable>

        {pickerOpen ? (
          <View style={styles.calendar}>
            <MonthCalendar
              value={deadline}
              onChange={setDeadline}
              minDate={startOfDay(now)}
              weekStartsOn={weekStartsOn}
            />
          </View>
        ) : null}

        {failed ? (
          <View style={styles.banner}>
            <Banner message="Couldn't save that — try again." />
          </View>
        ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: { ...type.sub, fontWeight: '600', color: colors.ink, marginBottom: 8 },
  second: { marginTop: 20 },
  input: {
    ...type.body,
    fontWeight: '400',
    color: colors.ink,
    backgroundColor: colors.well,
    borderRadius: radius.control,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  chips: { flexDirection: 'row', gap: 8 },
  chip: {
    flexGrow: 1,
    minHeight: 44,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.well,
  },
  chipOn: { backgroundColor: colors.roseTint },
  chipLabel: { ...type.sub, fontWeight: '500', color: colors.ink },
  chipLabelOn: { fontWeight: '700', color: colors.roseDeep },
  pressed: { opacity: 0.6 },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, marginTop: 6 },
  pickValue: { ...type.body, flex: 1, color: colors.ink },
  pickToggle: { ...type.sub, fontWeight: '600', color: colors.roseDeep },
  calendar: { marginTop: 4 },
  banner: { marginTop: 12 },
});
