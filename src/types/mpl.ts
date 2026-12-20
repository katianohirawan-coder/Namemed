export type MplIdTeamId =
  | 'ae'
  | 'btr'
  | 'dewa'
  | 'evos'
  | 'fnt'
  | 'geek'
  | 'navi'
  | 'onic'
  | 'rrq'
  | 'tlid';

export type TeamId = string;

export interface Team {
  id: TeamId;
  name: string;
  shortName: string;
  color: string;
  power?: number;
}

export interface LegScore {
  team1Games: number;
  team2Games: number;
}

export interface PairMatchup {
  /** Canonical first team id */
  team1Id: TeamId;
  /** Canonical second team id */
  team2Id: TeamId;
  meetings?: 1 | 2;
  leg1: LegScore | null;
  leg2: LegScore | null;
  leg1Week: number;
  leg2Week: number;
  leg1Day?: 1 | 2 | 3;
  leg2Day?: 1 | 2 | 3;
  leg1Order?: number;
  leg2Order?: number;
}

export type RegionalSeriesMode = 'bo3' | 'bo2';

export interface StandingRow {
  team: Team;
  rank: number;
  rankDelta: number; // positive = moved up, negative = moved down, 0 = unchanged
  matchWins: number;
  matchDraws: number;
  matchLosses: number;
  matchesPlayed: number;
  gameWins: number;
  gameLosses: number;
  points: number;
  gameDiff: number;
  qualifiedPlayoffs: boolean;
  inPlayIn: boolean;
  qualificationZone: 'playoffs' | 'playin' | 'eliminated';
}

export interface CrossTableCell {
  rowTeamId: TeamId;
  colTeamId: TeamId;
  isDiagonal: boolean;
  meetings?: 1 | 2;
  totalRowGames: number;
  totalColGames: number;
  leg1Text: string;
  leg2Text: string;
  legsPlayed: number;
  status: 'diagonal' | 'unplayed' | 'win' | 'tie' | 'loss';
}

export type PlayoffFormat =
  | 'playin'
  | 'top6'
  | 'double_elim_6'
  | 'gauntlet_top6'
  | 'single_elim_8'
  | 'double_elim_8'
  | 'hybrid_8'
  | 'gauntlet_top8'
  | 'double_elim_4'
  | 'page_playoff_4';

export type PlayoffMatchId =
  | 'pi_m1' // #7 vs #8 Play-In Elimination (Bo5)
  | 'pi_final' // #6 vs Winner #7/#8 Play-In Decider (Bo5 -> #6 Seed)
  | 'qf_1' // 8-Team QF1 (#1 vs #8)
  | 'qf_2' // 8-Team QF2 (#4 vs #5)
  | 'qf_3' // 8-Team QF3 (#2 vs #7)
  | 'qf_4' // 8-Team QF4 (#3 vs #6) (or Gauntlet 8 Step 1 #7 vs #8)
  | 'r1_m1' // #3 vs #6 (or Gauntlet #5 vs #6 / Gauntlet 8 #4 vs W3)
  | 'r1_m2' // #4 vs #5 (or Gauntlet #4 vs Winner M1 / Gauntlet 8 #3 vs W4)
  | 'r2_m1' // #2 vs Winner R1M1 (or SF1 / Page Qualifier #1 vs #2)
  | 'r2_m2' // #1 vs Winner R1M2 (or SF2 / Page Eliminator #3 vs #4)
  | 'ub_final' // Upper Bracket Final (Bo5)
  | 'lb_r1_1' // Double Elim LB R1-1
  | 'lb_r1_2' // Double Elim LB R1-2
  | 'lb_r2_1' // 8-Team Double Elim LB R2-1
  | 'lb_r2_2' // 8-Team Double Elim LB R2-2
  | 'lb_semi' // Lower Bracket Semifinal (Bo5)
  | 'lb_final' // Lower Bracket Final (Bo7)
  | 'third_place' // 8-Team Single Elim 3rd Place Match (Bo5)
  | 'grand_final'; // Grand Final (Bo7)

export interface PlayoffScore {
  topScore: number | null;
  bottomScore: number | null;
}

export type PlayoffScoresMap = Record<PlayoffMatchId, PlayoffScore>;

export type BadgeTierCode = 'C' | 'B' | 'A' | 'A+' | 'S-' | 'S' | 'S+';

export type LocalBadgeCode =
  | 'Champion'
  | 'Champion Rookie'
  | 'Back to Champions'
  | 'Honor'
  | 'Glory Legend'
  | 'Long Journey'
  | 'Invisible'
  | 'Greatest';

export type IntlBadgeCode =
  | 'World Honor'
  | 'Seraphiem'
  | 'All Greatest';

export type RankingBadgeCode =
  | 'World Greatest'
  | 'Second Great Ever'
  | 'Third Proxima'
  | 'Master of All';

/** Legacy badge codes retained only for backward-compatible localStorage hydration */
export type LegacyBadgeCode =
  | 'KING PREMIER'
  | 'INVISIBLE'
  | 'INVISIBLE PREMIER'
  | 'ABSOLUTE INVISIBLE'
  | 'GLORY JOURNEY'
  | 'HONOR OF THE WORLD'
  | 'WORLD CHAMPION'
  | 'GOD OF THE WORLD';

export type CanonicalBadgeCode = LocalBadgeCode | IntlBadgeCode | RankingBadgeCode;

export type TournamentBadgeCode = CanonicalBadgeCode | LegacyBadgeCode;

export interface TournamentBadgeAward {
  code: TournamentBadgeCode;
  teamId?: string;
  teamName: string;
  shortName?: string;
  scope: 'local' | 'international' | 'ranking';
  tournamentName: string;
  seasonLabel: string;
}

export interface ResolvedPlayoffMatch {
  id: PlayoffMatchId;
  roundLabel: string;
  bestOf: 3 | 5 | 7;
  topTeam: Team | null;
  bottomTeam: Team | null;
  topSeedLabel: string;
  bottomSeedLabel: string;
  topScore: number | null;
  bottomScore: number | null;
  winner: Team | null;
  loser: Team | null;
}

export interface ScheduledMatchLeg {
  pairKey: string;
  leg: 'leg1' | 'leg2';
  week: number;
  day: 1 | 2 | 3;
  order: number;
  leftTeamId: TeamId;
  rightTeamId: TeamId;
  leftGames: number | null;
  rightGames: number | null;
}

export interface WeekScheduleGroup {
  week: number;
  days: {
    day: 1 | 2 | 3;
    matches: ScheduledMatchLeg[];
  }[];
}

export type CalendarPhase = 'mpl_odd' | 'club_cup' | 'asean_cup' | 'msc' | 'mpl_even' | 'mseries';
