import { makePairKey, TEAMS } from '../data/initialData';
import type {
  CrossTableCell,
  LegScore,
  PairMatchup,
  PlayoffFormat,
  PlayoffMatchId,
  PlayoffScoresMap,
  RegionalSeriesMode,
  ResolvedPlayoffMatch,
  StandingRow,
  Team,
  TeamId,
} from '../types/mpl';

export function pickRegionalSeriesMode(region: 'ID' | 'PH' | 'MY', season: number): RegionalSeriesMode {
  const s = Math.max(0, season);
  if (region === 'ID') return 'bo3';
  if (region === 'MY') return s % 2 === 0 ? 'bo2' : 'bo3';
  return s % 2 === 1 ? 'bo2' : 'bo3';
}

export const ALL_MPL_PLAYOFF_FORMATS: readonly PlayoffFormat[] = [
  'playin',
  'top6',
  'double_elim_6',
  'gauntlet_top6',
  'single_elim_8',
  'double_elim_8',
  'hybrid_8',
  'gauntlet_top8',
  'double_elim_4',
  'page_playoff_4',
] as const;

export function pickMplBracketSystem(region: 'ID' | 'PH' | 'MY', season: number): PlayoffFormat {
  const s = Math.max(0, season);
  if (region === 'ID') {
    const rotation: PlayoffFormat[] = [
      'playin',
      'double_elim_8',
      'double_elim_6',
      'page_playoff_4',
      'gauntlet_top6',
      'hybrid_8',
      'single_elim_8',
      'double_elim_4',
      'gauntlet_top8',
    ];
    return rotation[s % rotation.length];
  }
  if (region === 'PH') {
    const rotation: PlayoffFormat[] = [
      'double_elim_6',
      'hybrid_8',
      'gauntlet_top6',
      'double_elim_4',
      'single_elim_8',
      'double_elim_8',
      'top6',
      'gauntlet_top8',
      'page_playoff_4',
    ];
    return rotation[s % rotation.length];
  }
  const rotation: PlayoffFormat[] = [
    'gauntlet_top6',
    'double_elim_4',
    'single_elim_8',
    'double_elim_8',
    'top6',
    'page_playoff_4',
    'double_elim_6',
    'hybrid_8',
    'gauntlet_top8',
  ];
  return rotation[s % rotation.length];
}

export function getPlayoffFormatMeta(
  format: PlayoffFormat,
  teamCount = 10
): {
  label: string;
  shortLabel: string;
  description: string;
  matchOrder: PlayoffMatchId[];
  cutoff: number;
} {
  switch (format) {
    case 'double_elim_4':
      return {
        label: '4-Team Double Elimination',
        shortLabel: 'Double Elim 4-Tim',
        description:
          'Top 4 lolos · UB SF (#1v#4, #2v#3) · Kalah turun ke Lower Bracket hingga Grand Final',
        matchOrder: ['r2_m1', 'r2_m2', 'ub_final', 'lb_semi', 'lb_final', 'grand_final'],
        cutoff: 4,
      };
    case 'page_playoff_4':
      return {
        label: '4-Team Page Playoff',
        shortLabel: 'Page Playoff 4-Tim',
        description:
          'Top 4 lolos · #1 vs #2 (Qualifier, kalah turun ke LB Final) · #3 vs #4 (Eliminator langsung gugur)',
        matchOrder: ['r2_m1', 'r2_m2', 'lb_final', 'grand_final'],
        cutoff: 4,
      };
    case 'double_elim_8':
      return {
        label: '8-Team Full Double Elimination',
        shortLabel: 'Double Elim 8-Tim',
        description:
          teamCount <= 8
            ? 'Seluruh 8 tim masuk bagan ganda · Kalah UB QF & SF turun ke Lower Bracket sampai Grand Final'
            : 'Top 8 lolos · Seluruh peserta mulai di Upper Bracket QF (#1v#8, #4v#5, #2v#7, #3v#6) & punya 2 nyawa',
        matchOrder: [
          'qf_1',
          'qf_2',
          'qf_3',
          'qf_4',
          'r2_m1',
          'r2_m2',
          'ub_final',
          'lb_r1_1',
          'lb_r1_2',
          'lb_r2_1',
          'lb_r2_2',
          'lb_semi',
          'lb_final',
          'grand_final',
        ],
        cutoff: 8,
      };
    case 'hybrid_8':
      return {
        label: '8-Team Hybrid Elimination',
        shortLabel: 'Hybrid 8-Tim',
        description:
          teamCount <= 8
            ? 'Seluruh 8 tim ikut QF Single Elim → 4 pemenang lanjut Double Elimination menuju Grand Final'
            : 'Top 8 lolos · QF Single Elim (#1v#8, #4v#5, #2v#7, #3v#6) → 4 besar lanjut Double Elim',
        matchOrder: [
          'qf_1',
          'qf_2',
          'qf_3',
          'qf_4',
          'r2_m1',
          'r2_m2',
          'ub_final',
          'lb_semi',
          'lb_final',
          'grand_final',
        ],
        cutoff: 8,
      };
    case 'gauntlet_top8':
      return {
        label: '8-Team Step-Ladder Gauntlet',
        shortLabel: 'Gauntlet 8-Tim',
        description:
          teamCount <= 8
            ? 'Seluruh 8 tim mendaki tangga dari #7 vs #8 hingga menantang #1 langsung di Grand Final'
            : 'Top 8 lolos · #7 vs #8 mendaki tangga menantang #6 → #5 → #4 → #3 → #2 → #1 (direct GF)',
        matchOrder: ['qf_4', 'qf_3', 'qf_2', 'r1_m1', 'r1_m2', 'r2_m2', 'grand_final'],
        cutoff: 8,
      };
    case 'double_elim_6':
      return {
        label: '6-Team Full Double Elimination',
        shortLabel: 'Double Elim 6-Tim',
        description:
          'Top 6 lolos · #1 & #2 bye UB SF · Kalah R1 turun ke Lower Bracket (tidak langsung gugur)',
        matchOrder: [
          'r1_m1',
          'r1_m2',
          'r2_m1',
          'r2_m2',
          'ub_final',
          'lb_r1_1',
          'lb_r1_2',
          'lb_semi',
          'lb_final',
          'grand_final',
        ],
        cutoff: 6,
      };
    case 'gauntlet_top6':
      return {
        label: '6-Team Step-Ladder Gauntlet',
        shortLabel: 'Step-Ladder Gauntlet',
        description:
          'Top 6 lolos · #5 vs #6 mendaki tangga menantang #4 → #3 → #2 → #1 (direct Grand Final)',
        matchOrder: ['r1_m1', 'r1_m2', 'r2_m1', 'r2_m2', 'grand_final'],
        cutoff: 6,
      };
    case 'single_elim_8':
      return {
        label: '8-Team Single Elimination + 3rd Place',
        shortLabel: '8-Tim Single Elim',
        description:
          teamCount <= 8
            ? 'Seluruh 8 tim masuk bagan gugur · QF (#1v#8, #4v#5, #2v#7, #3v#6) → SF → 3rd & GF'
            : 'Top 8 lolos · QF (#1v#8, #4v#5, #2v#7, #3v#6) → SF → Perebutan Juara 3 & Grand Final',
        matchOrder: ['qf_1', 'qf_2', 'qf_3', 'qf_4', 'r2_m1', 'r2_m2', 'third_place', 'grand_final'],
        cutoff: 8,
      };
    case 'top6':
      return {
        label: '6-Team Hybrid Elimination',
        shortLabel: 'Hybrid 6-Tim',
        description: 'Top 6 lolos · Round 1 Single Elim (#3v#6, #4v#5) → R2 s/d GF Double Elim',
        matchOrder: ['r1_m1', 'r1_m2', 'r2_m1', 'r2_m2', 'ub_final', 'lb_semi', 'lb_final', 'grand_final'],
        cutoff: 6,
      };
    case 'playin':
    default:
      return {
        label: 'Play-In (#6–#8) + 6-Team Hybrid Elimination',
        shortLabel: 'Hybrid + Play-In',
        description: 'Top 5 lolos langsung · Peringkat 6–8 Play-In perebutan tiket #6',
        matchOrder: [
          'pi_m1',
          'pi_final',
          'r1_m1',
          'r1_m2',
          'r2_m1',
          'r2_m2',
          'ub_final',
          'lb_semi',
          'lb_final',
          'grand_final',
        ],
        cutoff: 5,
      };
  }
}

interface TeamAccumulator {
  team: Team;
  matchWins: number;
  matchDraws: number;
  matchLosses: number;
  gameWins: number;
  gameLosses: number;
}

/**
 * Compute MPL Regular Season Standings:
 * - Bo3 mode: 1 pt per Win
 * - Bo2 (Bisa Seri) mode: 3 pts Win, 1 pt Seri (1-1), 0 pts Loss
 * Tiebreakers: Points -> Game Difference -> Head-to-Head -> Total Game Wins -> Name
 */
export function computeStandings(
  matchups: Record<string, PairMatchup>,
  previousRanks?: Record<TeamId, number>,
  teams: Team[] = TEAMS,
  playoffFormat: PlayoffFormat = 'playin',
  seriesMode: RegionalSeriesMode = 'bo3'
): StandingRow[] {
  const stats = new Map<TeamId, TeamAccumulator>();
  for (const team of teams) {
    stats.set(team.id, {
      team,
      matchWins: 0,
      matchDraws: 0,
      matchLosses: 0,
      gameWins: 0,
      gameLosses: 0,
    });
  }

  let hasAnyDraw = false;

  const applyLeg = (t1: TeamId, t2: TeamId, leg: LegScore | null) => {
    if (!leg) return;
    const s1 = stats.get(t1);
    const s2 = stats.get(t2);
    if (!s1 || !s2) return;

    s1.gameWins += leg.team1Games;
    s1.gameLosses += leg.team2Games;
    s2.gameWins += leg.team2Games;
    s2.gameLosses += leg.team1Games;

    if (leg.team1Games > leg.team2Games) {
      s1.matchWins += 1;
      s2.matchLosses += 1;
    } else if (leg.team2Games > leg.team1Games) {
      s2.matchWins += 1;
      s1.matchLosses += 1;
    } else {
      hasAnyDraw = true;
      s1.matchDraws += 1;
      s2.matchDraws += 1;
    }
  };

  for (const pair of Object.values(matchups)) {
    applyLeg(pair.team1Id, pair.team2Id, pair.leg1);
    applyLeg(pair.team1Id, pair.team2Id, pair.leg2);
  }

  const useDrawPoints = seriesMode === 'bo2' || hasAnyDraw;

  const getH2HStats = (a: TeamId, b: TeamId) => {
    const key = makePairKey(a, b);
    const pair = matchups[key];
    if (!pair) return { aPts: 0, bPts: 0, aGD: 0 };

    let aPts = 0;
    let bPts = 0;
    let aGD = 0;

    const process = (leg: LegScore | null) => {
      if (!leg) return;
      const aGames = pair.team1Id === a ? leg.team1Games : leg.team2Games;
      const bGames = pair.team1Id === a ? leg.team2Games : leg.team1Games;
      aGD += aGames - bGames;
      if (aGames > bGames) aPts += useDrawPoints ? 3 : 1;
      else if (bGames > aGames) bPts += useDrawPoints ? 3 : 1;
      else {
        aPts += 1;
        bPts += 1;
      }
    };

    process(pair.leg1);
    process(pair.leg2);
    return { aPts, bPts, aGD };
  };

  const rows = Array.from(stats.values()).map((s) => ({
    team: s.team,
    matchWins: s.matchWins,
    matchDraws: s.matchDraws,
    matchLosses: s.matchLosses,
    matchesPlayed: s.matchWins + s.matchDraws + s.matchLosses,
    gameWins: s.gameWins,
    gameLosses: s.gameLosses,
    points: useDrawPoints ? s.matchWins * 3 + s.matchDraws : s.matchWins,
    gameDiff: s.gameWins - s.gameLosses,
  }));

  rows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;

    const h2h = getH2HStats(a.team.id, b.team.id);
    if (h2h.bPts !== h2h.aPts) return h2h.bPts - h2h.aPts;
    if (h2h.aGD !== 0) return -h2h.aGD;

    if (b.gameWins !== a.gameWins) return b.gameWins - a.gameWins;
    return a.team.name.localeCompare(b.team.name);
  });

  const directCutoff = getPlayoffFormatMeta(playoffFormat, teams.length).cutoff;

  return rows.map((row, index) => {
    const rank = index + 1;
    const prev = previousRanks?.[row.team.id];
    const rankDelta = prev !== undefined ? prev - rank : 0;
    const qualifiedPlayoffs = rank <= directCutoff;
    const inPlayIn = playoffFormat === 'playin' && rank >= 6 && rank <= 8;
    const qualificationZone = qualifiedPlayoffs ? 'playoffs' : inPlayIn ? 'playin' : 'eliminated';
    return {
      ...row,
      rank,
      rankDelta,
      qualifiedPlayoffs,
      inPlayIn,
      qualificationZone,
    };
  });
}

/**
 * Compute Cross Table cell for rowTeamId vs colTeamId
 */
export function getCrossTableCell(
  rowTeamId: TeamId,
  colTeamId: TeamId,
  matchups: Record<string, PairMatchup>
): CrossTableCell {
  if (rowTeamId === colTeamId) {
    return {
      rowTeamId,
      colTeamId,
      isDiagonal: true,
      totalRowGames: 0,
      totalColGames: 0,
      leg1Text: '',
      leg2Text: '',
      legsPlayed: 0,
      status: 'diagonal',
    };
  }

  const key = makePairKey(rowTeamId, colTeamId);
  const pair = matchups[key];
  if (!pair) {
    return {
      rowTeamId,
      colTeamId,
      isDiagonal: false,
      meetings: 2,
      totalRowGames: 0,
      totalColGames: 0,
      leg1Text: '-',
      leg2Text: '-',
      legsPlayed: 0,
      status: 'unplayed',
    };
  }

  const pairMeetings: 1 | 2 = pair.meetings === 1 || pair.leg2Week === 0 ? 1 : 2;
  const rowIsTeam1 = pair.team1Id === rowTeamId;

  const formatLeg = (leg: LegScore | null): { r: number; c: number; text: string } | null => {
    if (!leg) return null;
    const r = rowIsTeam1 ? leg.team1Games : leg.team2Games;
    const c = rowIsTeam1 ? leg.team2Games : leg.team1Games;
    return { r, c, text: `${r}-${c}` };
  };

  const l1 = formatLeg(pair.leg1);
  const l2 = pairMeetings === 1 ? null : formatLeg(pair.leg2);
  const legsPlayed = (l1 ? 1 : 0) + (l2 ? 1 : 0);

  if (legsPlayed === 0) {
    return {
      rowTeamId,
      colTeamId,
      isDiagonal: false,
      meetings: pairMeetings,
      totalRowGames: 0,
      totalColGames: 0,
      leg1Text: '-',
      leg2Text: '-',
      legsPlayed: 0,
      status: 'unplayed',
    };
  }

  const totalRowGames = (l1?.r ?? 0) + (l2?.r ?? 0);
  const totalColGames = (l1?.c ?? 0) + (l2?.c ?? 0);

  let status: CrossTableCell['status'] = 'tie';
  if (totalRowGames > totalColGames) status = 'win';
  else if (totalRowGames < totalColGames) status = 'loss';

  return {
    rowTeamId,
    colTeamId,
    isDiagonal: false,
    meetings: pairMeetings,
    totalRowGames,
    totalColGames,
    leg1Text: l1 ? l1.text : '-',
    leg2Text: l2 ? l2.text : '-',
    legsPlayed,
    status,
  };
}

export function getMplPlayoffBestOfConfig(season?: number): {
  matchBestOf: 3 | 5;
  lbFinalBestOf: 3 | 7;
  grandFinalBestOf: 5 | 7;
} {
  if (season !== undefined && season >= 0 && season <= 5) {
    return {
      matchBestOf: 3,
      lbFinalBestOf: 3,
      grandFinalBestOf: 5,
    };
  }
  return {
    matchBestOf: 5,
    lbFinalBestOf: 7,
    grandFinalBestOf: 7,
  };
}

/**
 * Determine winner & loser for a playoff match given bestOf (3 -> first to 2; 5 -> first to 3; 7 -> first to 4)
 */
function resolveSeriesResult(
  topTeam: Team | null,
  bottomTeam: Team | null,
  topScore: number | null,
  bottomScore: number | null,
  bestOf: 3 | 5 | 7
): { winner: Team | null; loser: Team | null } {
  if (!topTeam || !bottomTeam || topScore === null || bottomScore === null) {
    return { winner: null, loser: null };
  }
  const winsNeeded = bestOf === 7 ? 4 : bestOf === 5 ? 3 : 2;
  if (topScore >= winsNeeded && topScore > bottomScore) {
    return { winner: topTeam, loser: bottomTeam };
  }
  if (bottomScore >= winsNeeded && bottomScore > topScore) {
    return { winner: bottomTeam, loser: topTeam };
  }
  return { winner: null, loser: null };
}

function makeEmptyMatch(
  id: PlayoffMatchId,
  roundLabel: string,
  bestOf: 3 | 5 | 7 = 5
): ResolvedPlayoffMatch {
  return {
    id,
    roundLabel,
    bestOf,
    topTeam: null,
    bottomTeam: null,
    topSeedLabel: 'TBD',
    bottomSeedLabel: 'TBD',
    topScore: null,
    bottomScore: null,
    winner: null,
    loser: null,
  };
}

function buildResolvedMatch(
  id: PlayoffMatchId,
  roundLabel: string,
  bestOf: 3 | 5 | 7,
  topTeam: Team | null,
  bottomTeam: Team | null,
  topSeedLabel: string,
  bottomSeedLabel: string,
  playoffScores: PlayoffScoresMap
): ResolvedPlayoffMatch {
  const score = playoffScores[id] ?? { topScore: null, bottomScore: null };
  const res = resolveSeriesResult(topTeam, bottomTeam, score.topScore, score.bottomScore, bestOf);
  return {
    id,
    roundLabel,
    bestOf,
    topTeam,
    bottomTeam,
    topSeedLabel,
    bottomSeedLabel,
    topScore: score.topScore,
    bottomScore: score.bottomScore,
    winner: res.winner,
    loser: res.loser,
  };
}

function createEmptyPlayoffRecord(cfg: {
  matchBestOf: 3 | 5;
  lbFinalBestOf: 3 | 7;
  grandFinalBestOf: 5 | 7;
}): Record<PlayoffMatchId, ResolvedPlayoffMatch> {
  return {
    pi_m1: makeEmptyMatch('pi_m1', 'Play-In Match 1', cfg.matchBestOf),
    pi_final: makeEmptyMatch('pi_final', 'Play-In Final', cfg.matchBestOf),
    qf_1: makeEmptyMatch('qf_1', 'Quarterfinal 1', cfg.matchBestOf),
    qf_2: makeEmptyMatch('qf_2', 'Quarterfinal 2', cfg.matchBestOf),
    qf_3: makeEmptyMatch('qf_3', 'Quarterfinal 3', cfg.matchBestOf),
    qf_4: makeEmptyMatch('qf_4', 'Quarterfinal 4', cfg.matchBestOf),
    r1_m1: makeEmptyMatch('r1_m1', 'Round 1', cfg.matchBestOf),
    r1_m2: makeEmptyMatch('r1_m2', 'Round 1', cfg.matchBestOf),
    r2_m1: makeEmptyMatch('r2_m1', 'Round 2', cfg.matchBestOf),
    r2_m2: makeEmptyMatch('r2_m2', 'Round 2', cfg.matchBestOf),
    ub_final: makeEmptyMatch('ub_final', 'Upper Bracket Final', cfg.matchBestOf),
    lb_r1_1: makeEmptyMatch('lb_r1_1', 'Lower Bracket R1-1', cfg.matchBestOf),
    lb_r1_2: makeEmptyMatch('lb_r1_2', 'Lower Bracket R1-2', cfg.matchBestOf),
    lb_r2_1: makeEmptyMatch('lb_r2_1', 'Lower Bracket R2-1', cfg.matchBestOf),
    lb_r2_2: makeEmptyMatch('lb_r2_2', 'Lower Bracket R2-2', cfg.matchBestOf),
    lb_semi: makeEmptyMatch('lb_semi', 'Lower Bracket Semifinal', cfg.matchBestOf),
    lb_final: makeEmptyMatch('lb_final', 'Lower Bracket Final', cfg.lbFinalBestOf),
    third_place: makeEmptyMatch('third_place', 'Perebutan Juara 3', cfg.matchBestOf),
    grand_final: makeEmptyMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf),
  };
}

/**
 * Resolve all matches in the active MPL Playoffs Bracket format
 * directly from Regular Season Standings + playoffScores.
 */
export function resolvePlayoffsBracket(
  standings: StandingRow[],
  playoffScores: PlayoffScoresMap,
  playoffFormat: PlayoffFormat = 'playin',
  season?: number
): Record<PlayoffMatchId, ResolvedPlayoffMatch> {
  const anyMatchesPlayed = standings.some((row) => row.matchesPlayed > 0);
  const seed = (rank: number): Team | null =>
    anyMatchesPlayed ? (standings[rank - 1]?.team ?? null) : null;

  const s1 = seed(1);
  const s2 = seed(2);
  const s3 = seed(3);
  const s4 = seed(4);
  const s5 = seed(5);
  const s6 = seed(6);
  const s7 = seed(7);
  const s8 = seed(8);

  const cfg = getMplPlayoffBestOfConfig(season);
  const rec = createEmptyPlayoffRecord(cfg);

  if (playoffFormat === 'double_elim_4') {
    rec.r2_m1 = buildResolvedMatch('r2_m1', 'UB Semifinal 1', cfg.matchBestOf, s1, s4, '#1 Seed', '#4 Seed', playoffScores);
    rec.r2_m2 = buildResolvedMatch('r2_m2', 'UB Semifinal 2', cfg.matchBestOf, s2, s3, '#2 Seed', '#3 Seed', playoffScores);
    rec.ub_final = buildResolvedMatch('ub_final', 'Upper Bracket Final', cfg.matchBestOf, rec.r2_m1.winner, rec.r2_m2.winner, 'Winner UB SF1', 'Winner UB SF2', playoffScores);
    rec.lb_semi = buildResolvedMatch('lb_semi', 'Lower Bracket Semi', cfg.matchBestOf, rec.r2_m1.loser, rec.r2_m2.loser, 'Loser UB SF1', 'Loser UB SF2', playoffScores);
    rec.lb_final = buildResolvedMatch('lb_final', 'Lower Bracket Final', cfg.lbFinalBestOf, rec.ub_final.loser, rec.lb_semi.winner, 'Loser UB Final', 'Winner LB Semi', playoffScores);
    rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, rec.ub_final.winner, rec.lb_final.winner, 'Winner UB Final', 'Winner LB Final', playoffScores);
    return rec;
  }

  if (playoffFormat === 'page_playoff_4') {
    rec.r2_m1 = buildResolvedMatch('r2_m1', 'Qualifier (#1 vs #2)', cfg.matchBestOf, s1, s2, '#1 Seed', '#2 Seed', playoffScores);
    rec.r2_m2 = buildResolvedMatch('r2_m2', 'Eliminator (#3 vs #4)', cfg.matchBestOf, s3, s4, '#3 Seed', '#4 Seed', playoffScores);
    rec.lb_final = buildResolvedMatch('lb_final', 'Lower Final', cfg.lbFinalBestOf, rec.r2_m1.loser, rec.r2_m2.winner, 'Loser Qualifier', 'Winner Eliminator', playoffScores);
    rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, rec.r2_m1.winner, rec.lb_final.winner, 'Winner Qualifier', 'Winner Lower Final', playoffScores);
    return rec;
  }

  if (playoffFormat === 'double_elim_8') {
    rec.qf_1 = buildResolvedMatch('qf_1', 'UB Quarterfinal 1', cfg.matchBestOf, s1, s8, '#1 Seed', '#8 Seed', playoffScores);
    rec.qf_2 = buildResolvedMatch('qf_2', 'UB Quarterfinal 2', cfg.matchBestOf, s4, s5, '#4 Seed', '#5 Seed', playoffScores);
    rec.qf_3 = buildResolvedMatch('qf_3', 'UB Quarterfinal 3', cfg.matchBestOf, s2, s7, '#2 Seed', '#7 Seed', playoffScores);
    rec.qf_4 = buildResolvedMatch('qf_4', 'UB Quarterfinal 4', cfg.matchBestOf, s3, s6, '#3 Seed', '#6 Seed', playoffScores);
    rec.r2_m1 = buildResolvedMatch('r2_m1', 'UB Semifinal 1', cfg.matchBestOf, rec.qf_1.winner, rec.qf_2.winner, 'Winner QF1', 'Winner QF2', playoffScores);
    rec.r2_m2 = buildResolvedMatch('r2_m2', 'UB Semifinal 2', cfg.matchBestOf, rec.qf_3.winner, rec.qf_4.winner, 'Winner QF3', 'Winner QF4', playoffScores);
    rec.ub_final = buildResolvedMatch('ub_final', 'Upper Bracket Final', cfg.matchBestOf, rec.r2_m1.winner, rec.r2_m2.winner, 'Winner UB SF1', 'Winner UB SF2', playoffScores);
    rec.lb_r1_1 = buildResolvedMatch('lb_r1_1', 'LB Round 1-1', cfg.matchBestOf, rec.qf_1.loser, rec.qf_2.loser, 'Loser QF1', 'Loser QF2', playoffScores);
    rec.lb_r1_2 = buildResolvedMatch('lb_r1_2', 'LB Round 1-2', cfg.matchBestOf, rec.qf_3.loser, rec.qf_4.loser, 'Loser QF3', 'Loser QF4', playoffScores);
    rec.lb_r2_1 = buildResolvedMatch('lb_r2_1', 'LB Round 2-1', cfg.matchBestOf, rec.r2_m2.loser, rec.lb_r1_1.winner, 'Loser UB SF2', 'Winner LB R1-1', playoffScores);
    rec.lb_r2_2 = buildResolvedMatch('lb_r2_2', 'LB Round 2-2', cfg.matchBestOf, rec.r2_m1.loser, rec.lb_r1_2.winner, 'Loser UB SF1', 'Winner LB R1-2', playoffScores);
    rec.lb_semi = buildResolvedMatch('lb_semi', 'LB Semifinal', cfg.matchBestOf, rec.lb_r2_1.winner, rec.lb_r2_2.winner, 'Winner LB R2-1', 'Winner LB R2-2', playoffScores);
    rec.lb_final = buildResolvedMatch('lb_final', 'Lower Bracket Final', cfg.lbFinalBestOf, rec.ub_final.loser, rec.lb_semi.winner, 'Loser UB Final', 'Winner LB Semi', playoffScores);
    rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, rec.ub_final.winner, rec.lb_final.winner, 'Winner UB Final', 'Winner LB Final', playoffScores);
    return rec;
  }

  if (playoffFormat === 'hybrid_8') {
    rec.qf_1 = buildResolvedMatch('qf_1', 'Round 1 QF1', cfg.matchBestOf, s1, s8, '#1 Seed', '#8 Seed', playoffScores);
    rec.qf_2 = buildResolvedMatch('qf_2', 'Round 1 QF2', cfg.matchBestOf, s4, s5, '#4 Seed', '#5 Seed', playoffScores);
    rec.qf_3 = buildResolvedMatch('qf_3', 'Round 1 QF3', cfg.matchBestOf, s2, s7, '#2 Seed', '#7 Seed', playoffScores);
    rec.qf_4 = buildResolvedMatch('qf_4', 'Round 1 QF4', cfg.matchBestOf, s3, s6, '#3 Seed', '#6 Seed', playoffScores);
    rec.r2_m1 = buildResolvedMatch('r2_m1', 'UB Semifinal 1', cfg.matchBestOf, rec.qf_1.winner, rec.qf_2.winner, 'Winner QF1', 'Winner QF2', playoffScores);
    rec.r2_m2 = buildResolvedMatch('r2_m2', 'UB Semifinal 2', cfg.matchBestOf, rec.qf_3.winner, rec.qf_4.winner, 'Winner QF3', 'Winner QF4', playoffScores);
    rec.ub_final = buildResolvedMatch('ub_final', 'Upper Bracket Final', cfg.matchBestOf, rec.r2_m1.winner, rec.r2_m2.winner, 'Winner UB SF1', 'Winner UB SF2', playoffScores);
    rec.lb_semi = buildResolvedMatch('lb_semi', 'Lower Bracket Semi', cfg.matchBestOf, rec.r2_m1.loser, rec.r2_m2.loser, 'Loser UB SF1', 'Loser UB SF2', playoffScores);
    rec.lb_final = buildResolvedMatch('lb_final', 'Lower Bracket Final', cfg.lbFinalBestOf, rec.ub_final.loser, rec.lb_semi.winner, 'Loser UB Final', 'Winner LB Semi', playoffScores);
    rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, rec.ub_final.winner, rec.lb_final.winner, 'Winner UB Final', 'Winner LB Final', playoffScores);
    return rec;
  }

  if (playoffFormat === 'gauntlet_top8') {
    rec.qf_4 = buildResolvedMatch('qf_4', 'Gauntlet Step 1', cfg.matchBestOf, s7, s8, '#7 Seed', '#8 Seed', playoffScores);
    rec.qf_3 = buildResolvedMatch('qf_3', 'Gauntlet Step 2', cfg.matchBestOf, s6, rec.qf_4.winner, '#6 Seed', 'Pemenang Step 1', playoffScores);
    rec.qf_2 = buildResolvedMatch('qf_2', 'Gauntlet Step 3', cfg.matchBestOf, s5, rec.qf_3.winner, '#5 Seed', 'Pemenang Step 2', playoffScores);
    rec.r1_m1 = buildResolvedMatch('r1_m1', 'Gauntlet Step 4', cfg.matchBestOf, s4, rec.qf_2.winner, '#4 Seed', 'Pemenang Step 3', playoffScores);
    rec.r1_m2 = buildResolvedMatch('r1_m2', 'Quarterfinal', cfg.matchBestOf, s3, rec.r1_m1.winner, '#3 Seed', 'Pemenang Step 4', playoffScores);
    rec.r2_m2 = buildResolvedMatch('r2_m2', 'Semifinal (Challenger)', cfg.matchBestOf, s2, rec.r1_m2.winner, '#2 Seed', 'Pemenang QF', playoffScores);
    rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, s1, rec.r2_m2.winner, '#1 Seed (Final)', 'Pemenang Semifinal', playoffScores);
    return rec;
  }

  if (playoffFormat === 'gauntlet_top6') {
    rec.r1_m1 = buildResolvedMatch('r1_m1', 'Gauntlet Step 1', cfg.matchBestOf, s5, s6, '#5 Seed', '#6 Seed', playoffScores);
    rec.r1_m2 = buildResolvedMatch('r1_m2', 'Gauntlet Step 2', cfg.matchBestOf, s4, rec.r1_m1.winner, '#4 Seed', 'Pemenang Step 1', playoffScores);
    rec.r2_m1 = buildResolvedMatch('r2_m1', 'Quarterfinal', cfg.matchBestOf, s3, rec.r1_m2.winner, '#3 Seed', 'Pemenang Step 2', playoffScores);
    rec.r2_m2 = buildResolvedMatch('r2_m2', 'Semifinal (Challenger)', cfg.matchBestOf, s2, rec.r2_m1.winner, '#2 Seed', 'Pemenang QF', playoffScores);
    rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, s1, rec.r2_m2.winner, '#1 Seed (Final)', 'Pemenang Semifinal', playoffScores);
    return rec;
  }

  if (playoffFormat === 'single_elim_8') {
    rec.qf_1 = buildResolvedMatch('qf_1', 'Quarterfinal 1', cfg.matchBestOf, s1, s8, '#1 Seed', '#8 Seed', playoffScores);
    rec.qf_2 = buildResolvedMatch('qf_2', 'Quarterfinal 2', cfg.matchBestOf, s4, s5, '#4 Seed', '#5 Seed', playoffScores);
    rec.qf_3 = buildResolvedMatch('qf_3', 'Quarterfinal 3', cfg.matchBestOf, s2, s7, '#2 Seed', '#7 Seed', playoffScores);
    rec.qf_4 = buildResolvedMatch('qf_4', 'Quarterfinal 4', cfg.matchBestOf, s3, s6, '#3 Seed', '#6 Seed', playoffScores);
    rec.r2_m1 = buildResolvedMatch('r2_m1', 'Semifinal 1', cfg.matchBestOf, rec.qf_1.winner, rec.qf_2.winner, 'Winner QF1', 'Winner QF2', playoffScores);
    rec.r2_m2 = buildResolvedMatch('r2_m2', 'Semifinal 2', cfg.matchBestOf, rec.qf_3.winner, rec.qf_4.winner, 'Winner QF3', 'Winner QF4', playoffScores);
    rec.third_place = buildResolvedMatch('third_place', 'Perebutan Juara 3', cfg.matchBestOf, rec.r2_m1.loser, rec.r2_m2.loser, 'Loser SF1', 'Loser SF2', playoffScores);
    rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, rec.r2_m1.winner, rec.r2_m2.winner, 'Winner SF1', 'Winner SF2', playoffScores);
    return rec;
  }

  if (playoffFormat === 'double_elim_6') {
    rec.r1_m1 = buildResolvedMatch('r1_m1', 'UB Quarterfinal 1', cfg.matchBestOf, s3, s6, '#3 Seed', '#6 Seed', playoffScores);
    rec.r1_m2 = buildResolvedMatch('r1_m2', 'UB Quarterfinal 2', cfg.matchBestOf, s4, s5, '#4 Seed', '#5 Seed', playoffScores);
    rec.r2_m1 = buildResolvedMatch('r2_m1', 'UB Semifinal 1', cfg.matchBestOf, s2, rec.r1_m1.winner, '#2 Seed (Bye)', 'Winner UB QF1', playoffScores);
    rec.r2_m2 = buildResolvedMatch('r2_m2', 'UB Semifinal 2', cfg.matchBestOf, s1, rec.r1_m2.winner, '#1 Seed (Bye)', 'Winner UB QF2', playoffScores);
    rec.ub_final = buildResolvedMatch('ub_final', 'Upper Bracket Final', cfg.matchBestOf, rec.r2_m1.winner, rec.r2_m2.winner, 'Winner UB SF1', 'Winner UB SF2', playoffScores);
    rec.lb_r1_1 = buildResolvedMatch('lb_r1_1', 'Lower Bracket R1-1', cfg.matchBestOf, rec.r1_m1.loser, rec.r2_m2.loser, 'Loser UB QF1', 'Loser UB SF2', playoffScores);
    rec.lb_r1_2 = buildResolvedMatch('lb_r1_2', 'Lower Bracket R1-2', cfg.matchBestOf, rec.r1_m2.loser, rec.r2_m1.loser, 'Loser UB QF2', 'Loser UB SF1', playoffScores);
    rec.lb_semi = buildResolvedMatch('lb_semi', 'Lower Bracket Semifinal', cfg.matchBestOf, rec.lb_r1_1.winner, rec.lb_r1_2.winner, 'Winner LB R1-1', 'Winner LB R1-2', playoffScores);
    rec.lb_final = buildResolvedMatch('lb_final', 'Lower Bracket Final', cfg.lbFinalBestOf, rec.ub_final.loser, rec.lb_semi.winner, 'Loser UB Final', 'Winner LB Semi', playoffScores);
    rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, rec.ub_final.winner, rec.lb_final.winner, 'Winner UB Final', 'Winner LB Final', playoffScores);
    return rec;
  }

  // Classic Hybrid Elimination ('playin' or 'top6')
  rec.pi_m1 = buildResolvedMatch('pi_m1', 'Play-In Match 1', cfg.matchBestOf, s7, s8, '#7 Seed', '#8 Seed', playoffScores);
  rec.pi_final = buildResolvedMatch('pi_final', 'Play-In Final', cfg.matchBestOf, s6, rec.pi_m1.winner, '#6 Seed', 'Winner #7 vs #8', playoffScores);
  const r1BottomTeam = playoffFormat === 'top6' ? s6 : rec.pi_final.winner;
  rec.r1_m1 = buildResolvedMatch(
    'r1_m1',
    'Round 1',
    cfg.matchBestOf,
    s3,
    r1BottomTeam,
    '#3 Seed',
    playoffFormat === 'top6' ? '#6 Seed' : 'Pemenang Play-In',
    playoffScores
  );
  rec.r1_m2 = buildResolvedMatch('r1_m2', 'Round 1', cfg.matchBestOf, s4, s5, '#4 Seed', '#5 Seed', playoffScores);
  rec.r2_m1 = buildResolvedMatch('r2_m1', 'Round 2', cfg.matchBestOf, s2, rec.r1_m1.winner, '#2 Seed (Bye)', 'Winner #3 vs #6', playoffScores);
  rec.r2_m2 = buildResolvedMatch('r2_m2', 'Round 2', cfg.matchBestOf, s1, rec.r1_m2.winner, '#1 Seed (Bye)', 'Winner #4 vs #5', playoffScores);
  rec.ub_final = buildResolvedMatch('ub_final', 'Upper Bracket Final', cfg.matchBestOf, rec.r2_m1.winner, rec.r2_m2.winner, 'Winner R2 M1', 'Winner R2 M2', playoffScores);
  rec.lb_semi = buildResolvedMatch('lb_semi', 'Lower Bracket Semifinals', cfg.matchBestOf, rec.r2_m1.loser, rec.r2_m2.loser, 'Loser R2 M1', 'Loser R2 M2', playoffScores);
  rec.lb_final = buildResolvedMatch('lb_final', 'Lower Bracket Final', cfg.lbFinalBestOf, rec.ub_final.loser, rec.lb_semi.winner, 'Loser UB Final', 'Winner LB Semi', playoffScores);
  rec.grand_final = buildResolvedMatch('grand_final', 'Grand Final', cfg.grandFinalBestOf, rec.ub_final.winner, rec.lb_final.winner, 'Winner UB Final', 'Winner LB Final', playoffScores);

  return rec;
}

export function getBracketThirdPlace(
  bracket: Record<PlayoffMatchId, ResolvedPlayoffMatch>,
  playoffFormat: PlayoffFormat
): Team | null {
  if (playoffFormat === 'gauntlet_top6' || playoffFormat === 'gauntlet_top8') {
    return bracket.r2_m2.loser;
  }
  if (playoffFormat === 'single_elim_8') return bracket.third_place.winner ?? bracket.r2_m1.loser;
  return bracket.lb_final.loser;
}

export function isUnbeatenMatchRecord(matchRecord?: string): boolean {
  if (!matchRecord) return false;
  const parts = matchRecord
    .split('-')
    .map((p) => Number.parseInt(p.trim(), 10));
  if (parts.length < 2 || parts.some((n) => Number.isNaN(n))) return false;
  const wins = parts[0];
  const losses = parts[parts.length - 1];
  return wins > 0 && losses === 0;
}
