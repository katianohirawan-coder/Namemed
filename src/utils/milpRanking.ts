import { TEAMS } from '../data/initialData';
import {
  GLOBAL_REGION_POOLS,
  REGION_DISPLAY_LABELS,
} from '../data/internationalData';
import {
  EXPANSION_CANDIDATES,
  MPL_MY_TEAMS,
  MPL_PH_TEAMS,
} from '../data/regionalData';
import type {
  GlobalRegionCode,
  IntlKoBracketType,
  IntlResolvedMatch,
  IntlTeam,
} from '../types/international';
import type {
  PairMatchup,
  PlayoffFormat,
  PlayoffMatchId,
  RegionalSeriesMode,
  ResolvedPlayoffMatch,
  Team,
  TournamentBadgeAward,
} from '../types/mpl';
import { evaluateLocalEditionBadges } from './badges';
import {
  getKnockoutMatchOrder,
  type UnifiedIntlResolution,
} from './international';
import { hashSeed, mulberry32 } from './regionalSync';
import { getMeetingsPerPair } from './schedule';
import { computeStandings, getBracketThirdPlace } from './standings';

export const BASE_MILP_RATING = 1000;
export const MIN_MILP_RATING = 600;
/** Standard FIFA World Ranking SUM divisor (600 scale keeps swings calm in smaller leagues) */
export const FIFA_ELO_DIVISOR = 600;
/** Annual soft normalization when explicitly invoked (retains 92% of form; non-participants untouched) */
export const ANNUAL_FORM_RETENTION = 0.92;

/** Tier-1 MLBB core leagues (ID, PH, MY) vs Challenger regions (tiny Phase 1 budgets, normal Playoffs) */
export const MPL_SEASON_BUDGET = 7;
export const CHALLENGER_SEASON_BUDGET = 5;
export const MPL_LOSS_PENALTY_MULTIPLIER = 1.06;

/** Soft loss cushions so point deductions stay gentle across all competition tiers */
export const DOMESTIC_LOSS_PROTECTION = 0.6; // 60% shield -> loser only drops ~40% of gain
export const PLAYOFF_LOSS_PROTECTION = 0.75; // 75% shield -> loser only drops ~25% of gain
export const INTL_GROUP_LOSS_PROTECTION = 0.85; // 85% shield -> world group loss drops only ~15%
export const INTL_KO_LOSS_PROTECTION = 1; // 100% shield -> 0 deduction in MSC/M-Series KO

const MPL_TIER_REGIONS = new Set<GlobalRegionCode>(['ID', 'PH', 'MY']);

export const MILP_WEIGHTS = {
  MPL_REGULAR: 0.8, // Tiny Phase 1 (10-team Single RR: 7 / 9)
  MPL_PLAYIN: 3, // Discounted Play-In catch-up rounds
  MPL_LOWER_BRACKET: 3.5, // Discounted Lower Bracket / 3rd-place catch-up rounds
  MPL_PLAYOFF: 8, // Full Upper Bracket Playoff weight
  MPL_GRAND_FINAL: 12,
  REGIONAL_PRO_FINAL: 6,
  CUP_A: 5,
  CUP_B: 2.5,
  MSC_GROUP: 2.5, // Tiny Phase 1 group/swiss
  MSC_KNOCKOUT: 20,
  MSC_GRAND_FINAL: 28,
  MSERIES_GROUP: 3.5, // Tiny Phase 1 group/swiss
  MSERIES_KNOCKOUT: 26,
  MSERIES_GRAND_FINAL: 36,
} as const;

export const MILP_PODIUM_BONUS = {
  MPL_CHAMPION: 14,
  MPL_RUNNER_UP: 4,
  MPL_THIRD: 1.5,
  REGIONAL_PRO_CHAMPION: 4,
  REGIONAL_PRO_RUNNER_UP: 1.2,
  CUP_A_CHAMPION: 3.5,
  B_TIER_CHAMPION: 2,
  MSC_CHAMPION: 28,
  MSC_RUNNER_UP: 10,
  MSC_THIRD: 4,
  MSERIES_CHAMPION: 40,
  MSERIES_RUNNER_UP: 15,
  MSERIES_THIRD: 6,
} as const;

/** International-only Country MILP performance points (never derived from domestic club rating avg) */
export const COUNTRY_INTL_BONUS = {
  MATCH_WIN_RATIO: 0.35,
  MATCH_DRAW_RATIO: 0.15,
  MSC_CHAMPION: 18,
  MSC_RUNNER_UP: 8,
  MSC_THIRD: 4,
  MSERIES_CHAMPION: 28,
  MSERIES_RUNNER_UP: 12,
  MSERIES_THIRD: 6,
  NATIONS_MATCH_WIN: 1.5,
  NATIONS_CHAMPION: 8,
  NATIONS_RUNNER_UP: 4,
  NATIONS_THIRD: 2,
} as const;

export type MilpCountryCode =
  | 'ID'
  | 'PH'
  | 'MY'
  | 'SG'
  | 'MM'
  | 'KH'
  | 'CN'
  | 'TR'
  | 'MGL'
  | 'TH'
  | 'JP'
  | 'VN'
  | 'LA'
  | 'US'
  | 'CA'
  | 'RU'
  | 'KZ'
  | 'UZ'
  | 'UA'
  | 'SA'
  | 'AE'
  | 'EG'
  | 'MA'
  | 'JO'
  | 'BR'
  | 'PE'
  | 'AR'
  | 'MX'
  | 'CL'
  | 'DE'
  | 'FR'
  | 'GB'
  | 'NP'
  | 'BD'
  | 'PK';

export const COUNTRY_DISPLAY_LABELS: Record<MilpCountryCode, string> = {
  ID: 'Indonesia',
  PH: 'Philippines',
  MY: 'Malaysia',
  SG: 'Singapore',
  MM: 'Myanmar',
  KH: 'Cambodia',
  CN: 'China',
  TR: 'Türkiye',
  MGL: 'Mongolia',
  TH: 'Thailand',
  JP: 'Japan',
  VN: 'Vietnam',
  LA: 'Laos',
  US: 'United States',
  CA: 'Canada',
  RU: 'Russia',
  KZ: 'Kazakhstan',
  UZ: 'Uzbekistan',
  UA: 'Ukraine',
  SA: 'Saudi Arabia',
  AE: 'United Arab Emirates',
  EG: 'Egypt',
  MA: 'Morocco',
  JO: 'Jordan',
  BR: 'Brazil',
  PE: 'Peru',
  AR: 'Argentina',
  MX: 'Mexico',
  CL: 'Chile',
  DE: 'Germany',
  FR: 'France',
  GB: 'United Kingdom',
  NP: 'Nepal',
  BD: 'Bangladesh',
  PK: 'Pakistan',
};

const TEAM_COUNTRY_OVERRIDES: Record<string, MilpCountryCode> = {
  // EECA -> Russia, Kazakhstan, Uzbekistan, Ukraine
  ts: 'RU',
  vp: 'RU',
  cyber: 'RU',
  insilio: 'RU',
  dv: 'RU',
  mb: 'KZ',
  rukh: 'KZ',
  turan: 'UZ',
  dh_ua: 'UA',
  // MENA -> Saudi Arabia, UAE, Egypt, Morocco, Jordan
  flcn: 'SA',
  tm: 'SA',
  triple: 'SA',
  roc: 'SA',
  gk: 'AE',
  ngx: 'AE',
  ul: 'EG',
  oka: 'EG',
  atlas: 'MA',
  occ: 'JO',
  // LATAM -> Brazil, Peru, Argentina, Mexico, Chile
  rrqa: 'BR',
  cor: 'BR',
  a7: 'BR',
  loops: 'BR',
  dmx: 'BR',
  tz: 'PE',
  e7: 'PE',
  s2g_pe: 'PE',
  bs: 'AR',
  fg_ar: 'AR',
  skc: 'MX',
  inf_mx: 'MX',
  klg: 'CL',
  // NA -> United States, Canada
  a77: 'US',
  btk: 'US',
  c9_na: 'US',
  gg_na: 'US',
  maple: 'CA',
  td_ca: 'CA',
  // Mekong -> Vietnam, Laos
  mdh: 'VN',
  sgp: 'VN',
  fl_vn: 'VN',
  nm_la: 'LA',
  // Western Europe -> Germany, France, United Kingdom
  mouz: 'DE',
  sk_de: 'DE',
  kc_fr: 'FR',
  vit_eu: 'FR',
  fnc_eu: 'GB',
  gld_uk: 'GB',
  // South Asia -> Nepal, Bangladesh, Pakistan
  drs_np: 'NP',
  t2k_np: 'NP',
  exc_bd: 'BD',
  prt_pk: 'PK',
};

export function resolveTeamCountry(
  teamId: string,
  region: GlobalRegionCode
): MilpCountryCode {
  const override = TEAM_COUNTRY_OVERRIDES[teamId];
  if (override) return override;
  if (region === 'NA') return 'US';
  if (region === 'EECA') return 'RU';
  if (region === 'MENA') return 'SA';
  if (region === 'LATAM') return 'BR';
  if (region === 'EU') return 'DE';
  if (region === 'SA_ASIA') return 'NP';
  return region;
}

export type MilpRegionGroup = GlobalRegionCode;
export type MilpTournamentTier = 'S' | 'A' | 'B';
export type MilpTitleCategory =
  | 'world'
  | 'intl_major'
  | 'mpl'
  | 'regional_pro'
  | 'cup_a'
  | 'cup_b';

export interface MilpTitleAward {
  id: string;
  name: string;
  tier: MilpTournamentTier;
  category: MilpTitleCategory;
  seasonLabel: string;
}

export interface ArchivedTournamentMatch {
  stage: 'SF1' | 'SF2' | 'GF' | (string & {});
  label: string;
  team1Name: string;
  team1ShortName: string;
  team1LogoId: string;
  team1Color: string;
  team1Region: string;
  team2Name: string;
  team2ShortName: string;
  team2LogoId: string;
  team2Color: string;
  team2Region: string;
  score1: number;
  score2: number;
  winner: 1 | 2;
}

export type RegionalBracketFormat =
  | 'se5_playin'
  | 'hybrid6_bye'
  | 'gauntlet_top6'
  | 'double_elim_6'
  | 'se7_bye'
  | 'se8_full'
  | 'se9_playin'
  | 'se10_playin';

export function getRegionalBracketFormatLabel(format: RegionalBracketFormat): string {
  switch (format) {
    case 'se5_playin':
      return '5-Tim Play-In';
    case 'hybrid6_bye':
      return '6-Tim Bye SF';
    case 'gauntlet_top6':
      return '6-Tim Gauntlet';
    case 'double_elim_6':
      return '6-Tim Double Elim';
    case 'se7_bye':
      return '7-Tim Bye SF';
    case 'se8_full':
      return '8-Tim SE';
    case 'se9_playin':
      return '9-Tim Play-In';
    case 'se10_playin':
      return '10-Tim Play-In';
  }
}

export interface ArchivedRegionalTournament {
  id: string;
  year: number;
  splitLabel: string;
  name: string;
  tier: 'A' | 'B';
  region: GlobalRegionCode | 'CROSS';
  championId: string;
  championLogoId: string;
  championName: string;
  championShortName: string;
  championRegion: GlobalRegionCode;
  championColor: string;
  runnerUpId: string;
  runnerUpLogoId: string;
  runnerUpName: string;
  runnerUpShortName: string;
  runnerUpRegion: GlobalRegionCode;
  runnerUpColor: string;
  finalScore: string;
  badges?: TournamentBadgeAward[];
  bracket?: ArchivedTournamentMatch[];
  bracketFormat?: RegionalBracketFormat;
  teamCount?: number;
  participantIds?: string[];
  participantRegions?: GlobalRegionCode[];
  indonesianParticipants?: { id: string; shortName: string; name: string }[];
  manualEdited?: boolean;
}

export function buildRegionalArchiveBracket(
  entry: ArchivedRegionalTournament
): ArchivedTournamentMatch[] {
  if (entry.bracket && entry.bracket.length >= 3) {
    return entry.bracket;
  }

  // Parse finalScore like "3 - 1" (champion score first)
  const parts = entry.finalScore.split('-').map((s) => Number(s.trim()));
  const cScore = Number.isFinite(parts[0]) && parts[0] > 0 ? parts[0] : 3;
  const rScore = Number.isFinite(parts[1]) && parts[1] >= 0 ? parts[1] : 1;

  // Deterministic semifinal opponents derived from tournament id & origin
  const rng = mulberry32(hashSeed(`bracket:${entry.id}`));
  const catalog = buildMilpCatalog();
  const candidates = Object.values(catalog).filter(
    (t) =>
      t.id !== entry.championId &&
      t.id !== entry.runnerUpId &&
      (entry.region === 'CROSS' ||
        t.region === entry.region ||
        t.region === entry.championRegion)
  );
  const fallbackPool =
    candidates.length >= 2
      ? candidates
      : Object.values(catalog).filter(
          (t) => t.id !== entry.championId && t.id !== entry.runnerUpId
        );

  const pickIdx = (len: number) => Math.floor(rng() * Math.max(1, len));
  const opp1 = fallbackPool[pickIdx(fallbackPool.length)] ?? {
    id: entry.runnerUpId,
    logoTeamId: entry.runnerUpLogoId,
    name: 'Semifinalist A',
    shortName: 'SFA',
    color: '#475569',
    region: entry.championRegion,
  };
  const remaining = fallbackPool.filter((t) => t.id !== opp1.id);
  const opp2 = remaining[pickIdx(remaining.length)] ?? {
    id: entry.championId,
    logoTeamId: entry.championLogoId,
    name: 'Semifinalist B',
    shortName: 'SFB',
    color: '#475569',
    region: entry.runnerUpRegion,
  };

  const sf1OppScore = rng() < 0.45 ? 1 : 0;
  const sf2OppScore = rng() < 0.5 ? 1 : 0;

  return [
    {
      stage: 'SF1',
      label: 'Semifinal 1',
      team1Name: entry.championName,
      team1ShortName: entry.championShortName,
      team1LogoId: entry.championLogoId,
      team1Color: entry.championColor,
      team1Region: entry.championRegion,
      team2Name: opp1.name,
      team2ShortName: opp1.shortName,
      team2LogoId: opp1.logoTeamId,
      team2Color: opp1.color,
      team2Region: opp1.region,
      score1: 2,
      score2: sf1OppScore,
      winner: 1,
    },
    {
      stage: 'SF2',
      label: 'Semifinal 2',
      team1Name: entry.runnerUpName,
      team1ShortName: entry.runnerUpShortName,
      team1LogoId: entry.runnerUpLogoId,
      team1Color: entry.runnerUpColor,
      team1Region: entry.runnerUpRegion,
      team2Name: opp2.name,
      team2ShortName: opp2.shortName,
      team2LogoId: opp2.logoTeamId,
      team2Color: opp2.color,
      team2Region: opp2.region,
      score1: 2,
      score2: sf2OppScore,
      winner: 1,
    },
    {
      stage: 'GF',
      label: 'Grand Final',
      team1Name: entry.championName,
      team1ShortName: entry.championShortName,
      team1LogoId: entry.championLogoId,
      team1Color: entry.championColor,
      team1Region: entry.championRegion,
      team2Name: entry.runnerUpName,
      team2ShortName: entry.runnerUpShortName,
      team2LogoId: entry.runnerUpLogoId,
      team2Color: entry.runnerUpColor,
      team2Region: entry.runnerUpRegion,
      score1: cScore,
      score2: rScore,
      winner: 1,
    },
  ];
}

export interface MilpCatalogEntry {
  id: string;
  logoTeamId: string;
  name: string;
  shortName: string;
  region: GlobalRegionCode;
  country: MilpCountryCode;
  color: string;
  power: number;
}

export interface MilpTeamRecord {
  id: string;
  logoTeamId: string;
  name: string;
  shortName: string;
  region: GlobalRegionCode;
  country?: MilpCountryCode;
  color: string;
  rating: number;
  peakRating: number;
  wins: number;
  draws: number;
  losses: number;
  mplTitles: number;
  mscTitles: number;
  mseriesTitles: number;
  regionalProTitles?: number;
  bTierTitles?: number;
  titles?: MilpTitleAward[];
}

export interface MilpCountryRecord {
  country: MilpCountryCode;
  label: string;
  points: number;
  intlWins: number;
  intlDraws: number;
  intlLosses: number;
  mscTitles: number;
  mseriesTitles: number;
  nationsTitles: number;
  nationsWins: number;
  contributorClubIds: string[];
}

export interface MilpCommittedState {
  teams: Record<string, MilpTeamRecord>;
  countryRecords?: Record<string, MilpCountryRecord>;
  prevRanks: Record<string, number>;
  prevRatings: Record<string, number>;
  prevRegionRanks: Record<string, number>;
  prevRegionRatings: Record<string, number>;
  committedPhasesCount: number;
  lastUpdatedLabel: string;
}

export interface MilpMatchEvent {
  teamAId: string;
  teamBId: string;
  /** 1 = A won, 0.5 = Draw (Bo2 1-1), 0 = B won */
  resultA: 0 | 0.5 | 1;
  scoreA: number;
  scoreB: number;
  importance: number;
  /** Fraction [0..1] of point loss cushioned (0.60 domestic, 0.75 playoff/cup, 0.85 intl group, 1.0 intl KO) */
  lossProtection: number;
  /** Optional extra penalty multiplier when a high-expectation MPL Tier-1 club loses */
  lossMultiplierA?: number;
  lossMultiplierB?: number;
  /** Marks matches from international events (MSC / M-Series) that contribute to Country MILP */
  isInternational?: boolean;
  label: string;
}

export interface MilpPodiumBonusEvent {
  teamId: string;
  bonus: number;
  titleType?: 'mpl' | 'msc' | 'mseries' | 'regional_pro' | 'cup_a' | 'cup_b';
  titleAward?: MilpTitleAward;
  /** Marks podium bonuses from international events (MSC / M-Series) that contribute to Country MILP */
  isInternational?: boolean;
  /** Optional explicit country podium placement for Country MILP */
  intlPlacement?: 'champion' | 'runner_up' | 'third';
  intlTournament?: 'msc' | 'mseries';
}

export interface MilpClubRankingRow extends MilpTeamRecord {
  country: MilpCountryCode;
  rank: number;
  rankDelta: number;
  ratingDelta: number;
  matchesPlayed: number;
  winRate: number;
  regionalProTitles: number;
  bTierTitles: number;
  sTierTitles: number;
  aTierTitles: number;
  totalTitles: number;
  titles: MilpTitleAward[];
}

export interface MilpCountryRankingRow {
  country: MilpCountryCode;
  label: string;
  rank: number;
  rankDelta: number;
  rating: number;
  ratingDelta: number;
  topClubs: MilpClubRankingRow[];
  clubCount: number;
  intlWins: number;
  intlDraws: number;
  intlLosses: number;
  nationsWins: number;
  nationsTitles: number;
  mscTitles: number;
  mseriesTitles: number;
  totalWins: number;
  intlTitles: number;
  mplTitles: number;
  sTierTitles: number;
  aTierTitles: number;
  bTierTitles: number;
}

export interface MilpPendingClubEntry {
  id: string;
  logoTeamId: string;
  name: string;
  shortName: string;
  region: GlobalRegionCode;
  country: MilpCountryCode;
  color: string;
  baseRating: number;
  bufferedDelta: number;
  projectedRating: number;
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
}

export interface MilpSnapshot {
  clubs: MilpClubRankingRow[];
  countries: MilpCountryRankingRow[];
  pendingClubs: MilpPendingClubEntry[];
  isPendingBufferActive: boolean;
  liveEventsCount: number;
  committedPhasesCount: number;
  deltaContextLabel: string;
}

const VALID_REGION_CODES = new Set<string>(Object.keys(REGION_DISPLAY_LABELS));

export function normalizeRegionCode(raw: string | undefined): GlobalRegionCode {
  if (!raw) return 'ID';
  const upper = raw.toUpperCase();
  if (upper === 'SA') return 'MENA';
  if (upper === 'BR') return 'LATAM';
  if (VALID_REGION_CODES.has(upper)) return upper as GlobalRegionCode;
  return 'ID';
}

/**
 * Normalizes domestic regular-season match weight by league size and tier (FIFA SUM calm scale):
 * - Tier-1 MPL leagues (ID/PH/MY) use 32 seasonal budget (slight prestige edge)
 * - Challenger regions use 24 seasonal budget
 */
export function computeDomesticRegularWeight(
  teamCount: number,
  isMplTier = true
): number {
  const safeCount = Math.max(2, teamCount);
  const meetings = getMeetingsPerPair(safeCount);
  const matchesPerTeam =
    meetings === 1 ? safeCount - 1 : (safeCount - 1) * 2;
  const budget = isMplTier ? MPL_SEASON_BUDGET : CHALLENGER_SEASON_BUDGET;
  const raw = budget / Math.max(1, matchesPerTeam);
  return Math.min(1.6, Math.max(0.4, Math.round(raw * 10) / 10));
}

/**
 * Resolves canonical MILP team identity across domestic and international objects.
 * Fixes the shared 'fl_my' ID between Team Flash (MPL MY) and Team Flash SG (SG pool).
 */
export function getCanonicalMilpTeamId(team: {
  id: string;
  region?: string;
  mplTeamId?: string;
}): string | null {
  if (team.mplTeamId) return team.mplTeamId;
  if (
    team.id.startsWith('id_') ||
    team.id.startsWith('ph_') ||
    team.id.startsWith('my_')
  ) {
    return null;
  }
  const region = team.region ? normalizeRegionCode(team.region) : undefined;
  if (team.id === 'fl_my' && region === 'SG') {
    return 'fl_sg';
  }
  return team.id;
}

/**
 * Builds complete catalog of all MLBB clubs across ID, PH, MY (including expansion teams)
 * and all 12 global challenger regions.
 */
export function buildMilpCatalog(params?: {
  idTeams?: Team[];
  phTeams?: Team[];
  myTeams?: Team[];
}): Record<string, MilpCatalogEntry> {
  const catalog: Record<string, MilpCatalogEntry> = {};

  const registerDomestic = (list: Team[], region: 'ID' | 'PH' | 'MY') => {
    for (const t of list) {
      catalog[t.id] = {
        id: t.id,
        logoTeamId: t.id,
        name: t.name,
        shortName: t.shortName,
        region,
        country: resolveTeamCountry(t.id, region),
        color: t.color,
        power: t.power ?? 78,
      };
    }
  };

  registerDomestic(TEAMS, 'ID');
  registerDomestic(EXPANSION_CANDIDATES.ID, 'ID');
  if (params?.idTeams) registerDomestic(params.idTeams, 'ID');

  registerDomestic(MPL_PH_TEAMS, 'PH');
  registerDomestic(EXPANSION_CANDIDATES.PH, 'PH');
  if (params?.phTeams) registerDomestic(params.phTeams, 'PH');

  registerDomestic(MPL_MY_TEAMS, 'MY');
  registerDomestic(EXPANSION_CANDIDATES.MY, 'MY');
  if (params?.myTeams) registerDomestic(params.myTeams, 'MY');

  const globalEntries = Object.entries(GLOBAL_REGION_POOLS) as [
    Exclude<GlobalRegionCode, 'PH' | 'ID' | 'MY'>,
    IntlTeam[],
  ][];
  for (const [regionCode, pool] of globalEntries) {
    for (const t of pool) {
      const canonicalId = getCanonicalMilpTeamId({ ...t, region: regionCode });
      if (!canonicalId) continue;
      catalog[canonicalId] = {
        id: canonicalId,
        logoTeamId: t.id,
        name: t.name,
        shortName: t.shortName,
        region: regionCode,
        country: resolveTeamCountry(canonicalId, regionCode),
        color: t.color,
        power: t.power ?? 78,
      };
    }
  }

  return catalog;
}

export function createEmptyMilpCommittedState(params?: {
  idTeams?: Team[];
  phTeams?: Team[];
  myTeams?: Team[];
}): MilpCommittedState {
  const catalog = buildMilpCatalog(params);
  const teams: Record<string, MilpTeamRecord> = {};
  for (const entry of Object.values(catalog)) {
    teams[entry.id] = {
      id: entry.id,
      logoTeamId: entry.logoTeamId,
      name: entry.name,
      shortName: entry.shortName,
      region: entry.region,
      country: entry.country,
      color: entry.color,
      rating: BASE_MILP_RATING,
      peakRating: BASE_MILP_RATING,
      wins: 0,
      draws: 0,
      losses: 0,
      mplTitles: 0,
      mscTitles: 0,
      mseriesTitles: 0,
      regionalProTitles: 0,
      bTierTitles: 0,
      titles: [],
    };
  }
  return {
    teams,
    countryRecords: {},
    prevRanks: {},
    prevRatings: {},
    prevRegionRanks: {},
    prevRegionRatings: {},
    committedPhasesCount: 0,
    lastUpdatedLabel: 'Season 0 Baseline (1000.0)',
  };
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

function symmetricRound1(val: number): number {
  const absRounded = Math.round(Math.abs(val) * 10) / 10;
  return val < 0 ? -absRounded : absRounded;
}

/**
 * Expected score probability (FIFA SUM / Elo logistic curve with 600 scaling factor).
 */
export function calculateExpectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + 10 ** ((ratingB - ratingA) / FIFA_ELO_DIVISOR));
}

/**
 * Margin dominance multiplier: clean sweeps (2-0, 3-0, 4-0, 4-1) gain +10% adjustment.
 */
export function calculateDominanceMultiplier(scoreA: number, scoreB: number): number {
  const margin = Math.abs(scoreA - scoreB);
  const maxScore = Math.max(scoreA, scoreB);
  if (margin >= 3) return 1.1; // 3-0, 4-0, 4-1
  if (maxScore === 2 && margin === 2) return 1.1; // 2-0 sweep
  return 1.0;
}

function ensureTeamRecord(
  map: Record<string, MilpTeamRecord>,
  teamId: string,
  catalog: Record<string, MilpCatalogEntry>
): MilpTeamRecord | null {
  if (map[teamId]) return map[teamId];
  const entry = catalog[teamId];
  if (!entry) return null;
  const fresh: MilpTeamRecord = {
    id: entry.id,
    logoTeamId: entry.logoTeamId,
    name: entry.name,
    shortName: entry.shortName,
    region: entry.region,
    country: entry.country,
    color: entry.color,
    rating: BASE_MILP_RATING,
    peakRating: BASE_MILP_RATING,
    wins: 0,
    draws: 0,
    losses: 0,
    mplTitles: 0,
    mscTitles: 0,
    mseriesTitles: 0,
    regionalProTitles: 0,
    bTierTitles: 0,
    titles: [],
  };
  map[teamId] = fresh;
  return fresh;
}

/**
 * Pure reducer applying tournament MILP match events and podium bonuses
 * onto a cloned map of team records. Evaluates all match deltas against
 * tournament-entry base ratings (FIFA window batching) so wins/losses are
 * accumulated cleanly and only applied once at tournament conclusion.
 */
export function applyMilpEvents(
  baseTeams: Record<string, MilpTeamRecord>,
  events: MilpMatchEvent[],
  bonuses: MilpPodiumBonusEvent[],
  catalog: Record<string, MilpCatalogEntry>
): Record<string, MilpTeamRecord> {
  const next: Record<string, MilpTeamRecord> = {};
  const baseRatings: Record<string, number> = {};
  const matchDeltas: Record<string, number> = {};

  for (const [id, rec] of Object.entries(baseTeams)) {
    next[id] = {
      ...rec,
      country: rec.country ?? resolveTeamCountry(rec.id, rec.region),
      regionalProTitles: rec.regionalProTitles ?? 0,
      bTierTitles: rec.bTierTitles ?? 0,
      titles: rec.titles ? [...rec.titles] : [],
    };
    baseRatings[id] = rec.rating;
  }
  for (const entry of Object.values(catalog)) {
    if (!next[entry.id]) {
      next[entry.id] = {
        id: entry.id,
        logoTeamId: entry.logoTeamId,
        name: entry.name,
        shortName: entry.shortName,
        region: entry.region,
        country: entry.country,
        color: entry.color,
        rating: BASE_MILP_RATING,
        peakRating: BASE_MILP_RATING,
        wins: 0,
        draws: 0,
        losses: 0,
        mplTitles: 0,
        mscTitles: 0,
        mseriesTitles: 0,
        regionalProTitles: 0,
        bTierTitles: 0,
        titles: [],
      };
      baseRatings[entry.id] = BASE_MILP_RATING;
    }
  }

  for (const ev of events) {
    if (ev.teamAId === ev.teamBId) continue;
    const recA = ensureTeamRecord(next, ev.teamAId, catalog);
    const recB = ensureTeamRecord(next, ev.teamBId, catalog);
    if (!recA || !recB) continue;

    if (baseRatings[recA.id] === undefined) baseRatings[recA.id] = recA.rating;
    if (baseRatings[recB.id] === undefined) baseRatings[recB.id] = recB.rating;

    const expectedA = calculateExpectedScore(baseRatings[recA.id], baseRatings[recB.id]);
    const dominance = calculateDominanceMultiplier(ev.scoreA, ev.scoreB);

    const rawDeltaA = ev.importance * dominance * (ev.resultA - expectedA);
    let deltaA = symmetricRound1(rawDeltaA);
    let deltaB = -deltaA;

    if (deltaA < 0) {
      const multA = ev.lossMultiplierA ?? 1;
      deltaA = symmetricRound1(deltaA * (1 - ev.lossProtection) * multA);
    }
    if (deltaB < 0) {
      const multB = ev.lossMultiplierB ?? 1;
      deltaB = symmetricRound1(deltaB * (1 - ev.lossProtection) * multB);
    }

    matchDeltas[recA.id] = round1((matchDeltas[recA.id] ?? 0) + deltaA);
    matchDeltas[recB.id] = round1((matchDeltas[recB.id] ?? 0) + deltaB);

    if (ev.resultA === 1) {
      recA.wins += 1;
      recB.losses += 1;
    } else if (ev.resultA === 0) {
      recB.wins += 1;
      recA.losses += 1;
    } else {
      recA.draws += 1;
      recB.draws += 1;
    }
  }

  for (const [id, netDelta] of Object.entries(matchDeltas)) {
    const rec = next[id];
    if (!rec || netDelta === 0) continue;
    rec.rating = Math.max(MIN_MILP_RATING, round1(rec.rating + netDelta));
    rec.peakRating = Math.max(rec.peakRating, rec.rating);
  }

  for (const b of bonuses) {
    const rec = ensureTeamRecord(next, b.teamId, catalog);
    if (!rec) continue;
    if (b.bonus !== 0) {
      rec.rating = Math.max(MIN_MILP_RATING, round1(rec.rating + b.bonus));
      rec.peakRating = Math.max(rec.peakRating, rec.rating);
    }
    if (b.titleType === 'mpl') rec.mplTitles += 1;
    else if (b.titleType === 'msc') rec.mscTitles += 1;
    else if (b.titleType === 'mseries') rec.mseriesTitles += 1;
    else if (b.titleType === 'regional_pro' || b.titleType === 'cup_a') {
      rec.regionalProTitles = (rec.regionalProTitles ?? 0) + 1;
    } else if (b.titleType === 'cup_b') {
      rec.bTierTitles = (rec.bTierTitles ?? 0) + 1;
    }

    if (b.titleAward) {
      const existing = rec.titles ?? [];
      if (!existing.some((t) => t.id === b.titleAward!.id)) {
        rec.titles = [...existing, b.titleAward];
      }
    }
  }

  return next;
}

const MPL_PLAYOFF_ORDER: PlayoffMatchId[] = [
  'pi_m1',
  'pi_final',
  'qf_1',
  'qf_2',
  'qf_3',
  'qf_4',
  'r1_m1',
  'r1_m2',
  'r2_m1',
  'r2_m2',
  'ub_final',
  'lb_r1_1',
  'lb_r1_2',
  'lb_r2_1',
  'lb_r2_2',
  'lb_semi',
  'lb_final',
  'third_place',
  'grand_final',
];

interface OrderedRegItem {
  week: number;
  day: number;
  regionOrder: number;
  order: number;
  pairKey: string;
  event: MilpMatchEvent;
}

function collectLeagueRegularEvents(params: {
  region: 'ID' | 'PH' | 'MY';
  regionOrder: number;
  seasonNumber: number;
  teamCount: number;
  matchups: Record<string, PairMatchup>;
  seriesMode: RegionalSeriesMode;
}): OrderedRegItem[] {
  const items: OrderedRegItem[] = [];
  const pairs = Object.entries(params.matchups);
  const weight = computeDomesticRegularWeight(params.teamCount, true);

  for (const [pairKey, pair] of pairs) {
    const singleMeeting = pair.meetings === 1 || pair.leg2Week === 0;
    const checkLeg = (
      leg: PairMatchup['leg1'],
      week: number,
      day: number,
      order: number,
      legTag: string
    ) => {
      if (!leg) return;
      const g1 = leg.team1Games;
      const g2 = leg.team2Games;
      let resultA: 0 | 0.5 | 1 | null = null;
      if (params.seriesMode === 'bo2') {
        if (g1 === 2 && g2 === 0) resultA = 1;
        else if (g2 === 2 && g1 === 0) resultA = 0;
        else if (g1 === 1 && g2 === 1) resultA = 0.5;
      } else {
        if (g1 >= 2 && g1 > g2) resultA = 1;
        else if (g2 >= 2 && g2 > g1) resultA = 0;
      }
      if (resultA === null) return;
      items.push({
        week,
        day,
        regionOrder: params.regionOrder,
        order,
        pairKey: `${pairKey}:${legTag}`,
        event: {
          teamAId: pair.team1Id,
          teamBId: pair.team2Id,
          resultA,
          scoreA: g1,
          scoreB: g2,
          importance: weight,
          lossProtection: DOMESTIC_LOSS_PROTECTION,
          lossMultiplierA: MPL_LOSS_PENALTY_MULTIPLIER,
          lossMultiplierB: MPL_LOSS_PENALTY_MULTIPLIER,
          label: `MPL ${params.region} S${params.seasonNumber} W${week}`,
        },
      });
    };

    checkLeg(
      pair.leg1,
      pair.leg1Week,
      pair.leg1Day ?? 1,
      pair.leg1Order ?? 0,
      '1'
    );
    if (!singleMeeting) {
      checkLeg(
        pair.leg2,
        pair.leg2Week,
        pair.leg2Day ?? 1,
        pair.leg2Order ?? 0,
        '2'
      );
    }
  }

  return items;
}

export function getMplPlayoffMatchWeight(
  mId: PlayoffMatchId,
  playoffFormat: PlayoffFormat
): number {
  if (mId === 'grand_final') return MILP_WEIGHTS.MPL_GRAND_FINAL;
  if (mId === 'pi_m1' || mId === 'pi_final') return MILP_WEIGHTS.MPL_PLAYIN;
  if (
    mId === 'lb_r1_1' ||
    mId === 'lb_r1_2' ||
    mId === 'lb_r2_1' ||
    mId === 'lb_r2_2' ||
    mId === 'lb_semi' ||
    mId === 'lb_final' ||
    mId === 'third_place'
  ) {
    return MILP_WEIGHTS.MPL_LOWER_BRACKET;
  }
  if (playoffFormat === 'gauntlet_top6') {
    if (mId === 'r1_m1' || mId === 'r1_m2') return MILP_WEIGHTS.MPL_LOWER_BRACKET;
    if (mId === 'r2_m1' || mId === 'r2_m2') return 4.5;
  }
  if (playoffFormat === 'gauntlet_top8') {
    if (mId === 'qf_4' || mId === 'qf_3' || mId === 'qf_2' || mId === 'r1_m1') {
      return MILP_WEIGHTS.MPL_LOWER_BRACKET;
    }
    if (mId === 'r1_m2' || mId === 'r2_m2') return 4.5;
  }
  return MILP_WEIGHTS.MPL_PLAYOFF;
}

function collectLeaguePlayoffEvents(params: {
  region: 'ID' | 'PH' | 'MY';
  seasonNumber: number;
  bracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  playoffFormat: PlayoffFormat;
}): { events: MilpMatchEvent[]; bonuses: MilpPodiumBonusEvent[] } {
  const events: MilpMatchEvent[] = [];
  const bonuses: MilpPodiumBonusEvent[] = [];

  for (const mId of MPL_PLAYOFF_ORDER) {
    const m = params.bracket[mId];
    if (
      !m ||
      !m.topTeam ||
      !m.bottomTeam ||
      !m.winner ||
      m.topScore === null ||
      m.bottomScore === null
    ) {
      continue;
    }
    const resultA: 0 | 1 = m.winner.id === m.topTeam.id ? 1 : 0;
    events.push({
      teamAId: m.topTeam.id,
      teamBId: m.bottomTeam.id,
      resultA,
      scoreA: m.topScore,
      scoreB: m.bottomScore,
      importance: getMplPlayoffMatchWeight(mId, params.playoffFormat),
      lossProtection: PLAYOFF_LOSS_PROTECTION,
      lossMultiplierA: MPL_LOSS_PENALTY_MULTIPLIER,
      lossMultiplierB: MPL_LOSS_PENALTY_MULTIPLIER,
      label: `MPL ${params.region} S${params.seasonNumber} ${m.roundLabel}`,
    });
  }

  const gf = params.bracket.grand_final;
  if (gf?.winner && gf?.loser) {
    const editionName = `MPL ${params.region} S${params.seasonNumber}`;
    bonuses.push({
      teamId: gf.winner.id,
      bonus: MILP_PODIUM_BONUS.MPL_CHAMPION,
      titleType: 'mpl',
      titleAward: {
        id: `mpl:${params.region}:s${params.seasonNumber}`,
        name: editionName,
        tier: 'A',
        category: 'mpl',
        seasonLabel: `Season ${params.seasonNumber}`,
      },
    });
    bonuses.push({
      teamId: gf.loser.id,
      bonus: MILP_PODIUM_BONUS.MPL_RUNNER_UP,
    });

    const thirdTeam = getBracketThirdPlace(params.bracket, params.playoffFormat);
    if (thirdTeam && thirdTeam.id !== gf.winner.id && thirdTeam.id !== gf.loser.id) {
      bonuses.push({
        teamId: thirdTeam.id,
        bonus: MILP_PODIUM_BONUS.MPL_THIRD,
      });
    }
  }

  return { events, bonuses };
}

const CHALLENGER_LEAGUE_META: Record<
  string,
  { name: string; tier: 'A' | 'B'; region: GlobalRegionCode | 'CROSS' }
> = {
  EECA: { name: 'MCC EECA', tier: 'A', region: 'EECA' },
  TR: { name: 'MTC Türkiye', tier: 'A', region: 'TR' },
  MENA: { name: 'MPL MENA', tier: 'A', region: 'MENA' },
  KH: { name: 'MPL Cambodia', tier: 'A', region: 'KH' },
  SG: { name: 'MPL Singapore', tier: 'A', region: 'SG' },
  LATAM: { name: 'MPL LATAM', tier: 'A', region: 'LATAM' },
  MM: { name: 'Myanmar League', tier: 'B', region: 'MM' },
  CN: { name: 'China MLBB Series', tier: 'B', region: 'CN' },
  VN: { name: 'Vietnam MLBB Series', tier: 'B', region: 'VN' },
  EU: { name: 'European MLBB Cup', tier: 'B', region: 'EU' },
  SA_ASIA: { name: 'South Asia Championship', tier: 'B', region: 'SA_ASIA' },
  WILDCARD: { name: 'Wildcard Championship', tier: 'B', region: 'CROSS' },
};

function simBestOfSeries(
  powerA: number,
  powerB: number,
  firstTo: number,
  rng: () => number
): { scoreA: number; scoreB: number; aWon: boolean } {
  const probGameA = 1 / (1 + 10 ** ((powerB - powerA) / 18));
  let sA = 0;
  let sB = 0;
  while (sA < firstTo && sB < firstTo) {
    if (rng() < probGameA) sA += 1;
    else sB += 1;
  }
  return { scoreA: sA, scoreB: sB, aWon: sA > sB };
}

/**
 * Simulates parallel Regional Challenger splits for ALL 15 non-MPL regions
 * (`EECA, TR, MENA, MM, KH, SG, LATAM, CN, VN, EU, SA_ASIA`, plus `NA/MGL/TH/JP` Wildcard circuit)
 * using the 24-point Challenger seasonal budget.
 * At split completion (progressRatio >= 1), crowns each region's champion (A-Tier / B-Tier).
 */
export function extractChallengerSplitsMilpEvents(params: {
  cycleSeed: string;
  progressRatio: number;
  seasonYear?: number;
  splitLabel?: string;
}): OrderedRegItem[];
export function extractChallengerSplitsMilpEvents(params: {
  cycleSeed: string;
  progressRatio: number;
  seasonYear?: number;
  splitLabel?: string;
}): OrderedRegItem[] {
  return extractChallengerSplitsDetailed(params).items;
}

function extractChallengerSplitsDetailed(params: {
  cycleSeed: string;
  progressRatio: number;
  seasonYear?: number;
  splitLabel?: string;
}): {
  items: OrderedRegItem[];
  finalEvents: MilpMatchEvent[];
  bonuses: MilpPodiumBonusEvent[];
  archives: ArchivedRegionalTournament[];
  contendersByRegion: Map<GlobalRegionCode, string[]>;
} {
  const ratio = Math.min(1, Math.max(0, params.progressRatio));
  const emptyResult = {
    items: [] as OrderedRegItem[],
    finalEvents: [] as MilpMatchEvent[],
    bonuses: [] as MilpPodiumBonusEvent[],
    archives: [] as ArchivedRegionalTournament[],
    contendersByRegion: new Map<GlobalRegionCode, string[]>(),
  };
  if (ratio <= 0) return emptyResult;

  const seasonYear = params.seasonYear ?? 0;
  const splitLabel = params.splitLabel ?? `Musim ${seasonYear}`;

  const buckets: { key: string; regionOrder: number; teams: IntlTeam[] }[] = [
    { key: 'EECA', regionOrder: 3, teams: GLOBAL_REGION_POOLS.EECA },
    { key: 'TR', regionOrder: 4, teams: GLOBAL_REGION_POOLS.TR },
    { key: 'MENA', regionOrder: 5, teams: GLOBAL_REGION_POOLS.MENA },
    { key: 'MM', regionOrder: 6, teams: GLOBAL_REGION_POOLS.MM },
    { key: 'KH', regionOrder: 7, teams: GLOBAL_REGION_POOLS.KH },
    { key: 'SG', regionOrder: 8, teams: GLOBAL_REGION_POOLS.SG },
    { key: 'LATAM', regionOrder: 9, teams: GLOBAL_REGION_POOLS.LATAM },
    { key: 'CN', regionOrder: 10, teams: GLOBAL_REGION_POOLS.CN },
    { key: 'VN', regionOrder: 11, teams: GLOBAL_REGION_POOLS.VN },
    { key: 'EU', regionOrder: 12, teams: GLOBAL_REGION_POOLS.EU },
    { key: 'SA_ASIA', regionOrder: 13, teams: GLOBAL_REGION_POOLS.SA_ASIA },
    {
      key: 'WILDCARD',
      regionOrder: 14,
      teams: [
        ...GLOBAL_REGION_POOLS.NA,
        ...GLOBAL_REGION_POOLS.MGL,
        ...GLOBAL_REGION_POOLS.TH,
        ...GLOBAL_REGION_POOLS.JP,
      ],
    },
  ];

  const items: OrderedRegItem[] = [];
  const finalEvents: MilpMatchEvent[] = [];
  const bonuses: MilpPodiumBonusEvent[] = [];
  const archives: ArchivedRegionalTournament[] = [];
  const contendersByRegion = new Map<GlobalRegionCode, string[]>();

  for (const bucket of buckets) {
    const rng = mulberry32(hashSeed(`${params.cycleSeed}:challenger:${bucket.key}`));
    const canonicalByTeam = new Map<string, { cid: string; team: IntlTeam }>();
    const teamIds: string[] = [];
    for (const t of bucket.teams) {
      const cid = getCanonicalMilpTeamId(t);
      if (cid) {
        teamIds.push(cid);
        canonicalByTeam.set(cid, { cid, team: t });
      }
    }
    if (teamIds.length < 2) continue;

    const rounds = teamIds.length >= 8 ? 1 : teamIds.length <= 3 ? 4 : 2;
    const matchesPerTeam = (teamIds.length - 1) * rounds;
    const weight = Math.min(
      1.2,
      Math.max(0.4, Math.round((CHALLENGER_SEASON_BUDGET / Math.max(1, matchesPerTeam)) * 10) / 10)
    );

    const formMap = new Map<string, number>();
    const statsMap = new Map<
      string,
      { wins: number; losses: number; played: number; gameLosses: number; gd: number }
    >();
    for (const cid of teamIds) {
      const t = canonicalByTeam.get(cid)!.team;
      formMap.set(cid, (t.power ?? 78) + (rng() - 0.5) * 8);
      statsMap.set(cid, { wins: 0, losses: 0, played: 0, gameLosses: 0, gd: 0 });
    }

    const rawPairs: { idA: string; idB: string }[] = [];
    for (let r = 0; r < rounds; r++) {
      const roundPairs: [string, string][] = [];
      for (let i = 0; i < teamIds.length; i++) {
        for (let j = i + 1; j < teamIds.length; j++) {
          roundPairs.push(r % 2 === 0 ? [teamIds[i], teamIds[j]] : [teamIds[j], teamIds[i]]);
        }
      }
      for (let i = roundPairs.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [roundPairs[i], roundPairs[j]] = [roundPairs[j], roundPairs[i]];
      }
      roundPairs.forEach(([idA, idB]) => {
        rawPairs.push({ idA, idB });
      });
    }

    const total = rawPairs.length;
    const targetPlayed = ratio >= 1 ? total : Math.floor(total * ratio);

    for (let i = 0; i < targetPlayed; i++) {
      const p = rawPairs[i];
      const fA = formMap.get(p.idA) ?? 78;
      const fB = formMap.get(p.idB) ?? 78;
      const probA = 1 / (1 + 10 ** ((fB - fA) / 18));
      const aWins = rng() < probA;
      const dominantWin = rng() < (aWins ? probA : 1 - probA) * 0.72;
      const scoreA = aWins ? 2 : dominantWin ? 0 : 1;
      const scoreB = aWins ? (dominantWin ? 0 : 1) : 2;
      const approxWeek = Math.max(1, Math.ceil(((i + 1) / Math.max(1, total)) * 6));

      const sA = statsMap.get(p.idA)!;
      const sB = statsMap.get(p.idB)!;
      sA.played += 1;
      sB.played += 1;
      sA.gameLosses += scoreB;
      sB.gameLosses += scoreA;
      if (aWins) {
        sA.wins += 1;
        sB.losses += 1;
      } else {
        sB.wins += 1;
        sA.losses += 1;
      }
      sA.gd += scoreA - scoreB;
      sB.gd += scoreB - scoreA;

      items.push({
        week: approxWeek,
        day: ((i % 3) + 1) as 1 | 2 | 3,
        regionOrder: bucket.regionOrder,
        order: i,
        pairKey: `${bucket.key}_${i}_${p.idA}_${p.idB}`,
        event: {
          teamAId: p.idA,
          teamBId: p.idB,
          resultA: aWins ? 1 : 0,
          scoreA,
          scoreB,
          importance: weight,
          lossProtection: DOMESTIC_LOSS_PROTECTION,
          label: `${bucket.key} Regional Split`,
        },
      });
    }

    if (ratio >= 1) {
      const ranked = [...teamIds].sort((id1, id2) => {
        const s1 = statsMap.get(id1)!;
        const s2 = statsMap.get(id2)!;
        if (s2.wins !== s1.wins) return s2.wins - s1.wins;
        if (s2.gd !== s1.gd) return s2.gd - s1.gd;
        return (formMap.get(id2) ?? 78) - (formMap.get(id1) ?? 78);
      });

      const meta = CHALLENGER_LEAGUE_META[bucket.key];
      if (meta && ranked.length >= 5) {
        const bracketMin = 5;
        const bracketMax = Math.min(10, ranked.length);
        const targetBracketSize =
          bracketMax <= bracketMin
            ? bracketMin
            : bucket.key === 'EECA' || bucket.key === 'MENA' || bucket.key === 'LATAM' || bucket.key === 'WILDCARD'
              ? 6 + Math.floor(rng() * (bracketMax - 5))
              : bracketMax;
        const bracketTeamIds = ranked.slice(0, targetBracketSize);
        const teamMetaMap: Record<string, BracketTeamMeta> = {};
        for (const cid of bracketTeamIds) {
          const tInfo = canonicalByTeam.get(cid)!.team;
          teamMetaMap[cid] = {
            id: cid,
            logoTeamId: tInfo.id,
            name: tInfo.name,
            shortName: tInfo.shortName,
            region: normalizeRegionCode(tInfo.region),
            color: tInfo.color,
            rating: formMap.get(cid) ?? 78,
          };
        }

        const titleName = `${meta.name} S${seasonYear}`;
        const archiveId = `${params.cycleSeed}:reg:${bucket.key}`;
        const gfFirstTo = seasonYear <= 5 ? 3 : 4;
        const poImportanceBase =
          meta.tier === 'A'
            ? MILP_WEIGHTS.REGIONAL_PRO_FINAL
            : MILP_WEIGHTS.CUP_B;

        const simmed = simulateVariedBracket({
          name: titleName,
          teamIds: bracketTeamIds,
          teamMap: teamMetaMap,
          rng,
          gfFirstTo,
          matchFirstTo: 2,
          baseImportance: poImportanceBase,
        });

        if (simmed) {
          const champId = simmed.championId;
          const runnerId = simmed.runnerUpId;
          const champInfo = canonicalByTeam.get(champId)!.team;
          const runnerInfo = canonicalByTeam.get(runnerId)!.team;

          const badges = evaluateLocalEditionBadges({
            stats: teamIds.map((cid) => {
              const st = statsMap.get(cid)!;
              const po = simmed.poStatsByTeam.get(cid) ?? { played: 0, losses: 0, gameLosses: 0 };
              const tInfo = canonicalByTeam.get(cid)!.team;
              return {
                teamId: cid,
                teamName: tInfo.name,
                shortName: tInfo.shortName,
                regMatchesPlayed: st.played,
                regMatchLosses: st.losses,
                regGameLosses: st.gameLosses,
                poMatchesPlayed: po.played,
                poMatchLosses: po.losses,
                poGameLosses: po.gameLosses,
              };
            }),
            championId: champId,
            championName: champInfo.name,
            tournamentName: meta.name,
            seasonLabel: `S${seasonYear}`,
          });

          finalEvents.push(...simmed.events);

          bonuses.push({
            teamId: champId,
            bonus:
              meta.tier === 'A'
                ? MILP_PODIUM_BONUS.REGIONAL_PRO_CHAMPION
                : MILP_PODIUM_BONUS.B_TIER_CHAMPION,
            titleType: meta.tier === 'A' ? 'regional_pro' : 'cup_b',
            titleAward: {
              id: archiveId,
              name: titleName,
              tier: meta.tier,
              category: meta.tier === 'A' ? 'regional_pro' : 'cup_b',
              seasonLabel: splitLabel,
            },
          });
          if (meta.tier === 'A') {
            bonuses.push({
              teamId: runnerId,
              bonus: MILP_PODIUM_BONUS.REGIONAL_PRO_RUNNER_UP,
            });
          }

          archives.push({
            id: archiveId,
            year: seasonYear,
            splitLabel,
            name: titleName,
            tier: meta.tier,
            region: meta.region,
            championId: champId,
            championLogoId: champInfo.id,
            championName: champInfo.name,
            championShortName: champInfo.shortName,
            championRegion: normalizeRegionCode(champInfo.region),
            championColor: champInfo.color,
            runnerUpId: runnerId,
            runnerUpLogoId: runnerInfo.id,
            runnerUpName: runnerInfo.name,
            runnerUpShortName: runnerInfo.shortName,
            runnerUpRegion: normalizeRegionCode(runnerInfo.region),
            runnerUpColor: runnerInfo.color,
            finalScore: simmed.finalScore,
            badges,
            bracket: simmed.bracket,
            bracketFormat: simmed.bracketFormat,
            teamCount: simmed.teamCount,
          });
        }
      }

      for (const cid of ranked) {
        const reg = normalizeRegionCode(canonicalByTeam.get(cid)!.team.region);
        const list = contendersByRegion.get(reg) ?? [];
        list.push(cid);
        contendersByRegion.set(reg, list);
      }
    }
  }

  return { items, finalEvents, bonuses, archives, contendersByRegion };
}

interface BracketTeamMeta {
  id: string;
  logoTeamId: string;
  name: string;
  shortName: string;
  region: GlobalRegionCode;
  color: string;
  rating: number;
}

function chooseBracketFormat(teamCount: number, rng: () => number): RegionalBracketFormat {
  if (teamCount <= 5) return 'se5_playin';
  if (teamCount === 6) {
    const opts: RegionalBracketFormat[] = ['hybrid6_bye', 'gauntlet_top6', 'double_elim_6'];
    return opts[Math.floor(rng() * opts.length)];
  }
  if (teamCount === 7) return 'se7_bye';
  if (teamCount === 8) return 'se8_full';
  if (teamCount === 9) return 'se9_playin';
  return 'se10_playin';
}

function simulateVariedBracket(params: {
  name: string;
  teamIds: string[];
  teamMap: Record<string, BracketTeamMeta>;
  rng: () => number;
  gfFirstTo: number;
  matchFirstTo: number;
  baseImportance: number;
}): {
  bracketFormat: RegionalBracketFormat;
  teamCount: number;
  events: MilpMatchEvent[];
  bracket: ArchivedTournamentMatch[];
  championId: string;
  runnerUpId: string;
  finalScore: string;
  poStatsByTeam: Map<string, { played: number; losses: number; gameLosses: number }>;
} | null {
  const uniqueIds = Array.from(new Set(params.teamIds)).filter((id) => Boolean(params.teamMap[id]));
  if (uniqueIds.length < 5) return null;
  const seeds = uniqueIds.slice(0, 10);
  const teamCount = seeds.length;
  const bracketFormat = chooseBracketFormat(teamCount, params.rng);

  // Keep cumulative MILP impact calm even when brackets have 8–10 matches
  const matchWeightScale =
    bracketFormat === 'double_elim_6'
      ? 0.45
      : teamCount >= 9
        ? 0.48
        : teamCount >= 7
          ? 0.55
          : 0.65;
  const weight = Math.max(0.25, Math.round(params.baseImportance * matchWeightScale * 100) / 100);
  const gfWeight = Math.max(weight, Math.round(params.baseImportance * 0.85 * 100) / 100);

  const events: MilpMatchEvent[] = [];
  const bracket: ArchivedTournamentMatch[] = [];
  const poStatsByTeam = new Map<string, { played: number; losses: number; gameLosses: number }>();

  const bumpPo = (id: string, lost: boolean, gl: number) => {
    const cur = poStatsByTeam.get(id) ?? { played: 0, losses: 0, gameLosses: 0 };
    cur.played += 1;
    if (lost) cur.losses += 1;
    cur.gameLosses += gl;
    poStatsByTeam.set(id, cur);
  };

  const play = (
    stage: string,
    label: string,
    idA: string,
    idB: string,
    firstTo: number,
    isFinal = false
  ): { winner: string; loser: string; scoreA: number; scoreB: number } => {
    const tA = params.teamMap[idA];
    const tB = params.teamMap[idB];
    const res = simBestOfSeries(tA.rating, tB.rating, firstTo, params.rng);
    events.push({
      teamAId: idA,
      teamBId: idB,
      resultA: res.aWon ? 1 : 0,
      scoreA: res.scoreA,
      scoreB: res.scoreB,
      importance: isFinal ? gfWeight : weight,
      lossProtection: PLAYOFF_LOSS_PROTECTION,
      label: `${params.name} ${label}`,
    });
    bumpPo(idA, !res.aWon, res.scoreB);
    bumpPo(idB, res.aWon, res.scoreA);
    bracket.push({
      stage,
      label,
      team1Name: tA.name,
      team1ShortName: tA.shortName,
      team1LogoId: tA.logoTeamId,
      team1Color: tA.color,
      team1Region: tA.region,
      team2Name: tB.name,
      team2ShortName: tB.shortName,
      team2LogoId: tB.logoTeamId,
      team2Color: tB.color,
      team2Region: tB.region,
      score1: res.scoreA,
      score2: res.scoreB,
      winner: res.aWon ? 1 : 2,
    });
    return {
      winner: res.aWon ? idA : idB,
      loser: res.aWon ? idB : idA,
      scoreA: res.scoreA,
      scoreB: res.scoreB,
    };
  };

  let championId = seeds[0];
  let runnerUpId = seeds[1];
  let finalScore = '3 - 1';

  if (bracketFormat === 'se5_playin') {
    const pi = play('pi_1', 'Play-In', seeds[3], seeds[4], params.matchFirstTo);
    const sf1 = play('sf1', 'Semifinal 1', seeds[0], pi.winner, params.matchFirstTo);
    const sf2 = play('sf2', 'Semifinal 2', seeds[1], seeds[2], params.matchFirstTo);
    play('third_place', 'Perebutan Juara 3', sf1.loser, sf2.loser, params.matchFirstTo);
    const gf = play('grand_final', 'Grand Final', sf1.winner, sf2.winner, params.gfFirstTo, true);
    championId = gf.winner;
    runnerUpId = gf.loser;
    finalScore = `${Math.max(gf.scoreA, gf.scoreB)} - ${Math.min(gf.scoreA, gf.scoreB)}`;
  } else if (bracketFormat === 'hybrid6_bye') {
    const qf1 = play('qf1', 'Quarterfinal 1', seeds[3], seeds[4], params.matchFirstTo);
    const qf2 = play('qf2', 'Quarterfinal 2', seeds[2], seeds[5], params.matchFirstTo);
    const sf1 = play('sf1', 'Semifinal 1', seeds[0], qf1.winner, params.matchFirstTo);
    const sf2 = play('sf2', 'Semifinal 2', seeds[1], qf2.winner, params.matchFirstTo);
    play('third_place', 'Perebutan Juara 3', sf1.loser, sf2.loser, params.matchFirstTo);
    const gf = play('grand_final', 'Grand Final', sf1.winner, sf2.winner, params.gfFirstTo, true);
    championId = gf.winner;
    runnerUpId = gf.loser;
    finalScore = `${Math.max(gf.scoreA, gf.scoreB)} - ${Math.min(gf.scoreA, gf.scoreB)}`;
  } else if (bracketFormat === 'gauntlet_top6') {
    const r1 = play('g_r1', 'Gauntlet R1', seeds[4], seeds[5], params.matchFirstTo);
    const r2 = play('g_r2', 'Gauntlet R2', seeds[3], r1.winner, params.matchFirstTo);
    const qf = play('g_qf', 'Gauntlet QF', seeds[2], r2.winner, params.matchFirstTo);
    const sf = play('g_sf', 'Gauntlet SF', seeds[1], qf.winner, params.matchFirstTo);
    const gf = play('grand_final', 'Grand Final', seeds[0], sf.winner, params.gfFirstTo, true);
    championId = gf.winner;
    runnerUpId = gf.loser;
    finalScore = `${Math.max(gf.scoreA, gf.scoreB)} - ${Math.min(gf.scoreA, gf.scoreB)}`;
  } else if (bracketFormat === 'double_elim_6') {
    const ubQf1 = play('ub_qf1', 'UB Quarterfinal 1', seeds[3], seeds[4], params.matchFirstTo);
    const ubQf2 = play('ub_qf2', 'UB Quarterfinal 2', seeds[2], seeds[5], params.matchFirstTo);
    const ubSf1 = play('ub_sf1', 'UB Semifinal 1', seeds[0], ubQf1.winner, params.matchFirstTo);
    const ubSf2 = play('ub_sf2', 'UB Semifinal 2', seeds[1], ubQf2.winner, params.matchFirstTo);
    const ubFin = play('ub_final', 'Upper Bracket Final', ubSf1.winner, ubSf2.winner, params.matchFirstTo);
    const lbR1_1 = play('lb_r1_1', 'LB Round 1-A', ubQf1.loser, ubSf2.loser, params.matchFirstTo);
    const lbR1_2 = play('lb_r1_2', 'LB Round 1-B', ubQf2.loser, ubSf1.loser, params.matchFirstTo);
    const lbSemi = play('lb_semi', 'LB Semifinal', lbR1_1.winner, lbR1_2.winner, params.matchFirstTo);
    const lbFin = play('lb_final', 'Lower Bracket Final', ubFin.loser, lbSemi.winner, params.matchFirstTo);
    const gf = play('grand_final', 'Grand Final', ubFin.winner, lbFin.winner, params.gfFirstTo, true);
    championId = gf.winner;
    runnerUpId = gf.loser;
    finalScore = `${Math.max(gf.scoreA, gf.scoreB)} - ${Math.min(gf.scoreA, gf.scoreB)}`;
  } else if (bracketFormat === 'se7_bye') {
    const qf1 = play('qf1', 'Quarterfinal 1', seeds[3], seeds[4], params.matchFirstTo);
    const qf2 = play('qf2', 'Quarterfinal 2', seeds[1], seeds[6], params.matchFirstTo);
    const qf3 = play('qf3', 'Quarterfinal 3', seeds[2], seeds[5], params.matchFirstTo);
    const sf1 = play('sf1', 'Semifinal 1', seeds[0], qf1.winner, params.matchFirstTo);
    const sf2 = play('sf2', 'Semifinal 2', qf2.winner, qf3.winner, params.matchFirstTo);
    play('third_place', 'Perebutan Juara 3', sf1.loser, sf2.loser, params.matchFirstTo);
    const gf = play('grand_final', 'Grand Final', sf1.winner, sf2.winner, params.gfFirstTo, true);
    championId = gf.winner;
    runnerUpId = gf.loser;
    finalScore = `${Math.max(gf.scoreA, gf.scoreB)} - ${Math.min(gf.scoreA, gf.scoreB)}`;
  } else if (bracketFormat === 'se8_full') {
    const qf1 = play('qf1', 'Quarterfinal 1', seeds[0], seeds[7], params.matchFirstTo);
    const qf2 = play('qf2', 'Quarterfinal 2', seeds[3], seeds[4], params.matchFirstTo);
    const qf3 = play('qf3', 'Quarterfinal 3', seeds[1], seeds[6], params.matchFirstTo);
    const qf4 = play('qf4', 'Quarterfinal 4', seeds[2], seeds[5], params.matchFirstTo);
    const sf1 = play('sf1', 'Semifinal 1', qf1.winner, qf2.winner, params.matchFirstTo);
    const sf2 = play('sf2', 'Semifinal 2', qf3.winner, qf4.winner, params.matchFirstTo);
    play('third_place', 'Perebutan Juara 3', sf1.loser, sf2.loser, params.matchFirstTo);
    const gf = play('grand_final', 'Grand Final', sf1.winner, sf2.winner, params.gfFirstTo, true);
    championId = gf.winner;
    runnerUpId = gf.loser;
    finalScore = `${Math.max(gf.scoreA, gf.scoreB)} - ${Math.min(gf.scoreA, gf.scoreB)}`;
  } else if (bracketFormat === 'se9_playin') {
    const pi1 = play('pi_1', 'Play-In', seeds[7], seeds[8], params.matchFirstTo);
    const qf1 = play('qf1', 'Quarterfinal 1', seeds[0], pi1.winner, params.matchFirstTo);
    const qf2 = play('qf2', 'Quarterfinal 2', seeds[3], seeds[4], params.matchFirstTo);
    const qf3 = play('qf3', 'Quarterfinal 3', seeds[1], seeds[6], params.matchFirstTo);
    const qf4 = play('qf4', 'Quarterfinal 4', seeds[2], seeds[5], params.matchFirstTo);
    const sf1 = play('sf1', 'Semifinal 1', qf1.winner, qf2.winner, params.matchFirstTo);
    const sf2 = play('sf2', 'Semifinal 2', qf3.winner, qf4.winner, params.matchFirstTo);
    play('third_place', 'Perebutan Juara 3', sf1.loser, sf2.loser, params.matchFirstTo);
    const gf = play('grand_final', 'Grand Final', sf1.winner, sf2.winner, params.gfFirstTo, true);
    championId = gf.winner;
    runnerUpId = gf.loser;
    finalScore = `${Math.max(gf.scoreA, gf.scoreB)} - ${Math.min(gf.scoreA, gf.scoreB)}`;
  } else {
    // se10_playin
    const pi1 = play('pi_1', 'Play-In 1', seeds[7], seeds[8], params.matchFirstTo);
    const pi2 = play('pi_2', 'Play-In 2', seeds[6], seeds[9], params.matchFirstTo);
    const qf1 = play('qf1', 'Quarterfinal 1', seeds[0], pi1.winner, params.matchFirstTo);
    const qf2 = play('qf2', 'Quarterfinal 2', seeds[3], seeds[4], params.matchFirstTo);
    const qf3 = play('qf3', 'Quarterfinal 3', seeds[1], pi2.winner, params.matchFirstTo);
    const qf4 = play('qf4', 'Quarterfinal 4', seeds[2], seeds[5], params.matchFirstTo);
    const sf1 = play('sf1', 'Semifinal 1', qf1.winner, qf2.winner, params.matchFirstTo);
    const sf2 = play('sf2', 'Semifinal 2', qf3.winner, qf4.winner, params.matchFirstTo);
    play('third_place', 'Perebutan Juara 3', sf1.loser, sf2.loser, params.matchFirstTo);
    const gf = play('grand_final', 'Grand Final', sf1.winner, sf2.winner, params.gfFirstTo, true);
    championId = gf.winner;
    runnerUpId = gf.loser;
    finalScore = `${Math.max(gf.scoreA, gf.scoreB)} - ${Math.min(gf.scoreA, gf.scoreB)}`;
  }

  return {
    bracketFormat,
    teamCount,
    events,
    bracket,
    championId,
    runnerUpId,
    finalScore,
    poStatsByTeam,
  };
}

function simulateTierCupVaried(params: {
  cupId: string;
  name: string;
  tier: 'A' | 'B';
  region: GlobalRegionCode | 'CROSS';
  seasonYear: number;
  splitLabel: string;
  teamIds: string[];
  catalog: Record<string, MilpCatalogEntry>;
  rng: () => number;
}): {
  events: MilpMatchEvent[];
  bonuses: MilpPodiumBonusEvent[];
  archive: ArchivedRegionalTournament;
} | null {
  const uniqueIds = Array.from(new Set(params.teamIds)).filter((id) => Boolean(params.catalog[id]));
  if (uniqueIds.length < 5) return null;

  const teamMap: Record<string, BracketTeamMeta> = {};
  for (const id of uniqueIds) {
    const c = params.catalog[id];
    teamMap[id] = {
      id: c.id,
      logoTeamId: c.logoTeamId,
      name: c.name,
      shortName: c.shortName,
      region: c.region,
      color: c.color,
      rating: c.power,
    };
  }

  const baseImportance = params.tier === 'A' ? MILP_WEIGHTS.CUP_A : MILP_WEIGHTS.CUP_B;
  const simmed = simulateVariedBracket({
    name: params.name,
    teamIds: uniqueIds,
    teamMap,
    rng: params.rng,
    gfFirstTo: params.tier === 'A' ? 3 : 2,
    matchFirstTo: 2,
    baseImportance,
  });
  if (!simmed) return null;

  const champ = params.catalog[simmed.championId];
  const runner = params.catalog[simmed.runnerUpId];

  const bonuses: MilpPodiumBonusEvent[] = [
    {
      teamId: simmed.championId,
      bonus:
        params.tier === 'A'
          ? MILP_PODIUM_BONUS.CUP_A_CHAMPION
          : MILP_PODIUM_BONUS.B_TIER_CHAMPION,
      titleType: params.tier === 'A' ? 'cup_a' : 'cup_b',
      titleAward: {
        id: params.cupId,
        name: params.name,
        tier: params.tier,
        category: params.tier === 'A' ? 'cup_a' : 'cup_b',
        seasonLabel: params.splitLabel,
      },
    },
  ];

  const participantRegions = Array.from(
    new Set(uniqueIds.map((id) => params.catalog[id].region))
  );
  const indonesianParticipants = uniqueIds
    .map((id) => params.catalog[id])
    .filter((c) => c.region === 'ID')
    .map((c) => ({ id: c.id, shortName: c.shortName, name: c.name }));

  return {
    events: simmed.events,
    bonuses,
    archive: {
      id: params.cupId,
      year: params.seasonYear,
      splitLabel: params.splitLabel,
      name: params.name,
      tier: params.tier,
      region: params.region,
      championId: champ.id,
      championLogoId: champ.logoTeamId,
      championName: champ.name,
      championShortName: champ.shortName,
      championRegion: champ.region,
      championColor: champ.color,
      runnerUpId: runner.id,
      runnerUpLogoId: runner.logoTeamId,
      runnerUpName: runner.name,
      runnerUpShortName: runner.shortName,
      runnerUpRegion: runner.region,
      runnerUpColor: runner.color,
      finalScore: simmed.finalScore,
      bracket: simmed.bracket,
      bracketFormat: simmed.bracketFormat,
      teamCount: simmed.teamCount,
      participantIds: uniqueIds,
      participantRegions,
      indonesianParticipants: indonesianParticipants.length > 0 ? indonesianParticipants : undefined,
    },
  };
}

/**
 * Extracts chronological MILP match events, championship bonuses, and regional/cup archives
 * from all 3 MPL leagues AND all 12 global Challenger regions + multi-tier Cups.
 */
export function extractMplPhaseMilpEvents(params: {
  idSeason: number;
  phSeason: number;
  mySeason: number;
  seasonYear?: number;
  splitLabel?: string;
  idTeams?: Team[];
  phTeams?: Team[];
  myTeams?: Team[];
  cycleSeed?: string;
  progressRatio?: number;
  idMatchups: Record<string, PairMatchup>;
  phMatchups: Record<string, PairMatchup>;
  myMatchups: Record<string, PairMatchup>;
  idSeriesMode: RegionalSeriesMode;
  phSeriesMode: RegionalSeriesMode;
  mySeriesMode: RegionalSeriesMode;
  idBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  phBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  myBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  idPlayoffFormat: PlayoffFormat;
  phPlayoffFormat: PlayoffFormat;
  myPlayoffFormat: PlayoffFormat;
}): {
  events: MilpMatchEvent[];
  bonuses: MilpPodiumBonusEvent[];
  regionalArchives: ArchivedRegionalTournament[];
} {
  const idCount = params.idTeams?.length ?? TEAMS.length;
  const phCount = params.phTeams?.length ?? MPL_PH_TEAMS.length;
  const myCount = params.myTeams?.length ?? MPL_MY_TEAMS.length;
  const seasonYear = params.seasonYear ?? Math.floor(params.idSeason / 2);
  const splitLabel =
    params.splitLabel ?? `Split ${params.idSeason % 2 === 0 ? 1 : 2} · Musim ${seasonYear}`;

  const regItems: OrderedRegItem[] = [
    ...collectLeagueRegularEvents({
      region: 'ID',
      regionOrder: 0,
      seasonNumber: params.idSeason,
      teamCount: idCount,
      matchups: params.idMatchups,
      seriesMode: params.idSeriesMode,
    }),
    ...collectLeagueRegularEvents({
      region: 'PH',
      regionOrder: 1,
      seasonNumber: params.phSeason,
      teamCount: phCount,
      matchups: params.phMatchups,
      seriesMode: params.phSeriesMode,
    }),
    ...collectLeagueRegularEvents({
      region: 'MY',
      regionOrder: 2,
      seasonNumber: params.mySeason,
      teamCount: myCount,
      matchups: params.myMatchups,
      seriesMode: params.mySeriesMode,
    }),
  ];

  const challengerDetail =
    params.cycleSeed && params.progressRatio && params.progressRatio > 0
      ? extractChallengerSplitsDetailed({
          cycleSeed: params.cycleSeed,
          progressRatio: params.progressRatio,
          seasonYear,
          splitLabel,
        })
      : {
          items: [] as OrderedRegItem[],
          finalEvents: [] as MilpMatchEvent[],
          bonuses: [] as MilpPodiumBonusEvent[],
          archives: [] as ArchivedRegionalTournament[],
          contendersByRegion: new Map<GlobalRegionCode, string[]>(),
        };

  if (challengerDetail.items.length > 0) {
    regItems.push(...challengerDetail.items);
  }

  regItems.sort((a, b) => {
    if (a.week !== b.week) return a.week - b.week;
    if (a.day !== b.day) return a.day - b.day;
    if (a.regionOrder !== b.regionOrder) return a.regionOrder - b.regionOrder;
    if (a.order !== b.order) return a.order - b.order;
    return a.pairKey.localeCompare(b.pairKey);
  });

  const idPo = collectLeaguePlayoffEvents({
    region: 'ID',
    seasonNumber: params.idSeason,
    bracket: params.idBracket,
    playoffFormat: params.idPlayoffFormat,
  });
  const phPo = collectLeaguePlayoffEvents({
    region: 'PH',
    seasonNumber: params.phSeason,
    bracket: params.phBracket,
    playoffFormat: params.phPlayoffFormat,
  });
  const myPo = collectLeaguePlayoffEvents({
    region: 'MY',
    seasonNumber: params.mySeason,
    bracket: params.myBracket,
    playoffFormat: params.myPlayoffFormat,
  });

  const cupEvents: MilpMatchEvent[] = [];
  const cupBonuses: MilpPodiumBonusEvent[] = [];
  const cupArchives: ArchivedRegionalTournament[] = [];

  if (params.cycleSeed && (params.progressRatio ?? 0) >= 1) {
    const catalog = buildMilpCatalog({
      idTeams: params.idTeams,
      phTeams: params.phTeams,
      myTeams: params.myTeams,
    });
    const cupRng = mulberry32(hashSeed(`${params.cycleSeed}:tier-cups`));
    const idStandings = computeStandings(
      params.idMatchups,
      undefined,
      params.idTeams ?? TEAMS,
      params.idPlayoffFormat,
      params.idSeriesMode
    );
    const phStandings = computeStandings(
      params.phMatchups,
      undefined,
      params.phTeams ?? MPL_PH_TEAMS,
      params.phPlayoffFormat,
      params.phSeriesMode
    );
    const myStandings = computeStandings(
      params.myMatchups,
      undefined,
      params.myTeams ?? MPL_MY_TEAMS,
      params.myPlayoffFormat,
      params.mySeriesMode
    );

    const pickSeed = (list: { team: { id: string } }[], idx: number) =>
      list[Math.min(idx, list.length - 1)]?.team.id;

    const pickUnique = (ids: (string | undefined)[], targetCount: number) => {
      const unique = Array.from(new Set(ids.filter((x): x is string => Boolean(x && catalog[x]))));
      return unique.slice(0, Math.min(10, Math.max(5, targetCount)));
    };
    const cont = (reg: GlobalRegionCode, idx: number) =>
      challengerDetail.contendersByRegion.get(reg)?.[idx];
    const randSize = (min: number, max: number) =>
      min + Math.floor(cupRng() * (Math.max(min, max) - min + 1));

    // A-Tier Cups (Invitational / Continental Masters — 6–8 teams varied brackets)
    const seaPool = [
      pickSeed(idStandings, 2),
      pickSeed(phStandings, 2),
      pickSeed(myStandings, 1),
      cont('SG', 0),
      cont('KH', 0),
      cont('MM', 0),
      cont('VN', 0),
      cont('TH', 0),
      pickSeed(idStandings, 3),
      pickSeed(phStandings, 3),
    ];
    const seaATeams = pickUnique(seaPool, randSize(6, 8));

    const seaCup = simulateTierCupVaried({
      cupId: `${params.cycleSeed}:cupA:sea`,
      name: `SPS Asia Challenge S${params.idSeason}`,
      tier: 'A',
      region: 'CROSS',
      seasonYear,
      splitLabel,
      teamIds: seaATeams,
      catalog,
      rng: cupRng,
    });
    if (seaCup) {
      cupEvents.push(...seaCup.events);
      cupBonuses.push(...seaCup.bonuses);
      cupArchives.push(seaCup.archive);
    }

    const globalPool = [
      cont('EECA', 0),
      cont('MENA', 0),
      cont('TR', 0),
      cont('LATAM', 0),
      cont('EU', 0),
      cont('CN', 0),
      cont('NA', 0),
      cont('MGL', 0),
      cont('EECA', 1),
      cont('MENA', 1),
    ];
    const globalATeams = pickUnique(globalPool, randSize(6, 8));
    const globalCup = simulateTierCupVaried({
      cupId: `${params.cycleSeed}:cupA:emea`,
      name: `Continental Masters S${params.idSeason}`,
      tier: 'A',
      region: 'CROSS',
      seasonYear,
      splitLabel,
      teamIds: globalATeams,
      catalog,
      rng: cupRng,
    });
    if (globalCup) {
      cupEvents.push(...globalCup.events);
      cupBonuses.push(...globalCup.bonuses);
      cupArchives.push(globalCup.archive);
    }

    // B-Tier Regional Challenger Cups (5–10 teams, varied brackets — Piala Nusantara ID removed as ID uses Club Cup phase)
    const phCupSize = randSize(5, Math.min(8, phStandings.length));
    const phStartIdx = Math.max(0, phStandings.length - phCupSize);
    const myCupSize = randSize(5, Math.min(8, myStandings.length));
    const myStartIdx = Math.max(0, myStandings.length - myCupSize);

    const bTierSpecs: {
      key: string;
      name: string;
      region: GlobalRegionCode | 'CROSS';
      ids: (string | undefined)[];
      targetCount: number;
    }[] = [
      {
        key: 'ph-open',
        name: `PH Challenger Cup S${params.phSeason}`,
        region: 'PH',
        ids: phStandings.slice(phStartIdx).map((s) => s.team.id),
        targetCount: phCupSize,
      },
      {
        key: 'my-open',
        name: `MY Open Cup S${params.mySeason}`,
        region: 'MY',
        ids: myStandings.slice(myStartIdx).map((s) => s.team.id),
        targetCount: myCupSize,
      },
      {
        key: 'emea-open',
        name: `EMEA Challenger Cup S${params.idSeason}`,
        region: 'CROSS',
        ids: [
          cont('EECA', 1),
          cont('MENA', 1),
          cont('TR', 1),
          cont('EU', 1),
          cont('EECA', 2),
          cont('MENA', 2),
          cont('TR', 2),
          cont('EU', 2),
          cont('EECA', 3),
          cont('MENA', 3),
        ],
        targetCount: randSize(6, 10),
      },
      {
        key: 'pacific-open',
        name: `Asia-LATAM Open Cup S${params.idSeason}`,
        region: 'CROSS',
        ids: [
          cont('KH', 1),
          cont('MM', 1),
          cont('LATAM', 1),
          cont('CN', 1),
          cont('SG', 1),
          cont('VN', 1),
          cont('SA_ASIA', 0),
          cont('LATAM', 2),
          cont('NA', 1),
          cont('MGL', 1),
        ],
        targetCount: randSize(6, 10),
      },
    ];

    for (const spec of bTierSpecs) {
      const resCup = simulateTierCupVaried({
        cupId: `${params.cycleSeed}:cupB:${spec.key}`,
        name: spec.name,
        tier: 'B',
        region: spec.region,
        seasonYear,
        splitLabel,
        teamIds: pickUnique(spec.ids, spec.targetCount),
        catalog,
        rng: cupRng,
      });
      if (resCup) {
        cupEvents.push(...resCup.events);
        cupBonuses.push(...resCup.bonuses);
        cupArchives.push(resCup.archive);
      }
    }
  }

  return {
    events: [
      ...regItems.map((item) => item.event),
      ...challengerDetail.finalEvents,
      ...idPo.events,
      ...phPo.events,
      ...myPo.events,
      ...cupEvents,
    ],
    bonuses: [
      ...idPo.bonuses,
      ...phPo.bonuses,
      ...myPo.bonuses,
      ...challengerDetail.bonuses,
      ...cupBonuses,
    ],
    regionalArchives: [...challengerDetail.archives, ...cupArchives],
  };
}

function intlPenaltyMultipliers(
  topRegionRaw: string | undefined,
  botRegionRaw: string | undefined,
  lossProtection: number
): { lossMultiplierA: number; lossMultiplierB: number } {
  if (lossProtection >= 1) return { lossMultiplierA: 1, lossMultiplierB: 1 };
  const topIsMpl = MPL_TIER_REGIONS.has(normalizeRegionCode(topRegionRaw));
  const botIsMpl = MPL_TIER_REGIONS.has(normalizeRegionCode(botRegionRaw));
  return {
    // Mild expectation risk if an MPL Tier-1 team drops a Group/Swiss match to a Challenger region
    lossMultiplierA: topIsMpl && !botIsMpl ? MPL_LOSS_PENALTY_MULTIPLIER : 1,
    lossMultiplierB: botIsMpl && !topIsMpl ? MPL_LOSS_PENALTY_MULTIPLIER : 1,
  };
}

function makeIntlEventFromResolved(
  m: IntlResolvedMatch,
  importance: number,
  lossProtection: number,
  label: string
): MilpMatchEvent | null {
  if (!m.topTeam || !m.bottomTeam || m.topScore === null || m.bottomScore === null) {
    return null;
  }
  const teamAId = getCanonicalMilpTeamId(m.topTeam);
  const teamBId = getCanonicalMilpTeamId(m.bottomTeam);
  if (!teamAId || !teamBId) return null;

  let resultA: 0 | 0.5 | 1 | null = null;
  if (m.isDraw) resultA = 0.5;
  else if (m.winner?.id === m.topTeam.id) resultA = 1;
  else if (m.winner?.id === m.bottomTeam.id) resultA = 0;

  if (resultA === null) return null;

  const mults = intlPenaltyMultipliers(m.topTeam.region, m.bottomTeam.region, lossProtection);

  return {
    teamAId,
    teamBId,
    resultA,
    scoreA: m.topScore,
    scoreB: m.bottomScore,
    importance,
    lossProtection,
    ...mults,
    isInternational: true,
    label,
  };
}

const GSL_MATCH_ORDER = [
  'qf1',
  'qf2',
  'qf3',
  'qf4',
  'ub1',
  'ub2',
  'lb1',
  'lb2',
  'dec1',
  'dec2',
] as const;

export function getIntlKoMatchWeight(
  mId: string,
  koBracketType: IntlKoBracketType,
  koWeight: number,
  gfWeight: number
): number {
  if (mId === 'grand_final') return gfWeight;
  if (mId.startsWith('r16_')) return round1(koWeight * 0.3);
  if (mId.startsWith('r12_')) return round1(koWeight * 0.35);
  if (mId.startsWith('lb_')) return round1(koWeight * 0.4);
  if (mId === 'third_place') return round1(koWeight * 0.5);
  if (koBracketType === 'double_6' && mId.startsWith('ub_r1_')) {
    return round1(koWeight * 0.6);
  }
  return koWeight;
}

/**
 * Extracts chronological MILP match events and podium bonuses from MSC or M-Series.
 */
export function extractIntlPhaseMilpEvents(params: {
  tournament: 'msc' | 'mseries';
  editionLabel: string;
  resolution: UnifiedIntlResolution;
}): { events: MilpMatchEvent[]; bonuses: MilpPodiumBonusEvent[] } {
  const { tournament, editionLabel, resolution } = params;
  const groupWeight =
    tournament === 'msc' ? MILP_WEIGHTS.MSC_GROUP : MILP_WEIGHTS.MSERIES_GROUP;
  const koWeight =
    tournament === 'msc' ? MILP_WEIGHTS.MSC_KNOCKOUT : MILP_WEIGHTS.MSERIES_KNOCKOUT;
  const gfWeight =
    tournament === 'msc' ? MILP_WEIGHTS.MSC_GRAND_FINAL : MILP_WEIGHTS.MSERIES_GRAND_FINAL;

  const events: MilpMatchEvent[] = [];
  const bonuses: MilpPodiumBonusEvent[] = [];

  if (resolution.meta.groupType === 'gsl') {
    for (const mId of GSL_MATCH_ORDER) {
      const mA = resolution.groupA.matches[mId];
      const evA = mA
        ? makeIntlEventFromResolved(mA, groupWeight, INTL_GROUP_LOSS_PROTECTION, `${editionLabel} Group A`)
        : null;
      if (evA) events.push(evA);

      const mB = resolution.groupB.matches[mId];
      const evB = mB
        ? makeIntlEventFromResolved(mB, groupWeight, INTL_GROUP_LOSS_PROTECTION, `${editionLabel} Group B`)
        : null;
      if (evB) events.push(evB);
    }
  } else if (resolution.meta.groupType === 'rr') {
    for (const gKey of resolution.rr.activeKeys) {
      const grp = resolution.rr.groups[gKey];
      for (const m of grp.matches) {
        if (
          !m.isCompleted ||
          !m.topTeam ||
          !m.bottomTeam ||
          m.topScore === null ||
          m.bottomScore === null
        ) {
          continue;
        }
        const teamAId = getCanonicalMilpTeamId(m.topTeam);
        const teamBId = getCanonicalMilpTeamId(m.bottomTeam);
        if (!teamAId || !teamBId) continue;

        let resultA: 0 | 0.5 | 1 | null = null;
        if (m.isDraw) resultA = 0.5;
        else if (m.winner?.id === m.topTeam.id) resultA = 1;
        else if (m.winner?.id === m.bottomTeam.id) resultA = 0;
        if (resultA === null) continue;

        events.push({
          teamAId,
          teamBId,
          resultA,
          scoreA: m.topScore,
          scoreB: m.bottomScore,
          importance: groupWeight,
          lossProtection: INTL_GROUP_LOSS_PROTECTION,
          ...intlPenaltyMultipliers(m.topTeam.region, m.bottomTeam.region, INTL_GROUP_LOSS_PROTECTION),
          isInternational: true,
          label: `${editionLabel} Group ${gKey}`,
        });
      }
    }
  } else {
    for (const r of resolution.swiss.activeRounds) {
      for (const m of resolution.swiss.rounds[r]) {
        if (
          !m.winner ||
          !m.topTeam ||
          !m.bottomTeam ||
          m.topScore === null ||
          m.bottomScore === null
        ) {
          continue;
        }
        const teamAId = getCanonicalMilpTeamId(m.topTeam);
        const teamBId = getCanonicalMilpTeamId(m.bottomTeam);
        if (!teamAId || !teamBId) continue;
        events.push({
          teamAId,
          teamBId,
          resultA: m.winner.id === m.topTeam.id ? 1 : 0,
          scoreA: m.topScore,
          scoreB: m.bottomScore,
          importance: groupWeight,
          lossProtection: INTL_GROUP_LOSS_PROTECTION,
          ...intlPenaltyMultipliers(m.topTeam.region, m.bottomTeam.region, INTL_GROUP_LOSS_PROTECTION),
          isInternational: true,
          label: `${editionLabel} Swiss R${r}`,
        });
      }
    }
  }

  const koOrder = getKnockoutMatchOrder(resolution.meta.koBracketType);
  for (const mId of koOrder) {
    const m = resolution.activeKoMatches[mId];
    if (!m) continue;
    const ev = makeIntlEventFromResolved(
      m,
      getIntlKoMatchWeight(mId, resolution.meta.koBracketType, koWeight, gfWeight),
      INTL_KO_LOSS_PROTECTION, // 100% FIFA Knockout Shield
      `${editionLabel} ${m.stageLabel}`
    );
    if (ev) events.push(ev);
  }

  const gf = resolution.grandFinal;
  if (gf?.winner && gf?.loser) {
    const champId = getCanonicalMilpTeamId(gf.winner);
    const runnerId = getCanonicalMilpTeamId(gf.loser);
    if (champId) {
      bonuses.push({
        teamId: champId,
        bonus:
          tournament === 'msc'
            ? MILP_PODIUM_BONUS.MSC_CHAMPION
            : MILP_PODIUM_BONUS.MSERIES_CHAMPION,
        titleType: tournament,
        isInternational: true,
        intlPlacement: 'champion',
        intlTournament: tournament,
        titleAward: {
          id: `intl:${tournament}:${editionLabel}`,
          name: editionLabel,
          tier: 'S',
          category: tournament === 'msc' ? 'intl_major' : 'world',
          seasonLabel: editionLabel,
        },
      });
    }
    if (runnerId) {
      bonuses.push({
        teamId: runnerId,
        bonus:
          tournament === 'msc'
            ? MILP_PODIUM_BONUS.MSC_RUNNER_UP
            : MILP_PODIUM_BONUS.MSERIES_RUNNER_UP,
        isInternational: true,
        intlPlacement: 'runner_up',
        intlTournament: tournament,
      });
    }

    const thirdTeam =
      resolution.activeKoMatches.third_place?.winner ??
      resolution.activeKoMatches.lb_final?.loser ??
      null;
    const thirdId = thirdTeam ? getCanonicalMilpTeamId(thirdTeam) : null;
    if (thirdId && thirdId !== champId && thirdId !== runnerId) {
      bonuses.push({
        teamId: thirdId,
        bonus:
          tournament === 'msc'
            ? MILP_PODIUM_BONUS.MSC_THIRD
            : MILP_PODIUM_BONUS.MSERIES_THIRD,
        isInternational: true,
        intlPlacement: 'third',
        intlTournament: tournament,
      });
    }
  }

  return { events, bonuses };
}

function sortTeamRecords(records: MilpTeamRecord[]): MilpTeamRecord[] {
  return [...records].sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    const bTitles =
      b.mseriesTitles * 4 +
      b.mscTitles * 3 +
      b.mplTitles * 2 +
      (b.regionalProTitles ?? 0) * 1.5 +
      (b.bTierTitles ?? 0);
    const aTitles =
      a.mseriesTitles * 4 +
      a.mscTitles * 3 +
      a.mplTitles * 2 +
      (a.regionalProTitles ?? 0) * 1.5 +
      (a.bTierTitles ?? 0);
    if (bTitles !== aTitles) return bTitles - aTitles;
    if (b.wins !== a.wins) return b.wins - a.wins;
    return a.name.localeCompare(b.name);
  });
}

function hasAppearedInTournament(rec: MilpTeamRecord): boolean {
  const played = rec.wins + rec.draws + rec.losses;
  const titlesCount =
    rec.mseriesTitles +
    rec.mscTitles +
    rec.mplTitles +
    (rec.regionalProTitles ?? 0) +
    (rec.bTierTitles ?? 0);
  return played > 0 || titlesCount > 0;
}

function ensureCountryRecord(
  map: Record<string, MilpCountryRecord>,
  country: MilpCountryCode
): MilpCountryRecord {
  if (!map[country]) {
    map[country] = {
      country,
      label: COUNTRY_DISPLAY_LABELS[country] ?? country,
      points: 0,
      intlWins: 0,
      intlDraws: 0,
      intlLosses: 0,
      mscTitles: 0,
      mseriesTitles: 0,
      nationsTitles: 0,
      nationsWins: 0,
      contributorClubIds: [],
    };
  }
  return map[country];
}

function addContributor(rec: MilpCountryRecord, clubId: string) {
  if (!rec.contributorClubIds.includes(clubId)) {
    rec.contributorClubIds.push(clubId);
  }
}

/**
 * Applies strictly INTERNATIONAL match & podium events (MSC / M-Series) to Country MILP records.
 * Domestic MPL/regional leagues do NOT affect Country MILP.
 */
export function applyMilpCountryIntlEvents(
  baseCountryRecords: Record<string, MilpCountryRecord> | undefined,
  events: MilpMatchEvent[],
  bonuses: MilpPodiumBonusEvent[],
  catalog: Record<string, MilpCatalogEntry>,
  teamsMap: Record<string, MilpTeamRecord>
): Record<string, MilpCountryRecord> {
  const next: Record<string, MilpCountryRecord> = {};
  for (const [k, rec] of Object.entries(baseCountryRecords ?? {})) {
    next[k] = {
      ...rec,
      contributorClubIds: [...(rec.contributorClubIds ?? [])],
    };
  }

  const resolveCountry = (teamId: string): MilpCountryCode | null => {
    const t = teamsMap[teamId];
    if (t?.country) return t.country;
    const c = catalog[teamId];
    if (c?.country) return c.country;
    if (t?.region) return resolveTeamCountry(teamId, t.region);
    return null;
  };

  for (const ev of events) {
    if (!ev.isInternational) continue;
    const cA = resolveCountry(ev.teamAId);
    const cB = resolveCountry(ev.teamBId);
    if (!cA || !cB) continue;

    const recA = ensureCountryRecord(next, cA);
    const recB = ensureCountryRecord(next, cB);
    addContributor(recA, ev.teamAId);
    addContributor(recB, ev.teamBId);

    const winPts = round1(ev.importance * COUNTRY_INTL_BONUS.MATCH_WIN_RATIO);
    const drawPts = round1(ev.importance * COUNTRY_INTL_BONUS.MATCH_DRAW_RATIO);

    if (ev.resultA === 1) {
      recA.points = round1(recA.points + winPts);
      recA.intlWins += 1;
      recB.intlLosses += 1;
    } else if (ev.resultA === 0) {
      recB.points = round1(recB.points + winPts);
      recB.intlWins += 1;
      recA.intlLosses += 1;
    } else {
      recA.points = round1(recA.points + drawPts);
      recB.points = round1(recB.points + drawPts);
      recA.intlDraws += 1;
      recB.intlDraws += 1;
    }
  }

  for (const b of bonuses) {
    if (!b.isInternational || !b.intlTournament || !b.intlPlacement) continue;
    const c = resolveCountry(b.teamId);
    if (!c) continue;
    const rec = ensureCountryRecord(next, c);
    addContributor(rec, b.teamId);

    if (b.intlTournament === 'msc') {
      if (b.intlPlacement === 'champion') {
        rec.points = round1(rec.points + COUNTRY_INTL_BONUS.MSC_CHAMPION);
        rec.mscTitles += 1;
      } else if (b.intlPlacement === 'runner_up') {
        rec.points = round1(rec.points + COUNTRY_INTL_BONUS.MSC_RUNNER_UP);
      } else if (b.intlPlacement === 'third') {
        rec.points = round1(rec.points + COUNTRY_INTL_BONUS.MSC_THIRD);
      }
    } else {
      if (b.intlPlacement === 'champion') {
        rec.points = round1(rec.points + COUNTRY_INTL_BONUS.MSERIES_CHAMPION);
        rec.mseriesTitles += 1;
      } else if (b.intlPlacement === 'runner_up') {
        rec.points = round1(rec.points + COUNTRY_INTL_BONUS.MSERIES_RUNNER_UP);
      } else if (b.intlPlacement === 'third') {
        rec.points = round1(rec.points + COUNTRY_INTL_BONUS.MSERIES_THIRD);
      }
    }
  }

  return next;
}

/**
 * Adds international performance points from a completed Nations Cup (ASEAN Cup, etc.)
 * directly into Country MILP records.
 */
export function commitNationsCupCountryMilp(params: {
  committed: MilpCommittedState;
  editionLabel: string;
  championCountryCode: string;
  runnerUpCountryCode?: string;
  thirdPlaceCountryCode?: string;
  countryMatchWins: Record<string, number>;
}): MilpCommittedState {
  const beforeRows = computeCountryRowsFromInternational(
    params.committed.countryRecords,
    buildRankedClubRows(params.committed.teams, {}, {}),
    {},
    {}
  );
  const prevRegionRanks: Record<string, number> = { ...params.committed.prevRegionRanks };
  const prevRegionRatings: Record<string, number> = { ...params.committed.prevRegionRatings };
  for (const r of beforeRows) {
    prevRegionRanks[r.country] = r.rank;
    prevRegionRatings[r.country] = r.rating;
  }

  const nextCountries: Record<string, MilpCountryRecord> = {};
  for (const [k, rec] of Object.entries(params.committed.countryRecords ?? {})) {
    nextCountries[k] = {
      ...rec,
      contributorClubIds: [...(rec.contributorClubIds ?? [])],
    };
  }

  const isValidCountry = (code: string | undefined): code is MilpCountryCode =>
    Boolean(code && code in COUNTRY_DISPLAY_LABELS);

  for (const [code, wins] of Object.entries(params.countryMatchWins ?? {})) {
    if (!isValidCountry(code) || wins <= 0) continue;
    const rec = ensureCountryRecord(nextCountries, code);
    rec.nationsWins += wins;
    rec.points = round1(rec.points + wins * COUNTRY_INTL_BONUS.NATIONS_MATCH_WIN);
  }

  if (isValidCountry(params.championCountryCode)) {
    const rec = ensureCountryRecord(nextCountries, params.championCountryCode);
    rec.nationsTitles += 1;
    rec.points = round1(rec.points + COUNTRY_INTL_BONUS.NATIONS_CHAMPION);
  }
  if (isValidCountry(params.runnerUpCountryCode)) {
    const rec = ensureCountryRecord(nextCountries, params.runnerUpCountryCode);
    rec.points = round1(rec.points + COUNTRY_INTL_BONUS.NATIONS_RUNNER_UP);
  }
  if (isValidCountry(params.thirdPlaceCountryCode)) {
    const rec = ensureCountryRecord(nextCountries, params.thirdPlaceCountryCode);
    rec.points = round1(rec.points + COUNTRY_INTL_BONUS.NATIONS_THIRD);
  }

  return {
    ...params.committed,
    countryRecords: nextCountries,
    prevRegionRanks,
    prevRegionRatings,
    lastUpdatedLabel: params.editionLabel,
  };
}

function computeCountryRowsFromInternational(
  countryRecords: Record<string, MilpCountryRecord> | undefined,
  clubs: MilpClubRankingRow[],
  prevCountryRanks: Record<string, number>,
  prevCountryRatings: Record<string, number>
): MilpCountryRankingRow[] {
  const clubById = new Map<string, MilpClubRankingRow>();
  const clubsByCountry = new Map<MilpCountryCode, MilpClubRankingRow[]>();
  for (const c of clubs) {
    clubById.set(c.id, c);
    const arr = clubsByCountry.get(c.country) ?? [];
    arr.push(c);
    clubsByCountry.set(c.country, arr);
  }

  const activeRecords = Object.values(countryRecords ?? {}).filter(
    (rec) =>
      rec.points > 0 ||
      rec.intlWins + rec.intlDraws + rec.intlLosses > 0 ||
      rec.nationsWins > 0 ||
      rec.mscTitles + rec.mseriesTitles + rec.nationsTitles > 0
  );

  const raw = activeRecords.map((rec) => {
    const countryClubs = [...(clubsByCountry.get(rec.country) ?? [])].sort((a, b) => a.rank - b.rank);
    const contribClubs = (rec.contributorClubIds ?? [])
      .map((id) => clubById.get(id))
      .filter((c): c is MilpClubRankingRow => Boolean(c))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 3);

    const mscTitles = rec.mscTitles;
    const mseriesTitles = rec.mseriesTitles;
    const nationsTitles = rec.nationsTitles;
    const sTierTitles = mscTitles + mseriesTitles;
    const mplTitles = countryClubs.reduce((s, c) => s + c.mplTitles, 0);
    const aTierTitles = countryClubs.reduce((s, c) => s + c.aTierTitles, 0);
    const bTierTitles = countryClubs.reduce((s, c) => s + c.bTierTitles, 0);
    const totalWins = rec.intlWins + rec.nationsWins;

    return {
      country: rec.country,
      label: COUNTRY_DISPLAY_LABELS[rec.country] ?? rec.label,
      rating: round1(rec.points),
      topClubs: contribClubs,
      clubCount: rec.contributorClubIds.length,
      intlWins: rec.intlWins,
      intlDraws: rec.intlDraws,
      intlLosses: rec.intlLosses,
      nationsWins: rec.nationsWins,
      nationsTitles,
      mscTitles,
      mseriesTitles,
      totalWins,
      intlTitles: sTierTitles + nationsTitles,
      mplTitles,
      sTierTitles,
      aTierTitles,
      bTierTitles,
    };
  });

  raw.sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    if (b.mseriesTitles !== a.mseriesTitles) return b.mseriesTitles - a.mseriesTitles;
    if (b.mscTitles !== a.mscTitles) return b.mscTitles - a.mscTitles;
    if (b.nationsTitles !== a.nationsTitles) return b.nationsTitles - a.nationsTitles;
    if (b.totalWins !== a.totalWins) return b.totalWins - a.totalWins;
    return a.label.localeCompare(b.label);
  });

  return raw.map((item, idx) => {
    const rank = idx + 1;
    const prevRank = prevCountryRanks[item.country];
    const prevRating = prevCountryRatings[item.country];
    const rankDelta = prevRank !== undefined ? prevRank - rank : 0;
    const ratingDelta =
      prevRating !== undefined ? round1(item.rating - prevRating) : round1(item.rating);
    return {
      ...item,
      rank,
      rankDelta,
      ratingDelta,
    };
  });
}

function buildRankedClubRows(
  teamsMap: Record<string, MilpTeamRecord>,
  prevRanks: Record<string, number>,
  prevRatings: Record<string, number>
): MilpClubRankingRow[] {
  const activeRecords = Object.values(teamsMap).filter(hasAppearedInTournament);
  const sorted = sortTeamRecords(activeRecords);
  return sorted.map((rec, idx) => {
    const rank = idx + 1;
    const matchesPlayed = rec.wins + rec.draws + rec.losses;
    const winRate =
      matchesPlayed > 0
        ? Math.round(((rec.wins + rec.draws * 0.5) / matchesPlayed) * 100)
        : 0;
    const prevRank = prevRanks[rec.id];
    const prevRating = prevRatings[rec.id];
    const regionalProTitles = rec.regionalProTitles ?? 0;
    const bTierTitles = rec.bTierTitles ?? 0;
    const sTierTitles = rec.mscTitles + rec.mseriesTitles;
    const aTierTitles = rec.mplTitles + regionalProTitles;
    return {
      ...rec,
      country: rec.country ?? resolveTeamCountry(rec.id, rec.region),
      rank,
      rankDelta: prevRank !== undefined ? prevRank - rank : 0,
      ratingDelta:
        prevRating !== undefined
          ? round1(rec.rating - prevRating)
          : round1(rec.rating - BASE_MILP_RATING),
      matchesPlayed,
      winRate,
      regionalProTitles,
      bTierTitles,
      sTierTitles,
      aTierTitles,
      totalTitles: sTierTitles + aTierTitles + bTierTitles,
      titles: rec.titles ?? [],
    };
  });
}

/**
 * Computes the live MILP snapshot:
 * - While a tournament is STILL IN PROGRESS (`!isTournamentCompleted`), match +/- deltas
 *   are buffered in `pendingClubs` ("ditampung") and NOT yet applied to official MILP tables.
 * - Once the tournament finishes (`isTournamentCompleted === true`), buffered +/- net points
 *   and podium bonuses are applied cleanly onto the official MILP Ranking (zero jump on commit).
 * - Country MILP Ranking reflects STRICTLY international tournament performance (MSC, M-Series, ASEAN Cup).
 */
export function computeMilpSnapshot(params: {
  committed: MilpCommittedState;
  liveEvents: MilpMatchEvent[];
  liveBonuses: MilpPodiumBonusEvent[];
  isTournamentCompleted?: boolean;
  idTeams?: Team[];
  phTeams?: Team[];
  myTeams?: Team[];
}): MilpSnapshot {
  const catalog = buildMilpCatalog({
    idTeams: params.idTeams,
    phTeams: params.phTeams,
    myTeams: params.myTeams,
  });

  const hasLiveMatches = params.liveEvents.length > 0 || params.liveBonuses.length > 0;

  if (!hasLiveMatches) {
    const clubs = buildRankedClubRows(
      params.committed.teams,
      params.committed.prevRanks,
      params.committed.prevRatings
    );
    const countries = computeCountryRowsFromInternational(
      params.committed.countryRecords,
      clubs,
      params.committed.prevRegionRanks,
      params.committed.prevRegionRatings
    );
    return {
      clubs,
      countries,
      pendingClubs: [],
      isPendingBufferActive: false,
      liveEventsCount: 0,
      committedPhasesCount: params.committed.committedPhasesCount,
      deltaContextLabel:
        params.committed.committedPhasesCount === 0
          ? 'Season 0 Baseline (1000.0)'
          : `Diarsipkan: ${params.committed.lastUpdatedLabel}`,
    };
  }

  // Ongoing tournament -> hold official ranking at committed state & buffer deltas in `pendingClubs`
  if (!params.isTournamentCompleted) {
    const clubs = buildRankedClubRows(
      params.committed.teams,
      params.committed.prevRanks,
      params.committed.prevRatings
    );
    const countries = computeCountryRowsFromInternational(
      params.committed.countryRecords,
      clubs,
      params.committed.prevRegionRanks,
      params.committed.prevRegionRatings
    );

    const stagedTeams = applyMilpEvents(
      params.committed.teams,
      params.liveEvents,
      params.liveBonuses,
      catalog
    );

    const participantIds = new Set<string>();
    for (const ev of params.liveEvents) {
      participantIds.add(ev.teamAId);
      participantIds.add(ev.teamBId);
    }
    for (const b of params.liveBonuses) {
      participantIds.add(b.teamId);
    }

    const pendingClubs: MilpPendingClubEntry[] = [];
    for (const staged of Object.values(stagedTeams)) {
      if (!participantIds.has(staged.id)) continue;
      const baseRec = params.committed.teams[staged.id];
      const baseWins = baseRec?.wins ?? 0;
      const baseDraws = baseRec?.draws ?? 0;
      const baseLosses = baseRec?.losses ?? 0;
      const wins = staged.wins - baseWins;
      const draws = staged.draws - baseDraws;
      const losses = staged.losses - baseLosses;
      const matchesPlayed = wins + draws + losses;
      const baseRating = baseRec?.rating ?? BASE_MILP_RATING;
      const bufferedDelta = round1(staged.rating - baseRating);

      if (matchesPlayed > 0 || bufferedDelta !== 0) {
        pendingClubs.push({
          id: staged.id,
          logoTeamId: staged.logoTeamId,
          name: staged.name,
          shortName: staged.shortName,
          region: staged.region,
          country: staged.country ?? resolveTeamCountry(staged.id, staged.region),
          color: staged.color,
          baseRating,
          bufferedDelta,
          projectedRating: staged.rating,
          matchesPlayed,
          wins,
          draws,
          losses,
        });
      }
    }

    pendingClubs.sort((a, b) => {
      const absDiff = Math.abs(b.bufferedDelta) - Math.abs(a.bufferedDelta);
      if (absDiff !== 0) return absDiff;
      if (b.bufferedDelta !== a.bufferedDelta) return b.bufferedDelta - a.bufferedDelta;
      return b.projectedRating - a.projectedRating;
    });

    return {
      clubs,
      countries,
      pendingClubs,
      isPendingBufferActive: pendingClubs.length > 0,
      liveEventsCount: params.liveEvents.length,
      committedPhasesCount: params.committed.committedPhasesCount,
      deltaContextLabel: `Turnamen Berjalan · Poin ${params.liveEvents.length} match ditampung hingga akhir turnamen`,
    };
  }

  // Tournament completed -> apply buffered +/- net deltas & podium bonuses onto official ranking
  const baselineClubs = buildRankedClubRows(params.committed.teams, {}, {});
  const startRanks: Record<string, number> = {};
  const startRatings: Record<string, number> = {};
  for (const c of baselineClubs) {
    startRanks[c.id] = c.rank;
    startRatings[c.id] = c.rating;
  }
  const baselineCountries = computeCountryRowsFromInternational(
    params.committed.countryRecords,
    baselineClubs,
    {},
    {}
  );
  const startCountryRanks: Record<string, number> = {};
  const startCountryRatings: Record<string, number> = {};
  for (const r of baselineCountries) {
    startCountryRanks[r.country] = r.rank;
    startCountryRatings[r.country] = r.rating;
  }

  const liveTeams = applyMilpEvents(
    params.committed.teams,
    params.liveEvents,
    params.liveBonuses,
    catalog
  );
  const liveCountries = applyMilpCountryIntlEvents(
    params.committed.countryRecords,
    params.liveEvents,
    params.liveBonuses,
    catalog,
    liveTeams
  );
  const clubs = buildRankedClubRows(liveTeams, startRanks, startRatings);
  const countries = computeCountryRowsFromInternational(
    liveCountries,
    clubs,
    startCountryRanks,
    startCountryRatings
  );

  return {
    clubs,
    countries,
    pendingClubs: [],
    isPendingBufferActive: false,
    liveEventsCount: params.liveEvents.length,
    committedPhasesCount: params.committed.committedPhasesCount,
    deltaContextLabel: `Turnamen Selesai · Poin akhir diterapkan (${params.liveEvents.length} match)`,
  };
}

/**
 * Permanently commits a completed phase (Split 1 MPL, MSC, Split 2 MPL, or M-Series)
 * into `MilpCommittedState`, snapshotting pre-phase ranks/ratings for trend comparison.
 * Country MILP records only update when international events (`isInternational`) are present.
 */
export function commitMilpPhase(params: {
  committed: MilpCommittedState;
  events: MilpMatchEvent[];
  bonuses: MilpPodiumBonusEvent[];
  phaseLabel: string;
  applySeasonDecay?: boolean;
  idTeams?: Team[];
  phTeams?: Team[];
  myTeams?: Team[];
}): MilpCommittedState {
  const catalog = buildMilpCatalog({
    idTeams: params.idTeams,
    phTeams: params.phTeams,
    myTeams: params.myTeams,
  });

  const beforeClubs = buildRankedClubRows(params.committed.teams, {}, {});
  const prevRanks: Record<string, number> = {};
  const prevRatings: Record<string, number> = {};
  for (const c of beforeClubs) {
    prevRanks[c.id] = c.rank;
    prevRatings[c.id] = c.rating;
  }
  const hasIntlEvents =
    params.events.some((ev) => ev.isInternational) ||
    params.bonuses.some((b) => b.isInternational);
  const beforeCountries = computeCountryRowsFromInternational(
    params.committed.countryRecords,
    beforeClubs,
    {},
    {}
  );
  const prevRegionRanks: Record<string, number> = hasIntlEvents
    ? {}
    : { ...params.committed.prevRegionRanks };
  const prevRegionRatings: Record<string, number> = hasIntlEvents
    ? {}
    : { ...params.committed.prevRegionRatings };
  if (hasIntlEvents) {
    for (const r of beforeCountries) {
      prevRegionRanks[r.country] = r.rank;
      prevRegionRatings[r.country] = r.rating;
    }
  }

  const nextTeams = applyMilpEvents(
    params.committed.teams,
    params.events,
    params.bonuses,
    catalog
  );
  const nextCountryRecords = applyMilpCountryIntlEvents(
    params.committed.countryRecords,
    params.events,
    params.bonuses,
    catalog,
    nextTeams
  );

  if (params.applySeasonDecay) {
    // Only normalize teams that actively participated in this tournament phase;
    // non-participants (e.g. clubs that did not qualify for MSC/M-Series) stay 100% untouched.
    const participantIds = new Set<string>();
    for (const ev of params.events) {
      participantIds.add(ev.teamAId);
      participantIds.add(ev.teamBId);
    }
    for (const b of params.bonuses) {
      participantIds.add(b.teamId);
    }
    for (const rec of Object.values(nextTeams)) {
      if (!participantIds.has(rec.id) || !hasAppearedInTournament(rec)) continue;
      rec.rating = Math.max(
        MIN_MILP_RATING,
        round1(
          BASE_MILP_RATING +
            (rec.rating - BASE_MILP_RATING) * ANNUAL_FORM_RETENTION
        )
      );
    }
  }

  return {
    teams: nextTeams,
    countryRecords: nextCountryRecords,
    prevRanks,
    prevRatings,
    prevRegionRanks,
    prevRegionRatings,
    committedPhasesCount: params.committed.committedPhasesCount + 1,
    lastUpdatedLabel: params.phaseLabel,
  };
}
