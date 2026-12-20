import { TEAMS } from '../data/initialData';
import {
  EXPANSION_CANDIDATES,
  MPL_MY_TEAMS,
  MPL_PH_TEAMS,
} from '../data/regionalData';
import type { IntlSeriesScore } from '../types/international';
import type { Team, TeamId } from '../types/mpl';
import type { ArchivedRegionalTournament, ArchivedTournamentMatch } from './milpRanking';
import { hashSeed, mulberry32 } from './regionalSync';
import {
  computeDynamicWinProb,
  getEffectiveTeamPower,
  getTeamVolatility,
  type TeamTrendSnapshot,
} from './teamTrends';

export type ClubCupRegion = 'ID' | 'PH' | 'MY';

export type ClubCupFormat =
  | 'se5_playin'
  | 'hybrid6_bye'
  | 'se7_bye'
  | 'se8_full'
  | 'se9_playin';

export interface ClubCupFormatMeta {
  format: ClubCupFormat;
  label: string;
  shortLabel: string;
  teamCount: number;
  description: string;
}

export const CLUB_CUP_FORMAT_BY_SIZE: Record<number, ClubCupFormatMeta> = {
  5: {
    format: 'se5_playin',
    label: '5-Tim Play-In + Semifinal',
    shortLabel: '5-Tim SE',
    teamCount: 5,
    description: 'Play-In (#4 vs #5) → Semifinal (#1 vs PI, #2 vs #3) → Perebutan 3 & Grand Final',
  },
  6: {
    format: 'hybrid6_bye',
    label: '6-Tim Single Elim (2 Bye SF)',
    shortLabel: '6-Tim Bye',
    teamCount: 6,
    description: '#1 & #2 bye Semifinal · #3 vs #6 & #4 vs #5 di Perempat Final → SF → 3rd & GF',
  },
  7: {
    format: 'se7_bye',
    label: '7-Tim Single Elim (#1 Bye SF)',
    shortLabel: '7-Tim Bye',
    teamCount: 7,
    description: '#1 bye Semifinal · 3 laga QF (#4v#5, #2v#7, #3v#6) → SF → 3rd & GF',
  },
  8: {
    format: 'se8_full',
    label: '8-Tim Single Elim Penuh',
    shortLabel: '8-Tim SE',
    teamCount: 8,
    description: '4 Perempat Final (#1v#8, #4v#5, #2v#7, #3v#6) → Semifinal → 3rd & GF',
  },
  9: {
    format: 'se9_playin',
    label: '9-Tim Play-In + QF Penuh',
    shortLabel: '9-Tim PI+SE',
    teamCount: 9,
    description: 'Play-In (#8 vs #9) → 8-Tim QF → Semifinal → 3rd & Grand Final',
  },
};

export interface ClubCupMatchNode {
  id: string;
  roundLabel: string;
  bestOf: 3 | 5;
  topTeam: Team | null;
  bottomTeam: Team | null;
  topPlaceholder: string;
  bottomPlaceholder: string;
  topScore: number | null;
  bottomScore: number | null;
  winner: Team | null;
  loser: Team | null;
}

export interface ClubCupState {
  region: ClubCupRegion;
  editionNumber: number;
  title: string;
  tier: 'A' | 'B';
  format: ClubCupFormat;
  teams: Team[];
  scores: Record<string, IntlSeriesScore>;
  archived: boolean;
}

export type ClubCupStateMap = Record<ClubCupRegion, ClubCupState>;

export interface ResolvedClubCup {
  state: ClubCupState;
  meta: ClubCupFormatMeta;
  matchOrder: string[];
  matches: Record<string, ClubCupMatchNode>;
  champion: Team | null;
  runnerUp: Team | null;
  thirdPlace: Team | null;
  isComplete: boolean;
  doneCount: number;
  totalCount: number;
}

const CUP_TITLES: Record<ClubCupRegion, string[]> = {
  ID: [
    'Piala Presiden MLBB',
    'Indonesia National Cup',
    'Indonesia Masters Cup',
    'Garuda Invitational',
  ],
  PH: [
    'Philippine National Cup',
    'Manila Masters Cup',
    'Luzon Clash Invitational',
  ],
  MY: [
    'Malaysia National Cup',
    'Kuala Lumpur Masters',
    'Semenanjung Esports Cup',
  ],
};

function getRegionPool(region: ClubCupRegion, activeTeams?: Team[]): Team[] {
  const base =
    region === 'ID'
      ? activeTeams && activeTeams.length > 0
        ? activeTeams
        : TEAMS
      : region === 'PH'
        ? activeTeams && activeTeams.length > 0
          ? activeTeams
          : MPL_PH_TEAMS
        : activeTeams && activeTeams.length > 0
          ? activeTeams
          : MPL_MY_TEAMS;
  const exp = EXPANSION_CANDIDATES[region];
  const seen = new Set<string>();
  const combined: Team[] = [];
  for (const t of [...base, ...exp]) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      combined.push(t);
    }
  }
  return combined;
}

function shuffleSeeded<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Generates a fresh 5–9 team Club Cup with varied participants & bracket structure.
 */
export function createClubCupState(params: {
  region: ClubCupRegion;
  editionNumber: number;
  campaignSeed: string;
  activeTeams?: Team[];
  forceTeamCount?: 5 | 6 | 7 | 8 | 9;
  salt?: string;
}): ClubCupState {
  const { region, editionNumber, campaignSeed, activeTeams, forceTeamCount, salt = '' } = params;
  const rng = mulberry32(hashSeed(`${campaignSeed}:clubcup:${region}:E${editionNumber}:${salt}`));
  const pool = getRegionPool(region, activeTeams);
  const maxSize = Math.min(9, pool.length);
  const minSize = Math.min(5, maxSize);
  const rolledCount = forceTeamCount
    ? Math.max(minSize, Math.min(maxSize, forceTeamCount))
    : minSize + Math.floor(rng() * (maxSize - minSize + 1));
  const pickedTeams = shuffleSeeded(pool, rng).slice(0, rolledCount);
  const meta = CLUB_CUP_FORMAT_BY_SIZE[rolledCount] ?? CLUB_CUP_FORMAT_BY_SIZE[8];
  const titlePool = CUP_TITLES[region];
  const baseTitle = titlePool[Math.floor(rng() * titlePool.length)];
  const tier: 'A' | 'B' = rolledCount >= 7 || rng() < 0.55 ? 'A' : 'B';

  return {
    region,
    editionNumber,
    title: `${baseTitle} S${editionNumber}`,
    tier,
    format: meta.format,
    teams: pickedTeams,
    scores: {},
    archived: false,
  };
}

export function createInitialClubCupMap(params: {
  campaignSeed: string;
  editionNumber: number;
  idTeams?: Team[];
  phTeams?: Team[];
  myTeams?: Team[];
}): ClubCupStateMap {
  return {
    ID: createClubCupState({
      region: 'ID',
      editionNumber: params.editionNumber,
      campaignSeed: params.campaignSeed,
      activeTeams: params.idTeams,
    }),
    PH: createClubCupState({
      region: 'PH',
      editionNumber: params.editionNumber,
      campaignSeed: params.campaignSeed,
      activeTeams: params.phTeams,
    }),
    MY: createClubCupState({
      region: 'MY',
      editionNumber: params.editionNumber,
      campaignSeed: params.campaignSeed,
      activeTeams: params.myTeams,
    }),
  };
}

function resolveNode(
  id: string,
  roundLabel: string,
  bestOf: 3 | 5,
  topTeam: Team | null,
  bottomTeam: Team | null,
  topPlaceholder: string,
  bottomPlaceholder: string,
  score: IntlSeriesScore | undefined
): ClubCupMatchNode {
  const winsNeeded = bestOf === 5 ? 3 : 2;
  const topScore = score?.topScore ?? null;
  const bottomScore = score?.bottomScore ?? null;
  let winner: Team | null = null;
  let loser: Team | null = null;
  if (
    topTeam &&
    bottomTeam &&
    topScore !== null &&
    bottomScore !== null &&
    topScore !== bottomScore &&
    (topScore >= winsNeeded || bottomScore >= winsNeeded)
  ) {
    winner = topScore > bottomScore ? topTeam : bottomTeam;
    loser = topScore > bottomScore ? bottomTeam : topTeam;
  }
  return {
    id,
    roundLabel,
    bestOf,
    topTeam,
    bottomTeam,
    topPlaceholder,
    bottomPlaceholder,
    topScore,
    bottomScore,
    winner,
    loser,
  };
}

export function resolveClubCup(state: ClubCupState): ResolvedClubCup {
  const t = state.teams;
  const s = state.scores;
  const matches: Record<string, ClubCupMatchNode> = {};
  let matchOrder: string[] = [];

  if (state.format === 'se5_playin' || t.length === 5) {
    matchOrder = ['pi_1', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.pi_1 = resolveNode('pi_1', 'Play-In', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.pi_1);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, t[0] ?? null, matches.pi_1.winner, 'Seed #1', 'Pemenang Play-In', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, t[1] ?? null, t[2] ?? null, 'Seed #2', 'Seed #3', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', 5, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  } else if (state.format === 'hybrid6_bye' || t.length === 6) {
    matchOrder = ['qf1', 'qf2', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.qf1 = resolveNode('qf1', 'Perempat Final 1', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.qf1);
    matches.qf2 = resolveNode('qf2', 'Perempat Final 2', 3, t[2] ?? null, t[5] ?? null, 'Seed #3', 'Seed #6', s.qf2);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, t[0] ?? null, matches.qf1.winner, 'Seed #1 (Bye)', 'Pemenang QF1', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, t[1] ?? null, matches.qf2.winner, 'Seed #2 (Bye)', 'Pemenang QF2', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', 5, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  } else if (state.format === 'se7_bye' || t.length === 7) {
    matchOrder = ['qf1', 'qf2', 'qf3', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.qf1 = resolveNode('qf1', 'Perempat Final 1', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.qf1);
    matches.qf2 = resolveNode('qf2', 'Perempat Final 2', 3, t[1] ?? null, t[6] ?? null, 'Seed #2', 'Seed #7', s.qf2);
    matches.qf3 = resolveNode('qf3', 'Perempat Final 3', 3, t[2] ?? null, t[5] ?? null, 'Seed #3', 'Seed #6', s.qf3);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, t[0] ?? null, matches.qf1.winner, 'Seed #1 (Bye)', 'Pemenang QF1', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, matches.qf2.winner, matches.qf3.winner, 'Pemenang QF2', 'Pemenang QF3', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', 5, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  } else if (state.format === 'se9_playin' || t.length >= 9) {
    matchOrder = ['pi_1', 'qf1', 'qf2', 'qf3', 'qf4', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.pi_1 = resolveNode('pi_1', 'Play-In', 3, t[7] ?? null, t[8] ?? null, 'Seed #8', 'Seed #9', s.pi_1);
    matches.qf1 = resolveNode('qf1', 'Perempat Final 1', 3, t[0] ?? null, matches.pi_1.winner, 'Seed #1', 'Pemenang Play-In', s.qf1);
    matches.qf2 = resolveNode('qf2', 'Perempat Final 2', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.qf2);
    matches.qf3 = resolveNode('qf3', 'Perempat Final 3', 3, t[1] ?? null, t[6] ?? null, 'Seed #2', 'Seed #7', s.qf3);
    matches.qf4 = resolveNode('qf4', 'Perempat Final 4', 3, t[2] ?? null, t[5] ?? null, 'Seed #3', 'Seed #6', s.qf4);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, matches.qf1.winner, matches.qf2.winner, 'Pemenang QF1', 'Pemenang QF2', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, matches.qf3.winner, matches.qf4.winner, 'Pemenang QF3', 'Pemenang QF4', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', 5, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  } else {
    // se8_full
    matchOrder = ['qf1', 'qf2', 'qf3', 'qf4', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.qf1 = resolveNode('qf1', 'Perempat Final 1', 3, t[0] ?? null, t[7] ?? null, 'Seed #1', 'Seed #8', s.qf1);
    matches.qf2 = resolveNode('qf2', 'Perempat Final 2', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.qf2);
    matches.qf3 = resolveNode('qf3', 'Perempat Final 3', 3, t[1] ?? null, t[6] ?? null, 'Seed #2', 'Seed #7', s.qf3);
    matches.qf4 = resolveNode('qf4', 'Perempat Final 4', 3, t[2] ?? null, t[5] ?? null, 'Seed #3', 'Seed #6', s.qf4);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, matches.qf1.winner, matches.qf2.winner, 'Pemenang QF1', 'Pemenang QF2', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, matches.qf3.winner, matches.qf4.winner, 'Pemenang QF3', 'Pemenang QF4', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', 5, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  }

  const doneCount = matchOrder.filter((id) => matches[id]?.winner !== null).length;
  const meta =
    CLUB_CUP_FORMAT_BY_SIZE[t.length] ??
    CLUB_CUP_FORMAT_BY_SIZE[8];
  const gf = matches.grand_final;
  const tp = matches.third_place;

  return {
    state,
    meta,
    matchOrder,
    matches,
    champion: gf?.winner ?? null,
    runnerUp: gf?.loser ?? null,
    thirdPlace: tp?.winner ?? null,
    isComplete: doneCount === matchOrder.length && Boolean(gf?.winner),
    doneCount,
    totalCount: matchOrder.length,
  };
}

function simCupSeries(
  topTeam: Team,
  bottomTeam: Team,
  bestOf: 3 | 5,
  rng: () => number,
  dynamicPowers?: Record<TeamId, number>,
  trajectories?: Record<TeamId, TeamTrendSnapshot>
): IntlSeriesScore {
  const winsNeeded = bestOf === 5 ? 3 : 2;
  const pA = getEffectiveTeamPower(topTeam, dynamicPowers);
  const pB = getEffectiveTeamPower(bottomTeam, dynamicPowers);
  const vA = getTeamVolatility(topTeam.id, trajectories);
  const vB = getTeamVolatility(bottomTeam.id, trajectories);
  const probA = computeDynamicWinProb(pA, pB, vA, vB, rng);
  let wA = 0;
  let wB = 0;
  while (wA < winsNeeded && wB < winsNeeded) {
    if (rng() < probA) wA += 1;
    else wB += 1;
  }
  return { topScore: wA, bottomScore: wB };
}

export function autoSimulateClubCup(params: {
  state: ClubCupState;
  dynamicPowers?: Record<TeamId, number>;
  trajectories?: Record<TeamId, TeamTrendSnapshot>;
  salt?: string;
}): ClubCupState {
  const { state, dynamicPowers, trajectories, salt = String(Date.now()) } = params;
  const rng = mulberry32(hashSeed(`clubcup-sim:${state.region}:E${state.editionNumber}:${salt}`));
  let cur: ClubCupState = { ...state, scores: { ...state.scores } };

  for (let pass = 0; pass < 6; pass++) {
    const res = resolveClubCup(cur);
    let changed = false;
    for (const id of res.matchOrder) {
      const m = res.matches[id];
      if (m && m.topTeam && m.bottomTeam && !m.winner) {
        cur.scores[id] = simCupSeries(m.topTeam, m.bottomTeam, m.bestOf, rng, dynamicPowers, trajectories);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return cur;
}

export function buildArchivedClubCup(
  state: ClubCupState,
  cycleYear: number
): ArchivedRegionalTournament | null {
  const res = resolveClubCup(state);
  if (!res.champion || !res.runnerUp) return null;
  const gf = res.matches.grand_final;
  const cScore =
    gf?.winner?.id === gf?.topTeam?.id
      ? gf?.topScore ?? 3
      : gf?.bottomScore ?? 3;
  const rScore =
    gf?.winner?.id === gf?.topTeam?.id
      ? gf?.bottomScore ?? 0
      : gf?.topScore ?? 0;

  const bracket: ArchivedTournamentMatch[] = res.matchOrder
    .map((id) => res.matches[id])
    .filter((m): m is ClubCupMatchNode => Boolean(m && m.topTeam && m.bottomTeam && m.winner))
    .map((m) => ({
      stage:
        m.id === 'grand_final'
          ? 'GF'
          : m.id === 'sf1'
            ? 'SF1'
            : m.id === 'sf2'
              ? 'SF2'
              : m.id.toUpperCase(),
      label: m.roundLabel,
      team1Name: m.topTeam!.name,
      team1ShortName: m.topTeam!.shortName,
      team1LogoId: m.topTeam!.id,
      team1Color: m.topTeam!.color,
      team1Region: state.region,
      team2Name: m.bottomTeam!.name,
      team2ShortName: m.bottomTeam!.shortName,
      team2LogoId: m.bottomTeam!.id,
      team2Color: m.bottomTeam!.color,
      team2Region: state.region,
      score1: m.topScore ?? 0,
      score2: m.bottomScore ?? 0,
      winner: m.winner!.id === m.topTeam!.id ? 1 : 2,
    }));

  return {
    id: `cup-${state.region.toLowerCase()}-S${state.editionNumber}-Y${cycleYear}`,
    year: cycleYear,
    splitLabel: `${res.meta.shortLabel} (${state.teams.length} Tim)`,
    name: state.title,
    region: state.region,
    tier: state.tier,
    championId: res.champion.id,
    championLogoId: res.champion.id,
    championName: res.champion.name,
    championShortName: res.champion.shortName,
    championColor: res.champion.color,
    championRegion: state.region,
    runnerUpId: res.runnerUp.id,
    runnerUpLogoId: res.runnerUp.id,
    runnerUpName: res.runnerUp.name,
    runnerUpShortName: res.runnerUp.shortName,
    runnerUpColor: res.runnerUp.color,
    runnerUpRegion: state.region,
    finalScore: `${cScore} - ${rScore}`,
    bracket,
  };
}
