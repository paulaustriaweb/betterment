import { useEffect, useState } from 'react';
import { Animated, Easing, PanResponder, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, spacing, type } from '@/lib/colors';
import { reduceMotion } from '@/lib/reduceMotion';
import { ActivityIcon } from './ActivityIcon';
import { AlertIcon, CheckIcon, CloseIcon, TrashIcon } from './icons';
import type { CurrentToast, ToastAction } from './Toast';
import { ToastLayer } from './ToastLayer';

const DOT = 56;
const ICON = 34;
const MAX_WIDTH = 440;
const settle = Easing.bezier(0.2, 0.8, 0.2, 1);

/**
 * Drops in as a dot carrying its icon, opens into a pill, and folds back up when done.
 * The line along the bottom is the time left. Hold it to stop the clock, flick it away
 * to be rid of it.
 */
export function ToastView({
  current,
  onDismiss,
  onAction,
}: {
  current: CurrentToast;
  onDismiss: (key: number) => void;
  onAction: (action: ToastAction) => void;
}) {
  const { key, message, options } = current;
  const action = options?.action;
  const danger = options?.tone === 'danger';
  // Longer for anything with an action — Undo is useless if it's gone already.
  const lifetime = options?.durationMs ?? (action ? 6000 : 3200);

  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const full = Math.min(screen - spacing.gutter * 2, MAX_WIDTH);
  const [drop] = useState(() => new Animated.Value(0));
  const [open] = useState(() => new Animated.Value(0));
  const [pop] = useState(() => new Animated.Value(0));
  const [shake] = useState(() => new Animated.Value(0));
  const [held] = useState(() => new Animated.Value(0));
  const [left] = useState(() => new Animated.Value(1));
  const [drag] = useState(() => new Animated.ValueXY());

  const [moves] = useState(() => {
    const leave = () => {
      left.stopAnimation();
      Animated.sequence([
        Animated.timing(open, { toValue: 0, duration: reduceMotion() ? 0 : 220, easing: settle, useNativeDriver: false }),
        Animated.timing(drop, { toValue: 0, duration: 160, useNativeDriver: false }),
      ]).start(() => onDismiss(key));
    };
    // The countdown is the timer, so what the line shows is always the truth.
    const run = (from: number) =>
      Animated.timing(left, {
        toValue: 0,
        duration: from * lifetime,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) leave();
      });
    const press = (down: boolean) =>
      Animated.spring(held, { toValue: down ? 1 : 0, speed: 40, bounciness: 6, useNativeDriver: false }).start();
    return {
      leave,
      run,
      hold: () => {
        left.stopAnimation();
        press(true);
      },
      release: () => {
        press(false);
        left.stopAnimation((value) => run(value));
      },
    };
  });

  // Move-only, so a tap still reaches Undo and the close button.
  const [swipe] = useState(() => {
    const back = () => Animated.spring(drag, { toValue: { x: 0, y: 0 }, friction: 6, useNativeDriver: false }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      // Down only gives a little, like pulling on elastic: there's nothing that way.
      onPanResponderMove: (_, g) => drag.setValue({ x: g.dx, y: g.dy > 0 ? Math.sqrt(g.dy) * 2.5 : g.dy }),
      onPanResponderRelease: (_, g) => {
        const sideways = Math.abs(g.dx) > 70 || Math.abs(g.vx) > 0.5;
        const upwards = g.dy < -24 || g.vy < -0.5;
        if (!sideways && !upwards) {
          back();
          return;
        }
        left.stopAnimation();
        Animated.timing(drag, {
          toValue: sideways ? { x: Math.sign(g.dx || g.vx) * 480, y: 0 } : { x: 0, y: -160 },
          duration: 180,
          useNativeDriver: false,
        }).start(() => onDismiss(key));
      },
      onPanResponderTerminate: back,
    });
  });

  useEffect(() => {
    const quick = reduceMotion();
    if (quick) [open, pop].forEach((v) => v.setValue(1));
    Animated.parallel([
      Animated.spring(drop, { toValue: 1, speed: 16, bounciness: quick ? 0 : 10, useNativeDriver: false }),
      ...(quick
        ? []
        : [
            Animated.spring(pop, { toValue: 1, delay: 90, speed: 14, bounciness: 18, useNativeDriver: false }),
            Animated.spring(open, { toValue: 1, delay: 170, speed: 13, bounciness: 5, useNativeDriver: false }),
          ]),
      ...(danger && !quick
        ? [Animated.timing(shake, { toValue: 1, delay: 420, duration: 380, easing: Easing.linear, useNativeDriver: false })]
        : []),
    ]).start();
    moves.run(1);
    return () => [drop, open, pop, shake, held, left].forEach((v) => v.stopAnimation());
  }, [danger, drop, held, left, moves, open, pop, shake]);

  const fade = drag.x.interpolate({ inputRange: [-240, 0, 240], outputRange: [0, 1, 0], extrapolate: 'clamp' });
  const words = open.interpolate({ inputRange: [0.45, 0.95], outputRange: [0, 1], extrapolate: 'clamp' });
  const accent = typeof options?.icon === 'object' ? options.icon.color : danger ? '#FFFFFF' : '#FFB3CD';

  return (
    // At the top, clear of the primary action at the bottom of every screen, so the
    // next thing can be done while this is still showing.
    <ToastLayer>
      <Animated.View
        {...swipe.panHandlers}
        onTouchStart={moves.hold}
        onTouchEnd={moves.release}
        onTouchCancel={moves.release}
        style={{
          alignSelf: 'center',
          marginTop: insets.top + 10,
          opacity: Animated.multiply(drop.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }), fade),
          transform: [
            { translateX: Animated.add(drag.x, shake.interpolate({ inputRange: [0, 0.2, 0.4, 0.6, 0.8, 1], outputRange: [0, -8, 7, -5, 3, 0] })) },
            { translateY: Animated.add(drop.interpolate({ inputRange: [0, 1], outputRange: [-70, 0] }), drag.y) },
            { scale: held.interpolate({ inputRange: [0, 1], outputRange: [1, 0.965] }) },
          ],
        }}
      >
        <Animated.View
          style={[
            styles.pill,
            danger && styles.danger,
            { width: open.interpolate({ inputRange: [0, 1], outputRange: [DOT, full] }) },
          ]}
        >
          {/* As wide as the open pill from the start, so the words never rewrap on the way. */}
          <View style={[styles.inner, { width: full }]}>
            <Animated.View
              style={{
                transform: [
                  { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
                  { rotate: pop.interpolate({ inputRange: [0, 1], outputRange: ['-50deg', '0deg'] }) },
                ],
              }}
            >
              <ToastIcon options={options} />
            </Animated.View>
            <Animated.View style={[styles.words, { opacity: words }]}>
              <Text style={styles.message} numberOfLines={2} accessibilityLiveRegion="polite">
                {message}
              </Text>
              {action ? (
                <Pressable
                  onPress={() => onAction(action)}
                  accessibilityRole="button"
                  accessibilityLabel={action.label}
                  style={({ pressed }) => [styles.action, pressed && styles.pressed]}
                >
                  <Text style={styles.actionLabel}>{action.label}</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={moves.leave} accessibilityRole="button" accessibilityLabel="Dismiss" style={styles.close}>
                <CloseIcon color="rgba(255,255,255,0.75)" size={14} />
              </Pressable>
            </Animated.View>
          </View>
          <Animated.View
            style={[
              styles.time,
              { backgroundColor: accent, opacity: words, width: left.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) },
            ]}
          />
        </Animated.View>
      </Animated.View>
    </ToastLayer>
  );
}

function ToastIcon({ options }: { options: CurrentToast['options'] }) {
  const icon = options?.icon;
  if (typeof icon === 'object') return <ActivityIcon name={icon.name} color={icon.color} size={ICON} />;
  const danger = options?.tone === 'danger';
  return (
    <View style={[styles.badge, (danger || icon === 'removed') && styles.badgeQuiet]}>
      {danger ? (
        <AlertIcon color={colors.surface} size={18} />
      ) : icon === 'removed' ? (
        <TrashIcon color={colors.surface} size={17} />
      ) : (
        <CheckIcon color={colors.surface} size={17} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { backgroundColor: colors.ink, borderRadius: DOT / 2, overflow: 'hidden' },
  danger: { backgroundColor: colors.danger },
  inner: { flexDirection: 'row', alignItems: 'center', minHeight: DOT, paddingLeft: (DOT - ICON) / 2, gap: 12 },
  badge: { width: ICON, height: ICON, borderRadius: ICON / 2, backgroundColor: colors.rose, alignItems: 'center', justifyContent: 'center' },
  badgeQuiet: { backgroundColor: 'rgba(255,255,255,0.18)' },
  words: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 8 },
  message: { ...type.sub, flex: 1, fontWeight: '500', color: colors.surface, lineHeight: 20, paddingVertical: 12 },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 },
  actionLabel: { ...type.sub, fontWeight: '700', color: '#FFB3CD' },
  pressed: { opacity: 0.6 },
  close: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  time: { position: 'absolute', left: 0, bottom: 0, height: 3 },
});
