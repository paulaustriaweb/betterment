import * as haptics from "@/lib/haptics";
import { useMemo, useState, type ReactNode } from "react";
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors, type } from "@/lib/colors";
import { TrashIcon } from "./icons";

const ACTION_WIDTH = 88;
const OVERSHOOT = 20;

interface Props {
  children: ReactNode;
  onDelete: () => void;
}

/**
 * Swipe left to reveal Delete, tap to confirm. Two deliberate actions, so a
 * stray swipe can't destroy a record.
 *
 * Built on Animated + PanResponder rather than gesture-handler, which needs its
 * own root inside a Modal and silently stops responding without one.
 */
export function SwipeRow({ children, onDelete }: Props) {
  const [translateX] = useState(() => new Animated.Value(0));
  const [open, setOpen] = useState(false);

  const responder = useMemo(
    () =>
      PanResponder.create({
        // Only claim clearly horizontal drags, so the list still scrolls vertically.
        onMoveShouldSetPanResponder: (_, g) =>
          Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
        // Not handed back to the page mid-swipe, or the row would stick half open.
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, g) => {
          const base = open ? -ACTION_WIDTH : 0;
          translateX.setValue(
            Math.min(0, Math.max(-ACTION_WIDTH - OVERSHOOT, base + g.dx)),
          );
        },
        onPanResponderRelease: (_, g) => {
          const base = open ? -ACTION_WIDTH : 0;
          const shouldOpen = base + g.dx < -ACTION_WIDTH / 2;
          if (shouldOpen !== open) haptics.tick();
          setOpen(shouldOpen);
          Animated.spring(translateX, {
            toValue: shouldOpen ? -ACTION_WIDTH : 0,
            useNativeDriver: true,
            bounciness: 0,
            speed: 18,
          }).start();
        },
      }),
    [open, translateX],
  );

  const revealed = translateX.interpolate({ inputRange: [-4, 0], outputRange: [1, 0], extrapolate: "clamp" });

  function confirmDelete() {
    haptics.warning();
    onDelete();
  }

  return (
    <View style={styles.wrap}>
      {/* Invisible at rest: on some screens its red showed through as a hairline. */}
      <Animated.View style={[styles.action, { opacity: revealed }]}>
        <Pressable
          style={styles.button}
          onPress={confirmDelete}
          accessibilityRole="button"
          accessibilityLabel="Delete"
        >
          <TrashIcon color={colors.surface} />
          <Text style={styles.actionLabel}>Delete</Text>
        </Pressable>
      </Animated.View>

      <Animated.View
        style={[styles.front, { transform: [{ translateX }] }]}
        {...responder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { justifyContent: "center" },
  action: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: ACTION_WIDTH,
    backgroundColor: colors.danger,
  },
  button: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  actionLabel: {
    ...type.caption,
    color: colors.surface,
  },
  front: { backgroundColor: colors.surface },
});
