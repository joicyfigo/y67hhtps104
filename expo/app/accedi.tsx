import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { SvgXml } from "react-native-svg";

import { StartLights } from "@/components/pw/StartLights";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { authMessage, resendConfirmation, signIn, signInWithGoogle, signUpWithName } from "@/lib/auth";
import { readable } from "@/lib/layout";
import { fonts, useThemeColors } from "@/lib/theme";

// Google's own mark: its four colours and shape stay as they are.
const GOOGLE_G =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>';

const HERO = 300;

/** The first screen of the app: nobody gets past it without an account. Signing in swaps it for the Paddock. */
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
  const [resent, setResent] = useState<"no" | "sending" | "sent" | "failed">("no");

  const cleanEmail = email.trim().toLowerCase();

  const submit = async () => {
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return setError("Controlla l'indirizzo email.");
    if (password.length < 6) return setError("La password deve avere almeno 6 caratteri.");
    if (mode === "registrati" && name.trim().length < 2) return setError("Scrivi il nome che vedranno gli amici.");
    setBusy(true);
    try {
      if (mode === "accedi") {
        await signIn(cleanEmail, password);
      } else {
        const signedIn = await signUpWithName(cleanEmail, password, name.trim());
        if (!signedIn) {
          setResent("no");
          setCheckEmail(true);
        }
      }
    } catch (cause) {
      const message = authMessage(cause);
      setError(message);
      // An address that already has an account: the form turns to signing in.
      if (message.startsWith("Esiste già")) setMode("accedi");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch {
      setError("L'accesso con Google non è riuscito. Riprova.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    setResent("sending");
    try {
      await resendConfirmation(cleanEmail);
      setResent("sent");
    } catch {
      setResent("failed");
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <ScrollView className="flex-1 bg-background" keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={{ height: HERO + insets.top }}>
          <Image
            source={require("../assets/pitwall-night.jpg")}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            accessible={false}
          />
          <LinearGradient colors={["rgba(11,11,13,0.35)", "rgba(11,11,13,0.1)", colors.background]} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          <View style={{ position: "absolute", left: 20, right: 20, bottom: 4 }}>
            <StartLights size={18} running={busy} lit={!busy} />
            <Text
              accessibilityRole="header"
              allowFontScaling={false}
              style={{ marginTop: 12, fontFamily: fonts.display, fontSize: 68, lineHeight: 70, color: colors.foreground }}
            >
              PITWALL
            </Text>
            <Text className="font-cond text-[20px] uppercase text-muted-foreground">Il fantasy di tutti i motori</Text>
          </View>
        </View>

        <View style={{ ...readable, paddingHorizontal: 20, paddingTop: 24 }}>
          {checkEmail ? (
            <View className="gap-inset">
              <Text className="font-display text-[34px] uppercase leading-[38px] text-foreground">Controlla la posta</Text>
              <Text className="font-body text-[17px] leading-[24px] text-muted-foreground">
                Ti abbiamo mandato un link a {cleanEmail}. Aprilo per confermare l'account, poi torna qui e accedi. Se non lo vedi, guarda
                anche nella posta indesiderata.
              </Text>
              <Button
                onPress={() => {
                  setCheckEmail(false);
                  setMode("accedi");
                }}
              >
                Ho confermato, accedi
              </Button>
              <Button variant="tinted" disabled={resent === "sending" || resent === "sent"} onPress={() => void resend()}>
                {resent === "sending" ? "Invio…" : resent === "sent" ? "Email inviata di nuovo" : "Rimanda l'email"}
              </Button>
              {resent === "failed" ? (
                <Text className="font-bodymed text-[15px] text-destructive">Non siamo riusciti a rimandarla. Riprova tra un minuto.</Text>
              ) : null}
            </View>
          ) : (
            <View className="gap-item">
              <Text className="font-display text-[34px] uppercase leading-[38px] text-foreground">
                {mode === "accedi" ? "Bentornato al box" : "Entra in griglia"}
              </Text>
              <Text className="mb-stack font-body text-[15px] leading-[21px] text-muted-foreground">
                {mode === "accedi"
                  ? "Accedi per vedere le tue leghe e le tue scuderie."
                  : "Crea l'account per fondare una lega o entrare in quella degli amici."}
              </Text>

              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={() => void google()}
                className="min-h-[50px] flex-row items-center justify-center rounded-control active:opacity-70"
                style={{
                  backgroundColor: "#131314",
                  borderWidth: 1,
                  borderColor: "#8E918F",
                  paddingHorizontal: Platform.OS === "ios" ? 16 : 12,
                  gap: Platform.OS === "ios" ? 12 : 10,
                  opacity: busy ? 0.6 : 1,
                }}
              >
                <View accessible={false}>
                  <SvgXml xml={GOOGLE_G} width={18} height={18} />
                </View>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: "#E3E3E3" }}>Continua con Google</Text>
              </Pressable>

              <View className="my-stack flex-row items-center gap-item">
                <View className="h-hairline flex-1 bg-border" />
                <Text className="font-cond text-[15px] uppercase text-muted-foreground">oppure con l'email</Text>
                <View className="h-hairline flex-1 bg-border" />
              </View>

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
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
