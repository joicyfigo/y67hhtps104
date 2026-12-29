import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Podium } from "@/components/pw/Podium";
import { Chip, LoadFailed, NumberPlate, SeriesPlate, SkeletonRows } from "@/components/pw/Parts";
import { getEvent } from "@/lib/api.gen";
import { dateRange, sessionTime, signed } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const api = useApi(() => getEvent({ id }), id);
  const insets = useSafeAreaInsets();
  const [picked, setPicked] = useState<string | null>(null);
  const event = api.data;
  const sessions = event?.sessions ?? [];
  // Opens on the newest session that has a result, else the first to come.
  const fallback = [...sessions].reverse().find((s) => s.hasResults) ?? sessions[0];
  const session = sessions.find((s) => s.id === picked) ?? fallback;
  const top = (session?.results ?? []).filter((row) => row.classified && row.position !== null && row.position <= 3);

  return (
    <FlatList
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32 }}
      data={session?.results ?? []}
      keyExtractor={(row) => row.driverId}
      ListHeaderComponent={
        api.loading ? (
          <SkeletonRows count={7} height={56} />
        ) : api.failed || !event ? (
          <LoadFailed what="questo evento" onRetry={() => void api.reload()} />
        ) : (
          <View className="gap-item pb-item">
            <SeriesPlate seriesId={event.seriesId} />
            <Text accessibilityRole="header" className="font-display text-[40px] uppercase leading-[44px] text-foreground">
              {event.name}
            </Text>
            <Text className="font-body text-[15px] text-muted-foreground">
              {[event.circuit, event.countryName].filter(Boolean).join(" · ")} · {dateRange(event.startsAt, event.endsAt)}
            </Text>
            {sessions.length === 0 ? (
              <Text className="mt-inset font-body text-[17px] leading-[22px] text-muted-foreground">
                Gli orari delle sessioni non sono ancora usciti. Arrivano qui da soli.
              </Text>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginHorizontal: -20 }}
                contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingTop: 8 }}
              >
                {sessions.map((s) => (
                  <Chip key={s.id} label={s.name} selected={s.id === session?.id} onPress={() => setPicked(s.id)} />
                ))}
              </ScrollView>
            )}
            {session && top.length === 3 ? (
              <View className="mt-inset">
                <Podium
                  key={session.id}
                  places={top.map((row) => ({ position: row.position ?? 0, shortCode: row.shortCode, teamColor: row.teamColor, points: row.points }))}
                />
              </View>
            ) : null}
            {session ? (
              <View className="mt-stack flex-row items-end justify-between">
                <Text className="font-bodymed text-[15px] text-foreground">{sessionTime(session.startsAt)}</Text>
                {session.hasResults ? (
                  <Text className="font-cond text-[13px] uppercase tracking-widest text-muted-foreground">Punti fanta</Text>
                ) : null}
              </View>
            ) : null}
          </View>
        )
      }
      ListEmptyComponent={
        session && !api.loading ? (
          <View className="rounded-card bg-card p-inset">
            <Text className="font-body text-[15px] leading-[21px] text-muted-foreground">
              {Date.parse(session.startsAt) > Date.now()
                ? "Questa sessione non è ancora partita. I punti vengono assegnati in automatico poco dopo la bandiera a scacchi."
                : "I risultati sono in arrivo: i punti vengono assegnati in automatico appena la classifica è ufficiale."}
            </Text>
          </View>
        ) : undefined
      }
      ItemSeparatorComponent={() => <View className="h-hairline bg-border" />}
      renderItem={({ item }) => (
        <View
          className="min-h-[56px] flex-row items-center gap-item py-stack"
          accessible
          accessibilityLabel={`${item.classified && item.position ? `${item.position}°` : "Non classificato"}, ${item.fullName}, ${item.points} punti`}
        >
          <Text className="w-[32px] text-center font-display text-[22px] text-foreground">
            {item.classified && item.position ? item.position : "NC"}
          </Text>
          <NumberPlate color={item.teamColor} label={item.number !== null ? String(item.number) : item.shortCode} size={36} />
          <View className="flex-1">
            <Text numberOfLines={1} className="font-bodysemi text-[17px] text-foreground">
              {item.fullName}
            </Text>
            <Text numberOfLines={1} className="font-body text-[13px] text-muted-foreground">
              {item.teamName}
            </Text>
          </View>
          <Text
            className={cn(
              "font-display text-[22px]",
              item.points > 0 ? "text-foreground" : item.points < 0 ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {item.points === 0 ? "0" : signed(item.points)}
          </Text>
        </View>
      )}
    />
  );
}
