import { useEffect } from "react";
import { Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";

import { signed } from "@/lib/format";
import { useReduceMotion } from "@/lib/motion";
import { useThemeColors } from "@/lib/theme";

import { NumberPlate } from "./Parts";

export interface PodiumPlace {
  position: number;
  shortCode: string;
  teamColor: string;
  points: number;
}

const HEIGHTS: Record<number, number> = { 1: 92, 2: 66, 3: 48 };

function Step({ place, order }: { place: PodiumPlace; order: number }) {
  const colors = useThemeColors();
  const reduce = useReduceMotion();
  const height = HEIGHTS[place.position] ?? 40;
  const rise = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      rise.value = 1;
      return;
    }
    // Third, second, then the winner: the order they are called up in.
    rise.value = withDelay(order * 140, withSpring(1, { dampingRatio: 0.72, duration: 700 }));
  }, [order, reduce, rise]);
  const block = useAnimatedStyle(() => ({ height: 14 + (height - 14) * rise.value }));
  const who = useAnimatedStyle(() => ({ opacity: rise.value, transform: [{ translateY: (1 - rise.value) * 12 }] }));
  return (
    <View className="flex-1 items-center justify-end" accessible accessibilityLabel={`${place.position}º ${place.shortCode}, ${signed(place.points)} punti`}>
      <Animated.View style={[{ alignItems: "center", gap: 4, marginBottom: 6 }, who]}>
        <NumberPlate color={place.teamColor} label={place.shortCode} size={place.position === 1 ? 48 : 40} />
        <Text className="font-bodymed text-[13px] text-muted-foreground">{signed(place.points)} pt</Text>
      </Animated.View>
      <Animated.View
        style={[
          {
            alignSelf: "stretch",
            borderTopLeftRadius: 10,
            borderTopRightRadius: 10,
            backgroundColor: place.position === 1 ? colors.primary : colors.secondary,
            alignItems: "center",
            overflow: "hidden",
          },
          block,
        ]}
      >
        {/* The lit top edge that gives the block its depth. */}
        <View style={{ alignSelf: "stretch", height: 3, backgroundColor: "rgba(255,255,255,0.22)" }} />
        <Text className="font-display text-[28px] leading-[34px]" style={{ color: place.position === 1 ? colors.primaryForeground : colors.foreground }}>
          {place.position}
        </Text>
      </Animated.View>
    </View>
  );
}

/** The top three of a session on their steps, rising as they are called up. */
export function Podium({ places }: { places: PodiumPlace[] }) {
  const at = (position: number) => places.find((place) => place.position === position);
  const first = at(1);
  const second = at(2);
  const third = at(3);
  return (
    <View className="flex-row items-end gap-stack" style={{ minHeight: 170 }}>
      {second ? <Step place={second} order={1} /> : <View className="flex-1" />}
      {first ? <Step place={first} order={2} /> : <View className="flex-1" />}
      {third ? <Step place={third} order={0} /> : <View className="flex-1" />}
    </View>
  );
}
