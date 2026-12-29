import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import Animated from "react-native-reanimated";

import { useNow } from "@/components/native";
import { Checker } from "@/components/pw/Checker";
import { GridScene } from "@/components/pw/GridScene";
import { Chevron, LoadFailed, NumberPlate, PressRow, SectionTitle, SeriesPlate, SkeletonRows } from "@/components/pw/Parts";
import { Podium } from "@/components/pw/Podium";
import { SiteBanner } from "@/components/pw/SiteBanner";
import { StartLights } from "@/components/pw/StartLights";
import { Ticker } from "@/components/pw/Ticker";
import { Button } from "@/components/ui/Button";
import { DisplayText } from "@/components/ui/DisplayText";
import { getPaddock, type GetPaddockOutput } from "@/lib/api.gen";
import { useSession } from "@/lib/auth";
import { countdownParts, sessionTime, signed } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useEntrance } from "@/lib/motion";
import { useTabPadding } from "@/lib/screen";
import { fonts, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";

const SERIES = ["Formula 1", "MotoGP", "Moto2", "Moto3", "NASCAR Cup", "Prove libere", "Qualifiche", "Sprint", "Gara", "Leghe private", "Punti automatici"];

function Countdown({ to }: { to: string }) {
  const now = useNow("second");
  const colors = useThemeColors();
  const parts = countdownParts(to, now.getTime());
  const cells: [number, string][] = [
    [parts.days, "giorni"],
    [parts.hours, "ore"],
    [parts.minutes, "min"],
    [parts.seconds, "sec"],
  ];
  return (
    <View
      className="flex-row gap-item"
      accessibilityLabel={`Mancano ${parts.days} giorni, ${parts.hours} ore e ${parts.minutes} minuti`}
    >
      {cells.map(([value, unit]) => (
        <View key={unit} className="flex-1 rounded-control bg-card py-item" style={{ alignItems: "center" }}>
          <Text
            style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 52, color: colors.primary, fontVariant: ["tabular-nums"] }}
          >
            {String(value).padStart(2, "0")}
          </Text>
          <Text className="font-cond text-[13px] uppercase tracking-widest text-muted-foreground">{unit}</Text>
        </View>
      ))}
    </View>
  );
}

function Hero({ data }: { data: GetPaddockOutput }) {
  const next = data.upcoming[0];
  const event = data.nextEvent;
  if (next) {
    return (
      <PressRow
        accessibilityLabel={`${next.name}, ${next.eventName}`}
        onPress={() => router.push({ pathname: "/evento/[id]", params: { id: next.eventId } })}
        className="gap-item"
      >
        <View className="flex-row items-center gap-stack">
          <SeriesPlate seriesId={next.seriesId} />
          <Text numberOfLines={1} className="flex-1 font-bodymed text-[15px] text-muted-foreground">
            {next.eventName}
          </Text>
        </View>
        <DisplayText size={64} family={fonts.display} weight="800" fit style={{ lineHeight: 72 }} className="text-foreground">
          {next.name.toUpperCase()}
        </DisplayText>
        <Countdown to={next.startsAt} />
        <Text className="font-body text-[15px] text-muted-foreground">
          {sessionTime(next.startsAt)} · {next.circuit}
        </Text>
      </PressRow>
    );
  }
  if (event) {
    return (
      <PressRow
        accessibilityLabel={event.name}
        onPress={() => router.push({ pathname: "/evento/[id]", params: { id: event.id } })}
        className="gap-item"
      >
        <View className="flex-row items-center gap-stack">
          <SeriesPlate seriesId={event.seriesId} />
          <Text numberOfLines={1} className="flex-1 font-bodymed text-[15px] text-muted-foreground">
            Si riparte da {event.circuit || event.countryName}
          </Text>
        </View>
        <DisplayText size={64} family={fonts.display} weight="800" fit style={{ lineHeight: 72 }} className="text-foreground">
          {event.name.toUpperCase()}
        </DisplayText>
        <Countdown to={event.startsAt} />
        <Text className="font-body text-[15px] text-muted-foreground">
          Gli orari delle sessioni arrivano da soli appena vengono pubblicati.
        </Text>
      </PressRow>
    );
  }
  return (
    <View className="gap-stack">
      <Text className="font-display text-[44px] uppercase leading-[52px] text-foreground">Motori spenti</Text>
      <Text className="font-body text-[17px] leading-[22px] text-muted-foreground">
        Il prossimo calendario non è ancora uscito. Comparirà qui da solo.
      </Text>
    </View>
  );
}

export default function PaddockScreen() {
  const { session } = useSession();
  const api = useApi(getPaddock, session?.user.id ?? "ospite");
  const padding = useTabPadding();
  const colors = useThemeColors();
  const enter = useEntrance("paddock");
  const data = api.data;

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ ...readable, ...padding }}
      refreshControl={<RefreshControl refreshing={api.refreshing} onRefresh={api.refresh} tintColor={colors.primary} />}
    >
      <View className="flex-row items-center justify-between px-margin">
        <StartLights size={22} running={api.loading} />
        <View className="flex-row">
          <Text className="font-display text-[20px] text-foreground">PIT</Text>
          <Text className="font-display text-[20px] text-primary">WALL</Text>
        </View>
      </View>

      {/* The grid at night: drag sideways to walk round the car. */}
      <View className="mt-item">
        <GridScene style={{ width: "100%", height: 260 }} />
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(11,11,13,0)", colors.background]}
          style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 72 }}
        />
      </View>

      {api.loading ? (
        <View className="mt-item px-margin">
          <SkeletonRows count={4} height={84} />
        </View>
      ) : api.failed || !data ? (
        <View className="mt-group px-margin">
          <LoadFailed what="il paddock" onRetry={() => void api.reload()} />
        </View>
      ) : (
        <>
          <Animated.View entering={enter(0)}>
            <View className="px-margin">
              <Hero data={data} />
            </View>
          </Animated.View>

          <View className="mt-group">
            <Ticker items={SERIES} />
            <View className="mt-stack">
              <Checker cell={6} opacity={0.5} />
            </View>
          </View>

          <Animated.View entering={enter(1)}>
            <View className="mt-group gap-item px-margin">
            <SectionTitle
              action={data.leagues.length > 0 ? { label: "Tutte", onPress: () => router.push("/leghe") } : undefined}
            >
              Le tue scuderie
            </SectionTitle>
            {data.leagues.length === 0 ? (
              <View className="gap-item rounded-card bg-card p-inset">
                <Text className="font-body text-[17px] leading-[22px] text-foreground">
                  Crea una lega privata, invita gli amici con un codice e schiera 4 piloti e una scuderia con 100 crediti.
                </Text>
                <Button onPress={() => router.push(data.signedIn ? "/nuova-lega" : "/accedi")}>
                  {data.signedIn ? "Crea o entra in una lega" : "Accedi per giocare"}
                </Button>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={{ marginHorizontal: -20 }}
                contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
              >
                {data.leagues.map((league) => (
                  <PressRow
                    key={league.id}
                    accessibilityLabel={`${league.teamName}, lega ${league.name}, posizione ${league.rank}, ${league.points} punti`}
                    onPress={() => router.push({ pathname: "/lega/[id]", params: { id: league.id } })}
                    className="w-[236px] gap-item rounded-card bg-card p-inset"
                  >
                    <View className="flex-row items-center gap-item">
                      <NumberPlate color={league.teamColor} label={`P${league.rank}`} />
                      <View className="flex-1">
                        <Text numberOfLines={1} className="font-cond text-[20px] uppercase text-foreground">
                          {league.teamName}
                        </Text>
                        <Text numberOfLines={1} className="font-body text-[13px] text-muted-foreground">
                          {league.name} · {league.memberCount} {league.memberCount === 1 ? "scuderia" : "scuderie"}
                        </Text>
                      </View>
                    </View>
                    <View className="flex-row items-baseline gap-inline">
                      <Text style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 50, color: colors.foreground }}>
                        {league.points}
                      </Text>
                      <Text className="font-cond text-[15px] uppercase text-muted-foreground">punti</Text>
                    </View>
                  </PressRow>
                ))}
              </ScrollView>
            )}
          </View>
          </Animated.View>

          {data.latest.length > 0 ? (
            <View className="mt-group gap-item px-margin">
              <SectionTitle action={{ label: "Calendario", onPress: () => router.push("/gare") }}>Ultimi risultati</SectionTitle>
              <View>
                {data.latest.map((result, index) => (
                  <PressRow
                    key={result.id}
                    accessibilityLabel={`${result.name}, ${result.eventName}`}
                    onPress={() => router.push({ pathname: "/evento/[id]", params: { id: result.eventId } })}
                  >
                    <View className="gap-stack py-item">
                      <View className="flex-row items-center gap-stack">
                        <SeriesPlate seriesId={result.seriesId} />
                        <Text numberOfLines={1} className="flex-1 font-cond text-[17px] uppercase text-foreground">
                          {result.name} · {result.eventName}
                        </Text>
                        <Chevron />
                      </View>
                      {index === 0 && result.podium.length === 3 ? (
                        <Podium places={result.podium} />
                      ) : (
                      <View className="flex-row gap-stack">
                        {result.podium.map((place) => (
                          <View key={place.position} className="flex-1 flex-row items-center gap-stack rounded-control bg-card p-stack">
                            <View style={{ width: 4, height: 28, borderRadius: 2, backgroundColor: `#${place.teamColor}` }} />
                            <View className="flex-1">
                              <Text className="font-display text-[17px] text-foreground">
                                {place.position}. {place.shortCode}
                              </Text>
                              <Text className="font-body text-[13px] text-muted-foreground">{signed(place.points)} pt</Text>
                            </View>
                          </View>
                        ))}
                      </View>
                      )}
                    </View>
                    {index < data.latest.length - 1 ? <View className="h-hairline bg-border" /> : null}
                  </PressRow>
                ))}
              </View>
            </View>
          ) : null}

          <View className="mt-group px-margin">
            <SiteBanner url={data.siteUrl} />
          </View>

          {data.upcoming.length > 1 ? (
            <View className="mt-group gap-stack px-margin">
              <SectionTitle>In arrivo</SectionTitle>
              <View>
                {data.upcoming.slice(1).map((item, index, all) => (
                  <PressRow
                    key={item.id}
                    accessibilityLabel={`${item.name}, ${item.eventName}, ${sessionTime(item.startsAt)}`}
                    onPress={() => router.push({ pathname: "/evento/[id]", params: { id: item.eventId } })}
                  >
                    <View className="min-h-[60px] flex-row items-center gap-item py-stack">
                      <SeriesPlate seriesId={item.seriesId} />
                      <View className="flex-1">
                        <Text numberOfLines={1} className="font-cond text-[19px] uppercase text-foreground">
                          {item.name}
                        </Text>
                        <Text numberOfLines={1} className="font-body text-[13px] text-muted-foreground">
                          {item.eventName}
                        </Text>
                      </View>
                      <Text className="font-bodymed text-[13px] text-muted-foreground">{sessionTime(item.startsAt)}</Text>
                    </View>
                    {index < all.length - 1 ? <View className="h-hairline bg-border" /> : null}
                  </PressRow>
                ))}
              </View>
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
