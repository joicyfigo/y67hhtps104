import { router } from "expo-router";
import { useState } from "react";
import { FlatList, RefreshControl, Text, View } from "react-native";

import { SegmentedControl } from "@/components/native";
import { Chevron, Chip, LoadFailed, PressRow, SeriesPlate, SkeletonRows } from "@/components/pw/Parts";
import { listEvents } from "@/lib/api.gen";
import { dateRange, dayAndMonth } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useTabPadding } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

type Scope = "upcoming" | "past";

export default function RacesScreen() {
  const [scope, setScope] = useState<Scope>("upcoming");
  const [seriesId, setSeriesId] = useState<string | null>(null);
  const api = useApi(() => listEvents(seriesId ? { scope, seriesId } : { scope }), `${scope}-${seriesId ?? "tutte"}`);
  const padding = useTabPadding();
  const colors = useThemeColors();
  const events = api.data?.events ?? [];

  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerStyle={{ ...readable, ...padding, paddingHorizontal: 20 }}
      data={events}
      keyExtractor={(event) => event.id}
      refreshControl={<RefreshControl refreshing={api.refreshing} onRefresh={api.refresh} tintColor={colors.primary} />}
      ListHeaderComponent={
        <View className="gap-inset pb-inset">
          <Text accessibilityRole="header" className="font-display text-[44px] uppercase leading-[52px] text-foreground">
            Gare
          </Text>
          <SegmentedControl
            options={[
              { label: "In arrivo", value: "upcoming" },
              { label: "Concluse", value: "past" },
            ]}
            value={scope}
            onChange={setScope}
          />
          <View className="flex-row gap-stack">
            <Chip label="Tutte" selected={seriesId === null} onPress={() => setSeriesId(null)} />
            <Chip label="Formula 1" selected={seriesId === "f1"} onPress={() => setSeriesId("f1")} />
            <Chip label="MotoGP" selected={seriesId === "motogp"} onPress={() => setSeriesId("motogp")} />
          </View>
          {api.loading ? <SkeletonRows count={6} height={72} /> : undefined}
          {api.failed ? <LoadFailed what="il calendario" onRetry={() => void api.reload()} /> : undefined}
        </View>
      }
      ListEmptyComponent={
        api.loading || api.failed ? undefined : (
          <Text className="font-body text-[17px] leading-[22px] text-muted-foreground">
            {scope === "upcoming"
              ? "Nessun evento in calendario per ora. Appena esce il prossimo, compare qui."
              : "Nessun evento concluso da mostrare."}
          </Text>
        )
      }
      ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
      renderItem={({ item }) => {
        const date = dayAndMonth(item.startsAt);
        const done = item.sessions.filter((s) => s.hasResults).length;
        return (
          <PressRow
            accessibilityLabel={`${item.name}, ${dateRange(item.startsAt, item.endsAt)}`}
            onPress={() => router.push({ pathname: "/evento/[id]", params: { id: item.id } })}
            className="min-h-[72px] flex-row items-center gap-item py-item"
          >
            <View className="w-[48px] items-center">
              <Text className="font-display text-[28px] leading-[30px] text-foreground">{date.day}</Text>
              <Text className="font-cond text-[13px] uppercase tracking-widest text-primary">{date.month}</Text>
            </View>
            <View className="flex-1 gap-inline">
              <Text numberOfLines={1} className="font-cond text-[20px] uppercase text-foreground">
                {item.name}
              </Text>
              <View className="flex-row items-center gap-stack">
                <SeriesPlate seriesId={item.seriesId} />
                <Text numberOfLines={1} className="flex-1 font-body text-[13px] text-muted-foreground">
                  {item.sessions.length === 0
                    ? item.circuit || item.countryName
                    : scope === "past"
                      ? `${done} sessioni con punti`
                      : `${item.sessions.length} sessioni · ${item.circuit}`}
                </Text>
              </View>
            </View>
            <Chevron />
          </PressRow>
        );
      }}
    />
  );
}
