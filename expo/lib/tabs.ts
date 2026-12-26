import type { AndroidSymbol } from "expo-symbols";
import type { SFSymbol } from "sf-symbols-typescript";

export interface AppTab {
  name: string;
  title: string;
  sf: { default: SFSymbol; selected: SFSymbol };
  md: AndroidSymbol;
  web: AndroidSymbol;
}

// The one list both tab layouts map over.
export const tabs: AppTab[] = [
  { name: "index", title: "Paddock", sf: { default: "flag.checkered", selected: "flag.checkered" }, md: "sports_score", web: "sports_score" },
  { name: "leghe", title: "Leghe", sf: { default: "trophy", selected: "trophy.fill" }, md: "emoji_events", web: "emoji_events" },
  { name: "notizie", title: "Notizie", sf: { default: "newspaper", selected: "newspaper.fill" }, md: "newspaper", web: "newspaper" },
  { name: "gare", title: "Gare", sf: { default: "calendar", selected: "calendar" }, md: "calendar_today", web: "calendar_today" },
  { name: "profilo", title: "Profilo", sf: { default: "person.circle", selected: "person.circle.fill" }, md: "account_circle", web: "account_circle" },
];

export const accent = "#f5222d";
export const accentTint = "#3a1215";
