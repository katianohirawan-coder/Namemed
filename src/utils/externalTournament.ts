import type { GlobalRegionCode, IntlSeriesScore } from '../types/international';
import {
  type ArchivedRegionalTournament,
  type ArchivedTournamentMatch,
  type MilpCatalogEntry,
  type RegionalBracketFormat,
} from './milpRanking';
import { hashSeed, mulberry32 } from './regionalSync';

export interface ExternalBracketTeam {
  id: string;
  logoTeamId: string;
  name: string;
  shortName: string;
  region: GlobalRegionCode;
  color: string;
  power: number;
}

export interface ExternalBracketNode {
  id: string;
  roundLabel: string;
  bestOf: 3 | 5;
  topTeam: ExternalBracketTeam | null;
  bottomTeam: ExternalBracketTeam | null;
  topPlaceholder: string;
  bottomPlaceholder: string;
  topScore: number | null;
  bottomScore: number | null;
  winner: ExternalBracketTeam | null;
  loser: ExternalBracketTeam | null;
}

export interface ExternalBracketState {
  id: string;
  year: number;
  name: string;
  splitLabel: string;
  tier: 'A' | 'B';
  region: GlobalRegionCode | 'CROSS';
  format: RegionalBracketFormat;
  seeds: ExternalBracketTeam[];
  scores: Record<string, IntlSeriesScore>;
  isExisting: boolean;
  /** True for archived tournaments whose original match list had no reusable seed order (e.g. legacy 3-match SF/GF). */
  fixedMatchPairs?: {
    id: string;
    roundLabel: string;
    bestOf: 3 | 5;
    topTeam: ExternalBracketTeam;
    bottomTeam: ExternalBracketTeam;
  }[];
}

export interface ResolvedExternalBracket {
  matchOrder: string[];
  matches: Record<string, ExternalBracketNode>;
  champion: ExternalBracketTeam | null;
  runnerUp: ExternalBracketTeam | null;
  thirdPlace: ExternalBracketTeam | null;
  doneCount: number;
  totalCount: number;
  isComplete: boolean;
}

function normalizeTournamentKey(year: number, name: string): string {
  return `${year}::${name.trim().toLowerCase()}`;
}

function inferTeamFromArchive(
  catalogList: MilpCatalogEntry[],
  name: string,
  shortName: string,
  logoId: string,
  region: string,
  color: string
): ExternalBracketTeam {
  const byId = catalogList.find((c) => c.id === logoId);
  if (byId) {
    return {
      id: byId.id,
      logoTeamId: byId.logoTeamId,
      name: byId.name,
      shortName: byId.shortName,
      region: byId.region,
      color: byId.color,
      power: byId.power,
    };
  }
  const byName = catalogList.find(
    (c) => c.name.trim().toLowerCase() === name.trim().toLowerCase()
  );
  if (byName) {
    return {
      id: byName.id,
      logoTeamId: byName.logoTeamId,
      name: byName.name,
      shortName: byName.shortName,
      region: byName.region,
      color: byName.color,
      power: byName.power,
    };
  }
  return {
    id: logoId || name.toLowerCase().replace(/\s+/g, '_'),
    logoTeamId: logoId,
    name,
    shortName: shortName || name.slice(0, 4).toUpperCase(),
    region: (region as GlobalRegionCode) || 'ID',
    color: color || '#64748b',
    power: 78,
  };
}

function toExternalTeam(entry: MilpCatalogEntry): ExternalBracketTeam {
  return {
    id: entry.id,
    logoTeamId: entry.logoTeamId,
    name: entry.name,
    shortName: entry.shortName,
    region: entry.region,
    color: entry.color,
    power: entry.power,
  };
}

function normalizeStageId(stage: string): string {
  if (stage === 'GF') return 'grand_final';
  if (stage === 'SF1') return 'sf1';
  if (stage === 'SF2') return 'sf2';
  return stage.toLowerCase();
}

function isDecided(node: ExternalBracketNode): boolean {
  return Boolean(node.winner);
}

function resolveNode(
  id: string,
  roundLabel: string,
  bestOf: 3 | 5,
  topTeam: ExternalBracketTeam | null,
  bottomTeam: ExternalBracketTeam | null,
  topPlaceholder: string,
  bottomPlaceholder: string,
  score: IntlSeriesScore | undefined
): ExternalBracketNode {
  const winsNeeded = bestOf === 5 ? 3 : 2;
  const topScore = score?.topScore ?? null;
  const bottomScore = score?.bottomScore ?? null;
  let winner: ExternalBracketTeam | null = null;
  let loser: ExternalBracketTeam | null = null;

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

/**
 * Reconstructs an interactive bracket state either from an existing archived tournament
 * or from an upcoming scheduled event (e.g., SPS Asia Challenge S0).
 */
export function buildExternalBracketState(params: {
  existing?: ArchivedRegionalTournament | null;
  scheduledName?: string;
  year: number;
  oddIdSeason: number;
  evenIdSeason: number;
  half?: 's1' | 's2';
  catalog: Record<string, MilpCatalogEntry>;
  defaultIdTeamIds?: string[];
  defaultPhTeamIds?: string[];
  defaultMyTeamIds?: string[];
}): ExternalBracketState {
  const {
    existing,
    scheduledName,
    year,
    oddIdSeason,
    evenIdSeason,
    half,
    catalog,
    defaultIdTeamIds = [],
    defaultPhTeamIds = [],
    defaultMyTeamIds = [],
  } = params;

  const catalogList = Object.values(catalog);

  if (existing) {
    const rawMatches = existing.bracket ?? [];
    const scores: Record<string, IntlSeriesScore> = {};
    for (const m of rawMatches) {
      const id = normalizeStageId(m.stage);
      scores[id] = { topScore: m.score1, bottomScore: m.score2 };
    }

    // Try building seed list matching original bracket format
    const participantMap = new Map<string, ExternalBracketTeam>();
    for (const pid of existing.participantIds ?? []) {
      const c = catalog[pid];
      if (c) participantMap.set(c.id, toExternalTeam(c));
    }
    for (const m of rawMatches) {
      const t1 = inferTeamFromArchive(
        catalogList,
        m.team1Name,
        m.team1ShortName,
        m.team1LogoId,
        m.team1Region,
        m.team1Color
      );
      const t2 = inferTeamFromArchive(
        catalogList,
        m.team2Name,
        m.team2ShortName,
        m.team2LogoId,
        m.team2Region,
        m.team2Color
      );
      participantMap.set(t1.id, t1);
      participantMap.set(t2.id, t2);
    }

    const allSeeds = Array.from(participantMap.values());
    const fmt: RegionalBracketFormat =
      existing.bracketFormat ??
      (rawMatches.length >= 10
        ? 'se10_playin'
        : rawMatches.length === 9
          ? 'se9_playin'
          : rawMatches.length === 8
            ? 'se8_full'
            : rawMatches.length === 7
              ? 'se7_bye'
              : rawMatches.length === 6
                ? 'hybrid6_bye'
                : 'se5_playin');

    // Preserve exact archived match pairs so clicking any match in an existing bracket matches History 1:1
    const fixedMatchPairs =
      rawMatches.length > 0
        ? rawMatches.map((m) => {
            const id = normalizeStageId(m.stage);
            const maxScore = Math.max(m.score1, m.score2);
            const bestOf: 3 | 5 =
              id === 'grand_final' ? (existing.tier === 'A' || maxScore >= 3 ? 5 : 3) : 3;
            return {
              id,
              roundLabel: m.label,
              bestOf,
              topTeam: inferTeamFromArchive(
                catalogList,
                m.team1Name,
                m.team1ShortName,
                m.team1LogoId,
                m.team1Region,
                m.team1Color
              ),
              bottomTeam: inferTeamFromArchive(
                catalogList,
                m.team2Name,
                m.team2ShortName,
                m.team2LogoId,
                m.team2Region,
                m.team2Color
              ),
            };
          })
        : undefined;

    return {
      id: existing.id,
      year: existing.year,
      name: existing.name,
      splitLabel: existing.splitLabel,
      tier: existing.tier,
      region: existing.region,
      format: fmt,
      seeds: allSeeds,
      scores,
      isExisting: true,
      fixedMatchPairs,
    };
  }

  // Upcoming scheduled tournament (e.g., SPS Asia Challenge S0) — auto-seeded like simulation
  const name = scheduledName?.trim() || `SPS Asia Challenge S${oddIdSeason}`;
  const isS2 =
    half === 's2' ||
    (() => {
      const m = name.match(/\bS(\d+)\b/i);
      return m ? Number.parseInt(m[1], 10) === evenIdSeason : false;
    })();
  const seasonNum = isS2 ? evenIdSeason : oddIdSeason;

  const pickByRegion = (reg: GlobalRegionCode, count: number) =>
    catalogList
      .filter((c) => c.region === reg)
      .sort((a, b) => b.power - a.power)
      .slice(0, count)
      .map(toExternalTeam);

  const pickFromOrder = (ids: string[], indices: number[], fallbackReg: GlobalRegionCode) => {
    const out: ExternalBracketTeam[] = [];
    for (const idx of indices) {
      const id = ids[idx];
      if (id && catalog[id]) out.push(toExternalTeam(catalog[id]));
    }
    return out.length > 0 ? out : pickByRegion(fallbackReg, indices.length);
  };

  const seaPool = [
    ...pickFromOrder(defaultIdTeamIds, [2], 'ID'),
    ...pickFromOrder(defaultPhTeamIds, [2], 'PH'),
    ...pickFromOrder(defaultMyTeamIds, [1], 'MY'),
    ...pickByRegion('SG', 1),
    ...pickByRegion('KH', 1),
    ...pickByRegion('MM', 1),
    ...pickByRegion('VN', 1),
  ];

  const seen = new Set<string>();
  const seeds: ExternalBracketTeam[] = [];
  for (const t of seaPool) {
    if (!seen.has(t.id)) {
      seen.add(t.id);
      seeds.push(t);
    }
  }
  const finalSeeds = seeds.slice(0, 7);
  const fmt: RegionalBracketFormat =
    finalSeeds.length >= 8
      ? 'se8_full'
      : finalSeeds.length === 7
        ? 'se7_bye'
        : finalSeeds.length === 6
          ? 'hybrid6_bye'
          : 'se5_playin';

  return {
    id: `manual-sps-y${year}-s${seasonNum}`,
    year,
    name,
    splitLabel: `${isS2 ? 'Split 2' : 'Split 1'} · Musim ${year}`,
    tier: 'A',
    region: 'CROSS',
    format: fmt,
    seeds: finalSeeds,
    scores: {},
    isExisting: false,
  };
}

export function resolveExternalBracket(state: ExternalBracketState): ResolvedExternalBracket {
  const s = state.scores;
  const matches: Record<string, ExternalBracketNode> = {};
  let matchOrder: string[] = [];

  if (state.fixedMatchPairs && state.fixedMatchPairs.length > 0) {
    for (const p of state.fixedMatchPairs) {
      matchOrder.push(p.id);
      matches[p.id] = resolveNode(
        p.id,
        p.roundLabel,
        p.bestOf,
        p.topTeam,
        p.bottomTeam,
        'TBD',
        'TBD',
        s[p.id]
      );
    }
    const gf = matches.grand_final ?? matches[matchOrder[matchOrder.length - 1]];
    const third = matches.third_place;
    const doneCount = matchOrder.filter((id) => isDecided(matches[id])).length;
    return {
      matchOrder,
      matches,
      champion: gf?.winner ?? null,
      runnerUp: gf?.loser ?? null,
      thirdPlace: third?.winner ?? null,
      doneCount,
      totalCount: matchOrder.length,
      isComplete: Boolean(gf?.winner),
    };
  }

  const t = state.seeds;
  const gfBo: 3 | 5 = state.tier === 'A' ? 5 : 3;

  if (state.format === 'se5_playin' || t.length <= 5) {
    matchOrder = ['pi_1', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.pi_1 = resolveNode('pi_1', 'Play-In', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.pi_1);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, t[0] ?? null, matches.pi_1.winner, 'Seed #1', 'Pemenang Play-In', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, t[1] ?? null, t[2] ?? null, 'Seed #2', 'Seed #3', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', gfBo, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  } else if (state.format === 'hybrid6_bye' || t.length === 6) {
    matchOrder = ['qf1', 'qf2', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.qf1 = resolveNode('qf1', 'Quarterfinal 1', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.qf1);
    matches.qf2 = resolveNode('qf2', 'Quarterfinal 2', 3, t[2] ?? null, t[5] ?? null, 'Seed #3', 'Seed #6', s.qf2);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, t[0] ?? null, matches.qf1.winner, 'Seed #1 (Bye)', 'Pemenang QF1', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, t[1] ?? null, matches.qf2.winner, 'Seed #2 (Bye)', 'Pemenang QF2', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', gfBo, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  } else if (state.format === 'se7_bye' || t.length === 7) {
    matchOrder = ['qf1', 'qf2', 'qf3', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.qf1 = resolveNode('qf1', 'Quarterfinal 1', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.qf1);
    matches.qf2 = resolveNode('qf2', 'Quarterfinal 2', 3, t[1] ?? null, t[6] ?? null, 'Seed #2', 'Seed #7', s.qf2);
    matches.qf3 = resolveNode('qf3', 'Quarterfinal 3', 3, t[2] ?? null, t[5] ?? null, 'Seed #3', 'Seed #6', s.qf3);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, t[0] ?? null, matches.qf1.winner, 'Seed #1 (Bye)', 'Pemenang QF1', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, matches.qf2.winner, matches.qf3.winner, 'Pemenang QF2', 'Pemenang QF3', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', gfBo, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  } else {
    matchOrder = ['qf1', 'qf2', 'qf3', 'qf4', 'sf1', 'sf2', 'third_place', 'grand_final'];
    matches.qf1 = resolveNode('qf1', 'Quarterfinal 1', 3, t[0] ?? null, t[7] ?? null, 'Seed #1', 'Seed #8', s.qf1);
    matches.qf2 = resolveNode('qf2', 'Quarterfinal 2', 3, t[3] ?? null, t[4] ?? null, 'Seed #4', 'Seed #5', s.qf2);
    matches.qf3 = resolveNode('qf3', 'Quarterfinal 3', 3, t[1] ?? null, t[6] ?? null, 'Seed #2', 'Seed #7', s.qf3);
    matches.qf4 = resolveNode('qf4', 'Quarterfinal 4', 3, t[2] ?? null, t[5] ?? null, 'Seed #3', 'Seed #6', s.qf4);
    matches.sf1 = resolveNode('sf1', 'Semifinal 1', 3, matches.qf1.winner, matches.qf2.winner, 'Pemenang QF1', 'Pemenang QF2', s.sf1);
    matches.sf2 = resolveNode('sf2', 'Semifinal 2', 3, matches.qf3.winner, matches.qf4.winner, 'Pemenang QF3', 'Pemenang QF4', s.sf2);
    matches.third_place = resolveNode('third_place', 'Perebutan Juara 3', 3, matches.sf1.loser, matches.sf2.loser, 'Kalah SF1', 'Kalah SF2', s.third_place);
    matches.grand_final = resolveNode('grand_final', 'Grand Final', gfBo, matches.sf1.winner, matches.sf2.winner, 'Pemenang SF1', 'Pemenang SF2', s.grand_final);
  }

  const gf = matches.grand_final;
  const third = matches.third_place;
  const doneCount = matchOrder.filter((id) => isDecided(matches[id])).length;

  return {
    matchOrder,
    matches,
    champion: gf?.winner ?? null,
    runnerUp: gf?.loser ?? null,
    thirdPlace: third?.winner ?? null,
    doneCount,
    totalCount: matchOrder.length,
    isComplete: Boolean(gf?.winner),
  };
}

/**
 * Simulates every unresolved (or all, when overwrite=true) match in the external bracket
 * using team power odds.
 */
export function simulateExternalBracketScores(
  state: ExternalBracketState,
  salt = `${Date.now()}`,
  overwrite = true
): Record<string, IntlSeriesScore> {
  const rng = mulberry32(hashSeed(`ext-bracket-sim:${state.id}:${state.name}:${salt}`));
  const nextScores: Record<string, IntlSeriesScore> = overwrite ? {} : { ...state.scores };

  // Multiple passes ensure downstream bracket slots populate after upstream matches finish
  for (let pass = 0; pass < 6; pass++) {
    const resolved = resolveExternalBracket({ ...state, scores: nextScores });
    let changed = false;

    for (const id of resolved.matchOrder) {
      const node = resolved.matches[id];
      if (!node || !node.topTeam || !node.bottomTeam) continue;
      if (!overwrite && node.winner) continue;
      if (overwrite && nextScores[id]) continue;

      const winsNeeded = node.bestOf === 5 ? 3 : 2;
      const p1 = node.topTeam.power ?? 78;
      const p2 = node.bottomTeam.power ?? 78;
      const probTop = 1 / (1 + Math.exp(-(p1 - p2) / 9));
      const topWon = rng() < probTop;
      const loserScore = Math.floor(rng() * winsNeeded);
      nextScores[id] = topWon
        ? { topScore: winsNeeded, bottomScore: loserScore }
        : { topScore: loserScore, bottomScore: winsNeeded };
      changed = true;
    }

    if (!changed) break;
  }

  return nextScores;
}

/**
 * Converts a resolved external tournament bracket into a persisted ArchivedRegionalTournament
 * marked `manualEdited: true` so automatic phase simulation will not overwrite it.
 */
export function applyExternalBracketToArchive(
  state: ExternalBracketState
): ArchivedRegionalTournament | null {
  const resolved = resolveExternalBracket(state);
  if (!resolved.champion || !resolved.runnerUp) return null;

  const gf =
    resolved.matches.grand_final ??
    resolved.matches[resolved.matchOrder[resolved.matchOrder.length - 1]];
  const cScore = Math.max(gf?.topScore ?? 3, gf?.bottomScore ?? 0);
  const rScore = Math.min(gf?.topScore ?? 0, gf?.bottomScore ?? 1);

  const bracket: ArchivedTournamentMatch[] = [];
  for (const id of resolved.matchOrder) {
    const m = resolved.matches[id];
    if (!m || !m.topTeam || !m.bottomTeam || m.topScore === null || m.bottomScore === null) {
      continue;
    }
    bracket.push({
      stage: m.id,
      label: m.roundLabel,
      team1Name: m.topTeam.name,
      team1ShortName: m.topTeam.shortName,
      team1LogoId: m.topTeam.logoTeamId,
      team1Color: m.topTeam.color,
      team1Region: m.topTeam.region,
      team2Name: m.bottomTeam.name,
      team2ShortName: m.bottomTeam.shortName,
      team2LogoId: m.bottomTeam.logoTeamId,
      team2Color: m.bottomTeam.color,
      team2Region: m.bottomTeam.region,
      score1: m.topScore,
      score2: m.bottomScore,
      winner: m.topScore >= m.bottomScore ? 1 : 2,
    });
  }

  const allTeamsMap = new Map<string, ExternalBracketTeam>();
  for (const t of state.seeds) allTeamsMap.set(t.id, t);
  for (const id of resolved.matchOrder) {
    const m = resolved.matches[id];
    if (m?.topTeam) allTeamsMap.set(m.topTeam.id, m.topTeam);
    if (m?.bottomTeam) allTeamsMap.set(m.bottomTeam.id, m.bottomTeam);
  }
  const allTeams = Array.from(allTeamsMap.values());
  const participantIds = allTeams.map((t) => t.id);
  const participantRegions = Array.from(new Set(allTeams.map((t) => t.region)));
  const indonesianParticipants = allTeams
    .filter((t) => t.region === 'ID')
    .map((t) => ({ id: t.id, shortName: t.shortName, name: t.name }));

  const champ = resolved.champion;
  const runner = resolved.runnerUp;

  return {
    id: state.id,
    year: state.year,
    splitLabel: state.splitLabel,
    name: state.name,
    tier: state.tier,
    region: state.region,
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
    finalScore: `${cScore} - ${rScore}`,
    bracket,
    bracketFormat: state.format,
    teamCount: allTeams.length,
    participantIds,
    participantRegions,
    indonesianParticipants:
      indonesianParticipants.length > 0 ? indonesianParticipants : undefined,
    manualEdited: true,
  };
}

/**
 * Merges newly auto-generated regional/cup archives into existing archives while
 * preserving any user-edited or user-simulated (`manualEdited: true`) tournament.
 */
export function mergeArchivesPreservingManual(
  existing: ArchivedRegionalTournament[],
  incoming: ArchivedRegionalTournament[]
): ArchivedRegionalTournament[] {
  const manualIds = new Set<string>();
  const manualNameKeys = new Set<string>();
  for (const e of existing) {
    if (e.manualEdited) {
      manualIds.add(e.id);
      manualNameKeys.add(normalizeTournamentKey(e.year, e.name));
    }
  }

  const keptIncoming = incoming.filter(
    (nr) => !manualIds.has(nr.id) && !manualNameKeys.has(normalizeTournamentKey(nr.year, nr.name))
  );
  const incomingIds = new Set(keptIncoming.map((nr) => nr.id));
  const incomingNameKeys = new Set(
    keptIncoming.map((nr) => normalizeTournamentKey(nr.year, nr.name))
  );

  const retainedExisting = existing.filter((e) => {
    if (e.manualEdited) return true;
    if (incomingIds.has(e.id)) return false;
    if (incomingNameKeys.has(normalizeTournamentKey(e.year, e.name))) return false;
    return true;
  });

  return [...retainedExisting, ...keptIncoming];
}
