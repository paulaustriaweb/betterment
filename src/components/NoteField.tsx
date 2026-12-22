import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, radius, type } from '@/lib/colors';

/** A note, with the ones written before offered underneath. */
export function NoteField({
  value,
  onChange,
  placeholder,
  suggestions = [],
  onSuggest = onChange,
  onSubmit,
  autoFocus = false,
}: {
  value: string;
  onChange: (note: string) => void;
  placeholder: string;
  suggestions?: string[];
  /** Tapping a suggestion; fills the field unless told otherwise. */
  onSuggest?: (note: string) => void;
  onSubmit?: () => void;
  autoFocus?: boolean;
}) {
  return (
    <View>
      <TextInput
        style={styles.field}
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSubmit}
        placeholder={placeholder}
        placeholderTextColor={colors.inkSoft}
        returnKeyType="done"
        maxLength={200}
        autoFocus={autoFocus}
        accessibilityLabel={placeholder}
      />
      {suggestions.length > 0 ? (
        <View style={styles.chips}>
          {suggestions.map((s) => (
            <Pressable
              key={s}
              style={({ pressed }) => [styles.chip, s === value && styles.chipOn, pressed && styles.pressed]}
              onPress={() => onSuggest(s)}
              accessibilityRole="button"
              accessibilityLabel={`Use note: ${s}`}
            >
              <Text style={[styles.chipLabel, s === value && styles.chipLabelOn]} numberOfLines={1}>
                {s}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    ...type.body,
    fontWeight: '400',
    color: colors.ink,
    backgroundColor: colors.well,
    borderRadius: radius.control,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: { minHeight: 44, maxWidth: '100%', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 22, backgroundColor: colors.well },
  chipOn: { backgroundColor: colors.roseTint },
  chipLabel: { ...type.sub, fontWeight: '500', color: colors.ink },
  chipLabelOn: { color: colors.roseDeep },
  pressed: { opacity: 0.6 },
});
