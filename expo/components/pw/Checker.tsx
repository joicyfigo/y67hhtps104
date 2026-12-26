import { View } from "react-native";

import { useThemeColors } from "@/lib/theme";

/** A strip of the chequered flag, two rows deep; decoration only. */
export function Checker({ cell = 8, opacity = 1 }: { cell?: number; opacity?: number }) {
  const colors = useThemeColors();
  const cells = Array.from({ length: 80 }, (_, i) => i);
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ height: cell * 2, overflow: "hidden", opacity }}
    >
      {[0, 1].map((row) => (
        <View key={row} style={{ flexDirection: "row" }}>
          {cells.map((i) => (
            <View
              key={i}
              style={{ width: cell, height: cell, backgroundColor: (i + row) % 2 === 0 ? colors.foreground : "transparent" }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}
