/** How each championship is named and marked on screen. A series the app does not know yet shows its id. */
export interface SeriesInfo {
  /** The short plate, e.g. "F1". */
  label: string;
  name: string;
  /** The stripe on its plate, as a hex colour. */
  color: string;
}

const CATALOG: Record<string, SeriesInfo> = {
  f1: { label: "F1", name: "Formula 1", color: "#f5222d" },
  motogp: { label: "MOTOGP", name: "MotoGP", color: "#ff9f1a" },
  moto2: { label: "MOTO2", name: "Moto2", color: "#19b6a4" },
  moto3: { label: "MOTO3", name: "Moto3", color: "#6c8cff" },
  nascar: { label: "NASCAR", name: "NASCAR Cup", color: "#ffd21f" },
};

/** The order the filters list the championships in. */
export const SERIES_ORDER = ["f1", "motogp", "moto2", "moto3", "nascar"] as const;

export function seriesInfo(id: string): SeriesInfo {
  return CATALOG[id] ?? { label: id.toUpperCase(), name: id.toUpperCase(), color: "#a3a3ab" };
}
