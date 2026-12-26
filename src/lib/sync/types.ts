import type { SessionKind } from "@/lib/fantasy/scoring";

export interface ProviderEvent {
  externalId: string;
  name: string;
  circuit: string;
  countryCode: string;
  countryName: string;
  season: number;
  startsAt: string;
  endsAt: string;
}

export interface ProviderSession {
  externalId: string;
  eventExternalId: string;
  kind: SessionKind;
  name: string;
  startsAt: string;
}

export interface ProviderResult {
  driver: {
    externalId: string;
    fullName: string;
    shortCode: string;
    number: number | null;
    teamName: string;
    teamColor: string;
  };
  position: number | null;
  classified: boolean;
}
