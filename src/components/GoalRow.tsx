import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, type } from '@/lib/colors';
import type { Urgency } from '@/lib/goals';
import type { Goal } from '@/lib/types';
import { CheckIcon } from './icons';
import { SwipeRow } from './SwipeRow';

/** Tap the circle to finish it, the text to change it, swipe to delete. */
export function GoalRow({
  goal,
  first,
  detail,
  countdown,
  urgency = 'later',
  onToggle,
  onEdit,
  onDelete,
}: {
  goal: Goal;
  first: boolean;
  detail?: string;
  countdown?: string;
  urgency?: Urgency;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const done = goal.isComplete;
  return (
    <SwipeRow onDelete={onDelete}>
      <View style={[styles.row, !first && styles.line]}>
        <Pressable
          style={styles.check}
          onPress={onToggle}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: done }}
          accessibilityLabel={`${goal.title}, done`}
        >
          <View style={[styles.circle, done && styles.circleDone]}>
            {done ? <CheckIcon color={colors.surface} size={14} strokeWidth={3} /> : null}
          </View>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.main, pressed && styles.pressed]}
          onPress={onEdit}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${goal.title}${detail ? `, due ${detail}` : ''}`}
        >
          <View style={styles.text}>
            <Text style={[styles.title, done && styles.titleDone]}>{goal.title}</Text>
            {detail ? <Text style={styles.detail}>{detail}</Text> : null}
          </View>
          {countdown ? (
            <Text style={[styles.countdown, urgency === 'soon' && styles.soon, urgency === 'overdue' && styles.overdue]}>
              {countdown}
            </Text>
          ) : null}
        </Pressable>
      </View>
    </SwipeRow>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 62 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  check: { width: 44, height: 44, marginLeft: -9, alignItems: 'center', justifyContent: 'center' },
  circle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 2,
    borderColor: colors.inkFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleDone: { backgroundColor: colors.rose, borderColor: colors.rose },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingLeft: 4 },
  pressed: { opacity: 0.6 },
  text: { flex: 1 },
  title: { ...type.body, fontWeight: '600', color: colors.ink },
  titleDone: { fontWeight: '400', color: colors.inkSoft, textDecorationLine: 'line-through' },
  detail: { ...type.sub, color: colors.inkSoft, marginTop: 1 },
  countdown: { ...type.sub, color: colors.inkSoft, fontVariant: ['tabular-nums'] },
  soon: { fontWeight: '700', color: colors.ink },
  overdue: { fontWeight: '700', color: colors.danger },
});
