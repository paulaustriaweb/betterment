import { format } from 'date-fns/format';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { TimeBlockInput } from '@/db/timeBlocks';
import { useSubmitGuard } from '@/hooks/useSubmitGuard';
import { colors, type } from '@/lib/colors';
import type { Draft } from '@/lib/copyDay';
import { formatSpan } from '@/lib/time';
import type { Category } from '@/lib/types';
import { ActivityIcon } from './ActivityIcon';
import { Banner } from './Banner';
import { CheckIcon } from './icons';
import { useToast } from './Toast';
import { PrimaryButton, Sheet } from './ui';

interface Props {
  visible: boolean;
  sourceDay: Date;
  targetDay: Date;
  drafts: Draft[];
  categories: Category[];
  add: (input: TimeBlockInput) => Promise<number>;
  remove: (id: number) => Promise<void>;
  onClose: () => void;
}

/** Yesterday's entries onto today, previewed first — untick whatever didn't repeat. */
export function CopyDaySheet({ visible, sourceDay, targetDay, drafts, categories, add, remove, onClose }: Props) {
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const [failed, setFailed] = useState(false);
  const submit = useSubmitGuard();
  const toast = useToast();

  const signature = `${visible}|${targetDay.getTime()}`;
  const [loaded, setLoaded] = useState(signature);
  if (signature !== loaded) {
    setLoaded(signature);
    if (visible) {
      setSkipped(new Set());
      setFailed(false);
    }
  }

  const chosen = drafts.filter((_, i) => !skipped.has(i));

  function toggle(i: number) {
    setSkipped((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  function copy() {
    const picked = chosen;
    if (picked.length === 0) return;
    submit(async () => {
      const ids: number[] = [];
      try {
        for (const d of picked) ids.push(await add(d));
        onClose();
        toast(`Added ${picked.length} ${picked.length === 1 ? 'entry' : 'entries'}.`, {
          action: {
            label: 'Undo',
            onPress: async () => {
              for (const id of ids) await remove(id);
            },
          },
        });
      } catch (error) {
        console.error('copy day failed', error);
        setFailed(true);
      }
    });
  }

  return (
    <Sheet
      visible={visible}
      title={`Copy ${format(sourceDay, 'EEEE')}`}
      subtitle={`Onto ${format(targetDay, 'EEEE, MMMM d')}. Untick what didn't repeat.`}
      onClose={onClose}
      footer={
        <PrimaryButton
          label={
            // Saving fills the day, which empties the offer while the sheet slides away.
            drafts.length === 0
              ? 'Added'
              : chosen.length === 0
                ? 'Nothing picked'
                : `Add ${chosen.length} ${chosen.length === 1 ? 'entry' : 'entries'}`
          }
          onPress={copy}
          disabled={chosen.length === 0}
        />
      }
    >
      {drafts.map((d, i) => {
        const on = !skipped.has(i);
        const cat = categories.find((c) => c.id === d.categoryId);
        return (
          <Pressable
            key={`${d.startTime}-${d.categoryId}`}
            style={[styles.row, i > 0 && styles.line]}
            onPress={() => toggle(i)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on }}
            accessibilityLabel={`${cat?.name ?? 'Entry'}, ${formatSpan(new Date(d.startTime), new Date(d.endTime))}`}
          >
            <View style={[styles.box, on && styles.boxOn]}>
              {on ? <CheckIcon color={colors.surface} size={14} strokeWidth={3} /> : null}
            </View>
            <ActivityIcon name={cat?.name ?? ''} color={cat?.color ?? colors.inkFaint} size={36} />
            <View style={[styles.text, !on && styles.off]}>
              <Text style={styles.name} numberOfLines={1}>
                {cat?.name ?? 'Unknown'}
              </Text>
              <Text style={styles.time}>{formatSpan(new Date(d.startTime), new Date(d.endTime))}</Text>
            </View>
          </Pressable>
        );
      })}

      {failed ? (
        <View style={styles.banner}>
          <Banner message="Couldn't add all of them — check the day, then try again." />
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 62, paddingVertical: 9 },
  line: { borderTopWidth: 1, borderTopColor: colors.line },
  box: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.inkFaint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.rose, borderColor: colors.rose },
  text: { flex: 1 },
  off: { opacity: 0.45 },
  name: { ...type.body, fontWeight: '600', color: colors.ink },
  time: { ...type.sub, color: colors.inkSoft, marginTop: 1, fontVariant: ['tabular-nums'] },
  banner: { marginTop: 12 },
});
