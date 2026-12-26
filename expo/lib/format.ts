const DAYS = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];
const MONTHS = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];

const pad = (n: number) => String(n).padStart(2, "0");

/** "sab 14 mar · 15:00", in the phone's own time zone. */
export function sessionTime(iso: string): string {
  const d = new Date(iso);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]} · ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function dayAndMonth(iso: string): { day: string; month: string } {
  const d = new Date(iso);
  return { day: String(d.getDate()), month: (MONTHS[d.getMonth()] ?? "").toUpperCase() };
}

export function dateRange(startIso: string, endIso: string): string {
  const a = new Date(startIso);
  const b = new Date(endIso);
  if (a.getMonth() === b.getMonth()) return `${a.getDate()}–${b.getDate()} ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
  return `${a.getDate()} ${MONTHS[a.getMonth()]} – ${b.getDate()} ${MONTHS[b.getMonth()]} ${b.getFullYear()}`;
}

export function timeAgo(iso: string, now: number = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (minutes < 1) return "adesso";
  if (minutes < 60) return `${minutes} min fa`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 ora fa" : `${hours} ore fa`;
  const days = Math.round(hours / 24);
  return days === 1 ? "ieri" : `${days} giorni fa`;
}

/** What is left until a session, as the three figures a pit board would show. */
export function countdownParts(iso: string, now: number): { days: number; hours: number; minutes: number; seconds: number } {
  const total = Math.max(0, Math.floor((Date.parse(iso) - now) / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

export function credits(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(".", ",");
}

export function signed(points: number): string {
  return points > 0 ? `+${points}` : String(points);
}

export const SERIES_NAMES: Record<string, string> = { f1: "F1", motogp: "MotoGP" };

export const KIND_LABELS: Record<string, string> = {
  practice: "Prove",
  qualifying: "Qualifiche",
  sprint: "Sprint",
  race: "Gara",
};

export const NEWS_CATEGORIES: Record<string, string> = {
  f1: "Formula 1",
  motogp: "MotoGP",
  "formula-e": "Formula E",
  wec: "WEC",
  rally: "Rally",
  indycar: "IndyCar",
  nascar: "NASCAR",
  superbike: "Superbike",
  formule: "F2 · F3",
  moto: "Moto2 · Moto3",
  altro: "Motorsport",
};
