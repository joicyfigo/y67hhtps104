import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DriverCard, HelmetArt } from "@/components/pw/FantasyCard";
import { Chip, Icon, LoadFailed, SkeletonRows } from "@/components/pw/Parts";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { ApiError, getLeague, listDrivers, saveRoster } from "@/lib/api.gen";
import { credits } from "@/lib/format";
import { success, tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { seriesInfo } from "@/lib/series";
import { fonts, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

const BAR = 132;

export default function MarketScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const api = useApi(async () => {
    const [market, league] = await Promise.all([listDrivers(), getLeague({ id })]);
    return { market, league };
  }, id);
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const toast = useToast();
  const [picked, setPicked] = useState<string[] | null>(null);
  const [captain, setCaptain] = useState<string | null>(null);
  const [seriesId, setSeriesId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const data = api.data;
  // The roster the person already has is where the choice starts.
  useEffect(() => {
    if (!data || picked !== null) return;
    setPicked(data.league.team.drivers.map((d) => d.id));
    setCaptain(data.league.team.drivers.find((d) => d.isCaptain)?.id ?? null);
  }, [data, picked]);

  const selected = picked ?? [];
  const budget = data?.market.budget ?? 100;
  const rosterSize = data?.market.rosterSize ?? 4;
  const all = useMemo(() => {
    if (!data) return [];
    // A driver already in the team stays listed even when no longer on the market.
    const listed = new Set(data.market.drivers.map((d) => d.id));
    return [...data.market.drivers, ...data.league.team.drivers.filter((d) => !listed.has(d.id))];
  }, [data]);
  const prices = new Map(all.map((d) => [d.id, d.price]));
  const spent = selected.reduce((sum, driverId) => sum + (prices.get(driverId) ?? 0), 0);
  const left = budget - spent;
  const shown = all.filter((d) => seriesId === null || d.seriesId === seriesId);

  const toggle = (driverId: string, price: number) => {
    setMessage(null);
    if (selected.includes(driverId)) {
      tick();
      setPicked(selected.filter((x) => x !== driverId));
      if (captain === driverId) setCaptain(null);
      return;
    }
    if (selected.length >= rosterSize) {
      setMessage(`Hai già ${rosterSize} piloti: togline uno per fare spazio.`);
      return;
    }
    if (price > left) {
      setMessage(`Ti mancano ${credits(price - left)} crediti per questo pilota.`);
      return;
    }
    tick();
    setPicked([...selected, driverId]);
    if (captain === null) setCaptain(driverId);
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await saveRoster({ id, driverIds: selected, captainId: captain });
      success();
      toast.show({ message: "Scuderia schierata. Semafori spenti!" });
      router.back();
    } catch (error) {
      setMessage(error instanceof ApiError && error.status < 500 ? error.message : "Non siamo riusciti a salvare. Riprova.");
      setSaving(false);
    }
  };

  return (
    <View className="flex-1 bg-background">
      <FlatList
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 12, paddingBottom: BAR + insets.bottom + 24 }}
        data={api.loading || api.failed ? [] : shown}
        keyExtractor={(driver) => driver.id}
        ListHeaderComponent={
          <View className="gap-item pb-stack">
            <Text className="font-body text-[15px] leading-[21px] text-muted-foreground">
              Scegli fino a {rosterSize} piloti con {budget} crediti. Il capitano raddoppia i suoi punti.
            </Text>
            {selected.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginHorizontal: -20 }}
                contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
              >
                {all
                  .filter((d) => selected.includes(d.id))
                  .map((d) => (
                    <DriverCard key={d.id} driver={d} captain={captain === d.id} width={128} />
                  ))}
              </ScrollView>
            ) : null}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginHorizontal: -20 }}
              contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
            >
              <Chip label="Tutti" selected={seriesId === null} onPress={() => setSeriesId(null)} />
              {(data?.market.series ?? []).map((series) => (
                <Chip key={series.id} label={series.name} selected={seriesId === series.id} onPress={() => setSeriesId(series.id)} />
              ))}
            </ScrollView>
            {api.loading ? <SkeletonRows count={7} height={60} /> : undefined}
            {api.failed ? <LoadFailed what="il mercato" onRetry={() => void api.reload()} /> : undefined}
          </View>
        }
        ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
        renderItem={({ item }) => {
          const isIn = selected.includes(item.id);
          const isCaptain = captain === item.id;
          const tooDear = !isIn && (item.price > left || selected.length >= rosterSize);
          return (
            <View className="min-h-[64px] flex-row items-center gap-stack">
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isIn }}
                accessibilityLabel={`${item.fullName}, ${credits(item.price)} crediti, ${item.seasonPoints} punti in stagione`}
                onPress={() => toggle(item.id, item.price)}
                className="min-h-[64px] flex-1 flex-row items-center gap-item active:opacity-70"
                style={{ opacity: tooDear ? 0.45 : 1 }}
              >
                <HelmetArt color={item.teamColor} seed={item.id} size={44} />
                <View className="flex-1">
                  <Text numberOfLines={1} className="font-bodysemi text-[17px] text-foreground">
                    {item.fullName}
                  </Text>
                  <Text numberOfLines={1} className="font-body text-[13px] text-muted-foreground">
                    {seriesInfo(item.seriesId).name} · {item.teamName} · {item.seasonPoints} pt
                  </Text>
                </View>
                <Text style={{ fontFamily: fonts.display, fontSize: 22, color: colors.foreground, fontVariant: ["tabular-nums"] }}>
                  {credits(item.price)}
                </Text>
                <View
                  className={cn("h-[28px] w-[28px] items-center justify-center rounded-full", isIn ? "bg-primary" : "bg-secondary")}
                >
                  <Icon name={isIn ? "checkmark" : "plus"} size={16} color={isIn ? colors.primaryForeground : colors.mutedForeground} />
                </View>
              </Pressable>
              {isIn ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isCaptain }}
                  accessibilityLabel={isCaptain ? `${item.fullName} è il capitano` : `Nomina ${item.fullName} capitano`}
                  onPress={() => {
                    tick();
                    setCaptain(item.id);
                  }}
                  className={cn(
                    "h-[44px] w-[44px] items-center justify-center rounded-control active:opacity-70",
                    isCaptain ? "bg-foreground" : "bg-secondary",
                  )}
                >
                  <Text className={cn("font-display text-[20px]", isCaptain ? "text-background" : "text-muted-foreground")}>C</Text>
                </Pressable>
              ) : null}
            </View>
          );
        }}
      />
      {data ? (
        <View
          className="absolute bottom-0 left-0 right-0 border-t-hairline border-border bg-card px-margin pt-item"
          style={{ paddingBottom: insets.bottom + 12 }}
        >
          <View style={readable} className="gap-item">
            {message ? <Text className="font-bodymed text-[15px] text-destructive">{message}</Text> : null}
            <View className="flex-row items-center gap-inset">
              <View className="flex-1">
                <View className="flex-row items-baseline gap-inline">
                  <Text
                    style={{ fontFamily: fonts.display, fontSize: 34, lineHeight: 38, color: left < 0 ? colors.destructive : colors.foreground, fontVariant: ["tabular-nums"] }}
                  >
                    {credits(left)}
                  </Text>
                  <Text className="font-cond text-[15px] uppercase text-muted-foreground">crediti rimasti</Text>
                </View>
                <Text className="font-body text-[13px] text-muted-foreground">
                  {selected.length}/{rosterSize} piloti
                </Text>
              </View>
              <Button className="px-group" disabled={saving || picked === null} onPress={() => void save()}>
                {saving ? "Salvo…" : "Schiera"}
              </Button>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}
