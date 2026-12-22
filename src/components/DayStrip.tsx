import { addDays } from 'date-fns/addDays';
import { format } from 'date-fns/format';
import { isSameDay } from 'date-fns/isSameDay';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/lib/colors';
import { loggedMinutesInRange } from '@/lib/time';
import type { TimeBlock } from '@/lib/types';

/** Seven days to switch between. The bar under each is how much of it is logged. */
export function DayStrip({
  days,
  selected,
  blocks,
  now,
  onSelect,
}: {
  days: Date[];
  selected: Date;
  blocks: TimeBlock[];
  now: Date;
  onSelect: (day: Date) => void;
}) {
  return (
    <View style={styles.strip}>
      {days.map((d) => {
        const on = isSameDay(d, selected);
        const future = d > now;
        const share = loggedMinutesInRange(blocks, d, addDays(d, 1)) / 1440;
        return (
          <Pressable
            key={d.getTime()}
            style={({ pressed }) => [styles.day, on && styles.dayOn, (pressed || future) && styles.dim]}
            onPress={() => onSelect(d)}
            disabled={future}
            accessibilityRole="button"
            accessibilityState={{ selected: on, disabled: future }}
            accessibilityLabel={`${format(d, 'EEEE, MMMM d')}, ${Math.round(share * 100)}% logged`}
          >
            <Text style={[styles.weekday, on && styles.textOn]}>{format(d, 'EEE')}</Text>
            <Text style={[styles.number, on && styles.textOn]}>{format(d, 'd')}</Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${share * 100}%` }, on && styles.fillOn]} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', marginHorizontal: -6, marginBottom: 14 },
  day: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: radius.control },
  dayOn: { backgroundColor: colors.surface },
  dim: { opacity: 0.4 },
  weekday: { ...type.caption, fontWeight: '400', color: colors.inkSoft },
  number: { ...type.body, fontWeight: '600', color: colors.ink, marginTop: 1, fontVariant: ['tabular-nums'] },
  textOn: { color: colors.roseDeep, fontWeight: '700' },
  track: { width: 26, height: 4, borderRadius: 2, backgroundColor: colors.gap, marginTop: 5, overflow: 'hidden' },
  fill: { height: 4, backgroundColor: colors.inkSoft },
  fillOn: { backgroundColor: colors.rose },
});
