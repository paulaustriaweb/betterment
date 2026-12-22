import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { format } from 'date-fns/format';
import { isSameDay } from 'date-fns/isSameDay';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, type } from '@/lib/colors';
import type { DayRow } from '@/lib/day';
import { formatDuration, formatSpan } from '@/lib/time';
import type { Category, TimeBlock } from '@/lib/types';
import { ActivityIcon } from './ActivityIcon';
import { PlusIcon } from './icons';
import { SwipeRow } from './SwipeRow';

/** The day in order. Unlogged stretches sit where they happened and fill in with a tap. */
export function DayList({
  day,
  rows,
  categories,
  onEdit,
  onDelete,
  onFill,
}: {
  day: Date;
  rows: DayRow[];
  categories: Category[];
  onEdit: (block: TimeBlock) => void;
  onDelete: (block: TimeBlock) => void;
  onFill: (at: Date, end: Date) => void;
}) {
  return (
    <View style={styles.list}>
      {rows.map((row, i) => {
        const line = i > 0 && styles.line;
        if (row.kind === 'gap') {
          const length = formatDuration(differenceInMinutes(row.end, row.at));
          const span = formatSpan(row.at, row.end);
          return (
            <Pressable
              key={`gap-${row.at.getTime()}`}
              style={({ pressed }) => [styles.row, line, pressed && styles.pressed]}
              onPress={() => onFill(row.at, row.end)}
              accessibilityRole="button"
              accessibilityLabel={`${length} not logged, ${span}. Fill in.`}
            >
              <View style={styles.gapTile}>
                <PlusIcon color={colors.inkSoft} size={17} />
              </View>
              <View style={styles.text}>
                <Text style={styles.gapName}>{length} not logged</Text>
                <Text style={styles.sub}>{span}</Text>
              </View>
              <Text style={styles.fill}>Fill in</Text>
            </Pressable>
          );
        }
        const { block } = row;
        const end = new Date(block.endTime);
        const category = categories.find((c) => c.id === block.categoryId);
        const name = category?.name ?? 'Unknown';
        const length = formatDuration(differenceInMinutes(end, row.at));
        const from = isSameDay(row.at, day) ? '' : `${format(row.at, 'EEE')} `;
        return (
          <SwipeRow key={block.id} onDelete={() => onDelete(block)}>
            <Pressable
              style={({ pressed }) => [styles.row, line, pressed && styles.pressed]}
              onPress={() => onEdit(block)}
              accessibilityRole="button"
              accessibilityLabel={`${name}, ${length}, ${from}${formatSpan(row.at, end)}. Edit.`}
            >
              <ActivityIcon name={name} color={category?.color ?? colors.inkFaint} />
              <View style={styles.text}>
                <Text style={styles.name} numberOfLines={1}>
                  {name}
                </Text>
                <Text style={styles.sub}>
                  {from}
                  {formatSpan(row.at, end)}
                </Text>
                {block.note ? (
                  <Text style={styles.sub} numberOfLines={2}>
                    {block.note}
                  </Text>
                ) : null}
              </View>
              <Text style={styles.length}>{length}</Text>
            </Pressable>
          </SwipeRow>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    paddingHorizontal: spacing.cardPadding,
    marginTop: spacing.cardGap,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 66, paddingVertical: 11 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  pressed: { opacity: 0.6 },
  text: { flex: 1 },
  name: { ...type.body, fontWeight: '600', color: colors.ink },
  sub: { ...type.sub, color: colors.inkSoft, marginTop: 1, fontVariant: ['tabular-nums'] },
  length: { ...type.body, color: colors.ink, fontVariant: ['tabular-nums'] },
  gapTile: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.inkFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gapName: { ...type.body, color: colors.inkSoft },
  fill: { ...type.sub, fontWeight: '600', color: colors.roseDeep },
});
