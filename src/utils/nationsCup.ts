import type { IntlResolvedMatch, IntlSeriesScore, IntlTeam } from '../types/international';
import type { TournamentBadgeAward } from '../types/mpl';
import { evaluateIntlEditionBadges } from './badges';
import { getIntlPlayoffBestOfConfig } from './international';
import { hashSeed, mulberry32 } from './regionalSync';

export type NationsCupScope =
  | 'asean_cup'
  | 'asia_cup'
  | 'emea_cup'
  | 'americas_cup'
  | 'world_cup';

export interface NationsCupMeta {
  scope: NationsCupScope;
  name: string;
  shortName: string;
  subtitle: string;
  countries: string[];
  groupCount: 2 | 4;
  koSize: 4 | 8;
  groupBestOf: 2 | 3;
}

export interface NationTeam extends IntlTeam {
  countryCode: string;
  countryName: string;
  flagCode: string;
  repClubs: string[];
}

export interface NationsCupEditionState {
  scope: NationsCupScope;
  editionNumber: number;
  rrScores: Record<string, IntlSeriesScore>;
  koScores: Record<string, IntlSeriesScore>;
}

export type NationsCupStateMap = Record<NationsCupScope, NationsCupEditionState>;

export interface ArchivedNationsCupEdition {
  id: string;
  scope: NationsCupScope;
  tournamentName: string;
  editionNumber: number;
  editionLabel: string;
  championCountryCode: string;
  championName: string;
  runnerUpCountryCode: string;
  runnerUpName: string;
  thirdPlaceCountryCode: string;
  thirdPlaceName: string;
  grandFinalScore: string;
  badges: TournamentBadgeAward[];
  countryMatchWins: Record<string, number>;
  groupSummary: {
    group: string;
    teams: { countryCode: string; team: string; record: string; qualified: boolean }[];
  }[];
  playoffSeries: {
    stage: string;
    team1: string;
    score1: number;
    team2: string;
    score2: number;
    winner: 1 | 2;
  }[];
}

export const NATIONS_COUNTRY_INFO: Record<
  string,
  { name: string; color: string; basePower: number; repClubs: string[] }
> = {
  ID: { name: 'Indonesia', color: '#e11d48', basePower: 93, repClubs: ['ONIC', 'RRQ Hoshi', 'Team Liquid ID'] },
  PH: { name: 'Philippines', color: '#2563eb', basePower: 95, repClubs: ['Team Liquid PH', 'Aurora Gaming PH', 'ONIC PH'] },
  MY: { name: 'Malaysia', color: '#f59e0b', basePower: 89, repClubs: ['Selangor Red Giants', 'Team Vamos', 'HomeBois'] },
  SG: { name: 'Singapore', color: '#ef4444', basePower: 77, repClubs: ['NIP Flash', 'RSG Singapore'] },
  MM: { name: 'Myanmar', color: '#eab308', basePower: 81, repClubs: ['Falcon Esports', 'Mythic Seal'] },
  KH: { name: 'Cambodia', color: '#0284c7', basePower: 78, repClubs: ['See You Soon', 'CFU Gaming'] },
  TH: { name: 'Thailand', color: '#3b82f6', basePower: 74, repClubs: ['Siam Esports', 'Bangkok Titans'] },
  VN: { name: 'Vietnam', color: '#dc2626', basePower: 76, repClubs: ['Saigon Phantom', 'Hanoi Dragons'] },
  LA: { name: 'Laos', color: '#1d4ed8', basePower: 70, repClubs: ['Vientiane Stars', 'Mekong United'] },
  CN: { name: 'China', color: '#b91c1c', basePower: 82, repClubs: ['Xtreme Gaming', 'KeepBest Gaming'] },
  JP: { name: 'Japan', color: '#f43f5e', basePower: 73, repClubs: ['ZETA Division', 'Fukuoka Soft'] },
  MGL: { name: 'Mongolia', color: '#0ea5e9', basePower: 75, repClubs: ['The MongolZ', 'IHC Esports'] },
  NP: { name: 'Nepal', color: '#be123c', basePower: 71, repClubs: ['DRS Gaming', 'Trained to Kill'] },
  BD: { name: 'Bangladesh', color: '#16a34a', basePower: 70, repClubs: ['A1 Esports', 'Dhaka Hawks'] },
  PK: { name: 'Pakistan', color: '#15803d', basePower: 70, repClubs: ['Stalwart PK', 'Lahore Lions'] },
  TR: { name: 'Türkiye', color: '#dc2626', basePower: 83, repClubs: ['Aurora Türkiye', 'Fire Flux'] },
  RU: { name: 'Russia', color: '#2563eb', basePower: 85, repClubs: ['Team Spirit', 'Virtus.pro'] },
  KZ: { name: 'Kazakhstan', color: '#06b6d4', basePower: 79, repClubs: ['MadBulls', 'Rukh eSports'] },
  UZ: { name: 'Uzbekistan', color: '#0891b2', basePower: 74, repClubs: ['Turan Warriors', 'Tashkent Five'] },
  UA: { name: 'Ukraine', color: '#facc15', basePower: 77, repClubs: ['Dark Horse UA', 'Kyiv Titans'] },
  SA: { name: 'Saudi Arabia', color: '#16a34a', basePower: 84, repClubs: ['Team Falcons', 'Twisted Minds'] },
  AE: { name: 'UAE', color: '#10b981', basePower: 77, repClubs: ['Geekay Esports', 'Nigma Galaxy'] },
  EG: { name: 'Egypt', color: '#d97706', basePower: 75, repClubs: ['Ultra Legends', 'Oka Gaming'] },
  MA: { name: 'Morocco', color: '#b91c1c', basePower: 73, repClubs: ['Atlas Lions', 'Rabat Five'] },
  JO: { name: 'Jordan', color: '#059669', basePower: 72, repClubs: ['Occupy Jordan', 'Amman Aces'] },
  DE: { name: 'Germany', color: '#f59e0b', basePower: 74, repClubs: ['G2 Berlin', 'Munich Five'] },
  FR: { name: 'France', color: '#3b82f6', basePower: 73, repClubs: ['Karmine Five', 'Vitality Youth'] },
  GB: { name: 'United Kingdom', color: '#6366f1', basePower: 73, repClubs: ['Fnatic Rising', 'London Royals'] },
  BR: { name: 'Brazil', color: '#22c55e', basePower: 82, repClubs: ['RRQ Akira', 'Corinthians'] },
  PE: { name: 'Peru', color: '#ef4444', basePower: 77, repClubs: ['Team ZeuS', 'Entity7'] },
  AR: { name: 'Argentina', color: '#38bdf8', basePower: 75, repClubs: ['S2G South', 'Buenos Stars'] },
  MX: { name: 'Mexico', color: '#15803d', basePower: 74, repClubs: ['Skull Cracker', 'Infinity MX'] },
  CL: { name: 'Chile', color: '#2563eb', basePower: 73, repClubs: ['Kaos Latin', 'Andes Five'] },
  US: { name: 'United States', color: '#1d4ed8', basePower: 80, repClubs: ['Area 77', 'BTK'] },
  CA: { name: 'Canada', color: '#e11d48', basePower: 74, repClubs: ['Maple Esports', 'Toronto Dire'] },
};

export const NATIONS_CUP_CONFIGS: Record<NationsCupScope, NationsCupMeta> = {
  asean_cup: {
    scope: 'asean_cup',
    name: 'MLBB ASEAN Championship',
    shortName: 'ASEAN Cup',
    subtitle: '9 Negara Asia Tenggara · 2 Grup Round Robin → Top 4 Knockout',
    countries: ['ID', 'PH', 'MY', 'SG', 'MM', 'KH', 'VN', 'TH', 'LA'],
    groupCount: 2,
    koSize: 4,
    groupBestOf: 3,
  },
  asia_cup: {
    scope: 'asia_cup',
    name: 'MLBB Asia Championship',
    shortName: 'Asia Cup',
    subtitle: '12 Negara Asia · 2 Grup Round Robin → Top 4 Knockout',
    countries: ['PH', 'ID', 'MY', 'MM', 'CN', 'KH', 'VN', 'MGL', 'SG', 'TH', 'JP', 'NP'],
    groupCount: 2,
    koSize: 4,
    groupBestOf: 3,
  },
  emea_cup: {
    scope: 'emea_cup',
    name: 'MLBB EMEA Championship',
    shortName: 'EMEA Cup',
    subtitle: '12 Negara Eropa, Timur Tengah & CIS · 2 Grup RR → Top 4 Knockout',
    countries: ['RU', 'SA', 'TR', 'KZ', 'AE', 'UA', 'EG', 'UZ', 'DE', 'MA', 'FR', 'GB'],
    groupCount: 2,
    koSize: 4,
    groupBestOf: 3,
  },
  americas_cup: {
    scope: 'americas_cup',
    name: 'MLBB Pan-America Cup',
    shortName: 'Pan-America',
    subtitle: '7 Negara Amerika Utara & Latin · 2 Grup RR → Top 4 Knockout',
    countries: ['BR', 'US', 'PE', 'AR', 'CA', 'MX', 'CL'],
    groupCount: 2,
    koSize: 4,
    groupBestOf: 3,
  },
  world_cup: {
    scope: 'world_cup',
    name: 'MLBB Nations World Cup',
    shortName: 'World Cup',
    subtitle: '16 Negara Terbaik Dunia · 4 Grup RR → Top 8 Knockout',
    countries: [
      'PH',
      'ID',
      'MY',
      'RU',
      'SA',
      'TR',
      'CN',
      'BR',
      'MM',
      'US',
      'KZ',
      'KH',
      'SG',
      'PE',
      'VN',
      'MGL',
    ],
    groupCount: 4,
    koSize: 8,
    groupBestOf: 3,
  },
};

export const NATIONS_CUP_SCOPE_ORDER: NationsCupScope[] = [
  'asean_cup',
  'asia_cup',
  'emea_cup',
  'americas_cup',
  'world_cup',
];

export function createInitialNationsCupState(cycleYear = 0): NationsCupStateMap {
  return {
    asean_cup: { scope: 'asean_cup', editionNumber: cycleYear, rrScores: {}, koScores: {} },
    asia_cup: { scope: 'asia_cup', editionNumber: cycleYear, rrScores: {}, koScores: {} },
    emea_cup: { scope: 'emea_cup', editionNumber: cycleYear, rrScores: {}, koScores: {} },
    americas_cup: { scope: 'americas_cup', editionNumber: cycleYear, rrScores: {}, koScores: {} },
    world_cup: { scope: 'world_cup', editionNumber: cycleYear, rrScores: {}, koScores: {} },
  };
}

export function buildNationTeams(countryCodes: string[]): NationTeam[] {
  return countryCodes.map((code) => {
    const info = NATIONS_COUNTRY_INFO[code] ?? {
      name: code,
      color: '#64748b',
      basePower: 72,
      repClubs: [],
    };
    return {
      id: `nat_${code.toLowerCase()}`,
      name: `Tim ${info.name}`,
      shortName: code,
      region: code,
      color: info.color,
      power: info.basePower,
      countryCode: code,
      countryName: info.name,
      flagCode: code,
      repClubs: info.repClubs,
    };
  });
}

export interface NationsGroupMatch {
  id: string;
  group: string;
  bestOf: 2 | 3;
  topTeam: NationTeam | null;
  bottomTeam: NationTeam | null;
  topScore: number | null;
  bottomScore: number | null;
  winner: NationTeam | null;
  loser: NationTeam | null;
  isDraw: boolean;
  isCompleted: boolean;
}

export interface NationsGroupStanding {
  team: NationTeam;
  matchWins: number;
  matchDraws: number;
  matchLosses: number;
  points: number;
  gameWins: number;
  gameLosses: number;
  gameDiff: number;
  status: 'qualified' | 'eliminated' | 'active';
}

export interface ResolvedNationsCup {
  meta: NationsCupMeta;
  editionNumber: number;
  editionLabel: string;
  teams: NationTeam[];
  groups: {
    key: string;
    label: string;
    matches: NationsGroupMatch[];
    standings: NationsGroupStanding[];
  }[];
  knockout: Record<string, IntlResolvedMatch>;
  koOrder: string[];
  isGroupComplete: boolean;
  isComplete: boolean;
  champion: NationTeam | null;
  runnerUp: NationTeam | null;
  thirdPlace: NationTeam | null;
  badges: TournamentBadgeAward[];
}

function resolveMatchScore(
  topTeam: NationTeam | null,
  bottomTeam: NationTeam | null,
  score: IntlSeriesScore | undefined,
  bestOf: 2 | 3 | 5 | 7
): {
  topScore: number | null;
  bottomScore: number | null;
  winner: NationTeam | null;
  loser: NationTeam | null;
  isDraw: boolean;
  isCompleted: boolean;
} {
  if (!topTeam || !bottomTeam || !score || score.topScore === null || score.bottomScore === null) {
    return {
      topScore: score?.topScore ?? null,
      bottomScore: score?.bottomScore ?? null,
      winner: null,
      loser: null,
      isDraw: false,
      isCompleted: false,
    };
  }
  const ts = score.topScore;
  const bs = score.bottomScore;
  if (bestOf === 2) {
    if (ts + bs !== 2) {
      return { topScore: ts, bottomScore: bs, winner: null, loser: null, isDraw: false, isCompleted: false };
    }
    if (ts > bs) return { topScore: ts, bottomScore: bs, winner: topTeam, loser: bottomTeam, isDraw: false, isCompleted: true };
    if (bs > ts) return { topScore: ts, bottomScore: bs, winner: bottomTeam, loser: topTeam, isDraw: false, isCompleted: true };
    return { topScore: ts, bottomScore: bs, winner: null, loser: null, isDraw: true, isCompleted: true };
  }
  const winsNeeded = bestOf === 7 ? 4 : bestOf === 5 ? 3 : 2;
  if (ts >= winsNeeded && ts > bs) {
    return { topScore: ts, bottomScore: bs, winner: topTeam, loser: bottomTeam, isDraw: false, isCompleted: true };
  }
  if (bs >= winsNeeded && bs > ts) {
    return { topScore: ts, bottomScore: bs, winner: bottomTeam, loser: topTeam, isDraw: false, isCompleted: true };
  }
  return { topScore: ts, bottomScore: bs, winner: null, loser: null, isDraw: false, isCompleted: false };
}

export function resolveNationsCup(state: NationsCupEditionState): ResolvedNationsCup {
  const meta = NATIONS_CUP_CONFIGS[state.scope];
  const allTeams = buildNationTeams(meta.countries);
  const groupKeys = meta.groupCount === 4 ? ['A', 'B', 'C', 'D'] : ['A', 'B'];

  // Deterministic per-edition group draw
  const rng = mulberry32(hashSeed(`nations:${state.scope}:ed:${state.editionNumber}`));
  const pool = [...allTeams];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const buckets: Record<string, NationTeam[]> = {};
  for (const k of groupKeys) buckets[k] = [];
  pool.forEach((t, idx) => {
    buckets[groupKeys[idx % groupKeys.length]].push(t);
  });

  const groups = groupKeys.map((gKey) => {
    const gTeams = buckets[gKey];
    const acc = new Map<string, NationsGroupStanding>();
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

    const matches: NationsGroupMatch[] = [];
    let idx = 1;
    for (let i = 0; i < gTeams.length; i++) {
      for (let j = i + 1; j < gTeams.length; j++) {
        const id = `nat_rr_${gKey}_${idx++}`;
        const topTeam = gTeams[i];
        const bottomTeam = gTeams[j];
        const res = resolveMatchScore(topTeam, bottomTeam, state.rrScores[id], meta.groupBestOf);
        if (res.isCompleted && res.topScore !== null && res.bottomScore !== null) {
          const te = acc.get(topTeam.id)!;
          const be = acc.get(bottomTeam.id)!;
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
        matches.push({
          id,
          group: gKey,
          bestOf: meta.groupBestOf,
          topTeam,
          bottomTeam,
          topScore: res.topScore,
          bottomScore: res.bottomScore,
          winner: res.winner,
          loser: res.loser,
          isDraw: res.isDraw,
          isCompleted: res.isCompleted,
        });
      }
    }

    const allDone = matches.length > 0 && matches.every((m) => m.isCompleted);
    const standings = Array.from(acc.values()).sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.gameDiff !== a.gameDiff) return b.gameDiff - a.gameDiff;
      if (b.gameWins !== a.gameWins) return b.gameWins - a.gameWins;
      if (b.matchWins !== a.matchWins) return b.matchWins - a.matchWins;
      return a.team.name.localeCompare(b.team.name);
    });

    if (allDone) {
      standings.forEach((row, pos) => {
        row.status = pos < 2 ? 'qualified' : 'eliminated';
      });
    }

    return {
      key: gKey,
      label: `Grup ${gKey}`,
      matches,
      standings,
    };
  });

  const isGroupComplete = groups.every((g) => g.matches.every((m) => m.isCompleted));
  const bestOfCfg = getIntlPlayoffBestOfConfig(state.editionNumber);

  const makeKoMatch = (
    id: string,
    stageLabel: string,
    bestOf: 3 | 5 | 7,
    topTeam: NationTeam | null,
    bottomTeam: NationTeam | null,
    topPlaceholder: string,
    bottomPlaceholder: string
  ): IntlResolvedMatch => {
    const res = resolveMatchScore(topTeam, bottomTeam, state.koScores[id], bestOf);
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
    };
  };

  const qSeed = (gIdx: number, pos: number): NationTeam | null => {
    if (!isGroupComplete) return null;
    return groups[gIdx]?.standings[pos]?.team ?? null;
  };

  const knockout: Record<string, IntlResolvedMatch> = {};
  let koOrder: string[] = [];

  if (meta.koSize === 8) {
    const qf1 = makeKoMatch('qf1', 'Quarterfinal 1', bestOfCfg.matchBestOf, qSeed(0, 0), qSeed(3, 1), 'Juara Grup A', 'Runner-Up Grup D');
    const qf2 = makeKoMatch('qf2', 'Quarterfinal 2', bestOfCfg.matchBestOf, qSeed(1, 0), qSeed(2, 1), 'Juara Grup B', 'Runner-Up Grup C');
    const qf3 = makeKoMatch('qf3', 'Quarterfinal 3', bestOfCfg.matchBestOf, qSeed(2, 0), qSeed(1, 1), 'Juara Grup C', 'Runner-Up Grup B');
    const qf4 = makeKoMatch('qf4', 'Quarterfinal 4', bestOfCfg.matchBestOf, qSeed(3, 0), qSeed(0, 1), 'Juara Grup D', 'Runner-Up Grup A');
    const sf1 = makeKoMatch('sf1', 'Semifinal 1', bestOfCfg.matchBestOf, qf1.winner as NationTeam | null, qf2.winner as NationTeam | null, 'Pemenang QF1', 'Pemenang QF2');
    const sf2 = makeKoMatch('sf2', 'Semifinal 2', bestOfCfg.matchBestOf, qf3.winner as NationTeam | null, qf4.winner as NationTeam | null, 'Pemenang QF3', 'Pemenang QF4');
    const third_place = makeKoMatch('third_place', 'Perebutan Juara 3', bestOfCfg.matchBestOf, sf1.loser as NationTeam | null, sf2.loser as NationTeam | null, 'Kalah SF1', 'Kalah SF2');
    const grand_final = makeKoMatch('grand_final', 'Grand Final', bestOfCfg.grandFinalBestOf, sf1.winner as NationTeam | null, sf2.winner as NationTeam | null, 'Pemenang SF1', 'Pemenang SF2');

    knockout.qf1 = qf1;
    knockout.qf2 = qf2;
    knockout.qf3 = qf3;
    knockout.qf4 = qf4;
    knockout.sf1 = sf1;
    knockout.sf2 = sf2;
    knockout.third_place = third_place;
    knockout.grand_final = grand_final;
    koOrder = ['qf1', 'qf2', 'qf3', 'qf4', 'sf1', 'sf2', 'third_place', 'grand_final'];
  } else {
    const sf1 = makeKoMatch('sf1', 'Semifinal 1', bestOfCfg.matchBestOf, qSeed(0, 0), qSeed(1, 1), 'Juara Grup A', 'Runner-Up Grup B');
    const sf2 = makeKoMatch('sf2', 'Semifinal 2', bestOfCfg.matchBestOf, qSeed(1, 0), qSeed(0, 1), 'Juara Grup B', 'Runner-Up Grup A');
    const third_place = makeKoMatch('third_place', 'Perebutan Juara 3', bestOfCfg.matchBestOf, sf1.loser as NationTeam | null, sf2.loser as NationTeam | null, 'Kalah SF1', 'Kalah SF2');
    const grand_final = makeKoMatch('grand_final', 'Grand Final', bestOfCfg.grandFinalBestOf, sf1.winner as NationTeam | null, sf2.winner as NationTeam | null, 'Pemenang SF1', 'Pemenang SF2');

    knockout.sf1 = sf1;
    knockout.sf2 = sf2;
    knockout.third_place = third_place;
    knockout.grand_final = grand_final;
    koOrder = ['sf1', 'sf2', 'third_place', 'grand_final'];
  }

  const isComplete =
    isGroupComplete && koOrder.every((id) => knockout[id]?.winner !== null);

  const champion = (knockout.grand_final?.winner as NationTeam | null) ?? null;
  const runnerUp = (knockout.grand_final?.loser as NationTeam | null) ?? null;
  const thirdPlace = (knockout.third_place?.winner as NationTeam | null) ?? null;

  const editionLabel = `Edisi S${state.editionNumber}`;
  let badges: TournamentBadgeAward[] = [];
  if (champion && isComplete) {
    let p1Played = 0;
    let p1Losses = 0;
    let p1GameLosses = 0;
    for (const grp of groups) {
      for (const m of grp.matches) {
        if (!m.isCompleted || m.topScore === null || m.bottomScore === null) continue;
        if (m.topTeam?.id === champion.id) {
          p1Played += 1;
          if (!m.isDraw && m.winner?.id !== champion.id) p1Losses += 1;
          p1GameLosses += m.bottomScore;
        } else if (m.bottomTeam?.id === champion.id) {
          p1Played += 1;
          if (!m.isDraw && m.winner?.id !== champion.id) p1Losses += 1;
          p1GameLosses += m.topScore;
        }
      }
    }

    let p2Played = 0;
    let p2Losses = 0;
    let p2GameLosses = 0;
    for (const id of koOrder) {
      const m = knockout[id];
      if (!m || !m.winner || m.topScore === null || m.bottomScore === null) continue;
      if (m.topTeam?.id === champion.id) {
        p2Played += 1;
        if (m.winner.id !== champion.id) p2Losses += 1;
        p2GameLosses += m.bottomScore;
      } else if (m.bottomTeam?.id === champion.id) {
        p2Played += 1;
        if (m.winner.id !== champion.id) p2Losses += 1;
        p2GameLosses += m.topScore;
      }
    }

    badges = evaluateIntlEditionBadges({
      championStats: {
        teamId: champion.id,
        teamName: champion.name,
        shortName: champion.shortName,
        p1MatchesPlayed: p1Played,
        p1MatchLosses: p1Losses,
        p1GameLosses,
        p2MatchesPlayed: p2Played,
        p2MatchLosses: p2Losses,
        p2GameLosses,
      },
      championId: champion.id,
      championName: champion.name,
      championShortName: champion.shortName,
      tournamentName: meta.shortName,
      seasonLabel: `S${state.editionNumber}`,
    });
  }

  return {
    meta,
    editionNumber: state.editionNumber,
    editionLabel,
    teams: allTeams,
    groups,
    knockout,
    koOrder,
    isGroupComplete,
    isComplete,
    champion,
    runnerUp,
    thirdPlace,
    badges,
  };
}

function simSeriesScore(
  rng: () => number,
  topPower: number,
  botPower: number,
  bestOf: 1 | 2 | 3 | 5 | 7
): IntlSeriesScore {
  const diff = (topPower - botPower) / 14;
  const pTop = Math.min(0.84, Math.max(0.16, 1 / (1 + Math.exp(-diff))));
  if (bestOf === 2) {
    const g1 = rng() < pTop ? 1 : 0;
    const g2 = rng() < pTop ? 1 : 0;
    return { topScore: g1 + g2, bottomScore: 2 - (g1 + g2) };
  }
  const winsNeeded = bestOf === 7 ? 4 : bestOf === 5 ? 3 : bestOf === 3 ? 2 : 1;
  let w1 = 0;
  let w2 = 0;
  while (w1 < winsNeeded && w2 < winsNeeded) {
    if (rng() < pTop) w1++;
    else w2++;
  }
  return { topScore: w1, bottomScore: w2 };
}

export function autoSimulateNationsCup(
  state: NationsCupEditionState,
  salt = 'sim'
): NationsCupEditionState {
  const rng = mulberry32(hashSeed(`nations-sim:${state.scope}:${state.editionNumber}:${salt}`));
  let cur: NationsCupEditionState = {
    ...state,
    rrScores: { ...state.rrScores },
    koScores: { ...state.koScores },
  };

  let resolved = resolveNationsCup(cur);
  for (const grp of resolved.groups) {
    for (const m of grp.matches) {
      if (!m.isCompleted && m.topTeam && m.bottomTeam) {
        cur.rrScores[m.id] = simSeriesScore(
          rng,
          m.topTeam.power ?? 75,
          m.bottomTeam.power ?? 75,
          m.bestOf
        );
      }
    }
  }

  for (let pass = 0; pass < 4; pass++) {
    resolved = resolveNationsCup(cur);
    let progressed = false;
    for (const id of resolved.koOrder) {
      const m = resolved.knockout[id];
      if (m && m.topTeam && m.bottomTeam && !m.winner) {
        cur.koScores[id] = simSeriesScore(
          rng,
          m.topTeam.power ?? 75,
          m.bottomTeam.power ?? 75,
          m.bestOf
        );
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  return cur;
}

export function buildArchivedNationsCup(
  state: NationsCupEditionState
): ArchivedNationsCupEdition | null {
  const resolved = resolveNationsCup(state);
  if (!resolved.isComplete || !resolved.champion || !resolved.runnerUp) return null;

  const countryMatchWins: Record<string, number> = {};
  const addWin = (team: IntlTeam | null) => {
    if (!team) return;
    const code = team.region;
    countryMatchWins[code] = (countryMatchWins[code] ?? 0) + 1;
  };

  for (const grp of resolved.groups) {
    for (const m of grp.matches) {
      if (m.winner) addWin(m.winner);
    }
  }
  for (const id of resolved.koOrder) {
    const m = resolved.knockout[id];
    if (m?.winner) addWin(m.winner);
  }

  const gf = resolved.knockout.grand_final;
  const grandFinalScore =
    gf && gf.topScore !== null && gf.bottomScore !== null
      ? gf.winner?.id === gf.topTeam?.id
        ? `${gf.topScore} - ${gf.bottomScore}`
        : `${gf.bottomScore} - ${gf.topScore}`
      : '—';

  const groupSummary = resolved.groups.map((grp) => ({
    group: grp.label,
    teams: grp.standings.map((s) => ({
      countryCode: s.team.countryCode,
      team: s.team.name,
      record: `${s.matchWins}-${s.matchLosses} (${s.gameWins}-${s.gameLosses})`,
      qualified: s.status === 'qualified',
    })),
  }));

  const playoffSeries = resolved.koOrder
    .map((id) => resolved.knockout[id])
    .filter(
      (m): m is IntlResolvedMatch =>
        Boolean(m && m.topTeam && m.bottomTeam && m.winner && m.topScore !== null && m.bottomScore !== null)
    )
    .map((m) => ({
      stage: m.stageLabel,
      team1: m.topTeam!.name,
      score1: m.topScore!,
      team2: m.bottomTeam!.name,
      score2: m.bottomScore!,
      winner: (m.winner!.id === m.topTeam!.id ? 1 : 2) as 1 | 2,
    }));

  return {
    id: `nations:${state.scope}:s${state.editionNumber}:${Date.now()}`,
    scope: state.scope,
    tournamentName: resolved.meta.name,
    editionNumber: state.editionNumber,
    editionLabel: resolved.editionLabel,
    championCountryCode: resolved.champion.countryCode,
    championName: resolved.champion.name,
    runnerUpCountryCode: resolved.runnerUp.countryCode,
    runnerUpName: resolved.runnerUp.name,
    thirdPlaceCountryCode: resolved.thirdPlace?.countryCode ?? '—',
    thirdPlaceName: resolved.thirdPlace?.name ?? '—',
    grandFinalScore,
    badges: resolved.badges,
    countryMatchWins,
    groupSummary,
    playoffSeries,
  };
}
