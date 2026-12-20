import type { MplIdTeamId, PairMatchup, PlayoffScoresMap, Team, TeamId } from '../types/mpl';

/**
 * 10 Teams: 9 MPL ID Regular Season teams + Fontaine (custom 10th team)
 * Ordered in initial cross-table matrix display order (alphabetical by Liquipedia convention)
 */
export const TEAMS: Team[] = [
  { id: 'ae', name: 'Alter Ego', shortName: 'AE', color: '#e11d48', power: 82 },
  { id: 'btr', name: 'Bigetron by Vitality', shortName: 'BTR', color: '#dc2626', power: 83 },
  { id: 'dewa', name: 'Dewa United', shortName: 'DEWA', color: '#eab308', power: 75 },
  { id: 'evos', name: 'EVOS', shortName: 'EVOS', color: '#3b82f6', power: 81 },
  { id: 'fnt', name: 'Fontaine', shortName: 'FNT', color: '#38bdf8', power: 79 },
  { id: 'geek', name: 'Geek Fam ID', shortName: 'GEEK', color: '#ef4444', power: 76 },
  { id: 'navi', name: 'Natus Vincere', shortName: 'NAVI', color: '#facc15', power: 84 },
  { id: 'onic', name: 'ONIC', shortName: 'ONIC', color: '#f59e0b', power: 87 },
  { id: 'rrq', name: 'RRQ Hoshi', shortName: 'RRQ', color: '#f97316', power: 84 },
  { id: 'tlid', name: 'Team Liquid ID', shortName: 'TLID', color: '#93c5fd', power: 88 },
];

export const TEAM_MAP: Record<TeamId, Team> = TEAMS.reduce(
  (acc, team) => {
    acc[team.id] = team;
    return acc;
  },
  {} as Record<TeamId, Team>
);

export function makePairKey(a: TeamId, b: TeamId): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}

/**
 * Generates a balanced 9-week Berger schedule for 10 teams (Double Round Robin: Leg 1 in Weeks 1-5, Leg 2 in Weeks 5-9,
 * specifically 18 rounds mapped cleanly across Weeks 1-9 with 2 rounds per week).
 */
function buildWeekMap(): Record<string, { leg1Week: number; leg2Week: number }> {
  const ids = TEAMS.map((t) => t.id);
  const n = ids.length; // 10
  const fixed = ids[0];
  const rotating = ids.slice(1);
  const weekMap: Record<string, { leg1Week: number; leg2Week: number }> = {};

  for (let round = 0; round < n - 1; round++) {
    const leg1Week = round + 1;
    const leg2Week = round + 1; // Displayed as Leg 1 (W1-W9) / Leg 2 (W1-W9) or Week 1..9 in 2 legs
    const order = [fixed, ...rotating];
    for (let i = 0; i < n / 2; i++) {
      const t1 = order[i];
      const t2 = order[n - 1 - i];
      const key = makePairKey(t1, t2);
      weekMap[key] = { leg1Week, leg2Week };
    }
    const last = rotating.pop()!;
    rotating.unshift(last);
  }
  return weekMap;
}

const WEEK_MAP = buildWeekMap();

type SeedEntry = [TeamId, TeamId, [number, number] | null, [number, number] | null];

/**
 * Exact head-to-head results from the Liquipedia MPL ID Regular Season screenshot
 * plus Fontaine's 9 pairings (Leg 1 & Leg 2).
 */
const SEED_PAIRS: SeedEntry[] = [
  // Alter Ego vs others
  ['ae', 'btr', [2, 0], [2, 0]],
  ['ae', 'dewa', [0, 2], [2, 0]],
  ['ae', 'evos', [2, 0], [1, 2]],
  ['ae', 'fnt', [2, 0], [2, 1]],
  ['ae', 'geek', [2, 0], [2, 0]],
  ['ae', 'navi', [1, 2], [2, 0]],
  ['ae', 'onic', [0, 2], [2, 0]],
  ['ae', 'rrq', [2, 0], [2, 1]],
  ['ae', 'tlid', [0, 2], [1, 2]],

  // Bigetron by Vitality vs others
  ['btr', 'dewa', [2, 0], [2, 0]],
  ['btr', 'evos', [2, 1], [1, 2]],
  ['btr', 'fnt', [2, 1], [2, 0]],
  ['btr', 'geek', [2, 1], [2, 1]],
  ['btr', 'navi', [2, 0], [2, 0]],
  ['btr', 'onic', [0, 2], [2, 1]],
  ['btr', 'rrq', [2, 1], [2, 1]],
  ['btr', 'tlid', [0, 2], [0, 2]],

  // Dewa United vs others
  ['dewa', 'evos', [0, 2], [1, 2]],
  ['dewa', 'fnt', [0, 2], [1, 2]],
  ['dewa', 'geek', [2, 0], [1, 2]],
  ['dewa', 'navi', [0, 2], [0, 2]],
  ['dewa', 'onic', [2, 1], [1, 2]],
  ['dewa', 'rrq', [1, 2], [2, 1]],
  ['dewa', 'tlid', [2, 1], [0, 2]],

  // EVOS vs others
  ['evos', 'fnt', [2, 0], [1, 2]],
  ['evos', 'geek', [0, 2], [2, 0]],
  ['evos', 'navi', [1, 2], [0, 2]],
  ['evos', 'onic', [2, 1], [0, 2]],
  ['evos', 'rrq', [2, 0], [1, 2]],
  ['evos', 'tlid', [2, 1], [0, 2]],

  // Fontaine vs others
  ['fnt', 'geek', [2, 1], [2, 0]],
  ['fnt', 'navi', [0, 2], [0, 2]],
  ['fnt', 'onic', [0, 2], [2, 1]],
  ['fnt', 'rrq', [2, 0], [2, 0]],
  ['fnt', 'tlid', [0, 2], [0, 2]],

  // Geek Fam ID vs others
  ['geek', 'navi', [0, 2], [1, 2]],
  ['geek', 'onic', [2, 1], [2, 0]],
  ['geek', 'rrq', [0, 2], [1, 2]],
  ['geek', 'tlid', [0, 2], [1, 2]],

  // Natus Vincere vs others
  ['navi', 'onic', [2, 0], [1, 2]],
  ['navi', 'rrq', [2, 1], [2, 0]],
  ['navi', 'tlid', [2, 0], [2, 0]],

  // ONIC vs others
  ['onic', 'rrq', [2, 0], [2, 1]],
  ['onic', 'tlid', [0, 2], [1, 2]],

  // RRQ Hoshi vs Team Liquid ID
  ['rrq', 'tlid', [0, 2], [0, 2]],
];

export function createSeedMatchups(): Record<string, PairMatchup> {
  const result: Record<string, PairMatchup> = {};
  for (const [rawA, rawB, l1, l2] of SEED_PAIRS) {
    const swapped = rawA > rawB;
    const team1Id = swapped ? rawB : rawA;
    const team2Id = swapped ? rawA : rawB;
    const key = makePairKey(team1Id, team2Id);
    const weeks = WEEK_MAP[key] || { leg1Week: 1, leg2Week: 1 };

    result[key] = {
      team1Id,
      team2Id,
      leg1: l1
        ? {
            team1Games: swapped ? l1[1] : l1[0],
            team2Games: swapped ? l1[0] : l1[1],
          }
        : null,
      leg2: l2
        ? {
            team1Games: swapped ? l2[1] : l2[0],
            team2Games: swapped ? l2[0] : l2[1],
          }
        : null,
      leg1Week: weeks.leg1Week,
      leg2Week: weeks.leg2Week,
    };
  }
  return result;
}

export function createEmptyMatchups(): Record<string, PairMatchup> {
  const seed = createSeedMatchups();
  const empty: Record<string, PairMatchup> = {};
  for (const [key, m] of Object.entries(seed)) {
    empty[key] = {
      ...m,
      leg1: null,
      leg2: null,
    };
  }
  return empty;
}

/**
 * Exact Playoffs scores from the Liquipedia MPL ID Playoffs screenshot
 */
export const SEED_PLAYOFF_SCORES: PlayoffScoresMap = {
  pi_m1: { topScore: 3, bottomScore: 1 }, // #7 Fontaine 3 - 1 #8 Dewa United
  pi_final: { topScore: 3, bottomScore: 1 }, // #6 ONIC 3 - 1 Fontaine -> ONIC #6 Seed
  qf_1: { topScore: null, bottomScore: null },
  qf_2: { topScore: null, bottomScore: null },
  qf_3: { topScore: null, bottomScore: null },
  qf_4: { topScore: null, bottomScore: null },
  r1_m1: { topScore: 3, bottomScore: 1 }, // #3 Alter Ego 3 - 1 #6 ONIC
  r1_m2: { topScore: 3, bottomScore: 2 }, // #4 Bigetron by Vitality 3 - 2 #5 EVOS
  r2_m1: { topScore: 3, bottomScore: 1 }, // #2 Natus Vincere 3 - 1 Alter Ego
  r2_m2: { topScore: 3, bottomScore: 1 }, // #1 Team Liquid ID 3 - 1 Bigetron by Vitality
  ub_final: { topScore: 3, bottomScore: 2 }, // Natus Vincere 3 - 2 Team Liquid ID
  lb_r1_1: { topScore: null, bottomScore: null },
  lb_r1_2: { topScore: null, bottomScore: null },
  lb_r2_1: { topScore: null, bottomScore: null },
  lb_r2_2: { topScore: null, bottomScore: null },
  lb_semi: { topScore: 2, bottomScore: 3 }, // Alter Ego 2 - 3 Bigetron by Vitality
  lb_final: { topScore: 3, bottomScore: 4 }, // Team Liquid ID 3 - 4 Bigetron by Vitality
  third_place: { topScore: null, bottomScore: null },
  grand_final: { topScore: 3, bottomScore: 4 }, // Natus Vincere 3 - 4 Bigetron by Vitality
};

export const EMPTY_PLAYOFF_SCORES: PlayoffScoresMap = {
  pi_m1: { topScore: null, bottomScore: null },
  pi_final: { topScore: null, bottomScore: null },
  qf_1: { topScore: null, bottomScore: null },
  qf_2: { topScore: null, bottomScore: null },
  qf_3: { topScore: null, bottomScore: null },
  qf_4: { topScore: null, bottomScore: null },
  r1_m1: { topScore: null, bottomScore: null },
  r1_m2: { topScore: null, bottomScore: null },
  r2_m1: { topScore: null, bottomScore: null },
  r2_m2: { topScore: null, bottomScore: null },
  ub_final: { topScore: null, bottomScore: null },
  lb_r1_1: { topScore: null, bottomScore: null },
  lb_r1_2: { topScore: null, bottomScore: null },
  lb_r2_1: { topScore: null, bottomScore: null },
  lb_r2_2: { topScore: null, bottomScore: null },
  lb_semi: { topScore: null, bottomScore: null },
  lb_final: { topScore: null, bottomScore: null },
  third_place: { topScore: null, bottomScore: null },
  grand_final: { topScore: null, bottomScore: null },
};

/**
 * Baseline rank map before user edits (used to show initial rank movement indicators matching Liquipedia style)
 */
export const BASELINE_PREVIOUS_RANKS: Record<MplIdTeamId, number> = {
  tlid: 2, // ^1
  navi: 1, // v1
  ae: 3, // -
  btr: 4, // -
  evos: 5, // -
  onic: 6, // -
  fnt: 7, // -
  dewa: 8, // -
  rrq: 10, // ^1
  geek: 9, // v1
};
