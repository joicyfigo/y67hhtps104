import { ScrollView, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { readable } from "@/lib/layout";

const SECTIONS: [string, string][] = [
  [
    "Cosa raccogliamo",
    "Per giocare ti chiediamo un indirizzo email, una password e un nome visibile. Salviamo anche quello che crei nell'app: le leghe, il nome e il colore della tua scuderia, i piloti che scegli e i punti che ottieni.",
  ],
  [
    "A cosa serve",
    "Usiamo questi dati solo per farti accedere, mostrare le classifiche ai membri delle tue leghe e calcolare i punti. Non vendiamo i tuoi dati e non li usiamo per pubblicità.",
  ],
  [
    "Chi vede cosa",
    "Il tuo nome visibile, la tua scuderia e i tuoi punti sono visibili solo agli altri membri delle leghe in cui sei. La tua email non viene mostrata a nessuno.",
  ],
  [
    "Notizie e risultati",
    "Le notizie e i risultati arrivano da fonti pubbliche di motorsport. Quando apri una notizia, la leggi sul sito della testata, che ha le sue regole sulla privacy.",
  ],
  [
    "Cancellare l'account",
    "Puoi cancellare l'account quando vuoi dalla scheda Profilo. Con l'account vengono eliminati il profilo, le scuderie e i punti. L'operazione è definitiva.",
  ],
];

export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ ...readable, paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 32 }}
    >
      <Text accessibilityRole="header" className="font-display text-[40px] uppercase leading-[44px] text-foreground">
        I tuoi dati
      </Text>
      {SECTIONS.map(([title, body]) => (
        <Text key={title} className="mt-group font-body text-[15px] leading-[22px] text-muted-foreground">
          <Text className="font-cond text-[20px] uppercase text-foreground">
            {title}
            {"\n"}
          </Text>
          {body}
        </Text>
      ))}
    </ScrollView>
  );
}
