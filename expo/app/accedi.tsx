import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { StartLights } from "@/components/pw/StartLights";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authMessage, signIn, signUpWithName } from "@/lib/auth";
import { readable } from "@/lib/layout";
import { useThemeColors } from "@/lib/theme";

export default function SignInScreen() {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const [mode, setMode] = useState<"accedi" | "registrati">("accedi");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  const submit = async () => {
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return setError("Controlla l'indirizzo email.");
    if (password.length < 6) return setError("La password deve avere almeno 6 caratteri.");
    if (mode === "registrati" && name.trim().length < 2) return setError("Scrivi il nome che vedranno gli amici.");
    setBusy(true);
    try {
      if (mode === "accedi") {
        await signIn(cleanEmail, password);
        router.back();
      } else {
        const signedIn = await signUpWithName(cleanEmail, password, name.trim());
        if (signedIn) router.back();
        else setCheckEmail(true);
      }
    } catch (cause) {
      setError(authMessage(cause));
    } finally {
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
        <StartLights size={20} running={busy} lit={!busy} />
        {checkEmail ? (
          <View className="mt-group gap-inset">
            <Text className="font-display text-[40px] uppercase leading-[44px] text-foreground">Controlla la posta</Text>
            <Text className="font-body text-[17px] leading-[24px] text-muted-foreground">
              Ti abbiamo mandato un link a {email.trim().toLowerCase()}. Aprilo per confermare l'account, poi torna qui e accedi.
            </Text>
            <Button
              onPress={() => {
                setCheckEmail(false);
                setMode("accedi");
              }}
            >
              Ho confermato, accedi
            </Button>
          </View>
        ) : (
          <View className="mt-group gap-item">
            <Text accessibilityRole="header" className="font-display text-[40px] uppercase leading-[44px] text-foreground">
              {mode === "accedi" ? "Bentornato al box" : "Entra in griglia"}
            </Text>
            <Text className="mb-stack font-body text-[15px] leading-[21px] text-muted-foreground">
              {mode === "accedi"
                ? "Accedi per vedere le tue leghe e le tue scuderie."
                : "Crea l'account per fondare una lega o entrare in quella degli amici."}
            </Text>
            {mode === "registrati" ? (
              <Input
                accessibilityLabel="Nome visibile"
                placeholder="Nome che vedranno gli amici"
                placeholderTextColor={colors.mutedForeground}
                value={name}
                onChangeText={setName}
                autoComplete="name"
                textContentType="name"
                maxLength={40}
                returnKeyType="next"
              />
            ) : null}
            <Input
              accessibilityLabel="Email"
              placeholder="Email"
              placeholderTextColor={colors.mutedForeground}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
            />
            <Input
              accessibilityLabel="Password"
              placeholder="Password"
              placeholderTextColor={colors.mutedForeground}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === "accedi" ? "current-password" : "new-password"}
              textContentType={mode === "accedi" ? "password" : "newPassword"}
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
            />
            {error ? <Text className="font-bodymed text-[15px] text-destructive">{error}</Text> : null}
            <Button className="mt-stack" disabled={busy} onPress={() => void submit()}>
              {busy ? "Un attimo…" : mode === "accedi" ? "Accedi" : "Crea account"}
            </Button>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setMode(mode === "accedi" ? "registrati" : "accedi");
                setError(null);
              }}
              className="min-h-[44px] items-center justify-center active:opacity-60"
            >
              <Text className="font-bodysemi text-[15px] text-foreground">
                {mode === "accedi" ? "Non hai un account? Registrati" : "Hai già un account? Accedi"}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push("/privacy")}
              className="min-h-[44px] items-center justify-center active:opacity-60"
            >
              <Text className="font-body text-[13px] text-muted-foreground">Come usiamo i tuoi dati</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
