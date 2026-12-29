import { SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import type { SFSymbol } from "sf-symbols-typescript";

import { Button } from "@/components/ui/Button";
import { tempo } from "@/lib/motion";
import { seriesInfo } from "@/lib/series";
import { symbolProps } from "@/lib/symbols";
import { useThemeColors } from "@/lib/theme";
import { cn } from "@/lib/utils";

import { StartLights } from "./StartLights";

/** The series a row belongs to, as a small plate. */
export function SeriesPlate({ seriesId }: { seriesId: string }) {
  const { label, name } = seriesInfo(seriesId);
  return (
    <View accessible accessibilityLabel={name} className="self-start rounded-[6px] bg-foreground px-[7px] py-[2px]">
      <Text className="font-display text-[13px] text-background">{label}</Text>
    </View>
  );
}

/** A competitor's number plate in the team's colour; initials or the short code when there is no number. */
export function NumberPlate({ color, label, size = 44 }: { color: string; label: string; size?: number }) {
  const hex = `#${color}`;
  // Pale team colours (white, yellow) take dark lettering.
  const r = parseInt(color.slice(0, 2), 16);
  const g = parseInt(color.slice(2, 4), 16);
  const b = parseInt(color.slice(4, 6), 16);
  const dark = 0.299 * r + 0.587 * g + 0.114 * b > 150;
  return (
    <View
      style={{ width: size, height: size, borderRadius: 10, backgroundColor: hex, alignItems: "center", justifyContent: "center" }}
    >
      <Text
        numberOfLines={1}
        className="font-display"
        style={{ fontSize: label.length > 2 ? size * 0.36 : size * 0.5, lineHeight: size * 0.62, color: dark ? "#0b0b0d" : "#ffffff" }}
      >
        {label}
      </Text>
    </View>
  );
}

/** A row or card that dips under the finger. */
export function PressRow({
  onPress,
  children,
  className,
  accessibilityLabel,
}: {
  onPress: () => void;
  children: ReactNode;
  className?: string;
  accessibilityLabel?: string;
}) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={() => {
        scale.value = withSpring(0.97, { dampingRatio: 1, duration: tempo.press });
      }}
      onPressOut={() => {
        scale.value = withSpring(1, { dampingRatio: 1, duration: tempo.press });
      }}
      className="active:opacity-90"
    >
      <Animated.View style={style}>
        <View className={cn(className)}>{children}</View>
      </Animated.View>
    </Pressable>
  );
}

export function SectionTitle({ children, action }: { children: string; action?: { label: string; onPress: () => void } }) {
  return (
    <View className="flex-row items-end justify-between">
      <Text accessibilityRole="header" className="flex-1 font-display text-[28px] uppercase leading-[34px] text-foreground">
        {children}
      </Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          onPress={action.onPress}
          className="min-h-[44px] min-w-[44px] items-end justify-end active:opacity-60"
        >
          <Text className="pb-[5px] font-bodysemi text-[15px] text-primary">{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chevron() {
  const colors = useThemeColors();
  return <SymbolView {...symbolProps("chevron.right")} size={16} tintColor={colors.mutedForeground} />;
}

export function Icon({ name, size = 20, color }: { name: SFSymbol; size?: number; color?: string }) {
  const colors = useThemeColors();
  return <SymbolView {...symbolProps(name)} size={size} tintColor={color ?? colors.foreground} />;
}

/** Rows of grey blocks in the shape of a list while it loads. */
export function SkeletonRows({ count = 5, height = 64 }: { count?: number; height?: number }) {
  return (
    <View className="gap-item" accessibilityLabel="Caricamento">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} className="rounded-control bg-muted" style={{ height, opacity: 1 - i * 0.14 }} />
      ))}
    </View>
  );
}

export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <View className="items-center gap-item py-group">
      <StartLights size={14} lit />
      <Text className="text-center font-body text-[17px] leading-[22px] text-foreground">Non riusciamo a caricare {what}.</Text>
      <Text className="text-center font-body text-[15px] text-muted-foreground">Controlla la connessione e riprova.</Text>
      <Button variant="tinted" className="mt-stack px-group" onPress={onRetry}>
        Riprova
      </Button>
    </View>
  );
}

/** A filter chip; the selected one wears the red. */
export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={cn(
        "min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-inset active:opacity-70",
        selected ? "bg-primary" : "bg-secondary",
      )}
    >
      <Text className={cn("font-cond text-[17px] uppercase", selected ? "text-primary-foreground" : "text-foreground")}>{label}</Text>
    </Pressable>
  );
}
