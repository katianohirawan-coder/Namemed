import type { TeamId, TournamentBadgeAward } from './mpl';

export type GlobalRegionCode =
  | 'PH'
  | 'ID'
  | 'MY'
  | 'EECA'
  | 'TR'
  | 'MENA'
  | 'MM'
  | 'KH'
  | 'SG'
  | 'LATAM'
  | 'CN'
  | 'NA'
  | 'MGL'
  | 'TH'
  | 'JP'
  | 'VN'
  | 'EU'
  | 'SA_ASIA';

export interface IntlTeam {
  id: string;
  name: string;
  shortName: string;
  region: string;
  color: string;
  power?: number;
  mplTeamId?: TeamId;
}

export type CountryQuotaPot = 'Pot 1' | 'Pot 2' | 'Pot 3' | 'Pot 4' | 'Wildcard';

export interface CountryQuotaOverride {
  direct: number;
  wildcard: number;
  pot: CountryQuotaPot;
}

export interface CountryIntlQuotaEntry {
  country: string;
  label: string;
  milpRank: number;
  milpPoints: number;
  direct: number;
  wildcard: number;
  total: number;
  pot: CountryQuotaPot;
  isManual: boolean;
  isEligibleDirect: boolean;
  note: string;
}

export interface RegionalCoefficientEntry {
  region: GlobalRegionCode;
  label: string;
  points: number;
  rank: number;
  quotas: number;
  directQuotas?: number;
  wildcardQuotas?: number;
  pot: CountryQuotaPot;
  isPending?: boolean;
}

export interface IntlSeriesScore {
  topScore: number | null;
  bottomScore: number | null;
}

export interface IntlResolvedMatch {
  id: string;
  stageLabel: string;
  bestOf: 1 | 2 | 3 | 5 | 7;
  topTeam: IntlTeam | null;
  bottomTeam: IntlTeam | null;
  topPlaceholder: string;
  bottomPlaceholder: string;
  topScore: number | null;
  bottomScore: number | null;
  winner: IntlTeam | null;
  loser: IntlTeam | null;
  isDraw?: boolean;
}

export type GslMatchId =
  | 'qf1'
  | 'qf2'
  | 'qf3'
  | 'qf4'
  | 'ub1'
  | 'ub2'
  | 'lb1'
  | 'lb2'
  | 'dec1'
  | 'dec2';

export type GslGroupScores = Record<GslMatchId, IntlSeriesScore>;

export interface GslStandingEntry {
  team: IntlTeam;
  matchWins: number;
  matchLosses: number;
  gameWins: number;
  gameLosses: number;
  gameDiff: number;
  status: 'qualified' | 'eliminated' | 'active';
}

export interface ResolvedGslGroup {
  groupLabel: string;
  matches: Record<GslMatchId, IntlResolvedMatch>;
  qualifiers: [IntlTeam | null, IntlTeam | null, IntlTeam | null, IntlTeam | null];
  standings: GslStandingEntry[];
}

export type MscKnockoutMatchId =
  | 'qf1'
  | 'qf2'
  | 'qf3'
  | 'qf4'
  | 'sf1'
  | 'sf2'
  | 'third_place'
  | 'grand_final';

export type MscKnockoutScores = Record<MscKnockoutMatchId, IntlSeriesScore>;

export interface SwissTeamStanding {
  team: IntlTeam;
  seed: number;
  wins: number;
  losses: number;
  gameWins: number;
  gameLosses: number;
  gameDiff: number;
  buchholz: number;
  status: 'qualified' | 'eliminated' | 'active';
  roundResults: string[];
}

export interface SwissMatchNode {
  id: string;
  round: 1 | 2 | 3 | 4 | 5;
  poolLabel: string;
  bestOf: 1 | 3;
  topTeam: IntlTeam | null;
  bottomTeam: IntlTeam | null;
  topPlaceholder: string;
  bottomPlaceholder: string;
  topScore: number | null;
  bottomScore: number | null;
  winner: IntlTeam | null;
  loser: IntlTeam | null;
}

export type IntlFormatType =
  | 'rr2x6_ko4_single'
  | 'rr3x4_bo2_ko6_double'
  | 'gsl_single_elim'
  | 'gsl_double_elim'
  | 'rr4x4_double_elim'
  | 'rr4x4_bo2_single_elim'
  | 'rr4x4_bo2_double_elim'
  | 'swiss_single_elim'
  | 'swiss_double_elim'
  | 'rr4x5_bo2_ko8_double'
  | 'rr4x5_bo2_ko12_single'
  | 'swiss20_ko12_single'
  | 'swiss20_ko16_single'
  | 'rr4x6_bo2_ko12_single'
  | 'rr4x6_bo2_ko16_single';

export type IntlKoBracketType =
  | 'single_4'
  | 'double_6'
  | 'single_8'
  | 'double_8'
  | 'single_12'
  | 'single_16';

export type RoundRobinGroupKey = 'A' | 'B' | 'C' | 'D';

export interface RoundRobinMatchNode {
  id: string;
  group: RoundRobinGroupKey;
  bestOf: 2 | 3;
  topTeam: IntlTeam | null;
  bottomTeam: IntlTeam | null;
  topScore: number | null;
  bottomScore: number | null;
  winner: IntlTeam | null;
  loser: IntlTeam | null;
  isDraw: boolean;
  isCompleted: boolean;
}

export interface RoundRobinStandingEntry {
  team: IntlTeam;
  matchWins: number;
  matchDraws: number;
  matchLosses: number;
  points: number;
  gameWins: number;
  gameLosses: number;
  gameDiff: number;
  status: 'qualified' | 'eliminated' | 'active';
}

export interface ResolvedRoundRobinStage {
  activeKeys: RoundRobinGroupKey[];
  qualifiersPerGroup: number;
  groups: Record<
    RoundRobinGroupKey,
    {
      label: string;
      matches: RoundRobinMatchNode[];
      standings: RoundRobinStandingEntry[];
    }
  >;
  qualifiers: (IntlTeam | null)[];
  pot1: (IntlTeam | null)[];
  pot2: (IntlTeam | null)[];
  pot3: (IntlTeam | null)[];
  pot4?: (IntlTeam | null)[];
  top8Seeds: (IntlTeam | null)[];
}

export type Ko4MatchId = 'sf1' | 'sf2' | 'third_place' | 'grand_final';

export type Ko6MatchId =
  | 'ub_r1_1'
  | 'ub_r1_2'
  | 'ub_sf1'
  | 'ub_sf2'
  | 'ub_final'
  | 'lb_r1_1'
  | 'lb_r1_2'
  | 'lb_semi'
  | 'lb_final'
  | 'grand_final';

export type Ko12MatchId =
  | 'r12_1'
  | 'r12_2'
  | 'r12_3'
  | 'r12_4'
  | 'qf1'
  | 'qf2'
  | 'qf3'
  | 'qf4'
  | 'sf1'
  | 'sf2'
  | 'third_place'
  | 'grand_final';

export type Ko16MatchId =
  | 'r16_1'
  | 'r16_2'
  | 'r16_3'
  | 'r16_4'
  | 'r16_5'
  | 'r16_6'
  | 'r16_7'
  | 'r16_8'
  | 'qf1'
  | 'qf2'
  | 'qf3'
  | 'qf4'
  | 'sf1'
  | 'sf2'
  | 'third_place'
  | 'grand_final';

export type MSeriesKnockoutMatchId =
  | 'ub_qf1'
  | 'ub_qf2'
  | 'ub_qf3'
  | 'ub_qf4'
  | 'ub_sf1'
  | 'ub_sf2'
  | 'ub_final'
  | 'lb_r1_1'
  | 'lb_r1_2'
  | 'lb_qf1'
  | 'lb_qf2'
  | 'lb_semi'
  | 'lb_final'
  | 'grand_final';

export type MSeriesKnockoutScores = Record<MSeriesKnockoutMatchId, IntlSeriesScore>;
export type IntlKoScoresMap = Record<string, IntlSeriesScore>;

export interface IntlHistoricalMatch {
  stage: string;
  team1: string;
  team2: string;
  score1: number;
  score2: number;
  winner: 1 | 2;
}

export interface MscHistoryEdition {
  year: number;
  title: string;
  host: string;
  dates: string;
  format: string;
  formatCode?: IntlFormatType;
  champion: string;
  runnerUp: string;
  thirdPlace: string;
  grandFinalScore: string;
  fmvp?: string;
  cancelled?: boolean;
  notes?: string;
  groupSummary?: { group: string; teams: { rank: number; team: string; record: string; qualified: boolean }[] }[];
  playoffSeries: IntlHistoricalMatch[];
  badges?: TournamentBadgeAward[];
}

export interface MSeriesHistoryEdition {
  edition: number;
  code: string; // M0..M9
  year: string;
  host: string;
  dates: string;
  format: string;
  formatCode?: IntlFormatType;
  champion: string;
  runnerUp: string;
  thirdPlace: string;
  grandFinalScore: string;
  fmvp: string;
  stageStandings: {
    rank: string;
    team: string;
    record: string;
    status: 'Knockout' | 'Eliminated';
  }[];
  playoffSeries: IntlHistoricalMatch[];
  badges?: TournamentBadgeAward[];
}
