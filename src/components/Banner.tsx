import { StyleSheet, Text, View } from 'react-native';

import { colors, radius, type } from '@/lib/colors';
import { AlertIcon } from './icons';

/**
 * Inline feedback, because Alert.alert is a no-op on react-native-web and the
 * web build is what ships — an alert there is a button that does nothing.
 */
export function Banner({ message }: { message: string }) {
  return (
    <View style={styles.wrap}>
      <AlertIcon color={colors.danger} size={18} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'flex-start',
    backgroundColor: '#FBE9E7',
    borderRadius: radius.control,
    padding: 12,
  },
  text: { ...type.sub, flex: 1, color: colors.danger, lineHeight: 20 },
});
