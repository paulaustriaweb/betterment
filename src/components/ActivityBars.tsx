import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/lib/colors';
import type { Change } from '@/lib/insights';
import { formatDuration } from '@/lib/time';
import type { Category } from '@/lib/types';
import { ActivityIcon } from './ActivityIcon';

function changeText(c: Change, than: string): string {
  if (c.before === 0) return `none ${than}`;
  if (c.delta === 0) return `same as ${than}`;
  return `${formatDuration(Math.abs(c.delta))} ${c.delta > 0 ? 'more' : 'less'} than ${than}`;
}

/** Every activity as a named bar, longest first, with how it moved since last time. */
export function ActivityBars({
  changes,
  categories,
  than,
}: {
  changes: Change[];
  categories: Category[];
  /** "last week" — null when there's nothing fair to compare against. */
  than: string | null;
}) {
  const longest = Math.max(1, ...changes.map((c) => c.now));
  return (
    <View style={styles.list}>
      {changes.map((c) => {
        const category = categories.find((x) => x.id === c.categoryId);
        const name = category?.name ?? 'Unknown';
        const color = category?.color ?? colors.inkFaint;
        return (
          <View key={c.categoryId} style={styles.row} accessible accessibilityLabel={`${name}, ${formatDuration(c.now)}${than ? `, ${changeText(c, than)}` : ''}`}>
            <ActivityIcon name={name} color={color} size={36} />
            <View style={styles.text}>
              <View style={styles.top}>
                <Text style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={styles.value}>{formatDuration(c.now)}</Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(c.now / longest) * 100}%`, backgroundColor: color }]} />
              </View>
              {than ? <Text style={styles.change}>{changeText(c, than)}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 18 },
  row: { flexDirection: 'row', gap: 12 },
  text: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  name: { ...type.body, color: colors.ink, flexShrink: 1 },
  value: { ...type.body, fontWeight: '600', color: colors.ink, fontVariant: ['tabular-nums'] },
  track: { height: 8, marginTop: 5 },
  fill: { height: 8, borderRadius: radius.bar },
  change: { ...type.sub, color: colors.inkSoft, marginTop: 4 },
});
