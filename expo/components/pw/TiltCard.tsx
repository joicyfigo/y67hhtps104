import { LinearGradient } from "expo-linear-gradient";
import { type ReactNode, useState } from "react";
import { type LayoutChangeEvent, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";

const MAX_TILT = 9;
const SETTLE = { dampingRatio: 0.7, duration: 520 };

/**
 * A card with depth: it leans in perspective toward the finger resting or sliding on it, a sheen crossing its face,
 * and springs flat when let go. Taps still reach what is inside, and a vertical drag still scrolls the page.
 */
export function TiltCard({ children, corner = 22, style }: { children: ReactNode; corner?: number; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const [size, setSize] = useState({ width: 1, height: 1 });
  // Where the finger is on the card, -1…1 from its centre; 0 at rest.
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useSharedValue(0);

  const pan = usePanGesture({
    minDistance: 0,
    failOffsetY: [-14, 14],
    shouldCancelWhenOutside: true,
    onBegin: (e) => {
      "worklet";
      if (reduce) return;
      x.value = withSpring((e.x / size.width) * 2 - 1, SETTLE);
      y.value = withSpring((e.y / size.height) * 2 - 1, SETTLE);
      held.value = withSpring(1, SETTLE);
    },
    onUpdate: (e) => {
      "worklet";
      if (reduce) return;
      x.value = Math.max(-1, Math.min(1, (e.x / size.width) * 2 - 1));
      y.value = Math.max(-1, Math.min(1, (e.y / size.height) * 2 - 1));
    },
    onFinalize: () => {
      "worklet";
      x.value = withSpring(0, SETTLE);
      y.value = withSpring(0, SETTLE);
      held.value = withSpring(0, SETTLE);
    },
  });

  const card = useAnimatedStyle(() => ({
    transform: [
      { perspective: 800 },
      { rotateY: `${x.value * MAX_TILT}deg` },
      { rotateX: `${-y.value * MAX_TILT}deg` },
      { scale: 1 - held.value * 0.02 },
    ],
  }));
  const sheen = useAnimatedStyle(() => ({
    opacity: held.value * 0.55,
    transform: [{ translateX: interpolate(x.value, [-1, 1], [-size.width * 0.6, size.width * 0.6]) }, { rotate: "18deg" }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        onLayout={(event: LayoutChangeEvent) => setSize(event.nativeEvent.layout)}
        style={[style, card]}
      >
        {children}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: corner, overflow: "hidden" }]}>
          <Animated.View style={[{ position: "absolute", top: "-40%", bottom: "-40%", left: "25%", width: "50%" }, sheen]}>
            <LinearGradient
              colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.16)", "rgba(255,255,255,0)"]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
      </Animated.View>
    </GestureDetector>
  );
}
