import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/lib/colors';
import type { Category } from '@/lib/types';
import { ActivityIcon } from './ActivityIcon';

/** Every activity at once, so picking one is a single tap with nothing to scroll. */
export function ActivityGrid({
  categories,
  selected = null,
  onPick,
}: {
  categories: Category[];
  selected?: number | null;
  onPick: (category: Category) => void;
}) {
  // A hidden activity still shows on an old entry that uses it.
  const shown = categories.filter((c) => c.isActive || c.id === selected);
  return (
    <View style={styles.grid}>
      {shown.map((c) => {
        const on = c.id === selected;
        return (
          <Pressable
            key={c.id}
            style={({ pressed }) => [styles.cell, on && styles.cellOn, pressed && styles.pressed]}
            onPress={() => onPick(c)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={c.name}
          >
            <ActivityIcon name={c.name} color={c.color} size={42} />
            <Text style={[styles.label, on && styles.labelOn]} numberOfLines={2}>
              {c.name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  cell: {
    width: '25%',
    minHeight: 88,
    alignItems: 'center',
    gap: 6,
    paddingTop: 8,
    paddingBottom: 6,
    paddingHorizontal: 2,
    borderRadius: radius.control,
  },
  cellOn: { backgroundColor: colors.roseTint },
  pressed: { opacity: 0.6 },
  label: { ...type.caption, color: colors.inkSoft, textAlign: 'center', lineHeight: 16 },
  labelOn: { color: colors.roseDeep, fontWeight: '700' },
});
