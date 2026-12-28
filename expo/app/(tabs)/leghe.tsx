import { router } from "expo-router";
import { FlatList, RefreshControl, Text, View } from "react-native";

import { Chevron, LoadFailed, NumberPlate, PressRow, SkeletonRows } from "@/components/pw/Parts";
import { StartLights } from "@/components/pw/StartLights";
import { Button } from "@/components/ui/Button";
import { listMyLeagues } from "@/lib/api.gen";
import { useSession } from "@/lib/auth";
import { readable } from "@/lib/layout";
import { useTabPadding } from "@/lib/screen";
import { fonts, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

function Title() {
  return (
    <Text accessibilityRole="header" className="font-display text-[44px] uppercase leading-[52px] text-foreground">
      Leghe
    </Text>
  );
}

function SignedOut() {
  const padding = useTabPadding();
  return (
    <View className="flex-1 bg-background px-margin" style={{ ...readable, ...padding }}>
      <Title />
      <View className="mt-group gap-inset">
        <StartLights size={20} lit />
        <Text className="font-display text-[34px] uppercase leading-[40px] text-foreground">Sfida i tuoi amici</Text>
        <Text className="font-body text-[17px] leading-[24px] text-muted-foreground">
          Crea una lega privata, condividi il codice e scegli 4 piloti e una scuderia. I punti arrivano da soli dopo ogni sessione: prove
          libere, qualifiche, sprint e gara.
        </Text>
        <Button onPress={() => router.push("/accedi")}>Accedi o registrati</Button>
        <Button variant="tinted" onPress={() => router.push("/regole")}>
          Come si gioca
        </Button>
      </View>
    </View>
  );
}

function Leagues() {
  const api = useApi(listMyLeagues, "leghe");
  const padding = useTabPadding();
  const colors = useThemeColors();
  const leagues = api.data?.leagues ?? [];
  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerStyle={{ ...readable, ...padding, paddingHorizontal: 20 }}
      data={leagues}
      keyExtractor={(league) => league.id}
      refreshControl={<RefreshControl refreshing={api.refreshing} onRefresh={api.refresh} tintColor={colors.primary} />}
      ListHeaderComponent={
        <View className="mb-inset gap-inset">
          <Title />
          <View className="flex-row gap-item">
            <Button className="flex-1" onPress={() => router.push({ pathname: "/nuova-lega", params: { modo: "crea" } })}>
              Crea lega
            </Button>
            <Button
              className="flex-1"
              variant="tinted"
              onPress={() => router.push({ pathname: "/nuova-lega", params: { modo: "entra" } })}
            >
              Ho un codice
            </Button>
          </View>
          {api.loading ? <SkeletonRows count={3} height={92} /> : undefined}
          {api.failed ? <LoadFailed what="le tue leghe" onRetry={() => void api.reload()} /> : undefined}
        </View>
      }
      ListEmptyComponent={
        api.loading || api.failed ? undefined : (
          <View className="gap-stack rounded-card bg-card p-inset">
            <Text className="font-cond text-[22px] uppercase text-foreground">Nessuna lega, per ora</Text>
            <Text className="font-body text-[15px] leading-[21px] text-muted-foreground">
              Creane una e manda il codice agli amici, oppure entra con il codice che ti hanno dato.
            </Text>
          </View>
        )
      }
      ItemSeparatorComponent={() => <View className="h-item" />}
      renderItem={({ item }) => (
        <PressRow
          accessibilityLabel={`Lega ${item.name}, scuderia ${item.teamName}, posizione ${item.rank} su ${item.memberCount}, ${item.points} punti`}
          onPress={() => router.push({ pathname: "/lega/[id]", params: { id: item.id } })}
          className="flex-row items-center gap-item rounded-card bg-card p-inset"
        >
          <NumberPlate color={item.teamColor} label={`P${item.rank}`} size={52} />
          <View className="flex-1">
            <Text numberOfLines={1} className="font-cond text-[22px] uppercase text-foreground">
              {item.name}
            </Text>
            <Text numberOfLines={1} className="font-body text-[15px] text-muted-foreground">
              {item.teamName} · {item.memberCount} {item.memberCount === 1 ? "scuderia" : "scuderie"}
            </Text>
          </View>
          <View className="items-end">
            <Text style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 32, color: colors.foreground }}>{item.points}</Text>
            <Text className="font-cond text-[13px] uppercase text-muted-foreground">punti</Text>
          </View>
          <Chevron />
        </PressRow>
      )}
    />
  );
}

export default function LeagueTab() {
  const { session, loading } = useSession();
  if (loading) return <View className="flex-1 bg-background" />;
  return session ? <Leagues /> : <SignedOut />;
}
