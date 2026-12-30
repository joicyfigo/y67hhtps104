import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Rect, Stop } from "react-native-svg";

import { credits } from "@/lib/format";
import { seriesInfo } from "@/lib/series";
import { fonts } from "@/lib/theme";

/** A stable number from a name or id, so each driver always gets the same design. */
function hash(value: string): number {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
}

function isPale(hex: string): boolean {
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 150;
}

/** Mixes a hex colour toward black (amount < 0) or white (amount > 0). */
function shade(hex: string, amount: number): string {
  const to = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  const part = (i: number) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + to * t);
  return `rgb(${part(0)},${part(2)},${part(4)})`;
}

const SHELL = "M12 58 C12 30 33 13 56 13 C79 13 91 32 91 52 L91 63 C91 67 88 69 85 69 L61 69 L55 81 C53 85 49 87 45 87 L26 87 C17 87 12 76 12 58 Z";
const VISOR = "M51 40 L88.5 40 C90 44 91 48 91 52 L91 57 L59 57 C52 57 48 50 51 40 Z";
const LIVERIES = [
  // A band over the crown.
  "M18 38 C26 22 42 14 58 14 C68 14 76 18 82 24 C66 20 44 24 30 44 Z",
  // A flash sweeping back from the chin.
  "M14 66 C30 64 46 60 58 70 L55 81 C53 85 49 87 45 87 L26 87 C19 87 15 80 14 66 Z",
  // A stripe down the middle of the shell.
  "M40 15.5 C46 13.5 52 13 58 13 C52 22 44 34 43 48 C42 60 44 74 47 87 L37 87 C32 72 30 56 32 42 C33 31 36 22 40 15.5 Z",
];

/** A racing helmet in the team's colour, with a livery that is the driver's own. Drawn, not a photo. */
export function HelmetArt({ color, seed, size = 44 }: { color: string; seed: string; size?: number }) {
  const h = hash(seed);
  const pale = isPale(color);
  const accent = pale ? "#0b0b0d" : "#ffffff";
  const id = `h${h}`;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityElementsHidden importantForAccessibility="no">
      <Defs>
        <SvgGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={shade(color, 0.22)} />
          <Stop offset="0.55" stopColor={`#${color}`} />
          <Stop offset="1" stopColor={shade(color, -0.42)} />
        </SvgGradient>
        <SvgGradient id={`${id}v`} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#3b4a6b" />
          <Stop offset="0.5" stopColor="#11131b" />
          <Stop offset="1" stopColor="#05060a" />
        </SvgGradient>
      </Defs>
      <Path d={SHELL} fill={`url(#${id}s)`} />
      <Path d={LIVERIES[h % LIVERIES.length] ?? ""} fill={accent} opacity={0.9} />
      {(h >> 3) % 2 === 0 ? <Circle cx={30} cy={54} r={7} fill={accent} opacity={0.85} /> : <Rect x={22} y={50} width={18} height={5} rx={2.5} fill={accent} opacity={0.85} />}
      <Path d={VISOR} fill={`url(#${id}v)`} />
      <Path d="M56 43 L84 43 C85 44.5 85.6 46 86 47.5 L57 47.5 Z" fill="#ffffff" opacity={0.22} />
      <Path d={SHELL} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={1.5} />
    </Svg>
  );
}

/** The crest of a team: a shield in its colour with its initials. */
export function TeamCrest({ color, name, size = 44 }: { color: string; name: string; size?: number }) {
  const pale = isPale(color);
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = (words.length > 1 ? `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}` : name.slice(0, 2)).toUpperCase();
  const id = `c${hash(name + color)}`;
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={shade(color, 0.2)} />
            <Stop offset="1" stopColor={shade(color, -0.4)} />
          </SvgGradient>
        </Defs>
        <Path d="M50 4 L90 16 L90 50 C90 74 72 90 50 97 C28 90 10 74 10 50 L10 16 Z" fill={`url(#${id})`} />
        <Path d="M50 4 L90 16 L90 30 L10 30 L10 16 Z" fill={pale ? "#0b0b0d" : "#ffffff"} opacity={0.16} />
        <Path d="M50 4 L90 16 L90 50 C90 74 72 90 50 97 C28 90 10 74 10 50 L10 16 Z" fill="none" stroke={pale ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.45)"} strokeWidth={3} />
      </Svg>
      <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: size * 0.36, lineHeight: size * 0.46, marginTop: size * 0.04, color: pale ? "#0b0b0d" : "#ffffff" }}>
        {initials}
      </Text>
    </View>
  );
}

export interface FantasyCardDriver {
  id: string;
  fullName: string;
  shortCode: string;
  number: number | null;
  teamName: string;
  teamColor: string;
  seriesId: string;
  price: number;
}

/** A driver's collectible card: helmet, number, team colours. `points` and `captain` show how the card is doing in a team. */
export function DriverCard({ driver, points, captain = false, width = 156 }: { driver: FantasyCardDriver; points?: number; captain?: boolean; width?: number }) {
  const series = seriesInfo(driver.seriesId);
  const parts = driver.fullName.trim().split(/\s+/);
  const surname = parts.length > 1 ? parts.slice(1).join(" ") : driver.fullName;
  const first = parts.length > 1 ? (parts[0] ?? "") : "";
  const mark = driver.number !== null ? String(driver.number) : driver.shortCode;
  return (
    <View
      accessible
      accessibilityLabel={`${driver.fullName}${captain ? ", capitano" : ""}, ${series.name}, ${driver.teamName}${points !== undefined ? `, ${points} punti` : ""}, ${credits(driver.price)} crediti`}
      style={{ width, aspectRatio: 0.7, borderRadius: 22, overflow: "hidden", backgroundColor: "#17171b", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.16)" }}
    >
      <LinearGradient colors={[shade(driver.teamColor, -0.25), shade(driver.teamColor, -0.72), "#0b0b0d"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
      {/* Speed lines across the card. */}
      <View style={{ position: "absolute", top: -30, left: -40, right: -40, height: 150, transform: [{ rotate: "-18deg" }], gap: 10, opacity: 0.12 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={{ height: 10 + i * 3, backgroundColor: "#ffffff" }} />
        ))}
      </View>
      <Text allowFontScaling={false} numberOfLines={1} style={{ position: "absolute", right: 8, top: 0, fontFamily: fonts.display, fontSize: width * 0.5, lineHeight: width * 0.58, color: "rgba(255,255,255,0.16)" }}>
        {mark}
      </Text>
      <View style={{ position: "absolute", left: 10, top: 10, flexDirection: "row", gap: 6 }}>
        <View style={{ borderRadius: 6, backgroundColor: "#f5f5f0", paddingHorizontal: 6, paddingVertical: 1, borderLeftWidth: 4, borderLeftColor: series.color }}>
          <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 12, lineHeight: 16, color: "#0b0b0d" }}>
            {series.label}
          </Text>
        </View>
        {captain ? (
          <View style={{ borderRadius: 6, backgroundColor: "#f5222d", paddingHorizontal: 6, paddingVertical: 1 }}>
            <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 12, lineHeight: 16, color: "#ffffff" }}>
              C ×2
            </Text>
          </View>
        ) : null}
      </View>
      <View style={{ position: "absolute", left: 0, right: 0, top: "20%", alignItems: "center" }}>
        <HelmetArt color={driver.teamColor} seed={driver.id} size={width * 0.62} />
      </View>
      <LinearGradient colors={["transparent", "rgba(11,11,13,0.9)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "46%" }} />
      <View style={{ position: "absolute", left: 10, right: 10, bottom: 10 }}>
        {first ? (
          <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: fonts.body, fontSize: 12, lineHeight: 15, color: "rgba(245,245,240,0.75)" }}>
            {first}
          </Text>
        ) : null}
        <Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: fonts.display, fontSize: 22, lineHeight: 25, color: "#f5f5f0", textTransform: "uppercase" }}>
          {surname}
        </Text>
        <Text allowFontScaling={false} numberOfLines={1} style={{ fontFamily: fonts.body, fontSize: 11, lineHeight: 14, color: "rgba(245,245,240,0.65)" }}>
          {driver.teamName}
        </Text>
        <View style={{ marginTop: 6, flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
          <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 24, color: points !== undefined && points < 0 ? "#ff6b6b" : "#f5f5f0" }}>
            {points !== undefined ? `${points} PT` : `${credits(driver.price)} CR`}
          </Text>
          {points !== undefined ? (
            <Text allowFontScaling={false} style={{ fontFamily: fonts.body, fontSize: 11, color: "rgba(245,245,240,0.65)" }}>
              {credits(driver.price)} cr
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export interface FantasyCardTeam {
  id: string;
  seriesId: string;
  name: string;
  color: string;
  price: number;
}

/** The real team in a line-up, as a card the same size as the drivers'. */
export function TeamCard({ team, points, width = 156 }: { team: FantasyCardTeam; points?: number; width?: number }) {
  const series = seriesInfo(team.seriesId);
  return (
    <View
      accessible
      accessibilityLabel={`Scuderia ${team.name}, ${series.name}${points !== undefined ? `, ${points} punti` : ""}, ${credits(team.price)} crediti`}
      style={{ width, aspectRatio: 0.7, borderRadius: 22, overflow: "hidden", backgroundColor: "#17171b", borderWidth: StyleSheet.hairlineWidth, borderColor: "rgba(255,255,255,0.16)" }}
    >
      <LinearGradient colors={["#0b0b0d", shade(team.color, -0.6), shade(team.color, -0.2)]} locations={[0, 0.5, 1]} style={StyleSheet.absoluteFill} />
      <View style={{ position: "absolute", left: 10, top: 10, flexDirection: "row", gap: 6 }}>
        <View style={{ borderRadius: 6, backgroundColor: "#f5f5f0", paddingHorizontal: 6, paddingVertical: 1, borderLeftWidth: 4, borderLeftColor: series.color }}>
          <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 12, lineHeight: 16, color: "#0b0b0d" }}>
            {series.label}
          </Text>
        </View>
      </View>
      <View style={{ position: "absolute", left: 0, right: 0, top: "20%", alignItems: "center" }}>
        <TeamCrest color={team.color} name={team.name} size={width * 0.58} />
      </View>
      <LinearGradient colors={["transparent", "rgba(11,11,13,0.9)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: "46%" }} />
      <View style={{ position: "absolute", left: 10, right: 10, bottom: 10 }}>
        <Text allowFontScaling={false} style={{ fontFamily: fonts.body, fontSize: 12, lineHeight: 15, color: "rgba(245,245,240,0.75)" }}>
          Scuderia
        </Text>
        <Text allowFontScaling={false} numberOfLines={2} style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 22, color: "#f5f5f0", textTransform: "uppercase" }}>
          {team.name}
        </Text>
        <View style={{ marginTop: 6, flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" }}>
          <Text allowFontScaling={false} style={{ fontFamily: fonts.display, fontSize: 20, lineHeight: 24, color: points !== undefined && points < 0 ? "#ff6b6b" : "#f5f5f0" }}>
            {points !== undefined ? `${points} PT` : `${credits(team.price)} CR`}
          </Text>
          {points !== undefined ? (
            <Text allowFontScaling={false} style={{ fontFamily: fonts.body, fontSize: 11, color: "rgba(245,245,240,0.65)" }}>
              {credits(team.price)} cr
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}
