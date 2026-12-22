import { format } from 'date-fns/format';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, type } from '@/lib/colors';
import { parseClock, type Clock } from '@/lib/timeInput';

interface Props {
  label: string;
  value: Date;
  /** Under the time: "Yesterday", "next day". */
  hint?: string;
  onCommit: (clock: Clock) => void;
  /** Flip between AM and PM — for when the guess picked the wrong half of the day. */
  onFlip: () => void;
}

/**
 * A time you type instead of drag: tap, type "730" on the number pad, done. Four
 * digits commit on their own; fewer commit when the keyboard closes. What it
 * means (which day, AM or PM) is decided by the screen, which knows the context.
 */
export function TimeField({ label, value, hint, onCommit, onFlip }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  // Four digits commit while typing, which closes the input — and closing it can
  // fire a blur carrying the draft from a keystroke earlier. Only the first counts.
  const committed = useRef(false);
  const editing = draft !== null;

  function commit(text: string) {
    if (committed.current) return;
    committed.current = true;
    setDraft(null);
    if (!text.trim()) return;
    const clock = parseClock(text);
    if (!clock) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onCommit(clock);
  }

  return (
    <View style={styles.box}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.timeRow}>
        {editing ? (
          <TextInput
            style={[styles.time, styles.input]}
            value={draft}
            onChangeText={(text) => {
              const digits = text.replace(/[^0-9:apmAPM ]/g, '');
              setDraft(digits);
              if (/^\d{4}$/.test(digits)) commit(digits);
            }}
            onBlur={() => commit(draft ?? '')}
            onSubmitEditing={() => commit(draft ?? '')}
            autoFocus
            keyboardType="number-pad"
            inputMode="numeric"
            returnKeyType="done"
            maxLength={7}
            placeholder="730"
            placeholderTextColor={colors.inkFaint}
            selectionColor={colors.rose}
            accessibilityLabel={`${label} time. Type it, like 7 30.`}
          />
        ) : (
          <Pressable
            onPress={() => {
              committed.current = false;
              setInvalid(false);
              setDraft('');
            }}
            accessibilityRole="button"
            accessibilityLabel={`${label} ${format(value, 'h:mm a')}${hint ? `, ${hint}` : ''}. Tap to type a time.`}
            hitSlop={6}
          >
            <Text style={styles.time} numberOfLines={1}>
              {format(value, 'h:mm')}
            </Text>
          </Pressable>
        )}
        <Pressable
          style={styles.meridiem}
          onPress={onFlip}
          accessibilityRole="button"
          accessibilityLabel={`Switch ${label} to ${format(value, 'a') === 'AM' ? 'PM' : 'AM'}`}
          hitSlop={6}
        >
          <Text style={styles.meridiemText}>{format(value, 'a')}</Text>
        </Pressable>
      </View>
      <Text style={[styles.hint, invalid && styles.hintError]} numberOfLines={1}>
        {invalid ? 'Type it like 730 or 1930' : editing ? 'Type the time' : hint || 'Tap to type'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flex: 1, backgroundColor: colors.well, borderRadius: radius.control, paddingHorizontal: 14, paddingVertical: 10 },
  label: { ...type.caption, color: colors.inkSoft },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  time: { ...type.display, fontSize: 26, lineHeight: 36, color: colors.ink },
  // Web inputs have a default minimum width that would push AM/PM out of the box.
  input: { flex: 1, minWidth: 0, padding: 0, height: 36 },
  meridiem: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 6 },
  meridiemText: { ...type.sub, fontWeight: '600', color: colors.roseDeep },
  hint: { ...type.caption, fontWeight: '400', color: colors.inkSoft },
  hintError: { color: colors.danger, fontWeight: '600' },
});
