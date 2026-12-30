import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { Chip, Icon } from "@/components/pw/Parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ApiError, createLeague, joinLeague } from "@/lib/api.gen";
import { useSession } from "@/lib/auth";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { SERIES_ORDER, seriesInfo } from "@/lib/series";
import { useThemeColors } from "@/lib/theme";

const COLORS = ["F5222D", "FF8A00", "FFD60A", "30D158", "32ADE6", "5E5CE6", "FF2D92", "E8E8E8"];
const COLOR_NAMES = ["Rosso", "Arancione", "Giallo", "Verde", "Azzurro", "Viola", "Rosa", "Bianco"];

type Mode = "crea" | "entra";

export default function NewLeagueScreen() {
  const params = useLocalSearchParams<{ modo?: string }>();
  const { session, loading } = useSession();
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [mode, setMode] = useState<Mode>(params.modo === "entra" ? "entra" : "crea");
  const [leagueName, setLeagueName] = useState("");
  const [code, setCode] = useState("");
  // The championship the league plays; null is a mixed league, open to all of them.
  const [seriesId, setSeriesId] = useState<string | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamColor, setTeamColor] = useState(COLORS[0] ?? "F5222D");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && !session) return <Redirect href="/accedi" />;

  const submit = async () => {
    setError(null);
    if (mode === "crea" && leagueName.trim().length < 2) return setError("Dai un nome alla lega.");
    if (mode === "entra" && code.trim().length < 4) return setError("Scrivi il codice che ti hanno mandato.");
    if (teamName.trim().length < 2) return setError("Dai un nome alla tua scuderia.");
    setBusy(true);
    try {
      const { id } =
        mode === "crea"
          ? await createLeague({ name: leagueName.trim(), teamName: teamName.trim(), teamColor, seriesId })
          : await joinLeague({ code: code.replace(/\s+/g, "").toUpperCase(), teamName: teamName.trim(), teamColor });
      success();
      router.replace({ pathname: "/lega/[id]", params: { id } });
    } catch (cause) {
      setError(cause instanceof ApiError && cause.status < 500 ? cause.message : "Qualcosa non ha funzionato. Riprova.");
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 20, paddingBottom: insets.bottom + 32 }}
      >
        <SegmentedControl
          options={[
            { label: "Crea una lega", value: "crea" },
            { label: "Ho un codice", value: "entra" },
          ]}
          value={mode}
          onChange={(next) => {
            setMode(next);
            setError(null);
          }}
        />
        <View className="mt-group gap-item">
          {mode === "crea" ? (
            <>
              <Text className="font-cond text-[17px] uppercase text-muted-foreground">Nome della lega</Text>
              <Input
                accessibilityLabel="Nome della lega"
                placeholder="Es. Bar Sport Racing"
                placeholderTextColor={colors.mutedForeground}
                value={leagueName}
                onChangeText={setLeagueName}
                maxLength={40}
              />
              <Text className="mt-inset font-cond text-[17px] uppercase text-muted-foreground">Campionato</Text>
              <View accessibilityRole="radiogroup" className="flex-row flex-wrap gap-stack">
                <Chip
                  label="Mista"
                  selected={seriesId === null}
                  onPress={() => {
                    tick();
                    setSeriesId(null);
                  }}
                />
                {SERIES_ORDER.map((series) => (
                  <Chip
                    key={series}
                    label={seriesInfo(series).name}
                    selected={seriesId === series}
                    onPress={() => {
                      tick();
                      setSeriesId(series);
                    }}
                  />
                ))}
              </View>
              <Text className="font-body text-[13px] leading-[18px] text-muted-foreground">
                {seriesId === null
                  ? "Mista: ognuno sceglie piloti e scuderia da qualsiasi campionato."
                  : `Solo ${seriesInfo(seriesId).name}: piloti e scuderia vengono da questo campionato. Non si cambia dopo.`}
              </Text>
            </>
          ) : (
            <>
              <Text className="font-cond text-[17px] uppercase text-muted-foreground">Codice invito</Text>
              <Input
                accessibilityLabel="Codice invito"
                placeholder="Es. K7M2QX"
                placeholderTextColor={colors.mutedForeground}
                value={code}
                onChangeText={setCode}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={12}
                className="font-display text-[24px] tracking-widest"
              />
            </>
          )}
          <Text className="mt-inset font-cond text-[17px] uppercase text-muted-foreground">La tua scuderia</Text>
          <Input
            accessibilityLabel="Nome della scuderia"
            placeholder="Es. Scuderia Tramonto"
            placeholderTextColor={colors.mutedForeground}
            value={teamName}
            onChangeText={setTeamName}
            maxLength={30}
          />
          <View className="mt-stack flex-row flex-wrap gap-stack">
            {COLORS.map((color, index) => (
              <Pressable
                key={color}
                accessibilityRole="radio"
                accessibilityState={{ selected: teamColor === color }}
                accessibilityLabel={COLOR_NAMES[index]}
                onPress={() => {
                  tick();
                  setTeamColor(color);
                }}
                className="h-[44px] w-[44px] items-center justify-center rounded-full active:opacity-70"
                style={{ backgroundColor: `#${color}` }}
              >
                {teamColor === color ? <Icon name="checkmark" size={20} color={index === 2 || index === 7 ? "#0b0b0d" : "#ffffff"} /> : null}
              </Pressable>
            ))}
          </View>
          {error ? <Text className="mt-stack font-bodymed text-[15px] text-destructive">{error}</Text> : null}
          <Button className="mt-inset" disabled={busy} onPress={() => void submit()}>
            {busy ? "Un attimo…" : mode === "crea" ? "Crea la lega" : "Entra nella lega"}
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
