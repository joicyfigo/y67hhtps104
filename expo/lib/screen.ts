import { Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarClearance } from "@/components/floating-tab-bar";
import { space } from "@/lib/theme";

/** Padding for the scroll content of a tab screen: the native tab bar insets iOS itself. */
export function useTabPadding(): { paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  if (Platform.OS === "ios") return { paddingTop: space.stack, paddingBottom: space.group };
  if (Platform.OS === "android") return { paddingTop: insets.top + space.stack, paddingBottom: space.group };
  return { paddingTop: insets.top + space.inset, paddingBottom: clearance + space.inset };
}
