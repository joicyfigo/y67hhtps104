import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LoadFailed, SkeletonRows } from "@/components/pw/Parts";
import { StartLights } from "@/components/pw/StartLights";
import { getRules } from "@/lib/api.gen";
import { KIND_LABELS, signed } from "@/lib/format";
import { readable } from "@/lib/layout";
import { useApi } from "@/lib/use-api";

const KIND_TITLES: Record<string, string> = {
  practice: "Prove libere",
  qualifying: "Qualifiche",
  sprint: "Sprint",
  race: "Gara",
};

export default function RulesScreen() {
  const api = useApi(getRules, "regole");
  const insets = useSafeAreaInsets();
  const rules = api.data;
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32 }}
    >
      <StartLights size={18} />
      <Text accessibilityRole="header" className="mt-inset font-display text-[40px] uppercase leading-[44px] text-foreground">
        Tre mosse. Poi si corre.
      </Text>
      {api.loading ? (
        <View className="mt-group">
          <SkeletonRows count={5} height={72} />
        </View>
      ) : api.failed || !rules ? (
        <LoadFailed what="il regolamento" onRetry={() => void api.reload()} />
      ) : (
        <>
          <View className="mt-group gap-inset">
            {[
              ["1", "Crea la scuderia", "Dai un nome e un colore alla tua squadra, crea una lega privata e invita gli amici con il codice."],
              [
                "2",
                "Schiera i piloti",
                `Hai ${rules.budget} crediti per ${rules.rosterSize} piloti e una scuderia. Nelle leghe di un solo campionato vengono tutti da lì; in quelle miste anche da serie diverse. Scegli un capitano: i suoi punti valgono ${rules.captainMultiplier} volte.`,
              ],
              [
                "3",
                "Punti a ogni sessione",
                "Non solo la gara: anche prove libere, qualifiche e sprint danno punti. Il calcolo è automatico, pochi minuti dopo la fine.",
              ],
            ].map(([step, title, body]) => (
              <View key={step} className="flex-row gap-inset">
                <Text className="w-[32px] font-display text-[44px] leading-[48px] text-primary">{step}</Text>
                <View className="flex-1 gap-inline">
                  <Text className="font-cond text-[22px] uppercase text-foreground">{title}</Text>
                  <Text className="font-body text-[15px] leading-[21px] text-muted-foreground">{body}</Text>
                </View>
              </View>
            ))}
          </View>

          <Text className="mt-group font-display text-[28px] uppercase leading-[34px] text-foreground">Tabella punti</Text>
          <View className="mt-item gap-item">
            {rules.sessions.map((session) => (
              <View key={session.kind} className="gap-stack rounded-card bg-card p-inset">
                <View className="flex-row items-baseline justify-between">
                  <Text className="font-cond text-[20px] uppercase text-foreground">
                    {KIND_TITLES[session.kind] ?? KIND_LABELS[session.kind] ?? "Sessione"}
                  </Text>
                  <Text className="font-body text-[13px] text-muted-foreground">
                    {session.retirement < 0 ? `Ritiro ${signed(session.retirement)}` : "Nessuna penalità"}
                  </Text>
                </View>
                <View className="flex-row flex-wrap gap-stack">
                  {session.points.map((points, index) => (
                    <View key={index} className="min-w-[44px] items-center rounded-[8px] bg-secondary px-stack py-inline">
                      <Text className="font-body text-[11px] text-muted-foreground">{index + 1}°</Text>
                      <Text className="font-display text-[20px] text-foreground">{points}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>

          <Text className="mt-group font-display text-[28px] uppercase leading-[34px] text-foreground">Mercato</Text>
          <Text className="mt-stack font-body text-[15px] leading-[21px] text-muted-foreground">
            Puoi cambiare piloti e capitano quando vuoi. Un pilota porta punti solo per le sessioni che iniziano dopo che lo hai
            preso, e il capitano raddoppia solo da quando lo hai nominato. I prezzi si aggiornano da soli dopo ogni sessione, in base
            ai punti della stagione.
          </Text>
        </>
      )}
    </ScrollView>
  );
}
