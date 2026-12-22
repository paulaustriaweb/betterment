import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { colors } from '@/lib/colors';
import { reduceMotion } from '@/lib/reduceMotion';
import { BellIcon } from './icons';

const SIZE = 84;
const SWING = [0, 16, -14, 11, -8, 4, 0];

/** A bell that swings while a ring spreads out from it, about as often as the tone repeats. */
export function RingingBell({ ringing }: { ringing: boolean }) {
  const [beat] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!ringing || reduceMotion()) return;
    beat.setValue(0);
    const loop = Animated.loop(
      Animated.timing(beat, { toValue: 1, duration: 1800, easing: Easing.linear, useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [beat, ringing]);

  return (
    <View style={styles.wrap}>
      <Animated.View
        style={[
          styles.wave,
          {
            opacity: beat.interpolate({ inputRange: [0, 0.05, 0.7, 1], outputRange: [0, 0.35, 0, 0] }),
            transform: [{ scale: beat.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1.75, 1.75] }) }],
          },
        ]}
      />
      <View style={styles.disc}>
        <Animated.View
          style={{
            transform: [
              {
                rotate: beat.interpolate({
                  inputRange: [...SWING.map((_, i) => i * 0.09), 1],
                  outputRange: [...SWING, 0].map((deg) => `${deg}deg`),
                }),
              },
            ],
          }}
        >
          <BellIcon color={colors.roseDeep} size={38} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { height: SIZE * 1.8, alignItems: 'center', justifyContent: 'center' },
  wave: { position: 'absolute', width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: colors.rose },
  disc: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    backgroundColor: colors.roseTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
