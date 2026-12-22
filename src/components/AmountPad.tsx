import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/lib/colors';
import { BackspaceIcon } from './icons';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

interface Props {
  value: string;
  onChange: (next: string) => void;
}

/** In-sheet keypad — the OS keyboard would cover half the sheet. */
export function AmountPad({ value, onChange }: Props) {
  function press(key: string) {
    if (key === 'back') {
      onChange(value.length <= 1 ? '0' : value.slice(0, -1));
      return;
    }
    if (key === '.') {
      if (!value.includes('.')) onChange(`${value}.`);
      return;
    }
    if (value.includes('.') && value.split('.')[1].length >= 2) return;
    if (value.replace('.', '').length >= 9) return;
    onChange(value === '0' ? key : value + key);
  }

  return (
    <View style={styles.pad}>
      {KEYS.map((key) => (
        <Pressable
          key={key}
          style={({ pressed }) => [styles.key, pressed && styles.pressed]}
          onPress={() => press(key)}
          accessibilityRole="button"
          accessibilityLabel={key === 'back' ? 'Delete last digit' : key === '.' ? 'Decimal point' : key}
        >
          {key === 'back' ? (
            <BackspaceIcon color={colors.ink} />
          ) : (
            <Text style={styles.keyLabel}>{key}</Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 },
  key: { width: '33.33%', height: 54, alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
  pressed: { backgroundColor: colors.well },
  keyLabel: { ...type.title, fontSize: 25, fontWeight: '500', color: colors.ink },
});
