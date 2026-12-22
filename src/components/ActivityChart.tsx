import { format } from 'date-fns/format';
import { useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import type { Column } from '@/lib/chartData';
import { colors, radius, type } from '@/lib/colors';
import * as haptics from '@/lib/haptics';
import { formatDuration } from '@/lib/time';
import type { Category } from '@/lib/types';

const HEIGHT = 150;

/**
 * A bar per day, each a full 24 hours: the gray part is what went unlogged. Touch and
 * drag across to read any day. The screen writes out what the touched bar says.
 */
export function ActivityChart({
  columns,
  categories,
  average,
  selected,
  onSelect,
}: {
  columns: Column[];
  categories: Category[];
  /** Minutes a day, drawn as a dashed line. */
  average: number;
  selected: number | null;
  onSelect: (index: number | null) => void;
}) {
  const [width, setWidth] = useState(0);
  const n = columns.length;
  const month = n > 7;

  function pick(e: GestureResponderEvent) {
    const i = Math.floor((e.nativeEvent.locationX / Math.max(1, width)) * n);
    const next = Math.max(0, Math.min(n - 1, i));
    if (next === selected || columns[next].future) return;
    haptics.tick();
    onSelect(next);
  }

  return (
    <View>
      <View
        style={{ height: HEIGHT }}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}
        accessibilityLabel={`Logged each day. ${columns
          .filter((c) => !c.future)
          .map((c) => `${format(c.start, month ? 'MMM d' : 'EEEE')} ${formatDuration(c.total)}`)
          .join(', ')}`}
      >
        <View style={[styles.bars, { gap: month ? 3 : 14 }]} pointerEvents="none">
          {columns.map((c, i) => (
            <View
              key={c.start.getTime()}
              style={[styles.track, c.future && styles.future, selected !== null && selected !== i && styles.dim]}
            >
              <View style={[styles.fill, { height: (HEIGHT * c.total) / c.capacity }]}>
                {c.segments.map((s) => (
                  <View
                    key={s.categoryId}
                    style={[
                      styles.segment,
                      {
                        flex: s.minutes,
                        backgroundColor: categories.find((x) => x.id === s.categoryId)?.color ?? colors.inkFaint,
                      },
                    ]}
                  />
                ))}
              </View>
            </View>
          ))}
        </View>
        {average > 0 ? (
          <View style={[styles.average, { bottom: (HEIGHT * average) / (24 * 60) }]} pointerEvents="none" />
        ) : null}
      </View>
      <View style={[styles.axis, { gap: month ? 3 : 14 }]} pointerEvents="none">
        {columns.map((c, i) => (
          <View key={c.start.getTime()} style={styles.tick}>
            {!month || i % 7 === 0 ? (
              <Text style={[styles.tickLabel, selected === i && styles.tickOn]}>
                {format(c.start, month ? 'd' : 'EEE')}
              </Text>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flex: 1, flexDirection: 'row' },
  track: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.gap, borderRadius: radius.bar, overflow: 'hidden' },
  future: { backgroundColor: colors.ground },
  dim: { opacity: 0.35 },
  // Stacked bottom-up: the first activity sits on the floor of the bar.
  fill: { flexDirection: 'column-reverse' },
  segment: { borderTopWidth: 1, borderTopColor: colors.surface },
  average: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: colors.ink },
  axis: { flexDirection: 'row', height: 18, marginTop: 6 },
  tick: { flex: 1, alignItems: 'center' },
  tickLabel: { ...type.caption, fontWeight: '400', color: colors.inkSoft, width: 36, textAlign: 'center' },
  tickOn: { color: colors.ink, fontWeight: '700' },
});
