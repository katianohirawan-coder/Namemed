import {
  BASE_REGIONAL_COEFFICIENTS,
  GLOBAL_REGION_POOLS,
  REGION_DISPLAY_LABELS,
} from '../data/internationalData';
import type {
  CountryIntlQuotaEntry,
  CountryQuotaOverride,
  CountryQuotaPot,
  GlobalRegionCode,
  GslGroupScores,
  GslMatchId,
  GslStandingEntry,
  IntlFormatType,
  IntlKoBracketType,
  IntlResolvedMatch,
  IntlSeriesScore,
  IntlTeam,
  Ko12MatchId,
  Ko16MatchId,
  Ko4MatchId,
  Ko6MatchId,
  MscHistoryEdition,
  MscKnockoutMatchId,
  MscKnockoutScores,
  MSeriesHistoryEdition,
  MSeriesKnockoutMatchId,
  MSeriesKnockoutScores,
  RegionalCoefficientEntry,
  ResolvedGslGroup,
  ResolvedRoundRobinStage,
  RoundRobinGroupKey,
  RoundRobinMatchNode,
  RoundRobinStandingEntry,
  SwissMatchNode,
  SwissTeamStanding,
} from '../types/international';
import type { PlayoffFormat, PlayoffMatchId, ResolvedPlayoffMatch, StandingRow } from '../types/mpl';
import { getBracketThirdPlace } from './standings';

export const INTL_FORMAT_OPTIONS: { value: IntlFormatType; label: string }[] = [
  { value: 'rr2x6_ko4_single', label: '[12 Tim] 2×6 Round Robin Bo2 (Seri) → 4-Tim Single Elim' },
  { value: 'rr3x4_bo2_ko6_double', label: '[12 Tim] 3×4 Round Robin Bo2 (Seri) → 6-Tim Double Elim' },
  { value: 'gsl_single_elim', label: '[16 Tim] 2×8 GSL (Bo3) → 8-Tim Single Elim' },
  { value: 'gsl_double_elim', label: '[16 Tim] 2×8 GSL (Bo3) → 8-Tim Double Elim' },
  { value: 'rr4x4_double_elim', label: '[16 Tim] 4×4 Round Robin (Bo3) → 8-Tim Double Elim' },
  { value: 'rr4x4_bo2_single_elim', label: '[16 Tim] 4×4 Round Robin Bo2 (Seri) → 8-Tim Single Elim' },
  { value: 'rr4x4_bo2_double_elim', label: '[16 Tim] 4×4 Round Robin Bo2 (Seri) → 8-Tim Double Elim' },
  { value: 'swiss_single_elim', label: '[16 Tim] Swiss 5-Ronde → 8-Tim Single Elim' },
  { value: 'swiss_double_elim', label: '[16 Tim] Swiss 5-Ronde → 8-Tim Double Elim' },
  { value: 'rr4x5_bo2_ko8_double', label: '[20 Tim] 4×5 Round Robin Bo2 (Seri) → 8-Tim Double Elim' },
  { value: 'rr4x5_bo2_ko12_single', label: '[20 Tim] 4×5 Round Robin Bo2 (Seri) → 12-Tim Single Elim (4 Bye)' },
  { value: 'swiss20_ko12_single', label: '[20 Tim] Swiss 4-Ronde → 12-Tim Single Elim (4 Bye)' },
  { value: 'swiss20_ko16_single', label: '[20 Tim] Swiss 4-Ronde → 16-Tim Single Elim (R16→GF)' },
  { value: 'rr4x6_bo2_ko12_single', label: '[24 Tim] 4×6 Round Robin Bo2 (Seri) → 12-Tim Single Elim (4 Bye)' },
  { value: 'rr4x6_bo2_ko16_single', label: '[24 Tim] 4×6 Round Robin Bo2 (Seri) → 16-Tim Single Elim (R16→GF)' },
];

export function pickMscFormat(cycleYear: number): IntlFormatType {
  const rotation: IntlFormatType[] = [
    'rr3x4_bo2_ko6_double',
    'gsl_single_elim',
    'rr4x5_bo2_ko12_single',
    'rr4x5_bo2_ko8_double',
    'rr4x6_bo2_ko12_single',
    'rr4x6_bo2_ko16_single',
  ];
  return rotation[Math.max(0, cycleYear) % rotation.length];
}

export function pickMSeriesFormat(edition: number): IntlFormatType {
  const rotation: IntlFormatType[] = [
    'rr4x6_bo2_ko16_single',
    'swiss20_ko12_single',
    'swiss20_ko16_single',
    'rr4x4_bo2_double_elim',
    'rr4x6_bo2_ko12_single',
    'gsl_double_elim',
  ];
  return rotation[Math.max(0, edition) % rotation.length];
}

export interface IntlFormatMeta {
  label: string;
  shortLabel: string;
  teamCount: 12 | 16 | 20 | 24;
  qualifierCount: 4 | 6 | 8 | 12 | 16;
  groupType: 'gsl' | 'rr' | 'swiss';
  rrGroupCount?: 2 | 3 | 4;
  qualifiersPerGroup?: number;
  swissRounds?: 4 | 5;
  koType: 'single' | 'double';
  koBracketType: IntlKoBracketType;
  groupLabel: string;
  koLabel: string;
  matchBestOf?: 2 | 3;
}

export function getIntlFormatMeta(format: IntlFormatType): IntlFormatMeta {
  switch (format) {
    case 'rr2x6_ko4_single':
      return {
        label: '12 Tim · 2 Grup × 6 Tim Round Robin Bo2 (Seri) · Top 4 Single Elim (GF Bo7)',
        shortLabel: '12 Tim · 2×6 Bo2 → Top 4 KO',
        teamCount: 12,
        qualifierCount: 4,
        groupType: 'rr',
        rrGroupCount: 2,
        qualifiersPerGroup: 2,
        koType: 'single',
        koBracketType: 'single_4',
        groupLabel: 'Group Stage (2×6 Bo2)',
        koLabel: 'Knockout 4-Tim',
        matchBestOf: 2,
      };
    case 'rr3x4_bo2_ko6_double':
      return {
        label: '12 Tim · 3 Grup × 4 Tim Round Robin Bo2 (Seri) · Top 6 Double Elim (2 Bye UB SF)',
        shortLabel: '12 Tim · 3×4 Bo2 → Top 6 DE',
        teamCount: 12,
        qualifierCount: 6,
        groupType: 'rr',
        rrGroupCount: 3,
        qualifiersPerGroup: 2,
        koType: 'double',
        koBracketType: 'double_6',
        groupLabel: 'Group Stage (3×4 Bo2)',
        koLabel: 'Double Elim 6-Tim',
        matchBestOf: 2,
      };
    case 'rr4x5_bo2_ko8_double':
      return {
        label: '20 Tim · 4 Grup × 5 Tim Round Robin Bo2 (Seri) · Top 8 Double Elim (GF Bo7)',
        shortLabel: '20 Tim · 4×5 Bo2 → Top 8 DE',
        teamCount: 20,
        qualifierCount: 8,
        groupType: 'rr',
        rrGroupCount: 4,
        qualifiersPerGroup: 2,
        koType: 'double',
        koBracketType: 'double_8',
        groupLabel: 'Group Stage (4×5 Bo2)',
        koLabel: 'Double Elim 8-Tim',
        matchBestOf: 2,
      };
    case 'rr4x5_bo2_ko12_single':
      return {
        label: '20 Tim · 4 Grup × 5 Tim Round Robin Bo2 (Seri) · Top 12 Single Elim (4 Juara Bye QF)',
        shortLabel: '20 Tim · 4×5 Bo2 → Top 12 KO',
        teamCount: 20,
        qualifierCount: 12,
        groupType: 'rr',
        rrGroupCount: 4,
        qualifiersPerGroup: 3,
        koType: 'single',
        koBracketType: 'single_12',
        groupLabel: 'Group Stage (4×5 Bo2)',
        koLabel: 'Knockout 12-Tim',
        matchBestOf: 2,
      };
    case 'swiss20_ko12_single':
      return {
        label: '20 Tim · Swiss 4-Ronde (Buchholz) · Top 12 Single Elim (4 Bye QF + 8 R12)',
        shortLabel: '20 Tim · Swiss → Top 12 KO',
        teamCount: 20,
        qualifierCount: 12,
        groupType: 'swiss',
        swissRounds: 4,
        koType: 'single',
        koBracketType: 'single_12',
        groupLabel: 'Swiss 4-Ronde (20 Tim)',
        koLabel: 'Knockout 12-Tim',
      };
    case 'swiss20_ko16_single':
      return {
        label: '20 Tim · Swiss 4-Ronde (Buchholz) · Top 16 Single Elim (Round of 16 → GF)',
        shortLabel: '20 Tim · Swiss → Top 16 KO',
        teamCount: 20,
        qualifierCount: 16,
        groupType: 'swiss',
        swissRounds: 4,
        koType: 'single',
        koBracketType: 'single_16',
        groupLabel: 'Swiss 4-Ronde (20 Tim)',
        koLabel: 'Knockout 16-Tim',
      };
    case 'rr4x6_bo2_ko12_single':
      return {
        label: '24 Tim · 4 Grup × 6 Tim Round Robin Bo2 (Seri) · Top 12 Single Elim (4 Juara Bye QF)',
        shortLabel: '24 Tim · 4×6 Bo2 → Top 12 KO',
        teamCount: 24,
        qualifierCount: 12,
        groupType: 'rr',
        rrGroupCount: 4,
        qualifiersPerGroup: 3,
        koType: 'single',
        koBracketType: 'single_12',
        groupLabel: 'Group Stage (4×6 Bo2)',
        koLabel: 'Knockout 12-Tim',
        matchBestOf: 2,
      };
    case 'rr4x6_bo2_ko16_single':
      return {
        label: '24 Tim · 4 Grup × 6 Tim Round Robin Bo2 (Seri) · Top 16 Single Elim (Round of 16 → GF)',
        shortLabel: '24 Tim · 4×6 Bo2 → Top 16 KO',
        teamCount: 24,
        qualifierCount: 16,
        groupType: 'rr',
        rrGroupCount: 4,
        qualifiersPerGroup: 4,
        koType: 'single',
        koBracketType: 'single_16',
        groupLabel: 'Group Stage (4×6 Bo2)',
        koLabel: 'Knockout 16-Tim',
        matchBestOf: 2,
      };
    case 'rr4x4_bo2_single_elim':
      return {
        label: '16 Tim · 4 Grup × 4 Tim Round Robin Bo2 (Seri) · 8-Tim Single Elim (GF Bo7)',
        shortLabel: '16 Tim · 4×4 Bo2 → Top 8 SE',
        teamCount: 16,
        qualifierCount: 8,
        groupType: 'rr',
        rrGroupCount: 4,
        qualifiersPerGroup: 2,
        koType: 'single',
        koBracketType: 'single_8',
        groupLabel: 'Group Stage (4×4 Bo2)',
        koLabel: 'Single Elim 8-Tim',
        matchBestOf: 2,
      };
    case 'rr4x4_bo2_double_elim':
      return {
        label: '16 Tim · 4 Grup × 4 Tim Round Robin Bo2 (Seri) · 8-Tim Double Elim (GF Bo7)',
        shortLabel: '16 Tim · 4×4 Bo2 → Top 8 DE',
        teamCount: 16,
        qualifierCount: 8,
        groupType: 'rr',
        rrGroupCount: 4,
        qualifiersPerGroup: 2,
        koType: 'double',
        koBracketType: 'double_8',
        groupLabel: 'Group Stage (4×4 Bo2)',
        koLabel: 'Double Elim 8-Tim',
        matchBestOf: 2,
      };
    case 'rr4x4_double_elim':
      return {
        label: '16 Tim · 4 Grup × 4 Tim Round Robin (Bo3) · 8-Tim Double Elim (GF Bo7)',
        shortLabel: '16 Tim · 4×4 Bo3 → Top 8 DE',
        teamCount: 16,
        qualifierCount: 8,
        groupType: 'rr',
        rrGroupCount: 4,
        qualifiersPerGroup: 2,
        koType: 'double',
        koBracketType: 'double_8',
        groupLabel: 'Group Stage (4×4)',
        koLabel: 'Double Elim 8-Tim',
        matchBestOf: 3,
      };
    case 'swiss_single_elim':
      return {
        label: '16 Tim · Swiss Stage (5 Ronde) · 8-Tim Single Elim (GF Bo7)',
        shortLabel: '16 Tim · Swiss → Top 8 SE',
        teamCount: 16,
        qualifierCount: 8,
        groupType: 'swiss',
        swissRounds: 5,
        koType: 'single',
        koBracketType: 'single_8',
        groupLabel: 'Swiss Stage (16 Tim)',
        koLabel: 'Single Elim 8-Tim',
      };
    case 'swiss_double_elim':
      return {
        label: '16 Tim · Swiss Stage (5 Ronde) · 8-Tim Double Elim (GF Bo7)',
        shortLabel: '16 Tim · Swiss → Top 8 DE',
        teamCount: 16,
        qualifierCount: 8,
        groupType: 'swiss',
        swissRounds: 5,
        koType: 'double',
        koBracketType: 'double_8',
        groupLabel: 'Swiss Stage (16 Tim)',
        koLabel: 'Double Elim 8-Tim',
      };
    case 'gsl_double_elim':
      return {
        label: '16 Tim · 2 Grup × 8 Tim GSL (Bo3) · 8-Tim Double Elim (GF Bo7)',
        shortLabel: '16 Tim · 2×8 GSL → Top 8 DE',
        teamCount: 16,
        qualifierCount: 8,
        groupType: 'gsl',
        koType: 'double',
        koBracketType: 'double_8',
        groupLabel: 'GSL Groups (2×8)',
        koLabel: 'Double Elim 8-Tim',
      };
    case 'gsl_single_elim':
    default:
      return {
        label: '16 Tim · 2 Grup × 8 Tim GSL (Bo3) · 8-Tim Single Elim (GF Bo7)',
        shortLabel: '16 Tim · 2×8 GSL → Top 8 SE',
        teamCount: 16,
        qualifierCount: 8,
        groupType: 'gsl',
        koType: 'single',
        koBracketType: 'single_8',
        groupLabel: 'GSL Groups (2×8)',
        koLabel: 'Single Elim 8-Tim',
      };
  }
}

export function hashStr(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithSeed<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function inferRegionFromTeamName(teamName: string): GlobalRegionCode | null {
  const n = teamName.toLowerCase();
  if (n.includes('liquid ph') || n.includes('onic ph') || n.includes('aurora gaming ph') || n.includes('falcons ph') || n.includes('bren') || n.includes('omega') || n.includes('tnc') || n.includes('twisted minds ph') || n.includes('blacklist') || n.includes('echo') || n.includes('rsg ph') || n.includes('execration') || n.includes('minana') || n.includes('lazy esports')) return 'PH';
  if (n.includes('liquid id') || n.includes('alter ego') || n.includes('bigetron') || n.includes('evos') || n.includes('navi') || n.includes('natus vincere') || n.includes('dewa') || n.includes('geek') || n.includes('rrq hoshi') || n.includes('fontaine') || n.includes('onic esports') || n === 'onic' || n.includes('rebellion') || n.includes('aura fire') || n.includes('kagendra') || n.includes('louvre') || n.includes('aerowolf') || n.includes('team nxl')) return 'ID';
  if (n.includes('selangor') || n.includes('srg') || n.includes('homebois') || n.includes('cg esports') || n.includes('team rey') || n.includes('vamos') || n.includes('invictus') || n.includes('ac esports') || n.includes('rrq tora') || n.includes('todak') || n.includes('rsg malaysia') || n.includes('team smg') || n.includes('monster vicious')) return 'MY';
  if (n.includes('spirit') || n.includes('virtus') || n.includes('cyberhero') || n.includes('insilio') || n.includes('deus vult') || n.includes('madbulls') || n.includes('rukh') || n.includes('turan') || n.includes('dark horse')) return 'EECA';
  if (n.includes('aurora gaming tr') || n.includes('boostgate') || n.includes('fire flux') || n.includes('fut esports') || n.includes('supermassive') || n.includes('aurora gaming')) return 'TR';
  if (n.includes('falcons') || n.includes('twisted minds') || n.includes('geekay') || n.includes('triple') || n.includes('ultra legends') || n.includes('roc esports') || n.includes('nigma') || n.includes('okasha') || n.includes('atlas lions') || n.includes('occupy')) return 'MENA';
  if (n.includes('yangon') || n.includes('mythic seal') || n.includes('falcon esports') || n.includes('burmese') || n.includes('ai esports')) return 'MM';
  if (n.includes('cfu') || n.includes('see you soon') || n.includes('pro esports') || n.includes('team max') || n.includes('burn')) return 'KH';
  if (n.includes('nip') || n.includes('evil') || n.includes('team flash sg') || n.includes('rsg singapore') || n.includes('bleed')) return 'SG';
  if (n.includes('akira') || n.includes('corinthians') || n.includes('team zone') || n.includes('black sentence') || n.includes('alpha7') || n.includes('entity7') || n.includes('loops') || n.includes('dreammax') || n.includes('s2g latam') || n.includes('furious') || n.includes('skull cracker') || n.includes('infinity esports') || n.includes('kaos latin')) return 'LATAM';
  if (n.includes('dfyg') || n.includes('keepbest') || n.includes('xianyou') || n.includes('nova esports') || n.includes('ybg')) return 'CN';
  if (n.includes('area 77') || n.includes('btk') || n.includes('cloud9') || n.includes('gaimin') || n.includes('maple') || n.includes('toronto')) return 'NA';
  if (n.includes('mongolz') || n.includes('ignite') || n.includes('ihc') || n.includes('atox')) return 'MGL';
  if (n.includes('vampire') || n.includes('bacon time') || n.includes('buriram')) return 'TH';
  if (n.includes('zeta') || n.includes('fennel') || n.includes('scarz')) return 'JP';
  if (n.includes('mdh') || n.includes('saigon phantom') || n.includes('team flash vn') || n.includes('nightmare')) return 'VN';
  if (n.includes('mouz') || n.includes('sk gaming') || n.includes('karmine') || n.includes('vitality eu') || n.includes('fnatic eu') || n.includes('guild')) return 'EU';
  if (n.includes('drs') || n.includes('trained to kill') || n.includes('exceeli') || n.includes('portal')) return 'SA_ASIA';
  if (n.includes('team flash')) return 'SG';
  return null;
}

export function computeRegionalCoefficients(params: {
  tournament: 'msc' | 'mseries';
  archivedMsc?: MscHistoryEdition[];
  archivedMSeries?: MSeriesHistoryEdition[];
  targetTeamCount?: 12 | 16 | 20 | 24;
}): RegionalCoefficientEntry[] {
  const targetTeamCount = params.targetTeamCount ?? 16;
  const scores: Record<GlobalRegionCode, number> = { ...BASE_REGIONAL_COEFFICIENTS };

  for (const ed of params.archivedMsc ?? []) {
    if (ed.cancelled) continue;
    const addPts = (team: string, pts: number) => {
      const reg = inferRegionFromTeamName(team);
      if (reg) scores[reg] += pts;
    };
    addPts(ed.champion, 120);
    addPts(ed.runnerUp, 80);
    for (const part of ed.thirdPlace.split('/')) addPts(part.trim(), 45);
    for (const grp of ed.groupSummary ?? []) {
      for (const row of grp.teams) {
        if (row.qualified) addPts(row.team, 20);
      }
    }
  }

  for (const ed of params.archivedMSeries ?? []) {
    const addPts = (team: string, pts: number) => {
      const reg = inferRegionFromTeamName(team);
      if (reg) scores[reg] += pts;
    };
    addPts(ed.champion, 140);
    addPts(ed.runnerUp, 95);
    addPts(ed.thirdPlace, 60);
    for (const row of ed.stageStandings) {
      if (row.status === 'Knockout') addPts(row.team, 25);
    }
  }

  if (params.tournament === 'msc') {
    scores.MENA += 45;
    scores.SG += 15;
  } else {
    scores.LATAM += 35;
    scores.TR += 20;
  }

  const coreRegions: GlobalRegionCode[] = ['PH', 'ID', 'MY'];
  const allOrdered = (Object.keys(scores) as GlobalRegionCode[]).sort((a, b) => scores[b] - scores[a]);
  const challengers = allOrdered.filter((r) => !coreRegions.includes(r));
  const quotaMap = new Map<GlobalRegionCode, number>();

  const coreQuota = targetTeamCount >= 24 ? 3 : 2;
  for (const r of coreRegions) quotaMap.set(r, coreQuota);

  if (targetTeamCount === 12) {
    challengers.forEach((r, idx) => {
      quotaMap.set(r, idx < 6 ? 1 : 0);
    });
  } else if (targetTeamCount === 20) {
    challengers.forEach((r, idx) => {
      if (idx < 4) quotaMap.set(r, 2);
      else if (idx < 10) quotaMap.set(r, 1);
      else quotaMap.set(r, 0);
    });
  } else if (targetTeamCount === 24) {
    challengers.forEach((r, idx) => {
      if (idx < 5) quotaMap.set(r, 2);
      else if (idx < 10) quotaMap.set(r, 1);
      else quotaMap.set(r, 0);
    });
  } else {
    challengers.forEach((r, idx) => {
      if (idx < 2) quotaMap.set(r, 2);
      else if (idx < 8) quotaMap.set(r, 1);
      else quotaMap.set(r, 0);
    });
  }

  return allOrdered.map((region, idx) => ({
    region,
    label: REGION_DISPLAY_LABELS[region],
    points: scores[region],
    rank: idx + 1,
    quotas: quotaMap.get(region) ?? 0,
    pot: idx < 3 ? 'Pot 1' : idx < 8 ? 'Pot 2' : 'Wildcard',
  }));
}

/**
 * Clamps a country's international quota so:
 * - direct is 0..2
 * - wildcard is 0..3
 * - total (direct + wildcard) is <= 3
 * - if total is 3, direct must be <= 2 and at least 1 slot MUST be Wildcard
 */
export function clampCountryQuota(
  directRaw: number,
  wildcardRaw: number
): { direct: number; wildcard: number; total: number } {
  const direct = Math.max(0, Math.min(2, Math.floor(Number.isFinite(directRaw) ? directRaw : 0)));
  const maxWildcard = Math.max(0, 3 - direct);
  const wildcard = Math.max(
    0,
    Math.min(maxWildcard, Math.floor(Number.isFinite(wildcardRaw) ? wildcardRaw : 0))
  );
  return { direct, wildcard, total: direct + wildcard };
}

/**
 * Computes transparent international country quotas & Pots from MILP Country Ranking:
 * - Top 3 (when allowThirdWildcard = true, e.g., large tournament): 2 Direct + 1 Wildcard (max 3)
 * - Top 5 (#4–5, or #1–5 when smaller): 2 Direct + 0 Wildcard
 * - Top 10 (#6–10): 1 Direct + 0 Wildcard
 * - Outside Top 10 (#11+ / unranked): 0 Direct + Wildcard eligible
 * User overrides are applied on top with hard cap enforcement (max 3 total, max 2 Direct).
 */
export function computeCountryIntlQuotas(params: {
  countries: {
    country: string;
    label: string;
    rank: number;
    rating: number;
  }[];
  overrides?: Record<string, CountryQuotaOverride>;
  tournamentSize: number;
}): CountryIntlQuotaEntry[] {
  const allowThirdWildcard = params.tournamentSize >= 16;
  const overrides = params.overrides ?? {};

  return params.countries.map((c, idx) => {
    const rank = c.rank > 0 ? c.rank : idx + 1;
    let defaultDirect = 0;
    let defaultWildcard = 0;
    let defaultPot: CountryQuotaPot = 'Wildcard';
    let note = 'Di luar Top 10 — Jalur Wildcard';

    if (rank <= 3) {
      defaultDirect = 2;
      defaultWildcard = allowThirdWildcard ? 1 : 0;
      defaultPot = 'Pot 1';
      note = allowThirdWildcard
        ? 'Top 3 MILP — 2 Direct + 1 Wildcard'
        : 'Top 3 MILP — 2 Direct';
    } else if (rank <= 5) {
      defaultDirect = 2;
      defaultWildcard = 0;
      defaultPot = 'Pot 2';
      note = 'Top 5 MILP — 2 Direct';
    } else if (rank <= 10) {
      defaultDirect = 1;
      defaultWildcard = 0;
      defaultPot = 'Pot 3';
      note = 'Top 10 MILP — 1 Direct';
    } else if (rank <= 14) {
      defaultDirect = 0;
      defaultWildcard = 1;
      defaultPot = 'Pot 4';
      note = 'Rank #11–14 — Wildcard / Play-In';
    } else {
      defaultDirect = 0;
      defaultWildcard = 0;
      defaultPot = 'Wildcard';
      note = 'Di luar Top 10 — Wildcard / Play-In';
    }

    const manual = overrides[c.country];
    const isManual = Boolean(manual);
    const clamped = isManual
      ? clampCountryQuota(manual.direct, manual.wildcard)
      : clampCountryQuota(defaultDirect, defaultWildcard);
    const pot: CountryQuotaPot = isManual ? manual.pot : defaultPot;

    return {
      country: c.country,
      label: c.label,
      milpRank: rank,
      milpPoints: c.rating,
      direct: clamped.direct,
      wildcard: clamped.wildcard,
      total: clamped.total,
      pot,
      isManual,
      isEligibleDirect: rank <= 10,
      note: isManual ? 'Diedit manual (maks 3 tim, 1 Wildcard)' : note,
    };
  });
}

function pickTeamsForRegion(
  region: Exclude<GlobalRegionCode, 'PH' | 'ID' | 'MY'>,
  count: number,
  seedStr: string
): IntlTeam[] {
  const pool = [...GLOBAL_REGION_POOLS[region]];
  const rng = seededRng(hashStr(seedStr));
  const picked: IntlTeam[] = [];

  for (let i = 0; i < count && pool.length > 0; i++) {
    const weights = pool.map((t) => Math.pow(Math.max(1, (t.power ?? 75) - 65), 1.65));
    const total = weights.reduce((s, w) => s + w, 0);
    let roll = rng() * total;
    let chosenIdx = 0;
    for (let j = 0; j < pool.length; j++) {
      roll -= weights[j];
      if (roll <= 0) {
        chosenIdx = j;
        break;
      }
    }
    picked.push(pool.splice(chosenIdx, 1)[0]);
  }

  return picked;
}

/**
 * Builds a varied 12/16/20/24-team international roster based on live Regional Coefficient rankings,
 * rotating wildcard slots and varied org picks each edition.
 */
export function buildVariedInternationalPool(params: {
  tournament: 'msc' | 'mseries';
  cycleYear: number;
  editionKey: string;
  archivedMsc?: MscHistoryEdition[];
  archivedMSeries?: MSeriesHistoryEdition[];
  targetTeamCount?: 12 | 16 | 20 | 24;
}): {
  coefficients: RegionalCoefficientEntry[];
  nonCoreTeams: IntlTeam[];
  coreQuotaPerRegion: 2 | 3;
} {
  const targetTeamCount = params.targetTeamCount ?? 16;
  const coreQuotaPerRegion: 2 | 3 = targetTeamCount >= 24 ? 3 : 2;

  const coefficients = computeRegionalCoefficients({
    tournament: params.tournament,
    archivedMsc: params.archivedMsc,
    archivedMSeries: params.archivedMSeries,
    targetTeamCount,
  });

  const coreSet = new Set<GlobalRegionCode>(['PH', 'ID', 'MY']);
  const challengers = coefficients.filter((c) => !coreSet.has(c.region));
  const nonCoreTeams: IntlTeam[] = [];

  let twoSlotCount = 2;
  let oneSlotCount = 4;
  let wildcardCount = 2;

  if (targetTeamCount === 12) {
    twoSlotCount = 0;
    oneSlotCount = 4;
    wildcardCount = 2; // 4 + 2 = 6 non-core (+ 6 core = 12)
  } else if (targetTeamCount === 20) {
    twoSlotCount = 4;
    oneSlotCount = 4;
    wildcardCount = 2; // 8 + 4 + 2 = 14 non-core (+ 6 core = 20)
  } else if (targetTeamCount === 24) {
    twoSlotCount = 5;
    oneSlotCount = 3;
    wildcardCount = 2; // 10 + 3 + 2 = 15 non-core (+ 9 core = 24)
  }

  const topTwo = challengers.slice(0, twoSlotCount);
  const midOne = challengers.slice(twoSlotCount, twoSlotCount + oneSlotCount);
  const wildcardPool = challengers.slice(twoSlotCount + oneSlotCount);

  for (const c of topTwo) {
    nonCoreTeams.push(
      ...pickTeamsForRegion(
        c.region as Exclude<GlobalRegionCode, 'PH' | 'ID' | 'MY'>,
        2,
        `${params.editionKey}:${c.region}`
      )
    );
  }
  for (const c of midOne) {
    nonCoreTeams.push(
      ...pickTeamsForRegion(
        c.region as Exclude<GlobalRegionCode, 'PH' | 'ID' | 'MY'>,
        1,
        `${params.editionKey}:${c.region}`
      )
    );
  }

  const rng = seededRng(hashStr(`${params.editionKey}:wildcards`));
  const weightedWild = [...wildcardPool].sort((a, b) => {
    const scoreA = a.points * (0.7 + rng() * 0.7);
    const scoreB = b.points * (0.7 + rng() * 0.7);
    return scoreB - scoreA;
  });
  for (const c of weightedWild.slice(0, wildcardCount)) {
    nonCoreTeams.push(
      ...pickTeamsForRegion(
        c.region as Exclude<GlobalRegionCode, 'PH' | 'ID' | 'MY'>,
        1,
        `${params.editionKey}:${c.region}:wc`
      )
    );
  }

  const selectedRegionsCount = new Map<GlobalRegionCode, number>();
  for (const t of nonCoreTeams) {
    const r = t.region as GlobalRegionCode;
    selectedRegionsCount.set(r, (selectedRegionsCount.get(r) ?? 0) + 1);
  }
  const adjustedCoeffs = coefficients.map((c) =>
    coreSet.has(c.region)
      ? { ...c, quotas: coreQuotaPerRegion }
      : { ...c, quotas: selectedRegionsCount.get(c.region) ?? 0 }
  );

  return { coefficients: adjustedCoeffs, nonCoreTeams, coreQuotaPerRegion };
}

function makeCorePlaceholders(includeThirdSeeds: boolean): IntlTeam[] {
  const base: IntlTeam[] = [
    { id: 'id_1', name: 'Wakil MPL ID #1', shortName: 'ID1', region: 'ID', color: '#dc2626', power: 88 },
    { id: 'ph_1', name: 'Wakil MPL PH #1', shortName: 'PH1', region: 'PH', color: '#38bdf8', power: 89 },
    { id: 'my_1', name: 'Wakil MPL MY #1', shortName: 'MY1', region: 'MY', color: '#ef4444', power: 85 },
    { id: 'id_2', name: 'Wakil MPL ID #2', shortName: 'ID2', region: 'ID', color: '#b91c1c', power: 85 },
    { id: 'ph_2', name: 'Wakil MPL PH #2', shortName: 'PH2', region: 'PH', color: '#60a5fa', power: 86 },
    { id: 'my_2', name: 'Wakil MPL MY #2', shortName: 'MY2', region: 'MY', color: '#f43f5e', power: 83 },
  ];
  if (includeThirdSeeds) {
    base.push(
      { id: 'id_3', name: 'Wakil MPL ID #3', shortName: 'ID3', region: 'ID', color: '#991b1b', power: 82 },
      { id: 'ph_3', name: 'Wakil MPL PH #3', shortName: 'PH3', region: 'PH', color: '#2563eb', power: 83 },
      { id: 'my_3', name: 'Wakil MPL MY #3', shortName: 'MY3', region: 'MY', color: '#fb7185', power: 80 }
    );
  }
  return base;
}

/**
 * Unpredictable seeded pot-draw for Group / Swiss Fase Pertama.
 * Randomizes group assignments AND slot positions per editionKey so teams from ID/PH/MY
 * are never locked to predetermined groups or fixed bracket halves.
 */
export function buildDrawnTournamentPool(params: {
  nonCoreTeams: IntlTeam[];
  editionKey: string;
  targetTeamCount: 12 | 16 | 20 | 24;
  groupCount?: 2 | 3 | 4;
}): {
  teams: IntlTeam[];
  groups: IntlTeam[][];
} {
  const includeThird = params.targetTeamCount >= 24;
  const coreTeams = makeCorePlaceholders(includeThird);
  const nonCoreNeeded = params.targetTeamCount - coreTeams.length;
  const activeNonCore = params.nonCoreTeams.slice(0, nonCoreNeeded);
  const allTeams = [...coreTeams, ...activeNonCore];

  const rng = seededRng(hashStr(`${params.editionKey}:phase1-draw:${params.targetTeamCount}:${params.groupCount ?? 0}`));
  const gCount = params.groupCount ?? 4;

  // Split into strength tiers so groups stay competitive, then SHUFFLE each pot randomly
  const champions = allTeams.filter(
    (t) => t.id === 'id_1' || t.id === 'ph_1' || t.id === 'my_1'
  );
  const secondSeeds = allTeams.filter(
    (t) => t.id === 'id_2' || t.id === 'ph_2' || t.id === 'my_2'
  );
  const thirdAndRest = allTeams.filter(
    (t) =>
      t.id !== 'id_1' &&
      t.id !== 'ph_1' &&
      t.id !== 'my_1' &&
      t.id !== 'id_2' &&
      t.id !== 'ph_2' &&
      t.id !== 'my_2'
  );

  // Order remaining non-core roughly by power then shuffle in pot-sized bands for unpredictable draws
  const orderedRest = [...thirdAndRest].sort((a, b) => (b.power ?? 78) - (a.power ?? 78));
  const combinedOrdered = [
    ...shuffleWithSeed(champions, rng),
    ...shuffleWithSeed(secondSeeds, rng),
    ...orderedRest,
  ];

  // Build pots of size gCount and shuffle each pot across groups
  const groups: IntlTeam[][] = Array.from({ length: gCount }, () => []);
  for (let start = 0; start < combinedOrdered.length; start += gCount) {
    const pot = shuffleWithSeed(combinedOrdered.slice(start, start + gCount), rng);
    pot.forEach((team, idx) => {
      groups[idx % gCount].push(team);
    });
  }

  // Shuffle intra-group positions so GSL slot #1..#8 or RR order is also unpredictable!
  const shuffledGroups = groups.map((grp) => shuffleWithSeed(grp, rng));
  const teams = shuffleWithSeed(allTeams, rng);

  return { teams, groups: shuffledGroups };
}

export function buildMscBaseGroupsFromPool(
  nonCoreTeams: IntlTeam[],
  editionKey?: string
): {
  groupABase: IntlTeam[];
  groupBBase: IntlTeam[];
} {
  if (editionKey) {
    const drawn = buildDrawnTournamentPool({
      nonCoreTeams,
      editionKey,
      targetTeamCount: 16,
      groupCount: 2,
    });
    return {
      groupABase: drawn.groups[0] ?? [],
      groupBBase: drawn.groups[1] ?? [],
    };
  }

  const aInt = [nonCoreTeams[0], nonCoreTeams[2], nonCoreTeams[4], nonCoreTeams[6], nonCoreTeams[8]].filter(Boolean);
  const bInt = [nonCoreTeams[1], nonCoreTeams[3], nonCoreTeams[5], nonCoreTeams[7], nonCoreTeams[9]].filter(Boolean);

  return {
    groupABase: [
      { id: 'id_1', name: 'Wakil MPL ID #1', shortName: 'ID1', region: 'ID', color: '#dc2626' },
      { id: 'ph_2', name: 'Wakil MPL PH #2', shortName: 'PH2', region: 'PH', color: '#60a5fa' },
      { id: 'my_1', name: 'Wakil MPL MY #1', shortName: 'MY1', region: 'MY', color: '#ef4444' },
      ...aInt,
    ],
    groupBBase: [
      { id: 'ph_1', name: 'Wakil MPL PH #1', shortName: 'PH1', region: 'PH', color: '#38bdf8' },
      { id: 'id_2', name: 'Wakil MPL ID #2', shortName: 'ID2', region: 'ID', color: '#b91c1c' },
      { id: 'my_2', name: 'Wakil MPL MY #2', shortName: 'MY2', region: 'MY', color: '#f43f5e' },
      ...bInt,
    ],
  };
}

export function buildMSeriesBaseFromPool(
  nonCoreTeams: IntlTeam[],
  editionKey?: string,
  targetTeamCount: 12 | 16 | 20 | 24 = 16
): IntlTeam[] {
  if (editionKey) {
    return buildDrawnTournamentPool({
      nonCoreTeams,
      editionKey,
      targetTeamCount,
      groupCount: 4,
    }).teams;
  }

  const n = (idx: number) => nonCoreTeams[idx];
  return [
    { id: 'id_1', name: 'Wakil MPL ID #1', shortName: 'ID1', region: 'ID', color: '#dc2626' },
    { id: 'ph_1', name: 'Wakil MPL PH #1', shortName: 'PH1', region: 'PH', color: '#38bdf8' },
    { id: 'my_1', name: 'Wakil MPL MY #1', shortName: 'MY1', region: 'MY', color: '#ef4444' },
    n(0),
    { id: 'id_2', name: 'Wakil MPL ID #2', shortName: 'ID2', region: 'ID', color: '#b91c1c' },
    { id: 'ph_2', name: 'Wakil MPL PH #2', shortName: 'PH2', region: 'PH', color: '#60a5fa' },
    n(1),
    n(2),
    n(3),
    n(4),
    { id: 'my_2', name: 'Wakil MPL MY #2', shortName: 'MY2', region: 'MY', color: '#f59e0b' },
    n(5),
    n(6),
    n(7),
    n(8),
    n(9),
  ].filter((x): x is IntlTeam => Boolean(x));
}

/**
 * Generates neutral placeholder slots for 12/16/20/24 teams while `locked_waiting`
 * so random global orgs & wildcards remain hidden until the regional split finishes.
 */
export function buildLockedIntlPool(
  coefficients: RegionalCoefficientEntry[],
  targetTeamCount: 12 | 16 | 20 | 24 = 16
): {
  groupATeams: IntlTeam[];
  groupBTeams: IntlTeam[];
  teams: IntlTeam[];
  teams16: IntlTeam[];
  coefficients: RegionalCoefficientEntry[];
} {
  const includeThird = targetTeamCount >= 24;
  const coreTeams = makeCorePlaceholders(includeThird);
  const nonCoreNeeded = targetTeamCount - coreTeams.length;
  const wcCount = 2;
  const regCount = Math.max(0, nonCoreNeeded - wcCount);

  const lockedNonCore: IntlTeam[] = [
    ...Array.from({ length: regCount }, (_, idx) => ({
      id: `tbd_int_${idx + 1}`,
      name: `Wakil Regional Luar #${idx + 1} (Menunggu)`,
      shortName: `INT${idx + 1}`,
      region: 'TBD',
      color: '#64748b',
    })),
    ...Array.from({ length: wcCount }, (_, idx) => ({
      id: `tbd_wc_${idx + 1}`,
      name: `Wildcard Internasional #${idx + 1} (Menunggu)`,
      shortName: `WC${idx + 1}`,
      region: 'WC',
      color: '#64748b',
    })),
  ];

  const teams = [...coreTeams, ...lockedNonCore];
  const half = Math.ceil(teams.length / 2);
  const groupATeams = teams.slice(0, half);
  const groupBTeams = teams.slice(half);

  const coreSet = new Set<GlobalRegionCode>(['PH', 'ID', 'MY']);
  const coreQuota = includeThird ? 3 : 2;
  const maskedCoefficients = coefficients.map((c) =>
    coreSet.has(c.region) ? { ...c, quotas: coreQuota } : { ...c, quotas: 0, isPending: true }
  );

  return {
    groupATeams,
    groupBTeams,
    teams,
    teams16: teams,
    coefficients: maskedCoefficients,
  };
}

export interface MplIdSlots {
  id1: IntlTeam | null;
  id2: IntlTeam | null;
  sourceLabel: string;
}

export interface RegionalSlotQualifiers {
  id1: IntlTeam | null;
  id2: IntlTeam | null;
  id3?: IntlTeam | null;
  ph1: IntlTeam | null;
  ph2: IntlTeam | null;
  ph3?: IntlTeam | null;
  my1: IntlTeam | null;
  my2: IntlTeam | null;
  my3?: IntlTeam | null;
  sourceLabel: string;
}

function resolveLeagueTop3(
  region: 'ID' | 'PH' | 'MY',
  slotPrefix: 'id' | 'ph' | 'my',
  leagueTitle: string,
  _standings: StandingRow[],
  bracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>,
  playoffFormat: PlayoffFormat = 'playin'
): { slot1: IntlTeam | null; slot2: IntlTeam | null; slot3: IntlTeam | null; summary: string } {
  const gf = bracket.grand_final;
  if (gf.winner && gf.loser) {
    const thirdTeam = getBracketThirdPlace(bracket, playoffFormat);
    return {
      slot1: {
        id: `${slotPrefix}_1`,
        name: gf.winner.name,
        shortName: gf.winner.shortName,
        region,
        color: gf.winner.color,
        mplTeamId: gf.winner.id,
      },
      slot2: {
        id: `${slotPrefix}_2`,
        name: gf.loser.name,
        shortName: gf.loser.shortName,
        region,
        color: gf.loser.color,
        mplTeamId: gf.loser.id,
      },
      slot3: thirdTeam
        ? {
            id: `${slotPrefix}_3`,
            name: thirdTeam.name,
            shortName: thirdTeam.shortName,
            region,
            color: thirdTeam.color,
            mplTeamId: thirdTeam.id,
          }
        : null,
      summary: `${leagueTitle}: #1 ${gf.winner.shortName} & #2 ${gf.loser.shortName} (Final)`,
    };
  }

  return {
    slot1: null,
    slot2: null,
    slot3: null,
    summary: `${leagueTitle}: Menunggu Juara Final`,
  };
}

export function resolveMplIdSlots(
  standings: StandingRow[],
  bracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>,
  seasonLabel = 'MPL ID S19'
): MplIdSlots {
  const res = resolveLeagueTop3('ID', 'id', seasonLabel, standings, bracket, 'playin');
  return {
    id1: res.slot1,
    id2: res.slot2,
    sourceLabel: res.summary,
  };
}

export function resolveAllRegionalSlots(params: {
  idStandings: StandingRow[];
  idBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  phStandings: StandingRow[];
  phBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  myStandings: StandingRow[];
  myBracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>;
  idLabel: string;
  phLabel: string;
  myLabel: string;
  idFormat?: PlayoffFormat;
  phFormat?: PlayoffFormat;
  myFormat?: PlayoffFormat;
}): RegionalSlotQualifiers {
  const idRes = resolveLeagueTop3('ID', 'id', params.idLabel, params.idStandings, params.idBracket, params.idFormat ?? 'playin');
  const phRes = resolveLeagueTop3('PH', 'ph', params.phLabel, params.phStandings, params.phBracket, params.phFormat ?? 'top6');
  const myRes = resolveLeagueTop3('MY', 'my', params.myLabel, params.myStandings, params.myBracket, params.myFormat ?? 'top6');

  return {
    id1: idRes.slot1,
    id2: idRes.slot2,
    id3: idRes.slot3,
    ph1: phRes.slot1,
    ph2: phRes.slot2,
    ph3: phRes.slot3,
    my1: myRes.slot1,
    my2: myRes.slot2,
    my3: myRes.slot3,
    sourceLabel: `${idRes.summary} · ${phRes.summary} · ${myRes.summary}`,
  };
}

export function applyMplRepresentatives(baseTeams: IntlTeam[], slots: MplIdSlots): IntlTeam[] {
  return baseTeams.map((team) => {
    if (team.id === 'id_1' && slots.id1) return slots.id1;
    if (team.id === 'id_2' && slots.id2) return slots.id2;
    return team;
  });
}

export function applyRegionalRepresentatives(
  baseTeams: IntlTeam[],
  slots: RegionalSlotQualifiers | null,
  defendingSlots?: RegionalSlotQualifiers | null
): IntlTeam[] {
  return baseTeams.map((team) => {
    if (team.id === 'id_1') return slots?.id1 ?? defendingSlots?.id1 ?? team;
    if (team.id === 'id_2') return slots?.id2 ?? defendingSlots?.id2 ?? team;
    if (team.id === 'id_3') return slots?.id3 ?? defendingSlots?.id3 ?? team;
    if (team.id === 'ph_1') return slots?.ph1 ?? defendingSlots?.ph1 ?? team;
    if (team.id === 'ph_2') return slots?.ph2 ?? defendingSlots?.ph2 ?? team;
    if (team.id === 'ph_3') return slots?.ph3 ?? defendingSlots?.ph3 ?? team;
    if (team.id === 'my_1') return slots?.my1 ?? defendingSlots?.my1 ?? team;
    if (team.id === 'my_2') return slots?.my2 ?? defendingSlots?.my2 ?? team;
    if (team.id === 'my_3') return slots?.my3 ?? defendingSlots?.my3 ?? team;
    return team;
  });
}

export function resolveIntlSeries(
  topTeam: IntlTeam | null,
  bottomTeam: IntlTeam | null,
  score: IntlSeriesScore | undefined,
  bestOf: 1 | 2 | 3 | 5 | 7
): {
  winner: IntlTeam | null;
  loser: IntlTeam | null;
  topScore: number | null;
  bottomScore: number | null;
  isDraw: boolean;
  isCompleted: boolean;
} {
  const topScore = score?.topScore ?? null;
  const bottomScore = score?.bottomScore ?? null;
  if (!topTeam || !bottomTeam || topScore === null || bottomScore === null) {
    return { winner: null, loser: null, topScore, bottomScore, isDraw: false, isCompleted: false };
  }
  if (bestOf === 2) {
    if (topScore === 2 && bottomScore === 0) {
      return { winner: topTeam, loser: bottomTeam, topScore, bottomScore, isDraw: false, isCompleted: true };
    }
    if (bottomScore === 2 && topScore === 0) {
      return { winner: bottomTeam, loser: topTeam, topScore, bottomScore, isDraw: false, isCompleted: true };
    }
    if (topScore === 1 && bottomScore === 1) {
      return { winner: null, loser: null, topScore, bottomScore, isDraw: true, isCompleted: true };
    }
    return { winner: null, loser: null, topScore, bottomScore, isDraw: false, isCompleted: false };
  }
  const winsNeeded = bestOf === 1 ? 1 : bestOf === 3 ? 2 : bestOf === 5 ? 3 : 4;
  if (topScore >= winsNeeded && topScore > bottomScore) {
    return { winner: topTeam, loser: bottomTeam, topScore, bottomScore, isDraw: false, isCompleted: true };
  }
  if (bottomScore >= winsNeeded && bottomScore > topScore) {
    return { winner: bottomTeam, loser: topTeam, topScore, bottomScore, isDraw: false, isCompleted: true };
  }
  return { winner: null, loser: null, topScore, bottomScore, isDraw: false, isCompleted: false };
}

function makeIntlMatch(
  id: string,
  stageLabel: string,
  bestOf: 1 | 2 | 3 | 5 | 7,
  topTeam: IntlTeam | null,
  bottomTeam: IntlTeam | null,
  topPlaceholder: string,
  bottomPlaceholder: string,
  score: IntlSeriesScore | undefined
): IntlResolvedMatch {
  const res = resolveIntlSeries(topTeam, bottomTeam, score, bestOf);
  return {
    id,
    stageLabel,
    bestOf,
    topTeam,
    bottomTeam,
    topPlaceholder,
    bottomPlaceholder,
    topScore: res.topScore,
    bottomScore: res.bottomScore,
    winner: res.winner,
    loser: res.loser,
    isDraw: res.isDraw,
  };
}

/**
 * Resolves an 8-Team Double-Elimination GSL Group (Bo3).
 * Top 4 advance: 2x Upper Bracket Final winners (2-0) + 2x Lower Decider winners (2-1).
 */
export function resolveGslGroup(
  groupLabel: string,
  teams: IntlTeam[],
  scores: GslGroupScores
): ResolvedGslGroup {
  const t = (idx: number) => teams[idx] ?? null;

  const qf1 = makeIntlMatch('qf1', 'Upper Quarterfinal 1', 3, t(0), t(7), 'Undian #1', 'Undian #8', scores.qf1);
  const qf2 = makeIntlMatch('qf2', 'Upper Quarterfinal 2', 3, t(3), t(4), 'Undian #4', 'Undian #5', scores.qf2);
  const qf3 = makeIntlMatch('qf3', 'Upper Quarterfinal 3', 3, t(1), t(6), 'Undian #2', 'Undian #7', scores.qf3);
  const qf4 = makeIntlMatch('qf4', 'Upper Quarterfinal 4', 3, t(2), t(5), 'Undian #3', 'Undian #6', scores.qf4);

  const ub1 = makeIntlMatch(
    'ub1',
    'Upper Semifinal 1 (Qualifies)',
    3,
    qf1.winner,
    qf2.winner,
    'Winner QF1',
    'Winner QF2',
    scores.ub1
  );
  const ub2 = makeIntlMatch(
    'ub2',
    'Upper Semifinal 2 (Qualifies)',
    3,
    qf3.winner,
    qf4.winner,
    'Winner QF3',
    'Winner QF4',
    scores.ub2
  );

  const lb1 = makeIntlMatch(
    'lb1',
    'Lower Round 1 (Elimination)',
    3,
    qf1.loser,
    qf2.loser,
    'Loser QF1',
    'Loser QF2',
    scores.lb1
  );
  const lb2 = makeIntlMatch(
    'lb2',
    'Lower Round 1 (Elimination)',
    3,
    qf3.loser,
    qf4.loser,
    'Loser QF3',
    'Loser QF4',
    scores.lb2
  );

  const dec1 = makeIntlMatch(
    'dec1',
    'Lower Decider 1 (Qualifies)',
    3,
    ub2.loser,
    lb1.winner,
    'Loser UB2',
    'Winner LB1',
    scores.dec1
  );
  const dec2 = makeIntlMatch(
    'dec2',
    'Lower Decider 2 (Qualifies)',
    3,
    ub1.loser,
    lb2.winner,
    'Loser UB1',
    'Winner LB2',
    scores.dec2
  );

  const matches: Record<GslMatchId, IntlResolvedMatch> = {
    qf1,
    qf2,
    qf3,
    qf4,
    ub1,
    ub2,
    lb1,
    lb2,
    dec1,
    dec2,
  };

  const qualifiers: [IntlTeam | null, IntlTeam | null, IntlTeam | null, IntlTeam | null] = [
    ub1.winner,
    ub2.winner,
    dec1.winner,
    dec2.winner,
  ];
  const qualifiedIds = new Set(qualifiers.filter((q): q is IntlTeam => q !== null).map((q) => q.id));

  const acc = new Map<string, GslStandingEntry>();
  for (const team of teams) {
    acc.set(team.id, {
      team,
      matchWins: 0,
      matchLosses: 0,
      gameWins: 0,
      gameLosses: 0,
      gameDiff: 0,
      status: 'active',
    });
  }

  for (const match of Object.values(matches)) {
    if (!match.topTeam || !match.bottomTeam || match.topScore === null || match.bottomScore === null) {
      continue;
    }
    const topEntry = acc.get(match.topTeam.id);
    const botEntry = acc.get(match.bottomTeam.id);
    if (!topEntry || !botEntry) continue;

    topEntry.gameWins += match.topScore;
    topEntry.gameLosses += match.bottomScore;
    botEntry.gameWins += match.bottomScore;
    botEntry.gameLosses += match.topScore;

    if (match.winner?.id === match.topTeam.id) {
      topEntry.matchWins += 1;
      botEntry.matchLosses += 1;
    } else if (match.winner?.id === match.bottomTeam.id) {
      botEntry.matchWins += 1;
      topEntry.matchLosses += 1;
    }
  }

  const standings = Array.from(acc.values()).map((entry) => {
    const gameDiff = entry.gameWins - entry.gameLosses;
    const status: GslStandingEntry['status'] = qualifiedIds.has(entry.team.id)
      ? 'qualified'
      : entry.matchLosses >= 2
        ? 'eliminated'
        : 'active';
    return { ...entry, gameDiff, status };
  });

  const statusOrder: Record<GslStandingEntry['status'], number> = {
    qualified: 0,
    active: 1,
    eliminated: 2,
  };

  standings.sort((a, b) => {
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    if (b.matchWins !== a.matchWins) return b.matchWins - a.matchWins;
    if (a.matchLosses !== b.matchLosses) return a.matchLosses - b.matchLosses;
    if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
    return b.gameWins - a.gameWins;
  });

  return { groupLabel, matches, qualifiers, standings };
}

function generateRoundRobinPairs(groupSize: number): [number, number][] {
  const pairs: [number, number][] = [];
  for (let i = 0; i < groupSize; i++) {
    for (let j = i + 1; j < groupSize; j++) {
      pairs.push([i, j]);
    }
  }
  return pairs;
}

/**
 * Resolves any Multi-Group Round Robin stage (`2x6`, `3x4`, `4x4`, `4x5`, `4x6`)
 * with either explicit pre-drawn `groups` or flat `teams` list.
 */
export function resolveMultiGroupRoundRobinStage(
  teamsOrGroups: IntlTeam[] | IntlTeam[][],
  scores: Record<string, IntlSeriesScore>,
  options: {
    groupCount?: 2 | 3 | 4;
    qualifiersPerGroup?: number;
    bestOf?: 2 | 3;
    drawSeed?: string;
  } = {}
): ResolvedRoundRobinStage {
  const groupCount = options.groupCount ?? 4;
  const qualifiersPerGroup = options.qualifiersPerGroup ?? 2;
  const bestOf = options.bestOf ?? 3;

  const allKeys: RoundRobinGroupKey[] = ['A', 'B', 'C', 'D'];
  const activeKeys = allKeys.slice(0, groupCount);

  const buckets: Record<RoundRobinGroupKey, IntlTeam[]> = { A: [], B: [], C: [], D: [] };

  if (Array.isArray(teamsOrGroups[0])) {
    const groupArrays = teamsOrGroups as IntlTeam[][];
    activeKeys.forEach((gKey, idx) => {
      buckets[gKey] = groupArrays[idx] ?? [];
    });
  } else {
    const flatTeams = teamsOrGroups as IntlTeam[];
    if (options.drawSeed) {
      const rng = seededRng(hashStr(`${options.drawSeed}:rr-draw:${groupCount}`));
      const shuffled = shuffleWithSeed(flatTeams, rng);
      shuffled.forEach((t, idx) => {
        buckets[activeKeys[idx % groupCount]].push(t);
      });
    } else {
      // Snake seeding fallback
      flatTeams.forEach((t, idx) => {
        const row = Math.floor(idx / groupCount);
        const col = row % 2 === 0 ? idx % groupCount : groupCount - 1 - (idx % groupCount);
        buckets[activeKeys[col]].push(t);
      });
    }
  }

  const groups = {} as ResolvedRoundRobinStage['groups'];

  for (const gKey of allKeys) {
    const gTeams = buckets[gKey];
    const acc = new Map<string, RoundRobinStandingEntry>();
    for (const t of gTeams) {
      acc.set(t.id, {
        team: t,
        matchWins: 0,
        matchDraws: 0,
        matchLosses: 0,
        points: 0,
        gameWins: 0,
        gameLosses: 0,
        gameDiff: 0,
        status: 'active',
      });
    }

    const rrPairs = generateRoundRobinPairs(gTeams.length);
    const matches: RoundRobinMatchNode[] = rrPairs.map(([i, j], idx) => {
      const id = `rr_${gKey}_${idx + 1}`;
      const topTeam = gTeams[i] ?? null;
      const bottomTeam = gTeams[j] ?? null;
      const res = resolveIntlSeries(topTeam, bottomTeam, scores[id], bestOf);
      if (topTeam && bottomTeam && res.isCompleted && res.topScore !== null && res.bottomScore !== null) {
        const te = acc.get(topTeam.id);
        const be = acc.get(bottomTeam.id);
        if (te && be) {
          te.gameWins += res.topScore;
          te.gameLosses += res.bottomScore;
          be.gameWins += res.bottomScore;
          be.gameLosses += res.topScore;
          te.gameDiff = te.gameWins - te.gameLosses;
          be.gameDiff = be.gameWins - be.gameLosses;
          if (res.isDraw) {
            te.matchDraws += 1;
            be.matchDraws += 1;
            te.points += 1;
            be.points += 1;
          } else if (res.winner?.id === topTeam.id) {
            te.matchWins += 1;
            te.points += 3;
            be.matchLosses += 1;
          } else if (res.winner?.id === bottomTeam.id) {
            be.matchWins += 1;
            be.points += 3;
            te.matchLosses += 1;
          }
        }
      }
      return {
        id,
        group: gKey,
        bestOf,
        topTeam,
        bottomTeam,
        topScore: res.topScore,
        bottomScore: res.bottomScore,
        winner: res.winner,
        loser: res.loser,
        isDraw: res.isDraw,
        isCompleted: res.isCompleted,
      };
    });

    const allDone = matches.length > 0 && matches.every((m) => m.isCompleted);
    const standings = Array.from(acc.values()).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
      if (b.gameWins !== a.gameWins) return b.gameWins - a.gameWins;
      if (b.matchWins !== a.matchWins) return b.matchWins - a.matchWins;
      return a.team.name.localeCompare(b.team.name);
    });

    if (allDone) {
      standings.forEach((s, idx) => {
        s.status = idx < qualifiersPerGroup ? 'qualified' : 'eliminated';
      });
    }

    groups[gKey] = {
      label: `Group ${gKey}`,
      matches,
      standings,
    };
  }

  const grpDone = (k: RoundRobinGroupKey) =>
    groups[k].matches.length > 0 && groups[k].matches.every((m) => m.isCompleted);

  const qEntry = (k: RoundRobinGroupKey, pos: number): RoundRobinStandingEntry | null =>
    grpDone(k) ? (groups[k].standings[pos] ?? null) : null;

  const qTeam = (k: RoundRobinGroupKey, pos: number): IntlTeam | null => qEntry(k, pos)?.team ?? null;

  const rank1 = activeKeys.map((k) => qTeam(k, 0));
  const rank2 = activeKeys.map((k) => qTeam(k, 1));
  const rank3 = qualifiersPerGroup >= 3 ? activeKeys.map((k) => qTeam(k, 2)) : [];
  const rank4 = qualifiersPerGroup >= 4 ? activeKeys.map((k) => qTeam(k, 3)) : [];

  let pot1: (IntlTeam | null)[] = rank1;
  let pot2: (IntlTeam | null)[] = rank2;
  let pot3: (IntlTeam | null)[] = rank3;
  const pot4: (IntlTeam | null)[] = rank4;

  // Special seeding for 3x4 -> 6-Team Double Elim (Top 2 Group Winners get UB SF Byes; 3rd Group Winner + 3 Runners-up enter UB R1)
  if (groupCount === 3 && qualifiersPerGroup === 2) {
    const allDone = activeKeys.every(grpDone);
    if (allDone) {
      const winnerEntries = activeKeys
        .map((k) => qEntry(k, 0))
        .filter((e): e is RoundRobinStandingEntry => e !== null)
        .sort((a, b) => {
          if (b.points !== a.points) return b.points - a.points;
          if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
          return b.gameWins - a.gameWins;
        });
      pot1 = [winnerEntries[0]?.team ?? null, winnerEntries[1]?.team ?? null];
      pot2 = [winnerEntries[2]?.team ?? null, ...rank2];
    } else {
      pot1 = [null, null];
      pot2 = [null, null, null, null];
    }
  }

  const qualifiers: (IntlTeam | null)[] = [...pot1, ...pot2, ...pot3, ...pot4];
  const top8Seeds: (IntlTeam | null)[] = [
    qTeam('A', 0),
    qTeam('B', 0),
    qTeam('C', 0),
    qTeam('D', 0),
    qTeam('D', 1),
    qTeam('C', 1),
    qTeam('B', 1),
    qTeam('A', 1),
  ];

  return {
    activeKeys,
    qualifiersPerGroup,
    groups,
    qualifiers,
    pot1,
    pot2,
    pot3,
    pot4,
    top8Seeds,
  };
}

export function resolveRoundRobin4x4Stage(
  teams: IntlTeam[],
  scores: Record<string, IntlSeriesScore>,
  bestOf: 2 | 3 = 3
): ResolvedRoundRobinStage {
  return resolveMultiGroupRoundRobinStage(teams.slice(0, 16), scores, {
    groupCount: 4,
    qualifiersPerGroup: 2,
    bestOf,
  });
}

function pairBucket(
  poolTeams: SwissTeamStanding[],
  playedPairs: Set<string>
): [SwissTeamStanding, SwissTeamStanding][] {
  const remaining = [...poolTeams];
  const pairs: [SwissTeamStanding, SwissTeamStanding][] = [];

  while (remaining.length >= 2) {
    const first = remaining.shift()!;
    let matchIdx = -1;
    for (let i = remaining.length - 1; i >= 0; i--) {
      const opp = remaining[i];
      const key = first.team.id < opp.team.id ? `${first.team.id}__${opp.team.id}` : `${opp.team.id}__${first.team.id}`;
      if (!playedPairs.has(key)) {
        matchIdx = i;
        break;
      }
    }
    if (matchIdx === -1) {
      matchIdx = remaining.length - 1;
    }
    const [opp] = remaining.splice(matchIdx, 1);
    pairs.push([first, opp]);
  }
  return pairs;
}

/**
 * Pairs all active teams across win-tiers (pulling 1 top team from next lower tier when odd),
 * avoiding rematches whenever possible. Ideal for 20-team 4-round Swiss!
 */
function pairSwissAllActive(
  sortedTeams: SwissTeamStanding[],
  playedPairs: Set<string>,
  rng?: () => number
): [SwissTeamStanding, SwissTeamStanding][] {
  const tierMap = new Map<number, SwissTeamStanding[]>();
  for (const s of sortedTeams) {
    const arr = tierMap.get(s.wins) ?? [];
    arr.push(s);
    tierMap.set(s.wins, arr);
  }
  const winLevels = Array.from(tierMap.keys()).sort((a, b) => b - a);
  const allPairs: [SwissTeamStanding, SwissTeamStanding][] = [];
  let carryover: SwissTeamStanding | null = null;

  for (const w of winLevels) {
    let bucket = [...(tierMap.get(w) ?? [])];
    if (rng && bucket.length > 1) {
      bucket = shuffleWithSeed(bucket, rng);
    }
    if (carryover) {
      bucket = [carryover, ...bucket];
      carryover = null;
    }
    if (bucket.length % 2 === 1) {
      carryover = bucket.pop() ?? null;
    }
    if (bucket.length >= 2) {
      allPairs.push(...pairBucket(bucket, playedPairs));
    }
  }

  return allPairs;
}

export interface ResolvedSwissStage {
  standings: SwissTeamStanding[];
  rounds: Record<1 | 2 | 3 | 4 | 5, SwissMatchNode[]>;
  activeRounds: (1 | 2 | 3 | 4 | 5)[];
  top8Seeds: (IntlTeam | null)[];
  top12Seeds: (IntlTeam | null)[];
  top16Seeds?: (IntlTeam | null)[];
}

/**
 * Resolves either:
 * - 16-Team 5-Round Swiss Stage (3W Qualifies, 3L Eliminated -> Top 8)
 * - 20-Team 4-Round Buchholz Swiss Stage (all 20 play 4 rounds -> Top 12 or Top 16 qualify)
 */
export function resolveSwissStage(
  teams: IntlTeam[],
  scores: Record<string, IntlSeriesScore>,
  options: {
    roundsCount?: 4 | 5;
    qualifierCount?: 8 | 12 | 16;
    drawSeed?: string;
  } = {}
): ResolvedSwissStage {
  const is20TeamMode =
    options.roundsCount === 4 ||
    options.qualifierCount === 12 ||
    options.qualifierCount === 16 ||
    teams.length >= 20;
  const roundsCount: 4 | 5 = is20TeamMode ? 4 : 5;
  const qualifierCount =
    options.qualifierCount === 16 ? 16 : is20TeamMode ? 12 : 8;
  const activeRounds: (1 | 2 | 3 | 4 | 5)[] = is20TeamMode ? [1, 2, 3, 4] : [1, 2, 3, 4, 5];

  const drawRng = (tag: string) =>
    options.drawSeed ? seededRng(hashStr(`${options.drawSeed}:swiss:${tag}`)) : undefined;

  const standingsMap = new Map<string, SwissTeamStanding>();
  const opponentsMap = new Map<string, string[]>();
  const playedPairs = new Set<string>();

  teams.forEach((team, idx) => {
    standingsMap.set(team.id, {
      team,
      seed: idx + 1,
      wins: 0,
      losses: 0,
      gameWins: 0,
      gameLosses: 0,
      gameDiff: 0,
      buchholz: 0,
      status: 'active',
      roundResults: [],
    });
    opponentsMap.set(team.id, []);
  });

  const applyMatchResult = (node: SwissMatchNode) => {
    if (!node.topTeam || !node.bottomTeam || node.topScore === null || node.bottomScore === null) {
      return;
    }
    const top = standingsMap.get(node.topTeam.id);
    const bot = standingsMap.get(node.bottomTeam.id);
    if (!top || !bot) return;

    const pairKey =
      node.topTeam.id < node.bottomTeam.id
        ? `${node.topTeam.id}__${node.bottomTeam.id}`
        : `${node.bottomTeam.id}__${node.topTeam.id}`;
    playedPairs.add(pairKey);
    opponentsMap.get(node.topTeam.id)?.push(node.bottomTeam.id);
    opponentsMap.get(node.bottomTeam.id)?.push(node.topTeam.id);

    top.gameWins += node.topScore;
    top.gameLosses += node.bottomScore;
    top.gameDiff = top.gameWins - top.gameLosses;
    bot.gameWins += node.bottomScore;
    bot.gameLosses += node.topScore;
    bot.gameDiff = bot.gameWins - bot.gameLosses;

    if (node.winner?.id === node.topTeam.id) {
      top.wins += 1;
      bot.losses += 1;
      top.roundResults.push('W');
      bot.roundResults.push('L');
    } else if (node.winner?.id === node.bottomTeam.id) {
      bot.wins += 1;
      top.losses += 1;
      bot.roundResults.push('W');
      top.roundResults.push('L');
    }

    if (!is20TeamMode) {
      if (top.wins >= 3) top.status = 'qualified';
      else if (top.losses >= 3) top.status = 'eliminated';
      if (bot.wins >= 3) bot.status = 'qualified';
      else if (bot.losses >= 3) bot.status = 'eliminated';
    }
  };

  const makeSwissNode = (
    id: string,
    round: 1 | 2 | 3 | 4 | 5,
    poolLabel: string,
    bestOf: 1 | 3,
    topTeam: IntlTeam | null,
    bottomTeam: IntlTeam | null,
    topPlaceholder: string,
    bottomPlaceholder: string
  ): SwissMatchNode => {
    const res = resolveIntlSeries(topTeam, bottomTeam, scores[id], bestOf);
    return {
      id,
      round,
      poolLabel,
      bestOf,
      topTeam,
      bottomTeam,
      topPlaceholder,
      bottomPlaceholder,
      topScore: res.topScore,
      bottomScore: res.bottomScore,
      winner: res.winner,
      loser: res.loser,
    };
  };

  const refreshBuchholz = () => {
    for (const entry of standingsMap.values()) {
      const opps = opponentsMap.get(entry.team.id) ?? [];
      let bh = 0;
      for (const oppId of opps) {
        const opp = standingsMap.get(oppId);
        if (opp) bh += opp.wins - opp.losses;
      }
      entry.buchholz = bh;
    }
  };

  const allDecided = (nodes: SwissMatchNode[]) => nodes.length > 0 && nodes.every((n) => n.winner !== null);

  // Round 1
  const r1: SwissMatchNode[] = [];
  const r1Rng = drawRng('r1');
  if (r1Rng) {
    const shuffledR1 = shuffleWithSeed(teams, r1Rng);
    const halfMatches = Math.floor(shuffledR1.length / 2);
    for (let i = 0; i < halfMatches; i++) {
      const node = makeSwissNode(
        `r1_m${i + 1}`,
        1,
        'Pool 0-0 (Bo1 · Undian Acak)',
        1,
        shuffledR1[2 * i] ?? null,
        shuffledR1[2 * i + 1] ?? null,
        `Undian #${2 * i + 1}`,
        `Undian #${2 * i + 2}`
      );
      r1.push(node);
      applyMatchResult(node);
    }
  } else {
    const halfMatches = Math.floor(teams.length / 2);
    for (let i = 0; i < halfMatches; i++) {
      const node = makeSwissNode(
        `r1_m${i + 1}`,
        1,
        'Pool 0-0 (Bo1)',
        1,
        teams[i] ?? null,
        teams[i + halfMatches] ?? null,
        `Seed #${i + 1}`,
        `Seed #${i + halfMatches + 1}`
      );
      r1.push(node);
      applyMatchResult(node);
    }
  }

  let r2: SwissMatchNode[] = [];
  let r3: SwissMatchNode[] = [];
  let r4: SwissMatchNode[] = [];
  let r5: SwissMatchNode[] = [];

  if (is20TeamMode) {
    const matchCount = Math.floor(teams.length / 2); // 10 matches per round
    const getSortedActive = () => {
      refreshBuchholz();
      return Array.from(standingsMap.values()).sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
        if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
        return a.seed - b.seed;
      });
    };

    // Round 2 (10x Bo1)
    if (allDecided(r1)) {
      const pairs = pairSwissAllActive(getSortedActive(), playedPairs, drawRng('r2'));
      r2 = pairs.map(([a, b], idx) => {
        const node = makeSwissNode(
          `r2_m${idx + 1}`,
          2,
          `Pool ${a.wins}-${a.losses} vs ${b.wins}-${b.losses} (Bo1)`,
          1,
          a.team,
          b.team,
          'Swiss R2',
          'Swiss R2'
        );
        applyMatchResult(node);
        return node;
      });
    } else {
      r2 = Array.from({ length: matchCount }, (_, idx) =>
        makeSwissNode(`r2_m${idx + 1}`, 2, 'Round 2 (Bo1)', 1, null, null, 'Peserta R2', 'Peserta R2')
      );
    }

    // Round 3 (10x Bo1)
    if (allDecided(r1) && allDecided(r2)) {
      const pairs = pairSwissAllActive(getSortedActive(), playedPairs, drawRng('r3'));
      r3 = pairs.map(([a, b], idx) => {
        const node = makeSwissNode(
          `r3_m${idx + 1}`,
          3,
          `Pool ${a.wins}-${a.losses} vs ${b.wins}-${b.losses} (Bo1)`,
          1,
          a.team,
          b.team,
          'Swiss R3',
          'Swiss R3'
        );
        applyMatchResult(node);
        return node;
      });
    } else {
      r3 = Array.from({ length: matchCount }, (_, idx) =>
        makeSwissNode(`r3_m${idx + 1}`, 3, 'Round 3 (Bo1)', 1, null, null, 'Peserta R3', 'Peserta R3')
      );
    }

    // Round 4 (10x Bo3 Deciders)
    if (allDecided(r1) && allDecided(r2) && allDecided(r3)) {
      const pairs = pairSwissAllActive(getSortedActive(), playedPairs, drawRng('r4'));
      r4 = pairs.map(([a, b], idx) => {
        const node = makeSwissNode(
          `r4_m${idx + 1}`,
          4,
          `Pool ${a.wins}-${a.losses} vs ${b.wins}-${b.losses} (Bo3)`,
          3,
          a.team,
          b.team,
          'Swiss R4',
          'Swiss R4'
        );
        applyMatchResult(node);
        return node;
      });
    } else {
      r4 = Array.from({ length: matchCount }, (_, idx) =>
        makeSwissNode(`r4_m${idx + 1}`, 4, 'Round 4 Decider (Bo3)', 3, null, null, 'Peserta R4', 'Peserta R4')
      );
    }

    refreshBuchholz();
    if (allDecided(r1) && allDecided(r2) && allDecided(r3) && allDecided(r4)) {
      const finalRanked = getSortedActive();
      finalRanked.forEach((entry, idx) => {
        entry.status = idx < qualifierCount ? 'qualified' : 'eliminated';
      });
    }
  } else {
    const sortBucket = (w: number, l: number, roundKey: string): SwissTeamStanding[] => {
      refreshBuchholz();
      const bucket = Array.from(standingsMap.values())
        .filter((s) => s.status === 'active' && s.wins === w && s.losses === l)
        .sort((a, b) => {
          if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
          if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
          return a.seed - b.seed;
        });
      const rRng = drawRng(roundKey);
      if (rRng && bucket.length > 2) {
        return shuffleWithSeed(bucket, rRng);
      }
      return bucket;
    };

    // Round 2 (16-team)
    if (allDecided(r1)) {
      pairBucket(sortBucket(1, 0, 'r2h'), playedPairs).forEach(([a, b], idx) => {
        const node = makeSwissNode(`r2_h${idx + 1}`, 2, 'Pool 1-0 (Bo1)', 1, a.team, b.team, 'Tim 1-0', 'Tim 1-0');
        r2.push(node);
        applyMatchResult(node);
      });
      pairBucket(sortBucket(0, 1, 'r2l'), playedPairs).forEach(([a, b], idx) => {
        const node = makeSwissNode(`r2_l${idx + 1}`, 2, 'Pool 0-1 (Bo1)', 1, a.team, b.team, 'Tim 0-1', 'Tim 0-1');
        r2.push(node);
        applyMatchResult(node);
      });
    } else {
      for (let i = 0; i < 4; i++) {
        r2.push(makeSwissNode(`r2_h${i + 1}`, 2, 'Pool 1-0 (Bo1)', 1, null, null, 'Pemenang R1', 'Pemenang R1'));
      }
      for (let i = 0; i < 4; i++) {
        r2.push(makeSwissNode(`r2_l${i + 1}`, 2, 'Pool 0-1 (Bo1)', 1, null, null, 'Kalah R1', 'Kalah R1'));
      }
    }

    // Round 3
    if (allDecided(r1) && allDecided(r2)) {
      pairBucket(sortBucket(2, 0, 'r3q'), playedPairs).forEach(([a, b], idx) => {
        const node = makeSwissNode(
          `r3_q${idx + 1}`,
          3,
          'Pool 2-0 · Lolos Knockout (Bo3)',
          3,
          a.team,
          b.team,
          'Tim 2-0',
          'Tim 2-0'
        );
        r3.push(node);
        applyMatchResult(node);
      });
      pairBucket(sortBucket(1, 1, 'r3m'), playedPairs).forEach(([a, b], idx) => {
        const node = makeSwissNode(`r3_m${idx + 1}`, 3, 'Pool 1-1 (Bo1)', 1, a.team, b.team, 'Tim 1-1', 'Tim 1-1');
        r3.push(node);
        applyMatchResult(node);
      });
      pairBucket(sortBucket(0, 2, 'r3e'), playedPairs).forEach(([a, b], idx) => {
        const node = makeSwissNode(
          `r3_e${idx + 1}`,
          3,
          'Pool 0-2 · Eliminasi (Bo3)',
          3,
          a.team,
          b.team,
          'Tim 0-2',
          'Tim 0-2'
        );
        r3.push(node);
        applyMatchResult(node);
      });
    } else {
      for (let i = 0; i < 2; i++) {
        r3.push(makeSwissNode(`r3_q${i + 1}`, 3, 'Pool 2-0 · Lolos Knockout (Bo3)', 3, null, null, 'Tim 2-0', 'Tim 2-0'));
      }
      for (let i = 0; i < 4; i++) {
        r3.push(makeSwissNode(`r3_m${i + 1}`, 3, 'Pool 1-1 (Bo1)', 1, null, null, 'Tim 1-1', 'Tim 1-1'));
      }
      for (let i = 0; i < 2; i++) {
        r3.push(makeSwissNode(`r3_e${i + 1}`, 3, 'Pool 0-2 · Eliminasi (Bo3)', 3, null, null, 'Tim 0-2', 'Tim 0-2'));
      }
    }

    // Round 4
    if (allDecided(r1) && allDecided(r2) && allDecided(r3)) {
      pairBucket(sortBucket(2, 1, 'r4q'), playedPairs).forEach(([a, b], idx) => {
        const node = makeSwissNode(
          `r4_q${idx + 1}`,
          4,
          'Pool 2-1 · Lolos Knockout (Bo3)',
          3,
          a.team,
          b.team,
          'Tim 2-1',
          'Tim 2-1'
        );
        r4.push(node);
        applyMatchResult(node);
      });
      pairBucket(sortBucket(1, 2, 'r4e'), playedPairs).forEach(([a, b], idx) => {
        const node = makeSwissNode(
          `r4_e${idx + 1}`,
          4,
          'Pool 1-2 · Eliminasi (Bo3)',
          3,
          a.team,
          b.team,
          'Tim 1-2',
          'Tim 1-2'
        );
        r4.push(node);
        applyMatchResult(node);
      });
    } else {
      for (let i = 0; i < 3; i++) {
        r4.push(makeSwissNode(`r4_q${i + 1}`, 4, 'Pool 2-1 · Lolos Knockout (Bo3)', 3, null, null, 'Tim 2-1', 'Tim 2-1'));
      }
      for (let i = 0; i < 3; i++) {
        r4.push(makeSwissNode(`r4_e${i + 1}`, 4, 'Pool 1-2 · Eliminasi (Bo3)', 3, null, null, 'Tim 1-2', 'Tim 1-2'));
      }
    }

    // Round 5
    if (allDecided(r1) && allDecided(r2) && allDecided(r3) && allDecided(r4)) {
      pairBucket(sortBucket(2, 2, 'r5d'), playedPairs).forEach(([a, b], idx) => {
        const node = makeSwissNode(
          `r5_d${idx + 1}`,
          5,
          'Pool 2-2 · Penentuan Knockout (Bo3)',
          3,
          a.team,
          b.team,
          'Tim 2-2',
          'Tim 2-2'
        );
        r5.push(node);
        applyMatchResult(node);
      });
    } else {
      for (let i = 0; i < 3; i++) {
        r5.push(
          makeSwissNode(
            `r5_d${i + 1}`,
            5,
            'Pool 2-2 · Penentuan Knockout (Bo3)',
            3,
            null,
            null,
            'Tim 2-2',
            'Tim 2-2'
          )
        );
      }
    }
  }

  refreshBuchholz();
  const standings = Array.from(standingsMap.values());
  const statusWeight: Record<SwissTeamStanding['status'], number> = {
    qualified: 0,
    active: 1,
    eliminated: 2,
  };
  standings.sort((a, b) => {
    if (statusWeight[a.status] !== statusWeight[b.status]) {
      return statusWeight[a.status] - statusWeight[b.status];
    }
    if (b.wins !== a.wins) return b.wins - a.wins;
    if (a.losses !== b.losses) return a.losses - b.losses;
    if (b.buchholz !== a.buchholz) return b.buchholz - a.buchholz;
    if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
    return a.seed - b.seed;
  });

  const qualifiedTeams = standings.filter((s) => s.status === 'qualified').map((s) => s.team);
  const top8Seeds: (IntlTeam | null)[] = Array.from({ length: 8 }, (_, idx) => qualifiedTeams[idx] ?? null);
  const top12Seeds: (IntlTeam | null)[] = Array.from({ length: 12 }, (_, idx) => qualifiedTeams[idx] ?? null);
  const top16Seeds: (IntlTeam | null)[] = Array.from({ length: 16 }, (_, idx) => qualifiedTeams[idx] ?? null);

  return {
    standings,
    rounds: {
      1: r1,
      2: r2,
      3: r3,
      4: r4,
      5: roundsCount === 5 ? r5 : [],
    },
    activeRounds,
    top8Seeds,
    top12Seeds,
    top16Seeds,
  };
}

/**
 * Permutes a seeded array by a deterministic index shuffle from `drawSeed`.
 * Keeps null slots aligned to index positions so brackets never flicker mid-tournament.
 */
function permuteBySeed<T>(items: T[], rng: () => number): T[] {
  const indices = items.map((_, i) => i);
  const shuffled = shuffleWithSeed(indices, rng);
  return shuffled.map((idx) => items[idx]);
}

/**
 * Unpredictable seeded Knockout Draw for 4 / 6 / 8 / 12 / 16-team brackets.
 * Shuffles Pot 1 / Pot 2 / Pot 3 / Pot 4 independently per editionKey so paths & opponents
 * vary every season rather than repeating fixed group-half lockstep.
 */
export function drawKoPotsForEdition(params: {
  pot1: (IntlTeam | null)[];
  pot2: (IntlTeam | null)[];
  pot3?: (IntlTeam | null)[];
  pot4?: (IntlTeam | null)[];
  drawSeed?: string;
}): {
  pot1: (IntlTeam | null)[];
  pot2: (IntlTeam | null)[];
  pot3: (IntlTeam | null)[];
  pot4: (IntlTeam | null)[];
} {
  if (!params.drawSeed) {
    return {
      pot1: params.pot1,
      pot2: params.pot2,
      pot3: params.pot3 ?? [],
      pot4: params.pot4 ?? [],
    };
  }
  const rng = seededRng(hashStr(`${params.drawSeed}:ko-draw:${params.pot1.length}:${params.pot2.length}:${params.pot4?.length ?? 0}`));
  return {
    pot1: permuteBySeed(params.pot1, rng),
    pot2: permuteBySeed(params.pot2, rng),
    pot3: permuteBySeed(params.pot3 ?? [], rng),
    pot4: permuteBySeed(params.pot4 ?? [], rng),
  };
}

export function getIntlPlayoffBestOfConfig(editionNumber?: number): {
  matchBestOf: 3 | 5;
  grandFinalBestOf: 5 | 7;
} {
  if (editionNumber !== undefined && editionNumber >= 0 && editionNumber <= 5) {
    return {
      matchBestOf: 3,
      grandFinalBestOf: 5,
    };
  }
  return {
    matchBestOf: 5,
    grandFinalBestOf: 7,
  };
}

/**
 * Resolves a 4-Team Single-Elimination Knockout Bracket.
 */
export function resolveKo4Bracket(
  pot1: (IntlTeam | null)[],
  pot2: (IntlTeam | null)[],
  scores: Record<string, IntlSeriesScore>,
  drawSeed?: string,
  editionNumber?: number
): Record<Ko4MatchId, IntlResolvedMatch> {
  const cfg = getIntlPlayoffBestOfConfig(editionNumber);
  const drawn = drawKoPotsForEdition({ pot1, pot2, drawSeed });
  const sf1 = makeIntlMatch(
    'sf1',
    'Semifinal 1',
    cfg.matchBestOf,
    drawn.pot1[0] ?? null,
    drawn.pot2[0] ?? null,
    'Undian Pot 1 #1',
    'Undian Pot 2 #1',
    scores.sf1
  );
  const sf2 = makeIntlMatch(
    'sf2',
    'Semifinal 2',
    cfg.matchBestOf,
    drawn.pot1[1] ?? null,
    drawn.pot2[1] ?? null,
    'Undian Pot 1 #2',
    'Undian Pot 2 #2',
    scores.sf2
  );
  const third_place = makeIntlMatch(
    'third_place',
    '3rd Place Match',
    cfg.matchBestOf,
    sf1.loser,
    sf2.loser,
    'Loser SF1',
    'Loser SF2',
    scores.third_place
  );
  const grand_final = makeIntlMatch(
    'grand_final',
    'Grand Final',
    cfg.grandFinalBestOf,
    sf1.winner,
    sf2.winner,
    'Winner SF1',
    'Winner SF2',
    scores.grand_final
  );
  return { sf1, sf2, third_place, grand_final };
}

/**
 * Resolves a 6-Team Full Double-Elimination Bracket (2 Best Winners Bye to UB SF, 4 teams start UB R1).
 */
export function resolveKo6DoubleBracket(
  pot1Byes: (IntlTeam | null)[],
  pot2R1: (IntlTeam | null)[],
  scores: Record<string, IntlSeriesScore>,
  drawSeed?: string,
  editionNumber?: number
): Record<Ko6MatchId, IntlResolvedMatch> {
  const cfg = getIntlPlayoffBestOfConfig(editionNumber);
  const drawn = drawKoPotsForEdition({ pot1: pot1Byes, pot2: pot2R1, drawSeed });
  const r1 = drawn.pot2;
  const byes = drawn.pot1;

  const ub_r1_1 = makeIntlMatch(
    'ub_r1_1',
    'UB Round 1-1',
    cfg.matchBestOf,
    r1[0] ?? null,
    r1[1] ?? null,
    'Undian R1 #1',
    'Undian R1 #2',
    scores.ub_r1_1
  );
  const ub_r1_2 = makeIntlMatch(
    'ub_r1_2',
    'UB Round 1-2',
    cfg.matchBestOf,
    r1[2] ?? null,
    r1[3] ?? null,
    'Undian R1 #3',
    'Undian R1 #4',
    scores.ub_r1_2
  );
  const ub_sf1 = makeIntlMatch(
    'ub_sf1',
    'UB Semifinal 1',
    cfg.matchBestOf,
    byes[0] ?? null,
    ub_r1_1.winner,
    'Bye Juara Grup #1',
    'Winner UB R1-1',
    scores.ub_sf1
  );
  const ub_sf2 = makeIntlMatch(
    'ub_sf2',
    'UB Semifinal 2',
    cfg.matchBestOf,
    byes[1] ?? null,
    ub_r1_2.winner,
    'Bye Juara Grup #2',
    'Winner UB R1-2',
    scores.ub_sf2
  );
  const ub_final = makeIntlMatch(
    'ub_final',
    'Upper Bracket Final',
    cfg.matchBestOf,
    ub_sf1.winner,
    ub_sf2.winner,
    'Winner UB SF1',
    'Winner UB SF2',
    scores.ub_final
  );
  const lb_r1_1 = makeIntlMatch(
    'lb_r1_1',
    'Lower Bracket R1-1',
    cfg.matchBestOf,
    ub_r1_1.loser,
    ub_sf2.loser,
    'Loser UB R1-1',
    'Loser UB SF2',
    scores.lb_r1_1
  );
  const lb_r1_2 = makeIntlMatch(
    'lb_r1_2',
    'Lower Bracket R1-2',
    cfg.matchBestOf,
    ub_r1_2.loser,
    ub_sf1.loser,
    'Loser UB R1-2',
    'Loser UB SF1',
    scores.lb_r1_2
  );
  const lb_semi = makeIntlMatch(
    'lb_semi',
    'Lower Bracket Semifinal',
    cfg.matchBestOf,
    lb_r1_1.winner,
    lb_r1_2.winner,
    'Winner LB R1-1',
    'Winner LB R1-2',
    scores.lb_semi
  );
  const lb_final = makeIntlMatch(
    'lb_final',
    'Lower Bracket Final',
    cfg.matchBestOf,
    ub_final.loser,
    lb_semi.winner,
    'Loser UB Final',
    'Winner LB Semi',
    scores.lb_final
  );
  const grand_final = makeIntlMatch(
    'grand_final',
    'Grand Final',
    cfg.grandFinalBestOf,
    ub_final.winner,
    lb_final.winner,
    'Winner UB Final',
    'Winner LB Final',
    scores.grand_final
  );

  return {
    ub_r1_1,
    ub_r1_2,
    ub_sf1,
    ub_sf2,
    ub_final,
    lb_r1_1,
    lb_r1_2,
    lb_semi,
    lb_final,
    grand_final,
  };
}

/**
 * Resolves a 12-Team Single-Elimination Bracket (4 Bye Seeds in QF + 8 teams in Round of 12).
 */
export function resolveKo12SingleBracket(
  pot1Byes: (IntlTeam | null)[],
  pot2Mid: (IntlTeam | null)[],
  pot3Bot: (IntlTeam | null)[],
  scores: Record<string, IntlSeriesScore>,
  drawSeed?: string,
  editionNumber?: number
): Record<Ko12MatchId, IntlResolvedMatch> {
  const cfg = getIntlPlayoffBestOfConfig(editionNumber);
  const drawn = drawKoPotsForEdition({
    pot1: pot1Byes,
    pot2: pot2Mid,
    pot3: pot3Bot,
    drawSeed,
  });

  const r12_1 = makeIntlMatch('r12_1', 'Round of 12 · M1', cfg.matchBestOf, drawn.pot2[0] ?? null, drawn.pot3[0] ?? null, 'Undian Pot 2 #1', 'Undian Pot 3 #1', scores.r12_1);
  const r12_2 = makeIntlMatch('r12_2', 'Round of 12 · M2', cfg.matchBestOf, drawn.pot2[1] ?? null, drawn.pot3[1] ?? null, 'Undian Pot 2 #2', 'Undian Pot 3 #2', scores.r12_2);
  const r12_3 = makeIntlMatch('r12_3', 'Round of 12 · M3', cfg.matchBestOf, drawn.pot2[2] ?? null, drawn.pot3[2] ?? null, 'Undian Pot 2 #3', 'Undian Pot 3 #3', scores.r12_3);
  const r12_4 = makeIntlMatch('r12_4', 'Round of 12 · M4', cfg.matchBestOf, drawn.pot2[3] ?? null, drawn.pot3[3] ?? null, 'Undian Pot 2 #4', 'Undian Pot 3 #4', scores.r12_4);

  const qf1 = makeIntlMatch('qf1', 'Quarterfinal 1', cfg.matchBestOf, drawn.pot1[0] ?? null, r12_1.winner, 'Bye Pot 1 #1', 'Winner R12-1', scores.qf1);
  const qf2 = makeIntlMatch('qf2', 'Quarterfinal 2', cfg.matchBestOf, drawn.pot1[1] ?? null, r12_2.winner, 'Bye Pot 1 #2', 'Winner R12-2', scores.qf2);
  const qf3 = makeIntlMatch('qf3', 'Quarterfinal 3', cfg.matchBestOf, drawn.pot1[2] ?? null, r12_3.winner, 'Bye Pot 1 #3', 'Winner R12-3', scores.qf3);
  const qf4 = makeIntlMatch('qf4', 'Quarterfinal 4', cfg.matchBestOf, drawn.pot1[3] ?? null, r12_4.winner, 'Bye Pot 1 #4', 'Winner R12-4', scores.qf4);

  const sf1 = makeIntlMatch('sf1', 'Semifinal 1', cfg.matchBestOf, qf1.winner, qf2.winner, 'Winner QF1', 'Winner QF2', scores.sf1);
  const sf2 = makeIntlMatch('sf2', 'Semifinal 2', cfg.matchBestOf, qf3.winner, qf4.winner, 'Winner QF3', 'Winner QF4', scores.sf2);

  const third_place = makeIntlMatch('third_place', '3rd Place Match', cfg.matchBestOf, sf1.loser, sf2.loser, 'Loser SF1', 'Loser SF2', scores.third_place);
  const grand_final = makeIntlMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, sf1.winner, sf2.winner, 'Winner SF1', 'Winner SF2', scores.grand_final);

  return {
    r12_1,
    r12_2,
    r12_3,
    r12_4,
    qf1,
    qf2,
    qf3,
    qf4,
    sf1,
    sf2,
    third_place,
    grand_final,
  };
}

/**
 * Resolves a 16-Team Single-Elimination Bracket (Round of 16 -> QF -> SF -> 3rd Place / GF).
 * Pot 1 (#1-#4) vs Pot 4 (#13-#16) and Pot 2 (#5-#8) vs Pot 3 (#9-#12) shuffled per edition.
 */
export function resolveKo16SingleBracket(
  pot1: (IntlTeam | null)[],
  pot2: (IntlTeam | null)[],
  pot3: (IntlTeam | null)[],
  pot4: (IntlTeam | null)[],
  scores: Record<string, IntlSeriesScore>,
  drawSeed?: string,
  editionNumber?: number
): Record<Ko16MatchId, IntlResolvedMatch> {
  const cfg = getIntlPlayoffBestOfConfig(editionNumber);
  const drawn = drawKoPotsForEdition({
    pot1,
    pot2,
    pot3,
    pot4,
    drawSeed,
  });

  const r16_1 = makeIntlMatch('r16_1', 'Round of 16 · M1', cfg.matchBestOf, drawn.pot1[0] ?? null, drawn.pot4[0] ?? null, 'Pot 1 #1', 'Pot 4 #1', scores.r16_1);
  const r16_2 = makeIntlMatch('r16_2', 'Round of 16 · M2', cfg.matchBestOf, drawn.pot2[0] ?? null, drawn.pot3[0] ?? null, 'Pot 2 #1', 'Pot 3 #1', scores.r16_2);
  const r16_3 = makeIntlMatch('r16_3', 'Round of 16 · M3', cfg.matchBestOf, drawn.pot1[1] ?? null, drawn.pot4[1] ?? null, 'Pot 1 #2', 'Pot 4 #2', scores.r16_3);
  const r16_4 = makeIntlMatch('r16_4', 'Round of 16 · M4', cfg.matchBestOf, drawn.pot2[1] ?? null, drawn.pot3[1] ?? null, 'Pot 2 #2', 'Pot 3 #2', scores.r16_4);
  const r16_5 = makeIntlMatch('r16_5', 'Round of 16 · M5', cfg.matchBestOf, drawn.pot1[2] ?? null, drawn.pot4[2] ?? null, 'Pot 1 #3', 'Pot 4 #3', scores.r16_5);
  const r16_6 = makeIntlMatch('r16_6', 'Round of 16 · M6', cfg.matchBestOf, drawn.pot2[2] ?? null, drawn.pot3[2] ?? null, 'Pot 2 #3', 'Pot 3 #3', scores.r16_6);
  const r16_7 = makeIntlMatch('r16_7', 'Round of 16 · M7', cfg.matchBestOf, drawn.pot1[3] ?? null, drawn.pot4[3] ?? null, 'Pot 1 #4', 'Pot 4 #4', scores.r16_7);
  const r16_8 = makeIntlMatch('r16_8', 'Round of 16 · M8', cfg.matchBestOf, drawn.pot2[3] ?? null, drawn.pot3[3] ?? null, 'Pot 2 #4', 'Pot 3 #4', scores.r16_8);

  const qf1 = makeIntlMatch('qf1', 'Quarterfinal 1', cfg.matchBestOf, r16_1.winner, r16_2.winner, 'Winner R16-1', 'Winner R16-2', scores.qf1);
  const qf2 = makeIntlMatch('qf2', 'Quarterfinal 2', cfg.matchBestOf, r16_3.winner, r16_4.winner, 'Winner R16-3', 'Winner R16-4', scores.qf2);
  const qf3 = makeIntlMatch('qf3', 'Quarterfinal 3', cfg.matchBestOf, r16_5.winner, r16_6.winner, 'Winner R16-5', 'Winner R16-6', scores.qf3);
  const qf4 = makeIntlMatch('qf4', 'Quarterfinal 4', cfg.matchBestOf, r16_7.winner, r16_8.winner, 'Winner R16-7', 'Winner R16-8', scores.qf4);

  const sf1 = makeIntlMatch('sf1', 'Semifinal 1', cfg.matchBestOf, qf1.winner, qf2.winner, 'Winner QF1', 'Winner QF2', scores.sf1);
  const sf2 = makeIntlMatch('sf2', 'Semifinal 2', cfg.matchBestOf, qf3.winner, qf4.winner, 'Winner QF3', 'Winner QF4', scores.sf2);

  const third_place = makeIntlMatch('third_place', '3rd Place Match', cfg.matchBestOf, sf1.loser, sf2.loser, 'Loser SF1', 'Loser SF2', scores.third_place);
  const grand_final = makeIntlMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, sf1.winner, sf2.winner, 'Winner SF1', 'Winner SF2', scores.grand_final);

  return {
    r16_1,
    r16_2,
    r16_3,
    r16_4,
    r16_5,
    r16_6,
    r16_7,
    r16_8,
    qf1,
    qf2,
    qf3,
    qf4,
    sf1,
    sf2,
    third_place,
    grand_final,
  };
}

/**
 * Resolves an 8-Team Single-Elimination Knockout Stage from any 8 seeded qualifiers.
 * When `drawSeed` is supplied, Pot 1 (#1-#4) and Pot 2 (#5-#8) are randomly drawn per edition.
 */
export function resolveMscKnockoutFromSeeds(
  top8Seeds: (IntlTeam | null)[],
  scores: Record<string, IntlSeriesScore>,
  placeholders?: string[],
  drawSeed?: string,
  editionNumber?: number
): Record<MscKnockoutMatchId, IntlResolvedMatch> {
  const cfg = getIntlPlayoffBestOfConfig(editionNumber);
  let orderedSeeds = top8Seeds;
  if (drawSeed) {
    const pot1 = [top8Seeds[0] ?? null, top8Seeds[1] ?? null, top8Seeds[2] ?? null, top8Seeds[3] ?? null];
    const pot2 = [top8Seeds[4] ?? null, top8Seeds[5] ?? null, top8Seeds[6] ?? null, top8Seeds[7] ?? null];
    const drawn = drawKoPotsForEdition({ pot1, pot2, drawSeed });
    orderedSeeds = [
      drawn.pot1[0],
      drawn.pot1[1],
      drawn.pot1[2],
      drawn.pot1[3],
      drawn.pot2[0],
      drawn.pot2[1],
      drawn.pot2[2],
      drawn.pot2[3],
    ];
  }

  const s = (idx: number) => orderedSeeds[idx] ?? null;
  const p = (idx: number, def: string) => (drawSeed ? (idx < 4 ? `Undian Pot 1` : `Undian Pot 2`) : placeholders?.[idx] ?? def);

  const qf1 = makeIntlMatch('qf1', 'Quarterfinal 1', cfg.matchBestOf, s(0), s(7), p(0, 'Seed #1'), p(7, 'Seed #8'), scores.qf1);
  const qf2 = makeIntlMatch('qf2', 'Quarterfinal 2', cfg.matchBestOf, s(3), s(4), p(3, 'Seed #4'), p(4, 'Seed #5'), scores.qf2);
  const qf3 = makeIntlMatch('qf3', 'Quarterfinal 3', cfg.matchBestOf, s(1), s(6), p(1, 'Seed #2'), p(6, 'Seed #7'), scores.qf3);
  const qf4 = makeIntlMatch('qf4', 'Quarterfinal 4', cfg.matchBestOf, s(2), s(5), p(2, 'Seed #3'), p(5, 'Seed #6'), scores.qf4);

  const sf1 = makeIntlMatch('sf1', 'Semifinal 1', cfg.matchBestOf, qf1.winner, qf2.winner, 'Winner QF1', 'Winner QF2', scores.sf1);
  const sf2 = makeIntlMatch('sf2', 'Semifinal 2', cfg.matchBestOf, qf3.winner, qf4.winner, 'Winner QF3', 'Winner QF4', scores.sf2);

  const third_place = makeIntlMatch(
    'third_place',
    '3rd Place Match',
    cfg.matchBestOf,
    sf1.loser,
    sf2.loser,
    'Loser SF1',
    'Loser SF2',
    scores.third_place
  );

  const grand_final = makeIntlMatch(
    'grand_final',
    'Grand Final',
    cfg.grandFinalBestOf,
    sf1.winner,
    sf2.winner,
    'Winner SF1',
    'Winner SF2',
    scores.grand_final
  );

  return { qf1, qf2, qf3, qf4, sf1, sf2, third_place, grand_final };
}

export function resolveMscKnockout(
  groupA: ResolvedGslGroup,
  groupB: ResolvedGslGroup,
  scores: Record<string, IntlSeriesScore>,
  drawSeed?: string,
  editionNumber?: number
): Record<MscKnockoutMatchId, IntlResolvedMatch> {
  const [a1, a2, a3, a4] = groupA.qualifiers;
  const [b1, b2, b3, b4] = groupB.qualifiers;
  return resolveMscKnockoutFromSeeds(
    [a1, b1, a2, b2, a3, b3, a4, b4],
    scores,
    [
      'Group A #1 (2-0)',
      'Group B #1 (2-0)',
      'Group A #2 (2-0)',
      'Group B #2 (2-0)',
      'Group A #3 (2-1)',
      'Group B #3 (2-1)',
      'Group A #4 (2-1)',
      'Group B #4 (2-1)',
    ],
    drawSeed,
    editionNumber
  );
}

/**
 * Resolves an 8-Team Double-Elimination Knockout Stage.
 * When `drawSeed` is supplied, Pot 1 (#1-#4) and Pot 2 (#5-#8) are randomly drawn per edition.
 */
export function resolveMSeriesKnockout(
  top8Seeds: (IntlTeam | null)[],
  scores: Record<string, IntlSeriesScore>,
  drawSeed?: string,
  editionNumber?: number
): Record<MSeriesKnockoutMatchId, IntlResolvedMatch> {
  const cfg = getIntlPlayoffBestOfConfig(editionNumber);
  let orderedSeeds = top8Seeds;
  if (drawSeed) {
    const pot1 = [top8Seeds[0] ?? null, top8Seeds[1] ?? null, top8Seeds[2] ?? null, top8Seeds[3] ?? null];
    const pot2 = [top8Seeds[4] ?? null, top8Seeds[5] ?? null, top8Seeds[6] ?? null, top8Seeds[7] ?? null];
    const drawn = drawKoPotsForEdition({ pot1, pot2, drawSeed });
    orderedSeeds = [
      drawn.pot1[0],
      drawn.pot1[1],
      drawn.pot1[2],
      drawn.pot1[3],
      drawn.pot2[0],
      drawn.pot2[1],
      drawn.pot2[2],
      drawn.pot2[3],
    ];
  }

  const s = (idx: number) => orderedSeeds[idx] ?? null;
  const pLabel = (def: string, potLabel: string) => (drawSeed ? potLabel : def);

  const ub_qf1 = makeIntlMatch('ub_qf1', 'UB Quarterfinal 1', cfg.matchBestOf, s(0), s(7), pLabel('Swiss #1', 'Undian Pot 1'), pLabel('Swiss #8', 'Undian Pot 2'), scores.ub_qf1);
  const ub_qf2 = makeIntlMatch('ub_qf2', 'UB Quarterfinal 2', cfg.matchBestOf, s(3), s(4), pLabel('Swiss #4', 'Undian Pot 1'), pLabel('Swiss #5', 'Undian Pot 2'), scores.ub_qf2);
  const ub_qf3 = makeIntlMatch('ub_qf3', 'UB Quarterfinal 3', cfg.matchBestOf, s(1), s(6), pLabel('Swiss #2', 'Undian Pot 1'), pLabel('Swiss #7', 'Undian Pot 2'), scores.ub_qf3);
  const ub_qf4 = makeIntlMatch('ub_qf4', 'UB Quarterfinal 4', cfg.matchBestOf, s(2), s(5), pLabel('Swiss #3', 'Undian Pot 1'), pLabel('Swiss #6', 'Undian Pot 2'), scores.ub_qf4);

  const ub_sf1 = makeIntlMatch(
    'ub_sf1',
    'UB Semifinal 1',
    cfg.matchBestOf,
    ub_qf1.winner,
    ub_qf2.winner,
    'Winner UB QF1',
    'Winner UB QF2',
    scores.ub_sf1
  );
  const ub_sf2 = makeIntlMatch(
    'ub_sf2',
    'UB Semifinal 2',
    cfg.matchBestOf,
    ub_qf3.winner,
    ub_qf4.winner,
    'Winner UB QF3',
    'Winner UB QF4',
    scores.ub_sf2
  );

  const ub_final = makeIntlMatch(
    'ub_final',
    'Upper Bracket Final',
    cfg.matchBestOf,
    ub_sf1.winner,
    ub_sf2.winner,
    'Winner UB SF1',
    'Winner UB SF2',
    scores.ub_final
  );

  const lb_r1_1 = makeIntlMatch(
    'lb_r1_1',
    'Lower Bracket R1-1',
    cfg.matchBestOf,
    ub_qf1.loser,
    ub_qf2.loser,
    'Loser UB QF1',
    'Loser UB QF2',
    scores.lb_r1_1
  );
  const lb_r1_2 = makeIntlMatch(
    'lb_r1_2',
    'Lower Bracket R1-2',
    cfg.matchBestOf,
    ub_qf3.loser,
    ub_qf4.loser,
    'Loser UB QF3',
    'Loser UB QF4',
    scores.lb_r1_2
  );

  const lb_qf1 = makeIntlMatch(
    'lb_qf1',
    'Lower Bracket QF1',
    cfg.matchBestOf,
    ub_sf2.loser,
    lb_r1_1.winner,
    'Loser UB SF2',
    'Winner LB R1-1',
    scores.lb_qf1
  );
  const lb_qf2 = makeIntlMatch(
    'lb_qf2',
    'Lower Bracket QF2',
    cfg.matchBestOf,
    ub_sf1.loser,
    lb_r1_2.winner,
    'Loser UB SF1',
    'Winner LB R1-2',
    scores.lb_qf2
  );

  const lb_semi = makeIntlMatch(
    'lb_semi',
    'Lower Bracket Semifinal',
    cfg.matchBestOf,
    lb_qf1.winner,
    lb_qf2.winner,
    'Winner LB QF1',
    'Winner LB QF2',
    scores.lb_semi
  );

  const lb_final = makeIntlMatch(
    'lb_final',
    'Lower Bracket Final',
    cfg.matchBestOf,
    ub_final.loser,
    lb_semi.winner,
    'Loser UB Final',
    'Winner LB Semi',
    scores.lb_final
  );

  const grand_final = makeIntlMatch(
    'grand_final',
    'Grand Final',
    cfg.grandFinalBestOf,
    ub_final.winner,
    lb_final.winner,
    'Winner UB Final',
    'Winner LB Final',
    scores.grand_final
  );

  return {
    ub_qf1,
    ub_qf2,
    ub_qf3,
    ub_qf4,
    ub_sf1,
    ub_sf2,
    ub_final,
    lb_r1_1,
    lb_r1_2,
    lb_qf1,
    lb_qf2,
    lb_semi,
    lb_final,
    grand_final,
  };
}

export function getKnockoutMatchOrder(koBracketType: IntlKoBracketType): string[] {
  switch (koBracketType) {
    case 'single_4':
      return ['sf1', 'sf2', 'third_place', 'grand_final'];
    case 'double_6':
      return [
        'ub_r1_1',
        'ub_r1_2',
        'ub_sf1',
        'ub_sf2',
        'ub_final',
        'lb_r1_1',
        'lb_r1_2',
        'lb_semi',
        'lb_final',
        'grand_final',
      ];
    case 'single_12':
      return [
        'r12_1',
        'r12_2',
        'r12_3',
        'r12_4',
        'qf1',
        'qf2',
        'qf3',
        'qf4',
        'sf1',
        'sf2',
        'third_place',
        'grand_final',
      ];
    case 'single_16':
      return [
        'r16_1',
        'r16_2',
        'r16_3',
        'r16_4',
        'r16_5',
        'r16_6',
        'r16_7',
        'r16_8',
        'qf1',
        'qf2',
        'qf3',
        'qf4',
        'sf1',
        'sf2',
        'third_place',
        'grand_final',
      ];
    case 'double_8':
      return [
        'ub_qf1',
        'ub_qf2',
        'ub_qf3',
        'ub_qf4',
        'ub_sf1',
        'ub_sf2',
        'ub_final',
        'lb_r1_1',
        'lb_r1_2',
        'lb_qf1',
        'lb_qf2',
        'lb_semi',
        'lb_final',
        'grand_final',
      ];
    case 'single_8':
    default:
      return ['qf1', 'qf2', 'qf3', 'qf4', 'sf1', 'sf2', 'third_place', 'grand_final'];
  }
}

export interface UnifiedIntlResolution {
  meta: IntlFormatMeta;
  groupA: ResolvedGslGroup;
  groupB: ResolvedGslGroup;
  rr: ResolvedRoundRobinStage;
  swiss: ResolvedSwissStage;
  ko4: Record<Ko4MatchId, IntlResolvedMatch>;
  ko6: Record<Ko6MatchId, IntlResolvedMatch>;
  singleKo: Record<MscKnockoutMatchId, IntlResolvedMatch>;
  doubleKo: Record<MSeriesKnockoutMatchId, IntlResolvedMatch>;
  ko12: Record<Ko12MatchId, IntlResolvedMatch>;
  ko16: Record<Ko16MatchId, IntlResolvedMatch>;
  activeKoMatches: Record<string, IntlResolvedMatch>;
  grandFinal: IntlResolvedMatch;
}

/**
 * Single source of truth resolving any international format (12/16/20/24 teams,
 * GSL/Multi-RR/Swiss, and 4/6/8/12/16-team Knockout with unpredictable edition draw).
 */
export function resolveUnifiedIntlTournament(params: {
  format: IntlFormatType;
  editionKey: string;
  editionNumber?: number;
  drawnGroups?: IntlTeam[][];
  teams: IntlTeam[];
  groupATeams: IntlTeam[];
  groupBTeams: IntlTeam[];
  groupAScores: GslGroupScores;
  groupBScores: GslGroupScores;
  rrScores: Record<string, IntlSeriesScore>;
  swissScores: Record<string, IntlSeriesScore>;
  singleKoScores: Record<string, IntlSeriesScore>;
  doubleKoScores: Record<string, IntlSeriesScore>;
  enableKoDraw?: boolean;
}): UnifiedIntlResolution {
  const meta = getIntlFormatMeta(params.format);
  const drawSeed = params.enableKoDraw === false ? undefined : params.editionKey;

  const groupA = resolveGslGroup('Group A', params.groupATeams, params.groupAScores);
  const groupB = resolveGslGroup('Group B', params.groupBTeams, params.groupBScores);

  const rr = resolveMultiGroupRoundRobinStage(
    params.drawnGroups && meta.groupType === 'rr' ? params.drawnGroups : params.teams,
    params.rrScores,
    {
      groupCount: meta.rrGroupCount ?? 4,
      qualifiersPerGroup: meta.qualifiersPerGroup ?? 2,
      bestOf: meta.matchBestOf ?? 3,
      drawSeed,
    }
  );

  const swiss = resolveSwissStage(params.teams, params.swissScores, {
    roundsCount: meta.swissRounds ?? 5,
    qualifierCount:
      meta.qualifierCount === 16
        ? 16
        : meta.qualifierCount === 12
          ? 12
          : 8,
    drawSeed,
  });

  let pot1: (IntlTeam | null)[] = [];
  let pot2: (IntlTeam | null)[] = [];
  let pot3: (IntlTeam | null)[] = [];
  let pot4: (IntlTeam | null)[] = [];

  if (meta.groupType === 'gsl') {
    const [a1, a2, a3, a4] = groupA.qualifiers;
    const [b1, b2, b3, b4] = groupB.qualifiers;
    pot1 = [a1, b1, a2, b2];
    pot2 = [a3, b3, a4, b4];
  } else if (meta.groupType === 'rr') {
    pot1 = rr.pot1;
    pot2 = rr.pot2;
    pot3 = rr.pot3;
    pot4 = rr.pot4 ?? [];
  } else {
    if (meta.qualifierCount === 16) {
      const seeds16 = swiss.top16Seeds ?? [];
      pot1 = seeds16.slice(0, 4);
      pot2 = seeds16.slice(4, 8);
      pot3 = seeds16.slice(8, 12);
      pot4 = seeds16.slice(12, 16);
    } else if (meta.qualifierCount === 12) {
      pot1 = swiss.top12Seeds.slice(0, 4);
      pot2 = swiss.top12Seeds.slice(4, 8);
      pot3 = swiss.top12Seeds.slice(8, 12);
    } else {
      pot1 = swiss.top8Seeds.slice(0, 4);
      pot2 = swiss.top8Seeds.slice(4, 8);
    }
  }

  const top8Combined = [...pot1.slice(0, 4), ...pot2.slice(0, 4)];
  const ko4 = resolveKo4Bracket(pot1, pot2, params.singleKoScores, drawSeed, params.editionNumber);
  const ko6 = resolveKo6DoubleBracket(pot1, pot2, params.doubleKoScores, drawSeed, params.editionNumber);
  const singleKo =
    meta.groupType === 'gsl'
      ? resolveMscKnockout(groupA, groupB, params.singleKoScores, drawSeed, params.editionNumber)
      : resolveMscKnockoutFromSeeds(top8Combined, params.singleKoScores, undefined, drawSeed, params.editionNumber);
  const doubleKo = resolveMSeriesKnockout(top8Combined, params.doubleKoScores, drawSeed, params.editionNumber);
  const ko12 = resolveKo12SingleBracket(pot1, pot2, pot3, params.singleKoScores, drawSeed, params.editionNumber);
  const ko16 = resolveKo16SingleBracket(pot1, pot2, pot3, pot4, params.singleKoScores, drawSeed, params.editionNumber);

  let activeKoMatches: Record<string, IntlResolvedMatch>;
  if (meta.koBracketType === 'single_4') activeKoMatches = ko4;
  else if (meta.koBracketType === 'double_6') activeKoMatches = ko6;
  else if (meta.koBracketType === 'single_12') activeKoMatches = ko12;
  else if (meta.koBracketType === 'single_16') activeKoMatches = ko16;
  else if (meta.koBracketType === 'double_8') activeKoMatches = doubleKo;
  else activeKoMatches = singleKo;

  return {
    meta,
    groupA,
    groupB,
    rr,
    swiss,
    ko4,
    ko6,
    singleKo,
    doubleKo,
    ko12,
    ko16,
    activeKoMatches,
    grandFinal: activeKoMatches.grand_final,
  };
}
