// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface CreateLeagueInput {
  name: string;
  teamName: string;
  teamColor: string;
  seriesId?: string | null;
}
export interface CreateLeagueOutput {
  id: string;
}
export function createLeague(input: CreateLeagueInput): Promise<CreateLeagueOutput> {
  return api.post<CreateLeagueOutput>(`/api/public/leagues`, input);
}

export interface DeleteAccountOutput {
  ok: boolean;
}
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/profile`);
}

export interface GetEventInput {
  id: string;
}
export interface GetEventOutput {
  id: string;
  seriesId: string;
  name: string;
  circuit: string;
  countryCode: string;
  countryName: string;
  season: number;
  startsAt: string;
  endsAt: string;
  sessions: {
    id: string;
    kind: "practice" | "qualifying" | "sprint" | "race" | "__unknown__";
    name: string;
    startsAt: string;
    hasResults: boolean;
    results: {
      position: number | null;
      classified: boolean;
      points: number;
      driverId: string;
      fullName: string;
      shortCode: string;
      number: number | null;
      teamName: string;
      teamColor: string;
    }[];
  }[];
}
export function getEvent(input: GetEventInput): Promise<GetEventOutput> {
  const { id, ...rest } = input;
  return api.get<GetEventOutput>(`/api/public/events/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"sessions":{"items":{"props":{"kind":{"enum":["practice","qualifying","sprint","race"]}}}}}}) as GetEventOutput);
}

export interface GetLeagueInput {
  id: string;
  memberId?: string;
}
export interface GetLeagueOutput {
  id: string;
  name: string;
  code: string;
  seriesId: string | null;
  budget: number;
  rosterSize: number;
  standings: {
    memberId: string;
    teamName: string;
    teamColor: string;
    displayName: string;
    totalPoints: number;
    lastPoints: number;
    driverCount: number;
    isMe: boolean;
  }[];
  team: {
    memberId: string;
    teamName: string;
    teamColor: string;
    displayName: string;
    isMine: boolean;
    totalPoints: number;
    spent: number;
    drivers: {
      id: string;
      seriesId: string;
      fullName: string;
      shortCode: string;
      number: number | null;
      teamName: string;
      teamColor: string;
      price: number;
      seasonPoints: number;
      active: boolean;
      earned: number;
      isCaptain: boolean;
    }[];
    realTeam: {
      id: string;
      seriesId: string;
      name: string;
      color: string;
      price: number;
      seasonPoints: number;
      earned: number;
    } | null;
    recent: {
      sessionId: string;
      sessionName: string;
      kind: "practice" | "qualifying" | "sprint" | "race" | "__unknown__";
      eventName: string;
      seriesId: string;
      startsAt: string;
      points: number;
    }[];
  };
}
export function getLeague(input: GetLeagueInput): Promise<GetLeagueOutput> {
  const { id, ...rest } = input;
  return api.get<GetLeagueOutput>(`/api/public/leagues/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"team":{"props":{"recent":{"items":{"props":{"kind":{"enum":["practice","qualifying","sprint","race"]}}}}}}}}) as GetLeagueOutput);
}

export interface GetPaddockOutput {
  upcoming: {
    id: string;
    kind: "practice" | "qualifying" | "sprint" | "race" | "__unknown__";
    name: string;
    startsAt: string;
    eventId: string;
    eventName: string;
    circuit: string;
    countryName: string;
    seriesId: string;
  }[];
  latest: {
    id: string;
    kind: "practice" | "qualifying" | "sprint" | "race" | "__unknown__";
    name: string;
    startsAt: string;
    eventId: string;
    eventName: string;
    circuit: string;
    countryName: string;
    seriesId: string;
    podium: {
      position: number;
      fullName: string;
      shortCode: string;
      teamColor: string;
      points: number;
    }[];
  }[];
  nextEvent: {
    id: string;
    name: string;
    seriesId: string;
    circuit: string;
    countryName: string;
    startsAt: string;
  } | null;
  leagues: {
    id: string;
    name: string;
    code: string;
    seriesId: string | null;
    memberCount: number;
    teamName: string;
    teamColor: string;
    points: number;
    rank: number;
  }[];
  signedIn: boolean;
  siteUrl: string;
}
export function getPaddock(): Promise<GetPaddockOutput> {
  return api.get<GetPaddockOutput>(`/api/public/paddock`).then((data) => _knownEnums(data, {"props":{"upcoming":{"items":{"props":{"kind":{"enum":["practice","qualifying","sprint","race"]}}}},"latest":{"items":{"props":{"kind":{"enum":["practice","qualifying","sprint","race"]}}}}}}) as GetPaddockOutput);
}

export interface GetProfileOutput {
  displayName: string;
}
export function getProfile(): Promise<GetProfileOutput> {
  return api.get<GetProfileOutput>(`/api/public/profile`);
}

export interface GetRulesOutput {
  budget: number;
  rosterSize: number;
  captainMultiplier: number;
  sessions: {
    kind: "practice" | "qualifying" | "sprint" | "race" | "__unknown__";
    points: number[];
    retirement: number;
  }[];
}
export function getRules(): Promise<GetRulesOutput> {
  return api.get<GetRulesOutput>(`/api/public/rules`).then((data) => _knownEnums(data, {"props":{"sessions":{"items":{"props":{"kind":{"enum":["practice","qualifying","sprint","race"]}}}}}}) as GetRulesOutput);
}

export interface JoinLeagueInput {
  code: string;
  teamName: string;
  teamColor: string;
}
export interface JoinLeagueOutput {
  id: string;
}
export function joinLeague(input: JoinLeagueInput): Promise<JoinLeagueOutput> {
  return api.post<JoinLeagueOutput>(`/api/public/leagues/join`, input);
}

export interface LeaveLeagueInput {
  id: string;
}
export interface LeaveLeagueOutput {
  ok: boolean;
}
export function leaveLeague(input: LeaveLeagueInput): Promise<LeaveLeagueOutput> {
  const { id, ...rest } = input;
  return api.delete<LeaveLeagueOutput>(`/api/public/leagues/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface ListDriversOutput {
  drivers: {
    id: string;
    seriesId: string;
    fullName: string;
    shortCode: string;
    number: number | null;
    teamName: string;
    teamColor: string;
    price: number;
    seasonPoints: number;
    active: boolean;
  }[];
  teams: {
    id: string;
    seriesId: string;
    name: string;
    color: string;
    price: number;
    seasonPoints: number;
  }[];
  series: {
    id: string;
    name: string;
    shortName: string;
  }[];
  budget: number;
  rosterSize: number;
}
export function listDrivers(): Promise<ListDriversOutput> {
  return api.get<ListDriversOutput>(`/api/public/drivers`);
}

export interface ListEventsInput {
  scope: "upcoming" | "past";
  seriesId?: string;
}
export interface ListEventsOutput {
  events: {
    id: string;
    seriesId: string;
    name: string;
    circuit: string;
    countryCode: string;
    countryName: string;
    season: number;
    startsAt: string;
    endsAt: string;
    sessions: {
      id: string;
      kind: "practice" | "qualifying" | "sprint" | "race" | "__unknown__";
      name: string;
      startsAt: string;
      hasResults: boolean;
    }[];
  }[];
}
export function listEvents(input: ListEventsInput): Promise<ListEventsOutput> {
  return api.get<ListEventsOutput>(`/api/public/events` + "?input=" + encodeURIComponent(JSON.stringify(input))).then((data) => _knownEnums(data, {"props":{"events":{"items":{"props":{"sessions":{"items":{"props":{"kind":{"enum":["practice","qualifying","sprint","race"]}}}}}}}}}) as ListEventsOutput);
}

export interface ListMyLeaguesOutput {
  leagues: {
    id: string;
    name: string;
    code: string;
    seriesId: string | null;
    memberCount: number;
    teamName: string;
    teamColor: string;
    points: number;
    rank: number;
  }[];
}
export function listMyLeagues(): Promise<ListMyLeaguesOutput> {
  return api.get<ListMyLeaguesOutput>(`/api/public/leagues`);
}

export interface ListNewsInput {
  category?: string;
  before?: string;
}
export interface ListNewsOutput {
  items: {
    id: string;
    title: string;
    summary: string;
    url: string;
    imageUrl: string | null;
    source: string;
    category: string;
    publishedAt: string;
  }[];
  categories: string[];
}
export function listNews(input: ListNewsInput = {}): Promise<ListNewsOutput> {
  return api.get<ListNewsOutput>(`/api/public/news` + "?input=" + encodeURIComponent(JSON.stringify(input)));
}

export interface SaveRosterInput {
  id: string;
  /**
   * @maxItems 4
   */
  driverIds: string[];
  captainId: string | null;
  teamId?: string | null;
}
export interface SaveRosterOutput {
  ok: boolean;
}
export function saveRoster(input: SaveRosterInput): Promise<SaveRosterOutput> {
  const { id, ...rest } = input;
  return api.put<SaveRosterOutput>(`/api/public/leagues/${encodeURIComponent(String(id))}/roster`, rest);
}

export interface UpdateProfileInput {
  displayName: string;
}
export interface UpdateProfileOutput {
  displayName: string;
}
export function updateProfile(input: UpdateProfileInput): Promise<UpdateProfileOutput> {
  return api.patch<UpdateProfileOutput>(`/api/public/profile`, input);
}
