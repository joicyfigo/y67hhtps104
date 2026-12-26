import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { RefreshControl, ScrollView, Share, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SegmentedControl } from "@/components/native";
import { Icon, LoadFailed, NumberPlate, PressRow, SeriesPlate, SkeletonRows } from "@/components/pw/Parts";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { getLeague, leaveLeague } from "@/lib/api.gen";
import { credits, sessionTime, signed } from "@/lib/format";
import { tick } from "@/lib/haptics";
import { readable } from "@/lib/layout";
import { fonts, useThemeColors } from "@/lib/theme";
import { useApi } from "@/lib/use-api";
import { cn } from "@/lib/utils";

type View_ = "classifica" | "scuderia";

export default function LeagueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [view, setView] = useState<View_>("classifica");
  const [memberId, setMemberId] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const api = useApi(() => getLeague(memberId ? { id, memberId } : { id }), `${id}-${memberId ?? "io"}`);
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const toast = useToast();
  const league = api.data;

  const share = () => {
    if (!league) return;
    Share.share({
      message: `Entra nella mia lega "${league.name}" su PitWall, il fantasy di tutti i motori. Codice: ${league.code}`,
    }).catch(() => {});
  };

  const leave = async () => {
    setLeaving(true);
    try {
      await leaveLeague({ id });
      toast.show({ message: "Hai lasciato la lega" });
      router.back();
    } catch {
      toast.show({ message: "Non siamo riusciti a farti uscire. Riprova." });
      setLeaving(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32 }}
      refreshControl={<RefreshControl refreshing={api.refreshing} onRefresh={api.refresh} tintColor={colors.primary} />}
    >
      {!league && api.loading ? (
        <SkeletonRows count={6} height={64} />
      ) : api.failed || !league ? (
        <LoadFailed what="questa lega" onRetry={() => void api.reload()} />
      ) : (
        <>
          <Text accessibilityRole="header" className="font-display text-[40px] uppercase leading-[44px] text-foreground">
            {league.name}
          </Text>
          <PressRow
            accessibilityLabel={`Condividi il codice invito ${league.code.split("").join(" ")}`}
            onPress={share}
            className="mt-item min-h-[56px] flex-row items-center gap-item rounded-control bg-card px-inset"
          >
            <Text className="font-body text-[15px] text-muted-foreground">Codice invito</Text>
            <Text
              className="flex-1 text-foreground"
              style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 34, letterSpacing: 4 }}
            >
              {league.code}
            </Text>
            <Icon name="square.and.arrow.up" size={20} color={colors.primary} />
          </PressRow>

          <View className="mt-inset">
            <SegmentedControl
              options={[
                { label: "Classifica", value: "classifica" },
                { label: "Scuderia", value: "scuderia" },
              ]}
              value={view}
              onChange={setView}
            />
          </View>

          {view === "classifica" ? (
            <View className="mt-inset">
              {league.standings.map((row, index) => (
                <PressRow
                  key={row.memberId}
                  accessibilityLabel={`${index + 1}°, ${row.teamName} di ${row.displayName}, ${row.totalPoints} punti`}
                  onPress={() => {
                    tick();
                    setMemberId(row.isMe ? null : row.memberId);
                    setView("scuderia");
                  }}
                >
                  <View className={cn("min-h-[64px] flex-row items-center gap-item py-stack", row.isMe && "-mx-stack rounded-control bg-card px-stack")}>
                    <Text className={cn("w-[32px] text-center font-display text-[28px]", index === 0 ? "text-primary" : "text-foreground")}>
                      {index + 1}
                    </Text>
                    <View style={{ width: 5, height: 40, borderRadius: 3, backgroundColor: `#${row.teamColor}` }} />
                    <View className="flex-1">
                      <Text numberOfLines={1} className="font-cond text-[20px] uppercase text-foreground">
                        {row.teamName}
                      </Text>
                      <Text numberOfLines={1} className="font-body text-[13px] text-muted-foreground">
                        {row.displayName}
                        {row.isMe ? " · tu" : ""} · {row.driverCount}/{league.rosterSize} piloti
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 32, color: colors.foreground, fontVariant: ["tabular-nums"] }}>
                        {row.totalPoints}
                      </Text>
                      {row.lastPoints !== 0 ? (
                        <Text className={cn("font-bodymed text-[13px]", row.lastPoints > 0 ? "text-muted-foreground" : "text-destructive")}>
                          {signed(row.lastPoints)} ultimo GP
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  {index < league.standings.length - 1 && !row.isMe ? <View className="h-hairline bg-border" /> : null}
                </PressRow>
              ))}
              {league.standings.length === 1 ? (
                <View className="mt-inset gap-item rounded-card bg-card p-inset">
                  <Text className="font-body text-[15px] leading-[21px] text-muted-foreground">
                    Per ora corri da solo. Manda il codice agli amici: entrano dalla scheda Leghe con "Ho un codice".
                  </Text>
                  <Button variant="tinted" onPress={share}>
                    Invita gli amici
                  </Button>
                </View>
              ) : null}
            </View>
          ) : (
            <View className="mt-inset">
              <View className="flex-row items-center gap-item">
                <NumberPlate color={league.team.teamColor} label={league.team.teamName.slice(0, 2).toUpperCase()} size={52} />
                <View className="flex-1">
                  <Text numberOfLines={1} className="font-display text-[28px] uppercase leading-[32px] text-foreground">
                    {league.team.teamName}
                  </Text>
                  <Text className="font-body text-[13px] text-muted-foreground">
                    {league.team.isMine ? "La tua scuderia" : `di ${league.team.displayName}`} · {league.team.totalPoints} punti
                  </Text>
                </View>
              </View>

              <View className="mt-inset gap-stack">
                <View className="flex-row items-baseline justify-between">
                  <Text className="font-body text-[15px] text-muted-foreground">Budget speso</Text>
                  <Text className="font-cond text-[17px] text-foreground">
                    {credits(league.team.spent)} / {league.budget} crediti
                  </Text>
                </View>
                <View className="h-[8px] overflow-hidden rounded-full bg-secondary">
                  <View
                    className="h-[8px] rounded-full bg-primary"
                    style={{ width: `${Math.min(100, (league.team.spent / league.budget) * 100)}%` }}
                  />
                </View>
              </View>

              {league.team.drivers.length === 0 ? (
                <View className="mt-inset rounded-card bg-card p-inset">
                  <Text className="font-body text-[15px] leading-[21px] text-muted-foreground">
                    {league.team.isMine
                      ? "Il box è vuoto. Vai al mercato e scegli i tuoi piloti prima della prossima sessione."
                      : "Questa scuderia non ha ancora scelto i piloti."}
                  </Text>
                </View>
              ) : (
                <View className="mt-item">
                  {league.team.drivers.map((driver, index, all) => (
                    <View key={driver.id}>
                      <View
                        className="min-h-[60px] flex-row items-center gap-item py-stack"
                        accessible
                        accessibilityLabel={`${driver.fullName}${driver.isCaptain ? ", capitano" : ""}, ${driver.earned} punti`}
                      >
                        <NumberPlate color={driver.teamColor} label={driver.number !== null ? String(driver.number) : driver.shortCode} />
                        <View className="flex-1">
                          <View className="flex-row items-center gap-stack">
                            <Text numberOfLines={1} className="shrink font-bodysemi text-[17px] text-foreground">
                              {driver.fullName}
                            </Text>
                            {driver.isCaptain ? (
                              <View className="rounded-[6px] bg-primary px-[6px] py-[1px]">
                                <Text className="font-display text-[13px] text-primary-foreground">C ×2</Text>
                              </View>
                            ) : null}
                          </View>
                          <View className="mt-[2px] flex-row items-center gap-stack">
                            <SeriesPlate seriesId={driver.seriesId} />
                            <Text numberOfLines={1} className="flex-1 font-body text-[13px] text-muted-foreground">
                              {credits(driver.price)} crediti
                            </Text>
                          </View>
                        </View>
                        <Text className={cn("font-display text-[24px]", driver.earned < 0 ? "text-destructive" : "text-foreground")}>
                          {driver.earned}
                        </Text>
                      </View>
                      {index < all.length - 1 ? <View className="h-hairline bg-border" /> : null}
                    </View>
                  ))}
                </View>
              )}

              {league.team.isMine ? (
                <Button className="mt-inset" onPress={() => router.push({ pathname: "/mercato/[id]", params: { id } })}>
                  {league.team.drivers.length === 0 ? "Vai al mercato piloti" : "Cambia piloti"}
                </Button>
              ) : (
                <Button className="mt-inset" variant="tinted" onPress={() => setMemberId(null)}>
                  Torna alla tua scuderia
                </Button>
              )}

              {league.team.recent.length > 0 ? (
                <View className="mt-group">
                  <Text className="font-display text-[28px] uppercase leading-[34px] text-foreground">Ultime sessioni</Text>
                  <View className="mt-stack">
                    {league.team.recent.map((item, index, all) => (
                      <View key={item.sessionId}>
                        <View className="min-h-[52px] flex-row items-center gap-item py-stack">
                          <SeriesPlate seriesId={item.seriesId} />
                          <View className="flex-1">
                            <Text numberOfLines={1} className="font-cond text-[17px] uppercase text-foreground">
                              {item.sessionName} · {item.eventName}
                            </Text>
                            <Text className="font-body text-[13px] text-muted-foreground">{sessionTime(item.startsAt)}</Text>
                          </View>
                          <Text className={cn("font-display text-[22px]", item.points < 0 ? "text-destructive" : "text-foreground")}>
                            {signed(item.points)}
                          </Text>
                        </View>
                        {index < all.length - 1 ? <View className="h-hairline bg-border" /> : null}
                      </View>
                    ))}
                  </View>
                </View>
              ) : league.team.drivers.length > 0 ? (
                <Text className="mt-inset font-body text-[13px] leading-[18px] text-muted-foreground">
                  I punti arrivano da soli dopo ogni sessione che inizia da adesso in poi.
                </Text>
              ) : null}
            </View>
          )}

          <View className="mt-pause">
            {confirmLeave ? (
              <View className="gap-item">
                <Text className="text-center font-body text-[15px] leading-[21px] text-muted-foreground">
                  Uscendo perdi la scuderia e tutti i punti di questa lega. Non si può annullare.
                </Text>
                <View className="flex-row gap-item">
                  <Button className="flex-1" variant="tinted" onPress={() => setConfirmLeave(false)}>
                    Resta
                  </Button>
                  <Button className="flex-1 bg-destructive" disabled={leaving} onPress={() => void leave()}>
                    {leaving ? "Uscita…" : "Esci"}
                  </Button>
                </View>
              </View>
            ) : (
              <Button variant="ghost" onPress={() => setConfirmLeave(true)}>
                Esci dalla lega
              </Button>
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}
