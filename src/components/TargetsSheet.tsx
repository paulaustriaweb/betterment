import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useSetting } from '@/hooks/useSettings';
import { colors, radius, type } from '@/lib/colors';
import { parseTargets, type Target } from '@/lib/targets';
import { formatDuration } from '@/lib/time';
import type { Category } from '@/lib/types';
import { ActivityGrid } from './ActivityGrid';
import { ActivityIcon } from './ActivityIcon';
import { useToast } from './Toast';
import { PrimaryButton, Sheet, Stepper, TextButton } from './ui';

const STEP = 30;

/** Sensible first guess: things to do less of get a ceiling, everything else a floor. */
function starterTarget(category: Category): Target {
  const less = /scroll|gam|watch/i.test(category.name);
  const sleep = /sleep/i.test(category.name);
  return { categoryId: category.id, kind: less ? 'atMost' : 'atLeast', minutes: sleep ? 420 : less ? 120 : 60 };
}

/** "Sleep at least 7h", "Scrolling at most 2h". Trends counts the days that managed it. */
export function TargetsSheet({
  visible,
  categories,
  onClose,
}: {
  visible: boolean;
  categories: Category[];
  onClose: () => void;
}) {
  const [stored, setStored] = useSetting('targets', '[]');
  const targets = parseTargets(stored);
  const toast = useToast();

  async function save(next: Target[]) {
    try {
      await setStored(JSON.stringify(next));
    } catch (error) {
      console.error('targets save failed', error);
      toast("Couldn't save that — try again.", { tone: 'danger' });
    }
  }

  function change(categoryId: number, patch: Partial<Target>) {
    save(targets.map((t) => (t.categoryId === categoryId ? { ...t, ...patch } : t)));
  }

  const unused = categories.filter((c) => c.isActive && !targets.some((t) => t.categoryId === c.id));

  return (
    <Sheet
      visible={visible}
      title="Daily targets"
      onClose={onClose}
      footer={<PrimaryButton label="Done" onPress={onClose} />}
    >
      {targets.map((t) => {
        const cat = categories.find((c) => c.id === t.categoryId);
        if (!cat) return null;
        return (
          <View key={t.categoryId} style={styles.target}>
            <View style={styles.top}>
              <ActivityIcon name={cat.name} color={cat.color} size={36} />
              <Text style={styles.name} numberOfLines={1}>
                {cat.name}
              </Text>
              <TextButton label="Remove" onPress={() => save(targets.filter((x) => x.categoryId !== t.categoryId))} />
            </View>
            <View style={styles.controls}>
              <Pressable
                style={({ pressed }) => [styles.kind, pressed && styles.pressed]}
                onPress={() => change(t.categoryId, { kind: t.kind === 'atLeast' ? 'atMost' : 'atLeast' })}
                accessibilityRole="button"
                accessibilityLabel={`${t.kind === 'atLeast' ? 'At least' : 'At most'}. Tap to switch.`}
              >
                <Text style={styles.kindLabel}>{t.kind === 'atLeast' ? 'At least' : 'At most'}</Text>
              </Pressable>
              <Stepper
                direction="down"
                label={`${cat.name} 30 minutes less`}
                onPress={() => change(t.categoryId, { minutes: Math.max(STEP, t.minutes - STEP) })}
              />
              <Text style={styles.value}>{formatDuration(t.minutes)}</Text>
              <Stepper
                direction="up"
                label={`${cat.name} 30 minutes more`}
                onPress={() => change(t.categoryId, { minutes: Math.min(24 * 60, t.minutes + STEP) })}
              />
            </View>
          </View>
        );
      })}

      {unused.length > 0 ? (
        <>
          <Text style={styles.addLabel}>Add a target for</Text>
          <ActivityGrid categories={unused} onPick={(c) => save([...targets, starterTarget(c)])} />
        </>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  target: { paddingBottom: 14, marginBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { ...type.body, fontWeight: '600', color: colors.ink, flex: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  kind: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radius.control,
    backgroundColor: colors.well,
  },
  kindLabel: { ...type.sub, fontWeight: '600', color: colors.ink },
  pressed: { opacity: 0.6 },
  value: { ...type.body, fontWeight: '600', color: colors.ink, width: 74, textAlign: 'center', fontVariant: ['tabular-nums'] },
  addLabel: { ...type.sub, fontWeight: '600', color: colors.ink, marginBottom: 6 },
});
