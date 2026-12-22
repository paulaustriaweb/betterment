import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/lib/colors';
import type { Category, TimeBlock } from '@/lib/types';

const DAY = 24 * 60;
const HOURS = ['12 AM', '6 AM', '12 PM', '6 PM', '12 AM'];

/**
 * Midnight to midnight as one bar. Gray is time that went by without being logged —
 * the whole idea of the app — and the pale part hasn't happened yet.
 */
export function DayRibbon({
  day,
  now,
  blocks,
  categories,
}: {
  day: Date;
  now: Date;
  blocks: TimeBlock[];
  categories: Category[];
}) {
  const minute = (d: Date) => Math.min(DAY, Math.max(0, differenceInMinutes(d, day)));
  const pct = (m: number) => `${(m / DAY) * 100}%` as const;
  const elapsed = minute(now);
  return (
    <View importantForAccessibility="no-hide-descendants" aria-hidden>
      <View style={styles.track}>
        <View style={[styles.piece, { left: 0, width: pct(elapsed), backgroundColor: colors.gap }]} />
        {blocks.map((b) => {
          const start = minute(new Date(b.startTime));
          const width = minute(new Date(b.endTime)) - start;
          if (width <= 0) return null;
          const color = categories.find((c) => c.id === b.categoryId)?.color ?? colors.inkFaint;
          return <View key={b.id} style={[styles.piece, styles.block, { left: pct(start), width: pct(width), backgroundColor: color }]} />;
        })}
      </View>
      <View style={styles.hours}>
        {HOURS.map((h, i) => (
          <Text key={i} style={styles.hour}>
            {h}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 40, borderRadius: radius.control, backgroundColor: colors.ground, overflow: 'hidden' },
  piece: { position: 'absolute', top: 0, bottom: 0 },
  // A hairline of card between neighbours, so two entries never read as one.
  block: { borderRightWidth: 2, borderRightColor: colors.surface },
  hours: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  hour: { ...type.caption, fontWeight: '400', color: colors.inkSoft },
});
