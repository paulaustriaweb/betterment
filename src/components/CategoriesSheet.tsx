import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { useCategories, useCategoryEdits } from '@/hooks/useCategories';
import { categoryColors, colors, radius, type } from '@/lib/colors';
import { ActivityIcon } from './ActivityIcon';
import { Banner } from './Banner';
import { useToast } from './Toast';
import { EyeIcon, EyeOffIcon } from './icons';
import { Sheet } from './ui';

const SWATCHES = [
  ['Blue', categoryColors.work],
  ['Lilac', categoryColors.study],
  ['Green', categoryColors.reading],
  ['Navy', categoryColors.sleep],
  ['Gold', categoryColors.gaming],
  ['Teal', categoryColors.scrolling],
  ['Brick', categoryColors.watching],
  ['Gray', categoryColors.other],
];

/**
 * Add, rename and hide, but no deleting: every entry points at a category id. The
 * colours are design tokens rather than free choices, so they stay tellable apart.
 */
export function CategoriesSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const categories = useCategories();
  const { rename, setActive, create } = useCategoryEdits();
  const [newName, setNewName] = useState<string | null>(null);
  const [newColor, setNewColor] = useState<string>(categoryColors.other);
  const [draft, setDraft] = useState<{ id: number; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  async function commit() {
    const pending = draft;
    setDraft(null);
    if (!pending || !pending.name.trim()) return;
    const next = pending.name.trim();
    const before = categories.find((c) => c.id === pending.id);
    if (before?.name === next) return;
    try {
      await rename(pending.id, next);
      setError(null);
      toast(`Renamed to "${next}".`, {
        action: before ? { label: 'Undo', onPress: () => rename(pending.id, before.name) } : undefined,
      });
    } catch (e) {
      console.error('category rename failed', e);
      setError("Couldn't rename that — try again.");
      toast("Couldn't rename that — try again.", { tone: 'danger' });
    }
  }

  async function addCategory() {
    const name = (newName ?? '').trim();
    setNewName(null);
    if (!name) return;
    if (categories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      setError(`There's already an activity called ${name}.`);
      return;
    }
    try {
      await create(name, newColor);
      setError(null);
      toast(`Added ${name}.`);
    } catch (e) {
      console.error('category add failed', e);
      setError("Couldn't add that — try again.");
      toast("Couldn't add that — try again.", { tone: 'danger' });
    }
  }

  async function toggleActive(id: number, name: string, active: boolean) {
    try {
      await setActive(id, active);
      setError(null);
      toast(active ? `${name} is back.` : `${name} hidden.`, {
        action: { label: 'Undo', onPress: () => setActive(id, !active) },
      });
    } catch (e) {
      console.error('category visibility failed', e);
      setError("Couldn't change that — try again.");
      toast("Couldn't change that — try again.", { tone: 'danger' });
    }
  }

  return (
    <Sheet visible={visible} title="Activities" subtitle="Tap a name to rename it" onClose={onClose}>
        {categories.map((c) => {
          const editing = draft?.id === c.id;
          return (
            <View key={c.id} style={styles.row}>
              <View style={!c.isActive && styles.off}>
                <ActivityIcon name={c.name} color={c.color} size={34} />
              </View>
              {editing ? (
                <TextInput
                  style={styles.input}
                  value={draft.name}
                  onChangeText={(name) => setDraft({ id: c.id, name })}
                  onBlur={commit}
                  onSubmitEditing={commit}
                  autoFocus
                  returnKeyType="done"
                  maxLength={28}
                />
              ) : (
                <Pressable
                  style={styles.nameWrap}
                  onPress={() => setDraft({ id: c.id, name: c.name })}
                  accessibilityRole="button"
                  accessibilityLabel={`Rename ${c.name}`}
                >
                  <Text style={[styles.name, !c.isActive && styles.off]} numberOfLines={1}>
                    {c.name}
                  </Text>
                </Pressable>
              )}
              <Pressable
                style={styles.toggle}
                onPress={() => toggleActive(c.id, c.name, !c.isActive)}
                accessibilityRole="switch"
                accessibilityState={{ checked: c.isActive }}
                accessibilityLabel={`${c.isActive ? 'Hide' : 'Show'} ${c.name}`}
              >
                {c.isActive ? (
                  <EyeIcon color={colors.inkSoft} size={20} />
                ) : (
                  <EyeOffIcon color={colors.inkFaint} size={20} />
                )}
              </Pressable>
            </View>
          );
        })}
        {newName === null ? (
          <Pressable
            style={styles.addRow}
            onPress={() => setNewName('')}
            accessibilityRole="button"
            accessibilityLabel="Add an activity"
          >
            <Text style={styles.addLabel}>Add an activity</Text>
          </Pressable>
        ) : (
          <View style={styles.newBox}>
            <TextInput
              style={styles.input}
              value={newName}
              onChangeText={setNewName}
              onSubmitEditing={addCategory}
              placeholder="Like Gym, or Commute"
              placeholderTextColor={colors.inkSoft}
              autoFocus
              returnKeyType="done"
              maxLength={28}
            />
            <View style={styles.swatches}>
              {SWATCHES.map(([label, c]) => (
                <Pressable
                  key={c}
                  style={[styles.swatch, { backgroundColor: c }, newColor === c && styles.swatchOn]}
                  onPress={() => setNewColor(c)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: newColor === c }}
                  accessibilityLabel={`${label} colour`}
                />
              ))}
            </View>
            <View style={styles.newActions}>
              <Pressable onPress={() => setNewName(null)} accessibilityRole="button" style={styles.newCancel}>
                <Text style={styles.newCancelLabel}>Cancel</Text>
              </Pressable>
              <Pressable onPress={addCategory} accessibilityRole="button" style={styles.newSave}>
                <Text style={styles.newSaveLabel}>Add</Text>
              </Pressable>
            </View>
          </View>
        )}

        {error ? (
          <View style={styles.banner}>
            <Banner message={error} />
          </View>
        ) : null}

        <Text style={styles.hint}>
          Hidden activities aren&apos;t offered when logging. Entries that already use one keep its name and colour.
        </Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderBottomWidth: 1, borderBottomColor: colors.line },
  off: { opacity: 0.4 },
  nameWrap: { flex: 1, minHeight: 44, justifyContent: 'center' },
  name: { ...type.body, color: colors.ink },
  input: {
    ...type.body,
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    color: colors.ink,
    backgroundColor: colors.well,
    borderRadius: radius.control,
    paddingHorizontal: 12,
  },
  toggle: { width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' },
  addRow: { minHeight: 52, justifyContent: 'center' },
  addLabel: { ...type.body, fontWeight: '600', color: colors.roseDeep },
  newBox: { paddingTop: 14, gap: 12 },
  swatches: { flexDirection: 'row', justifyContent: 'space-between' },
  swatch: { width: 36, height: 36, borderRadius: 11 },
  swatchOn: { borderWidth: 3, borderColor: colors.ink },
  newActions: { flexDirection: 'row', gap: 10 },
  newCancel: { flex: 1, minHeight: 46, borderRadius: radius.control, backgroundColor: colors.well, alignItems: 'center', justifyContent: 'center' },
  newCancelLabel: { ...type.sub, fontWeight: '600', color: colors.ink },
  newSave: { flex: 1, minHeight: 46, borderRadius: radius.control, backgroundColor: colors.rose, alignItems: 'center', justifyContent: 'center' },
  newSaveLabel: { ...type.sub, fontWeight: '600', color: colors.surface },
  banner: { marginTop: 12 },
  hint: { ...type.sub, color: colors.inkSoft, lineHeight: 20, marginTop: 14 },
});
