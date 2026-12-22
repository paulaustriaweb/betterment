import { format } from 'date-fns/format';
import { useState } from 'react';
import { LayoutAnimation, StyleSheet, Text, View } from 'react-native';

import { AddGoalSheet } from '@/components/AddGoalSheet';
import { GoalRow } from '@/components/GoalRow';
import { useToast } from '@/components/Toast';
import { Card, PrimaryButton, Screen, SectionTitle } from '@/components/ui';
import { useGoals } from '@/hooks/useGoals';
import { useNow } from '@/hooks/useNow';
import { useSetting } from '@/hooks/useSettings';
import { colors, type } from '@/lib/colors';
import { countdownLabel, daysUntil, sortByDeadline, urgencyOf } from '@/lib/goals';
import * as haptics from '@/lib/haptics';
import type { Goal } from '@/lib/types';

/** Things with a date on them, nearest first. Finished ones stay in view below. */
export default function GoalsScreen() {
  const now = useNow();
  const toast = useToast();
  const { goals, loaded, add, update, setComplete, remove } = useGoals();
  const [weekStart] = useSetting('week_starts_on', '0');
  const [editing, setEditing] = useState<Goal | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  // Hold the list back until the first read lands, rather than flash "No goals".
  if (!loaded) return <View style={styles.blank} />;

  const active = sortByDeadline(goals.filter((g) => !g.isComplete));
  const done = goals.filter((g) => g.isComplete);

  function open(goal: Goal | null) {
    setEditing(goal);
    setSheetOpen(true);
  }

  async function toggle(goal: Goal) {
    const complete = !goal.isComplete;
    try {
      if (complete) haptics.success();
      else haptics.tick();
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      await setComplete(goal.id, complete);
      toast(complete ? 'Marked done.' : 'Back on the list.', {
        action: { label: 'Undo', onPress: () => setComplete(goal.id, !complete) },
      });
    } catch (error) {
      console.error('goal toggle failed', error);
      toast("Couldn't update that — try again.", { tone: 'danger' });
    }
  }

  async function deleteGoal(goal: Goal) {
    try {
      await remove(goal.id);
      setSheetOpen(false);
      toast(`Deleted "${goal.title}".`, {
        icon: 'removed',
        action: {
          label: 'Undo',
          onPress: async () => {
            const id = await add(goal.title, goal.deadline, goal.createdAt);
            if (goal.isComplete && id) await setComplete(id, true);
          },
        },
      });
    } catch (error) {
      console.error('goal delete failed', error);
      toast("Couldn't delete that — try again.", { tone: 'danger' });
    }
  }

  return (
    <View style={styles.blank}>
      <Screen title="Goals" action={<PrimaryButton label="Add a goal" onPress={() => open(null)} />}>
        <Card style={active.length ? styles.rows : undefined}>
          {active.length === 0 ? (
            <Text style={styles.empty}>
              {done.length ? 'Everything is done.' : 'No goals yet.'} Add one thing you want finished and the date you
              want it by.
            </Text>
          ) : (
            active.map((g, i) => {
              const days = daysUntil(g.deadline, now);
              return (
                <GoalRow
                  key={g.id}
                  goal={g}
                  first={i === 0}
                  detail={format(new Date(g.deadline), 'EEE, MMM d')}
                  countdown={countdownLabel(days)}
                  urgency={urgencyOf(days)}
                  onToggle={() => toggle(g)}
                  onEdit={() => open(g)}
                  onDelete={() => deleteGoal(g)}
                />
              );
            })
          )}
        </Card>

        {done.length > 0 ? (
          <>
            <SectionTitle>Done</SectionTitle>
            <Card style={styles.rows}>
              {done.map((g, i) => (
                <GoalRow
                  key={g.id}
                  goal={g}
                  first={i === 0}
                  onToggle={() => toggle(g)}
                  onEdit={() => open(g)}
                  onDelete={() => deleteGoal(g)}
                />
              ))}
            </Card>
          </>
        ) : null}
      </Screen>

      <AddGoalSheet
        visible={sheetOpen}
        editing={editing}
        weekStartsOn={weekStart === '1' ? 1 : 0}
        onClose={() => setSheetOpen(false)}
        onDelete={deleteGoal}
        onSave={async (title, deadline, id) => {
          if (id) await update(id, title, deadline);
          else await add(title, deadline);
          toast(id ? 'Goal updated.' : 'Goal added.');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { flex: 1, backgroundColor: colors.ground },
  rows: { paddingVertical: 4, overflow: 'hidden' },
  empty: { ...type.sub, color: colors.inkSoft, lineHeight: 21 },
});
