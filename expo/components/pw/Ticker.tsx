import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { useReduceMotion } from "@/lib/motion";

/** The running line of series names, as on the project's site. */
export function Ticker({ items }: { items: string[] }) {
  const reduce = useReduceMotion();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (reduce || width === 0) return;
    x.value = 0;
    x.value = withRepeat(withTiming(-width, { duration: width * 28, easing: Easing.linear }), -1);
    return () => cancelAnimation(x);
  }, [reduce, width, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const line = items.join("  ·  ") + "  ·  ";
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ overflow: "hidden", flexDirection: "row" }}
    >
      <Animated.View style={[{ flexDirection: "row" }, style]}>
        {[0, 1, 2].map((copy) => (
          <Text
            key={copy}
            numberOfLines={1}
            onLayout={copy === 0 ? (event) => setWidth(event.nativeEvent.layout.width) : undefined}
            className="font-displaybold text-base uppercase tracking-widest text-muted-foreground"
          >
            {line}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}
