import { useEffect } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";

const STEP = 260;
const HOLD = 900;

function Light({ index, size, clock, lit }: { index: number; size: number; clock: SharedValue<number>; lit: boolean }) {
  const colors = useThemeColors();
  const glow = useAnimatedStyle(() => {
    // The clock runs 0→1 over one start: lights come on one by one, hold, and all go out together.
    const total = STEP * 5 + HOLD;
    const at = clock.value * total;
    const on = lit || (at >= STEP * index && at < total - 40);
    return { opacity: withTiming(on ? 1 : 0.14, { duration: 90, easing: Easing.out(Easing.cubic) }) };
  });
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.secondary,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.primary,
            shadowColor: colors.primary,
            shadowOpacity: 0.9,
            shadowRadius: size / 2.5,
            shadowOffset: { width: 0, height: 0 },
          },
          glow,
        ]}
      />
    </View>
  );
}

/**
 * The five start lights: the app's own mark. `running` plays the start sequence in a loop (a wait),
 * otherwise it plays once and the lights stay out, as after a start.
 */
export function StartLights({ size = 18, running = false, lit = false }: { size?: number; running?: boolean; lit?: boolean }) {
  const reduce = useReduceMotion();
  const clock = useSharedValue(0);
  useEffect(() => {
    if (reduce || lit) {
      clock.value = 1;
      return;
    }
    const once = withTiming(1, { duration: STEP * 5 + HOLD, easing: Easing.linear });
    clock.value = 0;
    clock.value = running
      ? withRepeat(withSequence(once, withDelay(500, withTiming(0, { duration: 0 }))), -1)
      : withDelay(300, once);
  }, [clock, running, reduce, lit]);
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={running ? "Caricamento" : "Semafori di partenza"}
      style={{ flexDirection: "row", gap: size * 0.45 }}
    >
      {[0, 1, 2, 3, 4].map((index) => (
        <Light key={index} index={index} size={size} clock={clock} lit={lit || (reduce && !running)} />
      ))}
    </View>
  );
}
