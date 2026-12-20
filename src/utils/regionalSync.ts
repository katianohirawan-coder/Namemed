import type { HistoricalBracketMatch, HistoricalPlayoffSeries, HistoricalSeason } from '../data/historyData';
import { EMPTY_PLAYOFF_SCORES } from '../data/initialData';
import { EXPANSION_CANDIDATES, MAX_LEAGUE_TEAMS } from '../data/regionalData';
import type {
  GslGroupScores,
  IntlFormatType,
  IntlResolvedMatch,
  IntlSeriesScore,
  IntlTeam,
  MscHistoryEdition,
  MscKnockoutScores,
  MSeriesHistoryEdition,
  MSeriesKnockoutScores,
  RoundRobinGroupKey,
} from '../types/international';
import type {
  LegScore,
  PairMatchup,
  PlayoffFormat,
  PlayoffMatchId,
  PlayoffScore,
  PlayoffScoresMap,
  RegionalSeriesMode,
  ResolvedPlayoffMatch,
  Team,
  TeamId,
} from '../types/mpl';
import {
  getIntlFormatMeta,
  getKnockoutMatchOrder,
  resolveGslGroup,
  resolveMscKnockout,
  resolveMSeriesKnockout,
  resolveSwissStage,
  resolveUnifiedIntlTournament,
} from './international';
import { computeIntlTournamentBadges, computeMplEditionBadges } from './badges';
import { getOrderedScheduledLegs } from './schedule';
import {
  computeStandings,
  getBracketThirdPlace,
  getMplPlayoffBestOfConfig,
  getPlayoffFormatMeta,
  resolvePlayoffsBracket,
} from './standings';
import {
  computeDynamicWinProb,
  getEffectiveTeamPower,
  getTeamVolatility,
  type TeamTrendSnapshot,
} from './teamTrends';

export function hashSeed(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function countPlayedLegs(matchups: Record<string, PairMatchup>): {
  played: number;
  total: number;
} {
  let played = 0;
  let total = 0;
  for (const pair of Object.values(matchups)) {
    const isSingle = pair.meetings === 1 || pair.leg2Week === 0;
    total += isSingle ? 1 : 2;
    if (pair.leg1) played += 1;
    if (!isSingle && pair.leg2) played += 1;
  }
  return { played, total };
}

export interface ExpansionRollResult {
  teams: Team[];
  addedTeam: Team | null;
  rolledChance: number;
}

/**
 * Evaluates whether a regional league (ID, PH, MY) welcomes a new expansion franchise
 * at the start of a new season. The chance itself varies dynamically from very small (2%–6%)
 * in quiet eras, moderate (12%–22%), up to high (35%–60%) in expansion waves ("peluang sangat kecil-besar"),
 * capped at MAX_LEAGUE_TEAMS (14).
 */
export function maybeExpandRegionalTeams(params: {
  region: 'ID' | 'PH' | 'MY';
  currentTeams: Team[];
  cycleSeed: string;
}): ExpansionRollResult {
  const { region, currentTeams, cycleSeed } = params;
  if (currentTeams.length >= MAX_LEAGUE_TEAMS) {
    return { teams: currentTeams, addedTeam: null, rolledChance: 0 };
  }

  const existingIds = new Set(currentTeams.map((t) => t.id));
  const pool = EXPANSION_CANDIDATES[region].filter((c) => !existingIds.has(c.id));
  if (pool.length === 0) {
    return { teams: currentTeams, addedTeam: null, rolledChance: 0 };
  }

  const climateRng = mulberry32(hashSeed(`${cycleSeed}:expansion-climate`));
  const tierRoll = climateRng();
  const magRoll = climateRng();
  let rolledChance: number;
  if (tierRoll < 0.45) {
    // Peluang sangat kecil (2% - 6%)
    rolledChance = 0.02 + magRoll * 0.04;
  } else if (tierRoll < 0.8) {
    // Peluang sedang (12% - 22%)
    rolledChance = 0.12 + magRoll * 0.1;
  } else {
    // Peluang besar (35% - 60%)
    rolledChance = 0.35 + magRoll * 0.25;
  }

  const eventRng = mulberry32(hashSeed(`${cycleSeed}:expansion-event`));
  if (eventRng() >= rolledChance) {
    return { teams: currentTeams, addedTeam: null, rolledChance };
  }

  const pickIdx = Math.floor(eventRng() * pool.length);
  const addedTeam = pool[pickIdx];
  return {
    teams: [...currentTeams, addedTeam],
    addedTeam,
    rolledChance,
  };
}

function clamp(min: number, max: number, val: number): number {
  return Math.max(min, Math.min(max, val));
}

export type UnbeatenMode = 'perfect_game' | 'match_only';

export interface UndefeatedCandidate {
  teamId: TeamId;
  mode: UnbeatenMode;
}

/**
 * 5% chance per season that one top-tier team (power >= 83) completes an undefeated Regular Season,
 * split into two distinct types:
 * - 'perfect_game' (~35%): unbeaten in BOTH matches AND games (every win is 2-0, 0 games dropped)
 * - 'match_only'   (~65%): unbeaten in matches only (drops games via 2-1 wins in Bo3 or 1-1 draws in Bo2)
 */
export function pickUndefeatedCandidate(
  teams: Team[],
  cycleSeed: string
): UndefeatedCandidate | null {
  const roll = mulberry32(hashSeed(`${cycleSeed}:undefeated-chance`))();
  if (roll >= 0.05) return null;

  const sortedByPower = [...teams].sort((a, b) => (b.power ?? 78) - (a.power ?? 78));
  const powerhouses = sortedByPower.filter((t) => (t.power ?? 78) >= 83);
  const pool = powerhouses.length > 0 ? powerhouses : sortedByPower.slice(0, 2);
  if (pool.length === 0) return null;

  const pickRng = mulberry32(hashSeed(`${cycleSeed}:undefeated-team`));
  const teamId = pool[Math.floor(pickRng() * pool.length)].id;
  const modeRoll = mulberry32(hashSeed(`${cycleSeed}:undefeated-mode`))();
  const mode: UnbeatenMode = modeRoll < 0.35 ? 'perfect_game' : 'match_only';
  return { teamId, mode };
}

export function pickUndefeatedCandidateId(teams: Team[], cycleSeed: string): TeamId | null {
  return pickUndefeatedCandidate(teams, cycleSeed)?.teamId ?? null;
}

function simulateAntiLigaTaniBo3(
  teamAId: TeamId,
  teamBId: TeamId,
  powerA: number,
  powerB: number,
  recordA: { wins: number; losses: number; streak: number },
  recordB: { wins: number; losses: number; streak: number },
  rng: () => number,
  undefeatedCandidate: UndefeatedCandidate | null = null,
  volatilityA = 0.08,
  volatilityB = 0.08
): { aGames: number; bGames: number } {
  if (undefeatedCandidate && teamAId === undefeatedCandidate.teamId) {
    if (undefeatedCandidate.mode === 'perfect_game') {
      return { aGames: 2, bGames: 0 };
    }
    const closeWin = rng() < 0.55;
    return { aGames: 2, bGames: closeWin ? 1 : 0 };
  }
  if (undefeatedCandidate && teamBId === undefeatedCandidate.teamId) {
    if (undefeatedCandidate.mode === 'perfect_game') {
      return { aGames: 0, bGames: 2 };
    }
    const closeWin = rng() < 0.55;
    return { aGames: closeWin ? 1 : 0, bGames: 2 };
  }

  // Real dynamic power + volatility curve; allows rare natural "liga tani" streaks!
  let probA = computeDynamicWinProb(powerA, powerB, volatilityA, volatilityB, rng);

  // Very gentle fatigue/desperation nudge (instead of harsh rubber-banding)
  if (recordA.streak >= 5) probA -= 0.03;
  if (recordB.streak >= 5) probA += 0.03;
  if (recordA.wins === 0 && recordA.losses >= 6) probA += 0.08;
  if (recordB.wins === 0 && recordB.losses >= 6) probA -= 0.08;

  probA = clamp(0.24, 0.76, probA);
  const aWins = rng() < probA;
  const closeThreshold = clamp(0.25, 0.58, 0.44 + (1 - Math.abs(probA - 0.5) * 2) * 0.14);
  const isClose = rng() < closeThreshold;
  return aWins
    ? { aGames: 2, bGames: isClose ? 1 : 0 }
    : { aGames: isClose ? 1 : 0, bGames: 2 };
}

function simulateAntiLigaTaniBo2(
  teamAId: TeamId,
  teamBId: TeamId,
  powerA: number,
  powerB: number,
  recordA: { wins: number; draws: number; losses: number; streak: number },
  recordB: { wins: number; draws: number; losses: number; streak: number },
  rng: () => number,
  undefeatedCandidate: UndefeatedCandidate | null = null,
  volatilityA = 0.08,
  volatilityB = 0.08
): { aGames: number; bGames: number } {
  if (undefeatedCandidate && teamAId === undefeatedCandidate.teamId) {
    if (undefeatedCandidate.mode === 'perfect_game') {
      return { aGames: 2, bGames: 0 };
    }
    const isDraw = rng() < 0.4;
    return isDraw ? { aGames: 1, bGames: 1 } : { aGames: 2, bGames: 0 };
  }
  if (undefeatedCandidate && teamBId === undefeatedCandidate.teamId) {
    if (undefeatedCandidate.mode === 'perfect_game') {
      return { aGames: 0, bGames: 2 };
    }
    const isDraw = rng() < 0.4;
    return isDraw ? { aGames: 1, bGames: 1 } : { aGames: 0, bGames: 2 };
  }

  let probA = computeDynamicWinProb(powerA, powerB, volatilityA, volatilityB, rng);
  if (recordA.streak >= 5) probA -= 0.03;
  if (recordB.streak >= 5) probA += 0.03;
  if (recordA.wins === 0 && recordA.losses >= 6) probA += 0.08;
  if (recordB.wins === 0 && recordB.losses >= 6) probA -= 0.08;

  probA = clamp(0.24, 0.76, probA);

  // Draw chance peaks (~36%) when evenly matched, drops (~14%) on big mismatches
  const drawChance = clamp(0.14, 0.36, 0.36 - Math.abs(probA - 0.5) * 0.5);
  const roll = rng();
  if (roll < drawChance) {
    return { aGames: 1, bGames: 1 };
  }
  const winRoll = (roll - drawChance) / (1 - drawChance);
  return winRoll < probA ? { aGames: 2, bGames: 0 } : { aGames: 0, bGames: 2 };
}

function simulateSeries(
  teamA: Team,
  teamB: Team,
  bestOf: 3 | 5 | 7,
  rng: () => number,
  dynamicPowers?: Record<TeamId, number>,
  trajectories?: Record<TeamId, TeamTrendSnapshot>
): PlayoffScore {
  const winsNeeded = bestOf === 7 ? 4 : bestOf === 5 ? 3 : 2;
  const pA = getEffectiveTeamPower(teamA, dynamicPowers);
  const pB = getEffectiveTeamPower(teamB, dynamicPowers);
  const vA = getTeamVolatility(teamA.id, trajectories);
  const vB = getTeamVolatility(teamB.id, trajectories);
  const probA = computeDynamicWinProb(pA, pB, vA, vB, rng);
  let wA = 0;
  let wB = 0;
  while (wA < winsNeeded && wB < winsNeeded) {
    if (rng() < probA) wA += 1;
    else wB += 1;
  }
  return { topScore: wA, bottomScore: wB };
}

function isMatchDone(score: PlayoffScore | undefined, bestOf: 3 | 5 | 7): boolean {
  if (!score || score.topScore === null || score.bottomScore === null) return false;
  const winsNeeded = bestOf === 7 ? 4 : bestOf === 5 ? 3 : 2;
  return (
    (score.topScore >= winsNeeded || score.bottomScore >= winsNeeded) &&
    score.topScore !== score.bottomScore
  );
}

/**
 * Synchronizes an AI league (MPL PH or MPL MY) strictly 1:1 in progress with MPL ID:
 * - Same completion ratio for Regular Season (`0/90` -> `0`, `90/90` -> full)
 * - Proportional Playoff progression across any PlayoffFormat (`ga mulai duluan, ga selesai duluan`)
 */
export interface CompletedRegionalSnapshot {
  matchups: Record<string, PairMatchup>;
  playoffScores: PlayoffScoresMap;
}

export function syncRegionalLeague(params: {
  teams: Team[];
  scheduleBase: Record<string, PairMatchup>;
  cycleSeed: string;
  idPlayedCount: number;
  idTotalCount: number;
  idPlayoffScores: PlayoffScoresMap;
  playoffFormat?: PlayoffFormat;
  idPlayoffFormat?: PlayoffFormat;
  idTeamCount?: number;
  seriesMode?: RegionalSeriesMode;
  season?: number;
  idSeason?: number;
  dynamicPowers?: Record<TeamId, number>;
  trajectories?: Record<TeamId, TeamTrendSnapshot>;
}): CompletedRegionalSnapshot {
  const {
    teams,
    scheduleBase,
    cycleSeed,
    idPlayedCount,
    idTotalCount,
    idPlayoffScores,
    playoffFormat = 'top6',
    idPlayoffFormat = 'playin',
    idTeamCount = 10,
    seriesMode = 'bo3',
    season,
    idSeason,
    dynamicPowers,
    trajectories,
  } = params;

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const orderedLegs = getOrderedScheduledLegs(scheduleBase);
  const totalRegionalLegs = orderedLegs.length;
  const undefeatedCandidate = pickUndefeatedCandidate(teams, cycleSeed);

  const ratio = idTotalCount > 0 ? clamp(0, 1, idPlayedCount / idTotalCount) : 0;
  const targetPlayed =
    idPlayedCount === 0
      ? 0
      : idPlayedCount >= idTotalCount
        ? totalRegionalLegs
        : Math.max(1, Math.round(ratio * totalRegionalLegs));

  const nextMatchups: Record<string, PairMatchup> = {};
  for (const [key, pair] of Object.entries(scheduleBase)) {
    nextMatchups[key] = {
      ...pair,
      leg1: null,
      leg2: null,
    };
  }

  const records = new Map<TeamId, { wins: number; draws: number; losses: number; streak: number }>();
  for (const t of teams) {
    records.set(t.id, { wins: 0, draws: 0, losses: 0, streak: 0 });
  }

  for (let i = 0; i < targetPlayed; i++) {
    const leg = orderedLegs[i];
    if (!leg) break;
    const pair = nextMatchups[leg.pairKey];
    if (!pair) continue;

    const t1 = teamMap.get(pair.team1Id);
    const t2 = teamMap.get(pair.team2Id);
    if (!t1 || !t2) continue;

    const r1 = records.get(t1.id)!;
    const r2 = records.get(t2.id)!;
    const rng = mulberry32(hashSeed(`${cycleSeed}:${leg.pairKey}:${leg.leg}`));
    const p1 = getEffectiveTeamPower(t1, dynamicPowers);
    const p2 = getEffectiveTeamPower(t2, dynamicPowers);
    const v1 = getTeamVolatility(t1.id, trajectories);
    const v2 = getTeamVolatility(t2.id, trajectories);
    const sim =
      seriesMode === 'bo2'
        ? simulateAntiLigaTaniBo2(
            t1.id,
            t2.id,
            p1,
            p2,
            r1,
            r2,
            rng,
            undefeatedCandidate,
            v1,
            v2
          )
        : simulateAntiLigaTaniBo3(
            t1.id,
            t2.id,
            p1,
            p2,
            r1,
            r2,
            rng,
            undefeatedCandidate,
            v1,
            v2
          );

    const score: LegScore = { team1Games: sim.aGames, team2Games: sim.bGames };
    pair[leg.leg] = score;

    if (sim.aGames > sim.bGames) {
      r1.wins += 1;
      r1.streak += 1;
      r2.losses += 1;
      r2.streak = 0;
    } else if (sim.bGames > sim.aGames) {
      r2.wins += 1;
      r2.streak += 1;
      r1.losses += 1;
      r1.streak = 0;
    } else {
      r1.draws += 1;
      r2.draws += 1;
      r1.streak = 0;
      r2.streak = 0;
    }
  }

  const playoffScores: PlayoffScoresMap = { ...EMPTY_PLAYOFF_SCORES };

  // Playoffs only start after full Regular Season finishes
  if (idPlayedCount >= idTotalCount && targetPlayed >= totalRegionalLegs) {
    const standings = computeStandings(nextMatchups, undefined, teams, playoffFormat, seriesMode);
    const idOrder = getPlayoffFormatMeta(idPlayoffFormat, idTeamCount).matchOrder;
    const regOrder = getPlayoffFormatMeta(playoffFormat, teams.length).matchOrder;

    const idCfg = getMplPlayoffBestOfConfig(idSeason ?? season);
    const idDoneCount = idOrder.filter((id) =>
      isMatchDone(
        idPlayoffScores[id],
        id === 'grand_final'
          ? idCfg.grandFinalBestOf
          : id === 'lb_final'
            ? idCfg.lbFinalBestOf
            : idCfg.matchBestOf
      )
    ).length;
    const idGfDone = isMatchDone(idPlayoffScores.grand_final, idCfg.grandFinalBestOf);

    const targetPoMatches = idGfDone
      ? regOrder.length
      : idDoneCount === 0
        ? 0
        : Math.min(regOrder.length - 1, Math.max(1, Math.round((idDoneCount / idOrder.length) * regOrder.length)));

    for (let idx = 0; idx < targetPoMatches; idx++) {
      const matchId = regOrder[idx];
      if (!matchId) break;
      const b = resolvePlayoffsBracket(standings, playoffScores, playoffFormat, season);
      const match = b[matchId];
      if (match.topTeam && match.bottomTeam) {
        playoffScores[matchId] = simulateSeries(
          match.topTeam,
          match.bottomTeam,
          match.bestOf,
          mulberry32(hashSeed(`${cycleSeed}:po:${matchId}`)),
          dynamicPowers,
          trajectories
        );
      }
    }
  }

  return { matchups: nextMatchups, playoffScores };
}

/**
 * Completes any remaining unplayed Regular Season + Playoff matches in an MPL season
 * (preserving every match score the user already entered).
 */
export function autoCompleteMplSeason(params: {
  teams: Team[];
  matchups: Record<string, PairMatchup>;
  playoffScores: PlayoffScoresMap;
  cycleSeed: string;
  playoffFormat?: PlayoffFormat;
  seriesMode?: RegionalSeriesMode;
  season?: number;
  dynamicPowers?: Record<TeamId, number>;
  trajectories?: Record<TeamId, TeamTrendSnapshot>;
}): {
  matchups: Record<string, PairMatchup>;
  playoffScores: PlayoffScoresMap;
} {
  const {
    teams,
    matchups,
    playoffScores,
    cycleSeed,
    playoffFormat = 'playin',
    seriesMode = 'bo3',
    season,
    dynamicPowers,
    trajectories,
  } = params;
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const undefeatedCandidate = pickUndefeatedCandidate(teams, cycleSeed);
  const nextMatchups: Record<string, PairMatchup> = {};
  for (const [k, p] of Object.entries(matchups)) {
    nextMatchups[k] = { ...p };
  }

  const ordered = getOrderedScheduledLegs(nextMatchups);
  const records = new Map<TeamId, { wins: number; draws: number; losses: number; streak: number }>();
  for (const t of teams) records.set(t.id, { wins: 0, draws: 0, losses: 0, streak: 0 });

  for (const leg of ordered) {
    const pair = nextMatchups[leg.pairKey];
    if (!pair) continue;
    const t1 = teamMap.get(pair.team1Id);
    const t2 = teamMap.get(pair.team2Id);
    if (!t1 || !t2) continue;
    const r1 = records.get(t1.id)!;
    const r2 = records.get(t2.id)!;

    let score = pair[leg.leg];
    if (!score) {
      const rng = mulberry32(hashSeed(`${cycleSeed}:auto:${leg.pairKey}:${leg.leg}`));
      const p1 = getEffectiveTeamPower(t1, dynamicPowers);
      const p2 = getEffectiveTeamPower(t2, dynamicPowers);
      const v1 = getTeamVolatility(t1.id, trajectories);
      const v2 = getTeamVolatility(t2.id, trajectories);
      const sim =
        seriesMode === 'bo2'
          ? simulateAntiLigaTaniBo2(
              t1.id,
              t2.id,
              p1,
              p2,
              r1,
              r2,
              rng,
              undefeatedCandidate,
              v1,
              v2
            )
          : simulateAntiLigaTaniBo3(
              t1.id,
              t2.id,
              p1,
              p2,
              r1,
              r2,
              rng,
              undefeatedCandidate,
              v1,
              v2
            );
      score = { team1Games: sim.aGames, team2Games: sim.bGames };
      pair[leg.leg] = score;
    }

    if (score.team1Games > score.team2Games) {
      r1.wins += 1;
      r1.streak += 1;
      r2.losses += 1;
      r2.streak = 0;
    } else if (score.team2Games > score.team1Games) {
      r2.wins += 1;
      r2.streak += 1;
      r1.losses += 1;
      r1.streak = 0;
    } else {
      r1.draws += 1;
      r2.draws += 1;
      r1.streak = 0;
      r2.streak = 0;
    }
  }

  const standings = computeStandings(nextMatchups, undefined, teams, playoffFormat, seriesMode);
  const nextPo: PlayoffScoresMap = { ...playoffScores };
  const order = getPlayoffFormatMeta(playoffFormat, teams.length).matchOrder;

  for (const matchId of order) {
    const b = resolvePlayoffsBracket(standings, nextPo, playoffFormat, season);
    const match = b[matchId];
    if (!isMatchDone(nextPo[matchId], match.bestOf) && match.topTeam && match.bottomTeam) {
      nextPo[matchId] = simulateSeries(
        match.topTeam,
        match.bottomTeam,
        match.bestOf,
        mulberry32(hashSeed(`${cycleSeed}:auto:po:${matchId}`)),
        dynamicPowers,
        trajectories
      );
    }
  }

  return { matchups: nextMatchups, playoffScores: nextPo };
}

function simIntlScore(
  bestOf: 1 | 2 | 3 | 5 | 7,
  rng: () => number,
  topTeam?: IntlTeam | null,
  bottomTeam?: IntlTeam | null,
  dynamicPowers?: Record<TeamId, number>,
  trajectories?: Record<TeamId, TeamTrendSnapshot>
): IntlSeriesScore {
  const pTop = topTeam ? getEffectiveTeamPower(topTeam, dynamicPowers) : 78;
  const pBot = bottomTeam ? getEffectiveTeamPower(bottomTeam, dynamicPowers) : 78;
  const vTop = topTeam ? getTeamVolatility(topTeam.mplTeamId ?? topTeam.id, trajectories) : 0.09;
  const vBot = bottomTeam ? getTeamVolatility(bottomTeam.mplTeamId ?? bottomTeam.id, trajectories) : 0.09;
  const probTop = computeDynamicWinProb(pTop, pBot, vTop, vBot, rng);

  if (bestOf === 2) {
    const drawChance = clamp(0.14, 0.36, 0.36 - Math.abs(probTop - 0.5) * 0.5);
    const roll = rng();
    if (roll < drawChance) return { topScore: 1, bottomScore: 1 };
    const winRoll = (roll - drawChance) / (1 - drawChance);
    return winRoll < probTop ? { topScore: 2, bottomScore: 0 } : { topScore: 0, bottomScore: 2 };
  }
  const winsNeeded = bestOf === 1 ? 1 : bestOf === 3 ? 2 : bestOf === 5 ? 3 : 4;
  let wTop = 0;
  let wBot = 0;
  while (wTop < winsNeeded && wBot < winsNeeded) {
    if (rng() < probTop) wTop += 1;
    else wBot += 1;
  }
  return { topScore: wTop, bottomScore: wBot };
}

export function autoCompleteMscTournament(params: {
  groupATeams: IntlTeam[];
  groupBTeams: IntlTeam[];
  groupAScores: GslGroupScores;
  groupBScores: GslGroupScores;
  knockoutScores: MscKnockoutScores;
  seedKey: string;
  editionNumber?: number;
  dynamicPowers?: Record<TeamId, number>;
  trajectories?: Record<TeamId, TeamTrendSnapshot>;
}): {
  groupAScores: GslGroupScores;
  groupBScores: GslGroupScores;
  knockoutScores: MscKnockoutScores;
} {
  const nextA = { ...params.groupAScores };
  const nextB = { ...params.groupBScores };
  const gslOrder = ['qf1', 'qf2', 'qf3', 'qf4', 'ub1', 'ub2', 'lb1', 'lb2', 'dec1', 'dec2'] as const;

  for (const id of gslOrder) {
    const resA = resolveGslGroup('Group A', params.groupATeams, nextA).matches[id];
    if (!resA.winner && resA.topTeam && resA.bottomTeam) {
      nextA[id] = simIntlScore(
        3,
        mulberry32(hashSeed(`${params.seedKey}:A:${id}`)),
        resA.topTeam,
        resA.bottomTeam,
        params.dynamicPowers,
        params.trajectories
      );
    }
    const resB = resolveGslGroup('Group B', params.groupBTeams, nextB).matches[id];
    if (!resB.winner && resB.topTeam && resB.bottomTeam) {
      nextB[id] = simIntlScore(
        3,
        mulberry32(hashSeed(`${params.seedKey}:B:${id}`)),
        resB.topTeam,
        resB.bottomTeam,
        params.dynamicPowers,
        params.trajectories
      );
    }
  }

  const grpA = resolveGslGroup('Group A', params.groupATeams, nextA);
  const grpB = resolveGslGroup('Group B', params.groupBTeams, nextB);
  const nextKo = { ...params.knockoutScores };
  const koOrder = ['qf1', 'qf2', 'qf3', 'qf4', 'sf1', 'sf2', 'third_place', 'grand_final'] as const;

  for (const id of koOrder) {
    const match = resolveMscKnockout(grpA, grpB, nextKo, undefined, params.editionNumber)[id];
    if (!match.winner && match.topTeam && match.bottomTeam) {
      nextKo[id] = simIntlScore(
        match.bestOf,
        mulberry32(hashSeed(`${params.seedKey}:ko:${id}`)),
        match.topTeam,
        match.bottomTeam,
        params.dynamicPowers,
        params.trajectories
      );
    }
  }

  return { groupAScores: nextA, groupBScores: nextB, knockoutScores: nextKo };
}

export function autoCompleteMSeriesTournament(params: {
  teams: IntlTeam[];
  swissScores: Record<string, IntlSeriesScore>;
  knockoutScores: MSeriesKnockoutScores;
  seedKey: string;
  editionNumber?: number;
  dynamicPowers?: Record<TeamId, number>;
  trajectories?: Record<TeamId, TeamTrendSnapshot>;
}): {
  swissScores: Record<string, IntlSeriesScore>;
  knockoutScores: MSeriesKnockoutScores;
} {
  const nextSwiss = { ...params.swissScores };
  for (const round of [1, 2, 3, 4, 5] as const) {
    const resolved = resolveSwissStage(params.teams, nextSwiss);
    for (const node of resolved.rounds[round]) {
      if (!node.winner && node.topTeam && node.bottomTeam) {
        nextSwiss[node.id] = simIntlScore(
          node.bestOf,
          mulberry32(hashSeed(`${params.seedKey}:swiss:${node.id}`)),
          node.topTeam,
          node.bottomTeam,
          params.dynamicPowers,
          params.trajectories
        );
      }
    }
  }

  const finalSwiss = resolveSwissStage(params.teams, nextSwiss);
  const nextKo = { ...params.knockoutScores };
  const koOrder = [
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
  ] as const;

  for (const id of koOrder) {
    const match = resolveMSeriesKnockout(finalSwiss.top8Seeds, nextKo, undefined, params.editionNumber)[id];
    if (!match.winner && match.topTeam && match.bottomTeam) {
      nextKo[id] = simIntlScore(
        match.bestOf,
        mulberry32(hashSeed(`${params.seedKey}:mko:${id}`)),
        match.topTeam,
        match.bottomTeam,
        params.dynamicPowers,
        params.trajectories
      );
    }
  }

  return { swissScores: nextSwiss, knockoutScores: nextKo };
}

export function autoCompleteIntlTournament(params: {
  format: IntlFormatType;
  teams?: IntlTeam[];
  teams16?: IntlTeam[];
  drawnGroups?: IntlTeam[][];
  groupATeams: IntlTeam[];
  groupBTeams: IntlTeam[];
  groupAScores: GslGroupScores;
  groupBScores: GslGroupScores;
  rrScores: Record<string, IntlSeriesScore>;
  swissScores: Record<string, IntlSeriesScore>;
  singleKoScores: Record<string, IntlSeriesScore>;
  doubleKoScores: Record<string, IntlSeriesScore>;
  seedKey: string;
  editionKey?: string;
  editionNumber?: number;
  enableKoDraw?: boolean;
  dynamicPowers?: Record<TeamId, number>;
  trajectories?: Record<TeamId, TeamTrendSnapshot>;
}): {
  groupAScores: GslGroupScores;
  groupBScores: GslGroupScores;
  rrScores: Record<string, IntlSeriesScore>;
  swissScores: Record<string, IntlSeriesScore>;
  singleKoScores: Record<string, IntlSeriesScore>;
  doubleKoScores: Record<string, IntlSeriesScore>;
} {
  const meta = getIntlFormatMeta(params.format);
  const poolTeams = params.teams ?? params.teams16 ?? [];
  const enableKoDraw = params.enableKoDraw ?? Boolean(params.editionKey);
  const effectiveEditionKey = params.editionKey ?? params.seedKey;

  const nextA = { ...params.groupAScores };
  const nextB = { ...params.groupBScores };
  const nextRr = { ...params.rrScores };
  const nextSwiss = { ...params.swissScores };
  const nextSingleKo = { ...params.singleKoScores };
  const nextDoubleKo = { ...params.doubleKoScores };

  if (meta.groupType === 'gsl') {
    const gslOrder = ['qf1', 'qf2', 'qf3', 'qf4', 'ub1', 'ub2', 'lb1', 'lb2', 'dec1', 'dec2'] as const;
    for (const id of gslOrder) {
      const resA = resolveGslGroup('Group A', params.groupATeams, nextA).matches[id];
      if (!resA.winner && resA.topTeam && resA.bottomTeam) {
        nextA[id] = simIntlScore(
          3,
          mulberry32(hashSeed(`${params.seedKey}:A:${id}`)),
          resA.topTeam,
          resA.bottomTeam,
          params.dynamicPowers,
          params.trajectories
        );
      }
      const resB = resolveGslGroup('Group B', params.groupBTeams, nextB).matches[id];
      if (!resB.winner && resB.topTeam && resB.bottomTeam) {
        nextB[id] = simIntlScore(
          3,
          mulberry32(hashSeed(`${params.seedKey}:B:${id}`)),
          resB.topTeam,
          resB.bottomTeam,
          params.dynamicPowers,
          params.trajectories
        );
      }
    }
  } else if (meta.groupType === 'rr') {
    const rrBestOf = meta.matchBestOf ?? 3;
    const preview = resolveUnifiedIntlTournament({
      format: params.format,
      editionKey: effectiveEditionKey,
      editionNumber: params.editionNumber,
      drawnGroups: params.drawnGroups,
      teams: poolTeams,
      groupATeams: params.groupATeams,
      groupBTeams: params.groupBTeams,
      groupAScores: nextA,
      groupBScores: nextB,
      rrScores: nextRr,
      swissScores: nextSwiss,
      singleKoScores: nextSingleKo,
      doubleKoScores: nextDoubleKo,
      enableKoDraw,
    });
    for (const g of preview.rr.activeKeys) {
      for (const m of preview.rr.groups[g].matches) {
        if (!m.isCompleted && m.topTeam && m.bottomTeam) {
          nextRr[m.id] = simIntlScore(
            rrBestOf,
            mulberry32(hashSeed(`${params.seedKey}:rr:${m.id}`)),
            m.topTeam,
            m.bottomTeam,
            params.dynamicPowers,
            params.trajectories
          );
        }
      }
    }
  } else {
    const swissRounds: (1 | 2 | 3 | 4 | 5)[] =
      meta.swissRounds === 4 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5];
    for (const round of swissRounds) {
      const resolved = resolveSwissStage(poolTeams, nextSwiss, {
        roundsCount: meta.swissRounds ?? 5,
        qualifierCount: meta.qualifierCount === 12 ? 12 : 8,
        drawSeed: enableKoDraw ? effectiveEditionKey : undefined,
      });
      for (const node of resolved.rounds[round]) {
        if (!node.winner && node.topTeam && node.bottomTeam) {
          nextSwiss[node.id] = simIntlScore(
            node.bestOf,
            mulberry32(hashSeed(`${params.seedKey}:swiss:${node.id}`)),
            node.topTeam,
            node.bottomTeam,
            params.dynamicPowers,
            params.trajectories
          );
        }
      }
    }
  }

  const koOrder = getKnockoutMatchOrder(meta.koBracketType);
  for (const id of koOrder) {
    const unified = resolveUnifiedIntlTournament({
      format: params.format,
      editionKey: effectiveEditionKey,
      editionNumber: params.editionNumber,
      drawnGroups: params.drawnGroups,
      teams: poolTeams,
      groupATeams: params.groupATeams,
      groupBTeams: params.groupBTeams,
      groupAScores: nextA,
      groupBScores: nextB,
      rrScores: nextRr,
      swissScores: nextSwiss,
      singleKoScores: nextSingleKo,
      doubleKoScores: nextDoubleKo,
      enableKoDraw,
    });
    const match = unified.activeKoMatches[id];
    if (match && !match.winner && match.topTeam && match.bottomTeam) {
      if (meta.koType === 'single') {
        nextSingleKo[id] = simIntlScore(
          match.bestOf,
          mulberry32(hashSeed(`${params.seedKey}:sko:${id}`)),
          match.topTeam,
          match.bottomTeam,
          params.dynamicPowers,
          params.trajectories
        );
      } else {
        nextDoubleKo[id] = simIntlScore(
          match.bestOf,
          mulberry32(hashSeed(`${params.seedKey}:dko:${id}`)),
          match.topTeam,
          match.bottomTeam,
          params.dynamicPowers,
          params.trajectories
        );
      }
    }
  }

  return {
    groupAScores: nextA,
    groupBScores: nextB,
    rrScores: nextRr,
    swissScores: nextSwiss,
    singleKoScores: nextSingleKo,
    doubleKoScores: nextDoubleKo,
  };
}

function toHistMatch(
  id: HistoricalBracketMatch['id'],
  roundLabel: string,
  match: ResolvedPlayoffMatch
): HistoricalBracketMatch {
  const topWon = match.winner !== null && match.winner.id === match.topTeam?.id;
  return {
    id,
    roundLabel,
    topTeam: match.topTeam?.name ?? 'TBD',
    bottomTeam: match.bottomTeam?.name ?? 'TBD',
    topScore: String(match.topScore ?? 0),
    bottomScore: String(match.bottomScore ?? 0),
    winner: topWon ? 'top' : 'bottom',
  };
}

export function buildArchivedMplSeason(params: {
  season: number;
  region?: 'ID' | 'PH' | 'MY';
  year: number;
  splitLabel: string;
  teams: Team[];
  matchups: Record<string, PairMatchup>;
  playoffScores: PlayoffScoresMap;
  playoffFormat?: PlayoffFormat;
  seriesMode?: RegionalSeriesMode;
  phSummary?: string;
  mySummary?: string;
}): HistoricalSeason {
  const playoffFormat = params.playoffFormat ?? 'playin';
  const seriesMode = params.seriesMode ?? 'bo3';
  const formatMeta = getPlayoffFormatMeta(playoffFormat, params.teams.length);
  const standings = computeStandings(params.matchups, undefined, params.teams, playoffFormat, seriesMode);
  const bracket = resolvePlayoffsBracket(standings, params.playoffScores, playoffFormat, params.season);
  const gf = bracket.grand_final;
  const third = getBracketThirdPlace(bracket, playoffFormat);
  const showDraws = seriesMode === 'bo2' || standings.some((r) => r.matchDraws > 0);
  const regCode = params.region ?? 'ID';
  const badges = computeMplEditionBadges({
    standings,
    bracket,
    tournamentName: `MPL ${regCode}`,
    seasonLabel: `S${params.season}`,
  });

  const playoffSeries: HistoricalPlayoffSeries[] = formatMeta.matchOrder.map((mId) => {
    const m = bracket[mId];
    const winnerNum: 1 | 2 = m.winner?.id === m.topTeam?.id ? 1 : 2;
    return {
      stage: `${m.roundLabel} (Bo${m.bestOf})`,
      team1: m.topTeam?.name ?? 'TBD',
      score1: String(m.topScore ?? 0),
      team2: m.bottomTeam?.name ?? 'TBD',
      score2: String(m.bottomScore ?? 0),
      winner: winnerNum,
    };
  });

  const supportsLegacyBracketView = playoffFormat === 'playin' || playoffFormat === 'top6';

  return {
    season: params.season,
    region: regCode,
    year: `Musim ${params.year}`,
    dates: `${params.splitLabel} · Musim ${params.year}`,
    format: `${formatMeta.label}${showDraws ? ' · Reg Season Bo2 (Seri)' : ''}${
      params.phSummary ? ` · ${params.phSummary}` : ''
    }${params.mySummary ? ` · ${params.mySummary}` : ''}`,
    champion: gf.winner?.name ?? standings[0]?.team.name ?? 'TBD',
    runnerUp: gf.loser?.name ?? standings[1]?.team.name ?? 'TBD',
    thirdPlace: third?.name ?? standings[2]?.team.name ?? 'TBD',
    grandFinalScore:
      gf.winner && gf.winner.id === gf.bottomTeam?.id
        ? `${gf.bottomScore ?? 0} - ${gf.topScore ?? 0}`
        : `${gf.topScore ?? 0} - ${gf.bottomScore ?? 0}`,
    playoffCutoff: formatMeta.cutoff,
    regularSeason: standings.map((r) => ({
      rank: r.rank,
      teamName: r.team.name,
      matchRecord: showDraws
        ? `${r.matchWins} - ${r.matchDraws} - ${r.matchLosses}`
        : `${r.matchWins} - ${r.matchLosses}`,
      gameRecord: `${r.gameWins} - ${r.gameLosses}`,
      points: String(r.points),
      gd: r.gameDiff > 0 ? `+${r.gameDiff}` : String(r.gameDiff),
      qualified: r.qualifiedPlayoffs || r.inPlayIn,
    })),
    bracket: supportsLegacyBracketView
      ? {
          r1_m1: toHistMatch('r1_m1', 'Round 1', bracket.r1_m1),
          r1_m2: toHistMatch('r1_m2', 'Round 1', bracket.r1_m2),
          r2_m1: toHistMatch('r2_m1', 'Round 2', bracket.r2_m1),
          r2_m2: toHistMatch('r2_m2', 'Round 2', bracket.r2_m2),
          ub_final: toHistMatch('ub_final', 'Upper Bracket Final', bracket.ub_final),
          lb_semi: toHistMatch('lb_semi', 'Lower Bracket Semifinals', bracket.lb_semi),
          lb_final: toHistMatch('lb_final', 'Lower Bracket Final', bracket.lb_final),
          grand_final: toHistMatch('grand_final', 'Grand Final', bracket.grand_final),
        }
      : undefined,
    playoffSeries,
    badges,
  };
}

function extractKoMatches(
  format: IntlFormatType,
  teams: IntlTeam[],
  groupATeams: IntlTeam[],
  groupBTeams: IntlTeam[],
  groupAScores: GslGroupScores,
  groupBScores: GslGroupScores,
  rrScores: Record<string, IntlSeriesScore>,
  swissScores: Record<string, IntlSeriesScore>,
  singleKoScores: Record<string, IntlSeriesScore>,
  doubleKoScores: Record<string, IntlSeriesScore>,
  drawnGroups?: IntlTeam[][],
  editionKey?: string,
  enableKoDraw?: boolean,
  editionNumber?: number,
  tournamentName = 'International',
  seasonLabel = 'S0'
) {
  const unified = resolveUnifiedIntlTournament({
    format,
    editionKey: editionKey ?? `archive-${format}`,
    editionNumber,
    drawnGroups,
    teams,
    groupATeams,
    groupBTeams,
    groupAScores,
    groupBScores,
    rrScores,
    swissScores,
    singleKoScores,
    doubleKoScores,
    enableKoDraw: enableKoDraw ?? Boolean(editionKey),
  });
  const { meta, groupA: grpA, groupB: grpB, rr, swiss } = unified;
  const badges = computeIntlTournamentBadges({
    groupType: meta.groupType,
    groupA: grpA,
    groupB: grpB,
    rr,
    swiss,
    activeKoMatches: unified.activeKoMatches,
    tournamentName,
    seasonLabel,
    format,
  });

  let groupSummary: MscHistoryEdition['groupSummary'] = [];
  let stageStandings: MSeriesHistoryEdition['stageStandings'] = [];

  if (meta.groupType === 'gsl') {
    groupSummary = [
      {
        group: 'Group A Qualifiers',
        teams: grpA.standings.slice(0, 4).map((s, idx) => ({
          rank: idx + 1,
          team: s.team.name,
          record: `${s.matchWins}-${s.matchLosses}`,
          qualified: s.status === 'qualified',
        })),
      },
      {
        group: 'Group B Qualifiers',
        teams: grpB.standings.slice(0, 4).map((s, idx) => ({
          rank: idx + 1,
          team: s.team.name,
          record: `${s.matchWins}-${s.matchLosses}`,
          qualified: s.status === 'qualified',
        })),
      },
    ];
    stageStandings = [...grpA.standings, ...grpB.standings].map((s, idx) => ({
      rank: String(idx + 1),
      team: s.team.name,
      record: `${s.matchWins} - ${s.matchLosses}`,
      status: s.status === 'qualified' ? 'Knockout' : 'Eliminated',
    }));
  } else if (meta.groupType === 'rr') {
    const rrBestOf = meta.matchBestOf ?? 3;
    const gKeys: RoundRobinGroupKey[] = rr.activeKeys;
    groupSummary = gKeys.map((g) => ({
      group: `Group ${g}`,
      teams: rr.groups[g].standings.map((s, idx) => ({
        rank: idx + 1,
        team: s.team.name,
        record:
          rrBestOf === 2 || s.matchDraws > 0
            ? `${s.matchWins}-${s.matchDraws}-${s.matchLosses} (${s.points}p)`
            : `${s.matchWins}-${s.matchLosses}`,
        qualified: s.status === 'qualified',
      })),
    }));
    stageStandings = gKeys.flatMap((g) =>
      rr.groups[g].standings.map((s, idx) => ({
        rank: `${g}${idx + 1}`,
        team: s.team.name,
        record:
          rrBestOf === 2 || s.matchDraws > 0
            ? `${s.matchWins}-${s.matchDraws}-${s.matchLosses} (${s.points}p)`
            : `${s.matchWins} - ${s.matchLosses}`,
        status: s.status === 'qualified' ? 'Knockout' : 'Eliminated',
      }))
    );
  } else {
    groupSummary = [
      {
        group: `Swiss Top ${meta.qualifierCount} Qualifiers`,
        teams: swiss.standings.slice(0, meta.qualifierCount).map((s, idx) => ({
          rank: idx + 1,
          team: s.team.name,
          record: `${s.wins}-${s.losses}`,
          qualified: true,
        })),
      },
    ];
    stageStandings = swiss.standings.map((s, idx) => ({
      rank: String(idx + 1),
      team: s.team.name,
      record: `${s.wins} - ${s.losses}`,
      status: s.status === 'qualified' ? 'Knockout' : 'Eliminated',
    }));
  }

  const koOrder = getKnockoutMatchOrder(meta.koBracketType);
  const koList: IntlResolvedMatch[] = koOrder
    .map((id) => unified.activeKoMatches[id])
    .filter((m): m is IntlResolvedMatch => Boolean(m));
  const gf = unified.grandFinal;
  const thirdPlace =
    unified.activeKoMatches.third_place?.winner?.name ??
    unified.activeKoMatches.lb_final?.loser?.name ??
    [unified.activeKoMatches.sf1?.loser?.name, unified.activeKoMatches.sf2?.loser?.name]
      .filter(Boolean)
      .join(' / ') ??
    '—';

  const playoffSeries = koList.map((m) => ({
    stage: `${m.stageLabel} (Bo${m.bestOf})`,
    team1: m.topTeam?.name ?? 'TBD',
    team2: m.bottomTeam?.name ?? 'TBD',
    score1: m.topScore ?? 0,
    score2: m.bottomScore ?? 0,
    winner: (m.winner?.id === m.topTeam?.id ? 1 : 2) as 1 | 2,
  }));

  return {
    meta,
    gf,
    thirdPlace: thirdPlace || '—',
    groupSummary,
    stageStandings,
    playoffSeries,
    badges,
  };
}

export function buildArchivedMscEdition(params: {
  year: number;
  format?: IntlFormatType;
  teams?: IntlTeam[];
  teams16?: IntlTeam[];
  drawnGroups?: IntlTeam[][];
  editionKey?: string;
  enableKoDraw?: boolean;
  groupATeams: IntlTeam[];
  groupBTeams: IntlTeam[];
  groupAScores: GslGroupScores;
  groupBScores: GslGroupScores;
  rrScores?: Record<string, IntlSeriesScore>;
  swissScores?: Record<string, IntlSeriesScore>;
  knockoutScores: Record<string, IntlSeriesScore>;
  doubleKnockoutScores?: Record<string, IntlSeriesScore>;
}): MscHistoryEdition {
  const format = params.format ?? 'gsl_single_elim';
  const teams = params.teams ?? params.teams16 ?? [...params.groupATeams, ...params.groupBTeams];
  const { meta, gf, thirdPlace, groupSummary, playoffSeries, badges } = extractKoMatches(
    format,
    teams,
    params.groupATeams,
    params.groupBTeams,
    params.groupAScores,
    params.groupBScores,
    params.rrScores ?? {},
    params.swissScores ?? {},
    params.knockoutScores,
    params.doubleKnockoutScores ?? {},
    params.drawnGroups,
    params.editionKey,
    params.enableKoDraw,
    params.year,
    `MSC S${params.year}`,
    `MSC S${params.year}`
  );

  return {
    year: params.year,
    title: `MSC Season ${params.year}`,
    host: 'Esports World Cup',
    dates: `Musim ${params.year} · Mid-Season`,
    format: meta.label,
    formatCode: format,
    champion: gf.winner?.name ?? 'TBD',
    runnerUp: gf.loser?.name ?? 'TBD',
    thirdPlace,
    grandFinalScore:
      gf.winner && gf.winner.id === gf.bottomTeam?.id
        ? `${gf.bottomScore ?? 0} - ${gf.topScore ?? 0}`
        : `${gf.topScore ?? 0} - ${gf.bottomScore ?? 0}`,
    groupSummary,
    playoffSeries,
    badges,
  };
}

export function buildArchivedMSeriesEdition(params: {
  edition: number;
  year: number;
  format?: IntlFormatType;
  teams: IntlTeam[];
  drawnGroups?: IntlTeam[][];
  editionKey?: string;
  enableKoDraw?: boolean;
  groupATeams?: IntlTeam[];
  groupBTeams?: IntlTeam[];
  groupAScores?: GslGroupScores;
  groupBScores?: GslGroupScores;
  rrScores?: Record<string, IntlSeriesScore>;
  swissScores: Record<string, IntlSeriesScore>;
  knockoutScores: Record<string, IntlSeriesScore>;
  singleKnockoutScores?: Record<string, IntlSeriesScore>;
}): MSeriesHistoryEdition {
  const format = params.format ?? 'swiss_double_elim';
  const groupATeams = params.groupATeams ?? params.teams.filter((_, i) => i % 2 === 0);
  const groupBTeams = params.groupBTeams ?? params.teams.filter((_, i) => i % 2 === 1);
  const { meta, gf, thirdPlace, stageStandings, playoffSeries, badges } = extractKoMatches(
    format,
    params.teams,
    groupATeams,
    groupBTeams,
    params.groupAScores ?? ({} as GslGroupScores),
    params.groupBScores ?? ({} as GslGroupScores),
    params.rrScores ?? {},
    params.swissScores,
    params.singleKnockoutScores ?? {},
    params.knockoutScores,
    params.drawnGroups,
    params.editionKey,
    params.enableKoDraw,
    params.edition,
    `M${params.edition} World`,
    `M${params.edition}`
  );

  return {
    edition: params.edition,
    code: `M${params.edition}`,
    year: `Musim ${params.year}`,
    host: 'World Championship',
    dates: `Akhir Musim ${params.year}`,
    format: meta.label,
    formatCode: format,
    champion: gf.winner?.name ?? 'TBD',
    runnerUp: gf.loser?.name ?? 'TBD',
    thirdPlace,
    grandFinalScore:
      gf.winner && gf.winner.id === gf.bottomTeam?.id
        ? `${gf.bottomScore ?? 0} - ${gf.topScore ?? 0}`
        : `${gf.topScore ?? 0} - ${gf.bottomScore ?? 0}`,
    fmvp: 'Sim Finals',
    stageStandings,
    playoffSeries,
    badges,
  };
}
