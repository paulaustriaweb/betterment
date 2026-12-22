import { format } from 'date-fns/format';
import { isToday } from 'date-fns/isToday';
import { isYesterday } from 'date-fns/isYesterday';
import { startOfDay } from 'date-fns/startOfDay';
import * as haptics from '@/lib/haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { EXPENSE_CATEGORIES, INCOME_SOURCES } from '@/constants/money';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import type { TransactionInput } from '@/db/transactions';
import { colors, radius, type as text } from '@/lib/colors';
import { formatCurrency } from '@/lib/currency';
import { fitFontSize } from '@/lib/fit';
import { onDay, transactionLabel } from '@/lib/money';
import type { Transaction } from '@/lib/types';
import { ActivityIcon } from './ActivityIcon';
import { AmountPad } from './AmountPad';
import { Banner } from './Banner';
import { CalendarIcon } from './icons';
import { MonthCalendar } from './MonthCalendar';
import { PrimaryButton, Segmented, Sheet, TextButton } from './ui';

const TYPES = [
  { key: 'expense', label: 'Money out' },
  { key: 'income', label: 'Money in' },
];

interface Props {
  visible: boolean;
  currency: string;
  /** Set to edit an existing row; null adds a new one. */
  editing: Transaction | null;
  weekStartsOn: 0 | 1;
  onClose: () => void;
  onDelete: (t: Transaction) => void;
  /** Rejects on a failed write; the sheet stays open and says so. */
  onSubmit: (input: TransactionInput, id?: number) => Promise<void>;
}

function dayLabel(day: Date): string {
  if (isToday(day)) return 'Today';
  if (isYesterday(day)) return 'Yesterday';
  return format(day, 'EEE, MMM d');
}

export function AddTransactionSheet({ visible, currency, editing, weekStartsOn, onClose, onDelete, onSubmit }: Props) {
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amount, setAmount] = useState('0');
  const [label, setLabel] = useState<string | null>(null);
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const [note, setNote] = useState('');
  // Date and note take the keypad's place while open, so the sheet never grows
  // past the screen.
  const [panel, setPanel] = useState<'pad' | 'date' | 'note'>('pad');
  const [failed, setFailed] = useState(false);
  const submit = useSubmitGuard();

  // The sheet stays mounted, so load during render rather than syncing in an effect.
  // Keyed on `visible` as well as the row: opening the same row twice, or opening a
  // blank one after abandoning a half-typed amount, has to start clean — otherwise
  // a stale figure is sitting there waiting to be saved as if it were fresh.
  const signature = `${visible}|${editing?.id ?? ''}`;
  const [loaded, setLoaded] = useState(signature);
  if (signature !== loaded) {
    setLoaded(signature);
    if (visible) {
      setType(editing?.type ?? 'expense');
      setAmount(editing ? String(editing.amount) : '0');
      setLabel(editing ? transactionLabel(editing) : null);
      setDay(startOfDay(editing ? new Date(editing.date) : new Date()));
      setNote(editing?.note ?? '');
      setPanel('pad');
      setFailed(false);
    }
  }

  const options = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_SOURCES;
  const parsed = Number(amount) || 0;
  const canSave = parsed > 0 && label !== null;

  function switchType(next: 'expense' | 'income') {
    haptics.tick();
    setType(next);
    setLabel(null);
  }

  function save() {
    if (!canSave) return;
    const input: TransactionInput = {
      type,
      amount: parsed,
      category: type === 'expense' ? label : null,
      source: type === 'income' ? label : null,
      note: note.trim() || null,
      date: onDay(day, editing ? new Date(editing.date) : new Date()).toISOString(),
    };
    const id = editing?.id;
    submit(async () => {
      try {
        await onSubmit(input, id);
        setFailed(false);
        onClose();
      } catch (error) {
        // Without this the sheet just sat there doing nothing on a failed write.
        console.error('transaction save failed', error);
        setFailed(true);
      }
    });
  }

  return (
    <Sheet
      visible={visible}
      title={editing ? 'Edit transaction' : 'Add a transaction'}
      onClose={onClose}
      footer={
        <>
          <PrimaryButton
            label={parsed === 0 ? 'Enter an amount' : label === null ? 'Pick a category' : 'Save'}
            onPress={save}
            disabled={!canSave}
          />
          {editing ? <TextButton label="Delete transaction" danger onPress={() => onDelete(editing)} /> : null}
        </>
      }
    >
      <Segmented options={TYPES} value={type} onChange={(t) => switchType(t as Transaction['type'])} />

      <Text
        style={[
          styles.amount,
          {
            color: parsed > 0 ? colors.ink : colors.inkSoft,
            fontSize: fitFontSize(formatCurrency(parsed, currency), 40, 9),
          },
        ]}
        numberOfLines={1}
      >
        {type === 'income' && parsed > 0 ? '+' : ''}
        {formatCurrency(parsed, currency)}
      </Text>

      <View style={styles.chips}>
        {options.map((o) => {
          const active = o.label === label;
          return (
            <Pressable
              key={o.label}
              style={({ pressed }) => [styles.chip, active && styles.chipOn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={o.label}
              onPress={() => {
                haptics.tick();
                setLabel(o.label);
              }}
            >
              <ActivityIcon name={o.label} color={o.color} size={26} />
              <Text style={[styles.chipLabel, active && styles.chipLabelOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {failed ? (
        <View style={styles.banner}>
          <Banner message="Couldn't save that — check it's still right, then try again." />
        </View>
      ) : null}

      <View style={styles.metaRow}>
        <Pressable
          style={[styles.metaPill, panel === 'date' && styles.metaPillOpen]}
          onPress={() => setPanel(panel === 'date' ? 'pad' : 'date')}
          accessibilityRole="button"
          accessibilityState={{ expanded: panel === 'date' }}
          accessibilityLabel={`Date: ${format(day, 'EEEE, MMMM d')}. Tap to change.`}
        >
          <CalendarIcon color={colors.inkSoft} size={16} />
          <Text style={styles.metaLabel} numberOfLines={1}>
            {dayLabel(day)}
          </Text>
        </Pressable>
        <Pressable
          style={[styles.metaPill, styles.metaPillWide, panel === 'note' && styles.metaPillOpen]}
          onPress={() => setPanel(panel === 'note' ? 'pad' : 'note')}
          accessibilityRole="button"
          accessibilityState={{ expanded: panel === 'note' }}
          accessibilityLabel={note.trim() ? `Note: ${note.trim()}. Tap to edit.` : 'Add a note'}
        >
          <Text style={[styles.metaLabel, !note.trim() && styles.metaPlaceholder]} numberOfLines={1}>
            {note.trim() || 'Add a note'}
          </Text>
        </Pressable>
      </View>

      {panel === 'date' ? (
        <MonthCalendar
          value={day}
          maxDate={new Date()}
          weekStartsOn={weekStartsOn}
          onChange={(picked) => {
            setDay(picked);
            setPanel('pad');
          }}
        />
      ) : panel === 'note' ? (
        <TextInput
          style={styles.noteInput}
          placeholder="What was it for?"
          placeholderTextColor={colors.inkSoft}
          value={note}
          onChangeText={setNote}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={() => setPanel('pad')}
        />
      ) : (
        <AmountPad value={amount} onChange={setAmount} />
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  amount: { ...text.display, textAlign: 'center', marginTop: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingLeft: 9,
    paddingRight: 13,
    borderRadius: radius.control,
    backgroundColor: colors.well,
  },
  chipOn: { backgroundColor: colors.roseTint },
  chipLabel: { ...text.sub, fontWeight: '500', color: colors.ink },
  chipLabelOn: { fontWeight: '700', color: colors.roseDeep },
  pressed: { opacity: 0.6 },
  banner: { marginTop: 12 },
  metaRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    minHeight: 44,
    paddingHorizontal: 13,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
  },
  metaPillWide: { flex: 1 },
  metaPillOpen: { borderColor: colors.rose },
  metaLabel: { ...text.sub, fontWeight: '500', color: colors.ink, flexShrink: 1 },
  metaPlaceholder: { color: colors.inkSoft, fontWeight: '400' },
  noteInput: {
    ...text.body,
    fontWeight: '400',
    color: colors.ink,
    backgroundColor: colors.well,
    borderRadius: radius.control,
    minHeight: 48,
    paddingHorizontal: 14,
    marginTop: 10,
  },
});
