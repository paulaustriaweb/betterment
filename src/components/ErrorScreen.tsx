import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ALREADY_OPEN } from '@/db/init';
import { colors, type } from '@/lib/colors';

/** Shown by the router's error boundary instead of a white screen with no way back. */
export function ErrorScreen({ error, retry }: { error: Error; retry: () => void }) {
  if (error.name === ALREADY_OPEN) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>Open somewhere else</Text>
        <Text style={styles.body}>{error.message}</Text>
        <Pressable style={styles.button} onPress={retry} accessibilityRole="button">
          <Text style={styles.buttonLabel}>Try again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Something broke</Text>
      <Text style={styles.body}>
        The app couldn&apos;t start this screen. Nothing you&apos;ve logged is affected — it&apos;s all still
        on this device.
      </Text>
      <Text style={styles.detail} numberOfLines={4}>
        {error.message}
      </Text>
      <Pressable style={styles.button} onPress={retry} accessibilityRole="button">
        <Text style={styles.buttonLabel}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ground, justifyContent: 'center', paddingHorizontal: 28 },
  title: { ...type.title, color: colors.ink },
  body: { ...type.body, fontWeight: '400', color: colors.inkSoft, lineHeight: 24, marginTop: 8 },
  detail: { ...type.sub, color: colors.inkSoft, marginTop: 14 },
  button: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.rose,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  buttonLabel: { ...type.body, fontWeight: '600', color: colors.surface },
});
