import { apiError } from "@/lib/api-route";

// The database refuses a league action with a short code; the phone shows these words.
const MESSAGES: Record<string, [number, string]> = {
  invalid_league_name: [400, "Il nome della lega deve avere da 2 a 40 caratteri."],
  invalid_team_name: [400, "Il nome della scuderia deve avere da 2 a 30 caratteri."],
  invalid_color: [400, "Colore non valido."],
  too_many_leagues: [400, "Sei già in 20 leghe: esci da una per entrare in un'altra."],
  league_not_found: [404, "Nessuna lega con questo codice."],
  already_member: [409, "Sei già in questa lega."],
  league_full: [400, "Questa lega è al completo (50 scuderie)."],
  not_your_team: [403, "Questa scuderia non è tua."],
  roster_too_big: [400, "Puoi schierare al massimo 4 piloti."],
  wrong_series: [400, "In questa lega puoi schierare solo piloti e scuderie del suo campionato."],
  team_not_available: [400, "La scuderia scelta non è disponibile in questa lega."],
  invalid_series: [400, "Campionato non valido."],
  driver_not_available: [400, "Uno dei piloti scelti non è più sul mercato."],
  over_budget: [400, "Hai superato il budget di 100 crediti."],
  captain_not_in_roster: [400, "Il capitano deve essere uno dei tuoi piloti."],
  not_a_member: [404, "Non fai parte di questa lega."],
};

export function leagueError(error: { message: string }): Error {
  for (const [code, [status, message]] of Object.entries(MESSAGES)) {
    if (error.message.includes(code)) return apiError(status, message);
  }
  return new Error(error.message);
}
