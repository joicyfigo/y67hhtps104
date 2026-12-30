import { lovable, NativeSignInError } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

export { signIn, signOut, useSession } from "./supabase-auth";

/** Creates the account with the name friends will see. Returns false when the email still has to be confirmed. */
export async function signUpWithName(email: string, password: string, displayName: string): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) throw error;
  // An address that already has an account comes back as a user with no identities, and no email is sent.
  if (data.user && data.user.identities && data.user.identities.length === 0) throw new Error("already registered");
  return data.session !== null;
}

/** Sends the confirmation link again to an address that signed up but has not confirmed. */
export async function resendConfirmation(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({ type: "signup", email });
  if (error) throw error;
}

/** Signs in with Google. Returns false when the person closed the Google window without choosing. */
export async function signInWithGoogle(): Promise<boolean> {
  const result = await lovable.auth.signInWithOAuth("google");
  if (!result.error) return true;
  if (result.error instanceof NativeSignInError && result.error.code === "cancelled") return false;
  throw result.error;
}

/** The words for a failed sign-in, never the raw error. */
export function authMessage(error: unknown): string {
  const text = error instanceof Error ? error.message.toLowerCase() : "";
  if (text.includes("invalid login")) return "Email o password non corrette.";
  if (text.includes("not confirmed")) return "Conferma prima la tua email: ti abbiamo mandato un link.";
  if (text.includes("already registered")) return "Esiste già un account con questa email. Prova ad accedere.";
  if (text.includes("password")) return "La password deve avere almeno 6 caratteri.";
  if (text.includes("rate") || text.includes("seconds")) return "Troppi tentativi: riprova tra un minuto.";
  if (text.includes("email")) return "Controlla l'indirizzo email.";
  return "Non siamo riusciti a completare l'accesso. Riprova.";
}
