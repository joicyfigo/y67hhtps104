import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as WebBrowser from "expo-web-browser";
import { StyleSheet, Text, View } from "react-native";

import { radius, useThemeColors } from "@/lib/theme";

import { Checker } from "./Checker";
import { Icon, PressRow } from "./Parts";

/** The way to the project's site: the pit wall at night, the wordmark, one tap. */
export function SiteBanner({ url }: { url: string }) {
  const colors = useThemeColors();
  return (
    <PressRow
      accessibilityLabel="Apri il sito del progetto PitWall"
      onPress={() => {
        WebBrowser.openBrowserAsync(url).catch(() => {});
      }}
    >
      <View
        style={{
          borderRadius: radius.hero,
          overflow: "hidden",
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: "rgba(255,255,255,0.12)",
          backgroundColor: colors.card,
        }}
      >
        <Image
          source={require("../../assets/pitwall-night.jpg")}
          style={{ width: "100%", aspectRatio: 16 / 10 }}
          contentFit="cover"
          contentPosition="top"
          accessibilityIgnoresInvertColors
        />
        <LinearGradient
          colors={["transparent", "rgba(11,11,13,0.72)", "rgba(11,11,13,0.96)"]}
          locations={[0.2, 0.62, 1]}
          style={StyleSheet.absoluteFill}
        />
        <View style={{ position: "absolute", left: 0, right: 0, top: 0 }}>
          <Checker cell={7} opacity={0.9} />
        </View>
        <View style={{ position: "absolute", left: 16, right: 16, bottom: 16 }}>
          <View className="flex-row items-baseline">
            <Text className="font-display text-[52px] leading-[60px] text-foreground">PIT</Text>
            <Text className="font-display text-[52px] leading-[60px] text-primary">WALL</Text>
          </View>
          <Text className="font-body text-[15px] leading-[20px] text-foreground">
            Il fantasy di tutti i motori: scopri il progetto, la storia e come sostenerlo.
          </Text>
          <View className="mt-item flex-row items-center gap-stack self-start rounded-full bg-primary px-inset py-stack">
            <Text className="font-displaybold text-[17px] uppercase text-primary-foreground">Visita il sito</Text>
            <Icon name="arrow.right" size={16} color={colors.primaryForeground} />
          </View>
        </View>
      </View>
    </PressRow>
  );
}
