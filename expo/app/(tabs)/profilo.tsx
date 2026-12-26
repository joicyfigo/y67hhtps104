import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native";
import type { SFSymbol } from "sf-symbols-typescript";

import { Chevron, Icon, PressRow } from "@/components/pw/Parts";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { deleteAccount, getProfile, updateProfile } from "@/lib/api.gen";
import { signOut, useSession } from "@/lib/auth";
import { readable } from "@/lib/layout";
import { useTabPadding } from "@/lib/screen";
import { useThemeColors } from "@/lib/theme";

function LinkRow({ icon, label, onPress, last }: { icon: SFSymbol; label: string; onPress: () => void; last?: boolean }) {
  return (
    <PressRow onPress={onPress} accessibilityLabel={label}>
      <View className="min-h-[52px] flex-row items-center gap-item px-inset">
        <Icon name={icon} size={20} />
        <Text className="flex-1 font-body text-[17px] text-foreground">{label}</Text>
        <Chevron />
      </View>
      {last ? null : <View className="ml-[48px] h-hairline bg-border" />}
    </PressRow>
  );
}

export default function ProfileScreen() {
  const { session, loading } = useSession();
  const padding = useTabPadding();
  const colors = useThemeColors();
  const toast = useToast();
  const [name, setName] = useState("");
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;
    let live = true;
    getProfile()
      .then((profile) => {
        if (!live) return;
        setName(profile.displayName);
        setSaved(profile.displayName);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [userId]);

  const saveName = async () => {
    if (name.trim().length < 2) return toast.show({ message: "Il nome deve avere almeno 2 caratteri" });
    setBusy(true);
    try {
      const profile = await updateProfile({ displayName: name.trim() });
      setSaved(profile.displayName);
      setName(profile.displayName);
      toast.show({ message: "Nome aggiornato" });
    } catch {
      toast.show({ message: "Non siamo riusciti a salvare il nome" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteAccount();
      await signOut();
      setConfirmDelete(false);
      toast.show({ message: "Account cancellato" });
    } catch {
      toast.show({ message: "Non siamo riusciti a cancellare l'account. Riprova." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView
        className="flex-1 bg-background"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...readable, ...padding, paddingHorizontal: 20 }}
      >
        <Text accessibilityRole="header" className="font-display text-[44px] uppercase leading-[52px] text-foreground">
          Profilo
        </Text>

        {loading ? null : session ? (
          <View className="mt-inset gap-item">
            <Text className="font-cond text-[17px] uppercase text-muted-foreground">Nome visibile agli amici</Text>
            <Input
              accessibilityLabel="Nome visibile"
              value={name}
              onChangeText={setName}
              maxLength={40}
              placeholder="Il tuo nome"
              placeholderTextColor={colors.mutedForeground}
            />
            {name.trim() !== saved && name.trim().length > 0 ? (
              <Button disabled={busy} onPress={() => void saveName()}>
                Salva nome
              </Button>
            ) : null}
            <Text className="font-body text-[13px] text-muted-foreground">Accesso con {session.user.email}</Text>
          </View>
        ) : (
          <View className="mt-inset gap-item rounded-card bg-card p-inset">
            <Text className="font-body text-[17px] leading-[22px] text-foreground">
              Notizie, calendario e risultati sono aperti a tutti. Per le leghe serve un account.
            </Text>
            <Button onPress={() => router.push("/accedi")}>Accedi o registrati</Button>
          </View>
        )}

        <View className="mt-group overflow-hidden rounded-card bg-card">
          <LinkRow icon="book" label="Regolamento e punti" onPress={() => router.push("/regole")} />
          <LinkRow
            icon="globe"
            label="Sito del progetto PitWall"
            onPress={() => {
              WebBrowser.openBrowserAsync("https://pitwall.my.canva.site").catch(() => {});
            }}
          />
          <LinkRow icon="lock" label="Privacy e dati" onPress={() => router.push("/privacy")} last />
        </View>

        {session ? (
          <View className="mt-group gap-item">
            <Button variant="tinted" onPress={() => void signOut()}>
              Esci
            </Button>
            {confirmDelete ? (
              <View className="gap-item rounded-card bg-card p-inset">
                <Text className="font-body text-[15px] leading-[21px] text-foreground">
                  Cancelli per sempre l'account, le tue scuderie e i tuoi punti. Non si può annullare.
                </Text>
                <View className="flex-row gap-item">
                  <Button className="flex-1" variant="tinted" onPress={() => setConfirmDelete(false)}>
                    Annulla
                  </Button>
                  <Button className="flex-1 bg-destructive" disabled={busy} onPress={() => void remove()}>
                    {busy ? "Cancello…" : "Cancella"}
                  </Button>
                </View>
              </View>
            ) : (
              <Button variant="ghost" onPress={() => setConfirmDelete(true)}>
                Cancella account
              </Button>
            )}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
