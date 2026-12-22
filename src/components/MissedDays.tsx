import { format } from 'date-fns/format';
import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing, type } from '@/lib/colors';
import { CalendarIcon } from './icons';
import { Card, TextButton } from './ui';

function list(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** Days that went by with nothing logged, offered once: fill them in, or let them go. */
export function MissedDays({ days, onFill, onSkip }: { days: Date[]; onFill: (day: Date) => void; onSkip: () => void }) {
  if (days.length === 0) return null;
  const inOrder = [...days].reverse().map((d) => format(d, 'EEEE'));
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <CalendarIcon color={colors.roseDeep} size={22} />
        <View style={styles.text}>
          <Text style={styles.title}>{days.length === 1 ? `You missed ${inOrder[0]}` : `You missed ${days.length} days`}</Text>
          <Text style={styles.sub}>
            {days.length === 1 ? 'Nothing was logged. It can still be filled in.' : `Nothing was logged on ${list(inOrder)}.`}
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <TextButton label="Skip" onPress={onSkip} />
        <TextButton label={`Fill in ${format(days[0], 'EEEE')}`} onPress={() => onFill(days[0])} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.cardGap, paddingBottom: 4 },
  row: { flexDirection: 'row', gap: 12 },
  text: { flex: 1 },
  title: { ...type.body, fontWeight: '600', color: colors.ink },
  sub: { ...type.sub, color: colors.inkSoft, lineHeight: 20, marginTop: 2 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
});
